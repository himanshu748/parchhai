import { art } from './sculpt.js'

const brass = 0xf2b55f,
  cream = 0xffd694,
  stone = 0xb45236,
  night = 0x48203a,
  jade = 0x247279
const tau = Math.PI * 2

// The sisters start on matching lotus plinths. The fluted bowl and the
// petals sit below the walking plane so the thread and bridge still clear it.
export function lotus() {
  const { box, cyl, ring, finish } = art()
  cyl(0, -0.71, 0, 0.64, 0.29, 0.49, night, 12)
  cyl(0, -0.47, 0, 0.74, 0.62, 0.105, brass, 12)
  cyl(0, -0.29, 0, 0.84, 0.66, 0.28, jade, 12)
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12,
      x = Math.sin(a),
      z = Math.cos(a)
    cyl(x * 0.65, -0.347, z * 0.65, 0.238, 0.038, 0.46, j % 2 ? stone : 0xdc7341, 6, a)
    box(x * 0.822, -0.235, z * 0.822, 0.073, 0.116, 0.056, cream, a + Math.PI / 4)
  }
  cyl(0, -0.117, 0, 0.935, 0.902, 0.095, cream, 12)
  cyl(0, -0.06, 0, 0.892, 0.892, 0.074, stone, 12)
  cyl(0, -0.019, 0, 0.843, 0.876, 0.028, jade, 12)
  ring(0, 0.003, 0, 0.795, 0.014, brass)
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16,
      x = Math.sin(a),
      z = Math.cos(a)
    box(x * 0.641, 0.009, z * 0.641, 0.175, 0.014, 0.175, cream, a + Math.PI / 4)
    box(x * 0.641, 0.019, z * 0.641, 0.111, 0.012, 0.111, stone, a + Math.PI / 4)
  }
  cyl(0, 0.011, 0, 0.51, 0.54, 0.024, night, 32)
  ring(0, 0.022, 0, 0.488, 0.014, brass)
  return finish()
}

// Steps descend toward the lake on all four faces. The small side flames
// flank the arch, leaving the rotating lock readable straight through it.
export function steps() {
  const { box, cyl, bead, finish } = art()
  for (let i = 0; i < 6; i++) {
    const w = 2.48 - 0.145 * i,
      y = -0.835 + i * 0.151
    box(0, y, 0, w, 0.155, w, i % 2 ? stone : 0xd58051)
    box(0, y + 0.069, 0, w + 0.042, 0.028, w + 0.042, i % 2 ? cream : brass)
  }
  box(0, -0.004, 0, 1.66, 0.022, 1.66, jade)
  box(0, 0.012, 0, 1.39, 0.015, 1.39, night)
  for (const s of [-1, 1]) {
    // Seat each brazier on the third step, clear of the straight
    // and diagonal paths even when the arch cuts away in reverse view.
    const x = s * 1.09,
      z = 0.448
    box(x, -0.155, z, 0.18, 0.62, 0.18, stone)
    cyl(x, 0.177, z, 0.165, 0.076, 0.103, brass, 8)
    bead(x, 0.258, z, 0.055, 0.104, 0xffcd57)
    cyl(x, 0.368, z, 0, 0.052, 0.137, cream, 8)
  }
  return finish()
}

export function lattice() {
  const { box, cyl, ring, finish } = art()
  cyl(0, -0.68, 0, 0.72, 0.45, 0.57, stone, 8)
  cyl(0, -0.452, 0, 0.905, 0.805, 0.13, brass, 8, Math.PI / 8)
  cyl(0, -0.288, 0, 0.779, 0.779, 0.24, night, 8, Math.PI / 8)
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    for (const k of [-1, 0, 1]) {
      const x = Math.sin(a) * 0.742 + Math.cos(a) * k * 0.182
      const z = Math.cos(a) * 0.742 - Math.sin(a) * k * 0.182
      box(x, -0.298, z, 0.085, 0.245, 0.065, k ? stone : brass, a)
    }
  }
  cyl(0, -0.148, 0, 0.943, 0.855, 0.095, stone, 8, Math.PI / 8)
  cyl(0, -0.085, 0, 0.959, 0.959, 0.045, cream, 8, Math.PI / 8)
  cyl(0, -0.037, 0, 0.891, 0.904, 0.06, 0xcd7141, 8, Math.PI / 8)
  cyl(0, -0.01, 0, 0.804, 0.804, 0.024, cream, 8, Math.PI / 8)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    box(
      0.632 * Math.sin(a),
      0.012,
      0.632 * Math.cos(a),
      0.127,
      0.017,
      0.127,
      jade,
      a + Math.PI / 4,
    )
  }
  cyl(0, 0.009, 0, 0.535, 0.535, 0.025, night, 24)
  ring(0, 0.022, 0, 0.47, 0.014, brass)
  return finish()
}
