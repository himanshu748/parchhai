// Match impacts to the alternating hem poses. At low refresh rates play
// only the latest contact instead of stacking missed sounds.
export function stepAt(phase) {
  return Math.min(5, Math.floor(phase * 6))
}
export function bankPan(cells, from, to, phase) {
  const width = Math.max(...cells.map((p) => p.x))
  const x = from.x + (to.x - from.x) * phase
  return width ? Math.max(-1, Math.min(1, (2 * x) / width - 1)) : 0
}
