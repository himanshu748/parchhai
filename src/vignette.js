import { el } from './ui.js'
import { storyShot } from './stage.js'

export function vignette(sound) {
  let shot = null
  const film = el('vignette')
  function start(end, done) {
    shot = { end, done, begin: null, last: null, rings: 0 }
    el('play').hidden = true
    film.hidden = false
    el('subtitle').textContent = ''
    el('skipFilm').focus({ preventScroll: true })
    sound.cue(end ? 'tea' : 'opening')
  }
  function skip(complete = true) {
    if (!shot) return
    const done = shot.done
    shot = null
    film.hidden = true
    el('play').hidden = false
    sound.cue('lake')
    if (complete) done()
  }
  el('skipFilm').onclick = () => skip()
  function frame(now) {
    if (shot.begin === null) shot.begin = now
    // A slow initial shader compile should never swallow the second caption.
    if (shot.last !== null) shot.begin += Math.max(0, now - shot.last - 180)
    shot.last = now
    const { end, begin } = shot
    const t = (now - begin) / 1000
    if (t > (end ? 6.8 : 5.6)) {
      skip()
      return
    }
    const line = end
      ? t < 3
        ? '“Chutki, you remembered.”'
        : '“Two cardamom pods. No sugar.”'
      : t < 2.55
        ? 'Seven monsoons. The same dark window.'
        : 'Then, across the lake, two flashes.'
    if (el('subtitle').textContent !== line) el('subtitle').textContent = line
    while (shot.rings < 2 && t > (end ? 4.1 : 2.05) + shot.rings * 0.81) {
      sound.fx(shot.rings ? 585 : 440, 1.35)
      shot.rings++
    }
    storyShot(end, t)
  }
  return {
    start,
    skip,
    frame,
    get active() {
      return !!shot
    },
    resume(dt) {
      if (shot?.begin != null) {
        shot.begin += dt
        shot.last += dt
      }
    },
  }
}
