/** Validate physical elapsed milliseconds without inflating short intervals.
 * This is a numerical contract, not a human physiological calibration.
 */
export function validateElapsedMs(dtMs:number,currentTimeMs=0):number {
  if(!Number.isFinite(dtMs)||dtMs<0||!Number.isFinite(currentTimeMs)||currentTimeMs<0||
    !Number.isFinite(currentTimeMs+dtMs)) throw new Error('Elapsed time must be finite, non-negative and not overflow its owner clock');
  return dtMs;
}
