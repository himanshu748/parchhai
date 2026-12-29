// WebP sheets travel inside the offline HTML. Decode once and sample on demand.
export const paintings = {}
export const ready = Promise.allSettled(
  Object.entries(PAINTINGS).map(async ([name, data]) => {
    const img = new Image()
    img.src = 'data:image/webp;base64,' + data
    await img.decode()
    paintings[name] = img
  }),
)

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
