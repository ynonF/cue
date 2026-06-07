import React, { useMemo } from 'react'
import { motion } from 'framer-motion'

const cursorImageUrl = new URL('../assets/pixel-hand-cursor.png', import.meta.url).href
const CURSOR_SOURCE_WIDTH = 223
const CURSOR_SOURCE_HEIGHT = 304
const CURSOR_BASE_WIDTH = 38
const CURSOR_HOTSPOT_SOURCE_X = 53
const CURSOR_HOTSPOT_SOURCE_Y = 8

interface TargetPoint { x: number; y: number }
interface Props {
  targetBox: [number, number, number, number]
  targetPoint?: TargetPoint
  instruction: string
}

function toCSS([ymin, xmin, ymax, xmax]: [number, number, number, number]) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  return {
    top: (ymin / 1000) * vh,
    left: (xmin / 1000) * vw,
    width: ((xmax - xmin) / 1000) * vw,
    height: ((ymax - ymin) / 1000) * vh,
  }
}

function toPoint(
  box: ReturnType<typeof toCSS>,
  targetPoint?: TargetPoint,
): { x: number; y: number } {
  const center = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  if (targetPoint && Number.isFinite(targetPoint.x) && Number.isFinite(targetPoint.y)) {
    const point = {
      x: (targetPoint.x / 1000) * window.innerWidth,
      y: (targetPoint.y / 1000) * window.innerHeight,
    }
    const isInsideBox =
      point.x >= box.left &&
      point.x <= box.left + box.width &&
      point.y >= box.top &&
      point.y <= box.top + box.height

    if (isInsideBox) return point
  }
  return center
}

function getCursorMetrics(vw: number, vh: number): {
  width: number
  height: number
  hotspotX: number
  hotspotY: number
} {
  const scale = clamp(Math.min(vw, vh) / 1080, 0.82, 1.08)
  const width = Math.round(CURSOR_BASE_WIDTH * scale)
  const height = Math.round(width * CURSOR_SOURCE_HEIGHT / CURSOR_SOURCE_WIDTH)

  return {
    width,
    height,
    hotspotX: Math.round(width * CURSOR_HOTSPOT_SOURCE_X / CURSOR_SOURCE_WIDTH),
    hotspotY: Math.round(height * CURSOR_HOTSPOT_SOURCE_Y / CURSOR_SOURCE_HEIGHT),
  }
}

/** Corner bracket accent drawn at each corner of the target box */
function CornerMarks({ width, height }: { width: number; height: number }): React.JSX.Element {
  const arm = Math.min(14, Math.max(6, Math.min(width, height) * 0.22))
  const t = 2.5 // stroke width
  const c = 'rgba(251,185,36,0.95)'
  const style: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    overflow: 'visible',
    pointerEvents: 'none',
  }
  return (
    <svg style={style} width={width} height={height}>
      {/* top-left */}
      <path d={`M${t / 2},${arm + t / 2} L${t / 2},${t / 2} L${arm + t / 2},${t / 2}`}
        fill="none" stroke={c} strokeWidth={t} strokeLinecap="round" />
      {/* top-right */}
      <path d={`M${width - arm - t / 2},${t / 2} L${width - t / 2},${t / 2} L${width - t / 2},${arm + t / 2}`}
        fill="none" stroke={c} strokeWidth={t} strokeLinecap="round" />
      {/* bottom-left */}
      <path d={`M${t / 2},${height - arm - t / 2} L${t / 2},${height - t / 2} L${arm + t / 2},${height - t / 2}`}
        fill="none" stroke={c} strokeWidth={t} strokeLinecap="round" />
      {/* bottom-right */}
      <path d={`M${width - arm - t / 2},${height - t / 2} L${width - t / 2},${height - t / 2} L${width - t / 2},${height - arm - t / 2}`}
        fill="none" stroke={c} strokeWidth={t} strokeLinecap="round" />
    </svg>
  )
}

export function OverlayCanvas({ targetBox, targetPoint, instruction }: Props): React.JSX.Element | null {
  const b = useMemo(() => toCSS(targetBox), [targetBox])
  if (targetBox.every(v => v === 0)) return null

  const point = toPoint(b, targetPoint)
  const vw = window.innerWidth
  const vh = window.innerHeight
  const cursor = getCursorMetrics(vw, vh)

  // Spotlight: ellipse centred on the target
  const spotX = (point.x / vw) * 100
  const spotY = (point.y / vh) * 100
  const rx = clamp((b.width / vw) * 100 * 3.2, 9, 26)
  const ry = clamp((b.height / vh) * 100 * 3.8, 9, 28)

  // Cursor: offset so the fingertip lands on the target point.
  const PAD = 10
  const cursorLeft = clamp(point.x - cursor.hotspotX, PAD, vw - cursor.width - PAD)
  const cursorTop = clamp(point.y - cursor.hotspotY, PAD, vh - cursor.height - PAD)

  // Action label: prefer above the box, fall back to below
  const labelH = 36
  const labelW = Math.min(280, vw - 24)
  const labelAbove = b.top - labelH - 10 > PAD
  const labelTop  = labelAbove ? b.top - labelH - 10 : b.top + b.height + 10
  const labelLeft = clamp(b.left + b.width / 2 - labelW / 2, PAD, vw - labelW - PAD)

  const labelText = instruction.replace(/^click(ing)?\s+/i, '').replace(/\s+/g, ' ').trim().slice(0, 80)

  return (
    <motion.div
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 9998 }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Dim backdrop with spotlight */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse ${rx}% ${ry}% at ${spotX}% ${spotY}%, transparent 0%, transparent 34%, rgba(0,0,0,0.68) 100%)`,
        }}
      />

      {/* Target highlight box */}
      <motion.div
        key={targetBox.join('-')}
        className="absolute"
        initial={{ opacity: 0, scale: 1.06 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        style={{
          top: b.top - 3,
          left: b.left - 3,
          width: b.width + 6,
          height: b.height + 6,
          borderRadius: 6,
          background: 'rgba(251,185,36,0.045)',
          boxShadow: [
            '0 0 0 1.25px rgba(251,185,36,0.92)',
            '0 0 10px 2px rgba(251,185,36,0.42)',
            '0 0 28px 4px rgba(251,185,36,0.16)',
          ].join(', '),
        }}
      >
        {/* Pulsing outer ring */}
        <motion.div
          className="absolute"
          animate={{ opacity: [0.6, 0.15, 0.6], scale: [1, 1.06, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            inset: -6,
            borderRadius: 10,
            border: '1px solid rgba(251,185,36,0.45)',
            boxShadow: '0 0 18px 4px rgba(251,185,36,0.18)',
          }}
        />
        <CornerMarks width={b.width + 6} height={b.height + 6} />
      </motion.div>

      {/* Action label anchored to the box */}
      <motion.div
        initial={{ opacity: 0, y: labelAbove ? 6 : -6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22, delay: 0.06 }}
        style={{
          position: 'absolute',
          top: labelTop,
          left: labelLeft,
          width: labelW,
          padding: '6px 10px',
          background: 'rgba(8, 10, 15, 0.96)',
          border: '1px solid rgba(251,191,36,0.3)',
          borderRadius: 7,
          boxShadow: '0 8px 32px rgba(0,0,0,0.55)',
          color: 'rgba(255,255,255,0.93)',
          fontSize: 12,
          fontWeight: 500,
          lineHeight: 1.3,
          textAlign: 'center',
          letterSpacing: 0.01,
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
        }}
      >
        <span style={{ display: 'none' }}>
          →
        </span>
        <span style={{ color: 'rgba(251,185,36,0.85)', fontWeight: 700, fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', marginRight: 6 }}>
          &gt;
        </span>
        {labelText || instruction.slice(0, 80)}
      </motion.div>

      {/* Cursor pointer */}
      <motion.div
        className="absolute"
        initial={{ opacity: 0, scale: 0.9, x: -6, y: 6 }}
        animate={{ opacity: 1, scale: 1, x: 0, y: [0, -3, 0] }}
        exit={{ opacity: 0, scale: 0.93 }}
        transition={{
          duration: 0.45,
          y: { duration: 1.8, repeat: Infinity, ease: 'easeInOut', delay: 0.3 },
        }}
        style={{
          left: cursorLeft,
          top: cursorTop,
          filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.72))',
          transformOrigin: `${cursor.hotspotX}px ${cursor.hotspotY}px`,
        }}
      >
        <img
          src={cursorImageUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{
            display: 'block',
            width: cursor.width,
            height: cursor.height,
            objectFit: 'contain',
            imageRendering: 'pixelated',
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        />
      </motion.div>
    </motion.div>
  )
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}
