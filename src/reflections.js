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
      // A lamp that sank with its court floats back to the surface. Its
      // wake remembers the sister who left it. Undo removes that light.
      const index = route.indexOf(p)
      if (p.kind !== 'G' && index >= 0 && !standing.includes(p)) {
        const [x, y, u] = project(p)
        const cool = cells.players === 2 && index % 2
        const bob = (reduced ? 0 : Math.sin(t * 2 + p.id)) * 0.034 * u
        const phase = t * 1.45 + index * 2.17
        c.save()
        c.translate(x + u * 0.13 * Math.sin(phase * 0.7), y + u * 0.53 + bob)
        c.scale(u, u)
        c.lineWidth = 0.021
        for (let i = 0; i < 2; i++) {
          const f = reduced ? 0.27 + i * 0.4 : (t * 0.53 + i * 0.5 + index * 0.12) % 1
          c.strokeStyle = cool ? '#8fdffb' : '#ffd398'
          c.globalAlpha = (1 - f) * 0.4
          c.beginPath()
          c.ellipse(0, 0, 0.2 + 0.64 * f, 0.06 + 0.19 * f, 0, 0, Math.PI * 2)
          c.stroke()
        }
        c.globalAlpha = 0.85
        const lamp = c.createRadialGradient(0, -0.11, 0, 0, -0.11, 0.39)
        lamp.addColorStop(0, cool ? '#9ce6ff' : '#ffe895')
        lamp.addColorStop(0.32, cool ? '#53bff668' : '#ff772785')
        lamp.addColorStop(1, '#340c2700')
        c.fillStyle = lamp
        c.fillRect(-0.39, -0.5, 0.78, 0.78)
        c.fillStyle = cool ? '#5ab2d0' : '#d76938'
        c.beginPath()
        c.ellipse(0, -0.018, 0.16, 0.052, 0, 0, Math.PI)
        c.fill()
        c.fillStyle = cool ? '#deffff' : '#fff2ba'
        c.beginPath()
        c.moveTo(0, -0.22 + 0.028 * Math.sin(phase * 6))
        c.quadraticCurveTo(0.11, -0.04, 0, -0.04)
        c.quadraticCurveTo(-0.11, -0.04, 0, -0.22 + 0.028 * Math.sin(phase * 6))
        c.fill()
        for (let j = 1; j < 6; j++) {
          c.globalAlpha = (6 - j) * 0.093
          c.fillRect(0.05 * Math.cos(phase * 3 + j) - 0.065, 0.068 * j, 0.13, 0.022)
        }
        c.restore()
        continue
      }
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
