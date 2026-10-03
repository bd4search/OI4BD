import { verifyCellularSubstrate } from './tests/cellularSubstrateVerification';

const report = verifyCellularSubstrate();

for (const check of report.checks) {
  const prefix = check.passed ? 'PASS' : 'FAIL';
  console.log(`[${prefix}] ${check.name}: ${check.actual}`);
}

if (!report.passed) {
  process.exitCode = 1;
}
