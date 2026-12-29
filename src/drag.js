import { actor, next, vectors, distance } from './levels.mjs'
import { project, pick } from './stage.js'
import { el } from './ui.js'

// A drag has no authority to spend a move. Return a direction only for a
// legal drop. Keyboard and tap controls use the same transition on release.
export function grab({ cells, route }, x, y) {
  const from = actor(cells, route)
  const [a, b, u] = project(from)
  if (pick(x, y) !== from && Math.hypot(x - a, (y - b + u * 0.8) * 0.65) > u * 0.87)
    return null
  const targets = []
  vectors.forEach((_, d) => {
    const to = next(cells, route, d)
    if (to) targets.push({ to, d, pos: project(to), long: distance(from, to) > 1 })
  })
  const layer = el('reach')
  const color = cells.players === 2 && route.length % 2 ? '#91f4ff' : '#ffdb80'
  function over(x, y) {
    const hit = pick(x, y)
    return targets.find(({ to }) => hit === to)
  }
  return {
    preview(x, y) {
      const chosen = over(x, y)
      const [endX, endY] = chosen?.pos ?? [x, y]
      const ink = chosen?.long ? '#79f6ff' : color
      const path = 'M' + a + ' ' + b + 'L' + endX + ' ' + endY
      let str = `<path d="${path}" stroke="#0e1428" stroke-width="5"/><path d="${path}" stroke="${ink}" stroke-dasharray="${chosen ? 'none' : '4 5'}" stroke-width="2.6"/>`
      for (const spot of targets) {
        const [cx, cy] = spot.pos
        const selected = chosen === spot
        const r = u * (selected ? 1.18 : 1.02)
        str += `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.68}" stroke="${spot.long ? '#83f7ff' : color}" fill="${selected ? '#ffe8994a' : '#ffffff09'}" stroke-width="${selected ? 3 : 1.5}"/>`
      }
      layer.innerHTML = str
    },
    drop: (x, y) => over(x, y)?.d,
  }
}
