import { bytes } from './resources.js'
// Decode only after the first audio gesture. Keep the lake and the score on
// the same master so muting or backgrounding the page also silences the film.
export function scorePlayer() {
  let ctx,
    bed,
    air,
    pan,
    state = 'title',
    position = 0
  function cue(scene, side = 0) {
    state = scene
    position = side
    if (!bed) return
    const now = ctx.currentTime
    const close = scene === 'opening' || scene === 'tea'
    const quiet = scene === 'step'
    const value = close ? 0.86 : quiet ? 0.22 : scene === 'title' ? 0.61 : 0.39
    bed.gain.setTargetAtTime(value, now, quiet ? 0.055 : 0.38)
    air.frequency.setTargetAtTime(close ? 15000 : quiet ? 2200 : 7700, now, 0.23)
    pan.pan.setTargetAtTime(side * 0.16, now, 0.26)
  }
  async function start(audio, out) {
    ctx = audio
    const buffer = await ctx.decodeAudioData(await bytes(SCORE))
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    bed = ctx.createGain()
    bed.gain.value = 0
    air = ctx.createBiquadFilter()
    air.type = 'lowpass'
    pan = ctx.createStereoPanner()
    source.connect(air).connect(pan).connect(bed).connect(out)
    cue(state, position)
    source.start()
  }
  return { cue, start }
}
