// Positions are fractions of the lake. Resize never changes the helm or resets a run.
export const courses = [
  {
    name: 'First letter',
    stage: 8,
    lights: [
      [0.31, 0.64],
      [0.67, 0.52],
      [0.46, 0.34],
    ],
    reeds: [
      [0.66, 0.74],
      [0.34, 0.46],
    ],
    reply: 'I folded the letter around a pinch of tea. “Tara, can you see me?”',
  },
  {
    name: 'Through the garden',
    stage: 4,
    lights: [
      [0.66, 0.66],
      [0.32, 0.56],
      [0.7, 0.42],
      [0.42, 0.31],
    ],
    reeds: [
      [0.4, 0.72],
      [0.53, 0.49],
      [0.29, 0.37],
    ],
    reply:
      'By the time the paper came back, the tea had stained it. A thumbprint in the corner.',
  },
  {
    name: 'A window on the lake',
    stage: 12,
    lights: [
      [0.29, 0.7],
      [0.38, 0.42],
      [0.71, 0.64],
      [0.65, 0.37],
      [0.46, 0.305],
    ],
    reeds: [
      [0.32, 0.57],
      [0.58, 0.69],
      [0.49, 0.41],
      [0.68, 0.51],
    ],
    reply: 'On the back, in Tara’s hand, four words. “I kept your cup.”',
  },
]
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
export function launch(course = 0) {
  return {
    course,
    x: 0.5,
    y: 0.795,
    vx: 0,
    vy: 0,
    t: 0,
    lit: 0,
    started: false,
    goal: null,
    trail: [],
    rings: [],
    snags: 0,
    drag: 0,
    snagged: -1,
    breeze: 0,
    gustWindow: 0,
    links: 0,
    chain: 0,
    longest: 0,
  }
}
export function drift(s, y) {
  return (0.043 + 0.025 * s.course) * Math.sin(y * 15 + s.t * 1.2)
}
export function pads(s) {
  return courses[s.course].reeds.map(([x, y], i) => [
    x + 0.032 * Math.sin(s.t * 0.94 + i * 5),
    y + 0.011 * Math.cos(s.t + i),
  ])
}
// The flame makes a slightly larger target than the bowl at phone scale.
// Only the current lamp attracts a tap. Free steering still accepts any heading.
export function aimLamp(s, x, y, w, h) {
  const lamp = courses[s.course].lights[s.lit]
  if (!lamp) return [x, y]
  const r = clamp(Math.min(w, h) * 0.055, 26, 46)
  return Math.hypot((x - lamp[0]) * w, (y - lamp[1]) * h + r * 0.35) < r ? lamp : [x, y]
}
export function point(s, x, y) {
  s.started = true
  s.goal = [clamp(x, 0.1, 0.9), clamp(y, 0.27, 0.83)]
}
export function advance(s, elapsed, dx, dy) {
  const lights = courses[s.course].lights
  if (s.lit === lights.length) return
  const dt = Math.min(0.125, elapsed)
  if (dx || dy) {
    s.started = true
    s.goal = null
  }
  const steps = Math.ceil(dt * 90)
  for (let j = 0; j < steps; j++) {
    const d = dt / steps
    if (!s.started) continue
    s.t += d
    s.breeze = Math.max(0, s.breeze - d)
    if (s.gustWindow > 0) {
      const [gx, gy] = lights[s.lit]
      const towards = s.goal
        ? Math.hypot(s.goal[0] - gx, s.goal[1] - gy) < 0.08
        : (gx - s.x) * dx + (gy - s.y) * dy >
          0.8 * Math.hypot(gx - s.x, gy - s.y) * Math.hypot(dx, dy)
      if (towards && !s.drag) {
        s.gustWindow = 0
        s.breeze = 0.52
        s.links++
        s.longest = Math.max(s.longest, ++s.chain)
      } else {
        s.gustWindow = Math.max(0, s.gustWindow - d)
        if (!s.gustWindow) s.chain = 0
      }
    }
    let a = dx,
      b = dy
    if (s.goal) {
      a = (s.goal[0] - s.x) * 9
      b = (s.goal[1] - s.y) * 9
    }
    const speed =
      (s.drag > 0 ? 0.19 : s.breeze ? 0.61 : 0.435) / Math.max(1, Math.hypot(a, b))
    const gain = 1 - Math.exp(-d * 10)
    const tide = drift(s, s.y) * (s.goal ? Math.min(1, Math.hypot(a, b)) : 1)
    s.vx += (a * speed + tide - s.vx) * gain
    s.vy += (b * speed - s.vy) * gain
    s.x = clamp(s.x + s.vx * d, 0.105, 0.895)
    s.y = clamp(s.y + s.vy * d, 0.275, 0.837)
    s.drag = Math.max(0, s.drag - d)
    // A single encounter counts once, even when resting among the petals.
    const contact = pads(s).findIndex(
      ([x, y]) => Math.hypot((s.x - x) * 1.25, s.y - y) < 0.051,
    )
    if (contact === -1) s.snagged = -1
    if (!s.drag && contact !== -1 && contact !== s.snagged) {
      s.snagged = contact
      s.gustWindow = s.breeze = s.chain = 0
      s.snags++
      s.drag = 0.68
      s.vx *= -0.14
      s.vy *= -0.14
      s.rings.push({ x: s.x, y: s.y, t: s.t, snag: true })
    }
    const [x, y] = lights[s.lit]
    if (Math.hypot(s.x - x, s.y - y) < 0.06) {
      s.rings.push({ x, y, t: s.t })
      s.lit++
      if (s.lit === lights.length) break
      if (!s.drag) s.gustWindow = 0.55
    }
  }
  while (s.rings.length && s.t - s.rings[0].t >= 1.1) s.rings.shift()
  if (!s.trail.length || s.t - s.trail.at(-1).t > 0.03)
    s.trail.push({ x: s.x, y: s.y, t: s.t, wind: !!s.breeze })
  while (s.trail.length && s.t - s.trail[0].t >= 1.8) s.trail.shift()
}
