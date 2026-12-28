import {
  VALIDATION_PROFILES,
  runHydrostaticValidationSuite,
  ValidationProfileId,
} from './hydrostaticTestFramework';

function formatSuiteCli() {
  const profileKeys = Object.keys(VALIDATION_PROFILES) as ValidationProfileId[];
  console.log('========================================================================');
  console.log(' ABYSSAL DUAL-BAND 85–400 BAR HYDROSTATIC & IEC 60565-1/2 TEST RUNNER');
  console.log('========================================================================');

  let nominalPassed = false;

  for (const key of profileKeys) {
    const report = runHydrostaticValidationSuite(VALIDATION_PROFILES[key]);
    console.log(`\n[${report.overallVerdict}] ${report.config.profileName} (${report.runId})`);
    console.log(
      `  Cycles: ${report.config.cycles} (${report.config.minPressureBar}-${report.config.maxPressureBar} bar) | OPD: ${report.finalOpdMeters.toFixed(3)} m | FOH Drift: ${report.finalFohDriftDb.toFixed(2)} dB | PZT Drift: ${report.finalPztDriftDb.toFixed(2)} dB | THD: ${report.finalPztHarmonicDistortionDb.toFixed(1)} dB`
    );
    for (const gate of report.gates) {
      console.log(`  Gate ${gate.gateNumber} [${gate.verdict}] ${gate.title}: ${gate.summary}`);
    }
    console.log(`  IEC 60565-1/2 Compliance: ${report.iecCompliant ? 'COMPLIANT' : 'NON-COMPLIANT'}`);
    for (const chk of report.iecChecks) {
      console.log(`    - ${chk.passed ? 'PASS' : 'FAIL'} ${chk.standard} (${chk.clause}): ${chk.measuredValue}`);
    }
    if (key === 'nominal_hybrid_40mpa' && report.overallVerdict === 'KEEP' && report.iecCompliant) {
      nominalPassed = true;
    }
  }

  console.log('\n========================================================================');
  console.log(` Nominal Dual-Band Qualification Status: ${nominalPassed ? 'PASS (KEEP)' : 'FAIL'}`);
  console.log('========================================================================');
  if (!nominalPassed) {
    process.exitCode = 1;
  }
}

formatSuiteCli();
