// A portrait lens has much less horizontal room than a landscape replay.
// Widen only the interactive portrait shot, with a smooth transition around
// square layouts. Keep the cinematic replay framing unchanged.
export function lensFraming(aspect, interactive, time, lateral = 0, depth = 0) {
  const portrait = interactive ? Math.max(0, Math.min(1, (0.85 - aspect) / 0.4)) : 0
  const distance = interactive
    ? Math.max(9.4, (3.94 + 1.36 * portrait) / aspect)
    : Math.max(5.9 + 0.63 * Math.cos(time * 0.86), 4.93 / aspect)
  // Limit screen-space lead on stretches. The Keeper must remain in shot
  // even when the full diagonal bridge cannot fit in portrait.
  // Reserve a quarter of the half-frame for the silhouette. When the
  // destination is farther away, leading it brings the camera closer.
  const margin = 0.75 * Math.tan(Math.PI / 10) * aspect
  const limit =
    (distance * margin) / Math.max(0.01, Math.abs(lateral) + margin * Math.max(0, depth))
  const lead = interactive
    ? Math.min(0.38 + 0.05 * portrait, limit)
    : Math.min(0.24, 0.15 / aspect)
  return { lead, distance }
}

// Both legs in First Light share the same bearing. Carry the lens through
// a fast second tap instead of resetting the landing to a fresh close-up.
function smooth(value, low, high) {
  const u = Math.max(0, Math.min(1, (value - low) / (high - low)))
  return u * u * (3 - 2 * u)
}
export function firstLightFraming(aspect, age, { phase, end, reduced }, orbitYaw) {
  const portrait = 1 - smooth(aspect, 0.51, 1.13)
  const settle = reduced ? 0 : 1 - (1 - phase) * smooth(age, 0.35, 1)
  const yaw = orbitYaw - 0.17 - 0.382 * portrait - 0.08 * settle
  const distance = Math.max(6.88 + 0.76 * portrait, 3.1 / aspect) + 2.42 * settle
  // Use the actual orbit so a sideways view on a narrow phone keeps
  // room for the veil on either side of the bridge.
  const side = Math.abs(Math.cos(yaw) + Math.sin(yaw))
  const depth = Math.abs(Math.cos(yaw) - Math.sin(yaw))
  const margin = 0.68 * aspect * Math.tan(Math.PI / 10)
  const cap = (distance * margin) / (side + depth * margin)
  const lead = 0.3724 + 0.0226 * portrait
  const travel = 3 * (lead * (end ? 0 : 1 - settle) - 0.3 * settle)
  const trail = Math.min(cap, Math.max(-cap, travel))
  return { yaw, distance, trail, settle }
}
