import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type {
  AppSettings,
  CustomCliProviderConfig,
  OpenAICompatProviderConfig,
  DetectedCli,
  ProviderTestResult,
  Guide,
} from '../types'

// ── Preset catalogs ───────────────────────────────────────────────────────────

const OLLAMA_PRESETS = [
  { model: 'qwen3-vl:2b-instruct', label: 'Fast  / qwen3-vl:2b' },
  { model: 'qwen3-vl:4b-instruct', label: 'Balanced / qwen3-vl:4b' },
  { model: 'qwen3-vl:8b-instruct', label: 'Accurate / qwen3-vl:8b' },
]

const ANTHROPIC_MODELS = [
  'claude-opus-4-6',
  'claude-sonnet-4-6',
  'claude-haiku-4-5-20251001',
  'claude-3-5-sonnet-20241022',
  'claude-3-5-haiku-20241022',
]

const OPENAI_MODELS = [
  'gpt-4o',
  'gpt-4o-mini',
  'gpt-4.1',
  'gpt-4.1-mini',
]

const GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-pro',
  'gemini-1.5-flash',
]

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  isLoading: boolean
  error: string | null
  modelName: string
  activeApp?: string
  settings: AppSettings | null
  guides: Guide[]
  onDevice: boolean
  showOnboarding: boolean
  onCompleteOnboarding: () => void
  onSaveSettings: (settings: AppSettings) => Promise<AppSettings>
  onTestProvider: (provider: CustomCliProviderConfig) => Promise<ProviderTestResult>
  onSubmit: (prompt: string) => void
  onStartGuide: (guide: Guide) => void
  onImportGuide: () => Promise<string>
  onExportGuide: (id: string) => Promise<string>
  onDeleteGuide: (id: string) => Promise<void>
  onDismiss: () => void
  onCancel: () => void
  ragHit?: string | null
  onRetryWithoutGuide?: () => void
}

// ── Icons ─────────────────────────────────────────────────────────────────────

function SearchIcon(): React.JSX.Element {
  return <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5"/><path d="M11.5 11.5 16 16"/></svg>
}
function CloseIcon(): React.JSX.Element {
  return <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.2 3.2 10.8 10.8M10.8 3.2 3.2 10.8"/></svg>
}
function GearIcon(): React.JSX.Element {
  return <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true"><path d="M7.5 5.1a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8Z"/><path d="M7.5 1.5v1.7M7.5 11.8v1.7M2.5 4l1.5 1M11 10l1.5 1M12.5 4l-1.5 1M4 10l-1.5 1M1.8 7.5h1.7M11.5 7.5h1.7"/></svg>
}
function PlusIcon(): React.JSX.Element {
  return <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2.5v9M2.5 7h9"/></svg>
}
function TrashIcon(): React.JSX.Element {
  return <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.7 4h8.6M5.5 4V2.7h3V4M4 4.7l.5 7h5l.5-7M6 6.3v3.8M8 6.3v3.8"/></svg>
}
function ScanIcon(): React.JSX.Element {
  return <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1.5 4.5V2.5h2M10.5 2.5h2v2M12.5 9.5v2h-2M3.5 11.5h-2v-2M4 7h6"/></svg>
}
function EyeOffIcon(): React.JSX.Element {
  return <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M6 6a1.5 1.5 0 0 0 2 2M3 4.5A7.5 7.5 0 0 0 2 7s2 4 5 4a5 5 0 0 0 2.7-.8M5 3.3A5 5 0 0 1 7 3c3 0 5 4 5 4a9 9 0 0 1-1.1 1.7"/></svg>
}

// ── Loader ────────────────────────────────────────────────────────────────────

function Loader({ elapsed, onCancel }: { elapsed: number; onCancel: () => void }): React.JSX.Element {
  const label = elapsed < 4 ? 'Reading screen...' : elapsed < 12 ? 'Finding element...' : 'Still thinking...'
  return (
    <div className="cue-loader">
      <motion.span className="cue-loader-ring" animate={{ rotate: 360 }} transition={{ duration: 0.85, repeat: Infinity, ease: 'linear' }} />
      <div className="cue-loader-copy">
        <motion.span className="cue-loader-scan" animate={{ x: ['-20%', '120%'] }} transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }} />
        <span>{label}{elapsed >= 2 && <span className="cue-elapsed"> {elapsed}s</span>}</span>
      </div>
      <button type="button" className="cue-cancel-button" onClick={onCancel} title="Cancel (Esc)">Cancel</button>
    </div>
  )
}

// ── Helper: mask API key ──────────────────────────────────────────────────────

function maskKey(key: string): string {
  if (!key || key.length < 8) return key ? '•'.repeat(key.length) : ''
  return `${key.slice(0, 4)}${'•'.repeat(Math.min(key.length - 8, 10))}${key.slice(-4)}`
}

// ── Helper: CLI arg parsing/formatting ───────────────────────────────────────

function formatArgs(args: string[]): string {
  return args.map(arg => /\s/.test(arg) ? JSON.stringify(arg) : arg).join(' ')
}

function parseArgs(value: string): string[] {
  const trimmed = value.trim()
  if (!trimmed) return []
  if (trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed) as unknown
    if (!Array.isArray(parsed) || parsed.some(item => typeof item !== 'string')) throw new Error('Args must be a string array')
    return parsed
  }
  return Array.from(trimmed.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g))
    .map(match => match[1] ?? match[2] ?? match[3])
    .filter(Boolean)
}

// ── Settings clone helpers ────────────────────────────────────────────────────

function cloneSettings(s: AppSettings): AppSettings {
  return {
    activeProviderId: s.activeProviderId,
    ollama:    { ...s.ollama },
    anthropic: { ...s.anthropic },
    openai:    { ...s.openai },
    gemini:    { ...s.gemini },
    openAICompatProviders: s.openAICompatProviders.map(p => ({ ...p })),
    customCliProviders:    s.customCliProviders.map(p => ({ ...p, args: [...p.args] })),
    simpleMode: s.simpleMode,
    autoRun: s.autoRun,
    onboarded: s.onboarded,
  }
}

function createOpenAICompatProvider(): OpenAICompatProviderConfig {
  return { id: `oai-compat-${Date.now().toString(36)}`, name: 'Custom endpoint', apiKey: '', model: 'gpt-4o', baseUrl: 'http://localhost:1234/v1' }
}

function createCliProvider(): CustomCliProviderConfig {
  return { id: `cli-${Date.now().toString(36)}`, name: 'Custom CLI', command: '', args: [], timeoutMs: 30_000 }
}

// ── Settings panel ────────────────────────────────────────────────────────────

type SettingsTab = 'general' | 'ollama' | 'cloud' | 'custom'

interface SettingsPanelProps {
  draft: AppSettings
  settingsStatus: string
  saving: boolean
  onChange: (updater: (s: AppSettings) => AppSettings) => void
  onSave: () => void
  onTest: (provider: CustomCliProviderConfig) => void
  onDetect: () => void
  detecting: boolean
  detectedCLIs: DetectedCli[]
}

function SettingsPanel({
  draft, settingsStatus, saving,
  onChange, onSave, onTest, onDetect, detecting, detectedCLIs,
}: SettingsPanelProps): React.JSX.Element {
  const [tab, setTab] = useState<SettingsTab>('general')
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({})

  const providerOptions = useMemo(() => {
    const opts = [
      { id: 'ollama',    label: 'Ollama (local)' },
      { id: 'anthropic', label: `Anthropic${draft.anthropic.apiKey ? ' ✓' : ''}` },
      { id: 'openai',    label: `OpenAI${draft.openai.apiKey ? ' ✓' : ''}` },
      { id: 'gemini',    label: `Gemini${draft.gemini.apiKey ? ' ✓' : ''}` },
    ]
    draft.openAICompatProviders.forEach(p => opts.push({ id: p.id, label: p.name }))
    draft.customCliProviders.forEach(p => opts.push({ id: p.id, label: `CLI: ${p.name}` }))
    return opts
  }, [draft])

  const toggleKey = (key: string): void => setShowKeys(prev => ({ ...prev, [key]: !prev[key] }))

  const updateOAICompat = (id: string, patch: Partial<OpenAICompatProviderConfig>): void =>
    onChange(s => ({ ...s, openAICompatProviders: s.openAICompatProviders.map(p => p.id === id ? { ...p, ...patch } : p) }))

  const updateCLI = (id: string, patch: Partial<CustomCliProviderConfig>): void =>
    onChange(s => ({ ...s, customCliProviders: s.customCliProviders.map(p => p.id === id ? { ...p, ...patch } : p) }))

  return (
    <motion.section
      className="cue-settings-panel"
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      {/* Active provider selector */}
      <label className="cue-field">
        <span>Active provider</span>
        <select value={draft.activeProviderId} onChange={e => onChange(s => ({ ...s, activeProviderId: e.target.value }))}>
          {providerOptions.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </label>

      {/* Tab nav */}
      <div className="cue-tab-row">
        {(['general', 'ollama', 'cloud', 'custom'] as SettingsTab[]).map(t => (
          <button key={t} type="button" className={`cue-tab${tab === t ? ' cue-tab--active' : ''}`} onClick={() => setTab(t)}>
            {t === 'general' ? 'General' : t === 'ollama' ? 'Ollama' : t === 'cloud' ? 'Cloud APIs' : 'Custom'}
          </button>
        ))}
      </div>

      {/* ── General tab ── */}
      {tab === 'general' && (
        <div className="cue-settings-grid">
          <label className="cue-field cue-field--wide" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span>Simple Mode</span>
              <span style={{ fontSize: 11, fontWeight: 400, color: 'rgba(255,255,255,0.45)' }}>Large text, high contrast, minimal — best for non-technical users.</span>
            </span>
            <input
              type="checkbox"
              checked={draft.simpleMode}
              onChange={e => onChange(s => ({ ...s, simpleMode: e.target.checked }))}
              style={{ width: 18, height: 18, flexShrink: 0, cursor: 'pointer' }}
            />
          </label>

          <label className="cue-field cue-field--wide" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span>“Do it for me” (auto-click)</span>
              <span style={{ fontSize: 11, fontWeight: 400, color: 'rgba(255,255,255,0.45)' }}>Hands-free clicks the target for the user. Only turn on with their consent.</span>
            </span>
            <select
              value={draft.autoRun}
              onChange={e => onChange(s => ({ ...s, autoRun: e.target.value === 'auto' ? 'auto' : 'ask' }))}
              style={{ flexShrink: 0, minWidth: 150 }}
            >
              <option value="ask">Ask first (recommended)</option>
              <option value="auto">Hands-free (auto-click)</option>
            </select>
          </label>
        </div>
      )}

      {/* ── Ollama tab ── */}
      {tab === 'ollama' && (
        <div className="cue-settings-grid">
          <label className="cue-field">
            <span>Model</span>
            <select value={draft.ollama.model} onChange={e => onChange(s => ({ ...s, ollama: { kind: 'ollama', model: e.target.value } }))}>
              {OLLAMA_PRESETS.map(p => <option key={p.model} value={p.model}>{p.label}</option>)}
              {!OLLAMA_PRESETS.some(p => p.model === draft.ollama.model) && (
                <option value={draft.ollama.model}>{draft.ollama.model}</option>
              )}
            </select>
          </label>
          <label className="cue-field cue-field--wide">
            <span>Custom model name</span>
            <input
              value={draft.ollama.model}
              placeholder="e.g. llava:13b"
              onChange={e => onChange(s => ({ ...s, ollama: { kind: 'ollama', model: e.target.value } }))}
            />
          </label>
        </div>
      )}

      {/* ── Cloud APIs tab ── */}
      {tab === 'cloud' && (
        <div className="cue-cloud-section">

          {/* Anthropic */}
          <div className="cue-cloud-group">
            <div className="cue-cloud-group-title">Anthropic (Claude)</div>
            <div className="cue-settings-grid">
              <label className="cue-field cue-field--wide">
                <span>API Key</span>
                <div className="cue-key-row">
                  <input
                    type={showKeys['anthropic'] ? 'text' : 'password'}
                    value={draft.anthropic.apiKey}
                    placeholder="sk-ant-..."
                    onChange={e => onChange(s => ({ ...s, anthropic: { ...s.anthropic, apiKey: e.target.value } }))}
                  />
                  <button type="button" className="cue-icon-button" title="Toggle visibility" onClick={() => toggleKey('anthropic')}>
                    <EyeOffIcon />
                  </button>
                </div>
              </label>
              <label className="cue-field">
                <span>Model</span>
                <select value={draft.anthropic.model} onChange={e => onChange(s => ({ ...s, anthropic: { ...s.anthropic, model: e.target.value } }))}>
                  {ANTHROPIC_MODELS.map(m => <option key={m} value={m}>{m}</option>)}
                  {!ANTHROPIC_MODELS.includes(draft.anthropic.model) && <option value={draft.anthropic.model}>{draft.anthropic.model}</option>}
                </select>
              </label>
            </div>
          </div>

          {/* OpenAI */}
          <div className="cue-cloud-group">
            <div className="cue-cloud-group-title">OpenAI (GPT-4o)</div>
            <div className="cue-settings-grid">
              <label className="cue-field cue-field--wide">
                <span>API Key</span>
                <div className="cue-key-row">
                  <input
                    type={showKeys['openai'] ? 'text' : 'password'}
                    value={draft.openai.apiKey}
                    placeholder="sk-..."
                    onChange={e => onChange(s => ({ ...s, openai: { ...s.openai, apiKey: e.target.value } }))}
                  />
                  <button type="button" className="cue-icon-button" title="Toggle visibility" onClick={() => toggleKey('openai')}>
                    <EyeOffIcon />
                  </button>
                </div>
              </label>
              <label className="cue-field">
                <span>Model</span>
                <select value={draft.openai.model} onChange={e => onChange(s => ({ ...s, openai: { ...s.openai, model: e.target.value } }))}>
                  {OPENAI_MODELS.map(m => <option key={m} value={m}>{m}</option>)}
                  {!OPENAI_MODELS.includes(draft.openai.model) && <option value={draft.openai.model}>{draft.openai.model}</option>}
                </select>
              </label>
              <label className="cue-field cue-field--wide">
                <span>Base URL (for compatible APIs)</span>
                <input
                  value={draft.openai.baseUrl}
                  placeholder="https://api.openai.com/v1"
                  onChange={e => onChange(s => ({ ...s, openai: { ...s.openai, baseUrl: e.target.value } }))}
                />
              </label>
            </div>
          </div>

          {/* Gemini */}
          <div className="cue-cloud-group">
            <div className="cue-cloud-group-title">Google Gemini</div>
            <div className="cue-settings-grid">
              <label className="cue-field cue-field--wide">
                <span>API Key</span>
                <div className="cue-key-row">
                  <input
                    type={showKeys['gemini'] ? 'text' : 'password'}
                    value={draft.gemini.apiKey}
                    placeholder="AIza..."
                    onChange={e => onChange(s => ({ ...s, gemini: { ...s.gemini, apiKey: e.target.value } }))}
                  />
                  <button type="button" className="cue-icon-button" title="Toggle visibility" onClick={() => toggleKey('gemini')}>
                    <EyeOffIcon />
                  </button>
                </div>
              </label>
              <label className="cue-field">
                <span>Model</span>
                <select value={draft.gemini.model} onChange={e => onChange(s => ({ ...s, gemini: { ...s.gemini, model: e.target.value } }))}>
                  {GEMINI_MODELS.map(m => <option key={m} value={m}>{m}</option>)}
                  {!GEMINI_MODELS.includes(draft.gemini.model) && <option value={draft.gemini.model}>{draft.gemini.model}</option>}
                </select>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ── Custom tab ── */}
      {tab === 'custom' && (
        <div className="cue-cloud-section">

          {/* OpenAI-compatible endpoints */}

          <div className="cue-cloud-group">
            <div className="cue-cloud-group-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>OpenAI-compatible endpoints</span>
              <button type="button" className="cue-secondary-button" onClick={() => onChange(s => ({ ...s, openAICompatProviders: [...s.openAICompatProviders, createOpenAICompatProvider()] }))}>
                <PlusIcon /> Add
              </button>
            </div>
            {draft.openAICompatProviders.map(p => (
              <div className="cue-cli-row" key={p.id}>
                <label className="cue-field"><span>Name</span><input value={p.name} onChange={e => updateOAICompat(p.id, { name: e.target.value })} /></label>
                <label className="cue-field cue-field--wide">
                  <span>API Key</span>
                  <div className="cue-key-row">
                    <input type={showKeys[p.id] ? 'text' : 'password'} value={p.apiKey} placeholder="(optional)" onChange={e => updateOAICompat(p.id, { apiKey: e.target.value })} />
                    <button type="button" className="cue-icon-button" onClick={() => toggleKey(p.id)}><EyeOffIcon /></button>
                  </div>
                </label>
                <label className="cue-field cue-field--wide"><span>Base URL</span><input value={p.baseUrl} onChange={e => updateOAICompat(p.id, { baseUrl: e.target.value })} /></label>
                <label className="cue-field"><span>Model</span><input value={p.model} onChange={e => updateOAICompat(p.id, { model: e.target.value })} /></label>
                <div className="cue-cli-actions">
                  <button type="button" className="cue-icon-button" title="Remove" onClick={() => onChange(s => ({ ...s, openAICompatProviders: s.openAICompatProviders.filter(x => x.id !== p.id), activeProviderId: s.activeProviderId === p.id ? 'ollama' : s.activeProviderId }))}>
                    <TrashIcon />
                  </button>
                </div>
              </div>
            ))}
            {draft.openAICompatProviders.length === 0 && (
              <p className="cue-empty-hint">Groq, Together, LM Studio (localhost:1234), etc.</p>
            )}
          </div>

          {/* Custom CLI providers */}
          <div className="cue-cloud-group">
            <div className="cue-cloud-group-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Custom CLI providers</span>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button type="button" className="cue-secondary-button" disabled={detecting} onClick={onDetect} title="Scan for installed AI tools">
                  <ScanIcon /> {detecting ? 'Scanning...' : 'Detect'}
                </button>
                <button type="button" className="cue-secondary-button" onClick={() => onChange(s => ({ ...s, customCliProviders: [...s.customCliProviders, createCliProvider()] }))}>
                  <PlusIcon /> Add
                </button>
              </div>
            </div>

            {detectedCLIs.length > 0 && (
              <div className="cue-detected-list">
                {detectedCLIs.map(d => (
                  <span key={d.command} className="cue-detected-badge" title={d.version ? `${d.command} - ${d.version}` : d.command}>
                    {'✓'} {d.name}
                    <button type="button" className="cue-detected-add" title="Add as CLI provider" onClick={() => {
                      const exists = draft.customCliProviders.some(p => p.command === d.command)
                      if (!exists) onChange(s => ({
                        ...s,
                        customCliProviders: [...s.customCliProviders, { id: `cli-${Date.now().toString(36)}`, name: d.name, command: d.command, args: [], timeoutMs: 30_000 }],
                      }))
                    }}>
                      +
                    </button>
                  </span>
                ))}
              </div>
            )}

            {draft.customCliProviders.map(provider => (
              <div className="cue-cli-row" key={provider.id}>
                <label className="cue-field"><span>Name</span><input value={provider.name} onChange={e => updateCLI(provider.id, { name: e.target.value })} /></label>
                <label className="cue-field cue-field--wide"><span>Command</span><input value={provider.command} onChange={e => updateCLI(provider.id, { command: e.target.value })} /></label>
                <label className="cue-field cue-field--wide"><span>Args</span>
                  <input
                    value={formatArgs(provider.args)}
                    onChange={e => {
                      try { updateCLI(provider.id, { args: parseArgs(e.target.value) }) }
                      catch { /* invalid */ }
                    }}
                  />
                </label>
                <label className="cue-field cue-field--timeout">
                  <span>Timeout (s)</span>
                  <input type="number" min={5} max={120} value={Math.round(provider.timeoutMs / 1000)} onChange={e => updateCLI(provider.id, { timeoutMs: Math.min(Math.max(Number(e.target.value) || 30, 5), 120) * 1000 })} />
                </label>
                <div className="cue-cli-actions">
                  <button type="button" className="cue-secondary-button" onClick={() => onTest(provider)}>Test</button>
                  <button type="button" className="cue-icon-button" title="Remove" onClick={() => onChange(s => ({ ...s, customCliProviders: s.customCliProviders.filter(p => p.id !== provider.id), activeProviderId: s.activeProviderId === provider.id ? 'ollama' : s.activeProviderId }))}>
                    <TrashIcon />
                  </button>
                </div>
              </div>
            ))}
            {draft.customCliProviders.length === 0 && (
              <p className="cue-empty-hint">Any process that reads JSON from stdin and writes a bounding-box JSON to stdout.</p>
            )}
          </div>
        </div>
      )}

      <div className="cue-settings-actions">
        <span className="cue-settings-status">{settingsStatus}</span>
        <button type="button" className="cue-submit-button" onClick={onSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </motion.section>
  )
}

// ── Saved Walkthroughs list ────────────────────────────────────────────────────

interface GuidesListProps {
  guides: Guide[]
  status: string
  onStart: (guide: Guide) => void
  onImport: () => void
  onExport: (id: string) => void
  onDelete: (id: string) => void
}

function GuidesList({ guides, status, onStart, onImport, onExport, onDelete }: GuidesListProps): React.JSX.Element {
  return (
    <motion.section
      className="cue-guides-panel"
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.18 }}
      style={{ overflow: 'hidden' }}
    >
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '4px 2px 8px',
      }}>
        <span style={{
          color: 'rgba(255,255,255,0.55)', fontSize: 10, fontWeight: 750,
          letterSpacing: '0.12em', textTransform: 'uppercase',
        }}>
          Saved walkthroughs
        </span>
        <button
          type="button"
          onClick={onImport}
          title="Open a walkthrough someone shared with you"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            height: 26, padding: '0 9px',
            background: 'transparent',
            border: '1px solid rgba(255,255,255,0.14)',
            borderRadius: 6,
            color: 'rgba(255,255,255,0.7)',
            fontSize: 11, fontWeight: 650, cursor: 'pointer',
          }}
        >
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
            <path d="M7 2v7M4 6l3 3 3-3M2.5 11.5h9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Import
        </button>
      </div>

      {guides.length === 0 ? (
        <p style={{
          margin: 0, padding: '2px 2px 8px',
          color: 'rgba(255,255,255,0.4)', fontSize: 12, lineHeight: 1.5,
        }}>
          No saved walkthroughs yet. Complete a task, then press “Save walkthrough” to reuse it anytime — or import one a helper shared with you.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 196, overflowY: 'auto' }}>
          {guides.map(g => (
            <div
              key={g.id}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 8,
              }}
            >
              <button
                type="button"
                onClick={() => onStart(g)}
                title={`Start: ${g.title}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  flex: 1, minWidth: 0, textAlign: 'left',
                  background: 'transparent', border: 'none', cursor: 'pointer', padding: 0,
                }}
              >
                <span style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: 28, height: 28, flexShrink: 0, borderRadius: '50%',
                  background: 'rgba(251,191,36,0.14)', color: '#fbbf24',
                }}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M3 2.2 9.5 6 3 9.8z" /></svg>
                </span>
                <span style={{ minWidth: 0 }}>
                  <span style={{
                    display: 'block', color: 'rgba(255,255,255,0.92)', fontSize: 14, fontWeight: 600,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {g.title}
                  </span>
                  <span style={{ display: 'block', color: 'rgba(255,255,255,0.42)', fontSize: 11, marginTop: 1 }}>
                    {g.steps.length} step{g.steps.length === 1 ? '' : 's'}{g.appLabel ? ` · ${g.appLabel}` : ''}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => onExport(g.id)}
                title="Share this walkthrough as a file"
                style={iconBtnStyle}
              >
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                  <path d="M7 9V2M4 5l3-3 3 3M2.5 9.5v2h9v-2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => onDelete(g.id)}
                title="Delete this walkthrough"
                style={iconBtnStyle}
              >
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                  <path d="M2.7 4h8.6M5.5 4V2.7h3V4M4 4.7l.5 7h5l.5-7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {status && (
        <p style={{ margin: '8px 2px 0', color: 'rgba(103,232,249,0.8)', fontSize: 11 }}>{status}</p>
      )}
    </motion.section>
  )
}

const iconBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  width: 28, height: 28, flexShrink: 0,
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 6,
  color: 'rgba(255,255,255,0.5)',
  cursor: 'pointer',
}

// ── License activation gate ─────────────────────────────────────────────────────

// ── First-run onboarding ─────────────────────────────────────────────────────

function Onboarding({ onComplete }: { onComplete: () => void }): React.JSX.Element {
  const tips: Array<{ icon: string; title: string; body: string }> = [
    { icon: '⌨️', title: 'Open Cue anytime', body: 'Press Ctrl + Shift + Space over any program to bring up Cue.' },
    { icon: '💬', title: 'Ask in plain words', body: 'Type what you want to do — “how do I start a video call” — and Cue points to exactly where to click.' },
    { icon: '⭐', title: 'Save walkthroughs', body: 'Finish a task once, save it, and replay it anytime. Share it as a file with someone else.' },
    { icon: '👆', title: 'Optional: hands-free', body: 'In Settings you can let Cue do the clicking for you. It always asks first until you allow it.' },
  ]

  return (
    <motion.section
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.18 }}
      style={{ overflow: 'hidden', padding: '6px 2px 2px' }}
    >
      <p style={{ margin: '0 0 2px', color: '#fbbf24', fontSize: 12, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
        Welcome to Cue
      </p>
      <p style={{ margin: '0 0 14px', color: 'rgba(255,255,255,0.92)', fontSize: 17, fontWeight: 700, lineHeight: 1.3 }}>
        Stuck in any program? Cue shows you exactly where to click.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
        {tips.map(t => (
          <div key={t.title} style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
            <span style={{ fontSize: 18, lineHeight: '22px', flexShrink: 0 }}>{t.icon}</span>
            <span>
              <span style={{ display: 'block', color: 'rgba(255,255,255,0.92)', fontSize: 13.5, fontWeight: 700 }}>{t.title}</span>
              <span style={{ display: 'block', color: 'rgba(255,255,255,0.55)', fontSize: 12.5, lineHeight: 1.45, marginTop: 1 }}>{t.body}</span>
            </span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onComplete}
        style={{
          width: '100%', height: 44,
          background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
          border: 'none', borderRadius: 10, color: '#111317',
          fontSize: 15, fontWeight: 800, cursor: 'pointer',
          boxShadow: '0 4px 16px rgba(251,191,36,0.3)',
        }}
      >
        Get started
      </button>
    </motion.section>
  )
}

// Session-scoped history (persists as long as the JS context lives)
const sessionHistory: string[] = []
const MAX_HISTORY = 20

function pushHistory(prompt: string): void {
  const trimmed = prompt.trim()
  if (!trimmed) return
  const idx = sessionHistory.indexOf(trimmed)
  if (idx !== -1) sessionHistory.splice(idx, 1)
  sessionHistory.unshift(trimmed)
  if (sessionHistory.length > MAX_HISTORY) sessionHistory.length = MAX_HISTORY
}

export function CommandBar({
  isLoading, error, modelName, activeApp, settings, guides,
  onDevice,
  showOnboarding, onCompleteOnboarding,
  onSaveSettings, onTestProvider, onSubmit,
  onStartGuide, onImportGuide, onExportGuide, onDeleteGuide,
  onDismiss, onCancel,
  ragHit, onRetryWithoutGuide,
}: Props): React.JSX.Element {
  const [value, setValue] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [guideStatus, setGuideStatus] = useState('')
  const [draft, setDraft] = useState<AppSettings | null>(settings ? cloneSettings(settings) : null)
  const [settingsStatus, setSettingsStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [detectedCLIs, setDetectedCLIs] = useState<DetectedCli[]>([])
  const [historyIdx, setHistoryIdx] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (settings) setDraft(cloneSettings(settings)) }, [settings])

  useEffect(() => {
    if (isLoading || settingsOpen) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80)
    return () => window.clearTimeout(timer)
  }, [isLoading, settingsOpen])

  useEffect(() => {
    if (!isLoading) { setElapsed(0); return }
    setElapsed(0)
    const interval = window.setInterval(() => setElapsed(s => s + 1), 1000)
    return () => window.clearInterval(interval)
  }, [isLoading])

  const submit = (event?: React.FormEvent): void => {
    event?.preventDefault()
    if (settingsOpen) return
    const prompt = value.trim()
    if (prompt && !isLoading) {
      pushHistory(prompt)
      setHistoryIdx(-1)
      onSubmit(prompt)
    }
  }

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Escape') { onDismiss(); return }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const next = Math.min(historyIdx + 1, sessionHistory.length - 1)
      setHistoryIdx(next)
      if (sessionHistory[next] !== undefined) setValue(sessionHistory[next])
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const next = historyIdx - 1
      setHistoryIdx(next)
      setValue(next < 0 ? '' : (sessionHistory[next] ?? ''))
    }
  }, [historyIdx, onDismiss])

  const updateDraft = useCallback((updater: (s: AppSettings) => AppSettings): void => {
    setSettingsStatus('')
    setDraft(cur => cur ? updater(cloneSettings(cur)) : cur)
  }, [])

  const save = useCallback(async (): Promise<void> => {
    if (!draft || saving) return
    setSaving(true)
    setSettingsStatus('')
    try {
      const saved = await onSaveSettings(draft)
      setDraft(cloneSettings(saved))
      setSettingsStatus('Saved')
    } catch (err) {
      setSettingsStatus(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }, [draft, saving, onSaveSettings])

  const handleTest = useCallback(async (provider: CustomCliProviderConfig): Promise<void> => {
    setSettingsStatus('Testing...')
    const result = await onTestProvider(provider)
    setSettingsStatus(result.message)
  }, [onTestProvider])

  const handleDetect = useCallback(async (): Promise<void> => {
    setDetecting(true)
    setSettingsStatus('Scanning for installed AI tools...')
    try {
      const found = await window.electronAPI.detectCliProviders()
      setDetectedCLIs(found)
      setSettingsStatus(found.length > 0 ? `Found: ${found.map(d => d.name).join(', ')}` : 'No known AI tools detected')
    } catch (err) {
      setSettingsStatus(err instanceof Error ? err.message : 'Detection failed')
    } finally {
      setDetecting(false)
    }
  }, [])

  const handleImport = useCallback(async (): Promise<void> => {
    setGuideStatus('Choose a walkthrough file…')
    const msg = await onImportGuide()
    setGuideStatus(msg)
  }, [onImportGuide])

  const handleExport = useCallback(async (id: string): Promise<void> => {
    setGuideStatus('Choose where to save…')
    const msg = await onExportGuide(id)
    setGuideStatus(msg)
  }, [onExportGuide])

  const handleDelete = useCallback(async (id: string): Promise<void> => {
    await onDeleteGuide(id)
    setGuideStatus('Walkthrough deleted')
  }, [onDeleteGuide])

  const onboardingActive = showOnboarding && !settingsOpen
  const showGuides = !isLoading && !settingsOpen && !showOnboarding

  return (
    <div className="cue-command-shell">
      <motion.form
        className="cue-command-panel"
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onSubmit={submit}
        onClick={e => e.stopPropagation()}
      >
        <header className="cue-command-header">
          <div className="cue-command-brand">
            <span className={`cue-status-dot${isLoading ? ' cue-status-dot--pulse' : ''}`} />
            <span>Cue</span>
          </div>
          <div className="cue-header-actions">
            <button className={`cue-icon-button${settingsOpen ? ' cue-icon-button--active' : ''}`} type="button" aria-label="Settings" title="Settings" onClick={() => setSettingsOpen(o => !o)}>
              <GearIcon />
            </button>
            <button className="cue-icon-button" type="button" aria-label="Dismiss" title="Dismiss (Esc)" onClick={onDismiss}>
              <CloseIcon />
            </button>
          </div>
        </header>

        <div className="cue-meta-row">
          <span
            className="cue-pill"
            title={onDevice ? 'Your screen is analyzed locally on this PC and never leaves it.' : 'Screen is sent to a cloud AI provider for analysis.'}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700,
              background: onDevice ? 'rgba(52,211,153,0.14)' : 'rgba(148,163,184,0.16)',
              border: `1px solid ${onDevice ? 'rgba(52,211,153,0.4)' : 'rgba(148,163,184,0.4)'}`,
              color: onDevice ? 'rgba(167,243,208,0.95)' : 'rgba(203,213,225,0.95)',
            }}
          >
            {onDevice ? '🔒 On-device' : '☁ Cloud'}
          </span>
          {modelName && <span className="cue-pill cue-pill-model" title={modelName}>{modelName}</span>}
          {activeApp && <span className="cue-pill cue-pill-app" title={`Active: ${activeApp}`}>⊞ {activeApp}</span>}
        </div>

        <AnimatePresence>
          {settingsOpen && draft && (
            <SettingsPanel
              draft={draft}
              settingsStatus={settingsStatus}
              saving={saving}
              onChange={updateDraft}
              onSave={save}
              onTest={handleTest}
              onDetect={handleDetect}
              detecting={detecting}
              detectedCLIs={detectedCLIs}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {onboardingActive && (
            <Onboarding onComplete={onCompleteOnboarding} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showGuides && (
            <GuidesList
              guides={guides}
              status={guideStatus}
              onStart={onStartGuide}
              onImport={() => void handleImport()}
              onExport={id => void handleExport(id)}
              onDelete={id => void handleDelete(id)}
            />
          )}
        </AnimatePresence>

        {!onboardingActive && (
        <div className="cue-input-row">
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div key="loader" className="cue-input-stage" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Loader elapsed={elapsed} onCancel={onCancel} />
              </motion.div>
            ) : (
              <motion.div key="input" className="cue-input-stage" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <span className="cue-search-icon"><SearchIcon /></span>
                <input
                  ref={inputRef}
                  value={value}
                  onChange={e => { setValue(e.target.value); setHistoryIdx(-1) }}
                  onKeyDown={handleKeyDown}
                  placeholder={sessionHistory.length > 0 ? '↑ recent  ·  Find a control or describe what to do' : 'Find a control or describe what to do'}
                  className="cue-command-input"
                  spellCheck={false}
                  autoComplete="off"
                />
                <AnimatePresence>
                  {value.trim() && (
                    <motion.button type="submit" className="cue-submit-button" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}>
                      Ask
                    </motion.button>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        )}

        <AnimatePresence>
          {ragHit && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: 8, padding: '6px 10px',
                background: 'rgba(251,191,36,0.08)',
                border: '1px solid rgba(251,191,36,0.22)',
                borderRadius: 8, marginTop: 6, overflow: 'hidden',
              }}
            >
              <span style={{ fontSize: 11.5, color: 'rgba(251,191,36,0.9)', lineHeight: 1.4, minWidth: 0 }}>
                <span style={{ opacity: 0.6 }}>Guide used: </span>
                <span style={{ fontWeight: 650 }}>{ragHit}</span>
              </span>
              <button
                type="button"
                onClick={onRetryWithoutGuide}
                title="Retry using only the screenshot, ignoring this guide"
                style={{
                  flexShrink: 0,
                  height: 24, padding: '0 9px',
                  background: 'rgba(251,191,36,0.15)',
                  border: '1px solid rgba(251,191,36,0.35)',
                  borderRadius: 6,
                  color: 'rgba(251,191,36,0.95)',
                  fontSize: 11, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
                }}
              >
                Retry without guide
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {error && (
            <motion.div className="cue-error" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
              <span className="cue-error-mark">!</span>
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.form>
    </div>
  )
}
