// Generates the six placeholder leaf images in public/samples/ (run: npm run samples).
//
// These are NEUTRAL SYNTHETIC ILLUSTRATIONS drawn with a canvas and a seeded PRNG - not photographs and
// not copied from any dataset. They exist so the demo has files whose NAMES trigger the mock results
// (the mock reads the file name, never the pixels). Output is deterministic: same script, same images.
import { createCanvas } from '@napi-rs/canvas'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'samples')
const W = 800
const H = 600

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Leaf outline in local coordinates: base at (0,0), tip at (len,0). */
function leafPath(ctx, len, wid) {
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(len * 0.18, -wid * 1.15, len * 0.7, -wid * 0.95, len, 0)
  ctx.bezierCurveTo(len * 0.7, wid * 0.95, len * 0.18, wid * 1.15, 0, 0)
  ctx.closePath()
}

function blob(ctx, r, cx, cy, radius, jitter = 0.35, points = 14) {
  ctx.beginPath()
  for (let i = 0; i <= points; i++) {
    const ang = (i / points) * Math.PI * 2
    const rad = radius * (1 - jitter / 2 + r() * jitter)
    const x = cx + Math.cos(ang) * rad
    const y = cy + Math.sin(ang) * rad
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function randomInLeaf(r, len, wid) {
  const x = len * (0.1 + r() * 0.8)
  const half = wid * 0.85 * Math.sin(Math.PI * Math.min(1, x / len)) * 0.9
  return [x, (r() * 2 - 1) * half]
}

const MARKS = {
  healthy: () => {},
  blight(ctx, r, len, wid) {
    for (let i = 0; i < 5; i++) {
      const [x, y] = randomInLeaf(r, len, wid)
      const size = wid * (0.18 + r() * 0.22)
      ctx.fillStyle = 'rgba(190,200,90,0.45)'
      blob(ctx, r, x, y, size * 1.5)
      ctx.fill()
      ctx.fillStyle = 'rgba(70,45,25,0.88)'
      blob(ctx, r, x, y, size, 0.5)
      ctx.fill()
      ctx.fillStyle = 'rgba(40,25,15,0.7)'
      blob(ctx, r, x + size * 0.1, y, size * 0.5, 0.5)
      ctx.fill()
    }
  },
  greening(ctx, r, len, wid) {
    for (let i = 0; i < 16; i++) {
      const [x, y] = randomInLeaf(r, len, wid)
      const size = wid * (0.12 + r() * 0.25)
      const g = ctx.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(225,205,60,0.85)')
      g.addColorStop(1, 'rgba(225,205,60,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, size, 0, Math.PI * 2)
      ctx.fill()
    }
  },
  powdery(ctx, r, len, wid) {
    for (let i = 0; i < 260; i++) {
      const [x, y] = randomInLeaf(r, len, wid)
      ctx.fillStyle = `rgba(245,245,238,${0.25 + r() * 0.5})`
      ctx.beginPath()
      ctx.arc(x, y, 1.5 + r() * wid * 0.07, 0, Math.PI * 2)
      ctx.fill()
    }
  },
  bacterial(ctx, r, len, wid) {
    for (let i = 0; i < 55; i++) {
      const [x, y] = randomInLeaf(r, len, wid)
      const size = 2.5 + r() * wid * 0.05
      ctx.fillStyle = 'rgba(215,200,70,0.55)'
      ctx.beginPath()
      ctx.arc(x, y, size * 2.1, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(40,28,18,0.92)'
      ctx.beginPath()
      ctx.arc(x, y, size, 0, Math.PI * 2)
      ctx.fill()
    }
  },
}

function drawBackground(ctx, r, base) {
  const g = ctx.createLinearGradient(0, 0, W, H)
  g.addColorStop(0, base[0])
  g.addColorStop(1, base[1])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
}

function drawLeaf(ctx, r, { marks, angle, scale = 1, shift = [0, 0], tone = [58, 122, 52] }) {
  const len = 600 * scale
  const wid = 190 * scale
  ctx.save()
  ctx.translate(W / 2 - len / 2 + shift[0], H / 2 + shift[1])
  ctx.rotate(angle)
  ctx.shadowColor = 'rgba(0,0,0,0.3)'
  ctx.shadowBlur = 22
  ctx.shadowOffsetY = 10
  leafPath(ctx, len, wid)
  const [rr, gg, bb] = tone
  const grad = ctx.createLinearGradient(0, -wid, len, wid)
  grad.addColorStop(0, `rgb(${rr + 18},${gg + 20},${bb + 8})`)
  grad.addColorStop(1, `rgb(${rr - 14},${gg - 18},${bb - 10})`)
  ctx.fillStyle = grad
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.save()
  leafPath(ctx, len, wid)
  ctx.clip()
  // Veins: midrib plus side veins.
  ctx.strokeStyle = 'rgba(205,230,150,0.75)'
  ctx.lineWidth = 6 * scale
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(len, 0)
  ctx.stroke()
  ctx.lineWidth = 2.2
  for (let i = 1; i < 13; i++) {
    const x = (len * i) / 13
    for (const dir of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.quadraticCurveTo(x + len * 0.06, dir * wid * 0.45, x + len * 0.14, dir * wid * 0.95)
      ctx.stroke()
    }
  }
  // Fine leaf texture so the picture is sharp enough to pass the app's blur check.
  for (let i = 0; i < 3500; i++) {
    const [x, y] = randomInLeaf(r, len, wid)
    ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)'
    ctx.fillRect(x, y, 2 + r() * 2, 2 + r() * 2)
  }
  marks(ctx, r, len, wid)
  ctx.restore()
  // Short stalk.
  ctx.strokeStyle = 'rgb(90,120,50)'
  ctx.lineWidth = 9 * scale
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(-70 * scale, 8)
  ctx.stroke()
  ctx.restore()
}

function grain(ctx, r, amount) {
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = r() < 0.5 ? `rgba(255,255,255,${amount})` : `rgba(0,0,0,${amount})`
    ctx.fillRect(r() * W, r() * H, 2, 2)
  }
}

const SAMPLES = [
  { file: 'tomato_blight.jpg', seed: 11, marks: MARKS.blight, angle: -0.12, bg: ['#d9d2c0', '#b9b09a'] },
  { file: 'soybean_healthy.jpg', seed: 22, marks: MARKS.healthy, angle: 0.1, bg: ['#cfd6c4', '#a9b39a'], tone: [66, 135, 58] },
  { file: 'orange_greening.jpg', seed: 33, marks: MARKS.greening, angle: -0.05, bg: ['#d8d4c8', '#b4ae9c'], tone: [52, 118, 48] },
  { file: 'squash_powdery.jpg', seed: 44, marks: MARKS.powdery, angle: 0.16, bg: ['#d2cdbd', '#b1aa95'], tone: [48, 112, 50] },
  { file: 'peach_bacterial.jpg', seed: 55, marks: MARKS.bacterial, angle: -0.18, bg: ['#d6d0be', '#b6ae98'], tone: [70, 130, 52] },
  // Deliberately poor: off-centre, dim, out of focus. The mock also forces low confidence from the NAME.
  { file: 'uncertain.jpg', seed: 66, marks: (c, r, l, w) => { MARKS.blight(c, r, l, w); MARKS.bacterial(c, r, l, w) }, angle: 0.3, scale: 1.25, shift: [150, 40], bg: ['#a79f8c', '#8a826f'], blurry: true },
]

mkdirSync(OUT, { recursive: true })
for (const s of SAMPLES) {
  const r = rng(s.seed)
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  drawBackground(ctx, r, s.bg)
  drawLeaf(ctx, r, { marks: s.marks, angle: s.angle, scale: s.scale, shift: s.shift, tone: s.tone })
  grain(ctx, r, 0.06)
  let out = canvas
  if (s.blurry) {
    // Cheap blur: shrink then stretch back, then dim.
    const small = createCanvas(W / 7, H / 7)
    small.getContext('2d').drawImage(canvas, 0, 0, W / 7, H / 7)
    for (const k of [1, 2]) { const mid = createCanvas(W / (7 - k * 2), H / (7 - k * 2)); const mc = mid.getContext('2d'); mc.imageSmoothingQuality = 'high'; mc.drawImage(small, 0, 0, mid.width, mid.height); small.getContext('2d').clearRect(0, 0, small.width, small.height); small.getContext('2d').drawImage(mid, 0, 0, small.width, small.height) }
    out = createCanvas(W, H)
    const octx = out.getContext('2d')
    octx.imageSmoothingEnabled = true
    octx.imageSmoothingQuality = 'high'
    octx.drawImage(small, 0, 0, W, H)
    octx.fillStyle = 'rgba(0,0,0,0.22)'
    octx.fillRect(0, 0, W, H)
  }
  const buf = await out.encode('jpeg', 82)
  writeFileSync(path.join(OUT, s.file), buf)
  console.log(`${s.file}  ${(buf.length / 1024).toFixed(0)} KB`)
}
