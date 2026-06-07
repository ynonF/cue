import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { app } from 'electron'
import type { Guide, GuideDraft, GuideStep } from './types'

// ---------------------------------------------------------------------------
// Saved Walkthroughs ("Guides") store
//
// A guide is an ordered list of plain-language steps that a helper records once
// and a non-technical user replays anytime. Everything lives in a single local
// JSON file under userData — fully on-device, no network, mirroring cache.ts.
// ---------------------------------------------------------------------------

const GUIDES_FILE = 'cue-guides.json'
const FILE_VERSION = 1
const MAX_GUIDES = 500
const MAX_STEPS = 60
const MAX_TITLE = 80
const MAX_GOAL = 240
const MAX_INSTRUCTION = 240

interface GuidesFile { version: number; guides: Guide[] }

let store: Guide[] = []
let filePath = ''

export function initGuides(): void {
  filePath = join(app.getPath('userData'), GUIDES_FILE)
  if (existsSync(filePath)) {
    try {
      const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as unknown
      store = sanitizeGuides(parsed)
    } catch {
      store = []
    }
  }
}

export function listGuides(): Guide[] {
  // Most-recently-updated first — the helper's latest work surfaces at the top.
  return [...store].sort((a, b) => b.updatedAt - a.updatedAt).map(cloneGuide)
}

export function getGuide(id: string): Guide | null {
  const found = store.find(g => g.id === id)
  return found ? cloneGuide(found) : null
}

/** Create a new guide, or update the existing one when `draft.id` matches. */
export function saveGuide(draft: GuideDraft): Guide {
  const now = Date.now()
  const steps = sanitizeSteps(draft.steps)
  const base = {
    title: sanitizeText(draft.title, MAX_TITLE) || 'Untitled walkthrough',
    goal: sanitizeText(draft.goal, MAX_GOAL),
    appLabel: sanitizeText(draft.appLabel, MAX_TITLE),
    steps,
  }

  const existingId = typeof draft.id === 'string' ? draft.id : ''
  const idx = existingId ? store.findIndex(g => g.id === existingId) : -1

  let guide: Guide
  if (idx !== -1) {
    guide = { ...store[idx], ...base, updatedAt: now }
    store[idx] = guide
  } else {
    guide = { id: randomUUID(), ...base, createdAt: now, updatedAt: now }
    store.unshift(guide)
    if (store.length > MAX_GUIDES) store.length = MAX_GUIDES
  }
  flush()
  return cloneGuide(guide)
}

export function deleteGuide(id: string): void {
  const next = store.filter(g => g.id !== id)
  if (next.length !== store.length) {
    store = next
    flush()
  }
}

/** Serialize a single guide for export to a shareable `.cueguide` file. */
export function serializeGuide(id: string): string | null {
  const guide = store.find(g => g.id === id)
  if (!guide) return null
  const file: GuidesFile = { version: FILE_VERSION, guides: [cloneGuide(guide)] }
  return JSON.stringify(file, null, 2)
}

/**
 * Parse an imported `.cueguide` (or raw guide JSON) and add it to the store as
 * a *new* guide (fresh id), so importing never clobbers existing work.
 * Returns the imported guide, or null if the file held nothing usable.
 */
export function importSerialized(raw: string): Guide | null {
  let parsed: unknown
  try { parsed = JSON.parse(raw) } catch { return null }
  const guides = sanitizeGuides(parsed)
  if (guides.length === 0) return null

  const now = Date.now()
  const incoming = guides[0]
  const guide: Guide = {
    id: randomUUID(),
    title: incoming.title,
    goal: incoming.goal,
    appLabel: incoming.appLabel,
    steps: incoming.steps,
    createdAt: now,
    updatedAt: now,
  }
  store.unshift(guide)
  if (store.length > MAX_GUIDES) store.length = MAX_GUIDES
  flush()
  return cloneGuide(guide)
}

// ── Persistence ────────────────────────────────────────────────────────────

function flush(): void {
  if (!filePath) return
  try {
    const file: GuidesFile = { version: FILE_VERSION, guides: store }
    writeFileSync(filePath, JSON.stringify(file, null, 2), 'utf8')
  } catch (e) {
    console.error('[guides] write failed:', e)
  }
}

// ── Sanitisation ───────────────────────────────────────────────────────────

function sanitizeGuides(value: unknown): Guide[] {
  // Accept either a wrapped GuidesFile, a bare array, or a single guide object.
  let rawList: unknown[]
  if (Array.isArray(value)) {
    rawList = value
  } else if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    if (Array.isArray(obj.guides)) rawList = obj.guides
    else rawList = [obj]
  } else {
    return []
  }

  const out: Guide[] = []
  for (const item of rawList) {
    const guide = sanitizeGuide(item)
    if (guide) out.push(guide)
    if (out.length >= MAX_GUIDES) break
  }
  return out
}

function sanitizeGuide(value: unknown): Guide | null {
  if (!value || typeof value !== 'object') return null
  const o = value as Record<string, unknown>
  const steps = sanitizeSteps(o.steps)
  if (steps.length === 0) return null

  const now = Date.now()
  const createdAt = Number(o.createdAt)
  const updatedAt = Number(o.updatedAt)
  const id = typeof o.id === 'string' && o.id.trim() ? o.id.trim().slice(0, 64) : randomUUID()

  return {
    id,
    title: sanitizeText(o.title, MAX_TITLE) || 'Untitled walkthrough',
    goal: sanitizeText(o.goal, MAX_GOAL),
    appLabel: sanitizeText(o.appLabel, MAX_TITLE),
    steps,
    createdAt: Number.isFinite(createdAt) && createdAt > 0 ? createdAt : now,
    updatedAt: Number.isFinite(updatedAt) && updatedAt > 0 ? updatedAt : now,
  }
}

function sanitizeSteps(value: unknown): GuideStep[] {
  if (!Array.isArray(value)) return []
  const out: GuideStep[] = []
  for (const item of value) {
    const instruction = typeof item === 'string'
      ? item
      : (item && typeof item === 'object' ? (item as Record<string, unknown>).instruction : '')
    const text = sanitizeText(instruction, MAX_INSTRUCTION)
    if (text) out.push({ instruction: text })
    if (out.length >= MAX_STEPS) break
  }
  return out
}

function sanitizeText(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  const s = value.replace(/\s+/g, ' ').trim()
  return s.length > max ? s.slice(0, max) : s
}

function cloneGuide(g: Guide): Guide {
  return { ...g, steps: g.steps.map(s => ({ ...s })) }
}
