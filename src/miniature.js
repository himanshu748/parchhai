// A small CPU renderer for the original GLBs when WebGL is unavailable.
// Read the albedo once. Use barycentric interpolation and a depth buffer,
// then blit the resulting transparent layers onto the illustrated lake.
const textures = new WeakMap()
function pixels(map) {
  const img = map.image
  if (!textures.has(img)) {
    const layer = document.createElement('canvas')
    layer.width = img.width
    layer.height = img.height
    const c = layer.getContext('2d', { willReadFrequently: true })
    c.drawImage(img, 0, 0)
    textures.set(img, c.getImageData(0, 0, img.width, img.height))
  }
  return textures.get(img)
}
export function miniature(model, yaw, size, finish = 0, blue = false) {
  const { geometry: g, material } = model
  const { position: p, uv, normal } = g.attributes
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  const tex = pixels(material.map)
  const image = c.createImageData(size, size),
    data = image.data
  const depth = new Float32Array(size * size).fill(-Infinity)
  const cs = Math.cos(yaw),
    sn = Math.sin(yaw)
  if (!g.boundingBox) g.computeBoundingBox()
  const box = g.boundingBox,
    scale = (size * 0.81) / (box.max.y - box.min.y)
  const x = new Float32Array(p.count),
    y = x.slice(),
    z = x.slice(),
    shade = x.slice()
  for (let i = 0; i < p.count; i++) {
    x[i] = size * 0.5 + scale * (p.getX(i) * cs + p.getZ(i) * sn)
    y[i] = size * 0.904 - scale * (p.getY(i) - box.min.y)
    z[i] = p.getZ(i) * cs - p.getX(i) * sn
    const nx = normal.getX(i) * cs + normal.getZ(i) * sn,
      nz = normal.getZ(i) * cs - normal.getX(i) * sn
    shade[i] =
      0.63 +
      0.63 * Math.max(0, 0.62 * normal.getY(i) + 0.61 * nz - 0.46 * nx) +
      0.24 * Math.max(0, nx)
  }
  const indices = g.index?.array
  const n = indices?.length ?? p.count
  for (let i = 0; i < n; i += 3) {
    const a = indices ? indices[i] : i,
      b = indices ? indices[i + 1] : i + 1,
      d = indices ? indices[i + 2] : i + 2
    const ux = x[b] - x[a],
      uy = y[b] - y[a],
      vx = x[d] - x[a],
      vy = y[d] - y[a],
      det = ux * vy - uy * vx
    if (Math.abs(det) < 1e-7) continue
    const i0 = Math.max(0, Math.ceil(Math.min(x[a], x[b], x[d]))),
      i1 = Math.min(size - 1, Math.max(x[a], x[b], x[d]))
    const j0 = Math.max(0, Math.ceil(Math.min(y[a], y[b], y[d]))),
      j1 = Math.min(size - 1, Math.max(y[a], y[b], y[d]))
    for (let j = j0; j <= j1; j++)
      for (let k = i0; k <= i1; k++) {
        const s = ((k - x[a]) * vy - (j - y[a]) * vx) / det,
          t = (ux * (j - y[a]) - uy * (k - x[a])) / det,
          r = 1 - s - t
        if (Math.min(r, s, t) < -1e-6) continue
        const ix = j * size + k,
          w = r * z[a] + s * z[b] + t * z[d]
        if (w <= depth[ix]) continue
        depth[ix] = w
        const u = r * uv.getX(a) + s * uv.getX(b) + t * uv.getX(d),
          v = r * uv.getY(a) + s * uv.getY(b) + t * uv.getY(d)
        const tx =
          4 *
          (Math.floor((v - Math.floor(v)) * tex.height) * tex.width +
            Math.floor((u - Math.floor(u)) * tex.width))
        const k0 = ix * 4,
          l = r * shade[a] + s * shade[b] + t * shade[d]
        if (finish === 2) {
          const wire = Math.min(r, s, t) < 0.085
          data[k0] = wire ? 255 : 64
          data[k0 + 1] = wire ? 199 : 34
          data[k0 + 2] = wire ? 112 : 47
        } else {
          data[k0] = l * (finish ? 255 : blue ? tex.data[tx + 2] * 0.7 : tex.data[tx])
          data[k0 + 1] = l * (finish ? 218 : tex.data[tx + 1] * (blue ? 1.25 : 1))
          data[k0 + 2] = l * (finish ? 176 : blue ? tex.data[tx] * 1.45 : tex.data[tx + 2])
        }
        data[k0 + 3] = 255
      }
  }
  c.putImageData(image, 0, 0)
  return canvas
}
