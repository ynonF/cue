import React from 'react'
import { motion } from 'framer-motion'

interface Props {
  instruction: string
  stepCount: number
  totalSteps?: number
}

/**
 * Oversized, high-contrast caption shown at the top of the screen during
 * guidance when Simple Mode is on. Designed to be readable from across a room
 * by a non-technical or low-vision user. Click-through (no pointer events).
 */
export function BigCaption({ instruction, stepCount, totalSteps = 0 }: Props): React.JSX.Element {
  const stepLabel = totalSteps > 0 ? `Step ${Math.min(stepCount, totalSteps)} of ${totalSteps}` : `Step ${stepCount}`

  return (
    <div
      style={{
        position: 'fixed',
        top: 28,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9997,
        width: 'min(880px, 92vw)',
        pointerEvents: 'none',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        style={{
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          maxWidth: '100%',
          padding: '18px 28px',
          background: 'rgba(8, 10, 15, 0.97)',
          border: '2px solid #fbbf24',
          borderRadius: 16,
          boxShadow: '0 18px 60px rgba(0,0,0,0.7)',
        }}
      >
        <span style={{
          color: '#fbbf24',
          fontSize: 16,
          fontWeight: 800,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
        }}>
          {stepLabel}
        </span>
        <motion.span
          key={instruction}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          style={{
            color: '#ffffff',
            fontSize: 30,
            lineHeight: 1.25,
            fontWeight: 700,
            textAlign: 'center',
          }}
        >
          {instruction}
        </motion.span>
      </motion.div>
    </div>
  )
}
