import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

interface Props {
  instruction: string
  stepCount: number
  /** When > 0, we're replaying a saved walkthrough of this many steps. */
  totalSteps?: number
  /** True when the current live session has steps that can be saved. */
  canSave?: boolean
  /** Large-text, high-contrast presentation. */
  simpleMode?: boolean
  /** User has consented to hands-free clicking ('auto'). */
  autoMode?: boolean
  /** There is a real target point Cue could click. */
  canAutoClick?: boolean
  onDoItForMe?: () => void
  onSaveGuide?: (title: string) => Promise<boolean>
  onDismiss: () => void
  onNextStep: () => void
}

export function InstructionCard({
  instruction, stepCount, totalSteps = 0, canSave = false,
  simpleMode = false, autoMode = false, canAutoClick = false,
  onDoItForMe, onSaveGuide, onDismiss, onNextStep,
}: Props): React.JSX.Element {
  const [savingOpen, setSavingOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [autoStopped, setAutoStopped] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)

  const doItRef = useRef(onDoItForMe)
  doItRef.current = onDoItForMe

  const replaying = totalSteps > 0
  const stepLabel = replaying ? `Step ${Math.min(stepCount, totalSteps)} of ${totalSteps}` : `Step ${stepCount}`
  const showAutoClick = canAutoClick && Boolean(onDoItForMe)

  // Reset the auto-countdown state whenever the step (instruction) changes.
  useEffect(() => { setAutoStopped(false) }, [instruction])

  // Consent-based hands-free countdown, then click.
  useEffect(() => {
    if (!autoMode || !showAutoClick || autoStopped) { setCountdown(null); return }
    let n = 3
    setCountdown(n)
    const id = window.setInterval(() => {
      n -= 1
      if (n <= 0) {
        window.clearInterval(id)
        setCountdown(null)
        doItRef.current?.()
      } else {
        setCountdown(n)
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [instruction, autoMode, showAutoClick, autoStopped])

  const submitSave = async (): Promise<void> => {
    if (!onSaveGuide || saveState === 'saving') return
    setSaveState('saving')
    const ok = await onSaveGuide(title)
    if (ok) {
      setSaveState('saved')
      setTimeout(() => { setSavingOpen(false); setSaveState('idle'); setTitle('') }, 1400)
    } else {
      setSaveState('idle')
    }
  }

  // Simple Mode = larger, higher-contrast presentation.
  const cardWidth = simpleMode ? 384 : 320
  const instrSize = simpleMode ? 17 : 13.5
  const btnH = simpleMode ? 40 : 32
  const btnFont = simpleMode ? 14 : 11.5
  const counting = autoMode && !autoStopped && countdown !== null

  return (
    <div
      style={{
        position: 'fixed',
        right: 20,
        bottom: 20,
        zIndex: 9999,
        pointerEvents: 'none',
      }}
    >
      <motion.div
        data-cue-card
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.97 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          width: cardWidth,
          pointerEvents: 'auto',
          background: 'rgba(9, 11, 16, 0.97)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 10,
          boxShadow: '0 24px 64px rgba(0,0,0,0.7), 0 0 0 1px rgba(251,191,36,0.07)',
          overflow: 'hidden',
        }}
      >
        {/* Amber left accent bar */}
        <div style={{
          position: 'absolute',
          left: 0, top: 0, bottom: 0,
          width: 3,
          background: 'linear-gradient(180deg, #fbbf24, #67e8f9)',
          borderRadius: '10px 0 0 10px',
        }} />

        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px 10px 18px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 7, height: 7, borderRadius: '50%',
              background: '#fbbf24',
              boxShadow: '0 0 0 3px rgba(251,191,36,0.15), 0 0 12px rgba(251,191,36,0.7)',
              flexShrink: 0,
            }} />
            <span style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: 10,
              fontWeight: 750,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
            }}>
              {replaying ? 'Walkthrough' : 'Cue'}
            </span>
            <div style={{
              padding: '2px 8px',
              background: 'rgba(251,191,36,0.1)',
              border: '1px solid rgba(251,191,36,0.22)',
              borderRadius: 5,
              color: 'rgba(251,185,36,0.9)',
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.04em',
            }}>
              {stepLabel}
            </div>
          </div>

          <button
            type="button"
            aria-label="Dismiss"
            onClick={onDismiss}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 26, height: 26, flexShrink: 0,
              background: 'rgba(255,255,255,0.055)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 6,
              color: 'rgba(255,255,255,0.45)',
              cursor: 'pointer',
              transition: 'background 130ms, color 130ms',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)'
              ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.85)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.055)'
              ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.45)'
            }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Instruction text */}
        <motion.p
          key={instruction}
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          style={{
            margin: 0,
            padding: '0 18px 14px',
            color: 'rgba(255,255,255,0.92)',
            fontSize: instrSize,
            fontWeight: simpleMode ? 600 : 450,
            lineHeight: 1.5,
            userSelect: 'text',
            cursor: 'text',
          }}
        >
          {instruction}
        </motion.p>

        {/* "Do it for me" / hands-free countdown */}
        {showAutoClick && (
          <div style={{ padding: '0 18px 12px' }}>
            {counting ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  height: btnH,
                  background: 'rgba(251,191,36,0.14)',
                  border: '1px solid rgba(251,191,36,0.4)',
                  borderRadius: 8,
                  color: '#fbbf24', fontSize: btnFont, fontWeight: 750,
                }}>
                  Doing it for you in {countdown}…
                </div>
                <button
                  type="button"
                  onClick={() => setAutoStopped(true)}
                  style={{
                    height: btnH, padding: '0 14px',
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: 8, color: 'rgba(255,255,255,0.85)',
                    fontSize: btnFont, fontWeight: 700, cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => doItRef.current?.()}
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  width: '100%', height: btnH,
                  background: 'linear-gradient(135deg, #67e8f9, #22d3ee)',
                  border: 'none', borderRadius: 8,
                  color: '#06232b', fontSize: btnFont, fontWeight: 800, cursor: 'pointer',
                  boxShadow: '0 4px 16px rgba(34,211,238,0.28)',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M5 2.5 12.5 8 5 13.5z" /></svg>
                Do it for me
              </button>
            )}
          </div>
        )}

        {/* Save walkthrough input (live sessions only) */}
        <AnimatePresence>
          {savingOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              style={{ overflow: 'hidden', padding: '0 18px 12px' }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  autoFocus
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') void submitSave() }}
                  placeholder="Name it, e.g. Join the family video call"
                  spellCheck={false}
                  style={{
                    flex: 1,
                    height: btnH,
                    padding: '0 10px',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 6,
                    color: 'rgba(255,255,255,0.92)',
                    fontSize: simpleMode ? 14 : 12.5,
                    outline: 'none',
                  }}
                />
                <button
                  type="button"
                  onClick={() => void submitSave()}
                  disabled={saveState === 'saving'}
                  style={{
                    height: btnH, padding: '0 12px',
                    background: saveState === 'saved' ? 'rgba(52,211,153,0.18)' : 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                    border: 'none', borderRadius: 6,
                    color: saveState === 'saved' ? 'rgba(167,243,208,0.95)' : '#111317',
                    fontSize: btnFont, fontWeight: 750, cursor: 'pointer', whiteSpace: 'nowrap',
                  }}
                >
                  {saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved ✓' : 'Save'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer actions */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '10px 14px 14px',
          borderTop: '1px solid rgba(255,255,255,0.06)',
        }}>
          <div>
            {canSave && !savingOpen && (
              <button
                type="button"
                onClick={() => setSavingOpen(true)}
                title="Save this as a reusable walkthrough"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  height: btnH, padding: '0 10px',
                  background: 'transparent',
                  border: '1px solid rgba(103,232,249,0.25)',
                  borderRadius: 6,
                  color: 'rgba(103,232,249,0.85)',
                  fontSize: btnFont, fontWeight: 650, cursor: 'pointer',
                }}
              >
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                  <path d="M3.5 2h7l1 1v9l-4.5-2.2L2.5 12V3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                </svg>
                Save walkthrough
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={onNextStep}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                height: btnH, padding: '0 12px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 6,
                color: 'rgba(255,255,255,0.8)',
                fontSize: btnFont,
                fontWeight: 650,
                cursor: 'pointer',
                transition: 'background 130ms, color 130ms, border-color 130ms',
              }}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLButtonElement
                el.style.background = 'rgba(103,232,249,0.08)'
                el.style.color = 'rgba(103,232,249,0.9)'
                el.style.borderColor = 'rgba(103,232,249,0.22)'
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLButtonElement
                el.style.background = 'rgba(255,255,255,0.06)'
                el.style.color = 'rgba(255,255,255,0.8)'
                el.style.borderColor = 'rgba(255,255,255,0.1)'
              }}
            >
              Next
              {!simpleMode && (
                <span style={{ color: 'rgba(255,255,255,0.42)', fontSize: 10, fontWeight: 650 }}>
                  Ctrl+Shift+Enter
                </span>
              )}
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onDismiss}
              style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                height: btnH, padding: '0 14px',
                background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                border: 'none',
                borderRadius: 6,
                color: '#111317',
                fontSize: btnFont,
                fontWeight: 750,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(251,191,36,0.25)',
                transition: 'filter 130ms, transform 130ms, box-shadow 130ms',
              }}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLButtonElement
                el.style.filter = 'brightness(1.07)'
                el.style.transform = 'translateY(-1px)'
                el.style.boxShadow = '0 6px 20px rgba(251,191,36,0.38)'
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLButtonElement
                el.style.filter = ''
                el.style.transform = ''
                el.style.boxShadow = '0 4px 14px rgba(251,191,36,0.25)'
              }}
            >
              Done
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
