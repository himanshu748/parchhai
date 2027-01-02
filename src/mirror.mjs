// Use frame intervals from the live lens only. Deliberately paused or
// stepped replays never influence the quality of a subsequent crossing.
export function reflectionBudget() {
  let delayed = 0,
    smooth = 0,
    lastLimited,
    reused = false,
    last = -Infinity
  return {
    update(seconds, live) {
      if (!live) {
        delayed = smooth = 0
        return
      }
      if (seconds <= 0 || seconds > 0.25) return
      if (seconds > 0.052) {
        delayed = Math.min(5, delayed + 1)
        smooth = 0
      } else if (seconds < 0.036 && ++smooth >= 30) {
        delayed = 0
        smooth = 0
      }
    },
    get limited() {
      return delayed >= 4
    },
    refresh(t, changed) {
      // Low-frequency breathing can share an idle sample. Even on a very
      // slow device, reuse once before refreshing. Changes still draw now.
      const interval = this.limited ? 0.19 : 0.098
      if (
        changed ||
        this.limited !== lastLimited ||
        t < last ||
        (reused && t - last >= interval)
      ) {
        reused = false
        lastLimited = this.limited
        last = t
        return true
      }
      reused = true
      return false
    },
  }
}

// Lower the reflection pass's pixel budget only after sustained slow live
// gameplay. Keep the portrait/landscape aspect and the main scene untouched.
export function reflectionSize(aspect, limited) {
  const long = limited ? 320 : 480
  const short = limited ? 180 : 270
  return aspect < 1 ? [short, long] : [long, short]
}
