import {
  runGovernedEkfStep,
  runGovernedFalsification,
  runGovernedHydrostaticCheck,
  runGovernedMvdrQ16,
} from './abyssalSubseaBridge';

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    process.exit(1);
  }
  console.log(`PASS: ${msg}`);
}

const SESSION = 'VEKLOM-SUBSEA-SESSION-001';

// 1. EKF step allowed outside quiet corridor
const ekfOk = runGovernedEkfStep({
  sessionId: SESSION,
  steps: 40,
  crossCurrentMps: 0.85,
  baseDepthOffsetBar: 67,
  physicsGating: true,
  bioMode: 'mode1_transient',
});
assert(
  ekfOk.decisionType === 'allow' && /^[a-f0-9]{64}$/.test(ekfOk.receiptDigestSha256),
  `EKF step allowed & SHA-256 sealed (${ekfOk.payload.statusCode}, 1σ=${ekfOk.payload.ekfSigmaM} m)`
);

// 2. Quiet-corridor policy refusal blocks active 65 kHz sonar & forces Mode 1
const ekfBlocked = runGovernedEkfStep({
  sessionId: SESSION,
  steps: 10,
  crossCurrentMps: 0.85,
  baseDepthOffsetBar: 67,
  physicsGating: true,
  bioMode: 'mode2_resident',
  inCetaceanQuietCorridor: true,
  sonarFreqKhz: 65,
  sourceLevelDbRe1uPa: 205,
});
assert(
  ekfBlocked.decisionType === 'policy_refusal' &&
    ekfBlocked.payload.policyDecision.enforcedMode === 'mode1_transient',
  'Quiet-corridor policy refused active 65 kHz sonar & locked Mode 1'
);

// 3. Exact Q16.16 MVDR beamformer
const mvdr = runGovernedMvdrQ16({
  sessionId: SESSION,
  targetDeg: 18,
  jammerDeg: -32,
});
assert(
  mvdr.decisionType === 'allow' &&
    mvdr.payload.distortionlessError < 1e-3 &&
    mvdr.payload.jammerNullDepthDb <= -28,
  `Q16.16 MVDR verified (err=${mvdr.payload.distortionlessError.toExponential(2)}, null=${mvdr.payload.jammerNullDepthDb} dB)`
);

// 4. 12-probe adversarial falsification suite
const fals = runGovernedFalsification(SESSION);
assert(
  fals.decisionType === 'allow' &&
    fals.payload.passedProbes === 12 &&
    fals.payload.trappedMutations === 12 &&
    fals.payload.twoSeedZeroDrift,
  `Falsification 12/12 PASS+TRAPPED, zero drift (0x${fals.payload.seedADigest})`
);

// 5. Hydrostatic 85-400 bar & IEC 60565-1/2 check
const hydroKeep = runGovernedHydrostaticCheck({
  sessionId: SESSION,
  profileId: 'nominal_hybrid_40mpa',
});
const hydroKill = runGovernedHydrostaticCheck({
  sessionId: SESSION,
  profileId: 'unsealed_photonic_92bar',
});
assert(
  hydroKeep.decisionType === 'allow' &&
    hydroKeep.payload.overallVerdict === 'KEEP' &&
    hydroKeep.payload.iecCompliant,
  'Hydrostatic nominal 400 bar KEEP + IEC compliant'
);
assert(
  hydroKill.decisionType === 'policy_refusal' &&
    hydroKill.payload.overallVerdict === 'KILL',
  'Hydrostatic unsealed photonic 92 bar refused (KILL)'
);

console.log('\nTANDEM BRIDGE VERIFICATION: 100% PASS');
