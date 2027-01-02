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
