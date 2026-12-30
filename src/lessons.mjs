// Derive available lessons from the actual level, including a daily or a custom lake.
// Keep the goal and controls within reach for players who jump straight to Dusk.
export function lessons(cells, chapter, current) {
  const has = (k) => cells.some((c) => c.kind === k)
  const pair = cells.players === 2
  const pages = {
    knot: [
      'Two Tugs',
      'Cross each gold ring on both short diagonals. One thread must be red, the other blue. A star appears when the knot is tied.',
    ],
    light: [
      'A bridge of light',
      pair
        ? 'Light every lamp, then bring both sisters to the same gate.'
        : 'Light every lamp, then step through the domed gate. Tap a lamp to aim. Tap again to cross.',
    ],
    sink: [
      'Sinking stones',
      'When you leave a stone, it sinks. Check that your next landing still has a way out.',
    ],
    preview: [
      'Look ahead',
      'Hold Cross to see the next turn’s exits. Lift your finger to cancel. Looking ahead keeps your gold.',
    ],
    signs: [
      'Carved signs',
      [
        has('+') ? 'Leave a gold + straight along a row or column.' : '',
        has('x') ? 'Leave a blue × diagonally.' : '',
        'You can arrive from any direction.',
      ]
        .filter(Boolean)
        .join(' '),
    ],
    stretch: [
      'Long shadows',
      'Stretch across one empty space. Each blue bridge costs one long shadow. A standing stone blocks the way.',
    ],
    gap: [
      'The missing step',
      'Once a stone sinks, a long shadow can cross the gap it leaves. Tap the lamp count to trace where you’ve been.',
    ],
    twins: [
      'Two sisters',
      'Follow the diamond. Sun and Moon take turns. Light every lamp, then bring both sisters to the gate.',
    ],
    shared: [
      'A shared light',
      'Both sisters draw from the same supply of long shadows. Save enough for both journeys.',
    ],
    threads: [
      'Follow the thread',
      'Tap the lamp count or press T to reveal your path.' +
        (pair ? ' Red follows Sun. Blue follows Moon.' : ' Tap again to hide it.'),
    ],
    controls: [
      'Controls',
      pair
        ? 'Drag from the Keeper to a lamp, or tap to aim and tap again to cross. Hold Cross to preview. Hints and undo cost gold.'
        : 'Drag from the Keeper through one or two stones. Slide back to shorten. Release over water to cancel. Hints and undo cost gold.',
    ],
    keys: [
      'Keyboard',
      '← and → turn the light. Space crosses. Hold P to preview. T shows the route. H hints, Z undoes and Esc returns.',
    ],
  }
  const ids = ['light', 'sink', 'preview']
  if (has('+') || has('x')) ids.push('signs')
  if (cells.limit) ids.push('stretch', 'gap')
  if (pair) ids.push('twins')
  if (pair && cells.limit) ids.push('shared')
  if (cells.knots) {
    ids.push('knot')
    pages.gap[1] = 'A long shadow can cross a gap, but only short diagonal steps tie knots.'
    pages.keys[1] =
      '← and → turn the light. Space crosses. Hold P to preview. H hints, Z undoes and Esc returns.'
  } else ids.push('threads')
  if (cells.mend) {
    pages.knot[0] = 'The Mending'
    pages.knot[1] =
      'Cross the two short diagonals of a ring, one sister on each. A tied knot earns one long shadow for either sister.'
    pages.shared[1] =
      'Begin with no long shadows. Tie a knot to earn one. Both sisters can spend it, even to reach the gate.'
  }
  ids.push('controls', 'keys')
  const lead = [
    'light',
    'sink',
    'preview',
    'signs',
    'signs',
    'preview',
    'threads',
    'signs',
    'stretch',
    'stretch',
    'gap',
    'gap',
    'twins',
    'threads',
    'shared',
    'shared',
  ][chapter]
  const focus = cells.knots ? 'knot' : current === '+' || current === 'x' ? 'signs' : lead
  const first = ids.includes(focus)
    ? focus
    : pair
      ? 'twins'
      : cells.limit
        ? 'stretch'
        : ids.includes('signs')
          ? 'signs'
          : 'light'
  const order = [first, 'controls', 'keys', ...ids]
  return [...new Set(order)].map((id) => ({ id, title: pages[id][0], text: pages[id][1] }))
}
