// Use frame intervals from the live lens only. Deliberately paused or
// stepped replays never influence the quality of a subsequent crossing.
export function reflectionBudget() {
  let delayed = 0,
    smooth = 0,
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
      if (changed || t < last || !this.limited || t - last >= 0.11) {
        last = t
        return true
      }
      return false
    },
  }
}
