// A small, repeatable ink drawing. Keep the horizon still and animate just
// the reflections, floating lights and petals above it.
export function dice(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
const tau = Math.PI * 2
function oval(c, x, y, rx, ry, angle, fill) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, tau)
  c.fillStyle = fill
  c.fill()
}
export function bough(c, x, y, scale, seed = 14, side = 1) {
  const rand = dice(seed)
  c.save()
  c.translate(x, y)
  c.scale(scale * side, scale)
  c.lineCap = 'round'
  function branch(x, y, a, len, w, depth) {
    const X = x + Math.cos(a) * len,
      Y = y + Math.sin(a) * len,
      b = (rand() - 0.4) * len * 0.44
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo((x + X) / 2, (y + Y) / 2 + b, X, Y)
    c.strokeStyle = depth > 2 ? '#201529' : '#341831'
    c.lineWidth = w
    c.stroke()
    if (depth > 0) {
      branch(
        X,
        Y,
        a + (rand() - 0.25) * 0.58,
        len * (0.63 + rand() * 0.24),
        w * 0.64,
        depth - 1,
      )
      branch(X, Y, a - 0.35 - rand() * 0.6, len * 0.65, w * 0.5, depth - 1)
    }
    if (depth > 1) return
    for (let i = 0; i < 6; i++) {
      let t = rand(),
        px = X + (x - X) * t,
        py = Y + (y - Y) * t + 2 * b * t * (1 - t)
      const ang = a + rand() * 2.2 - 1.1,
        r = 3 + rand() * 6
      oval(
        c,
        px + Math.cos(ang) * r,
        py + Math.sin(ang) * r,
        r,
        r * 0.29,
        ang,
        rand() < 0.55 ? '#221632' : '#48203a',
      )
    }
    if (rand() > 0.56) return
    const r = rand() * 2.1 + 1.3
    for (let i = 0; i < 5; i++) {
      const angle = (i * tau) / 5
      oval(
        c,
        X + r * Math.cos(angle),
        Y + r * Math.sin(angle),
        r,
        r * 0.64,
        angle,
        i % 2 ? '#f09a78' : '#ffc69a',
      )
    }
    oval(c, X, Y, r * 0.64, r * 0.64, 0, '#ffda7a')
  }
  branch(17, 26, 2.98, 104, 15, 5)
  branch(25, 18, 2.28, 73, 9, 4)
  branch(6, 100, 2.6, 36, 4, 3)
  c.restore()
}
export function mirror(c, w, h, horizon, sun, rad, night, title) {
  const rand = dice(530),
    d = c.canvas.width / w
  const depth = Math.min(h - horizon, horizon * 0.9)
  c.save()
  // Sample horizontal strips from the painted bank above the waterline.
  for (let i = 0; i < depth; i += 1.55) {
    const fall = i / depth
    c.globalAlpha = 0.51 * (1 - fall) ** 1.6
    const off = (rand() - 0.5) * (4 + fall * 32)
    c.drawImage(
      c.canvas,
      0,
      (horizon - i - 2) * d,
      w * d,
      2 * d,
      off,
      horizon + i,
      w,
      1.75,
    )
  }
  const g = c.createLinearGradient(0, horizon, 0, h)
  g.addColorStop(0, '#22163022')
  g.addColorStop(0.49, title ? '#200e2911' : '#120f2e66')
  g.addColorStop(1, '#120e29aa')
  c.globalAlpha = 1
  c.fillStyle = g
  c.fillRect(0, horizon, w, h - horizon)
  for (let j = 0; j < 420; j++) {
    let v = rand() ** 1.4,
      x = sun + (rand() - 0.5) * rad * (1 + v * 1.56)
    c.globalAlpha = (1 - v) ** 2 * rand() * (title ? 0.81 : 0.43)
    c.fillStyle = night ? '#bdecff' : '#ffdc90'
    c.fillRect(
      x,
      horizon + v * (h - horizon),
      1 + rand() * rad * 0.33,
      0.5 + rand() * 1.6,
    )
  }
  c.restore()
}
function diya(c, x, y, r, t) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  const f = 1 + 0.12 * Math.sin(t * 7) + 0.045 * Math.cos(t * 16)
  const light = c.createRadialGradient(0, -6, 0, 0, -6, 35)
  light.addColorStop(0, '#ffdd75ca')
  light.addColorStop(0.24, '#ff771e58')
  light.addColorStop(1, '#ff622000')
  c.fillStyle = light
  c.fillRect(-35, -41, 70, 70)
  oval(c, 0, 3, 13, 2, 0, '#120e2760')
  oval(c, 0, 1, 7.5, 2.6, 0, '#842e2b')
  oval(c, 0, 0, 9, 1, 0, '#ffae56')
  c.beginPath()
  c.moveTo(0, 0)
  c.bezierCurveTo(-6, -3, 0, -8, 1, -12 * f)
  c.bezierCurveTo(1, -8, 6, -3, 0, 0)
  c.fillStyle = '#fff9b7'
  c.fill()
  for (let i = 0; i < 9; i++) {
    c.fillStyle = i % 3 ? '#ffa748a0' : '#fffba6'
    c.globalAlpha = 1 - i / 9
    c.fillRect(
      -4 + Math.sin(t * 2 + i * 13) * 4,
      5 + 3.5 * i,
      7 + 3 * Math.cos(t * 3 + i),
      1.3,
    )
  }
  c.restore()
}
export function shimmer(c, w, h, bank, sun, rad, t, title, night, progress) {
  c.save()
  let rand = dice(593)
  for (let i = 0; i < 70; i++) {
    const s = rand(),
      v = rand() * 0.72,
      x = sun + (s - 0.5) * rad * (1 + v * 1.7)
    c.globalAlpha =
      (1 - v) ** 2 * (0.5 + 0.5 * Math.sin(i * 4.3 + t * (1 + rand()))) ** 3
    c.fillStyle = night ? '#ccfcff' : '#ffeca4'
    c.fillRect(
      x + Math.sin(i + t) * 3,
      bank + v * (h - bank),
      rad * (0.02 + rand() * 0.14),
      1.2,
    )
  }
  c.globalAlpha = 1
  const r = Math.min(h / 780, w / 540)
  for (let i = 0; i < (title ? 9 : 3 + Math.round(progress * 8)); i++) {
    const u = (i * 0.61803 + 0.36) % 1
    const x = title
      ? (0.69 + u * 0.31) * w
      : i % 2
        ? (0.015 + u * 0.17) * w
        : (0.805 + u * 0.18) * w
    let v = 0.12 + ((i * 1.417 + 0.73) % 1) * 0.66
    if (title) {
      const stair = (w / h <= 0.8 ? 0.27 : 0.591) * w
      const top = (w / h <= 0.8 ? 0.823 : 0.764) * h
      const u = Math.min(0.164 * h, 0.221 * w)
      const edge =
        stair + u * 0.68 + Math.max(0, bank + (h - bank) * v - top) * 1.265
      if (x < edge + 14 * r) continue
    }
    if (!title && w / h < 0.97) v = 0.515 + v * 0.108
    diya(
      c,
      x + r * 8 * Math.sin(t * 0.32 + i),
      bank + (h - bank) * v + Math.sin(t * 1.9 + i * 2) * r,
      r * (0.15 + 0.94 * v * v),
      t + i,
    )
  }
  if (title)
    for (let i = 0; i < 12; i++) {
      let v = (rand() + t * (0.03 + 0.017 * rand())) % 1
      let x =
        w * (0.99 - 0.19 * rand() - 0.18 * v) + Math.sin(t * 0.84 + i) * 17
      c.globalAlpha = 0.68 * Math.sin(v * Math.PI)
      oval(
        c,
        x,
        h * v * 0.87,
        4 * r,
        Math.max(0.3, (1.4 + Math.sin(t * 2 + i)) * r),
        i + t,
        '#ffbb88',
      )
    }
  c.restore()
}
