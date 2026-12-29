import cycle from './calendar.mjs'
import { layout } from './levels.mjs'

// Use a continuous UTC day count so leap days get their own puzzle.
// Keep this object until the player leaves, even across midnight.
export function lake(now = Date.now()) {
  const date = new Date(now).toISOString().slice(0, 10)
  const day = Math.floor((now - Date.UTC(2026, 11, 28)) / 86400000)
  const index = ((day % cycle.length) + cycle.length) % cycle.length
  const code = cycle[index]
  const cells = layout(code.slice(0, 16).match(/..../g), Number(code.at(-1)))
  const theme = cells.players === 2 ? 13 : cells.limit ? 9 : 6
  return { cells, date, theme, index, map: code }
}
