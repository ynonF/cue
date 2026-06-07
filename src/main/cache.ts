import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { app } from 'electron'
import type { OllamaResult } from './types'

interface CacheEntry { result: OllamaResult; createdAt: number; label: string }
type CacheStore = Record<string, CacheEntry>

const TTL_MS = 30 * 24 * 60 * 60 * 1_000
let store: CacheStore = {}
let filePath = ''
let dirty = false
let flushTimer: ReturnType<typeof setTimeout> | null = null

export function initCache(): void {
  filePath = join(app.getPath('userData'), 'cue-cache.json')
  if (existsSync(filePath)) {
    try { store = JSON.parse(readFileSync(filePath, 'utf8')) as CacheStore }
    catch { store = {} }
  }
  purgeExpired()
}

export function getCached(
  prompt: string,
  appName: string,
  imageBase64: string,
  modelName: string,
): OllamaResult | null {
  const key = buildKey(prompt, appName, imageBase64, modelName)
  const entry = store[key]
  if (!entry) return null
  if (Date.now() - entry.createdAt > TTL_MS) {
    delete store[key]
    dirty = true
    scheduleFlush()
    return null
  }
  return entry.result
}

export function setCached(
  prompt: string,
  appName: string,
  imageBase64: string,
  modelName: string,
  result: OllamaResult,
): void {
  store[buildKey(prompt, appName, imageBase64, modelName)] = {
    result,
    createdAt: Date.now(),
    label: prompt.slice(0, 80),
  }
  dirty = true
  scheduleFlush()
}

export function closeCache(): void {
  if (flushTimer) clearTimeout(flushTimer)
  if (dirty) flush()
}

function buildKey(
  prompt: string,
  appName: string,
  imageBase64: string,
  modelName: string,
): string {
  const imageKey = createHash('sha256').update(imageBase64).digest('hex').slice(0, 16)
  return createHash('sha256')
    .update(`${modelName}|${prompt.toLowerCase().trim()}|${imageKey}`)
    .digest('hex')
}

function purgeExpired(): void {
  const cutoff = Date.now() - TTL_MS
  let n = 0
  for (const k of Object.keys(store)) {
    if (store[k].createdAt <= cutoff) {
      delete store[k]
      n++
      dirty = true
    }
  }
  if (n > 0) scheduleFlush()
}

function scheduleFlush(): void {
  if (flushTimer) return
  flushTimer = setTimeout(() => {
    flushTimer = null
    flush()
  }, 2_000)
}

function flush(): void {
  try {
    writeFileSync(filePath, JSON.stringify(store, null, 2), 'utf8')
    dirty = false
  } catch (e) {
    console.error('[cache] write failed:', e)
  }
}
