import { paintings } from './paintings.js'
import { dice } from './lake.js'

const shores = ['stepwell', 'garden', 'ferry', 'palace']
const darkness = ['#200f20', '#081d20', '#260d26', '#070e2d']

// Portrait plates are different compositions. Never crop a 16:9 lake down to a sliver.
export function shoreName(w, h, stage) {
  return w / h < 1.12 ? 'shores' : shores[stage >> 2]
}
export function backdrop(c, w, h, stage) {
  const act = stage >> 2
  const portrait = w / h < 1.12
  const plate = paintings[shoreName(w, h, stage)]
  if (!plate) return null
  let x = 0,
    y = 0,
    W = plate.naturalWidth,
    H = plate.naturalHeight
  if (portrait) {
    W /= 2
    H /= 2
    x = (act % 2) * W + 3
    y = Math.floor(act / 2) * H + 3
    W -= 6
    H -= 6
  }
  const zoom = [1, 1.035, 1.068, 1.018][stage % 4]
  const wide = portrait
    ? Math.max(w, Math.min(h * 0.565, w * 1.17))
    : Math.max(w, Math.min(h * 1.65, w * 1.25))
  const dw = wide * zoom,
    dh = h * zoom
  const offset = (w - dw) * [0.5, 0.38, 0.62, 0.5][stage % 4]
  c.drawImage(plate, x, y, W, H, offset, 0, dw, dh)
  const color = darkness[act]
  const shade = c.createLinearGradient(0, 0, 0, h)
  for (const [p, a] of [
    [0, 'af'],
    [0.135, portrait ? '52' : '15'],
    [0.29, '05'],
    [0.62, '09'],
    [0.83, portrait ? '9a' : '5a'],
    [1, 'b8'],
  ])
    shade.addColorStop(p, color + a)
  c.fillStyle = shade
  c.fillRect(0, 0, w, h)
  const bank =
    dh * (portrait ? [0.213, 0.214, 0.253, 0.25][act] : [0.19, 0.19, 0.195, 0.186][act])
  const sun =
    offset + dw * (portrait ? [0.65, 0.26, 0.59, 0.48][act] : [0.68, 0.49, 0.67, 0.434][act])
  return { bank, sun }
}

export function weather(c, w, h, stage, t, bank, sun, progress) {
  const act = stage >> 2,
    rand = dice(921 + stage)
  const dense = act === 1
  const small = w <= h
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.fillStyle = ['#ffb139', '#7bd1ab', '#ff8452', '#a8ccff'][act]
  for (let i = 0; i < 76; i++) {
    const q = rand(),
      s = rand(),
      phase = rand() * 6.28 + t * (rand() * 0.93 + 1)
    const x = sun + (s - 0.5) * h * (0.06 + q * 0.21) + Math.sin(phase) * w * 0.006
    c.globalAlpha = (1 - q) ** 2 * (0.17 + 0.18 * progress) * (0.5 + 0.5 * Math.cos(phase))
    c.fillRect(x, bank + h * 0.52 * q, (2 + rand() * w * 0.012) * (1 + q), 0.7 + q * 0.65)
  }
  if (dense) {
    c.lineWidth = 0.85
    c.strokeStyle = '#b7ebe1'
    for (let j = 0; j < (small ? 68 : 156); j++) {
      const f = (rand() + t * (1.24 + rand() * 0.7)) % 1,
        x = rand() * w,
        y = bank + rand() * (h - bank)
      c.beginPath()
      if (f < 0.69) {
        const dy = (0.69 - f) * h
        c.globalAlpha = 0.17 * f
        c.moveTo(x + dy * 0.2, y - dy)
        c.lineTo(x + dy * 0.2 + 2.7, y - dy - 13.5)
      } else {
        c.globalAlpha = 0.48 * (1 - f)
        c.ellipse(x, y, 1 + (f - 0.69) * 32, 0.4 + (f - 0.69) * 9, 0, 0, Math.PI * 2)
      }
      c.stroke()
    }
  } else {
    for (let i = 0; i < 23; i++) {
      const phase = rand() * Math.PI * 2,
        v = (rand() + t * (0.017 + rand() * 0.02)) % 1
      const x =
        w * ((i % 2 ? 1 : -1) * (0.29 + rand() * 0.23) + 0.5) +
        Math.cos(v * 9 + phase) * w * 0.07
      const y = h * (act === 3 ? 1 - v : v)
      c.save()
      c.translate(x, y)
      c.rotate(phase + v * 11)
      c.globalAlpha = 0.8 * Math.sin(Math.PI * v) ** 0.7
      c.fillStyle = ['#ffbd7e', '#edbd81', '#eb4c2d', '#ffe6ad'][act]
      const r = (small ? 1.8 : 3.1) * (0.65 + rand())
      c.beginPath()
      if (act === 3) c.arc(0, 0, r * 0.46, 0, Math.PI * 2)
      else
        c.ellipse(
          0,
          0,
          r,
          r * (0.16 + 0.39 * Math.abs(Math.cos(v * 12 + phase))),
          0,
          0,
          Math.PI * 2,
        )
      c.fill()
      c.restore()
    }
  }
  c.restore()
}
