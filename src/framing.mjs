// A portrait lens has much less horizontal room than a landscape replay.
// Widen only the interactive portrait shot, with a smooth transition around
// square layouts. Keep the cinematic replay framing unchanged.
export function lensFraming(aspect, interactive, time) {
  const portrait = interactive ? Math.max(0, Math.min(1, (0.85 - aspect) / 0.4)) : 0
  return {
    lead: Math.min(0.24, 0.15 / aspect) + 0.19 * portrait,
    distance: Math.max(
      interactive ? 6.45 : 5.9 + 0.63 * Math.cos(time * 0.86),
      ((interactive ? 3.94 : 4.93) + 1.36 * portrait) / aspect,
    ),
  }
}
