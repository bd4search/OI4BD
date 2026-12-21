/** RAF timestamps may precede performance.now() measured during effect setup. */
export function animationDelta(previous: number | null, current: number, speed: number): number {
  if (previous === null || !Number.isFinite(previous) || !Number.isFinite(current) || !Number.isFinite(speed) || speed <= 0) return 0;
  return Math.min(50, Math.max(0, current - previous)) * Math.min(speed, 100);
}
