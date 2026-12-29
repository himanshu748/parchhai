import { gateOpen } from './knots.mjs'
import { carving } from './courts.mjs'
import { miniature } from './miniature.js'
import { pieces } from './assets.js'
import { actor, complete, distance, vectors } from './levels.mjs'

// Keep the same projection contract as the 3D stage on devices without WebGL.
// Coordinates for drawing, pointer tests, thread and turn preview are in CSS pixels.
export function lithograph(canvas) {
  const c = canvas.getContext('2d')
  const gold = '#ffd98e',
    ink = '#211427',
    blue = '#7fe4f9'
  let cells, positions, live, unit
  function fit() {
    const w = innerWidth,
      h = innerHeight,
      r = Math.min(2, devicePixelRatio)
    canvas.width = Math.round(w * r)
    canvas.height = Math.round(h * r)
    c.setTransform(r, 0, 0, r, 0, 0)
    const cols = Math.max(...cells.map((p) => p.x)),
      rows = Math.max(...cells.map((p) => p.z))
    unit = Math.min(w / (cols + 1.14), (h * 0.57) / (rows * 0.75 + 1.38), 185)
    positions = cells.map((p) => [
      w * 0.5 + unit * (p.x - cols / 2),
      h * (h < 550 ? 0.496 : 0.484) + unit * 0.75 * (p.z - rows / 2),
      unit / 3,
    ])
  }
  const point = (p) => positions[p.id]
  function pick(x, y) {
    let best,
      limit = 0.47 * unit
    for (const p of live) {
      const [a, b] = point(p),
        d = Math.hypot(x - a, p.kind === 'G' ? (y - b + unit * 0.16) * 0.77 : y - b)
      if (d < limit) {
        limit = d
        best = p
      }
    }
    return best
  }
  function oval(x, y, w, h, color) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    c.fill()
  }
  function path(d, color, stroke, width = 0.014) {
    const p = new Path2D(d)
    if (color) {
      c.fillStyle = color
      c.fill(p)
    }
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke(p)
    }
  }
  function stroke(x, y, a, b, color, width) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function at(x, y, fn) {
    c.save()
    c.translate(x, y)
    c.scale(unit, unit)
    fn()
    c.restore()
  }
  const cache = new Map()
  function drawModel(name, size, moon = false, angle = 0, base = 0) {
    if (!pieces[name]) return false
    const key = name + '-' + moon + '-' + angle
    if (!cache.has(key)) {
      const edge = name === 'prism' ? 80 : name === 'lantern' ? 112 : 176
      cache.set(key, miniature(pieces[name], angle, edge, 0, moon))
    }
    c.drawImage(cache.get(key), -size * 0.5, base - size * 0.9, size, size)
    return true
  }
  function tile(p, selected, t, d, occupied, open) {
    const [x, y] = point(p)
    at(x, y, () => {
      oval(0, 0.14, 0.405, 0.25, '#13112b66')
      const shape = carving(p)
      const slab =
        shape === 'lotus'
          ? 'M-.33 0A.33 .23 0 1 0 .33 0A.33 .23 0 1 0 -.33 0'
          : shape === 'steps'
            ? 'M-.36 -.235H.36V.235H-.36Z'
            : shape === 'o' || shape === '+' || shape === 'x'
              ? 'M-.3 -.20H.3V.2H-.3Z'
              : 'M-.34 -.1L-.15 -.244H.15L.34 -.1V.1L.15 .244H-.15L-.34 .1Z'
      if (shape === 'steps') {
        for (let j = 3; j > 0; j--) {
          c.save()
          c.translate(0, 0.057 * j)
          c.scale(1 + 0.064 * j, 1 + 0.05 * j)
          path(slab, '#82433a', gold, 0.014)
          c.restore()
        }
      }
      c.translate(0, 0.096)
      path(slab, '#54243a', '#d57648')
      c.translate(0, -0.048)
      path(slab, '#9f473c', gold, 0.009)
      c.translate(0, -0.048)
      path(
        slab,
        selected ? '#a56236' : '#713640',
        selected ? '#fffaad' : '#ffc67a',
        selected ? 0.027 : 0.012,
      )
      c.save()
      c.scale(0.87, 0.87)
      path(slab, shape === 'lotus' ? '#22515a' : '#422133', '#dd9569', 0.009)
      if (shape === 'lotus')
        for (let n = 0; n < 12; n++) {
          const a = (n * Math.PI) / 6
          oval(0.265 * Math.sin(a), 0.181 * Math.cos(a), 0.024, 0.014, gold)
        }
      c.restore()
      for (const a of [-1, 1])
        for (const b of [-1, 1]) oval(0.184 * a, 0.112 * b, 0.014, 0.01, gold)
      if (p.kind === 'G') {
        if (open) oval(0, -0.11, 0.147, 0.15, '#ffdd7377')
        drawModel(
          'prism',
          open ? 0.12 : 0.24,
          false,
          (d * Math.PI) / 4,
          open ? -0.19 : -0.015,
        )
        for (const s of [-1, 1]) {
          stroke(0.175 * s, 0.04, 0.175 * s, -0.267, '#db794b', 0.061)
          stroke(0.175 * s, 0.04, 0.175 * s, -0.267, gold, 0.017)
        }
        path('M-.215 -.27Q-.198 -.42 0 -.54Q.198 -.42 .215 -.27Z', '#267880', gold)
        stroke(-0.24, -0.26, 0.24, -0.26, gold, 0.037)
        stroke(0, -0.54, 0, -0.63, gold, 0.019)
        oval(0, -0.637, 0.026, 0.026, gold)
      } else if (occupied) return
      else if (p.kind === 'o') {
        c.translate(0, 0.018 * Math.sin(t * 2 + p.id))
        const g = c.createRadialGradient(0, -0.135, 0.02, 0, -0.135, 0.35)
        g.addColorStop(0, '#fffbbcee')
        g.addColorStop(1, '#ff762100')
        oval(0, -0.135, 0.35, 0.35, g)
        if (drawModel('lantern', 0.44)) return
        path('M-.09 -.219L0 -.3L.09 -.219L.062 0H-.062Z', '#fe982b', gold)
        oval(0, -0.113, 0.036, 0.068, '#fffed0')
        stroke(-0.106, -0.207, 0.106, -0.207, ink, 0.021)
      } else if (p.kind === '+' || p.kind === 'x') {
        c.rotate(p.kind === '+' ? 0 : Math.PI / 4)
        for (let i = 0; i < 2; i++) {
          stroke(-0.107, 0, 0.107, 0, p.kind === '+' ? gold : blue, 0.046)
          c.rotate(Math.PI / 2)
        }
      }
    })
  }
  function sister(x, y, moon, active) {
    at(x, y, () => {
      const color = moon ? blue : gold
      oval(0, 0.045, 0.159, 0.051, '#160d23b3')
      if (drawModel(moon ? 'tara' : 'sun', 0.74, false, moon ? -0.35 : 0.35)) {
        if (active) path('M-.055 -.70H.055L0 -.61Z', color)
        return
      }
      path(
        'M-.125 0Q-.035 -.15 -.087 -.284Q-.18 -.46 0 -.508Q.18 -.46 .087 -.284Q.035 -.15 .125 0Q0 .063 -.125 0',
        moon ? '#22578e' : '#b82b32',
        color,
      )
      oval(0, -0.345, 0.084, 0.078, '#ffd097')
      path(
        'M-.085 -.357Q-.064 -.493 .083 -.375L.07 -.324Q.051 -.321 .02 -.402Q-.021 -.372 -.085 -.357',
        ink,
      )
      for (const i of [-1, 1]) oval(i * 0.04, -0.331, 0.009, 0.015, ink)
      path('M-.081 -.246Q-.008 -.176 .088 -.25', null, color, 0.022)
      stroke(0.1, -0.2, 0.163, -0.17, color, 0.024)
      oval(0.163, -0.141, 0.032, 0.045, '#fff7b1')
      if (active) path('M-.055 -.64H.055L0 -.568Z', color)
    })
  }
  function draw(t, dt, route, d, target, walk) {
    c.clearRect(0, 0, innerWidth, innerHeight)
    c.lineCap = 'round'
    const current = actor(cells, route),
      pair = cells.players === 2,
      waiting = pair ? route.at(-1) : null
    live = cells.filter(
      (p) => !route.includes(p) || p === current || p === waiting || p.kind === 'G',
    )
    const open = gateOpen(cells, route)
    for (const p of live) tile(p, p === target, t, d, route.includes(p), open)
    if (complete(cells, route)) return
    const [x, y] = point(current),
      to = walk?.end || target
    const [a, b] = to
      ? point(to)
      : [x + unit * 0.72 * vectors[d][0], y + unit * 0.54 * vectors[d][1]]
    stroke(x, y, a, b, '#140e2ad6', unit * 0.16)
    if (to) {
      const color = distance(current, to) === 2 ? blue : gold
      const u = Math.atan2(b - y, a - x)
      for (const q of [-1, 1]) {
        const du = q * 0.065 * unit * Math.sin(u),
          dv = q * 0.065 * unit * Math.cos(u)
        stroke(x - du, y + dv, a - du, b + dv, color, unit * 0.013)
      }
      for (let i = 0; i < 8; i++) {
        const f = ((i + t * 0.55) % 8) / 8
        oval(x + (a - x) * f, y + (b - y) * f, 0.013 * unit, 0.013 * unit, color)
      }
    }
    const moon = pair && route.length % 2 === 1
    if (waiting && waiting.kind !== 'G') sister(...point(waiting).slice(0, 2), !moon, false)
    const f = walk?.phase ?? 0
    sister(x + (a - x) * f, y + (b - y) * f - Math.sin(f * Math.PI) * unit * 0.13, moon, pair)
  }
  return {
    fit,
    pick,
    project: point,
    draw,
    setup(board) {
      cells = live = board
      fit()
    },
  }
}
