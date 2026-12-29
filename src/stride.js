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
  keeper.updateMorphTargets()
  shadow.geometry = geometry
  shadow.updateMorphTargets()
  shadow.morphTargetInfluences = keeper.morphTargetInfluences
}
export function stride(keeper, phase) {
  const beat = Math.sin(phase * 6 * Math.PI) * Math.sin(Math.PI * phase)
  keeper.morphTargetInfluences[0] = Math.max(0, -beat)
  keeper.morphTargetInfluences[1] = Math.max(0, beat)
}
