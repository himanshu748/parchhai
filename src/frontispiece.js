import { dice } from './lake.js'
import { paintings } from './paintings.js'

let grain
export function cover(c, w, h) {
  const portrait = w <= h
  const art = paintings.sisters
  if (!art) return null
  const field = '#092f32'
  c.fillStyle = field
  c.fillRect(0, 0, w, h)
  const height = portrait ? Math.max(0.62 * h, w * 0.89) : Math.max(h, w * 0.85)
  const width = (height * 2) / 3
  const cropW = portrait ? w : Math.max(width, w * 0.51)
  const cropH = portrait ? Math.min(w * 1.5, h * 0.71) : Math.min(cropW * 1.5, h * 1.36)
  const left = w - cropW
  const top = portrait ? h * 0.44 - cropH * 0.5 : (h - cropH) * 0.5
  c.drawImage(art, left, top, cropW, cropH)
  const gradient = portrait
    ? c.createLinearGradient(0, top, 0, top + cropH)
    : c.createLinearGradient(left, 0, w, 0)
  if (portrait) {
    for (const [offset, color] of [
      [0, field],
      [0.16, field + '2d'],
      [0.36, field + '00'],
      [0.65, field + '00'],
      [0.87, field + 'a7'],
      [1, field],
    ])
      gradient.addColorStop(offset, color)
  } else {
    gradient.addColorStop(0, field)
    gradient.addColorStop(0.18, field + '00')
  }
  c.fillStyle = gradient
  c.fillRect(left - 1, top - 1, cropW + 2, cropH + 2)
  const r = dice(742)
  const vignette = c.createRadialGradient(
    w * (portrait ? 0.5 : 0.26),
    h * (portrait ? 0.5 : 0.45),
    h * 0.11,
    w * 0.39,
    h * 0.47,
    Math.max(w * 0.75, h * 0.68),
  )
  vignette.addColorStop(0, '#003d4300')
  vignette.addColorStop(1, '#03151b97')
  c.fillStyle = vignette
  c.fillRect(0, 0, w, h)
  // The same ink grain can tile across the cover without thousands of canvas calls.
  if (!grain) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 192
    const ink = tile.getContext('2d')
    ink.fillStyle = '#e9bf73'
    for (let i = 0; i < 4096; i++) {
      ink.globalAlpha = r() * 0.11
      ink.fillRect(r() * 192, r() * 192, 1 + r() * 0.7, 1)
    }
    grain = tile
  }
  c.fillStyle = c.createPattern(grain, 'repeat')
  c.fillRect(0, 0, w, h)
  return {
    x: left + cropW * 0.254,
    y: top + cropH * 0.46,
    size: cropH * 0.055,
    waterX: left + cropW * 0.254,
    waterY: top + cropH * 0.508,
    waterW: cropW * 0.125,
    depth: cropH * 0.105,
  }
}
