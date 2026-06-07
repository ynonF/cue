export type TargetBox = [number, number, number, number]
export interface TargetPoint { x: number; y: number }

export interface OllamaResult {
  target_box: TargetBox
  target_point?: TargetPoint
  instruction: string
  source?: 'uia' | 'ollama' | 'cli' | 'cross_checked' | 'verified_crop' | 'anthropic' | 'openai' | 'gemini' | 'openai-compat'
  confidence?: number
  verified?: boolean
  /** Title of the RAG guide that was injected as context, if any. */
  ragHit?: string
}

export interface OllamaQueryPayload {
  prompt: string
  imageBase64: string
  appName?: string
  /** When true, skip RAG guide injection and let the model reason from the screenshot alone. */
  skipRag?: boolean
}

// ── Provider configs ────────────────────────────────────────────────────────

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
  baseUrl: string  // 'https://api.openai.com/v1' by default
}

export interface GeminiProviderConfig {
  kind: 'gemini'
  apiKey: string
  model: string
}

/** A user-defined OpenAI-compatible endpoint (Together, Groq, LM Studio, etc.) */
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

/** How auto-execution behaves: 'ask' = confirm/countdown before clicking;
 *  'auto' = the user has consented to hands-free clicking. */
export type AutoRunMode = 'ask' | 'auto'

export interface AppSettings {
  activeProviderId: string
  ollama: OllamaProviderConfig
  anthropic: AnthropicProviderConfig
  openai: OpenAIProviderConfig
  gemini: GeminiProviderConfig
  openAICompatProviders: OpenAICompatProviderConfig[]
  customCliProviders: CustomCliProviderConfig[]
  /** Large-text, high-contrast, minimal UI. On by default. */
  simpleMode: boolean
  /** Consent-based auto-execution mode. 'ask' by default. */
  autoRun: AutoRunMode
  /** True once the user has seen the first-run welcome. */
  onboarded: boolean
}

// ── Auto-execution ────────────────────────────────────────────────────────────

/** A normalised target point in 0–1000 units (as produced by the vision pipeline). */
export interface ClickPoint { x: number; y: number }

export interface ClickResult {
  ok: boolean
  message: string
}

// ── Detection ───────────────────────────────────────────────────────────────

export interface DetectedCli {
  /** Human-readable tool name, e.g. "Claude Code", "Gemini CLI" */
  name: string
  /** Executable name / path, e.g. "claude", "C:\\...\\ollama.exe" */
  command: string
  version?: string
}

// ── Misc ────────────────────────────────────────────────────────────────────

export interface VisionProviderResult {
  target_box: TargetBox
  target_point?: TargetPoint
  instruction: string
  confidence?: number
  verified?: boolean
}

export interface ProviderTestResult {
  ok: boolean
  message: string
}

// ── Saved Walkthroughs (Guides) ───────────────────────────────────────────────

export interface GuideStep {
  /** Plain-language description of the single action for this step. */
  instruction: string
}

export interface Guide {
  id: string
  title: string
  /** The original goal the helper asked for when recording. */
  goal: string
  /** Active app/window label when the guide was recorded (context hint). */
  appLabel: string
  steps: GuideStep[]
  createdAt: number
  updatedAt: number
}

/** Payload for creating/updating a guide; `id` present = update existing. */
export interface GuideDraft {
  id?: string
  title: string
  goal: string
  appLabel: string
  steps: GuideStep[]
}

/** Result of an export/import file operation (native dialog). */
export interface GuideFileResult {
  ok: boolean
  message: string
  guide?: Guide
}
