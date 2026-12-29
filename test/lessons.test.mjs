import test from 'node:test'
import assert from 'node:assert/strict'
import { board, levels, layout } from '../src/levels.mjs'
import { lessons } from '../src/lessons.mjs'
import { carving } from '../src/courts.mjs'

test('a chapter leads with its own rule, and hides unavailable mechanics', () => {
  const first = [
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
  ]
  for (const i of levels.keys()) {
    const cells = board(i)
    const pages = lessons(cells, i, 'S')
    const ids = pages.map((p) => p.id)
    assert.equal(ids[0], first[i])
    assert.equal(new Set(ids).size, ids.length)
    assert.equal(ids.includes('stretch'), cells.limit > 0)
    assert.equal(ids.includes('twins'), cells.players === 2)
    assert.equal(ids.includes('shared'), cells.players === 2 && cells.limit > 0)
    assert.equal(
      ids.includes('signs'),
      cells.some((c) => ['+', 'x'].includes(c.kind)),
    )
    assert.ok(ids.includes('keys') && ids.includes('controls'))
    for (const p of pages) assert.ok(p.text.length <= 135, p.text)
  }
})
test('the current sign takes precedence and custom boards use their own rules', () => {
  assert.equal(lessons(board(15), 15, 'x')[0].id, 'signs')
  assert.equal(lessons(layout(['S.G', '.+.']), null, 'S')[0].id, 'signs')
  assert.ok(!lessons(board(3), 3, 'S')[0].text.includes('×'))
  assert.ok(!lessons(board(4), 4, 'S')[0].text.includes('+'))
  assert.equal(lessons(layout(['STG', 'ooo']), null, 'S')[0].id, 'twins')
})
test('both sisters share a plinth and no architectural variant masks an exit sign', () => {
  const styles = new Set()
  for (const i of levels.keys())
    for (const c of board(i)) {
      const style = carving(Object.freeze(c))
      styles.add(style)
      if ('ST'.includes(c.kind)) assert.equal(style, 'lotus')
      if ('x+'.includes(c.kind)) assert.equal(style, c.kind)
      if (c.kind === 'G') assert.equal(style, 'steps')
    }
  assert.deepEqual(styles, new Set(['lotus', 'steps', 'jali', 'o', 'x', '+']))
})
