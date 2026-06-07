export type AppState = 'idle' | 'triggered' | 'processing' | 'guidance'

export interface OllamaResult {
  target_box: [number, number, number, number]
  target_point?: { x: number; y: number }
  instruction: string
  source?: 'uia' | 'ollama' | 'cli' | 'cross_checked' | 'verified_crop' | 'anthropic' | 'openai' | 'gemini' | 'openai-compat'
  confidence?: number
  verified?: boolean
  ragHit?: string
}

export interface OllamaQueryPayload {
  prompt: string
  imageBase64: string
  appName?: string
  skipRag?: boolean
}

export interface AbsoluteBounds {
  top: number
  left: number
  width: number
  height: number
}

// ── Provider configs ─────────────────────────────────────────────────────────

export interface OllamaProviderConfig {
  kind: 'ollama'
  model: string
}

export interface AnthropicProviderConfig {
  kind: 'anthropic'
  apiKey: string
  model: string
}

export interface OpenAIProviderConfig {
  kind: 'openai'
  apiKey: string
  model: string
  baseUrl: string
}

export interface GeminiProviderConfig {
  kind: 'gemini'
  apiKey: string
  model: string
}

export interface OpenAICompatProviderConfig {
  id: string
  name: string
  apiKey: string
  model: string
  baseUrl: string
}

export interface CustomCliProviderConfig {
  id: string
  name: string
  command: string
  args: string[]
  timeoutMs: number
}

export type AutoRunMode = 'ask' | 'auto'

export interface AppSettings {
  activeProviderId: string
  ollama: OllamaProviderConfig
  anthropic: AnthropicProviderConfig
  openai: OpenAIProviderConfig
  gemini: GeminiProviderConfig
  openAICompatProviders: OpenAICompatProviderConfig[]
  customCliProviders: CustomCliProviderConfig[]
  simpleMode: boolean
  autoRun: AutoRunMode
  onboarded: boolean
}

export interface ClickPoint { x: number; y: number }
export interface ClickResult { ok: boolean; message: string }

export interface DetectedCli {
  name: string
  command: string
  version?: string
}

export interface ProviderTestResult {
  ok: boolean
  message: string
}

// ── Saved Walkthroughs (Guides) ───────────────────────────────────────────────

export interface GuideStep {
  instruction: string
}

export interface Guide {
  id: string
  title: string
  goal: string
  appLabel: string
  steps: GuideStep[]
  createdAt: number
  updatedAt: number
}

export interface GuideDraft {
  id?: string
  title: string
  goal: string
  appLabel: string
  steps: GuideStep[]
}

export interface GuideFileResult {
  ok: boolean
  message: string
  guide?: Guide
}

export interface ElectronAPI {
  captureScreen: () => Promise<string>
  toggleClickThrough: (ignore: boolean) => Promise<void>
  queryOllama: (payload: OllamaQueryPayload) => Promise<OllamaResult>
  cancelQuery: () => Promise<void>
  getModel: () => Promise<string>
  getActiveApp: () => Promise<string>
  getSettings: () => Promise<AppSettings>
  saveSettings: (settings: AppSettings) => Promise<AppSettings>
  testProvider: (provider: CustomCliProviderConfig) => Promise<ProviderTestResult>
  detectCliProviders: () => Promise<DetectedCli[]>
  enterGuidance: () => Promise<void>
  dismissOverlay: () => Promise<void>
  listGuides: () => Promise<Guide[]>
  saveGuide: (draft: GuideDraft) => Promise<Guide>
  deleteGuide: (id: string) => Promise<void>
  exportGuide: (id: string) => Promise<GuideFileResult>
  importGuide: () => Promise<GuideFileResult>
  performClick: (point: ClickPoint) => Promise<ClickResult>
  onActivate: (callback: (appName: string) => void) => () => void
  onForceDismiss: (callback: () => void) => () => void
  onNextStep: (callback: () => void) => () => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
