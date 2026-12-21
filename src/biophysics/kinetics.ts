/** Stable Hill occupancy for non-negative finite signals; no Infinity/Infinity. */
export function hillOccupancy(value: number, halfActivation: number, exponent = 1): number {
  if (!Number.isFinite(value) || value < 0 || !Number.isFinite(halfActivation) || halfActivation <= 0 ||
      !Number.isFinite(exponent) || exponent <= 0) throw new Error('Invalid Hill binding parameters');
  if (value === 0) return 0;
  const logOdds = exponent * (Math.log(value) - Math.log(halfActivation));
  if (logOdds >= 0) return 1 / (1 + Math.exp(-logOdds));
  const odds = Math.exp(logOdds);
  return odds / (1 + odds);
}
