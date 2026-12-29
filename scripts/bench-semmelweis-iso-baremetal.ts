import fs from 'node:fs';
import path from 'node:path';
import { runSemmelweisIsoBareMetalBenchmark } from '../lib/semmelweisIsoEngine';

const out = runSemmelweisIsoBareMetalBenchmark();
const docsDir = path.resolve(process.cwd(), 'docs');
fs.mkdirSync(docsDir, { recursive: true });
const outPath = path.join(docsDir, 'semmelweis_iso_baremetal_proof.json');
fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n', 'utf8');

console.log('=== VEKLOM SEMMELWEIS-ISO BARE-METAL BENCHMARK ===');
console.log(`ALL_PASSED=${out.allPassed} | RFC8785_SHA256=${out.rfc8785Sha256}`);
console.log(`ISO-05 SharedGrid vs JSON: ${out.iso05.fixedGridMs}ms vs ${out.iso05.jsonMarshalMs}ms (${out.iso05.speedupFactor}x faster)`);
console.log(`ISO-06 Hopfield Orthogonal: s1=${out.iso06Orthogonal.stage1SlipRate} -> s2=${out.iso06Orthogonal.twoStageSlipRate} (${out.iso06Orthogonal.reductionFactor}x reduction, ${out.iso06Orthogonal.verdict})`);
console.log(`ISO-06 Hopfield Correlated Falsifier: ${out.iso06CorrelatedFalsify.verdict}`);
console.log(`ISO-07 Stigmergy vs Static Drift: ${out.iso07.stigmergyAccuracyPct}% vs ${out.iso07.staticMemoryAccuracyPct}% (FP retire=${out.iso07.retirementFpTriggered}, Age retire=${out.iso07.retirementAgeTriggered})`);
console.log(`ISO-08 4-Plane vs Monolithic Availability: ${out.iso08.decoupledAvailabilityPct}% vs ${out.iso08.monolithicAvailabilityPct}%`);
console.log(`ISO-09 Landauer Execute-Once vs 5-Node Redundant: ${out.iso09.executeOnceMs}ms vs ${out.iso09.redundantMs}ms (${out.iso09.speedupFactor}x faster, 258B, tamperDetected=${out.iso09.tamperDetected})`);
console.log(`WROTE: ${outPath}`);
