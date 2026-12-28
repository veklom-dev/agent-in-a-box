import { runCompleteFalsificationAudit } from '../lib/falsificationEngine';

const report = runCompleteFalsificationAudit();

console.log('========================================================================');
console.log(' DUAL-BAND SUBSEA EXACT MATH & 3-ROUND ADVERSARIAL FALSIFICATION AUDIT');
console.log('========================================================================');
console.log(
  `Probes Passed: ${report.passedProbes}/${report.totalProbes} | Mutations Trapped: ${report.trappedMutations}/${report.totalProbes} | Two-Seed Drift: ${report.twoSeedZeroDrift ? '0.000000 (EXACT)' : 'DRIFT DETECTED'}`
);
console.log(
  `Seed A Digest: 0x${report.seedADigest} | Seed B Digest: 0x${report.seedBDigest} | Elapsed: ${report.elapsedMs} ms\n`
);

for (const probe of report.probes) {
  const status = probe.passed && probe.mutationTrapped ? 'PASS+TRAPPED' : 'FAIL';
  console.log(`[${status}] ${probe.id} (${probe.round}) — ${probe.title}`);
  console.log(`  Eq      : ${probe.equation}`);
  console.log(`  Nominal : ${probe.nominalMeasured}`);
  console.log(`  Mutated : ${probe.adversarialMutation}`);
}

console.log('\n========================================================================');
const allOk =
  report.passedProbes === report.totalProbes &&
  report.trappedMutations === report.totalProbes &&
  report.twoSeedZeroDrift;
console.log(` FINAL FALSIFICATION VERDICT: ${allOk ? '100% VERIFIED & FALSIFIED (ZERO DRIFT)' : 'FAILED'}`);
console.log('========================================================================');

if (!allOk) {
  process.exitCode = 1;
}
