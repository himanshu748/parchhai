// The key encodes the NW corner of an eyelet on the four-column loom.
// Bits 0 and 1 are the two sisters. No persistent flags to undo or migrate.
export function stitches(cells, route) {
  const state = cells.knots.map(() => 0)
  for (let i = 2; i < route.length; i++) {
    const a = route[i - 2],
      b = route[i]
    if (b.kind === 'G' || Math.abs(a.x - b.x) !== 1 || Math.abs(a.z - b.z) !== 1) continue
    const index = cells.knots.indexOf(Math.min(a.x, b.x) + 4 * Math.min(a.z, b.z))
    if (index >= 0) state[index] |= 1 << i % 2
  }
  return state
}
export const woven = (cells, route) => stitches(cells, route).filter((n) => n === 3).length
export function gateOpen(cells, route) {
  return (
    route.length >= cells.length - 1 &&
    (!cells.knots || woven(cells, route) === cells.knots.length)
  )
}
