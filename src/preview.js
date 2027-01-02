import { actor, complete, distance, next, remaining, vectors } from './levels.mjs'
import { el } from './ui.js'
import { project } from './stage.js'

// This is a rules preview, deliberately independent of the route solver.
// The moving actor stays at the origin while the next turn is drawn in ink.
export function forecast(board, trail, destination) {
  const after = [...trail, destination]
  const who = actor(board, after)
  const moves = vectors.map((_, d) => next(board, after, d)).filter(Boolean)
  const finished = complete(board, after)
  const moon = board.players === 2 && after.length % 2 === 1
  const side = board.players === 2 ? (moon ? 'Moon' : 'Sun') : 'Next turn'
  const left = remaining(board, after)
  const total = moves.length
  const description = finished
    ? 'Both banks are lit. This crossing finishes the lake.'
    : !total
      ? 'No way out after this crossing.'
      : side + ' · ' + total + (total === 1 ? ' possible exit' : ' possible exits')
  const sub = finished
    ? 'Last crossing'
    : board.limit
      ? left + (left === 1 ? ' long shadow left' : ' long shadows left')
      : 'One turn ahead'
  const [x, y, scale] = project(who)
  const r = Math.max(14, scale * 0.91)
  const halo = (a, b, col) =>
    '<ellipse cx="' +
    a +
    '" cy="' +
    b +
    '" rx="' +
    r +
    '" ry="' +
    r * 0.69 +
    '" stroke="' +
    col +
    '"/>'
  const gold = '#ffe4a0',
    blue = '#8af5ff'
  let marks = halo(x, y, finished || total ? (moon ? blue : gold) : '#ff806a')
  for (const c of moves) {
    const [u, v] = project(c)
    const col = distance(who, c) === 2 ? blue : gold
    const angle = (Math.atan2(v - y, u - x) * 180) / Math.PI
    const length = Math.hypot(v - y, u - x)
    const cut = Math.min(r, length * 0.3)
    marks +=
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') rotate(' +
      angle +
      ')" stroke="' +
      col +
      '">' +
      '<path stroke-dasharray="2 5" d="M' +
      cut +
      ' 0H' +
      (length - cut) +
      '"/>' +
      '<path transform="translate(' +
      (length - cut) +
      ' 0)" fill="' +
      col +
      '" d="M-7 -4L0 0L-7 4L-5 0Z"/></g>' +
      halo(u, v, col)
  }
  const [oldX, oldY] = project(actor(board, trail))
  marks +=
    '<g stroke="#ff9c80" transform="translate(' +
    oldX +
    ' ' +
    (oldY + r * 0.5) +
    ')">' +
    '<path d="M-6 0L0 5L6 0M-6 6L0 11L6 6"/></g>'
  return {
    description,
    sub,
    html:
      '<svg width="100%" height="100%" fill="none" stroke-width="2.3" stroke-linecap="round">' +
      marks +
      '</svg>',
  }
}

// Both renderers expose the same overhead projection. Draw the possible
// landings without taking pointer events away from the board.
export function showSteps(options) {
  const layer = el('options')
  if (!options.length && !layer.childElementCount) return
  layer.replaceChildren(
    ...options.map((c) => {
      const [x, y, scale] = project(c)
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse')
      for (const [key, value] of Object.entries({
        cx: x,
        cy: y,
        rx: scale * 1.26,
        ry: scale * 0.9,
      }))
        ring.setAttribute(key, value)
      return ring
    }),
  )
}
