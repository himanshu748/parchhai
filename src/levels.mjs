// . water   S start   G gate   o lamp   + cardinal   x diagonal
export const levels = [
  ['First Light', ['..G', '.o.', 'S..'], 'A single lamp wakes the city.'],
  ['The Stepwell', ['.oG', 'o..', 'So.'], 'A well remembers every footstep.'],
  [
    'Jasmine Court',
    ['ooG', '.oo', 'So.'],
    'The courtyard fills with the scent of jasmine.',
  ],
  ['The Crossroads', ['o+G', '.o.', 'S+o'], 'A bell sounds across the water.'],
  ['Mirror Lake', ['.oG', 'oxo', 'S.o'], 'The lake holds a second sky.'],
  [
    'The Weaver',
    ['..oG', 'ox+o', '.ox.', 'So..'],
    'Light threads the lanes of the old city.',
  ],
  [
    'The Observatory',
    ['oo.G', '.xoo', 'oo+.', 'S+o.'],
    'The last astronomer turns her eyes east.',
  ],
  [
    'Dawn Gate',
    ['.o+G', 'o+x.', '.xo+', 'So.o'],
    'The gate swings wide. Beyond it, the causeway is gone.',
  ],
  [
    'The Broken Pier',
    ['ooG', '..o', 'S..'],
    'At the lowest sun, even a broken pier casts a path.',
    1,
  ],
  [
    'The Ferryman',
    ['oooG', 'oo..', 'S.o+'],
    'The last ferry leaves empty. Someone has walked across the water.',
    1,
  ],
  [
    'Vanishing Steps',
    ['o..G', 'o.x+', 'oo.o', 'So.o'],
    'A step lost to the lake becomes a stretch of open water.',
    2,
  ],
  [
    'The Longest Dusk',
    ['ooxG', 'o.o.', 'o+.o', 'So+o'],
    'A second lantern answers yours from across the lake.',
    2,
  ],
  [
    'Two Flames',
    ['oG.', 'ooo', 'S.T'],
    'Your reflection climbs out of the water. She remembers the other half of the way.',
  ],
  [
    'The Crossing',
    ['.G..', 'xooo', '.+oo', 'S.oT'],
    'Two paths, one gate. The Keeper waits for her shadow.',
  ],
  [
    'A Shared Sky',
    ['.Goo', 'ox+.', 'oo..', 'SooT'],
    'You saved the last long shadow for each other.',
    1,
  ],
  [
    'First Dawn',
    ['.Gox', 'ox.o', '+ooo', 'SooT'],
    'As your two shadows meet, the lamps in every window burn again.',
    2,
  ],
]
export const vectors = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
]
// A second trail begins on T. Appending one step automatically passes
// control back to the other Keeper. Both trails finish on the same gate.
export function layout(rows, limit = 0) {
  const cells = []
  rows.forEach((row, z) =>
    [...row].forEach((kind, x) => {
      if (kind !== '.') cells.push({ kind, x, z, id: cells.length })
    }),
  )
  cells.players = 1 + Number(cells.some((c) => c.kind === 'T'))
  cells.limit = limit
  cells.total = cells.length - 1 - cells.players
  cells.mapXY = new Map(cells.map((c) => [c.x + 16 * c.z, c]))
  cells.rays = cells.map((c) =>
    vectors.map(([x, z]) =>
      [1, 2].map((n) => cells.mapXY.get(c.x + n * x + 16 * (c.z + n * z))),
    ),
  )
  return cells
}
export function board(n) {
  return layout(levels[n][1], levels[n][3])
}
export function start(cells) {
  return ['S', 'T'].map((k) => cells.find((c) => c.kind === k)).filter(Boolean)
}
export const actor = (b, r) => r.at(-b.players)
export const distance = (a, b) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z))
export const lamps = (b, r) => Math.min(b.total, r.length - b.players)
export const complete = (b, r) => r.length === b.length + b.players - 1
export function remaining(b, r) {
  let n = b.limit
  for (let i = b.players; i < r.length; i++)
    if (distance(r[i], r[i - b.players]) === 2) n--
  return n
}
export function next(b, r, d) {
  if (complete(b, r)) return null
  const p = actor(b, r)
  if ((p.kind === '+' && d % 2) || (p.kind === 'x' && !(d % 2))) return null
  const [near, far] = b.rays[p.id][d]
  // Standing stones, including the other Keeper, block a ray.
  const occupied =
    near &&
    (near.kind === 'G' ||
      !r.includes(near) ||
      (b.players === 2 && r.at(-1) === near))
  let c = occupied ? near : far
  if (!c || (!occupied && (!b.limit || !remaining(b, r)))) return null
  if (c.kind === 'G') return r.length >= b.length - 1 ? c : null
  return r.includes(c) ? null : c
}
export function solve(b, r) {
  if (complete(b, r)) return []
  for (let d = 0; d < 8; d++) {
    const c = next(b, r, d)
    if (c) {
      const path = solve(b, [...r, c])
      if (path) return [d, ...path]
    }
  }
  return null
}
