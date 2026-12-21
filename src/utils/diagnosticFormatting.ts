/** Missing observations are not zero, estimated arrivals, or a successful result. */
export function formatDiagnosticMetric(value: number | null, digits = 2, suffix = ''): string {
  return value !== null && Number.isFinite(value) ? value.toFixed(digits) + suffix : 'পরিমাপ হয়নি';
}
