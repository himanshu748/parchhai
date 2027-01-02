import * as T from 'three'

// Bake two signed hem poses once. The same two GPU weights animate the body
// and its projected silhouette. The original Meshy model stays untouched for
// the waiting Keeper and for the gallery.
export function prepareStride(keeper, shadow) {
  const geometry = (keeper.geometry = keeper.geometry.clone())
  const p = geometry.getAttribute('position')
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = [-1, 1].map((sign) => {
    const delta = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      const height = p.getY(i)
      if (height > 0.54) continue
      // The shoes alternate. Fabric above the ankle bends continuously
      // across the centre seam rather than splitting into rigid halves.
      const falloff = 1 - height / 0.54
      const side = Math.tanh(-p.getX(i) * (height < 0.11 ? 36 : 7))
      const swing = sign * falloff * side
      delta[3 * i + 1] = Math.max(0, swing) * 0.063
      delta[3 * i + 2] = swing * 0.155
    }
    return new T.BufferAttribute(delta, 3)
  })
  // Lift the trailing side of the embroidered veil independently of
  // the feet. Keep the hands, lamp, and the face clear of the wind.
  const wind = new Float32Array(p.count * 3)
  const offer = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const cloth =
      T.MathUtils.smoothstep(-z, 0.04, 0.24) *
      T.MathUtils.smoothstep(y, 0.09, 0.37) *
      (1 - T.MathUtils.smoothstep(y, 0.46, 1.34))
    // Raise the lamp toward the gate. Ease from the elbows and leave
    // the face, the back of the veil and the skirt below the waist alone.
    const hands =
      T.MathUtils.smoothstep(0.05, 0.18, z) *
      T.MathUtils.smoothstep(0.65, 0.85, y) *
      (1 - T.MathUtils.smoothstep(1.14, 1.26, y))
    offer[3 * i + 1] = 0.069 * hands
    wind[3 * i] = 0.1 * cloth
    wind[3 * i + 1] = 0.041 * cloth
    wind[3 * i + 2] = -0.092 * cloth * (1 + 0.38 * Math.sin(x * 15 + y * 8))
  }
  geometry.morphAttributes.position.push(
    new T.BufferAttribute(wind, 3),
    new T.BufferAttribute(offer, 3),
  )
  keeper.updateMorphTargets()
  shadow.geometry = geometry
  shadow.updateMorphTargets()
  shadow.morphTargetInfluences = keeper.morphTargetInfluences
}
export function stride(keeper, phase, time = 0) {
  const beat = Math.sin(phase * 6 * Math.PI) * Math.sin(Math.PI * phase)
  keeper.morphTargetInfluences[2] = time
    ? 0.31 +
      0.14 * Math.sin(2 * time) +
      0.1 * Math.cos(4.2 * time) +
      0.44 * Math.sin(phase * Math.PI)
    : 0
  keeper.morphTargetInfluences[3] = time
    ? 0.37 + 0.26 * Math.sin(time * 1.8) + 0.36 * Math.sin(phase * Math.PI)
    : 0
  keeper.morphTargetInfluences[0] = Math.max(0, -beat)
  keeper.morphTargetInfluences[1] = Math.max(0, beat)
}
