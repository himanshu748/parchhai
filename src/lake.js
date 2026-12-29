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
export function shimmer(c, w, h, bank, sun, rad, t, night, progress) {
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
  for (let i = 0; i < 3 + Math.round(progress * 8); i++) {
    const u = (i * 0.61803 + 0.36) % 1
    const x = i % 2
        ? (0.015 + u * 0.17) * w
        : (0.805 + u * 0.18) * w
    let v = 0.12 + ((i * 1.417 + 0.73) % 1) * 0.66
    if (w / h < 0.97) v = 0.515 + v * 0.108
    diya(
      c,
      x + r * 8 * Math.sin(t * 0.32 + i),
      bank + (h - bank) * v + Math.sin(t * 1.9 + i * 2) * r,
      r * (0.15 + 0.94 * v * v),
      t + i,
    )
  }
  c.restore()
}
