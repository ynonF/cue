import {
  app,
  BrowserWindow,
  ipcMain,
  globalShortcut,
  desktopCapturer,
  screen,
  nativeImage,
  dialog,
  type NativeImage,
  type Display,
} from 'electron'
import { join } from 'node:path'
import { execFile, spawn } from 'node:child_process'
import { existsSync, appendFileSync, writeFileSync, readFileSync } from 'node:fs'
import { initCache, getCached, setCached, closeCache } from './cache'
import {
  initGuides,
  listGuides,
  saveGuide,
  deleteGuide,
  serializeGuide,
  importSerialized,
} from './guides'
import {
  getActiveProvider,
  getActiveProviderLabel,
  getProviderCacheKey,
  getSettings,
  initSettings,
  saveSettings,
  type ActiveProvider,
} from './settings'
import {
  SYSTEM_PROMPT,
  buildDesktopGoalSystemPrompt,
  buildGoalSystemPrompt,
  buildRefineSystemPrompt,
  buildLocalizationRecoverySystemPrompt,
  OLLAMA_CHAT_URL,
  IMAGE_MAX_WIDTH_PX,
  JPEG_QUALITY,
  OLLAMA_TIMEOUT_MS,
} from './prompt'
import { indexUserGuides, retrieve, formatRetrieved, invalidateCorpusVectors } from './rag'
import { DEFAULT_EMBED_MODEL } from './embeddings'
import type {
  AppSettings,
  CustomCliProviderConfig,
  OllamaResult,
  OllamaQueryPayload,
  ProviderTestResult,
  DetectedCli,
  AnthropicProviderConfig,
  OpenAIProviderConfig,
  GeminiProviderConfig,
  OpenAICompatProviderConfig,
  Guide,
  GuideDraft,
  GuideFileResult,
  ClickPoint,
  ClickResult,
} from './types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ImageSize { width: number; height: number }
interface WindowRect { left: number; top: number; right: number; bottom: number }
interface ActiveWindowInfo extends Partial<WindowRect> {
  hwnd: number; label: string; title: string; processName: string
}

type ProviderMode = 'locate' | 'verify' | 'test'

const OLLAMA_PULL_TIMEOUT_MS = 30 * 60_000
const OLLAMA_START_TIMEOUT_MS = 20_000
const API_TIMEOUT_MS = 45_000

app.commandLine.appendSwitch('enable-transparent-visuals')
app.commandLine.appendSwitch('disable-features', 'IOSurfaceCapturer')

let overlayWindow: BrowserWindow | null = null
let activeWindowLabel = ''
let activeWindowHandle = 0
let activeWindowRect: WindowRect | null = null
let foregroundRefreshPromise: Promise<string> | null = null
let currentQueryController: AbortController | null = null
let ollamaStartPromise: Promise<void> | null = null
// Full-resolution capture of the active display, retained for the zoom-verify
// refine pass. Holds the NativeImage plus the display it came from.
let lastCapture: { image: NativeImage; displayId: number } | null = null

// ---------------------------------------------------------------------------
// Debug logger
// ---------------------------------------------------------------------------

let _logPath = ''

function initLog(): void {
  try {
    _logPath = join(app.getPath('userData'), 'cue-debug.log')
    writeFileSync(_logPath, `=== Cue session ${new Date().toISOString()} ===\n`, 'utf8')
  } catch { /* userData not ready */ }
}

function dbg(...args: unknown[]): void {
  const line = `[${new Date().toISOString()}] ${args
    .map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a)))
    .join(' ')}\n`
  process.stdout.write(line)
  if (!_logPath) {
    try { _logPath = join(app.getPath('userData'), 'cue-debug.log') } catch { return }
  }
  try { appendFileSync(_logPath, line, 'utf8') } catch { /* ignore */ }
}

function formatError(err: unknown): string {
  if (err instanceof Error) return `${err.name}: ${err.message}\n${err.stack || ''}`.trim()
  return String(err)
}

function installProcessDiagnostics(): void {
  process.on('uncaughtException', err => dbg('[fatal] uncaughtException', formatError(err)))
  process.on('unhandledRejection', err => dbg('[fatal] unhandledRejection', formatError(err)))
  app.on('render-process-gone', (_event, webContents, details) => {
    dbg('[fatal] render-process-gone', {
      reason: details.reason,
      exitCode: details.exitCode,
      url: webContents.getURL(),
    })
  })
  app.on('child-process-gone', (_event, details) => dbg('[fatal] child-process-gone', details))
}

// ---------------------------------------------------------------------------
// PowerShell — foreground window detection
// ---------------------------------------------------------------------------

const foregroundWindowScript = `
Add-Type -Namespace Native -Name Win32 -MemberDefinition @'
[DllImport("user32.dll")]
public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll", CharSet = CharSet.Unicode)]
public static extern int GetWindowText(IntPtr hWnd, System.Text.StringBuilder text, int count);
[DllImport("user32.dll")]
public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
[StructLayout(LayoutKind.Sequential)]
public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
[DllImport("user32.dll")]
public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
'@
$hwnd = [Native.Win32]::GetForegroundWindow()
if ($hwnd -eq [IntPtr]::Zero) { exit }
$buffer = New-Object System.Text.StringBuilder 512
[Native.Win32]::GetWindowText($hwnd, $buffer, $buffer.Capacity) | Out-Null
[uint32]$processId = 0
[Native.Win32]::GetWindowThreadProcessId($hwnd, [ref]$processId) | Out-Null
$process = Get-Process -Id $processId -ErrorAction SilentlyContinue
$title = $buffer.ToString().Trim()
$name = if ($process) { $process.ProcessName } else { "" }
$label = if ($name -and $title) { "$name - $title" } elseif ($title) { $title } else { $name }
$rect = New-Object Native.Win32+RECT
[Native.Win32]::GetWindowRect($hwnd, [ref]$rect) | Out-Null
[pscustomobject]@{
  hwnd = $hwnd.ToInt64()
  label = $label
  title = $title
  processName = $name
  left = $rect.Left
  top = $rect.Top
  right = $rect.Right
  bottom = $rect.Bottom
} | ConvertTo-Json -Compress
`.trim()

// ---------------------------------------------------------------------------
// Window detection
// ---------------------------------------------------------------------------

async function captureActiveWindow(): Promise<string> {
  if (process.platform !== 'win32') return activeWindowLabel

  const info = await new Promise<ActiveWindowInfo | null>((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', foregroundWindowScript],
      { windowsHide: true, timeout: 1500 },
      (err, stdout) => {
        if (err) { resolve(null); return }
        try { resolve(JSON.parse(stdout.trim()) as ActiveWindowInfo) }
        catch { resolve(null) }
      },
    )
  })

  if (info?.label && !isCueWindow(info.label)) {
    activeWindowLabel = sanitizeLabel(info.label)
    activeWindowHandle = Number(info.hwnd) || 0
    activeWindowRect = extractWindowRect(info)
    dbg('[window] detected:', activeWindowLabel, '| rect:', JSON.stringify(activeWindowRect))
  } else if (info?.label) {
    dbg('[window] skipped (own window):', info.label)
  } else {
    dbg('[window] PS returned null — keeping previous:', activeWindowLabel || '(none)')
  }
  return activeWindowLabel
}

function sanitizeLabel(value: unknown): string {
  if (typeof value !== 'string' || !value) return ''
  return value.replace(/\s+/g, ' ').trim().slice(0, 180)
}

function isCueWindow(label: string): boolean {
  const lower = label.toLowerCase()
  return lower === 'cue' || lower.startsWith('cue - ') || lower.includes('electron - cue')
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// ---------------------------------------------------------------------------
// Display targeting — which monitor is the active window on?
// ---------------------------------------------------------------------------

function extractWindowRect(info: ActiveWindowInfo): WindowRect | null {
  const { left, top, right, bottom } = info
  if (![left, top, right, bottom].every(v => typeof v === 'number' && Number.isFinite(v))) return null
  if (right! <= left! || bottom! <= top!) return null
  return { left: left!, top: top!, right: right!, bottom: bottom! }
}

/**
 * Resolve the Electron display that the active window lives on.
 *
 * Win32 GetWindowRect returns coordinates in *physical* pixels, while Electron's
 * `screen` module works in DIPs (logical pixels). We reconcile by dividing the
 * window centre by the primary display's scale factor before matching. This is
 * exact for the very common case where every monitor shares one scale factor
 * (including all-100% multi-monitor setups), and a safe best-effort otherwise.
 * Any failure falls back to the primary display, i.e. the prior behaviour.
 */
function getTargetDisplay(): Display {
  const primary = screen.getPrimaryDisplay()
  try {
    if (!activeWindowRect) return primary
    const { left, top, right, bottom } = activeWindowRect
    const physCenter = {
      x: Math.round((left + right) / 2),
      y: Math.round((top + bottom) / 2),
    }
    // Win32 GetWindowRect is in PHYSICAL pixels; Electron's screen module is in
    // DIPs. screenToDipPoint maps physical→DIP correctly across a mixed-DPI,
    // multi-monitor layout (where a single primary-scale divide is wrong).
    const dipCenter = physicalToDip(physCenter)
    return screen.getDisplayNearestPoint(dipCenter) || primary
  } catch (err) {
    dbg('[display] getTargetDisplay failed — using primary:', formatError(err))
    return primary
  }
}

/** Physical screen pixels → DIP, using the correct per-monitor mapping. */
function physicalToDip(point: { x: number; y: number }): { x: number; y: number } {
  try {
    if (typeof screen.screenToDipPoint === 'function') {
      const p = screen.screenToDipPoint(point)
      return { x: Math.round(p.x), y: Math.round(p.y) }
    }
  } catch { /* fall through */ }
  const scale = screen.getPrimaryDisplay().scaleFactor || 1
  return { x: Math.round(point.x / scale), y: Math.round(point.y / scale) }
}

/** DIP → physical screen pixels, using the correct per-monitor mapping. */
function dipToPhysical(point: { x: number; y: number }): { x: number; y: number } {
  try {
    if (typeof screen.dipToScreenPoint === 'function') {
      const p = screen.dipToScreenPoint(point)
      return { x: Math.round(p.x), y: Math.round(p.y) }
    }
  } catch { /* fall through */ }
  const scale = screen.getPrimaryDisplay().scaleFactor || 1
  return { x: Math.round(point.x * scale), y: Math.round(point.y * scale) }
}

// ---------------------------------------------------------------------------
// Overlay window
// ---------------------------------------------------------------------------

async function createOverlayWindow(): Promise<void> {
  const primaryDisplay = screen.getPrimaryDisplay()
  const { width: logicalW, height: logicalH } = primaryDisplay.bounds

  overlayWindow = new BrowserWindow({
    x: 0, y: 0,
    width: logicalW,
    height: logicalH,
    transparent: true,
    frame: false,
    hasShadow: false,
    roundedCorners: false,
    backgroundColor: '#00000000',
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      devTools: !app.isPackaged,
    },
  })

  overlayWindow.setAlwaysOnTop(true, 'screen-saver')
  if (process.platform === 'darwin') {
    overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  }
  overlayWindow.setIgnoreMouseEvents(true, { forward: true })
  overlayWindow.webContents.on('did-fail-load', (_event, code, description, url) => {
    dbg('[fatal] overlay did-fail-load', { code, description, url })
  })
  overlayWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    if (level >= 2) dbg('[renderer-console]', { level, message, line, sourceId })
  })

  if (!app.isPackaged) {
    await overlayWindow.loadURL('http://localhost:5173')
    overlayWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    await overlayWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  overlayWindow.on('close', (e) => { e.preventDefault(); overlayWindow?.hide() })
  overlayWindow.once('ready-to-show', () => overlayWindow?.show())
}

/**
 * Reposition the transparent overlay so it exactly covers the display the active
 * window is on. Without this the highlight is always drawn on the primary
 * monitor — a guaranteed miss whenever the user is working on a second screen.
 */
function moveOverlayToActiveDisplay(): void {
  if (!overlayWindow || overlayWindow.isDestroyed()) return
  try {
    const target = getTargetDisplay()
    const { bounds } = target
    const current = overlayWindow.getBounds()
    if (
      current.x === bounds.x && current.y === bounds.y &&
      current.width === bounds.width && current.height === bounds.height
    ) return
    overlayWindow.setBounds({ x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height })
    dbg('[overlay] moved to display', target.id, JSON.stringify(bounds))
  } catch (err) {
    dbg('[overlay] move failed:', formatError(err))
  }
}

// ---------------------------------------------------------------------------
// Hotkey
// ---------------------------------------------------------------------------

function registerHotkey(): void {
  const shortcut = 'Ctrl+Shift+Space'
  const ok = globalShortcut.register(shortcut, () => {
    const refresh = captureActiveWindow()
    foregroundRefreshPromise = refresh
    void refresh.finally(() => {
      foregroundRefreshPromise = null
      moveOverlayToActiveDisplay()
      overlayWindow?.webContents.send('activate-overlay', activeWindowLabel)
      overlayWindow?.focus()
    })
  })
  if (!ok) dbg('[hotkey] FAILED to register', shortcut)
  else dbg('[hotkey] registered', shortcut)
}

// ---------------------------------------------------------------------------
// CLI auto-detection
// ---------------------------------------------------------------------------

interface CliCandidate {
  name: string
  commands: string[]
  versionFlag: string
}

const CLI_CANDIDATES: CliCandidate[] = [
  { name: 'Ollama',      commands: ['ollama', ...buildOllamaCandidatePaths()], versionFlag: '--version' },
  { name: 'Claude Code', commands: ['claude'],                                  versionFlag: '--version' },
  { name: 'Gemini CLI',  commands: ['gemini'],                                  versionFlag: '--version' },
  { name: 'LM Studio',   commands: ['lms'],                                     versionFlag: '--version' },
  { name: 'OpenAI CLI',  commands: ['openai'],                                  versionFlag: '--version' },
]

function buildOllamaCandidatePaths(): string[] {
  if (process.platform !== 'win32') return []
  const paths: string[] = []
  const local = process.env.LOCALAPPDATA
  const prog  = process.env.ProgramFiles
  if (local) paths.push(join(local, 'Programs', 'Ollama', 'ollama.exe'))
  if (prog)  paths.push(join(prog,  'Ollama', 'ollama.exe'))
  return paths.filter(p => existsSync(p))
}

async function detectInstalledCLIs(): Promise<DetectedCli[]> {
  const results: DetectedCli[] = []
  for (const candidate of CLI_CANDIDATES) {
    const cmds = Array.from(new Set(candidate.commands))
    for (const cmd of cmds) {
      const version = await probeCli(cmd, candidate.versionFlag)
      if (version !== null) {
        results.push({ name: candidate.name, command: cmd, version: version || undefined })
        break
      }
    }
  }
  dbg('[detect-cli] found:', results.map(r => r.name).join(', ') || 'none')
  return results
}

async function probeCli(command: string, versionFlag: string): Promise<string | null> {
  if ((command.includes('/') || command.includes('\\')) && !existsSync(command)) return null

  return new Promise<string | null>((resolve) => {
    execFile(command, [versionFlag], { windowsHide: true, timeout: 3000 }, (err, stdout) => {
      if (err) {
        const msg = String(err.message || '')
        if (msg.includes('ENOENT') || msg.includes('not found') || msg.includes('is not recognized')) {
          resolve(null)
        } else {
          resolve('')  // binary ran but errored — still detected
        }
        return
      }
      resolve(stdout.trim().split('\n')[0].slice(0, 60))
    })
  })
}

// ---------------------------------------------------------------------------
// IPC handlers
// ---------------------------------------------------------------------------

function setupIpcHandlers(): void {
  // ── Screen capture ──────────────────────────────────────────────────────
  ipcMain.handle('capture-screen', async (): Promise<string> => {
    const shouldRestoreOverlay = Boolean(
      overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.isVisible(),
    )
    if (shouldRestoreOverlay) {
      overlayWindow?.hide()
      await delay(200)
    }
    try {
      const target = getTargetDisplay()
      const { scaleFactor, bounds } = target
      const physW = Math.round(bounds.width * scaleFactor)
      const physH = Math.round(bounds.height * scaleFactor)
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: physW, height: physH },
      })
      // Pick the source belonging to the active window's display; fall back to
      // the first source so behaviour never regresses to "no capture".
      const match = sources.find(s => s.display_id === String(target.id))
      const source = match ?? sources[0]
      dbg('[screenshot] display:', target.id, match ? '(matched)' : '(fallback to first source)')
      const thumbnail: NativeImage = source.thumbnail
      // Retain the full-resolution capture for the zoom-verify refine pass.
      lastCapture = { image: thumbnail, displayId: target.id }
      const { width: srcW } = thumbnail.getSize()
      const resized = srcW > IMAGE_MAX_WIDTH_PX
        ? thumbnail.resize({ width: IMAGE_MAX_WIDTH_PX, quality: 'good' })
        : thumbnail
      const base64 = resized.toJPEG(JPEG_QUALITY).toString('base64')
      dbg('[screenshot] captured, size:', base64.length, 'chars')
      return base64
    } finally {
      if (shouldRestoreOverlay && overlayWindow && !overlayWindow.isDestroyed()) {
        overlayWindow.showInactive()
      }
    }
  })

  ipcMain.handle('toggle-click-through', (_e, ignore: boolean) => {
    overlayWindow?.setIgnoreMouseEvents(ignore, { forward: true })
  })

  ipcMain.handle('get-model',    () => getActiveProviderLabel())
  ipcMain.handle('get-active-app', () => activeWindowLabel)
  ipcMain.handle('get-settings', () => getSettings())
  ipcMain.handle('save-settings', (_e, s: AppSettings) => saveSettings(s))

  ipcMain.handle('detect-cli-providers', (): Promise<DetectedCli[]> => detectInstalledCLIs())

  ipcMain.handle('test-provider', async (_e, provider: CustomCliProviderConfig): Promise<ProviderTestResult> => {
    const controller = new AbortController()
    try {
      await callCliProvider(provider, 'Provider test. Return any valid visible target box JSON.', '', 'Cue provider test', null, 'test', controller.signal)
      return { ok: true, message: 'Provider returned valid JSON.' }
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : String(err) }
    } finally {
      controller.abort('done')
    }
  })

  ipcMain.handle('cancel-query', () => {
    if (currentQueryController) {
      currentQueryController.abort('user-cancelled')
      currentQueryController = null
      dbg('[query] cancelled by user')
    }
  })

  // ── Main vision query ───────────────────────────────────────────────────
  ipcMain.handle('query-ollama', async (_e, payload: OllamaQueryPayload): Promise<OllamaResult> => {
    try {
      const prompt = typeof payload?.prompt === 'string' ? payload.prompt.trim() : ''
      const imageBase64 = payload?.imageBase64 ?? ''
      if (foregroundRefreshPromise) await foregroundRefreshPromise.catch(() => '')
      const appName = activeWindowLabel || sanitizeLabel(payload?.appName) || 'Unknown'
      const imageSize = getImageSize(imageBase64)
      const provider = getActiveProvider()
      const providerCacheKey = getProviderCacheKey()
      const skipRag = payload?.skipRag ?? false

      dbg('[query] prompt:', prompt, '| app:', appName, '| provider:', providerCacheKey)

      if (!prompt) return notVisibleResult('Empty prompt')

      const cached = skipRag ? null : getCached(prompt, appName, imageBase64, providerCacheKey)
      if (cached) { dbg('[cache] HIT'); return cached }

      currentQueryController?.abort('superseded')
      const controller = new AbortController()
      currentQueryController = controller

      try {
        const result = await runGrounding(prompt, imageBase64, appName, imageSize, controller, provider, skipRag)
        if (!skipRag && !controller.signal.aborted && result.verified && !isZeroBox(result)) {
          setCached(prompt, appName, imageBase64, providerCacheKey, result)
        }
        return result
      } finally {
        if (currentQueryController === controller) currentQueryController = null
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      dbg('[query] UNCAUGHT ERROR:', msg)
      throw new Error(msg)
    }
  })

  ipcMain.handle('enter-guidance', () => {
    overlayWindow?.setIgnoreMouseEvents(true, { forward: true })
    globalShortcut.unregister('Escape')
    globalShortcut.unregister('CommandOrControl+Shift+Enter')
    globalShortcut.register('Escape', () => {
      overlayWindow?.webContents.send('force-dismiss')
    })
    const ok = globalShortcut.register('CommandOrControl+Shift+Enter', () => {
      overlayWindow?.webContents.send('next-step')
    })
    dbg('[hotkey] guidance next Ctrl+Shift+Enter:', ok ? 'registered' : 'failed')
  })

  ipcMain.handle('dismiss-overlay', () => {
    globalShortcut.unregister('Escape')
    globalShortcut.unregister('CommandOrControl+Shift+Enter')
    overlayWindow?.setIgnoreMouseEvents(true, { forward: true })
    overlayWindow?.blur()
  })

  // ── Saved Walkthroughs (Guides) ───────────────────────────────────────────
  ipcMain.handle('guides-list', (): Guide[] => listGuides())

  ipcMain.handle('guides-save', (_e, draft: GuideDraft): Guide => {
    const saved = saveGuide(draft)
    indexUserGuides(listGuides())
    invalidateCorpusVectors()
    dbg('[guides] saved:', saved.title, '|', saved.steps.length, 'steps')
    return saved
  })

  ipcMain.handle('guides-delete', (_e, id: string): void => {
    deleteGuide(id)
    indexUserGuides(listGuides())
    invalidateCorpusVectors()
    dbg('[guides] deleted:', id)
  })

  // Export a guide to a shareable .cueguide file via a native save dialog.
  ipcMain.handle('guides-export', async (_e, id: string): Promise<GuideFileResult> => {
    const json = serializeGuide(id)
    if (!json) return { ok: false, message: 'Walkthrough not found' }
    const guide = listGuides().find(g => g.id === id)
    const suggested = `${(guide?.title || 'walkthrough').replace(/[^\w\- ]+/g, '').trim() || 'walkthrough'}.cueguide`
    try {
      const res = await dialog.showSaveDialog({
        title: 'Share walkthrough',
        defaultPath: suggested,
        filters: [{ name: 'Cue Walkthrough', extensions: ['cueguide'] }],
      })
      if (res.canceled || !res.filePath) return { ok: false, message: 'Cancelled' }
      writeFileSync(res.filePath, json, 'utf8')
      dbg('[guides] exported to', res.filePath)
      return { ok: true, message: `Saved to ${res.filePath}` }
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : String(err) }
    }
  })

  // Import a guide from a .cueguide file via a native open dialog.
  ipcMain.handle('guides-import', async (): Promise<GuideFileResult> => {
    try {
      const res = await dialog.showOpenDialog({
        title: 'Open a shared walkthrough',
        properties: ['openFile'],
        filters: [
          { name: 'Cue Walkthrough', extensions: ['cueguide', 'json'] },
          { name: 'All files', extensions: ['*'] },
        ],
      })
      if (res.canceled || res.filePaths.length === 0) return { ok: false, message: 'Cancelled' }
      const raw = readFileSync(res.filePaths[0], 'utf8')
      const guide = importSerialized(raw)
      if (!guide) return { ok: false, message: 'That file is not a valid walkthrough' }
      indexUserGuides(listGuides())
    invalidateCorpusVectors()
      dbg('[guides] imported:', guide.title)
      return { ok: true, message: `Added "${guide.title}"`, guide }
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : String(err) }
    }
  })

  // ── Auto-execution: click the located target for the user ─────────────────
  ipcMain.handle('perform-click', async (_e, point: ClickPoint): Promise<ClickResult> => {
    return performClickAtPoint(point)
  })

  // ── Licensing ─────────────────────────────────────────────────────────────
}

// ---------------------------------------------------------------------------
// Native click injection (Windows)
//
// Maps a 0–1000 target point (relative to the active window's display) to
// absolute physical pixels, hides the overlay so it can't intercept the click,
// performs a left click via SetCursorPos + mouse_event, then restores overlay.
// ---------------------------------------------------------------------------

const clickScriptTemplate = `
Add-Type -Namespace CueNative -Name Mouse -MemberDefinition @'
[DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
[DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, int dwExtraInfo);
'@
[CueNative.Mouse]::SetCursorPos(__X__, __Y__) | Out-Null
Start-Sleep -Milliseconds 40
[CueNative.Mouse]::mouse_event(0x02, 0, 0, 0, 0)
[CueNative.Mouse]::mouse_event(0x04, 0, 0, 0, 0)
`.trim()

async function performClickAtPoint(point: ClickPoint): Promise<ClickResult> {
  if (process.platform !== 'win32') {
    return { ok: false, message: 'Auto-click is only available on Windows right now.' }
  }
  const x = Number(point?.x)
  const y = Number(point?.y)
  if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) {
    return { ok: false, message: 'No target to click.' }
  }

  const target = getTargetDisplay()
  const { bounds } = target
  // 0–1000 (within the display) → DIP on the virtual screen → physical pixels.
  // dipToScreenPoint handles mixed-DPI multi-monitor layouts correctly.
  const dipX = bounds.x + (x / 1000) * bounds.width
  const dipY = bounds.y + (y / 1000) * bounds.height
  const { x: physX, y: physY } = dipToPhysical({ x: dipX, y: dipY })

  const wasVisible = Boolean(overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.isVisible())
  if (wasVisible) {
    overlayWindow?.hide()
    await delay(120)
  }

  try {
    const script = clickScriptTemplate
      .replace('__X__', String(physX))
      .replace('__Y__', String(physY))
    await new Promise<void>((resolve, reject) => {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
        { windowsHide: true, timeout: 5000 },
        (err) => (err ? reject(err) : resolve()),
      )
    })
    dbg('[click] performed at phys', physX, physY)
    return { ok: true, message: 'Clicked' }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) }
  } finally {
    await delay(60)
    if (wasVisible && overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.showInactive()
    }
  }
}

// ---------------------------------------------------------------------------
// Web search — Jina + DDG waterfall
// ---------------------------------------------------------------------------

function isGoalQuery(prompt: string): boolean {
  const p = prompt.toLowerCase()
  // Explicit question / request phrasings.
  if (
    /\bhow (do i|can i|to|should i)\b/.test(p) ||
    /\bwhat('s| is) the (way|process|steps?|procedure)\b/.test(p) ||
    /\b(walk me through|guide me|show me how|teach me|help me (do|with|find|change|set|update))\b/.test(p) ||
    p.trimStart().startsWith('goal:')
  ) return true

  // Replay/locate prompts are handled separately and must NOT be treated as
  // goal queries (they would wrongly pull RAG context for a single control).
  if (/^\s*locate this exact/.test(p)) return false

  // Natural imperative commands ("add a transition", "render the scene",
  // "color grade this clip"). Users rarely phrase things as "how do I…", so
  // without this the RAG was never consulted for normal task phrasing.
  if (
    /^\s*(please\s+|can you\s+|could you\s+|i want to\s+|i'?d like to\s+|i need to\s+|let'?s\s+|now\s+)?(add|create|make|insert|build|export|render|import|change|adjust|edit|apply|enable|disable|turn (on|off)|remove|delete|clear|cut|trim|split|crop|resize|record|capture|convert|compress|extract|merge|combine|install|update|upgrade|color\s?grade|grade|colou?r|fade|mute|mask|keyframe|animate|rotate|move|scale|extrude|bevel|sculpt|bake|paint|format|highlight|select|find|search|set|setup|set up|configure|connect|share|publish|upload|download|save|open up)\b/.test(p)
  ) return true

  return false
}

function extractGoal(prompt: string): string {
  const goalLine = prompt.match(/^goal:\s*(.+)/im)
  return goalLine ? goalLine[1].trim() : prompt.trim()
}

/**
 * Rich web context waterfall:
 * 1. Jina AI Search (s.jina.ai) — free, no key, returns extracted page content
 * 2. DDG HTML → top URL → Jina Reader (r.jina.ai) — full clean page text
 * 3. DDG Instant Answer API — structured quick data
 * 4. DDG HTML snippet scrape — last resort
 */
async function getWebContext(goal: string, signal: AbortSignal): Promise<string> {
  const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36'
  const timeout12s = AbortSignal.timeout(12_000)
  const abortAny = (AbortSignal as { any?: (s: AbortSignal[]) => AbortSignal }).any
  const combined = abortAny ? abortAny([signal, timeout12s]) : timeout12s

  // ── 1. Jina AI Search ──────────────────────────────────────────────────
  try {
    const q = encodeURIComponent(`${goal} how to steps guide`)
    const res = await fetch(`https://s.jina.ai/${q}`, {
      signal: combined,
      headers: { 'Accept': 'text/plain', 'User-Agent': userAgent },
    })
    if (res.ok) {
      const text = (await res.text()).replace(/\n{3,}/g, '\n\n').trim()
      if (text.length > 100) {
        dbg('[web] Jina Search ok, chars:', text.length)
        return text.slice(0, 4000)
      }
    }
  } catch (e) { dbg('[web] Jina Search failed:', String(e)) }

  // ── 2. DDG HTML → Jina Reader on top URL ──────────────────────────────
  try {
    const q = encodeURIComponent(`${goal} steps how to`)
    const ddgRes = await fetch(`https://html.duckduckgo.com/html/?q=${q}`, {
      signal: combined,
      headers: { 'User-Agent': userAgent, 'Accept-Language': 'en-US,en;q=0.9', 'Accept': 'text/html' },
    })
    if (ddgRes.ok) {
      const html = await ddgRes.text()
      // Extract href from result links — skip DDG-internal
      const hrefs: string[] = []
      const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"/g
      let m: RegExpExecArray | null
      while ((m = re.exec(html)) !== null && hrefs.length < 3) {
        if (m[1]?.startsWith('http') && !m[1].includes('duckduckgo.com')) hrefs.push(m[1])
      }
      // Also try uddg= encoded links
      const re2 = /uddg=([^&"]+)/g
      while ((m = re2.exec(html)) !== null && hrefs.length < 3) {
        try {
          const u = decodeURIComponent(m[1])
          if (u.startsWith('http') && !u.includes('duckduckgo.com')) hrefs.push(u)
        } catch { /* ignore */ }
      }
      if (hrefs.length > 0) {
        dbg('[web] fetching via Jina Reader:', hrefs[0].slice(0, 80))
        const jinaRes = await fetch(`https://r.jina.ai/${hrefs[0]}`, {
          signal: combined,
          headers: { 'User-Agent': userAgent, 'Accept': 'text/plain' },
        })
        if (jinaRes.ok) {
          const text = (await jinaRes.text()).replace(/\n{3,}/g, '\n\n').trim()
          if (text.length > 150) {
            dbg('[web] Jina Reader ok, chars:', text.length)
            return text.slice(0, 4000)
          }
        }
      }
    }
  } catch (e) { dbg('[web] DDG→JinaReader failed:', String(e)) }

  // ── 3. DDG Instant Answer API ──────────────────────────────────────────
  try {
    const q = encodeURIComponent(`${goal} how to steps`)
    const res = await fetch(`https://api.duckduckgo.com/?q=${q}&format=json&no_html=1&skip_disambig=1&t=cue`, { signal: combined })
    if (res.ok) {
      const json = await res.json() as {
        Answer?: string; AbstractText?: string
        RelatedTopics?: Array<{ Text?: string; Topics?: Array<{ Text?: string }> }>
      }
      const parts: string[] = []
      if (json.Answer) parts.push(json.Answer)
      if (json.AbstractText && json.AbstractText.length > 30) parts.push(json.AbstractText)
      for (const t of (json.RelatedTopics ?? []).slice(0, 6)) {
        if (t.Text && t.Text.length > 20) parts.push(t.Text)
        for (const sub of (t.Topics ?? []).slice(0, 3)) {
          if (sub?.Text && sub.Text.length > 20) parts.push(sub.Text)
        }
      }
      const answer = parts.join('\n').replace(/<[^>]+>/g, '').trim()
      if (answer.length > 80) { dbg('[web] DDG instant answer ok'); return answer.slice(0, 2000) }
    }
  } catch (e) { dbg('[web] DDG instant answer failed:', String(e)) }

  // ── 4. DDG HTML snippets ───────────────────────────────────────────────
  try {
    const q = encodeURIComponent(`${goal} steps`)
    const res = await fetch(`https://html.duckduckgo.com/html/?q=${q}`, {
      signal: combined,
      headers: { 'User-Agent': userAgent, 'Accept-Language': 'en-US,en;q=0.9', 'Accept': 'text/html' },
    })
    if (res.ok) {
      const html = await res.text()
      const snippets: string[] = []
      const re = /class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g
      let m: RegExpExecArray | null
      while ((m = re.exec(html)) !== null && snippets.length < 5) {
        const text = m[1].replace(/<b>/g, '').replace(/<\/b>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        if (text.length > 30) snippets.push(text)
      }
      if (snippets.length > 0) { dbg('[web] DDG snippets ok'); return snippets.join('\n').slice(0, 1400) }
    }
  } catch (e) { dbg('[web] DDG snippets failed:', String(e)) }

  dbg('[web] all sources exhausted')
  return ''
}

// ---------------------------------------------------------------------------
// Query pipeline
// ---------------------------------------------------------------------------

const RAG_KNOWLEDGE_MIN_SCORE = 0.35

async function runGrounding(
  prompt: string,
  imageBase64: string,
  appName: string,
  imageSize: ImageSize | null,
  controller: AbortController,
  provider: ActiveProvider,
  skipRag = false,
): Promise<OllamaResult> {
  let webContext = ''
  let desktopGoal = false
  let ragHit: string | undefined
  if (isGoalQuery(prompt)) {
    const goal = extractGoal(prompt)
    if (isLocalDesktopGoal(goal)) {
      desktopGoal = true
      dbg('[goal] local desktop goal:', goal.slice(0, 80))
    } else if (skipRag) {
      dbg('[rag] skipped by user request - model-only grounding')
    } else {
      // ── RAG: hybrid on-device retrieval (lexical recall + semantic rerank) ─
      const ragResults = await retrieve(goal, {
        appHint: appName,
        topK: 2,
        minScore: RAG_KNOWLEDGE_MIN_SCORE,
      })
      if (ragResults.length > 0) {
        const top = ragResults[0]
        dbg('[rag] HIT', top.score.toFixed(2), '(lex', top.lexical.toFixed(2), 'sem', top.semantic.toFixed(2), ') |', top.entry.id)
        webContext = formatRetrieved(ragResults)
        ragHit = top.entry.title
      } else {
        // Nothing matched locally → fall back to the web. This sends only the
        // typed goal text to a search engine (never the screen) and is purely
        // best-effort: any failure leaves the model to infer on its own.
        dbg('[rag] miss - trying web fallback')
        try {
          const web = await getWebContext(goal, controller.signal)
          if (web) { webContext = web; dbg('[web] context chars:', web.length) }
          else dbg('[web] no context - model-only grounding')
        } catch (e) {
          dbg('[web] fallback failed:', String(e))
        }
      }
    }
  }

  const inner = await runGroundingInner(prompt, imageBase64, appName, imageSize, controller, provider, webContext, desktopGoal)
  return ragHit ? { ...inner, ragHit } : inner
}

async function runGroundingInner(
  prompt: string,
  imageBase64: string,
  appName: string,
  imageSize: ImageSize | null,
  controller: AbortController,
  provider: ActiveProvider,
  webContext: string,
  desktopGoal: boolean,
): Promise<OllamaResult> {
  const result = await callVisionProvider(provider, prompt, imageBase64, appName, imageSize, 'locate', controller.signal, webContext, desktopGoal)
  const usable = isSupportedVisualResult(result)
  let understoodButUnlocalized: OllamaResult | null = !isZeroBox(result) && !usable ? result : null

  dbg('[grounding] usable:', usable, '| box:', JSON.stringify(result?.target_box))

  if (usable) {
    const coarse: OllamaResult = {
      ...result,
      verified: true,
      confidence: Math.max(result.confidence ?? 0.6, 0.5),
      instruction: clampInstruction(result.instruction),
    }
    return await maybeRefine(coarse, appName, controller, provider)
  }

  if (understoodButUnlocalized) {
    const recovered = await recoverRejectedGrounding(understoodButUnlocalized, imageBase64, appName, imageSize, controller, provider)
    if (recovered) return await maybeRefine(recovered, appName, controller, provider)
  }

  if (webContext || desktopGoal) {
    dbg('[grounding] retrying guided unusable box')
    const retryPrompt = `${prompt}

Retry: the previous answer did not return a usable tight target box. Inspect the screenshot again. If any visible control, menu item, list item, tab, or source item matches the next step, return a TIGHT box around that item only. Never return the whole screen or a broad panel. For drag-and-drop tasks, choose the visible source item first. Return [0,0,0,0] only if nothing relevant is visible.`
    const retry = await callVisionProvider(provider, retryPrompt, imageBase64, appName, imageSize, 'locate', controller.signal, webContext, desktopGoal)
    const retryUsable = isSupportedVisualResult(retry)
    dbg('[grounding] retry usable:', retryUsable, '| box:', JSON.stringify(retry?.target_box))
    if (retryUsable) {
      const coarse: OllamaResult = {
        ...retry,
        verified: true,
        confidence: Math.max(retry.confidence ?? 0.6, 0.5),
        instruction: clampInstruction(retry.instruction),
      }
      return await maybeRefine(coarse, appName, controller, provider)
    }
    if (!isZeroBox(retry)) {
      understoodButUnlocalized = retry
      const recovered = await recoverRejectedGrounding(retry, imageBase64, appName, imageSize, controller, provider)
      if (recovered) return await maybeRefine(recovered, appName, controller, provider)
    }
  }

  if (understoodButUnlocalized) return localizationFailureResult(understoodButUnlocalized.instruction)
  return notVisibleResult()
}

// ---------------------------------------------------------------------------
// Zoom-verify refine pass
// ---------------------------------------------------------------------------

interface RecoveryRegion {
  name: string
  x: number
  y: number
  width: number
  height: number
}

/**
 * Recover when the model understood the next action but boxed a broad
 * container. First retry in strict locate-only mode, then search overlapping
 * screen regions so small labels remain legible to compact local models.
 */
async function recoverRejectedGrounding(
  rejected: OllamaResult,
  imageBase64: string,
  appName: string,
  imageSize: ImageSize | null,
  controller: AbortController,
  provider: ActiveProvider,
): Promise<OllamaResult | null> {
  if (controller.signal.aborted || provider.kind === 'cli') return null
  const target = clampInstruction(rejected.instruction || 'the requested UI element')
  const override: PromptOverride = {
    system: buildLocalizationRecoverySystemPrompt(target),
    user: `Locate only this exact visible UI target in "${appName || 'the app'}": ${target}`,
  }

  dbg('[recovery] strict full-screen locate:', target)
  const strict = await callVisionProvider(
    provider, target, imageBase64, appName, imageSize, 'verify',
    controller.signal, '', false, override,
  )
  if (isSupportedVisualResult(strict)) return makeRecoveredResult(strict, target)

  const cap = lastCapture
  if (!cap) return null
  const { width: W, height: H } = cap.image.getSize()
  if (W < 2 || H < 2) return null

  const regions: RecoveryRegion[] = [
    { name: 'left',   x: 0,    y: 0,    width: 0.58, height: 1 },
    { name: 'right',  x: 0.42, y: 0,    width: 0.58, height: 1 },
    { name: 'top',    x: 0,    y: 0,    width: 1,    height: 0.62 },
    { name: 'bottom', x: 0,    y: 0.38, width: 1,    height: 0.62 },
  ]

  for (const region of regions) {
    if (controller.signal.aborted) return null
    const recovered = await recoverFromRegion(region, target, appName, controller, provider, W, H)
    if (recovered) return recovered
  }
  return null
}

async function recoverFromRegion(
  region: RecoveryRegion,
  target: string,
  appName: string,
  controller: AbortController,
  provider: ActiveProvider,
  frameW: number,
  frameH: number,
): Promise<OllamaResult | null> {
  const cap = lastCapture
  if (!cap) return null
  const x = Math.floor(region.x * frameW)
  const y = Math.floor(region.y * frameH)
  const width = Math.max(8, Math.ceil(region.width * frameW))
  const height = Math.max(8, Math.ceil(region.height * frameH))
  const crop = cap.image.crop({
    x,
    y,
    width: Math.min(width, frameW - x),
    height: Math.min(height, frameH - y),
  })
  const { width: cropW, height: cropH } = crop.getSize()
  const resized = cropW < REFINE_TARGET_WIDTH_PX
    ? crop.resize({ width: REFINE_TARGET_WIDTH_PX, quality: 'good' })
    : crop
  const cropBase64 = resized.toJPEG(JPEG_QUALITY).toString('base64')
  const override: PromptOverride = {
    system: buildLocalizationRecoverySystemPrompt(target),
    user: `This is the ${region.name} region of "${appName || 'the app'}". Locate only: ${target}`,
  }
  dbg('[recovery] searching region:', region.name)
  const parsed = await callVisionProvider(
    provider, target, cropBase64, appName, resized.getSize(), 'verify',
    controller.signal, '', false, override,
  )
  if (!isSupportedVisualResult(parsed)) return null

  const [ymin, xmin, ymax, xmax] = parsed.target_box
  const frameBox: [number, number, number, number] = [
    clamp(Math.round(((y + (ymin / 1000) * cropH) / frameH) * 1000), 0, 1000),
    clamp(Math.round(((x + (xmin / 1000) * cropW) / frameW) * 1000), 0, 1000),
    clamp(Math.round(((y + (ymax / 1000) * cropH) / frameH) * 1000), 0, 1000),
    clamp(Math.round(((x + (xmax / 1000) * cropW) / frameW) * 1000), 0, 1000),
  ]
  const recovered = makeRecoveredResult({ ...parsed, target_box: frameBox }, target)
  if (!isSupportedVisualResult(recovered)) return null
  dbg('[recovery] region hit:', region.name, JSON.stringify(frameBox))
  return recovered
}

function makeRecoveredResult(result: OllamaResult, fallbackInstruction: string): OllamaResult {
  const [ymin, xmin, ymax, xmax] = result.target_box
  return {
    ...result,
    target_point: { x: Math.round((xmin + xmax) / 2), y: Math.round((ymin + ymax) / 2) },
    instruction: clampInstruction(result.instruction || fallbackInstruction),
    source: 'verified_crop',
    confidence: Math.max(result.confidence ?? 0.6, 0.7),
    verified: true,
  }
}

/** Only refine targets whose smaller side is ≤ this (0–1000 units): icons,
 *  buttons, menu items — the small controls that get "near-missed". */
const REFINE_MAX_TARGET_DIM = 260
const REFINE_PAD_FACTOR = 0.6
const REFINE_MIN_PAD_PX = 48
const REFINE_TARGET_WIDTH_PX = 1024

/**
 * Decide whether a coarse hit is worth a second, zoomed-in look, then refine it.
 * Completely fail-safe: any miss, abort, or error returns the coarse box, so the
 * refine pass can only ever improve precision, never regress it.
 */
async function maybeRefine(
  coarse: OllamaResult,
  appName: string,
  controller: AbortController,
  provider: ActiveProvider,
): Promise<OllamaResult> {
  try {
    if (!lastCapture) return coarse
    if (controller.signal.aborted) return coarse
    if (provider.kind === 'cli') return coarse  // CLI speaks a fixed protocol

    const [ymin, xmin, ymax, xmax] = coarse.target_box
    const w = xmax - xmin, h = ymax - ymin
    if (w <= 0 || h <= 0) return coarse
    if (Math.min(w, h) > REFINE_MAX_TARGET_DIM) return coarse  // large region — already precise enough

    const refined = await refineGrounding(coarse, appName, controller, provider)
    return refined ?? coarse
  } catch (err) {
    dbg('[refine] error — keeping coarse box:', formatError(err))
    return coarse
  }
}

async function refineGrounding(
  coarse: OllamaResult,
  appName: string,
  controller: AbortController,
  provider: ActiveProvider,
): Promise<OllamaResult | null> {
  const cap = lastCapture
  if (!cap) return null
  const { width: W, height: H } = cap.image.getSize()
  if (W < 2 || H < 2) return null

  const [ymin, xmin, ymax, xmax] = coarse.target_box
  // Coarse box → full-resolution pixels.
  const px1 = (xmin / 1000) * W, py1 = (ymin / 1000) * H
  const px2 = (xmax / 1000) * W, py2 = (ymax / 1000) * H
  const bw = px2 - px1, bh = py2 - py1
  const padX = Math.max(bw * REFINE_PAD_FACTOR, REFINE_MIN_PAD_PX)
  const padY = Math.max(bh * REFINE_PAD_FACTOR, REFINE_MIN_PAD_PX)

  const cx1 = Math.floor(clamp(px1 - padX, 0, W))
  const cy1 = Math.floor(clamp(py1 - padY, 0, H))
  const cx2 = Math.ceil(clamp(px2 + padX, 0, W))
  const cy2 = Math.ceil(clamp(py2 + padY, 0, H))
  const cropW = cx2 - cx1, cropH = cy2 - cy1
  if (cropW < 8 || cropH < 8) return null
  // If the crop is essentially the whole frame, a second pass gains nothing.
  if (cropW >= W * 0.92 && cropH >= H * 0.92) return null

  const crop = cap.image.crop({ x: cx1, y: cy1, width: cropW, height: cropH })
  // Enlarge small crops so the target is big and legible to the model.
  const enlarged = cropW < REFINE_TARGET_WIDTH_PX
    ? crop.resize({ width: REFINE_TARGET_WIDTH_PX, quality: 'good' })
    : crop
  const cropBase64 = enlarged.toJPEG(JPEG_QUALITY).toString('base64')
  const cropSize = enlarged.getSize()

  const target = coarse.instruction || 'the highlighted element'
  const override: PromptOverride = {
    system: buildRefineSystemPrompt(target),
    user: `Zoomed-in crop from "${appName || 'the app'}". Return a tight 0–1000 box around: ${target}`,
  }

  const parsed = await callVisionProvider(
    provider, target, cropBase64, appName, cropSize, 'verify',
    controller.signal, '', false, override,
  )
  if (!isSupportedVisualResult(parsed) || isZeroBox(parsed)) return null

  // Map crop-local 0–1000 → full-frame 0–1000.
  const [rymin, rxmin, rymax, rxmax] = parsed.target_box
  const fy1 = ((cy1 + (rymin / 1000) * cropH) / H) * 1000
  const fx1 = ((cx1 + (rxmin / 1000) * cropW) / W) * 1000
  const fy2 = ((cy1 + (rymax / 1000) * cropH) / H) * 1000
  const fx2 = ((cx1 + (rxmax / 1000) * cropW) / W) * 1000

  const frameBox: [number, number, number, number] = [
    clamp(Math.round(fy1), 0, 1000),
    clamp(Math.round(fx1), 0, 1000),
    clamp(Math.round(fy2), 0, 1000),
    clamp(Math.round(fx2), 0, 1000),
  ]
  const cxp = Math.round((frameBox[1] + frameBox[3]) / 2)
  const cyp = Math.round((frameBox[0] + frameBox[2]) / 2)

  const refined: OllamaResult = {
    ...coarse,
    target_box: frameBox,
    target_point: { x: cxp, y: cyp },
    source: 'verified_crop',
    confidence: Math.max(coarse.confidence ?? 0.6, 0.75),
    verified: true,
  }
  if (!isSupportedVisualResult(refined)) return null
  dbg('[refine] coarse', JSON.stringify(coarse.target_box), '→ refined', JSON.stringify(frameBox))
  return refined
}

function isLocalDesktopGoal(goal: string): boolean {
  const g = goal.toLowerCase()
  return (
    // Open / launch
    /\b(open|launch|start|run)\b.+\b(app|application|program)\b/.test(g) ||
    /\bhow\s+(do i|can i|to)\s+(open|launch|start|run)\b/.test(g) ||
    /\b(open|launch|start|run)\s+(claude|discord|spotify|steam|chrome|edge|word|excel|powerpoint|notepad|settings|terminal|powershell|calculator|firefox|brave|vscode|cursor)\b/.test(g) ||
    // Close / exit / quit — always local
    /\b(close|exit|quit|kill|shut down|force quit)\b.+\b(app|application|program|window|tab)\b/.test(g) ||
    /\bhow\s+(do i|can i|to)\s+(close|exit|quit|kill|shut down)\b/.test(g) ||
    /\b(close|exit|quit)\s+this\b/.test(g) ||
    // Minimize / maximize / resize
    /\b(minimize|maximise|maximize|restore|resize|snap)\b.+\b(window|app|application)\b/.test(g) ||
    /\bhow\s+(do i|can i|to)\s+(minimize|maximise|maximize|restore)\b/.test(g) ||
    // Windows UI elements
    /\b(windows|desktop|taskbar|start menu|start button|search bar|system tray|notification)\b/.test(g)
  )
}

/** When set, the provider uses these exact prompts instead of building its own. */
interface PromptOverride { system: string; user: string }

async function callVisionProvider(
  provider: ActiveProvider,
  prompt: string,
  imageBase64: string,
  appName: string,
  imageSize: ImageSize | null,
  mode: ProviderMode,
  signal: AbortSignal,
  webContext = '',
  desktopGoal = false,
  override?: PromptOverride,
): Promise<OllamaResult> {
  switch (provider.kind) {
    case 'anthropic':     return callAnthropicProvider(provider.config, prompt, imageBase64, appName, imageSize, signal, webContext, desktopGoal, override)
    case 'openai':        return callOpenAILike(provider.config.baseUrl, provider.config.apiKey, provider.config.model, prompt, imageBase64, appName, imageSize, signal, webContext, desktopGoal, 'openai', override)
    case 'gemini':        return callGeminiProvider(provider.config, prompt, imageBase64, appName, imageSize, signal, webContext, desktopGoal, override)
    case 'openai-compat': return callOpenAILike(provider.config.baseUrl, provider.config.apiKey, provider.config.model, prompt, imageBase64, appName, imageSize, signal, webContext, desktopGoal, 'openai-compat', override)
    case 'cli':           return callCliProvider(provider.config, prompt, imageBase64, appName, imageSize, mode, signal)
    case 'ollama':
    default:              return callOllama(provider.model, prompt, imageBase64, appName, imageSize, signal, webContext, desktopGoal, override)
  }
}

function chooseSystemPrompt(prompt: string, webContext: string, desktopGoal: boolean): string {
  if (webContext) return buildGoalSystemPrompt(webContext)
  if (desktopGoal) return buildDesktopGoalSystemPrompt(extractGoal(prompt))
  return SYSTEM_PROMPT
}

function extractVisualHints(webContext: string): string[] {
  if (!webContext) return []
  const hints = new Set<string>()
  const skip = new Set(['Guide', 'App', 'Steps', 'Tip', 'To'])

  for (const match of webContext.matchAll(/"([^"]{2,48})"/g)) {
    const value = match[1].trim()
    if (!skip.has(value)) hints.add(value)
  }

  for (const match of webContext.matchAll(/\b[A-Z][A-Za-z0-9+&.-]*(?:\s+[A-Z][A-Za-z0-9+&.-]*){0,3}\b/g)) {
    const value = match[0].trim()
    if (!skip.has(value) && value.length >= 3) hints.add(value)
  }

  return [...hints].slice(0, 14)
}

function buildOllamaUserPrompt(prompt: string, appName: string, webContext: string, desktopGoal: boolean): string {
  const appLabel = appName || 'Unknown'
  const parts = [
    `Active window/app: ${appLabel}`,
    `Task: ${prompt}`,
  ]
  // Help the model understand "this app" = the active window
  if (/\b(this app|this window|this program)\b/i.test(prompt) && appName) {
    parts.push(`Note: "this app" refers to "${appLabel}". Look for its title bar, window frame, or any X/close button in the screenshot.`)
  }

  if (webContext) {
    const visualHints = extractVisualHints(webContext)
    parts.push(`Guide context for this task:
${webContext.slice(0, 1400)}`)
    if (visualHints.length > 0) {
      parts.push(`RAG visual target hints:
Look for these words or named UI elements in the screenshot: ${visualHints.join(', ')}.
If one is visible and relevant to the next unfinished guide step, return a tight box around that visible UI element.`)
    }
  } else if (desktopGoal) {
    parts.push('This is a local desktop workflow. Use only visible controls in the screenshot for the next action.')
  }

  parts.push(`Visual grounding instructions:
- Inspect the screenshot text and UI labels carefully, including side panels, toolboxes, menus, and timelines.
- Treat guide steps that are already visible/satisfied as completed, then select the next visible guide target.
- If the guide context names a visible control, tab, menu item, list item, or source item, return a tight box around that visible item.
- For drag-and-drop tasks, return the box around the visible source item first, and make the label say where to drag it.
- Return [0,0,0,0] only when there is no relevant visible next target anywhere in the screenshot.
- Return only JSON: {"box":[x1,y1,x2,y2],"label":"specific next action"}`)

  return parts.join('\n\n')
}

// ---------------------------------------------------------------------------
// Shared: make an AbortSignal combined with a timeout
// ---------------------------------------------------------------------------

function withTimeout(signal: AbortSignal, ms: number): AbortSignal {
  const timeoutSig = AbortSignal.timeout(ms)
  const any = (AbortSignal as { any?: (s: AbortSignal[]) => AbortSignal }).any
  return any ? any([signal, timeoutSig]) : signal
}

function wrapFetchError(err: unknown, label: string): Error {
  const msg = err instanceof Error ? err.message : String(err)
  if (msg.includes('abort') || msg.includes('cancel'))       return new Error('Query cancelled')
  if (msg.includes('fetch failed') || msg.includes('ECONNREFUSED')) return new Error(`${label}: connection refused — check network`)
  if (msg.includes('timeout') || msg.includes('TimeoutError'))  return new Error(`${label} timed out after ${API_TIMEOUT_MS / 1000}s`)
  return new Error(`${label}: ${msg}`)
}

// ---------------------------------------------------------------------------
// Anthropic provider
// ---------------------------------------------------------------------------

async function callAnthropicProvider(
  config: AnthropicProviderConfig,
  prompt: string,
  imageBase64: string,
  appName: string,
  imageSize: ImageSize | null,
  signal: AbortSignal,
  webContext = '',
  desktopGoal = false,
  override?: PromptOverride,
): Promise<OllamaResult> {
  if (!config.apiKey) throw new Error('Anthropic API key not set — open Settings (⚙) and add your key')
  const systemPrompt = override?.system ?? chooseSystemPrompt(prompt, webContext, desktopGoal)
  const userText = override?.user ?? buildOllamaUserPrompt(prompt, appName, webContext, desktopGoal)
  dbg('[anthropic] model:', config.model, '| app:', appName)

  let res: Response
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      signal: withTimeout(signal, API_TIMEOUT_MS),
      body: JSON.stringify({
        model: config.model,
        max_tokens: 400,
        system: systemPrompt,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 } },
            { type: 'text', text: userText },
          ],
        }],
      }),
    })
  } catch (err) { throw wrapFetchError(err, 'Anthropic') }

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`Anthropic HTTP ${res.status}: ${errText.slice(0, 200)}`)
  }

  const json = await res.json() as { content?: Array<{ type: string; text?: string }> }
  const raw = json?.content?.find(c => c.type === 'text')?.text ?? ''
  dbg('[anthropic] raw:', raw.slice(0, 200))
  return parseProviderText(raw, imageSize, 'anthropic')
}

// ---------------------------------------------------------------------------
// OpenAI / OpenAI-compatible provider
// ---------------------------------------------------------------------------

async function callOpenAILike(
  baseUrl: string,
  apiKey: string,
  model: string,
  prompt: string,
  imageBase64: string,
  appName: string,
  imageSize: ImageSize | null,
  signal: AbortSignal,
  webContext: string,
  desktopGoal: boolean,
  tag: string,
  override?: PromptOverride,
): Promise<OllamaResult> {
  if (tag === 'openai' && !apiKey) throw new Error('OpenAI API key not set — open Settings (⚙) and add your key')
  const systemPrompt = override?.system ?? chooseSystemPrompt(prompt, webContext, desktopGoal)
  const userText = override?.user ?? buildOllamaUserPrompt(prompt, appName, webContext, desktopGoal)
  dbg(`[${tag}] model:`, model, '| base:', baseUrl, '| app:', appName)

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`

  let res: Response
  try {
    res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers,
      signal: withTimeout(signal, API_TIMEOUT_MS),
      body: JSON.stringify({
        model,
        max_tokens: 400,
        temperature: 0,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}`, detail: 'high' } },
              { type: 'text', text: userText },
            ],
          },
        ],
      }),
    })
  } catch (err) { throw wrapFetchError(err, tag) }

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`${tag} HTTP ${res.status}: ${errText.slice(0, 200)}`)
  }

  const json = await res.json() as { choices?: Array<{ message?: { content?: string } }> }
  const raw = json?.choices?.[0]?.message?.content ?? ''
  dbg(`[${tag}] raw:`, raw.slice(0, 200))
  return parseProviderText(raw, imageSize, tag as OllamaResult['source'])
}

// ---------------------------------------------------------------------------
// Gemini provider
// ---------------------------------------------------------------------------

async function callGeminiProvider(
  config: GeminiProviderConfig,
  prompt: string,
  imageBase64: string,
  appName: string,
  imageSize: ImageSize | null,
  signal: AbortSignal,
  webContext = '',
  desktopGoal = false,
  override?: PromptOverride,
): Promise<OllamaResult> {
  if (!config.apiKey) throw new Error('Gemini API key not set — open Settings (⚙) and add your key')
  const systemPrompt = override?.system ?? chooseSystemPrompt(prompt, webContext, desktopGoal)
  const userText = override?.user ?? buildOllamaUserPrompt(prompt, appName, webContext, desktopGoal)
  dbg('[gemini] model:', config.model, '| app:', appName)

  let res: Response
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent?key=${config.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: withTimeout(signal, API_TIMEOUT_MS),
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{
            parts: [
              { inline_data: { mime_type: 'image/jpeg', data: imageBase64 } },
              { text: userText },
            ],
          }],
          generationConfig: { maxOutputTokens: 400, temperature: 0 },
        }),
      },
    )
  } catch (err) { throw wrapFetchError(err, 'Gemini') }

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 200)}`)
  }

  const json = await res.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> }
  const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  dbg('[gemini] raw:', raw.slice(0, 200))
  return parseProviderText(raw, imageSize, 'gemini')
}

// ---------------------------------------------------------------------------
// Shared: cloud-provider text → OllamaResult
// ---------------------------------------------------------------------------

function parseProviderText(raw: string, imageSize: ImageSize | null, source: OllamaResult['source']): OllamaResult {
  const stripped = stripThinkingAndFences(raw.trim())
  const candidates = [stripped, extractOutermostObject(stripped) ?? ''].filter(Boolean)

  for (const text of candidates) {
    try {
      const parsed = JSON.parse(text) as unknown
      const coerced = coerceResult(parsed)
      if (coerced) {
        const normalised = normaliseBox(coerced, imageSize)
        dbg(`[${source}] parsed box:`, JSON.stringify(normalised.target_box))
        if (!isZeroBox(normalised)) return { ...normalised, source, confidence: normalised.confidence ?? 0.7, verified: true }
        return { ...normalised, source, confidence: 0, verified: false }
      }
    } catch { /* try next */ }
  }

  // bare 4-number array fallback
  const arrMatch = stripped.match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/)
  if (arrMatch) {
    const box: [number, number, number, number] = [Number(arrMatch[1]), Number(arrMatch[2]), Number(arrMatch[3]), Number(arrMatch[4])]
    const result = normaliseBox({ target_box: box, instruction: 'Click the element' }, imageSize)
    if (!isZeroBox(result)) return { ...result, source, confidence: 0.5, verified: true }
  }

  dbg(`[${source}] could not parse response`)
  return { target_box: [0, 0, 0, 0], instruction: 'Could not parse model response', source, confidence: 0, verified: false }
}

// ---------------------------------------------------------------------------
// Ollama provider
// ---------------------------------------------------------------------------

async function callOllama(
  model: string,
  prompt: string,
  imageBase64: string,
  appName: string,
  imageSize: ImageSize | null,
  signal: AbortSignal,
  webContext = '',
  desktopGoal = false,
  override?: PromptOverride,
): Promise<OllamaResult> {
  const systemPrompt = override?.system ?? chooseSystemPrompt(prompt, webContext, desktopGoal)
  const userPrompt = override?.user ?? buildOllamaUserPrompt(prompt, appName, webContext, desktopGoal)
  dbg('[ollama] model:', model, '| app:', appName, '| goalMode:', Boolean(webContext || desktopGoal))
  if (webContext) dbg('[ollama] rag visual hints:', extractVisualHints(webContext).join(' | '))
  await ensureOllamaServer(signal)

  const body = JSON.stringify({
    model,
    stream: false,
    keep_alive: '30m',
    think: false,   // top-level for Qwen3 — inside options is ignored
    options: { temperature: 0, num_predict: 600, num_ctx: 8192, num_gpu: 999 },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt, images: [imageBase64] },
    ],
  })

  const doFetch = async (): Promise<Response> => {
    try {
      return await fetch(OLLAMA_CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: withTimeout(signal, OLLAMA_TIMEOUT_MS),
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      if (msg.includes('abort') || msg.includes('cancel'))                          throw new Error('Query cancelled')
      if (msg.includes('fetch failed') || msg.includes('ECONNREFUSED') || msg.includes('ENOENT')) throw new Error('Cue could not start its local AI service. Restart Cue or reinstall Ollama.')
      if (msg.includes('timeout') || msg.includes('TimeoutError'))                 throw new Error(`Ollama timed out after ${OLLAMA_TIMEOUT_MS / 1000}s`)
      throw err
    }
  }

  let response = await doFetch()
  if (response.status === 404) {
    await pullOllamaModel(model, signal)
    response = await doFetch()
    if (response.status === 404) throw new Error(`Cue could not download the local model "${model}". Check your internet connection and try again.`)
  }
  if (!response.ok) throw new Error(`Ollama returned HTTP ${response.status}`)

  const json = await response.json() as { message?: { content?: unknown; thinking?: unknown } }
  const rawCandidates = [
    String(json?.message?.content ?? '').trim(),
    String(json?.message?.thinking ?? '').trim(),
  ].filter(Boolean)

  for (const raw of rawCandidates) {
    dbg('[ollama] RAW (first 600):', raw.slice(0, 600))
    const stripped = stripThinkingAndFences(raw)
    for (const text of [stripped, extractOutermostObject(stripped) ?? ''].filter(Boolean)) {
      try {
        const parsed = JSON.parse(text) as unknown
        const coerced = coerceResult(parsed)
        if (coerced) {
          const normalised = normaliseBox(coerced, imageSize)
          if (!isZeroBox(normalised)) return { ...normalised, source: 'ollama', confidence: normalised.confidence ?? 0.7, verified: true }
          return { ...normalised, source: 'ollama', confidence: 0, verified: false }
        }
      } catch { /* try next */ }
    }
    const arrMatch = stripped.match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/)
    if (arrMatch) {
      const box: [number, number, number, number] = [Number(arrMatch[1]), Number(arrMatch[2]), Number(arrMatch[3]), Number(arrMatch[4])]
      const result = normaliseBox({ target_box: box, instruction: 'Click the element' }, imageSize)
      if (!isZeroBox(result)) return { ...result, source: 'ollama', confidence: 0.5, verified: true }
    }
  }

  return { target_box: [0, 0, 0, 0], instruction: 'Could not parse model response', source: 'ollama', confidence: 0, verified: false }
}

// ---------------------------------------------------------------------------
// CLI provider
// ---------------------------------------------------------------------------

async function callCliProvider(
  provider: CustomCliProviderConfig,
  prompt: string,
  imageBase64: string,
  appName: string,
  imageSize: ImageSize | null,
  mode: ProviderMode,
  signal: AbortSignal,
): Promise<OllamaResult> {
  if (!provider.command.trim()) throw new Error(`CLI provider "${provider.name}" has no command`)

  return new Promise<OllamaResult>((resolve, reject) => {
    const timeoutMs = Math.min(Math.max(Number(provider.timeoutMs) || 30_000, 5_000), 120_000)
    const child = spawn(provider.command, provider.args, { shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] })
    let stdout = '', stderr = '', finished = false
    let timer: ReturnType<typeof setTimeout>

    const finish = (err: Error | null, result?: OllamaResult): void => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      if (!child.killed) child.kill()
      if (err) reject(err)
      else if (result) resolve(result)
      else reject(new Error(`CLI provider "${provider.name}" returned no result`))
    }
    const abort = (): void => finish(new Error('Query cancelled'))
    timer = setTimeout(() => finish(new Error(`CLI provider "${provider.name}" timed out after ${Math.round(timeoutMs / 1000)}s`)), timeoutMs)

    signal.addEventListener('abort', abort, { once: true })
    child.on('error', err => finish(new Error(`CLI provider "${provider.name}" failed: ${err.message}`)))
    // Suppress stdin errors (e.g. EPIPE / write EOF when the child exits before reading)
    child.stdin.on('error', (err) => {
      dbg(`[cli] stdin error for "${provider.name}":`, err.message)
    })
    child.stdout.on('data', chunk => { stdout += String(chunk); if (stdout.length > 1_000_000) finish(new Error('Too much output')) })
    child.stderr.on('data', chunk => { stderr += String(chunk); if (stderr.length > 16_000) stderr = stderr.slice(-16_000) })
    child.on('close', code => {
      if (finished) return
      if (code !== 0) {
        const out = (stderr || stdout).slice(0, 240)
        finish(new Error(`CLI provider "${provider.name}" exited ${code}${out ? `: ${out}` : ''} — make sure it reads JSON from stdin and writes a bounding-box JSON to stdout`))
        return
      }
      try {
        const coerced = coerceResult(JSON.parse(stripThinkingAndFences(stdout)) as unknown)
        if (!coerced) throw new Error('missing target_box')
        finish(null, { ...normaliseBox(coerced, imageSize), source: 'cli' })
      } catch (err) {
        finish(new Error(`CLI provider "${provider.name}" invalid JSON: ${err instanceof Error ? err.message : String(err)}`))
      }
    })
    // Write payload — guarded in case child already exited
    try {
      child.stdin.end(JSON.stringify({ prompt, appName, imageBase64, imageMime: 'image/jpeg', mode }))
    } catch (err) {
      dbg(`[cli] stdin.end failed for "${provider.name}":`, err instanceof Error ? err.message : String(err))
    }
  })
}

// ---------------------------------------------------------------------------
// Ollama model pull
// ---------------------------------------------------------------------------

async function ollamaIsReachable(timeoutMs = 1500): Promise<boolean> {
  try {
    const response = await fetch('http://localhost:11434/api/tags', {
      signal: AbortSignal.timeout(timeoutMs),
    })
    return response.ok
  } catch {
    return false
  }
}

async function ensureOllamaServer(signal: AbortSignal): Promise<void> {
  if (await ollamaIsReachable()) return
  if (ollamaStartPromise) return ollamaStartPromise

  ollamaStartPromise = (async () => {
    const exe = ollamaCandidates()[0]
    if (!exe) {
      throw new Error('Cue needs Ollama for on-device AI, but it is not installed. Install Ollama once, then reopen Cue.')
    }

    dbg('[ollama] starting local service with', exe)
    const child = spawn(exe, ['serve'], {
      shell: false,
      windowsHide: true,
      detached: true,
      stdio: 'ignore',
    })
    child.once('error', err => dbg('[ollama] local service process error:', formatError(err)))
    child.unref()

    const deadline = Date.now() + OLLAMA_START_TIMEOUT_MS
    while (Date.now() < deadline) {
      if (signal.aborted) throw new Error('Query cancelled')
      if (await ollamaIsReachable()) {
        dbg('[ollama] local service ready')
        return
      }
      await delay(400)
    }
    throw new Error('Cue could not start its local AI service. Restart Cue or reinstall Ollama.')
  })().finally(() => { ollamaStartPromise = null })

  return ollamaStartPromise
}

async function pullOllamaModel(model: string, signal: AbortSignal): Promise<void> {
  await ensureOllamaServer(signal)
  const errors: string[] = []
  for (const exe of ollamaCandidates()) {
    try { await runOllamaPull(exe, model, signal); return }
    catch (err) { errors.push(err instanceof Error ? err.message : String(err)) }
  }
  throw new Error(`Cue could not download the local model "${model}". Check your internet connection and try again.${errors[0] ? ` (${errors[0]})` : ''}`)
}

function ollamaCandidates(): string[] {
  return Array.from(new Set([...buildOllamaCandidatePaths(), 'ollama']))
    .filter(c => c === 'ollama' || existsSync(c))
}

async function runOllamaPull(exe: string, model: string, signal: AbortSignal): Promise<void> {
  dbg('[ollama] pulling', model, 'with', exe)
  return new Promise<void>((resolve, reject) => {
    const child = spawn(exe, ['pull', model], { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let output = '', finished = false
    let timer: ReturnType<typeof setTimeout>

    const finish = (err: Error | null): void => {
      if (finished) return; finished = true
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      if (!child.killed) child.kill()
      if (err) reject(err); else resolve()
    }
    const abort = (): void => finish(new Error('Query cancelled'))
    timer = setTimeout(() => finish(new Error(`ollama pull ${model} timed out`)), OLLAMA_PULL_TIMEOUT_MS)
    signal.addEventListener('abort', abort, { once: true })
    child.on('error', err => finish(new Error(`${exe}: ${err.message}`)))
    const append = (chunk: unknown): void => { output += String(chunk).replace(/\s+/g, ' '); if (output.length > 4000) output = output.slice(-4000) }
    child.stdout.on('data', append)
    child.stderr.on('data', append)
    child.on('close', code => {
      if (code === 0) { dbg('[ollama] pulled', model); finish(null) }
      else finish(new Error(`${exe} pull exited ${code}${output ? `: ${output.trim().slice(-300)}` : ''}`))
    })
  })
}

// ---------------------------------------------------------------------------
// Result parsing utilities
// ---------------------------------------------------------------------------

function getImageSize(imageBase64: string): ImageSize | null {
  try {
    const image = nativeImage.createFromBuffer(Buffer.from(imageBase64, 'base64'))
    const size = image.getSize()
    return size.width > 0 && size.height > 0 ? size : null
  } catch { return null }
}

function stripThinkingAndFences(value: string): string {
  let s = value.trim()
  // Remove complete <think>...</think> blocks
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '')
  // Remove unclosed <think> tag to end-of-string (response truncated mid-think)
  s = s.replace(/<think>[\s\S]*/gi, '')
  s = s.trim()
  // Strip markdown code fences
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
  return s
}

function extractOutermostObject(text: string): string | null {
  const start = text.indexOf('{')
  if (start === -1) return null
  let depth = 0, inString = false, escape = false
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    if (escape) { escape = false; continue }
    if (ch === '\\' && inString) { escape = true; continue }
    if (ch === '"') { inString = !inString; continue }
    if (inString) continue
    if (ch === '{') depth++
    else if (ch === '}') { depth--; if (depth === 0) return text.slice(start, i + 1) }
  }
  return null
}

function coerceResult(value: unknown): OllamaResult | null {
  if (Array.isArray(value)) {
    if (isNumericQuad(value)) return { target_box: toQuad(value), instruction: 'Click the element' }
    for (const item of value) { const r = coerceResult(item); if (r) return r }
    return null
  }
  if (!value || typeof value !== 'object') return null
  const obj = value as Record<string, unknown>

  const rawBox = obj.target_box ?? obj.box ?? obj.target ?? obj.bbox_2d ?? obj.bounding_box ?? obj.bbox ?? obj.coordinates
  let targetBox: [number, number, number, number] | null = null

  if (isNumericQuad(rawBox))      targetBox = toQuad(rawBox as unknown[])
  else if (isNamedBox(rawBox))    targetBox = namedBoxToXY(rawBox as Record<string, unknown>)
  else if (!rawBox && isNamedBox(obj)) targetBox = namedBoxToXY(obj)
  if (!targetBox) return null

  const rawInstruction =
    typeof obj.instruction === 'string' ? obj.instruction :
    typeof obj.label       === 'string' ? obj.label :
    typeof obj.action      === 'string' ? obj.action : ''
  const instruction = rawInstruction && !/^short action$/i.test(rawInstruction.trim()) ? rawInstruction : 'Click the element'

  const confidence = Number(obj.confidence)
  const verified = typeof obj.verified === 'boolean' ? obj.verified : undefined
  const rawPoint = obj.target_point ?? obj.point ?? obj.center
  const targetPoint = isNamedPoint(rawPoint)
    ? { x: Number((rawPoint as Record<string,unknown>).x), y: Number((rawPoint as Record<string,unknown>).y) }
    : undefined

  return {
    target_box: targetBox, target_point: targetPoint, instruction,
    confidence: Number.isFinite(confidence) ? clamp(confidence, 0, 1) : undefined,
    verified,
  }
}

function isNumericQuad(v: unknown): v is unknown[] {
  return Array.isArray(v) && v.length === 4 && v.every(x => Number.isFinite(Number(x)))
}
function toQuad(v: unknown[]): [number, number, number, number] {
  return v.map(Number) as [number, number, number, number]
}
function isNamedBox(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== 'object') return false
  const b = v as Record<string, unknown>
  return ['x1', 'y1', 'x2', 'y2'].every(k => Number.isFinite(Number(b[k])))
}
function namedBoxToXY(b: Record<string, unknown>): [number, number, number, number] {
  return [Number(b.x1), Number(b.y1), Number(b.x2), Number(b.y2)]
}
function isNamedPoint(v: unknown): boolean {
  if (!v || typeof v !== 'object') return false
  const p = v as Record<string, unknown>
  return Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))
}

function normaliseBox(result: OllamaResult, imageSize: ImageSize | null): OllamaResult {
  let [x1, y1, x2, y2] = result.target_box.map(Number) as [number, number, number, number]

  if ([x1, y1, x2, y2].every(v => v === 0)) {
    return { ...result, target_box: [0, 0, 0, 0], target_point: { x: 0, y: 0 }, instruction: result.instruction || 'Not visible' }
  }

  if ([x1, y1, x2, y2].every(v => v >= 0 && v <= 1)) {
    x1 *= 1000; y1 *= 1000; x2 *= 1000; y2 *= 1000
  } else if (![x1, y1, x2, y2].every(v => v >= 0 && v <= 1000) && imageSize) {
    x1 = (x1 / imageSize.width) * 1000;  y1 = (y1 / imageSize.height) * 1000
    x2 = (x2 / imageSize.width) * 1000;  y2 = (y2 / imageSize.height) * 1000
  }

  let ymin = clamp(Math.round(y1), 0, 1000), xmin = clamp(Math.round(x1), 0, 1000)
  let ymax = clamp(Math.round(y2), 0, 1000), xmax = clamp(Math.round(x2), 0, 1000)
  if (ymax < ymin) [ymin, ymax] = [ymax, ymin]
  if (xmax < xmin) [xmin, xmax] = [xmax, xmin]

  const cx = Math.round((xmin + xmax) / 2), cy = Math.round((ymin + ymax) / 2)
  const point = result.target_point && Number.isFinite(result.target_point.x) && Number.isFinite(result.target_point.y)
    ? normalisePoint(result.target_point, imageSize) ?? { x: cx, y: cy }
    : { x: cx, y: cy }

  return {
    ...result,
    target_box: [ymin, xmin, ymax, xmax],
    target_point: point,
    instruction: typeof result.instruction === 'string' && result.instruction.trim()
      ? clampInstruction(result.instruction) : 'Click the element',
  }
}

function normalisePoint(point: { x: number; y: number }, imageSize: ImageSize | null): { x: number; y: number } | null {
  let { x, y } = point
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  if (x >= 0 && x <= 1 && y >= 0 && y <= 1) { x *= 1000; y *= 1000 }
  else if ((x > 1000 || y > 1000) && imageSize) { x = (x / imageSize.width) * 1000; y = (y / imageSize.height) * 1000 }
  return { x: clamp(Math.round(x), 0, 1000), y: clamp(Math.round(y), 0, 1000) }
}

function isZeroBox(r: OllamaResult): boolean { return r.target_box.every(v => Number(v) === 0) }

function isSupportedVisualResult(r: OllamaResult | null | undefined): r is OllamaResult {
  if (!r || isZeroBox(r)) return false
  const [ymin, xmin, ymax, xmax] = r.target_box
  if (![ymin, xmin, ymax, xmax].every(v => Number.isFinite(v) && v >= 0 && v <= 1000)) return false
  const w = xmax - xmin, h = ymax - ymin
  const areaFraction = (w / 1000) * (h / 1000)
  return w >= 3 && h >= 3 && w <= 980 && h <= 980 && areaFraction <= 0.7
}

function notVisibleResult(msg = 'Not visible or ambiguous — scroll or describe it differently'): OllamaResult {
  return { target_box: [0, 0, 0, 0], target_point: { x: 0, y: 0 }, instruction: msg, source: 'ollama', confidence: 0, verified: false }
}

function localizationFailureResult(target: string): OllamaResult {
  const understood = clampInstruction(target)
  return notVisibleResult(`Understood the next action, but could not precisely locate it: ${understood}`)
}

function clampInstruction(value: unknown): string {
  if (typeof value !== 'string' || !value) return 'Click the element'
  const s = value.replace(/\s+/g, ' ').trim()
  return s.length > 240 ? `${s.slice(0, 237)}...` : s
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

// ---------------------------------------------------------------------------
// Model warm-up
// ---------------------------------------------------------------------------

function warmVisionModel(): void {
  setTimeout(() => {
    const provider = getActiveProvider()
    if (provider.kind !== 'ollama') return
    const controller = new AbortController()
    void (async () => {
      await ensureOllamaServer(controller.signal)
      await Promise.allSettled([
        pullOllamaModel(provider.model, controller.signal),
        pullOllamaModel(DEFAULT_EMBED_MODEL, controller.signal),
      ])
      await fetch(OLLAMA_CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: provider.model, stream: false, keep_alive: '30m',
          options: { temperature: 0, num_predict: 1, num_ctx: 512, num_gpu: 999, think: false },
          messages: [{ role: 'user', content: 'ok' }],
        }),
        signal: AbortSignal.timeout(60_000),
      })
      dbg('[ollama] local models ready:', provider.model, DEFAULT_EMBED_MODEL)
    })().catch(err => dbg('[ollama] automatic setup skipped:', formatError(err)))
  }, 2500)
}

app.whenReady().then(async () => {
  initLog()
  installProcessDiagnostics()
  initSettings()
  initCache()
  initGuides()
  indexUserGuides(listGuides())
  invalidateCorpusVectors()
  setupIpcHandlers()
  await createOverlayWindow()
  registerHotkey()
  warmVisionModel()
  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) await createOverlayWindow()
  })
}).catch((err) => {
  initLog()
  dbg('[fatal] startup failed', formatError(err))
  app.quit()
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  closeCache()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
