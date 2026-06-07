import React, { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CommandBar } from './components/CommandBar'
import { OverlayCanvas } from './components/OverlayCanvas'
import { InstructionCard } from './components/InstructionCard'
import { BigCaption } from './components/BigCaption'
import type { AppSettings, AppState, CustomCliProviderConfig, Guide, GuideStep, OllamaResult, ProviderTestResult } from './types'

function cleanLabel(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function waitForPaint(): Promise<void> {
  return new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })
}

function buildNextStepPrompt(goal: string, previousInstruction: string): string {
  return [
    `Goal: ${goal}`,
    previousInstruction ? `Completed previous step: ${previousInstruction}` : '',
    'This is a fresh screenshot after that completed step.',
    'Find only the next visible UI element required to continue the goal.',
    'Do not repeat the completed element unless it is still the required next action.',
  ].filter(Boolean).join('\n')
}

/**
 * Replay locate prompt for a saved walkthrough step. Deliberately phrased as a
 * pure "find this control" request so it does NOT trip the goal/web-search path
 * in the main process — replay steps are already known, we only need to relocate
 * each control on the current screen.
 */
function buildReplayPrompt(stepInstruction: string, taskTitle: string, index: number, total: number): string {
  return [
    `Locate this exact on-screen control and return a tight box around it: "${stepInstruction}".`,
    taskTitle ? `Context: this is part of the task "${taskTitle}", step ${index + 1} of ${total}.` : '',
    'If that control is not visible on the screen right now, return [0,0,0,0].',
  ].filter(Boolean).join('\n')
}

function isActionableResult(result: OllamaResult): boolean {
  if (result.verified !== true) return false
  const [ymin, xmin, ymax, xmax] = result.target_box
  if (!result.target_box.some(value => value !== 0)) return false
  // Reject implausibly broad boxes (e.g. "the whole window") — a confident wrong
  // highlight is worse than admitting we're not sure.
  const areaFraction = ((xmax - xmin) / 1000) * ((ymax - ymin) / 1000)
  if (areaFraction > 0.7) return false
  return true
}

type StepOutcome =
  | { kind: 'found'; result: OllamaResult }
  | { kind: 'notfound'; message: string }
  | { kind: 'cancelled' }
  | { kind: 'error'; message: string }

export default function App(): React.JSX.Element {
  const [appState, setAppState] = useState<AppState>('idle')
  const [screenshotBase64, setScreenshot] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [ollamaResult, setResult] = useState<OllamaResult | null>(null)
  const [originalPrompt, setOriginalPrompt] = useState('')
  const [stepCount, setStepCount] = useState(1)
  const [replayTotal, setReplayTotal] = useState(0)
  const [modelName, setModelName] = useState('')
  const [activeApp, setActiveApp] = useState('')
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [guides, setGuides] = useState<Guide[]>([])
  const [ragHit, setRagHit] = useState<string | null>(null)
  const isActivating = useRef(false)
  const isStepRunning = useRef(false)
  const lastInstructionRef = useRef('')
  // Steps captured during the current LIVE session (empty while replaying).
  const recordedStepsRef = useRef<GuideStep[]>([])
  // Active replay state, or null when not replaying a saved walkthrough.
  const replayRef = useRef<{ guide: Guide; index: number } | null>(null)

  const refreshGuides = useCallback(() => {
    window.electronAPI.listGuides()
      .then(setGuides)
      .catch(() => {})
  }, [])

  useEffect(() => {
    let mounted = true
    window.electronAPI.getModel()
      .then(model => { if (mounted) setModelName(cleanLabel(model)) })
      .catch(() => {})
    window.electronAPI.getSettings()
      .then(next => { if (mounted) setSettings(next) })
      .catch(() => {})
    window.electronAPI.getActiveApp()
      .then(app => { if (mounted) setActiveApp(cleanLabel(app)) })
      .catch(() => {})
    window.electronAPI.listGuides()
      .then(list => { if (mounted) setGuides(list) })
      .catch(() => {})
    return () => { mounted = false }
  }, [])

  const handleSaveSettings = useCallback(async (next: AppSettings): Promise<AppSettings> => {
    const saved = await window.electronAPI.saveSettings(next)
    setSettings(saved)
    setModelName(cleanLabel(await window.electronAPI.getModel()))
    return saved
  }, [])

  const handleTestProvider = useCallback(async (provider: CustomCliProviderConfig): Promise<ProviderTestResult> => {
    return await window.electronAPI.testProvider(provider)
  }, [])

  const dismiss = useCallback(async () => {
    // Cancel any in-flight query before clearing state
    void window.electronAPI.cancelQuery().catch(() => {})

    setAppState('idle')
    setResult(null)
    setError(null)
    setScreenshot('')
    setStepCount(1)
    setReplayTotal(0)
    setOriginalPrompt('')
    lastInstructionRef.current = ''
    recordedStepsRef.current = []
    replayRef.current = null
    isActivating.current = false

    await Promise.allSettled([
      window.electronAPI.toggleClickThrough(true),
      window.electronAPI.dismissOverlay(),
    ])
  }, [])

  const activate = useCallback(async () => {
    if (isActivating.current) return
    isActivating.current = true

    try {
      await window.electronAPI.toggleClickThrough(false)
      setScreenshot('')
      setError(null)
      setAppState('triggered')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setAppState('idle')
      isActivating.current = false
      await window.electronAPI.toggleClickThrough(true)
    }
  }, [])

  /** Shared: hide UI, screenshot, query, classify the outcome. */
  const captureAndQuery = useCallback(async (prompt: string, skipRag = false): Promise<StepOutcome> => {
    try {
      setResult(null)
      setError(null)
      setRagHit(null)
      setAppState('idle')
      await window.electronAPI.toggleClickThrough(true)
      await waitForPaint()
      const base64 = await window.electronAPI.captureScreen()
      setScreenshot(base64)
      setAppState('processing')
      await window.electronAPI.toggleClickThrough(false)

      const result = await window.electronAPI.queryOllama({ prompt, imageBase64: base64, skipRag })
      if (result.ragHit) setRagHit(result.ragHit)
      if (!isActionableResult(result)) {
        return { kind: 'notfound', message: result.instruction || 'Not visible or ambiguous - describe the target more specifically' }
      }
      return { kind: 'found', result }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      await window.electronAPI.toggleClickThrough(false)
      if (msg.toLowerCase().includes('cancel')) return { kind: 'cancelled' }
      return { kind: 'error', message: msg }
    }
  }, [])

  const showGuidanceResult = useCallback(async (result: OllamaResult): Promise<void> => {
    setResult(result)
    setAppState('guidance')
    await window.electronAPI.enterGuidance()
  }, [])

  const handleSubmit = useCallback(async (prompt: string) => {
    if (!prompt.trim() || isStepRunning.current) return
    isStepRunning.current = true

    const cleanPrompt = prompt.trim()
    setOriginalPrompt(cleanPrompt)
    setStepCount(1)
    setReplayTotal(0)
    replayRef.current = null
    recordedStepsRef.current = []
    lastInstructionRef.current = ''

    try {
      const out = await captureAndQuery(cleanPrompt)
      if (out.kind === 'found') {
        lastInstructionRef.current = out.result.instruction
        recordedStepsRef.current = [{ instruction: out.result.instruction }]
        await showGuidanceResult(out.result)
      } else if (out.kind === 'cancelled') {
        setAppState('triggered')
      } else {
        setError(out.message)
        setAppState('triggered')
      }
    } finally {
      isStepRunning.current = false
    }
  }, [captureAndQuery, showGuidanceResult])

  /** Retry the last query with RAG disabled — user dismissed a bad guide hit. */
  const handleRetryWithoutGuide = useCallback(async () => {
    if (!originalPrompt || isStepRunning.current) return
    isStepRunning.current = true
    setRagHit(null)
    try {
      const out = await captureAndQuery(originalPrompt, true)
      if (out.kind === 'found') {
        lastInstructionRef.current = out.result.instruction
        recordedStepsRef.current = [{ instruction: out.result.instruction }]
        await showGuidanceResult(out.result)
      } else if (out.kind === 'cancelled') {
        setAppState('triggered')
      } else {
        setError(out.message)
        setAppState('triggered')
      }
    } finally {
      isStepRunning.current = false
    }
  }, [originalPrompt, captureAndQuery, showGuidanceResult])

  /** Run one step of an active replay (relocates the stored control live). */
  const runReplayStep = useCallback(async (index: number): Promise<void> => {
    const rep = replayRef.current
    if (!rep) return

    if (index >= rep.guide.steps.length) {
      replayRef.current = null
      setResult(null)
      setError('All done — you finished this walkthrough!')
      setAppState('triggered')
      await window.electronAPI.toggleClickThrough(false)
      return
    }

    const step = rep.guide.steps[index]
    setStepCount(index + 1)
    const prompt = buildReplayPrompt(step.instruction, rep.guide.title, index, rep.guide.steps.length)
    const out = await captureAndQuery(prompt)

    if (out.kind === 'cancelled') {
      setAppState('triggered')
      return
    }
    lastInstructionRef.current = step.instruction
    if (out.kind === 'found') {
      // Keep the located box/point, but show the helper's own wording on the card.
      await showGuidanceResult({ ...out.result, instruction: step.instruction })
    } else {
      // Couldn't pinpoint it this run — still guide the user with the saved words.
      await showGuidanceResult({
        target_box: [0, 0, 0, 0],
        target_point: { x: 0, y: 0 },
        instruction: step.instruction,
        source: 'ollama',
        confidence: 0,
        verified: true,
      })
    }
  }, [captureAndQuery, showGuidanceResult])

  const handleNextStep = useCallback(async () => {
    if (isStepRunning.current) return
    isStepRunning.current = true
    try {
      const rep = replayRef.current
      if (rep) {
        const nextIndex = rep.index + 1
        replayRef.current = { guide: rep.guide, index: nextIndex }
        await runReplayStep(nextIndex)
        return
      }

      if (!originalPrompt) return
      const followUp = buildNextStepPrompt(originalPrompt, lastInstructionRef.current)
      const out = await captureAndQuery(followUp)
      if (out.kind === 'found') {
        lastInstructionRef.current = out.result.instruction
        recordedStepsRef.current.push({ instruction: out.result.instruction })
        setStepCount(prev => prev + 1)
        await showGuidanceResult(out.result)
      } else if (out.kind === 'cancelled') {
        setAppState('triggered')
      } else {
        setError(out.message)
        setAppState('triggered')
      }
    } finally {
      isStepRunning.current = false
    }
  }, [originalPrompt, captureAndQuery, showGuidanceResult, runReplayStep])

  /** Auto-execution: click the located target for the user, then advance. */
  const handleDoItForMe = useCallback(async () => {
    const pt = ollamaResult?.target_point
    if (!pt || (pt.x === 0 && pt.y === 0)) return
    try {
      await window.electronAPI.performClick(pt)
    } catch { /* surfaced as a no-op; user can still click manually */ }
    // Let the underlying app react to the click, then move to the next step.
    await new Promise(resolve => setTimeout(resolve, 750))
    await handleNextStep()
  }, [ollamaResult, handleNextStep])

  /** Start replaying a saved walkthrough chosen from the launcher. */
  const handleStartGuide = useCallback(async (guide: Guide) => {
    if (isStepRunning.current || guide.steps.length === 0) return
    isStepRunning.current = true
    setOriginalPrompt(guide.goal || guide.title)
    setReplayTotal(guide.steps.length)
    recordedStepsRef.current = []
    lastInstructionRef.current = ''
    replayRef.current = { guide, index: 0 }
    try {
      await runReplayStep(0)
    } finally {
      isStepRunning.current = false
    }
  }, [runReplayStep])

  /** Save the steps recorded during this live session as a named walkthrough. */
  const handleSaveGuide = useCallback(async (title: string): Promise<boolean> => {
    const steps = recordedStepsRef.current
    if (steps.length === 0) return false
    try {
      await window.electronAPI.saveGuide({
        title: title.trim() || originalPrompt || 'Untitled walkthrough',
        goal: originalPrompt,
        appLabel: activeApp,
        steps: steps.map(s => ({ instruction: s.instruction })),
      })
      refreshGuides()
      return true
    } catch {
      return false
    }
  }, [originalPrompt, activeApp, refreshGuides])

  const handleImportGuide = useCallback(async (): Promise<string> => {
    try {
      const res = await window.electronAPI.importGuide()
      if (res.ok) refreshGuides()
      return res.message
    } catch (err) {
      return err instanceof Error ? err.message : String(err)
    }
  }, [refreshGuides])

  const handleDeleteGuide = useCallback(async (id: string): Promise<void> => {
    try {
      await window.electronAPI.deleteGuide(id)
      refreshGuides()
    } catch { /* ignore */ }
  }, [refreshGuides])

  const handleExportGuide = useCallback(async (id: string): Promise<string> => {
    try {
      const res = await window.electronAPI.exportGuide(id)
      return res.message
    } catch (err) {
      return err instanceof Error ? err.message : String(err)
    }
  }, [])

  const handleCompleteOnboarding = useCallback(() => {
    if (!settings) return
    void handleSaveSettings({ ...settings, onboarded: true })
  }, [settings, handleSaveSettings])

  useEffect(() => window.electronAPI.onActivate((appName: string) => {
    if (appName) setActiveApp(cleanLabel(appName))
    activate()
  }), [activate])
  useEffect(() => window.electronAPI.onForceDismiss(dismiss), [dismiss])
  useEffect(() => window.electronAPI.onNextStep(handleNextStep), [handleNextStep])

  // Hover-over-card: toggle click-through dynamically in guidance mode
  useEffect(() => {
    if (appState !== 'guidance') return

    let overCard = false
    const onMove = (e: MouseEvent): void => {
      const hit = document.elementFromPoint(e.clientX, e.clientY)
      const now = hit?.closest('[data-cue-card]') !== null
      if (now !== overCard) {
        overCard = now
        window.electronAPI.toggleClickThrough(!now)
      }
    }

    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [appState])

  // Keyboard: Escape dismisses + cancels in-flight query
  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault()
        void dismiss()
      }
    }
    window.addEventListener('keydown', handler, { capture: true })
    return () => window.removeEventListener('keydown', handler, { capture: true })
  }, [dismiss])

  const showCommandBar = appState === 'triggered' || appState === 'processing'
  const showGuidance = appState === 'guidance' && ollamaResult !== null
  const canSaveWalkthrough = replayTotal === 0 && recordedStepsRef.current.length > 0
  const simpleMode = settings?.simpleMode ?? true
  const onDevice = (settings?.activeProviderId ?? 'ollama') === 'ollama'
  const canAutoClick = Boolean(
    ollamaResult?.target_point &&
    !(ollamaResult.target_point.x === 0 && ollamaResult.target_point.y === 0),
  )
  // Hands-free auto-click only fires when Cue is actually confident in the
  // target (refine-pass verified or high confidence). Otherwise the user still
  // sees a manual "Do it for me" button but nothing clicks on its own.
  const autoConfident = Boolean(
    ollamaResult &&
    (ollamaResult.source === 'verified_crop' || (ollamaResult.confidence ?? 0) >= 0.7),
  )
  const autoMode = (settings?.autoRun ?? 'ask') === 'auto' && autoConfident

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      <AnimatePresence>
        {showCommandBar && (
          <motion.div
            className="fixed inset-0 cue-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGuidance && ollamaResult && (
          <OverlayCanvas
            key="canvas"
            targetBox={ollamaResult.target_box}
            targetPoint={ollamaResult.target_point}
            instruction={ollamaResult.instruction}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGuidance && ollamaResult && simpleMode && (
          <BigCaption
            key="caption"
            instruction={ollamaResult.instruction}
            stepCount={stepCount}
            totalSteps={replayTotal}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCommandBar && (
          <CommandBar
            key="bar"
            isLoading={appState === 'processing'}
            error={error}
            modelName={modelName}
            activeApp={activeApp}
            settings={settings}
            guides={guides}
            onDevice={onDevice}
            showOnboarding={Boolean(settings && !settings.onboarded)}
            onCompleteOnboarding={handleCompleteOnboarding}
            onSaveSettings={handleSaveSettings}
            onTestProvider={handleTestProvider}
            onSubmit={handleSubmit}
            onStartGuide={handleStartGuide}
            onImportGuide={handleImportGuide}
            onExportGuide={handleExportGuide}
            onDeleteGuide={handleDeleteGuide}
            onDismiss={dismiss}
            onCancel={dismiss}
            ragHit={ragHit}
            onRetryWithoutGuide={handleRetryWithoutGuide}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGuidance && ollamaResult && (
          <InstructionCard
            key="card"
            instruction={ollamaResult.instruction}
            stepCount={stepCount}
            totalSteps={replayTotal}
            canSave={canSaveWalkthrough}
            simpleMode={simpleMode}
            autoMode={autoMode}
            canAutoClick={canAutoClick}
            onDoItForMe={handleDoItForMe}
            onSaveGuide={handleSaveGuide}
            onDismiss={dismiss}
            onNextStep={handleNextStep}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
