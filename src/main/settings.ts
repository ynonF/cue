import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { app } from 'electron'
import { DEFAULT_OLLAMA_MODEL } from './prompt'
import type {
  AppSettings,
  AnthropicProviderConfig,
  OpenAIProviderConfig,
  GeminiProviderConfig,
  OpenAICompatProviderConfig,
  CustomCliProviderConfig,
} from './types'

const SETTINGS_FILE = 'cue-settings.json'

const OLLAMA_ID     = 'ollama'
const ANTHROPIC_ID  = 'anthropic'
const OPENAI_ID     = 'openai'
const GEMINI_ID     = 'gemini'
const RESERVED_IDS  = new Set([OLLAMA_ID, ANTHROPIC_ID, OPENAI_ID, GEMINI_ID])

const DEFAULT_CLI_TIMEOUT_MS = 30_000

let settingsPath = ''
let settings: AppSettings = defaultSettings()

export function initSettings(): void {
  settingsPath = join(app.getPath('userData'), SETTINGS_FILE)
  if (existsSync(settingsPath)) {
    try {
      settings = sanitizeSettings(JSON.parse(readFileSync(settingsPath, 'utf8')))
    } catch {
      settings = defaultSettings()
    }
  }
  saveSettings(settings)
}

export function getSettings(): AppSettings {
  return cloneSettings(settings)
}

export function saveSettings(next: AppSettings): AppSettings {
  settings = sanitizeSettings(next)
  if (settingsPath) {
    writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf8')
  }
  return getSettings()
}

// ── Active provider resolution ───────────────────────────────────────────────

export type ActiveProvider =
  | { id: 'ollama';    kind: 'ollama';        label: string; model: string }
  | { id: 'anthropic'; kind: 'anthropic';     label: string; config: AnthropicProviderConfig }
  | { id: 'openai';    kind: 'openai';        label: string; config: OpenAIProviderConfig }
  | { id: 'gemini';    kind: 'gemini';        label: string; config: GeminiProviderConfig }
  | { id: string;      kind: 'openai-compat'; label: string; config: OpenAICompatProviderConfig }
  | { id: string;      kind: 'cli';           label: string; config: CustomCliProviderConfig }

export function getActiveProvider(): ActiveProvider {
  const s = getSettings()
  const id = s.activeProviderId

  if (id === ANTHROPIC_ID) {
    return { id: ANTHROPIC_ID, kind: 'anthropic', label: `Anthropic / ${s.anthropic.model}`, config: s.anthropic }
  }
  if (id === OPENAI_ID) {
    const tag = s.openai.baseUrl !== 'https://api.openai.com/v1' ? ' (custom)' : ''
    return { id: OPENAI_ID, kind: 'openai', label: `OpenAI / ${s.openai.model}${tag}`, config: s.openai }
  }
  if (id === GEMINI_ID) {
    return { id: GEMINI_ID, kind: 'gemini', label: `Gemini / ${s.gemini.model}`, config: s.gemini }
  }

  const oaiCompat = s.openAICompatProviders.find(p => p.id === id)
  if (oaiCompat) {
    return { id: oaiCompat.id, kind: 'openai-compat', label: `${oaiCompat.name} / ${oaiCompat.model}`, config: oaiCompat }
  }

  const cli = s.customCliProviders.find(p => p.id === id)
  if (cli) {
    return { id: cli.id, kind: 'cli', label: `CLI / ${cli.name}`, config: cli }
  }

  // Default: Ollama
  return { id: OLLAMA_ID, kind: 'ollama', label: `Ollama / ${s.ollama.model}`, model: s.ollama.model }
}

export function getActiveProviderLabel(): string {
  return getActiveProvider().label
}

export function getProviderCacheKey(): string {
  const p = getActiveProvider()
  if (p.kind === 'ollama')        return `ollama:${p.model}`
  if (p.kind === 'anthropic')     return `anthropic:${p.config.model}`
  if (p.kind === 'openai')        return `openai:${p.config.model}:${p.config.baseUrl}`
  if (p.kind === 'gemini')        return `gemini:${p.config.model}`

  const fp = (data: object): string =>
    createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 12)

  if (p.kind === 'openai-compat') return `oai-compat:${p.id}:${fp({ b: p.config.baseUrl, m: p.config.model })}`
  if (p.kind === 'cli')           return `cli:${p.id}:${fp({ c: p.config.command, a: p.config.args })}`
  return 'unknown'
}

// ── Defaults ──────────────────────────────────────────────────────────────────

function defaultSettings(): AppSettings {
  return {
    activeProviderId: OLLAMA_ID,
    ollama:     { kind: 'ollama',     model: DEFAULT_OLLAMA_MODEL },
    anthropic:  { kind: 'anthropic',  apiKey: '', model: 'claude-sonnet-4-6' },
    openai:     { kind: 'openai',     apiKey: '', model: 'gpt-4o', baseUrl: 'https://api.openai.com/v1' },
    gemini:     { kind: 'gemini',     apiKey: '', model: 'gemini-2.5-flash' },
    openAICompatProviders: [],
    customCliProviders: [],
    simpleMode: true,
    autoRun: 'ask',
    onboarded: false,
  }
}


// Sanitisation helpers

function sanitizeSettings(value: unknown): AppSettings {
  const defaults = defaultSettings()
  const input = value && typeof value === 'object' ? value as Record<string, unknown> : {}

  const customCliProviders = Array.isArray(input.customCliProviders)
    ? (input.customCliProviders as unknown[]).map(sanitizeCliProvider).filter((p): p is CustomCliProviderConfig => p !== null)
    : []
  const openAICompatProviders = Array.isArray(input.openAICompatProviders)
    ? (input.openAICompatProviders as unknown[]).map(sanitizeOpenAICompatProvider).filter((p): p is OpenAICompatProviderConfig => p !== null)
    : []

  const validIds = new Set([
    ...Array.from(RESERVED_IDS),
    ...customCliProviders.map(p => p.id),
    ...openAICompatProviders.map(p => p.id),
  ])

  const activeProviderId = typeof input.activeProviderId === 'string' && validIds.has(input.activeProviderId)
    ? input.activeProviderId
    : OLLAMA_ID

  return {
    activeProviderId,
    ollama:    sanitizeOllama(input.ollama)       ?? defaults.ollama,
    anthropic: sanitizeAnthropic(input.anthropic) ?? defaults.anthropic,
    openai:    sanitizeOpenAI(input.openai)       ?? defaults.openai,
    gemini:    sanitizeGemini(input.gemini)       ?? defaults.gemini,
    openAICompatProviders,
    customCliProviders,
    simpleMode: typeof input.simpleMode === 'boolean' ? input.simpleMode : defaults.simpleMode,
    autoRun: input.autoRun === 'auto' ? 'auto' : 'ask',
    onboarded: typeof input.onboarded === 'boolean' ? input.onboarded : defaults.onboarded,
  }
}

function sanitizeOllama(v: unknown): AppSettings['ollama'] | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const model = typeof o.model === 'string' && o.model.trim() ? o.model.trim() : DEFAULT_OLLAMA_MODEL
  return { kind: 'ollama', model }
}

function sanitizeAnthropic(v: unknown): AnthropicProviderConfig | null {
  const def: AnthropicProviderConfig = { kind: 'anthropic', apiKey: '', model: 'claude-sonnet-4-6' }
  if (!v || typeof v !== 'object') return def
  const o = v as Record<string, unknown>
  return {
    kind: 'anthropic',
    apiKey: typeof o.apiKey === 'string' ? o.apiKey.trim() : '',
    model:  typeof o.model  === 'string' && o.model.trim() ? o.model.trim() : def.model,
  }
}

function sanitizeOpenAI(v: unknown): OpenAIProviderConfig | null {
  const def: OpenAIProviderConfig = { kind: 'openai', apiKey: '', model: 'gpt-4o', baseUrl: 'https://api.openai.com/v1' }
  if (!v || typeof v !== 'object') return def
  const o = v as Record<string, unknown>
  return {
    kind:    'openai',
    apiKey:  typeof o.apiKey  === 'string' ? o.apiKey.trim()  : '',
    model:   typeof o.model   === 'string' && o.model.trim()  ? o.model.trim()  : def.model,
    baseUrl: typeof o.baseUrl === 'string' && o.baseUrl.trim() ? o.baseUrl.trim() : def.baseUrl,
  }
}

function sanitizeGemini(v: unknown): GeminiProviderConfig | null {
  const def: GeminiProviderConfig = { kind: 'gemini', apiKey: '', model: 'gemini-2.5-flash' }
  if (!v || typeof v !== 'object') return def
  const o = v as Record<string, unknown>
  return {
    kind:   'gemini',
    apiKey: typeof o.apiKey === 'string' ? o.apiKey.trim() : '',
    model:  typeof o.model  === 'string' && o.model.trim() ? o.model.trim() : def.model,
  }
}

function sanitizeOpenAICompatProvider(v: unknown): OpenAICompatProviderConfig | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const id = typeof o.id === 'string' && o.id.trim()
    ? o.id.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)
    : 'oai-compat-' + Date.now().toString(36)
  if (RESERVED_IDS.has(id)) return null
  return {
    id,
    name:    typeof o.name    === 'string' && o.name.trim()    ? o.name.trim().slice(0, 60)    : 'OpenAI-compatible',
    apiKey:  typeof o.apiKey  === 'string'                     ? o.apiKey.trim()                : '',
    model:   typeof o.model   === 'string' && o.model.trim()   ? o.model.trim()                 : 'gpt-4o',
    baseUrl: typeof o.baseUrl === 'string' && o.baseUrl.trim() ? o.baseUrl.trim()               : 'http://localhost:1234/v1',
  }
}

function sanitizeCliProvider(v: unknown): CustomCliProviderConfig | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const id = typeof o.id === 'string' && o.id.trim()
    ? o.id.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)
    : 'cli-' + Date.now().toString(36)
  if (RESERVED_IDS.has(id)) return null
  const args = Array.isArray(o.args)
    ? (o.args as unknown[]).filter((a): a is string => typeof a === 'string').slice(0, 24)
    : []
  const timeoutMs = Number(o.timeoutMs)
  return {
    id,
    name:    typeof o.name    === 'string' && o.name.trim()    ? o.name.replace(/\s+/g, ' ').trim().slice(0, 60) : 'Custom CLI',
    command: typeof o.command === 'string'                     ? o.command.trim()                                 : '',
    args,
    timeoutMs: Number.isFinite(timeoutMs) ? Math.min(Math.max(timeoutMs, 5_000), 120_000) : 30_000,
  }
}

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
