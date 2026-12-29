import { stitches } from './knots.mjs'
import { project } from './stage.js'
import { el, reduced } from './ui.js'

// Both renderers use affine projections. The midpoint of either diagonal
// stays registered to the eyelet on every screen size.
export function showEyes(cells, route, landed) {
  const layer = el('eyes')
  const before = landed && !reduced ? stitches(cells, route.slice(0, -1)) : null
  const current = stitches(cells, route)
  const marks = []
  for (const [i, key] of cells.knots.entries()) {
    const id = (key % 4) + Math.floor(key / 4) * 16
    const [x, y, u] = project(cells.mapXY.get(id))
    const [X, Y] = project(cells.mapXY.get(id + 17))
    const r = Math.max(0.53, Math.min(1.32, u / 34))
    const n = current[i]
    const fill = n === 3 ? '#ffe395' : n === 1 ? '#ff8059' : n === 2 ? '#83efff' : '#26132a'
    const center =
      n === 3
        ? '<path d="M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10Z" fill="#461932"/>'
        : '<circle r="6" fill="#26132a" stroke="#ffde96" stroke-width="1.1"/>'
    const dx = (0.21 * (X - x)) / r,
      dy = (0.21 * (Y - y)) / r
    const dashed = `<path stroke="#fff0b7" opacity=".8" stroke-width="1.4" stroke-dasharray="2 3" d="M-${dx} -${dy}L${dx} ${dy}M-${dx} ${dy}L${dx} -${dy}"/>`
    const mark = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    mark.setAttribute(
      'transform',
      'translate(' + (x + X) / 2 + ',' + (y + Y) / 2 + ') scale(' + r + ')',
    )
    mark.dataset.stitches = n
    mark.innerHTML =
      (n === 3 ? '' : dashed) +
      `<circle r="12.6" stroke="#211027" stroke-width="3" fill="${fill}"/><circle r="12.1" stroke="#ffc867" stroke-width="1.9" fill="none"/>` +
      center
    if (n === 3) {
      const flash = mark.firstElementChild
      if (before && before[i] !== n)
        flash.animate(
          [
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 0, transform: 'scale(2.7)' },
          ],
          { duration: 520, easing: 'ease-out', iterations: 2 },
        )
    }
    marks.push(mark)
  }
  layer.replaceChildren(...marks)
}
