// Counts curls from accelerometer samples that include gravity.
//
// The first second, with the arm hanging still, sets the starting direction of
// gravity. A curl tilts the phone away from it, so a rep is one trip past `up`
// degrees and back under `down` degrees. How the phone is held doesn't matter.
export function createRepCounter({ up = 65, down = 35, settleMs = 1000, minRepMs = 600, smoothMs = 120 } = {}) {
  let start = null, sum = [0, 0, 0], g = null, first = null, last = null;
  let raised = false, lastRep = -Infinity, reps = 0, angle = 0;

  return {
    // t in milliseconds; x, y, z in any consistent unit.
    add(t, x, y, z) {
      if (![t, x, y, z].every(Number.isFinite)) return this.state();
      if (first === null) { first = last = t; g = [x, y, z]; }
      const k = 1 - Math.exp(-Math.max(0, t - last) / smoothMs);
      last = t;
      g = [x, y, z].map((v, i) => g[i] + (v - g[i]) * k);

      if (!start) {
        sum = [x, y, z].map((v, i) => sum[i] + v);
        if (t - first >= settleMs) start = sum;
        return this.state();
      }

      const dot = g.reduce((s, v, i) => s + v * start[i], 0);
      const size = Math.hypot(...g) * Math.hypot(...start);
      if (size) angle = Math.acos(Math.min(1, Math.max(-1, dot / size))) * 180 / Math.PI;

      if (!raised && angle > up) raised = true;
      else if (raised && angle < down) {
        raised = false;
        if (t - lastRep >= minRepMs) { reps++; lastRep = t; }
      }
      return this.state();
    },
    state: () => ({ reps, angle, ready: start !== null })
  };
}
