import { actor, distance, next, stranded, vectors } from './levels.mjs'

// A stroke is a temporary plan. Derive the second set of destinations from a
// copy of the route, so a sunken stone, carving or spent stretch still matters.
export function exits(cells, route) {
  const from = actor(cells, route)
  const options = []
  vectors.forEach((_, d) => {
    const to = next(cells, route, d)
    if (to)
      options.push({
        to,
        d,
        risk: stranded(cells, route, to),
        long: distance(from, to) > 1,
      })
  })
  return options
}

export function stroke(cells, route) {
  const home = actor(cells, route)
  const start = exits(cells, route)
  let pivot = null,
    follow = []
  function clear() {
    pivot = null
    follow = []
  }
  return {
    get pivot() {
      return pivot
    },
    get options() {
      return pivot ? follow : start
    },
    touch(hit, centred = true) {
      if (hit === home) clear()
      if (!hit || hit === home) return []
      if (pivot) {
        if (hit === pivot.to) return [pivot]
        const second = follow.find((o) => o.to === hit)
        if (second) return [pivot, second]
      }
      const first = start.find((o) => o.to === hit)
      if (!first) return []
      if (centred) {
        clear()
        // An alternating turn always belongs to the other sister.
        if (cells.players === 1 && !first.risk && first.to.kind !== 'G') {
          pivot = first
          follow = exits(cells, [...route, first.to])
        }
      }
      return [first]
    },
  }
}
