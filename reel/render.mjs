// Render real game poses, paths and skies at a deterministic film clock.
// The two camera modes use the same WebGL scene and occupancy as play.
import { setupBoard, render, resetWater, storyShot } from '../src/stage.js'
import { loaded } from '../src/assets.js'
import { ready } from '../src/paintings.js'
import { paint, breeze } from '../src/city.js'
import { board, start, next, solve, lamps } from '../src/levels.mjs'

const canvas = document.createElement('canvas')
canvas.width = innerWidth
canvas.height = innerHeight
const ctx = canvas.getContext('2d', { alpha: false })
const layers = ['sky', 'tide', 'world', 'air'].map((id) => document.getElementById(id))
let cells, path, route, low, stage
async function init(n) {
  await Promise.all([loaded, ready])
  cells = board(n - 1)
  route = start(cells)
  path = solve(cells, route)
  for (const d of path) {
    const to = next(cells, route, d)
    if (!to) throw new Error('No path')
    route.push(to)
  }
  setupBoard(cells, path[0])
  resetWater()
  stage = n - 1
  low = false
  paint(false, stage)
  return path
}
function snap({
  at = 0,
  step = 0,
  f = 0,
  film = true,
  scene = '',
  delta = 1 / 24,
  aim = null,
  skip = false,
}) {
  const trail = route.slice(0, step + cells.players)
  const d = aim ?? path[step] ?? path.at(-1)
  const to = next(cells, trail, d)
  const motion = to && f > 0 ? { end: to, phase: f * f * (3 - 2 * f) } : null
  if (low !== Boolean(scene || film)) {
    low = !low
    paint(false, stage, low)
  }
  breeze(at, lamps(cells, trail) / cells.total)
  if (scene) storyShot(scene === 'tea', at)
  else render(at, delta, trail, d, to, motion, false, film)
  if (skip) return
  for (const layer of layers) ctx.drawImage(layer, 0, 0)
  return canvas.toDataURL('image/jpeg', 0.965).split(',')[1]
}
window.capture = { init, snap }
