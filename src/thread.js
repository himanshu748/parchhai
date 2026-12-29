import { showEyes } from './eyelets.js'
import { el, reduced } from './ui.js'
import { project } from './stage.js'

// A souvenir of the actual trail, below the 3D pieces. Rebuild only on
// landing, rewind or resize. The solver and unreached lamps never participate.
export function createThread() {
  const layer = el('thread'),
    button = el('status')
  let pinned = false,
    length = 0
  const svg = (name, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
    return node
  }
  function redraw({ route, cells }, tug = false) {
    const points = route.map(project)
    const bundle = document.createDocumentFragment()
    for (let j = cells.players; j < route.length; j++) {
      const moon = j % cells.players === 1
      const [x, y, scale] = points[j - cells.players],
        [X, Y] = points[j]
      const width = Math.max(1.35, Math.min(2.8, scale * 0.065))
      const thread = moon ? '#55bcf4' : '#f3674d'
      const glint = moon ? '#d7ffff' : '#ffde87'
      const sag = cells.knots ? 0 : Math.min(18, Math.hypot(X - x, Y - y) * 0.11)
      const d =
        'M' + x + ' ' + y + ' Q' + (x + X) / 2 + ' ' + ((y + Y) / 2 + sag) + ' ' + X + ' ' + Y
      const group = svg('g', { fill: 'none', stroke: thread })
      group.append(
        svg('path', { d, 'stroke-width': width * 3, opacity: 0.21 }),
        svg('path', { d, 'stroke-width': width }),
        svg('path', {
          d,
          'stroke-width': width * 0.55,
          stroke: glint,
          'stroke-dasharray': '2 5',
        }),
        svg('ellipse', {
          cx: x,
          cy: y,
          rx: width * 2.8,
          ry: width * 1.9,
          fill: '#261226',
          stroke: glint,
          'stroke-width': 1.25,
        }),
        svg('circle', { cx: x, cy: y, r: width * 0.75, fill: glint }),
      )
      if (!cells.knots && tug && j === route.length - 1) {
        // Only the bow of the newest stitch moves. Its endpoints stay fixed.
        const taut =
          'M' + x + ' ' + y + ' Q' + (x + X) / 2 + ' ' + (y + Y) / 2 + ' ' + X + ' ' + Y
        const loose = 'path("' + d + '")'
        for (const path of group.querySelectorAll('path')) {
          path.animate([{ d: loose }, { d: 'path("' + taut + '")' }, { d: loose }], {
            duration: 320,
            iterations: 2,
            easing: 'ease-in-out',
          })
        }
      }
      bundle.append(group)
    }
    layer.replaceChildren(bundle)
    if (cells.knots) showEyes(cells, route, tug)
  }
  function label(run) {
    if (run.cells.knots) {
      button.disabled = true
      button.title = 'Both threads stay visible'
      button.setAttribute('aria-label', el('count').textContent)
      button.classList.remove('hasTrail')
      button.removeAttribute('aria-pressed')
      return
    }
    const action = pinned ? 'Hide trail' : 'Show trail'
    button.setAttribute('aria-pressed', String(pinned))
    button.setAttribute('aria-label', el('count').textContent + '. ' + action)
    button.title = action + ' (T)'
    button.disabled = !run.past.length || run.won || !!run.pending
    button.classList.toggle('hasTrail', !!run.past.length)
  }
  function sync(run, finished) {
    const n = run.past.length
    if (!n && length) clear()
    label(run)
    if (n === length && (n || !run.cells.knots || el('eyes').childElementCount)) return
    const landed = n === length + 1 && !run.pending
    length = n
    for (const animation of layer.getAnimations()) animation.cancel()
    // The two tugs from the sisters’ letters become the signal to hand over play.
    redraw(
      run,
      !reduced && landed && run.cells.players === 2 && CSS.supports('d', 'path("M0 0L1 1")'),
    )
    layer.classList.toggle('pinned', !!run.cells.knots || pinned || finished)
    if (!run.cells.knots && !reduced && !pinned && !finished && n) {
      layer.animate(
        [
          { opacity: 0.08 },
          { opacity: 0.95, offset: 0.32 },
          { opacity: 0.8, offset: 0.6 },
          { opacity: 0 },
        ],
        { duration: 1800, easing: 'ease-out' },
      )
    }
  }
  function clear() {
    length = 0
    pinned = false
    layer.replaceChildren()
    el('eyes').replaceChildren()
    layer.classList.remove('pinned')
    for (const animation of layer.getAnimations()) animation.cancel()
  }
  return {
    sync,
    clear,
    resize(run) {
      if (length || run.cells.knots) redraw(run)
    },
    toggle(run) {
      if (run.cells.knots || !run.past.length || run.pending || run.won) return
      pinned = !pinned
      for (const animation of layer.getAnimations()) animation.cancel()
      layer.classList.toggle('pinned', pinned)
      label(run)
    },
  }
}
