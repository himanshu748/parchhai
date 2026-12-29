import { external } from './resources.js'
export const paintings = {}
const requests = new Map()
export function ensurePainting(name) {
  if (requests.has(name)) return requests.get(name)
  const source = PAINTINGS[name]
  const img = new Image()
  img.decoding = 'async'
  img.fetchPriority = name === 'sisters' ? 'high' : 'auto'
  const fallback = external(source) ? source : 'data:image/webp;base64,' + source
  const compact = name === 'sisters' && PAINTINGS.compactCover
  img.src = compact || fallback
  const task = img
    .decode()
    .catch((error) => {
      if (!compact) throw error
      img.src = fallback
      return img.decode()
    })
    .then(() => {
      paintings[name] = img
      return img
    })
    .catch(() => {
      requests.delete(name)
      console.warn('Artwork unavailable', name)
    })
  requests.set(name, task)
  return task
}
export const ready = external(PAINTINGS.sisters)
  ? null
  : Promise.all(Object.keys(PAINTINGS).map(ensurePainting))

// Three pixels of inset keep adjacent paintings out of the interpolated edge.
export function plate(c, i, x, y, width, height) {
  const a = paintings.pages
  if (!a) return
  c.drawImage(a, (i % 4) * 384 + 3, (i >> 2) * 256 + 3, 378, 250, x, y, width, height)
}

export function vista(c, act, x, y, width, height) {
  const a = paintings.horizons
  if (!a) return
  const row = [0, 311, 622, 934, 1246]
  const span = row[act + 1] - row[act] - 6
  const sourceWidth = Math.min(1263, (span * width) / height)
  c.drawImage(
    a,
    (1263 - sourceWidth) / 2,
    row[act] + 3,
    sourceWidth,
    span,
    x,
    y,
    width,
    height,
  )
}
