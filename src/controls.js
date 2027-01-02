import { answer } from './journey.mjs'
import { grab } from './drag.js'
import { gateOpen, woven } from './knots.mjs'
import { el, focusMode } from './ui.js'
import { forecast } from './preview.js'
import { actor, distance, next, vectors, remaining } from './levels.mjs'
import { pick } from './stage.js'
import { tip } from './hud.js'

export function bindControls({
  lens,
  getRun,
  state,
  locked,
  cross,
  aim,
  help,
  undo,
  pause,
  close,
  home,
  replay,
  toggleThread,
}) {
  const target = () => getRun()?.target
  // Preview only while held. A release after a long press never commits a move.
  let peek = null,
    hold = null,
    blockClick = false
  const crossButton = el('cross')
  function preview(input) {
    if (locked() || !target() || lens.view) return
    const { cells, route } = getRun()
    peek = {
      input,
      tip: el('tip').textContent,
      turn: el('turn').textContent,
      guide: el('guide').textContent,
    }
    const look = forecast(cells, route, target())
    el('forecast').innerHTML = look.html
    el('forecast').hidden = false
    tip(look.description)
    el('turn').textContent = look.sub
    el('guide').textContent = 'Release to return  ·  No move spent'
    crossButton.textContent = 'Looking'
  }
  function endPreview() {
    clearTimeout(hold)
    hold = null
    if (!peek) return
    const { cells, route } = getRun()
    el('forecast').hidden = true
    el('turn').textContent = peek.turn
    el('guide').textContent = peek.guide
    tip(peek.tip)
    crossButton.textContent =
      target() && distance(actor(cells, route), target()) === 2 ? 'Stretch' : 'Cross'
    peek = null
  }
  crossButton.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || locked() || !target()) return
    blockClick = false
    if (lens.view) return
    crossButton.setPointerCapture(e.pointerId)
    const run = getRun(),
      expected = target(),
      length = run.route.length
    hold = setTimeout(() => {
      if (run !== getRun() || target() !== expected || run.route.length !== length) {
        blockClick = true
        return
      }
      blockClick = true
      preview('touch')
    }, 380)
  }
  crossButton.oncontextmenu = (e) => e.preventDefault()
  crossButton.onlostpointercapture =
    crossButton.onpointercancel =
    crossButton.onpointerup =
      (e) => {
        if (e.isPrimary && peek?.input !== 'keyboard') {
          if (
            e.type === 'pointercancel' ||
            (e.type === 'lostpointercapture' && hold !== null)
          )
            blockClick = true
          if (e.type === 'pointerup') {
            const r = crossButton.getBoundingClientRect()
            if (
              e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom
            )
              blockClick = true
          }
          endPreview()
        }
      }
  crossButton.onclick = (e) => {
    if (blockClick && e.detail !== 0) {
      blockClick = false
      return
    }
    cross()
  }
  window.addEventListener('keyup', (e) => {
    if (peek?.input === 'keyboard' && e.key.toLowerCase() === 'p') endPreview()
  })
  function cancelPreview() {
    if (hold !== null || peek?.input === 'touch') blockClick = true
    endPreview()
  }
  window.addEventListener('blur', cancelPreview)
  window.addEventListener('resize', cancelPreview)
  document.addEventListener('visibilitychange', cancelPreview)

  el('undoBtn').onclick = () => undo()
  el('help').onclick = help
  let down
  window.addEventListener('pointerdown', () => (focusMode.keyboard = false))
  el('world').onpointerdown = (e) => {
    if (!lens.view && !locked() && e.isPrimary && e.button === 0) {
      cancelPreview()
      down = {
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        handle: grab(getRun(), e.clientX, e.clientY),
      }
      e.target.setPointerCapture(e.pointerId)
    }
  }
  el('world').onpointermove = (e) => {
    if (!down?.handle || down.id !== e.pointerId || locked()) return
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) down.dragging = true
    if (down.dragging) down.handle.preview(e.clientX, e.clientY)
  }
  function cancelAim(e) {
    if (e?.pointerId != null && e.pointerId !== down?.id) return
    down = null
    el('reach').replaceChildren()
  }
  el('world').onpointercancel = el('world').onlostpointercapture = cancelAim
  window.addEventListener('blur', cancelAim)
  window.addEventListener('resize', cancelAim)
  el('world').onpointerup = (e) => {
    if (!down || down.id !== e.pointerId) return
    const { x, y, handle, dragging } = down
    cancelAim()
    if (locked()) return
    const { cells, route, dir } = getRun()
    const dx = e.clientX - x,
      dy = e.clientY - y
    if (handle && (dragging || Math.hypot(dx, dy) > 18)) {
      const [first, second] = handle.drop(e.clientX, e.clientY)
      if (!first) return
      aim(first.d)
      if (target() === first.to) cross(second)
      return
    }
    if (Math.abs(dx) > 31 && Math.abs(dx) > Math.abs(dy) * 1.2)
      return aim(dir + Math.sign(dx))
    // A vertical scroll or a cancelled drag must never spend a move.
    if (Math.hypot(dx, dy) > 18) return
    let c = pick(x, y)
    if (!c) return
    const p = actor(cells, route),
      len = distance(p, c),
      d = vectors.findIndex(([dx, dz]) => c.x - p.x === dx * len && c.z - p.z === dz * len)
    if (c === p) return tip('Drag from the Keeper to a nearby lamp.')
    if (route.includes(c) && c.kind !== 'G' && c !== route.at(-1))
      return tip('That stone has already sunk.')
    if (cells.players === 2 && c === route.at(-1) && c.kind !== 'G')
      return tip('The other Keeper is standing there.')
    if (c.kind === 'G' && route.length < cells.length - 1)
      return tip('Light every lamp to open the gate.')
    if (c.kind === 'G' && !gateOpen(cells, route))
      return tip('Cross each ring with both threads first.')
    if (d < 0 || len > 2) return tip('Aim along a straight line or diagonal.')
    const reason = answer(cells, route, d)
    if (reason && !cells.knots) return tip(reason)
    if (p.kind === '+' && d % 2) return tip('Leave the gold + straight, never diagonally.')
    if (p.kind === 'x' && !(d % 2)) return tip('Leave the blue × diagonally.')
    if (len === 2 && !remaining(cells, route))
      return tip(
        cells.mend && woven(cells, route) < cells.knots.length
          ? 'Tie a knot to earn a long shadow.'
          : cells.limit
            ? 'No long shadows left.'
            : 'Only neighbouring stones are within reach.',
      )
    if (len === 2 && next(cells, route, d) !== c)
      return tip('A long shadow needs an empty gap and a legal direction.')
    if (dir === d && target() === c) return cross()
    aim(d)
    if (target() === c && !el('cross').classList.contains('risk'))
      tip(
        len === 2
          ? 'Tap again to spend one long shadow.'
          : c.kind === 'G'
            ? 'Tap the gate again to enter.'
            : 'Tap again or press Cross.',
      )
  }
  window.addEventListener('keydown', (e) => {
    if (!el('post').hidden) return
    if (down) cancelAim()
    if (!el('vignette').hidden) {
      if (
        e.key === 'Escape' ||
        (['Enter', ' '].includes(e.key) && !el('sound').contains(e.target))
      ) {
        e.preventDefault()
        if (!e.repeat) el('skipFilm').click()
      }
      return
    }
    if (el('patterns').open || el('trailer').open) return
    if (!el('paper').hidden) {
      if (e.key === 'Escape') el('paperExit').click()
      return
    }
    const { active, modal, busy } = state()
    const dir = getRun()?.dir
    if (e.metaKey || e.altKey || e.ctrlKey) return
    if (busy) {
      if ([' ', 'Enter'].includes(e.key)) e.preventDefault()
      return
    }
    if (e.key === 'Tab') {
      cancelPreview()
      focusMode.keyboard = true
      return
    }
    const k = e.key.toLowerCase()
    if (hold !== null && !peek) cancelPreview()
    // Auto-repeat is useful for rotating, but must never spend a second move.
    if (e.repeat && [' ', 'enter', 'z', 'h', 'p', 'escape'].includes(k)) {
      e.preventDefault()
      return
    }
    if (replay.active) {
      if (k === 'escape') replay.stop()
      if (k === ' ' && !focusMode.keyboard) {
        e.preventDefault()
        replay.pause()
      }
      return
    }
    if (peek) {
      if (k === 'escape') endPreview()
      e.preventDefault()
      return
    }
    if (!modal && active && (k === 'v' || (lens.view && k === 'escape'))) {
      e.preventDefault()
      if (!e.repeat) lens.toggle()
      return
    }
    if (k === 'r' && active && !modal && !locked() && !el('fresh').hidden) {
      e.preventDefault()
      if (!e.repeat) el('fresh').click()
      return
    }
    if (k === 't' && !e.repeat && !modal && active && !locked()) {
      e.preventDefault()
      toggleThread()
      return
    }
    if (k === 'p' && !e.repeat && !modal && active) {
      e.preventDefault()
      preview('keyboard')
      return
    }
    if (
      modal &&
      el('dialog').classList.contains('reading') &&
      (k === 'arrowright' || k === 'arrowleft')
    ) {
      e.preventDefault()
      el(k === 'arrowright' ? 'pageForward' : 'pageBack').click()
      return
    }
    if (
      modal &&
      el('dialog').classList.contains('paused') &&
      (k === 'arrowleft' || k === 'arrowright')
    ) {
      e.preventDefault()
      el(k === 'arrowleft' ? 'priorRule' : 'nextRule').click()
      return
    }
    if (k === 'escape') {
      if (modal && el('dialog').classList.contains('paused')) close()
      else if (modal && el('next').hidden) el('dismiss').click()
      else if (modal) home()
      else if (active) pause()
      return
    }
    if (
      (k === 'enter' || k === ' ') &&
      document.activeElement.matches('button:focus-visible') &&
      focusMode.keyboard
    )
      return
    if (![' ', 'enter', 'arrowleft', 'arrowright', 'a', 'd', 'h', 'z'].includes(k)) return
    e.preventDefault()
    if (modal) {
      if (k === 'enter' && !el('next').hidden) el('next').click()
      return
    }
    if (!active) {
      if (k === 'enter' || k === ' ') el('start').click()
      return
    }
    if (k === 'arrowleft' || k === 'arrowright' || k === 'a' || k === 'd')
      focusMode.keyboard = false
    if (e.repeat && locked()) return
    if (k === 'arrowleft' || k === 'a') aim(dir - 1)
    if (k === 'arrowright' || k === 'd') aim(dir + 1)
    if (k === 'enter' || k === ' ') {
      if (locked()) return
      if (target()) cross()
      else {
        const { cells, route, rewind } = getRun()
        if (!rewind && !cells.knots) tip(answer(cells, route, dir))
      }
    }
    if (k === 'h') help()
    if (k === 'z') undo()
  })

  return {
    get previewing() {
      return !!peek
    },
    cancel() {
      cancelPreview()
      cancelAim()
      lens.release()
    },
  }
}
