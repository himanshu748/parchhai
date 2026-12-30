import { actor } from './levels.mjs'
import { stroke } from './stroke.mjs'
import { project, pick } from './stage.js'
import { el } from './ui.js'

// Planning never modifies Run. Only a release on a legal destination can walk.
export function grab({ cells, route }, x, y) {
  const from = actor(cells, route)
  const [a, b, u] = project(from)
  if (pick(x, y) !== from && Math.hypot(x - a, (y - b + u * 0.8) * 0.65) > u * 0.87)
    return null
  const plan = stroke(cells, route)
  const layer = el('reach')
  const color = cells.players === 2 && route.length % 2 ? '#91f4ff' : '#ffdb80'
  const ink = (spot) => (spot?.risk ? '#ff977a' : spot?.long ? '#79f6ff' : color)
  let last = [],
    at = 0
  function over(x, y) {
    const hit = pick(x, y)
    const now = performance.now()
    if (hit) {
      const [cx, cy, r] = project(hit)
      // Brushing the edge of a halo should not add an intermediate stop.
      last = plan.touch(hit, Math.hypot(x - cx, (y - cy) * 1.14) < r * 0.91)
      at = now
      return last
    }
    if (last.length && now - at <= 75) {
      const [cx, cy, r] = project(last.at(-1).to)
      if (Math.hypot(x - cx, (y - cy) * 1.2) < r * 1.5) return last
    }
    last = []
    return last
  }
  function thread(x, y, X, Y, shade, dashed = false) {
    const d = 'M' + x + ' ' + y + 'L' + X + ' ' + Y
    return `<path d="${d}" stroke="#0e1428" stroke-width="5"/><path d="${d}" stroke="${shade}" stroke-dasharray="${dashed ? '4 5' : 'none'}" stroke-width="2.6"/>`
  }
  function mark(spot, i) {
    const [cx, cy] = project(spot.to)
    return `<g data-step="${i}"><circle cx="${cx}" cy="${cy}" r="11" fill="#211831" stroke="${ink(spot)}" stroke-width="2"/><text x="${cx}" y="${cy + 4.6}" text-anchor="middle" font-size="14" font-weight="bold" fill="${ink(spot)}">${i}</text></g>`
  }
  return {
    preview(x, y) {
      const path = over(x, y)
      const chosen = path.at(-1)
      const first = plan.pivot
      const [px, py] = first ? project(first.to) : [a, b]
      let str = first ? thread(a, b, px, py, ink(first)) : ''
      if (!first || first !== chosen) {
        const [endX, endY] = chosen ? project(chosen.to) : [x, y]
        str += thread(px, py, endX, endY, ink(chosen), !chosen)
      }
      for (const spot of plan.options) {
        const [cx, cy] = project(spot.to)
        const selected = chosen === spot
        const r = u * (selected ? 1.18 : 1.02)
        str += `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.68}" stroke="${ink(spot)}" stroke-dasharray="${spot.risk ? '5 4' : 'none'}" fill="${selected ? '#ffe8994a' : '#ffffff09'}" stroke-width="${selected ? 3 : 1.5}"/>`
      }
      if (first) {
        str += mark(first, 1)
        if (path.length === 2) str += mark(chosen, 2)
      }
      layer.innerHTML = str
    },
    drop: (x, y) => over(x, y),
  }
}
