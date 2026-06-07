import { contextBridge, ipcRenderer } from 'electron'
import type { AppSettings, CustomCliProviderConfig, OllamaQueryPayload, OllamaResult, ProviderTestResult, DetectedCli, Guide, GuideDraft, GuideFileResult, ClickPoint, ClickResult } from '../main/types'

contextBridge.exposeInMainWorld('electronAPI', {
  captureScreen: (): Promise<string> =>
    ipcRenderer.invoke('capture-screen'),

  toggleClickThrough: (ignore: boolean): Promise<void> =>
    ipcRenderer.invoke('toggle-click-through', ignore),

  queryOllama: (payload: OllamaQueryPayload): Promise<OllamaResult> =>
    ipcRenderer.invoke('query-ollama', payload),

  cancelQuery: (): Promise<void> =>
    ipcRenderer.invoke('cancel-query'),

  getModel: (): Promise<string> =>
    ipcRenderer.invoke('get-model'),

  getActiveApp: (): Promise<string> =>
    ipcRenderer.invoke('get-active-app'),

  getSettings: (): Promise<AppSettings> =>
    ipcRenderer.invoke('get-settings'),

  saveSettings: (settings: AppSettings): Promise<AppSettings> =>
    ipcRenderer.invoke('save-settings', settings),

  testProvider: (provider: CustomCliProviderConfig): Promise<ProviderTestResult> =>
    ipcRenderer.invoke('test-provider', provider),

  detectCliProviders: (): Promise<DetectedCli[]> =>
    ipcRenderer.invoke('detect-cli-providers'),

  enterGuidance: (): Promise<void> =>
    ipcRenderer.invoke('enter-guidance'),

  dismissOverlay: (): Promise<void> =>
    ipcRenderer.invoke('dismiss-overlay'),

  // ── Saved Walkthroughs (Guides) ──────────────────────────────────────────
  listGuides: (): Promise<Guide[]> =>
    ipcRenderer.invoke('guides-list'),

  saveGuide: (draft: GuideDraft): Promise<Guide> =>
    ipcRenderer.invoke('guides-save', draft),

  deleteGuide: (id: string): Promise<void> =>
    ipcRenderer.invoke('guides-delete', id),

  exportGuide: (id: string): Promise<GuideFileResult> =>
    ipcRenderer.invoke('guides-export', id),

  importGuide: (): Promise<GuideFileResult> =>
    ipcRenderer.invoke('guides-import'),

  // ── Auto-execution ───────────────────────────────────────────────────────
  performClick: (point: ClickPoint): Promise<ClickResult> =>
    ipcRenderer.invoke('perform-click', point),

  // ── Licensing ────────────────────────────────────────────────────────────
  onActivate: (callback: (appName: string) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, appName: string): void => callback(appName)
    ipcRenderer.on('activate-overlay', handler)
    return () => ipcRenderer.removeListener('activate-overlay', handler)
  },

  onForceDismiss: (callback: () => void): (() => void) => {
    const handler = (): void => callback()
    ipcRenderer.on('force-dismiss', handler)
    return () => ipcRenderer.removeListener('force-dismiss', handler)
  },

  onNextStep: (callback: () => void): (() => void) => {
    const handler = (): void => callback()
    ipcRenderer.on('next-step', handler)
    return () => ipcRenderer.removeListener('next-step', handler)
  },
})
