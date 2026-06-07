#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════
// generate-icon.mjs
//
// Generates resources/icon.ico from a pure-Node.js PNG encoder.
// No binary dependencies, no canvas, no Jimp — just Buffer math + png-to-ico.
//
// Produces a multi-size ICO containing: 256, 128, 64, 48, 32, 16 px frames.
// Design: amber (#FBB924) rounded-rectangle background + white "C" lettermark.
//
// Run:  node scripts/generate-icon.mjs
//       npm run generate-icon          (called automatically by npm run dist:win)
// ═══════════════════════════════════════════════════════════════════════════════

import { writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createHash } from 'node:crypto'
import { deflateSync } from 'node:zlib'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const RESOURCES = join(ROOT, 'resources')

if (!existsSync(RESOURCES)) mkdirSync(RESOURCES, { recursive: true })

// ── Minimal PNG encoder ───────────────────────────────────────────────────────
// Writes a 32-bit RGBA PNG without any external library.
// Spec: http://www.libpng.org/pub/png/spec/1.2/PNG-Contents.html

function writePNG(width, height, pixels /* Uint8Array, RGBA, row-major */) {
  // Filter byte (0 = None) prepended to each scanline
  const rawRows = []
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 4)
    row[0] = 0 // filter type: None
    pixels.copy(row, 1, y * width * 4, (y + 1) * width * 4)
    rawRows.push(row)
  }
  const rawData = Buffer.concat(rawRows)
  const compressed = deflateSync(rawData, { level: 6 })

  function crc32(buf) {
    let crc = 0xffffffff
    for (const b of buf) {
      crc ^= b
      for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
    return (crc ^ 0xffffffff) >>> 0
  }

  function chunk(type, data) {
    const t = Buffer.from(type, 'ascii')
    const d = Buffer.isBuffer(data) ? data : Buffer.from(data)
    const len = Buffer.alloc(4); len.writeUInt32BE(d.length)
    const crcBuf = Buffer.alloc(4)
    crcBuf.writeUInt32BE(crc32(Buffer.concat([t, d])))
    return Buffer.concat([len, t, d, crcBuf])
  }

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8     // bit depth
  ihdr[9] = 6     // colour type: RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0

  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ── Pixel renderer ────────────────────────────────────────────────────────────
// Draws the Cue icon at an arbitrary square size.
//
// Visual layout:
//   • Amber (#FBB924) filled circle background
//   • White semi-circle "C" arc (lettermark) centred in the icon
//   • Subtle inner glow ring on the background

function renderIconPixels(size) {
  const pixels = Buffer.alloc(size * size * 4)   // RGBA

  const cx = size / 2   // centre x
  const cy = size / 2   // centre y
  const r  = size / 2   // outer radius (fills the square)

  // Colours
  const AMBER       = [251, 185, 36,  255]  // #FBB924
  const AMBER_DARK  = [220, 158, 18,  255]  // darker ring at edge
  const WHITE       = [255, 255, 255, 255]
  const TRANSPARENT = [0,   0,   0,   0  ]

  function setPixel(x, y, rgba) {
    if (x < 0 || x >= size || y < 0 || y >= size) return
    const idx = (y * size + x) * 4
    pixels[idx]     = rgba[0]
    pixels[idx + 1] = rgba[1]
    pixels[idx + 2] = rgba[2]
    pixels[idx + 3] = rgba[3]
  }

  // Anti-aliased circle fill (amber background)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx + 0.5
      const dy = y - cy + 0.5
      const dist = Math.sqrt(dx * dx + dy * dy)
      const edgeDist = r - dist

      if (edgeDist <= 0) {
        setPixel(x, y, TRANSPARENT)
      } else {
        // Soft edge anti-aliasing over 1px
        const alpha = Math.min(1, edgeDist) * 255 | 0
        // Subtle radial gradient: lighter amber at centre, slightly darker at rim
        const t = dist / r   // 0 = centre, 1 = rim
        const rb = (AMBER[0] * (1 - t * 0.12)) | 0
        const gb = (AMBER[1] * (1 - t * 0.10)) | 0
        const bb = (AMBER[2] * (1 - t * 0.05)) | 0
        setPixel(x, y, [rb, gb, bb, alpha])
      }
    }
  }

  // "C" lettermark — a thick arc from ~220° to ~140° (anti-clockwise opening on right)
  // Arc parameters scale with icon size
  const arcR     = r * 0.52   // arc radius (centre of stroke)
  const arcW     = r * 0.18   // stroke width (half-width = arcW/2)
  const gapAngle = 55 * Math.PI / 180  // angular gap half-width on the right side
  const startAngle = gapAngle           // angle where arc starts (clockwise from right)
  const endAngle   = 2 * Math.PI - gapAngle  // angle where arc ends

  // End caps: draw filled circles at the two endpoints of the arc
  function arcEndCap(angle) {
    const ex = cx + arcR * Math.cos(angle)
    const ey = cy + arcR * Math.sin(angle)
    const capR = arcW * 0.55
    for (let y = Math.floor(ey - capR) - 1; y <= Math.ceil(ey + capR) + 1; y++) {
      for (let x = Math.floor(ex - capR) - 1; x <= Math.ceil(ex + capR) + 1; x++) {
        const d = Math.sqrt((x - ex + 0.5) ** 2 + (y - ey + 0.5) ** 2)
        const a = Math.min(1, Math.max(0, capR - d)) * 255 | 0
        if (a > 0) {
          const idx = (y * size + x) * 4
          // Blend white over existing pixel
          const bg = pixels.slice(idx, idx + 4)
          const alpha = a / 255
          pixels[idx]     = (WHITE[0] * alpha + bg[0] * (1 - alpha)) | 0
          pixels[idx + 1] = (WHITE[1] * alpha + bg[1] * (1 - alpha)) | 0
          pixels[idx + 2] = (WHITE[2] * alpha + bg[2] * (1 - alpha)) | 0
          pixels[idx + 3] = Math.min(255, bg[3] + a) | 0
        }
      }
    }
  }

  // Draw the arc stroke (rasterise by testing each pixel's distance to the arc)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx + 0.5
      const dy = y - cy + 0.5
      const dist = Math.sqrt(dx * dx + dy * dy)
      const angle = Math.atan2(dy, dx)  // -π to π
      const normAngle = angle < 0 ? angle + 2 * Math.PI : angle  // 0 to 2π

      // Is this pixel in the arc's angular range?
      const inArc = normAngle >= startAngle && normAngle <= endAngle

      if (inArc) {
        const strokeDist = Math.abs(dist - arcR)
        const edgeAlpha = Math.max(0, arcW * 0.5 - strokeDist)
        if (edgeAlpha > 0) {
          const a = Math.min(1, edgeAlpha) * 255 | 0
          const idx = (y * size + x) * 4
          const bg = pixels.slice(idx, idx + 4)
          const alpha = a / 255
          pixels[idx]     = (WHITE[0] * alpha + bg[0] * (1 - alpha)) | 0
          pixels[idx + 1] = (WHITE[1] * alpha + bg[1] * (1 - alpha)) | 0
          pixels[idx + 2] = (WHITE[2] * alpha + bg[2] * (1 - alpha)) | 0
          pixels[idx + 3] = Math.min(255, (bg[3] || 0) + a) | 0
        }
      }
    }
  }

  // Draw end caps
  arcEndCap(startAngle)
  arcEndCap(endAngle)

  return pixels
}

// ── Generate PNGs at all required ICO sizes ───────────────────────────────────

const ICO_SIZES = [256, 128, 64, 48, 32, 16]
const pngs = ICO_SIZES.map((size) => {
  console.log(`  rendering ${size}×${size}…`)
  const pixels = renderIconPixels(size)
  return writePNG(size, size, pixels)
})

// Write the 256×256 PNG as a standalone resource (useful for documentation)
writeFileSync(join(RESOURCES, 'icon.png'), writePNG(512, 512, renderIconPixels(512)))
console.log('  ✓ resources/icon.png (256×256 preview)')

// ── Convert PNG frames to ICO via png-to-ico ─────────────────────────────────
// png-to-ico accepts an array of PNG Buffers and returns an ICO Buffer.

let pngToIco
try {
  const req = createRequire(import.meta.url)
  pngToIco = req('png-to-ico')
} catch {
  console.error('\n  ✗ png-to-ico not found. Run: npm install  then retry.\n')
  process.exit(1)
}

const icoBuffer = await pngToIco(pngs)
writeFileSync(join(RESOURCES, 'icon.ico'), icoBuffer)
console.log('  ✓ resources/icon.ico (multi-size: 256/128/64/48/32/16)')

console.log('\nIcon generation complete.\n')
