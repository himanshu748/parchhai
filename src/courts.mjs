// Masonry varies by role. Only the marks on the walking surface change a move.
export function carving(cell) {
  if (cell.kind === 'G') return 'steps'
  if (cell.kind === 'S' || cell.kind === 'T') return 'lotus'
  if (cell.kind === 'o' && (cell.x + 2 * cell.z) % 3 === 0) return 'jali'
  return cell.kind
}
