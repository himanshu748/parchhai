import { courses, pads, drift } from './current.mjs'
const tau = 2 * Math.PI
function oval(c, x, y, w, h, color, stroke = false) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, tau)
  if (stroke) {
    c.strokeStyle = color
    c.stroke()
  } else {
    c.fillStyle = color
    c.fill()
  }
}
function fold(c, color, ...path) {
  c.beginPath()
  for (let i = 0; i < path.length; i += 2) c.lineTo(path[i], path[i + 1])
  c.closePath()
  c.fillStyle = color
  c.fill()
  c.strokeStyle = '#52171266'
  c.lineWidth = 0.48
  c.stroke()
}
function halo(c, x, y, r) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, '#fff3a9ef')
  g.addColorStop(0.18, '#ffb03bbd')
  g.addColorStop(0.52, '#fa702436')
  g.addColorStop(1, '#fc4f0b00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
function flame(c, t, size) {
  c.save()
  c.scale(size, size)
  halo(c, 0, -10, 52)
  c.rotate(0.09 * Math.sin(t * 7))
  c.beginPath()
  c.moveTo(1, -27)
  c.bezierCurveTo(-22, 3, 16, 4, 1, -27)
  c.fillStyle = '#ffba3a'
  c.fill()
  oval(c, 0, -10, 3.4, 8, '#fffeda')
  c.restore()
}
function vessel(c, t, turn) {
  oval(c, 0, 6, 49, 8, '#10091a88')
  for (let i = 0; i < 7; i++) {
    oval(c, 3 * Math.sin(t * 4 + i), 9 + 4 * i, 33 - 4 * i, 1.2, '#ff973259')
  }
  c.translate(0, Math.sin(t * 3) * 1.7)
  c.rotate(turn)
  fold(c, '#e28644', -60, -22, 2, -12, 58, -23, 29, 3, -37, 4)
  fold(c, '#942331', -37, -10, 29, -13, 7, -55)
  fold(c, '#fff3c2', -38, -8, -6, -64, 4, -8)
  fold(c, '#d65632', -6, -64, 32, -13, 5, -8)
  fold(c, '#ffdda0', -61, -23, 15, -10, 34, 6, -33, 6)
  fold(c, '#ffedba', -35, 6, 59, -24, 33, 6)
  fold(c, '#b33027', -61, -23, -1, -13, -9, -10, -55, -17)
  fold(c, '#cc3932', -35, 6, 59, -24, 54, -18, -17, 6)
  fold(c, '#d97728', -12, -31, -5, -39, 2, -31, -5, -23)
  oval(c, -5, -31, 3.2, 3.2, '#ffefae')
  c.translate(19, -12)
  flame(c, t, 0.63)
}
function lotus(c, t) {
  oval(c, 0, 4, 41, 14, '#0c091b99')
  for (let j = 0; j < 3; j++) {
    const x = [-20, 18, 0][j],
      y = [-3, 0, 8][j]
    oval(c, x, y, 22, 9, '#154741')
    oval(c, x, y - 2, 22, 9, '#44755b')
    c.lineWidth = 1
    oval(c, x, y - 2, 21, 9, '#bfc37a99', true)
    fold(c, '#153532', x, y - 3, x + 11, y + 6, x + 17, y + 4)
  }
  c.translate(0, -4 + Math.sin(t))
  for (let i = -3; i <= 3; i++) {
    c.save()
    c.rotate(i * 0.43)
    c.beginPath()
    c.moveTo(0, 2)
    c.quadraticCurveTo(-12, -10, 0, -25)
    c.quadraticCurveTo(12, -10, 0, 2)
    c.fillStyle = i % 2 ? '#ffbbaa' : '#bd4762'
    c.fill()
    c.restore()
  }
  oval(c, 0, -2, 6, 3, '#ffd770')
}
function lamp(c, t, active) {
  if (active) {
    const r = 29 + (t % 1.6) * 10
    c.lineWidth = 1.6
    oval(c, 0, 1, 30, 13, '#ffda8bba', true)
    oval(c, 0, 1, r, r * 0.45, '#ffce777d', true)
    for (let i = 0; i < 12; i++)
      oval(c, Math.sin(t * 4 + i) * 6, i * 4 + 6, 11 - i * 0.7, 1, '#ffd66c86')
  }
  c.translate(0, Math.sin(t * 2) * 1.4)
  fold(c, '#af4427', -19, -6, -10, 3, 9, 3, 19, -6)
  oval(c, 0, -6, 19, 5, '#ffcd64')
  oval(c, 0, -6, 15, 3, '#933621')
  c.translate(0, -6)
  flame(c, t, active ? 1.24 : 0.55)
}
export function riverPaint(c, s, w, h, reduced) {
  const course = courses[s.course],
    t = reduced ? 0 : s.t
  const u = Math.max(0.52, Math.min(w / 680, h / 665, 1.8))
  const at = (x, y, draw, k = 1) => {
    c.save()
    c.translate(x * w, y * h)
    const scale = u * (0.55 + 0.69 * y) * k
    c.scale(scale, scale)
    draw()
    c.restore()
  }
  c.clearRect(0, 0, w, h)
  if (!reduced) {
    c.beginPath()
    for (let j = 1; j <= 115; j++) {
      const y = 0.306 + 0.55 * ((j * 0.618) % 1),
        x =
          (j * 0.517 +
            Math.cos(y * 15) * 0.034 -
            (Math.cos(y * 15 + t * 1.2) * (0.043 + 0.025 * s.course)) / 1.2) %
          1
      if (x < 0.14 || x > 0.86) continue
      const radius = 3 + Math.abs(drift(s, y)) * 80
      c.moveTo(x * w + radius, y * h)
      c.ellipse(x * w, y * h, radius, 0.75, 0, 0, tau)
    }
    c.fillStyle = '#ffd9a62e'
    c.fill()
  }
  for (const [x, y] of pads(s)) at(x, y, () => lotus(c, t))
  const [x, y] = course.lights[s.lit] || []
  if (x !== undefined) {
    const n = Math.floor(Math.hypot((s.x - x) * w, (s.y - y) * h) / (14 * u))
    for (let i = 3; i < n - 2; i++) {
      const a = (i + ((t * 2) % 1)) / n
      oval(
        c,
        (s.x + (x - s.x) * a) * w,
        (s.y + (y - s.y) * a) * h,
        1.55 * u,
        1.15 * u,
        '#ffe699a4',
      )
    }
  }
  for (let j = 0; j < course.lights.length; j++) {
    const [a, b] = course.lights[j]
    if (j < s.lit) at(a, b, () => oval(c, 0, 0, 14, 5, '#ffca6899', true))
    else at(a, b, () => lamp(c, t + j, j === s.lit), j === s.lit ? 1.18 : 0.81)
  }
  // Keep the fine shape of the wake, but don't stroke two near-identical
  // ellipses on consecutive samples when the helm comes to rest.
  let lastWake
  for (const p of s.trail) {
    if (
      lastWake &&
      s.t - p.t > 0.08 &&
      p.t - lastWake.t < 0.065 &&
      Math.abs(p.x - lastWake.x) * w + Math.abs(p.y - lastWake.y) * h < 3
    )
      continue
    lastWake = p
    const a = (s.t - p.t) / 1.8
    c.globalAlpha = (1 - a) * 0.41
    oval(c, p.x * w, p.y * h, (19 + a * 42) * u, (5 + a * 19) * u, '#ffeab5', true)
  }
  c.globalAlpha = 1
  if (s.goal) oval(c, s.goal[0] * w, s.goal[1] * h, 15 * u, 7 * u, '#ffeaca89', true)
  for (const r of s.rings)
    at(r.x, r.y, () => {
      const a = (s.t - r.t) / 1.1
      c.globalAlpha = 1 - a
      c.lineWidth = 2
      oval(c, 0, 0, 35 + a * 54, 14 + a * 34, r.snag ? '#ff9478' : '#ffe3ad', true)
      if (!reduced)
        for (let i = 0; i < 20; i++)
          oval(
            c,
            Math.sin((i * tau) / 20) * a * 74,
            Math.cos((i * tau) / 20) * a * 42 - a * 65,
            2.1,
            2.8,
            '#ffdd91',
          )
    })
  at(s.x, s.y, () => vessel(c, t, reduced ? 0 : s.vx * 0.29))
}
