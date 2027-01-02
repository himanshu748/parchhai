import { scorePlayer } from './score.js'
import { el } from './ui.js'
export function createSound() {
  const score = scorePlayer()
  let audio,
    vol,
    on = false,
    noiseBuffer
  function fx(hz = 500, decay = 0.2) {
    if (!on || !audio) return
    for (let r of [1, 2.74, 4.18]) {
      let osc = audio.createOscillator(),
        g = audio.createGain(),
        s = audio.currentTime
      osc.frequency.value = hz * r
      osc.frequency.exponentialRampToValueAtTime(hz * r * 0.936, s + decay)
      g.gain.setValueAtTime(0.0001, s)
      g.gain.exponentialRampToValueAtTime(0.118 / r, s + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, s + decay)
      osc.connect(g).connect(vol)
      osc.start()
      osc.stop(s + decay + 0.01)
    }
  }
  let soundWanted = false
  try {
    soundWanted = localStorage.getItem('parchhai.sound') === 'yes'
  } catch {}
  function labelAudio() {
    el('audioState').textContent = soundWanted ? 'Sound on' : 'Enable sound'
    el('sound')
      .querySelector('use')
      .setAttribute('href', soundWanted ? '#speaker' : '#mute')
    el('sound').title = soundWanted ? 'Mute' : 'Turn on sound'
    el('sound').setAttribute('aria-label', el('sound').title)
    el('sound').setAttribute('aria-pressed', String(soundWanted))
  }
  labelAudio()
  function start(enabled) {
    soundWanted = enabled
    labelAudio()
    try {
      localStorage.setItem('parchhai.sound', enabled ? 'yes' : 'no')
    } catch {}
    if (!enabled && !audio) return
    if (!audio) {
      audio = new AudioContext()
      vol = audio.createGain()
      vol.connect(audio.destination)
      score.start(audio, vol).catch(() => {
        el('sound').title = 'Lake sounds only'
      })
      let b = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate),
        arr = b.getChannelData(0)
      for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1
      noiseBuffer = b
      let n = audio.createBufferSource(),
        f = audio.createBiquadFilter(),
        g = audio.createGain()
      f.frequency.value = 350
      f.type = 'lowpass'
      g.gain.value = 0.044
      n.buffer = b
      n.loop = true
      n.connect(f).connect(g).connect(vol)
      n.start()
    }
    on = enabled
    audio.resume().catch(() => {
      on = false
    })
    vol.gain.setTargetAtTime(on ? 1 : 0, audio.currentTime, 0.04)
  }
  function sound(enabled) {
    try {
      start(enabled)
    } catch {
      soundWanted = on = false
      labelAudio()
      el('sound').title = 'Audio unavailable in this browser'
    }
  }
  el('sound').onclick = () => {
    sound(!soundWanted)
    fx(570, 0.65)
  }
  // Browsers require a gesture before restoring a previously enabled soundscape.
  for (const event of ['pointerdown', 'keydown']) {
    window.addEventListener(
      event,
      (e) => {
        if (
          soundWanted &&
          !audio &&
          !el('sound').contains(e.target) &&
          e.target !== el('audioState')
        )
          sound(true)
      },
      true,
    )
  }
  // Short noise bursts give the cloth bridge a brush, sandstone a low tap,
  // and the metal threshold a brighter edge. No samples or timers to fetch.
  function footfall(pan, surface) {
    if (!on || !audio || !noiseBuffer) return
    const soft = surface === 'cloth',
      metal = surface === 'gate'
    const now = audio.currentTime,
      side = audio.createStereoPanner()
    side.pan.value = pan * 0.68
    side.connect(vol)
    function grain(hz, peak, duration, lag, q) {
      const src = audio.createBufferSource(),
        filter = audio.createBiquadFilter(),
        gain = audio.createGain()
      src.buffer = noiseBuffer
      filter.type = 'bandpass'
      filter.frequency.value = hz
      filter.Q.value = q
      gain.gain.setValueAtTime(0.0001, now + lag)
      gain.gain.exponentialRampToValueAtTime(peak, now + lag + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + lag + duration)
      src.connect(filter).connect(gain).connect(side)
      src.start(now + lag, Math.random() * 3, duration)
    }
    grain(soft ? 290 : 182, soft ? 0.21 : 0.5, soft ? 0.105 : 0.18, 0, 1.25)
    grain(
      soft ? 2200 : metal ? 3150 : 1100,
      soft ? 0.045 : 0.092,
      soft ? 0.16 : 0.093,
      0.009,
      metal ? 4 : 0.9,
    )
    if (!soft) grain(440, 0.055, 0.12, 0.085, 1.65)
  }
  // Each sinking stone displaces water. A filtered rush trails the impact.
  function splash(pan, long) {
    if (!on || !audio) return
    const now = audio.currentTime
    const n = audio.createBufferSource(),
      f = audio.createBiquadFilter(),
      g = audio.createGain(),
      side = audio.createStereoPanner()
    side.pan.value = pan * 0.55
    n.buffer = noiseBuffer
    f.type = 'bandpass'
    f.Q.value = 0.72
    f.frequency.setValueAtTime(long ? 850 : 660, now)
    f.frequency.exponentialRampToValueAtTime(128, now + 0.55)
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(long ? 0.18 : 0.12, now + 0.08)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.91)
    n.connect(f).connect(g).connect(side).connect(vol)
    n.start(now, Math.random() * 3, 0.94)
  }
  document.addEventListener('visibilitychange', () => {
    if (!audio || !on) return
    if (document.hidden) void audio.suspend().catch(() => {})
    else void audio.resume().catch(() => {})
  })
  return {
    fx,
    splash,
    footfall,
    cue: score.cue,
    duck(quiet) {
      if (audio) vol.gain.setTargetAtTime(on && !quiet ? 1 : 0, audio.currentTime, 0.04)
    },
  }
}
