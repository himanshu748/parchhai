import { backdrop, weather, shoreName } from './shores.js'
import { cover } from './frontispiece.js'
import { dice, shimmer } from './lake.js'
import { ready, vista, paintings, ensurePainting } from './paintings.js'

// The foreground and the static painting live on separate surfaces. Resize
// repaints the environment. Only glints, lamps and petals need another frame.
let w,
  h,
  title,
  stage,
  air,
  frame,
  level = 0,
  bank,
  sun,
  lamps = []
const tau = Math.PI * 2
const dot = (c, x, y, r) => {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function surface(name) {
  const canvas = document.getElementById(name)
  const scale =
    name === 'air'
      ? Math.min(1.15, devicePixelRatio, Math.sqrt(1500000 / (w * h)))
      : Math.min(2, devicePixelRatio, Math.sqrt(3600000 / (w * h)))
  const width = Math.round(w * scale),
    height = Math.round(h * scale)
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const c = canvas.getContext('2d')
  c.setTransform(scale, 0, 0, scale, 0, 0)
  c.clearRect(0, 0, w, h)
  c.imageSmoothingQuality = 'high'
  return c
}
function gradient(c, x, y, X, Y, stops) {
  const g = c.createLinearGradient(x, y, X, Y)
  for (const [q, color] of stops) g.addColorStop(q, color)
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, '#ff8f2900')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

let painted = false
const water = [
  ['#844244', '#3b1d39', '#1a1027', '#ffc277'],
  ['#1c514f', '#123543', '#08162b', '#7cddcd'],
  ['#793149', '#411c39', '#180f29', '#ff8271'],
  ['#193261', '#0e2046', '#070e22', '#9dccff'],
]
function panorama(c) {
  const act = stage >> 2,
    [high, mid, low, light] = water[act]
  const rand = dice(2047 + stage * 11)
  // Each strip has a known shoreline. Place it above the interactive area
  // and choose a different focal point in the city for each chapter.
  const levelY = [0.806, 0.755, 0.76, 0.716][act]
  const focal = [0.73, 0.56, 0.178, 0.76][act]
  const H = Math.max(h * 0.32, Math.min(w / 4.13, h * 0.43))
  const W = Math.max(w, H * 4.13)
  const x =
    (w - W) *
    Math.max(
      0,
      Math.min(1, focal + [low && stage === 0 ? -0.06 : -0.09, 0.12, -0.21, 0.03][stage % 4]),
    )
  const y = h * 0.258 - H * levelY
  bank = y + H * levelY
  sun = x + W * focal
  const top = y > 0 ? y : 0
  c.fillStyle = low
  c.fillRect(0, 0, w, h)
  vista(c, act, x, y, W, H)
  // Dissolve the far shore into water in the same palette. No repeated
  // texture on the interactive part of the lake.
  gradient(c, 0, bank, 0, h, [
    [0, high + '00'],
    [Math.max(0.035, (y + H - bank) / (0.742 * h) - 0.008), high],
    [0.37, mid],
    [0.91, low],
  ])
  gradient(c, 0, top, 0, bank, [
    [0, low + (y > 0 ? 'ff' : 'dd')],
    [0.5, low + '42'],
    [1, low + '17'],
  ])
  gradient(c, 0, 0, w, 0, [
    [0, low + '78'],
    [0.2, low + '00'],
    [0.8, low + '00'],
    [1, low + '70'],
  ])
  lamps = []
  // Sample a narrow strip at the bank for the tiny window lights that
  // intensify as the route grows. Work in physical pixels only here.
  const d = c.canvas.width / w
  const stripTop = Math.floor((bank - H * 0.125) * d)
  const rows = Math.ceil(H * 0.115 * d)
  if (rows > 0 && stripTop >= 0) {
    const pixels = c.getImageData(0, stripTop, c.canvas.width, rows).data
    for (let i = 0; i < 6200 && lamps.length < 98; i++) {
      const col = Math.floor(rand() * c.canvas.width),
        row = Math.floor(rand() * rows)
      const k = 4 * (col + row * c.canvas.width)
      if (
        pixels[k] > 138 &&
        pixels[k + 1] > 92 &&
        pixels[k] - pixels[k + 2] > 24 &&
        Math.abs(col / d - sun) > H * 0.11
      )
        lamps.push([col / d, (row + stripTop) / d])
    }
  }
  const depth = h - bank
  // Reflect the painted bank in uneven horizontal strips. This runs only
  // on a change of scenery or viewport, using a read-only copy of the sky.
  const shore = document.createElement('canvas')
  shore.width = Math.min(1800, Math.round(w * d))
  shore.height = Math.max(1, Math.round((bank * shore.width) / w))
  const cut = shore.getContext('2d')
  cut.translate(0, shore.height)
  cut.scale(1, -1)
  cut.drawImage(c.canvas, 0, 0, w * d, bank * d, 0, 0, shore.width, shore.height)
  let displacement = 0
  const ripple = dice(771 + stage)
  for (let row = 0; row < depth; ) {
    const p = row / depth
    const step = 0.65 + (0.95 + 2 * p) * ripple()
    displacement = 0.45 * displacement + (ripple() - 0.5) * (6 + 98 * p)
    const y = Math.min(
      shore.height - 1,
      Math.max(0, (Math.pow(p, 0.72) + (ripple() - 0.5) * (0.018 + 0.12 * p)) * shore.height),
    )
    c.globalAlpha = (0.083 + 0.61 * (1 - p) ** 3) * (0.42 + 0.56 * ripple())
    c.drawImage(shore, 0, y, shore.width, 1, displacement - 3, bank + row, w + 6, step + 0.4)
    row += step
  }
  c.globalAlpha = 1
  for (let i = 0; i < 3300; i++) {
    const v = rand() ** 1.75
    const glint = i % 4 === 0
    const X = glint ? sun + (rand() - 0.5) * H * (0.24 + 0.58 * v) : rand() * w
    c.globalAlpha = (1 - v) ** 2 * rand() * (glint ? 0.51 : 0.095)
    c.fillStyle = i % 5 === 0 ? low : light
    c.fillRect(X, bank + v * depth, w * (0.002 + rand() * 0.032), 0.5 + rand() * 0.95)
  }
  c.globalAlpha = 1
  // Keep the letters and the paths readable in both portrait and landscape.
  gradient(c, 0, h * 0.18, 0, h, [
    [0, low + '00'],
    [0.17, low + '59'],
    [0.61, low + '30'],
    [1, low + 'cc'],
  ])
}

let low = false,
  revision = 0
function paintedScene() {
  document.documentElement.dataset.paint = 'ready'
  window.dispatchEvent(new Event('artready'))
}
export function paint(isTitle, index = 0, waterLevel = false) {
  low = waterLevel
  title = isTitle
  stage = index
  level = 0
  w = Math.max(1, innerWidth)
  h = Math.max(1, innerHeight)
  const id = ++revision
  const image = title ? 'sisters' : low ? 'horizons' : shoreName(w, h, stage)
  // Late downloads may populate the cache, never repaint a newer scene.
  if (!ready && !paintings[image]) {
    ensurePainting(image).then((img) => {
      if (id !== revision) return
      if (img) paint(title, stage, low)
      else paintedScene()
      if (title) ensurePainting(shoreName(w, h, 8))
    })
  }
  const sky = surface('sky')
  air = surface('air')
  frame = null
  painted = false
  lamps = []
  bank = sun = undefined
  if (title) {
    sky.fillStyle = '#092f32'
    sky.fillRect(0, 0, w, h)
    frame = cover(sky, w, h)
  } else {
    const place = !low && backdrop(sky, w, h, index)
    if (place) {
      painted = true
      bank = place.bank
      sun = place.sun
    } else if (paintings.horizons) panorama(sky)
    else
      gradient(sky, 0, 0, 0, h, [
        [0, water[stage >> 2][0]],
        [1, water[stage >> 2][2]],
      ])
  }
  if (!ready && paintings[image]) paintedScene()
}
if (ready)
  ready.then(() => {
    paint(title, stage, low)
    paintedScene()
  })

function firelight(t) {
  if (!frame) return
  const { x, y, size, waterX, waterY, waterW, depth } = frame
  const rand = dice(412)
  air.save()
  air.globalCompositeOperation = 'lighter'
  glow(
    air,
    x,
    y,
    size * (0.8 + 0.14 * Math.sin(t * 3.6) + 0.065 * Math.sin(t * 7.3)),
    '#ff861951',
  )
  for (let i = 0; i < 64; i++) {
    const k = rand()
    air.fillStyle = '#ffd569'
    air.globalAlpha = (0.54 + 0.46 * Math.sin(i + t * (1 + rand() * 2))) ** 3 * 0.53
    air.fillRect(
      waterX + (rand() - 0.5) * waterW,
      waterY + depth * k,
      rand() * waterW * 0.21,
      1.3,
    )
  }
  for (let i = 0; i < 24; i++) {
    const k = (i / 24 + t * (0.042 + rand() * 0.053)) % 1
    air.globalAlpha = Math.sin(k * Math.PI) * 0.8
    dot(
      air,
      x + size * ((rand() - 0.5) * 0.36 - k * 0.45 + 0.13 * Math.sin(i + 2 * k)),
      y - k * size * 1.88,
      rand() * 1.3 + 0.36,
    )
  }
  air.restore()
  for (let i = 0; i < 11; i++) {
    const fall = (rand() + t * (0.024 + rand() * 0.026)) % 1
    const X = w * (0.99 - 0.21 * rand() - 0.24 * fall) + Math.sin(0.9 * t + i) * w * 0.024
    const radius = Math.min(h, w) * 0.0045
    air.save()
    air.translate(X, h * fall)
    air.rotate(fall * 9 + i * 4)
    air.globalAlpha = Math.sin(fall * Math.PI) * 0.67
    air.fillStyle = '#ffe4a8'
    air.beginPath()
    air.ellipse(
      0,
      0,
      radius,
      Math.max(0.2, radius * 0.65 * Math.abs(Math.sin(t + i))),
      0,
      0,
      tau,
    )
    air.fill()
    air.restore()
  }
}
export function breeze(t, filled = 0, reduced = false) {
  air.clearRect(0, 0, w, h)
  if (title) firelight(t)
  else {
    level = reduced ? filled : level + (filled - level) * 0.12
    air.save()
    air.globalCompositeOperation = 'lighter'
    for (let i = 0; i < lamps.length; i++) {
      const q = level - ((i * 0.618034) % 1)
      if (q <= 0) continue
      const [x, y] = lamps[i]
      air.globalAlpha = Math.min(1, q * 16) * (0.76 + 0.21 * Math.sin(t * 1.6 + i))
      glow(air, x, y, 4, '#ff903985')
      air.fillStyle = '#ffca57'
      dot(air, x, y, 1.08)
      if (i % 3 === 0)
        air.fillRect(x + Math.sin(i + t) * 3, bank + h * 0.001 * (i % 55), 4, 1.3)
    }
    air.restore()
    if (painted) weather(air, w, h, stage, t, bank, sun, level)
    else if (paintings.horizons && bank != null)
      shimmer(air, w, h, bank, sun, h * 0.082, t, stage >= 12, level)
  }
  const rand = dice(151)
  for (let i = 0; i < 39; i++) {
    const x = rand() * w + 11 * Math.sin(0.57 * t + i)
    const y = (rand() * h + h - ((t * (rand() * 7 + 3)) % h)) % h
    air.fillStyle = 'rgba(255,220,152,' + (0.27 + 0.25 * Math.sin(t + i)) + ')'
    dot(air, x, y, rand() * 1.49 + 0.3)
  }
}
