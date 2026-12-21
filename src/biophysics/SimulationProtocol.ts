/** Bounded, event-aligned integration intervals shared by diagnostic runners. */
export function* simulationIntervals(durationMs: number, dtMs: number, boundaries: number[] = []) {
  if (!Number.isFinite(durationMs) || durationMs <= 0 || durationMs > 5000 ||
      !Number.isFinite(dtMs) || dtMs <= 0 || dtMs > 1 || durationMs / dtMs > 20000) {
    throw new Error('Simulation requires finite positive duration/dt, dt <= 1 ms and at most 20000 samples');
  }
  const events = [...new Set([0, ...boundaries.filter(t => t > 0 && t < durationMs), durationMs])].sort((a, b) => a - b);
  for (let b = 1; b < events.length; b++) {
    const from = events[b - 1], to = events[b];
    let start = from;
    for (let i = 1; start < to; i++) {
      const end = Math.min(to, from + i * dtMs);
      yield { start, end, dt: end - start };
      start = end;
    }
  }
}

export function finiteStimulus(amplitude: number, pulseMs: number, maxPulseMs: number): void {
  if (!Number.isFinite(amplitude) || !Number.isFinite(pulseMs) || pulseMs < 0 || pulseMs > maxPulseMs) {
    throw new Error('Stimulus requires finite amplitude and bounded non-negative duration');
  }
}
