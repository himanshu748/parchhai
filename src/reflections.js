// A second, low-resolution water plane. Sample the same positions as the
// camera and draw broken bands of light below each court. No GPU readback.
export function reflections(canvas) {
  const c = canvas.getContext('2d')
  let last = -Infinity,
    lastLength = -1,
    trail,
    width,
    height
  return (cells, route, project, t, reduced, hidden = false) => {
    if (hidden) {
      if (trail) c.clearRect(0, 0, innerWidth, innerHeight)
      trail = null
      return
    }
    const resized = width !== innerWidth || height !== innerHeight
    if (
      !resized &&
      trail === route &&
      route.length === lastLength &&
      t >= last &&
      (reduced || t - last < 1 / 24)
    )
      return
    if (resized) {
      width = innerWidth
      height = innerHeight
      const ratio = Math.min(1, 1500 / width)
      canvas.width = width * ratio
      canvas.height = height * ratio
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    trail = route
    lastLength = route.length
    last = t
    c.clearRect(0, 0, width, height)
    const standing = route.slice(-cells.players)
    for (const p of cells) {
      if (p.kind !== 'G' && route.includes(p) && !standing.includes(p)) continue
      const [x, y, u] = project(p)
      const gate = p.kind === 'G'
      const blue = cells.players === 2 && standing.indexOf(p) === 1 - (route.length % 2)
      const cool = blue || p.kind === 'x'
      const at = y + u * (gate ? 1.33 : 0.94)
      const phase = t * 1.8 + 1.7 * p.id
      c.save()
      c.translate(x, at)
      c.scale(u, u)
      const shade = c.createRadialGradient(0, 0, 0.18, 0, 0, 1.5)
      shade.addColorStop(0, '#0b1224bf')
      shade.addColorStop(1, '#06122900')
      c.scale(1, 0.39)
      c.fillStyle = shade
      c.fillRect(-1.5, -1.5, 3, 3)
      c.scale(1, 1 / 0.39)
      c.lineWidth = 0.024
      c.strokeStyle = cool ? '#9defff' : '#ffc174'
      for (let i = 0; i < 2; i++) {
        const q = 0.5 + 0.5 * Math.sin(phase + i * 2)
        c.globalAlpha = 0.23 + 0.23 * q
        c.beginPath()
        c.ellipse(
          0,
          -0.17,
          1.08 + 0.18 * i + 0.09 * q,
          0.39 + 0.07 * i,
          0,
          i * 0.65,
          Math.PI - 0.65 + i * 0.65,
        )
        c.stroke()
      }
      c.globalCompositeOperation = 'lighter'
      for (let j = 0; j < 19; j++) {
        const q = j / 19,
          k = phase + j * 11.1
        const w = (1 - q) * (0.24 + 0.45 * Math.sin(k) ** 2)
        const shimmer = Math.sin(k * 1.4)
        c.fillStyle = cool ? (j % 3 ? '#419eda' : '#82ffff') : j % 3 ? '#e76425' : '#ffe8a2'
        c.globalAlpha = (1 - q) * (0.26 + 0.12 * shimmer)
        c.fillRect(
          0.25 * shimmer - w / 2,
          0.025 + q * (gate ? 1.86 : 1.25),
          w,
          0.026 + 0.035 * Math.cos(k) ** 2,
        )
      }
      c.restore()
    }
  }
}
