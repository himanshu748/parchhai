import { bough, mirror, shimmer } from './lake.js'
let midnight = false
// Store painted scenery once per resize. The foreground has its own clock.
const TAU = 2 * Math.PI
let litWindows = [],
  recording = false,
  lightLevel = 0
let w, h, sx, sy, rad, ground, mobile, title, hero, seed, air
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
function scale() {
  return Math.min(2, devicePixelRatio, Math.sqrt(3600000 / (w * h)))
}
function setup(canvas) {
  const d = scale()
  canvas.width = w * d
  canvas.height = h * d
  const c = canvas.getContext('2d', { willReadFrequently: canvas.id === 'sky' })
  c.scale(d, d)
  return c
}
const dot = (c, x, y, r) => {
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
}
function line(c, x, y, X, Y) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(X, Y)
  c.stroke()
}
function gradient(g, stops) {
  for (let i = 0; i < stops.length; i++)
    g.addColorStop(i / (stops.length - 1), stops[i])
  return g
}
function glow(c, x, y, r, ...cols) {
  c.fillStyle = gradient(c.createRadialGradient(x, y, 0, x, y, r), cols)
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
function arch(c, x, y, b, H) {
  if (recording) {
    const m = c.getTransform(),
      d = scale()
    const xx = (m.a * x + m.e) / d,
      yy = (m.d * y + m.f) / d,
      bb = (Math.abs(m.a) * b) / d,
      hh = (Math.abs(m.d) * H) / d
    if (bb >= 0.48 && xx >= 0 && xx < w) litWindows.push([xx, yy, bb, hh])
  }
  c.beginPath()
  c.moveTo(x - b, y)
  c.lineTo(x - b, y - H * 0.56)
  c.bezierCurveTo(
    x - b * 1.13,
    y - H * 0.78,
    x - b * 0.36,
    y - H * 0.75,
    x,
    y - H,
  )
  c.bezierCurveTo(
    x + b * 0.36,
    y - H * 0.75,
    x + b * 1.13,
    y - H * 0.78,
    x + b,
    y - H * 0.56,
  )
  c.lineTo(x + b, y)
  c.fill()
}
function tower(c, x, y, b, col, light, style = 0) {
  c.save()
  c.translate(x, y)
  c.scale(b, b)
  c.fillStyle = col
  c.fillRect(-0.434, -1, 0.868, 1.02)
  c.fillRect(-0.5, -1, 0.999, 0.055)
  c.fillRect(-0.55, -0.928, 1.1, 0.04)
  c.fillRect(-0.49, -0.85, 0.98, 0.02)
  c.fillStyle = light
  for (let j = -1; j <= 1; j++) arch(c, j * 0.268, -0.18, 0.091, 0.56)
  c.fillStyle = col
  c.fillRect(-0.49, -0.15, 0.98, 0.05)
  for (let j = -4; j <= 4; j++) c.fillRect(0.102 * j - 0.018, -1.1, 0.036, 0.17)
  c.beginPath()
  c.moveTo(-0.44, -0.99)
  if (style === 1) {
    c.lineTo(0, -1.5)
    c.lineTo(0.44, -0.99)
  } else {
    c.bezierCurveTo(-0.63, -1.45, -0.11, -1.44, 0, -1.68)
    c.bezierCurveTo(0.11, -1.44, 0.63, -1.45, 0.44, -0.99)
  }
  c.fill()
  c.fillRect(-0.012, -1.97, 0.024, 0.41)
  dot(c, 0, -1.75, 0.05)
  dot(c, 0, -1.825, 0.03)
  c.restore()
}
function town(c, x, y, b, H, col, light) {
  c.fillStyle = col
  c.fillRect(x - b * 0.5, y - H, b, H + 1)
  c.fillRect(x - b * 0.54, y - H, b * 1.08, b * 0.034)
  for (let i = 0; i < 8; i++)
    c.fillRect(
      x - b * 0.49 + i * b * 0.13,
      y - H - b * 0.035,
      b * 0.07,
      b * 0.04,
    )
  c.fillStyle = light
  for (let i = -2; i <= 2; i++)
    if (rand() > 0.35)
      arch(c, x + i * b * 0.18, y - H + b * 0.27, b * 0.039, b * 0.15)
}
function palace(c, x, y, b, col, light) {
  c.save()
  c.translate(x, y)
  c.scale(b, b)
  for (let i = -4; i <= 4; i++) {
    const H = 0.45 - 0.06 * Math.abs(i),
      X = i * 0.148
    town(c, X, 0, 0.18, H, col, light)
    if (Math.abs(i) % 2 === 0) tower(c, X, -H, 0.115, col, light)
  }
  for (let k of [-1, 1]) {
    const X = 0.38 * k
    town(c, X, 0, 0.08, 0.6, col, light)
    tower(c, X, -0.6, 0.1, col, light)
    for (let i = 1; i < 4; i++) {
      c.fillStyle = col
      c.fillRect(X - 0.056, -0.18 * i, 0.112, 0.016)
    }
  }
  tower(c, 0, -0.26, 0.39, col, light)
  for (let k of [-1, 1]) tower(c, k * 0.191, -0.393, 0.103, col, light)
  town(c, 0, 0, 0.48, 0.32, col, light)
  c.fillStyle = light
  arch(c, 0, 0, 0.076, 0.286)
  c.restore()
}
export function paint(isTitle, stage = 0) {
  litWindows = []
  recording = false
  lightLevel = 0
  title = isTitle
  w = innerWidth
  h = innerHeight
  mobile = w / h <= 0.8
  seed = 763
  let c = setup(document.getElementById('sky'))
  air = setup(document.getElementById('air'))
  ground = h * (title ? (mobile ? 0.835 : 0.72) : 0.305)
  sx = w * (title ? (mobile ? 0.595 : 0.733) : 0.76)
  sy = ground - h * (title ? (mobile ? 0.192 : 0.285) : 0.134)
  rad = Math.min(w * (mobile ? 0.212 : 0.119), h * (title ? 0.198 : 0.091))
  const night = !title && stage >= 12,
    teal = !title && stage >= 4 && stage < 8
  midnight = night
  c.canvas.style.filter =
    title || night || teal
      ? 'none'
      : 'hue-rotate(' +
        [0, -14, 9, -26, 174, 147, 192, 166, -17, -30, -41, -55][stage] +
        'deg)'
  c.fillStyle = gradient(c.createLinearGradient(0, 0, 0, ground), [
    '#241d41',
    '#66405c',
    '#c76858',
    '#ffac69',
    '#ffda8d',
  ])
  c.fillRect(0, 0, w, ground + 1)
  glow(c, sx, sy, rad * 3.35, '#fff1a3', '#ffb44880', '#f5834300')
  c.strokeStyle = '#ffe4a750'
  c.lineWidth = 0.8
  for (const r of [1.07, 1.105, 1.31]) {
    c.beginPath()
    c.arc(sx, sy, rad * r, 0, TAU)
    c.stroke()
  }
  for (let i = 0; i < 144; i++) {
    let a = (i / 144) * TAU,
      b = i % 6 ? 1.15 : 1.245
    line(
      c,
      sx + Math.cos(a) * rad * 1.11,
      sy + Math.sin(a) * rad * 1.11,
      sx + Math.cos(a) * rad * b,
      sy + Math.sin(a) * rad * b,
    )
  }
  c.fillStyle = gradient(c.createLinearGradient(0, sy - rad, 0, sy + rad), [
    '#fffccd',
    '#fff39f',
    '#ffbe5e',
  ])
  dot(c, sx, sy, rad)
  // Broken ribbons of cloud and haze
  for (let i = 0; i < 96; i++) {
    let x = rand() * w,
      Y = rand() * ground,
      B = (0.02 + rand() * 0.17) * w
    c.fillStyle = i % 3 ? '#ffde9a17' : '#692d5512'
    c.beginPath()
    c.ellipse(x, Y, B, h * rand() * 0.003, -0.02, 0, TAU)
    c.fill()
  }
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ['#d6775566', '#bf5c5170', '#90435270'][i]
    c.beginPath()
    c.moveTo(0, ground)
    let j = rand() * 5
    for (let X = 0; X < w + 15; X += 9) {
      j += 0.105
      c.lineTo(
        X,
        ground -
          (0.29 -
            i * 0.058 +
            Math.sin(j) * 0.044 +
            Math.sin(0.43 * j) * 0.045 +
            rand() * 0.03) *
            ground *
            (mobile && title ? 0.46 : 1),
      )
    }
    c.lineTo(w, ground)
    c.fill()
  }
  const unit = Math.min(w * 1.27, h) * (title ? 1 : 0.6)
  for (let i = 0; i < 3; i++) {
    recording = !title && i === 2
    let col = ['#bd6552', '#994957', '#71374e'][i],
      yy = ground - (2 - i) * unit * 0.034
    for (let x = -unit * 0.06; x < w + unit * 0.1; ) {
      let b = unit * (0.024 + rand() * 0.057),
        H = b * (0.55 + rand() * 0.85)
      town(c, x, yy, b, H, col, '#ffb76580')
      if (rand() > 0.4)
        tower(
          c,
          x,
          yy - H,
          b * (rand() * 0.55 + 0.3),
          col,
          '#ffb96599',
          rand() > 0.7 ? 1 : 0,
        )
      x += b * 0.75
    }
  }
  palace(c, sx + rad * 0.15, ground, rad * 1.57, '#592941', '#ffa55aa6')
  palace(c, w * 0.29, ground, unit * 0.163, '#632e47', '#ffae6491')
  c.fillStyle = gradient(
    c.createLinearGradient(0, ground, 0, h),
    title
      ? ['#da7353', '#874052', '#3a2542', '#181529']
      : ['#d9795b', '#985065', '#53324e', '#30223f', '#17142b', '#110f21'],
  )
  c.fillRect(0, ground, w, h - ground)
  // Reflections disperse away from the sun.
  for (let i = 0; i < 2200; i++) {
    const v = rand(),
      x = rand() * w,
      y = ground + (h - ground) * v
    c.globalAlpha = (1 - v) * rand() * 0.55
    c.fillStyle =
      Math.abs(x - sx) < rad * (0.23 + rand() * 0.86)
        ? '#ffdb77'
        : i % 2
          ? '#ffa55c'
          : '#431636'
    c.fillRect(x, y, rand() * w * 0.048, rand() * 2 + 0.4)
  }
  c.globalAlpha = 1
  mirror(c, w, h, ground, sx, rad, night, title)
  for (let m of [-1, 1]) {
    c.save()
    if (m < 0) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    let n = title ? (mobile ? 0.15 : 0.12) : 0.061
    for (let i = 0; i < 4; i++) {
      let x = i * n * w * 0.61,
        B = n * w,
        Y = ground + i * unit * 0.021
      if (title && m === 1 && i > 1) break
      if (title && m === -1 && i > 1) break
      town(c, x, Y, B, B * 0.56, '#48243d', '#ca664a')
      tower(c, x, Y - B * 0.54, B * 0.5, '#48243d', '#ffba6944')
    }
    c.restore()
  }
  if (title) {
    // A stepped landing with stone inlay
    const X = w * (mobile ? 0.27 : 0.591),
      Y = h * (mobile ? 0.823 : 0.764),
      u = Math.min(h * 0.164, w * 0.221)
    hero = { x: X, y: Y, u }
    c.fillStyle = '#25182f'
    c.fillRect(X - u * 1.34, Y, u * 1.96, h - Y)
    for (let i = 0; i < 12; i++) {
      let y = Y + u * 0.115 * i,
        x = X + u * (0.59 + 0.145 * i)
      c.fillStyle = '#211629'
      c.fillRect(0, y, x, h - y)
      c.fillStyle = '#573042'
      c.fillRect(0, y, x + u * 0.025, u * 0.029)
      c.fillStyle = '#bd6549'
      c.fillRect(0, y, x + u * 0.025, u * 0.009)
    }
    for (let i = 0; i < 3; i++) {
      let x = X - u * (0.92 + 0.316 * i),
        y = Y - u * 0.108 * i
      c.fillStyle = '#25152c'
      c.fillRect(0, y, x, h - y)
      c.fillStyle = '#6e3344'
      c.fillRect(0, y, x, u * 0.025)
    }
    // Foreground title contrast, luminous right edge
    if (!mobile) {
      c.fillStyle = gradient(c.createLinearGradient(0, 0, w * 0.665, 0), [
        '#171225fa',
        '#23172af5',
        '#321b31de',
        '#48213983',
        '#57232d00',
      ])
      c.fillRect(0, 0, w * 0.67, h)
    } else {
      c.fillStyle = gradient(c.createLinearGradient(0, 0, 0, h * 0.59), [
        '#1a142d77',
        '#341a35cd',
        '#4d2138c4',
        '#57232d00',
      ])
      c.fillRect(0, 0, w, h * 0.59)
    }
  } else {
    c.fillStyle = gradient(c.createLinearGradient(0, 0, 0, h), [
      '#17132875',
      '#2c19330f',
      '#30193411',
      '#1a102566',
      '#0e0c1bf2',
    ])
    c.fillRect(0, 0, w, h)
  }
  c.filter = 'none'
  glow(
    c,
    w * 0.55,
    h * 0.48,
    Math.hypot(w, h) * 0.62,
    '#22102c00',
    '#1c142f00',
    '#130f21bb',
  )
  recording = false
  if (teal) {
    c.globalCompositeOperation = 'color'
    c.fillStyle = gradient(c.createLinearGradient(0, 0, 0, h), [
      '#253853',
      '#609fa5',
      '#1d727c',
      '#21405e',
      '#151b34',
    ])
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#04284244'
    c.fillRect(0, 0, w, h)
    glow(c, sx, sy, rad * 2.05, '#fff2c0', '#ffe09a7d', '#f9af8200')
    c.fillStyle = '#fff0be'
    dot(c, sx, sy, rad * 0.94)
  }
  if (night) {
    c.globalCompositeOperation = 'color'
    c.fillStyle = gradient(c.createLinearGradient(0, 0, 0, h), [
      '#333696',
      '#3276a0',
      '#1a5181',
      '#1a2046',
    ])
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#12164948'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#d5fbff'
    dot(c, sx, sy, rad * 0.87)
    c.fillStyle = '#a4daed'
    for (let i = 0; i < 18; i++) {
      const a = rand() * TAU,
        r = rand() * rad * 0.72
      c.globalAlpha = 0.36 * rand()
      dot(c, sx + Math.cos(a) * r, sy + Math.sin(a) * r, rad * 0.17 * rand())
    }
    c.globalAlpha = 1
    glow(c, sx, sy, rad * 1.8, '#e2ffffaa', '#65eaff44', '#65eaff00')
    for (let i = 0; i < 115; i++) {
      c.fillStyle = i % 5 ? '#bdf3ff88' : '#ffffff'
      dot(c, rand() * w, rand() * ground * 0.6, rand() * 1.2)
    }
    for (let i = 0; i < 15; i++) {
      c.fillStyle = i % 3 ? '#ffda96bd' : '#fff4ce'
      c.fillRect(
        rand() * w,
        ground * (0.79 + 0.19 * rand()),
        0.8 + rand() * 1.7,
        1 + rand() * 2,
      )
    }
  }
  // Re-establish the skyline in front of the moon.
  if (night || teal) {
    c.save()
    c.beginPath()
    c.rect(0, 0, w, ground)
    c.clip()
    palace(
      c,
      sx + rad * 0.15,
      ground,
      rad * 1.57,
      teal ? '#173541' : '#112e52',
      teal ? '#ffcb83' : '#658eab',
    )
    c.restore()
  }
  if (title) {
    const k = Math.min(w / 1090, h / 714)
    bough(c, w, -9, k * (mobile ? 1.21 : 1))
    if (!mobile) bough(c, 0, -22, k * 0.72, 29, -1)
  }
  // Film grain
  const grain = c.getImageData(0, 0, c.canvas.width, c.canvas.height)
  for (let i = 0; i < grain.data.length; i += 4) {
    const a = (rand() - 0.5) * 10
    for (let j = 0; j < 3; j++) grain.data[i + j] += a
  }
  c.putImageData(grain, 0, 0)
}
export function breeze(t, filled = 0, reduced = false) {
  const c = air
  c.clearRect(0, 0, w, h)
  seed = 51
  if (!title && litWindows.length) {
    lightLevel = reduced ? filled : lightLevel + (filled - lightLevel) * 0.12
    c.save()
    c.fillStyle = '#ffdf92'
    for (let i = 0; i < litWindows.length; i++) {
      const [x, y, b, height] = litWindows[i],
        delay = (i * 0.61803398875) % 1
      if (delay >= lightLevel) continue
      c.globalAlpha =
        Math.min(1, (lightLevel - delay) * 24) *
        (0.84 + 0.12 * Math.sin(t * 2 + i))
      c.fillStyle = '#ffdc7b'
      arch(c, x, y, b, height)
      if (i % 4 === 1) {
        c.fillStyle = '#ffcd7440'
        dot(c, x, y - height * 0.5, b * 2)
        c.fillStyle = '#ffdf8644'
        c.fillRect(x + Math.sin(t + i) * 3, ground + 5 + (i % 35), 2 * b, 1)
      }
    }
    c.restore()
  }
  shimmer(c, w, h, ground, sx, rad, t, title, midnight, lightLevel)
  for (let i = 0; i < 48; i++) {
    const x = rand() * w + Math.sin(t * 0.54 + i) * 11,
      y = (rand() * h + h - ((t * (rand() * 9 + 3)) % h)) % h
    c.fillStyle = 'rgba(255,225,153,' + (0.34 + Math.sin(t + i) * 0.28) + ')'
    dot(c, x, y, rand() * 1.6 + 0.35)
  }
  for (let i = 0; i < 9; i++) {
    let x = sx + rad * (((i * 1.823 + t * 0.055) % 3.2) - 1.7),
      y = sy + rad * (Math.sin(i * 3.67) * 0.35 - 0.38 + Math.sin(t + i) * 0.05)
    let b = rad * (0.024 + (i % 3) * 0.01),
      r = (Math.sin(i + t * 4) + 0.5) * 0.36 * b
    c.strokeStyle = '#351a30'
    c.lineWidth = Math.max(0.8, b * 0.19)
    c.beginPath()
    c.moveTo(x - b, y - r)
    c.quadraticCurveTo(x - b * 0.36, y - r, x, y)
    c.quadraticCurveTo(x + b * 0.36, y - r, x + b, y - r)
    c.stroke()
  }
  if (!title) return
  const { x, y, u } = hero
  c.save()
  c.translate(x, y)
  c.scale(u / 100, u / 100)
  const path = (d, fill) => {
    c.fillStyle = fill
    c.fill(new Path2D(d))
  }
  path('M-8 -35 L-10 -6 -16 0 -4 0 0 -25 6 -1 19 0 12 -6 9 -35Z', '#1c1425')
  path(
    'M-8 -70 Q-13 -62 -12 -52 L-22 -22 Q-2 -14 17 -24 L9 -63 4 -70Z',
    '#25132a',
  )
  path('M1 -68 Q16 -83 5 -90 Q-10 -93 -9 -78 L-6 -65Z', '#1f1323')
  path(
    'M-14 -70 Q-19 -86 1 -97 Q13 -93 12 -83 Q4 -88 -5 -76 L-4 -69Z',
    '#ab2929',
  )
  path('M-6 -75 Q2 -90 12 -83 Q2 -86 -6 -72Z', '#ffb656')
  path('M9 -84 11 -82 10 -76 6 -74 5 -69 2 -68 4 -77Z', '#f59c50')
  path('M-13 -71 L6 -74 9 -66 -4 -56 -20 -31 -12 -58Z', '#cf3828')
  path('M7 -67 11 -64 17 -24 10 -21 11 -31Z', '#ff9c49')
  c.beginPath()
  for (let i = 0; i <= 65; i++) {
    let q = i / 65
    c.lineTo(
      -6 - q * 105,
      -69 + Math.sin(q * 8 - t * 3) * 9 * q - 14 * q + 10 * Math.sin(q * 5),
    )
  }
  for (let i = 65; i >= 0; i--) {
    let q = i / 65
    c.lineTo(
      -6 - q * 105,
      -69 +
        Math.sin(q * 8 - t * 3) * 9 * q -
        14 * q +
        10 * Math.sin(q * 5) +
        10 -
        8 * q,
    )
  }
  c.fillStyle = '#f04420'
  c.fill()
  c.strokeStyle = '#f6a856'
  c.lineWidth = 1.5
  path('M7 -60 Q14 -54 21 -54 L24 -50 Q10 -47 4 -53 Z', '#711e28')
  c.translate(23, -51)
  c.rotate(0.075 * Math.sin(t * 2.2))
  c.beginPath()
  c.arc(0, 4, 3.5, 0, TAU)
  c.stroke()
  path('M-7 10 0 5 7 10 6 25 -6 25 Z', '#561c26')
  path('M-5 11 5 11 4 22 -4 22Z', '#fffab1')
  line(c, 0, 10, 0, 22)
  line(c, -6, 24, 6, 24)
  glow(c, 0, 16, 32, '#ffe583df', '#ff872854', '#fa731200')
  c.restore()
}
