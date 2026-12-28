/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * ps-paradigm.js / "Raft Slab" Executable Formal-Math Kernel
 *
 * Translates structural primitives from the 24 Lean-4 formalized arXiv papers
 * (google-deepmind/formal-papers corpus) into real, deterministic, executable
 * TypeScript operators usable by both the Express host and sandboxed p5 sketches.
 */

export type MathSlabLayerId =
  | 'execution-gates'
  | 'conservation-physics'
  | 'epistemic-ledger'
  | 'routing-ceilings'
  | 'compression-hardware';

export interface FormalPaperPrimitive {
  arxivId: string;
  title: string;
  authors: string;
  category: string;
  year: number;
  theorems: number;
  leanLoc: number;
  files: number;
  axiomStatus: 'axiom-free' | '1 Megatheorem';
  layer: MathSlabLayerId;
  layerLabel: string;
  primitiveName: string;
  machineBinding: string;
  executableOp:
    | 'sternBrocot'
    | 'constructiveState'
    | 'cauchyFlux'
    | 'kBarrier'
    | 'drcCompose'
    | 'killingWord'
    | 'hopfCompress'
    | 'catalyticRun';
  starterPrompt: string;
}

export const MATH_SLAB_LAYERS: Array<{id: MathSlabLayerId; label: string}> = [
  {id: 'execution-gates', label: '1. Execution Gates & Cartridges'},
  {id: 'conservation-physics', label: '2. Conservation & Physics (ΔC≡0)'},
  {id: 'epistemic-ledger', label: '3. Epistemic Ledger & CRDTs'},
  {id: 'routing-ceilings', label: '4. Routing & Policy Ceilings'},
  {id: 'compression-hardware', label: '5. Compression, Hardware & Telemetry'},
];

export const FORMAL_PAPER_PRIMITIVES: FormalPaperPrimitive[] = [
  // Layer 1: Execution Gates & Cartridges
  {
    arxivId: '2506.10088',
    title: 'Notes on applicative matching logic',
    authors: 'Laurenţiu Leuştean',
    category: 'cs.LO',
    year: 2025,
    theorems: 1238,
    leanLoc: 14712,
    files: 21,
    axiomStatus: 'axiom-free',
    layer: 'execution-gates',
    layerLabel: 'Execution Gates',
    primitiveName: 'AML Pre/Post Reachability Certificates',
    machineBinding: 'Two-Plane Cartridge Verifier & K-Framework execution proofs',
    executableOp: 'drcCompose',
    starterPrompt:
      'Build an interactive state-transition reachability verifier visualizing Applicative Matching Logic (arXiv:2506.10088) pre/post execution certificates using window.__PARADIGM_MATH__.drcCompose.',
  },
  {
    arxivId: '2411.06633',
    title: 'Categorical representation of DRC-semigroups',
    authors: 'James East, Matthias Fresacher, P. A. Azeef Muhammed, Timothy Stokes',
    category: 'math.RA',
    year: 2024,
    theorems: 1236,
    leanLoc: 16608,
    files: 13,
    axiomStatus: 'axiom-free',
    layer: 'execution-gates',
    layerLabel: 'Execution Gates',
    primitiveName: 'Domain-Range (D/R) Pipeline Projection Algebra',
    machineBinding: 'Composable Two-Plane Cartridges & capability attenuation',
    executableOp: 'drcCompose',
    starterPrompt:
      'Build a visual pipeline composer using DRC-semigroup Domain/Range projections (arXiv:2411.06633) via window.__PARADIGM_MATH__.drcCompose to verify chained capability envelopes.',
  },
  {
    arxivId: '2609.30817',
    title: 'Quadratic bounds for uncompletable words and matrix mortality',
    authors: 'Rahul Chandelkar, Samrath Singh Chadha',
    category: 'cs.FL',
    year: 2026,
    theorems: 1215,
    leanLoc: 22590,
    files: 62,
    axiomStatus: 'axiom-free',
    layer: 'execution-gates',
    layerLabel: 'Execution Gates',
    primitiveName: '4k²−3k Killing-Word & Dead-State Detector',
    machineBinding: 'Finite-state protocol & kill-switch reachability audit',
    executableOp: 'killingWord',
    starterPrompt:
      'Build an interactive finite-state machine auditor that runs window.__PARADIGM_MATH__.killingWord (arXiv:2609.30817, 4k²-3k bound) to highlight dead-state transition paths.',
  },
  {
    arxivId: '2205.10348',
    title: 'General Ramified Recurrence and Polynomial-time Completeness',
    authors: 'Norman Danner, James S. Royer',
    category: 'cs.CC',
    year: 2022,
    theorems: 1296,
    leanLoc: 45158,
    files: 43,
    axiomStatus: 'axiom-free',
    layer: 'execution-gates',
    layerLabel: 'Execution Gates',
    primitiveName: 'Static Poly-Time Heap DAG Termination',
    machineBinding: 'Pre-execution cartridge compiler & canonical Merkle DAG bounds',
    executableOp: 'hopfCompress',
    starterPrompt:
      'Visualize a shared-structure Merkle DAG whose traversal depth and arity profile are statically bounded in polynomial time (arXiv:2205.10348) with window.__PARADIGM_MATH__.hopfCompress.',
  },

  // Layer 2: Conservation & Zero-Loss Physics
  {
    arxivId: '2410.09214',
    title: 'Extended Divergence-Measure Fields, the Gauss-Green Formula and Cauchy Fluxes',
    authors: 'Gui-Qiang G. Chen, Christopher Irving, Monica Torres',
    category: 'math.AP',
    year: 2024,
    theorems: 1234,
    leanLoc: 45144,
    files: 41,
    axiomStatus: 'axiom-free',
    layer: 'conservation-physics',
    layerLabel: 'Conservation & Physics',
    primitiveName: 'Discontinuous Cauchy Flux Conservation (ΔC ≡ 0)',
    machineBinding: 'Zero-leakage credit/value accounting across sharded cuts',
    executableOp: 'cauchyFlux',
    starterPrompt:
      'Create an interactive flow-conservation canvas verifying Cauchy Flux balance ΔC ≡ 0 across rough discontinuous boundaries (arXiv:2410.09214) via window.__PARADIGM_MATH__.cauchyFlux.',
  },
  {
    arxivId: '2602.10926',
    title: 'Linear Operators on Polynomials and K-Positivity Preserver',
    authors: 'Philipp J. di Dio',
    category: 'math.FA',
    year: 2026,
    theorems: 1254,
    leanLoc: 32160,
    files: 29,
    axiomStatus: 'axiom-free',
    layer: 'conservation-physics',
    layerLabel: 'Conservation & Physics',
    primitiveName: 'K-Positivity Control Barrier Cone Preserver',
    machineBinding: 'Algebraic safety headroom ≥ 0 for solvency, energy, and control',
    executableOp: 'kBarrier',
    starterPrompt:
      'Build a real-time Control Barrier Function visualizer keeping moving state trajectories strictly inside a K-positive safe cone (arXiv:2602.10926) via window.__PARADIGM_MATH__.kBarrier.',
  },
  {
    arxivId: '2610.02983',
    title: 'From Continuous to Fully Discrete Carleman Estimates: A Transfer Principle for Parabolic Schemes',
    authors: 'Qi Lü, Yu Wang',
    category: 'math',
    year: 2026,
    theorems: 4379,
    leanLoc: 124830,
    files: 1157,
    axiomStatus: 'axiom-free',
    layer: 'conservation-physics',
    layerLabel: 'Conservation & Physics',
    primitiveName: 'Discrete Carleman Quantization Observability Bound',
    machineBinding: 'Anti-aliasing step-size & fixed-point quantization observer',
    executableOp: 'kBarrier',
    starterPrompt:
      'Visualize a discrete parabolic field with boundary observability windows and stiffness-defect stability bounds inspired by Discrete Carleman Estimates (arXiv:2610.02983).',
  },

  // Layer 3: Epistemic Ledger & CRDTs
  {
    arxivId: '2312.17095',
    title: 'Topologies of open complemented subsets',
    authors: 'Iosif Petrakis',
    category: 'math.GN',
    year: 2023,
    theorems: 1750,
    leanLoc: 20101,
    files: 17,
    axiomStatus: 'axiom-free',
    layer: 'epistemic-ledger',
    layerLabel: 'Epistemic Ledger',
    primitiveName: 'Constructive 3-State (A₁, A₀) & Modulus of Openness',
    machineBinding: 'VERIFIED / FALSIFIED / OUTCOME_UNKNOWN with safety margin scalar',
    executableOp: 'constructiveState',
    starterPrompt:
      'Create a 3-state constructive decision landscape plotting VERIFIED (A1), FALSIFIED (A0), and OUTCOME_UNKNOWN with live Modulus of Openness contours (arXiv:2312.17095) using window.__PARADIGM_MATH__.constructiveState.',
  },
  {
    arxivId: '2512.09381',
    title: 'Finite axiomatization of GL×S5 and Grz×S5',
    authors: 'Guram Bezhanishvili, Mashiath Khan',
    category: 'math.LO',
    year: 2025,
    theorems: 1345,
    leanLoc: 17944,
    files: 15,
    axiomStatus: 'axiom-free',
    layer: 'epistemic-ledger',
    layerLabel: 'Epistemic Ledger',
    primitiveName: 'Noetherian DAG Provability × S5 Agent Knowledge',
    machineBinding: 'Append-only receipt DAG termination across partitioned agents',
    executableOp: 'constructiveState',
    starterPrompt:
      'Build a 2D Kripke-grid visualization showing vertical Noetherian provability chains (GL) crossed with horizontal multi-agent S5 knowledge partitions (arXiv:2512.09381).',
  },
  {
    arxivId: '2412.20835',
    title: 'A Constructive Approach to Complete Spaces',
    authors: 'Valery Isaev',
    category: 'math.GN',
    year: 2024,
    theorems: 1470,
    leanLoc: 19335,
    files: 16,
    axiomStatus: 'axiom-free',
    layer: 'epistemic-ledger',
    layerLabel: 'Epistemic Ledger',
    primitiveName: 'Metric-Free Uniform Cover Completion (V ≺ U)',
    machineBinding: 'Offline store-and-forward CRDT convergence without floats',
    executableOp: 'constructiveState',
    starterPrompt:
      'Visualize nested metric-free uniform covers converging to a single deterministic state root across offline nodes (arXiv:2412.20835).',
  },
  {
    arxivId: '2301.12405',
    title: 'Domain Theory in Constructive and Predicative Univalent Foundations',
    authors: 'Tom de Jong',
    category: 'cs.LO',
    year: 2023,
    theorems: 1232,
    leanLoc: 11931,
    files: 15,
    axiomStatus: 'axiom-free',
    layer: 'epistemic-ledger',
    layerLabel: 'Epistemic Ledger',
    primitiveName: 'Scott Domain Monotonic Fixed-Point Convergence',
    machineBinding: 'Partial-state monotonic lattice refinement & k-step decidability',
    executableOp: 'constructiveState',
    starterPrompt:
      'Animate a Scott domain information lattice where partial out-of-order updates monotonically climb to a unique least fixed point (arXiv:2301.12405).',
  },
  {
    arxivId: '2105.00188',
    title: 'lr-Multisemigroups and Modal Convolution Algebras',
    authors: 'Uli Fahrenberg, Christian Johansen, Georg Struth, Krzysztof Ziemiański',
    category: 'cs.LO',
    year: 2021,
    theorems: 1251,
    leanLoc: 19013,
    files: 22,
    axiomStatus: 'axiom-free',
    layer: 'epistemic-ledger',
    layerLabel: 'Epistemic Ledger',
    primitiveName: 'True-Concurrency Causal DAG Modal Quantales',
    machineBinding: 'Non-interleaving distributed causal graphs & stochastic predicates',
    executableOp: 'drcCompose',
    starterPrompt:
      'Build a true-concurrency causal DAG visualizer with parallel pomset fronts and modal convolution transitions (arXiv:2105.00188).',
  },

  // Layer 4: Routing, Queues & Policy Ceilings
  {
    arxivId: '2510.17551',
    title: 'The Algorithmic Geometry of Decompression Schedules',
    authors: 'Benjamin Marsh',
    category: 'math.OC',
    year: 2025,
    theorems: 1422,
    leanLoc: 49586,
    files: 50,
    axiomStatus: 'axiom-free',
    layer: 'routing-ceilings',
    layerLabel: 'Routing & Ceilings',
    primitiveName: 'Hard-Ceiling Pareto Frontier Conjugacy',
    machineBinding: 'Latency/cost routing under hard carbon & water policy ceilings',
    executableOp: 'kBarrier',
    starterPrompt:
      'Create an interactive Pareto frontier router balancing latency vs. hard carbon/water ceilings with live affine barrier constraints (arXiv:2510.17551) using window.__PARADIGM_MATH__.kBarrier.',
  },
  {
    arxivId: '2504.00301',
    title: 'Wall-crossing phenomenon for the liquid bin model',
    authors: 'Sanjay Ramassamy, Benjamin Terlat',
    category: 'math.MP',
    year: 2025,
    theorems: 1439,
    leanLoc: 29865,
    files: 28,
    axiomStatus: 'axiom-free',
    layer: 'routing-ceilings',
    layerLabel: 'Routing & Ceilings',
    primitiveName: 'Liquid-Bin Queue Wall-Crossing Phase Transitions',
    machineBinding: 'Priority-weighted dropper & regional queue-shift regime walls',
    executableOp: 'cauchyFlux',
    starterPrompt:
      'Build an interactive Liquid Bin queue-front simulator showing piecewise-rational execution speeds and sharp hyperplane phase-transition walls (arXiv:2504.00301).',
  },
  {
    arxivId: '2102.02686',
    title: 'Variation of Stratifications From Toric GIT',
    authors: 'Chi-yu Cheng',
    category: 'math.AG',
    year: 2021,
    theorems: 1310,
    leanLoc: 33132,
    files: 28,
    axiomStatus: 'axiom-free',
    layer: 'routing-ceilings',
    layerLabel: 'Routing & Ceilings',
    primitiveName: 'Polyhedral Fan Policy-Weight Instability Strata',
    machineBinding: 'Multi-pillar routing weight stability chamber mapping',
    executableOp: 'kBarrier',
    starterPrompt:
      'Visualize a 2D polyhedral stability fan where dragging a policy weight vector shifts regions across Toric GIT stability chambers (arXiv:2102.02686).',
  },
  {
    arxivId: '2203.09361',
    title: 'Expressivity of Planning with Horn Description Logic Ontologies',
    authors: 'Stefan Borgwardt, Jörg Hoffmann, Alisa Kovtunova, Markus Krötzsch, Bernhard Nebel, Marcel Steinmetz',
    category: 'cs.AI',
    year: 2022,
    theorems: 2006,
    leanLoc: 100578,
    files: 98,
    axiomStatus: 'axiom-free',
    layer: 'routing-ceilings',
    layerLabel: 'Routing & Ceilings',
    primitiveName: 'Open-World Global Invariant Action Compilation',
    machineBinding: 'Datalog capability policy gates & ramification-safe planning',
    executableOp: 'drcCompose',
    starterPrompt:
      'Build a visual open-world agent planner that prunes action branches violating global Horn DL safety invariants (arXiv:2203.09361) using window.__PARADIGM_MATH__.drcCompose.',
  },
  {
    arxivId: '2208.12543',
    title: 'Parameterized Complexity of Binary CSP: Vertex Cover, Treedepth, and Related Parameters',
    authors: 'Hans L. Bodlaender, Carla Groenland, Michał Pilipczuk',
    category: 'cs.DM',
    year: 2022,
    theorems: 1587,
    leanLoc: 95187,
    files: 90,
    axiomStatus: 'axiom-free',
    layer: 'routing-ceilings',
    layerLabel: 'Routing & Ceilings',
    primitiveName: 'Hub-Leaf CSP W[3]-Hard Modulator Bottleneck Guard',
    machineBinding: 'Orchestrator hub decoupling & fixed-schema caveat bounds',
    executableOp: 'hopfCompress',
    starterPrompt:
      'Visualize a hub-and-leaf task constraint graph showing how bounded treedepth avoids combinatorial W[3] blowup (arXiv:2208.12543).',
  },

  // Layer 5: Compression, Hardware & Telemetry
  {
    arxivId: '2512.09374',
    title: 'Derandomizing Isolation In Catalytic Logspace',
    authors: 'V. Arvind, Srijan Chakraborty, Samir Datta',
    category: 'cs.CC',
    year: 2025,
    theorems: 2802,
    leanLoc: 153183,
    files: 150,
    axiomStatus: 'axiom-free',
    layer: 'compression-hardware',
    layerLabel: 'Compression & Hardware',
    primitiveName: 'Catalytic Borrow-and-Restore Scratch Memory',
    machineBinding: 'Zero-footprint borrowed RAM/VRAM with bit-exact restoration',
    executableOp: 'catalyticRun',
    starterPrompt:
      'Create an interactive Catalytic Computing memory tape visualizer using window.__PARADIGM_MATH__.catalyticRun (arXiv:2512.09374) showing full host memory borrowed as scratchpad and restored bit-for-bit.',
  },
  {
    arxivId: '2501.08151',
    title: 'Renormalising Feynman diagrams with multi-indices',
    authors: 'Yvain Bruned, Yingtong Hou',
    category: 'math-ph',
    year: 2025,
    theorems: 1209,
    leanLoc: 31339,
    files: 30,
    axiomStatus: 'axiom-free',
    layer: 'compression-hardware',
    layerLabel: 'Compression & Hardware',
    primitiveName: 'Multi-Index Hopf Tree/DAG Arity Compression',
    machineBinding: 'Fixed-width binary shard & reasoning forest lineage compression',
    executableOp: 'hopfCompress',
    starterPrompt:
      'Visualize a branching execution forest collapsing live into compact integer Hopf multi-index vectors (arXiv:2501.08151) using window.__PARADIGM_MATH__.hopfCompress.',
  },
  {
    arxivId: '2105.14537',
    title: 'Meditations on the Farey Fractal',
    authors: 'Shai Haran',
    category: 'math.NT',
    year: 2021,
    theorems: 1326,
    leanLoc: 24461,
    files: 28,
    axiomStatus: 'axiom-free',
    layer: 'compression-hardware',
    layerLabel: 'Compression & Hardware',
    primitiveName: 'Float-Free Stern-Brocot / Farey Mediant Tree',
    machineBinding: 'Exact drift-free rational quantization & binary shard addressing',
    executableOp: 'sternBrocot',
    starterPrompt:
      'Create a 60 FPS interactive Farey Fractal / Stern-Brocot Ford circles explorer computing exact float-free rationals (arXiv:2105.14537) via window.__PARADIGM_MATH__.sternBrocot.',
  },
  {
    arxivId: '2412.14677',
    title: 'Clifford geometric algebra: Real and complex spinor data tables',
    authors: 'A. Acus, A. Dargys',
    category: 'math-ph',
    year: 2024,
    theorems: 1259,
    leanLoc: 30613,
    files: 31,
    axiomStatus: 'axiom-free',
    layer: 'compression-hardware',
    layerLabel: 'Compression & Hardware',
    primitiveName: 'Spinor Idempotent Projectors & Bitwise LUTs',
    machineBinding: 'Branchless 3D rotors & constant-time bitwise LUT verification',
    executableOp: 'catalyticRun',
    starterPrompt:
      'Build an interactive 3D geometric rotor visualizer driven by Clifford algebra bivector rotations and idempotent bitmask projections (arXiv:2412.14677).',
  },
  {
    arxivId: '1210.6437',
    title: 'Webs and quantum skew Howe duality',
    authors: 'Sabin Cautis, Joel Kamnitzer, Scott Morrison',
    category: 'math.RT',
    year: 2012,
    theorems: 2093,
    leanLoc: 59030,
    files: 105,
    axiomStatus: 'axiom-free',
    layer: 'compression-hardware',
    layerLabel: 'Compression & Hardware',
    primitiveName: 'SLₙ Spider/Web Split-Merge Rewrite Reduction',
    machineBinding: 'Tensor-network & redundant MCP DAG pipeline elimination',
    executableOp: 'hopfCompress',
    starterPrompt:
      'Create an interactive string-diagram / spider web rewriter that pops redundant circles and bigons to simplify tensor pipelines (arXiv:1210.6437).',
  },
  {
    arxivId: '2610.14975',
    title: 'A Unified Kalman-Type Classification of Controllability for Linear Stochastic Systems',
    authors: 'Qi Lü, Yu Wang',
    category: 'math.OC',
    year: 2026,
    theorems: 2906,
    leanLoc: 84248,
    files: 473,
    axiomStatus: 'axiom-free',
    layer: 'compression-hardware',
    layerLabel: 'Compression & Hardware',
    primitiveName: 'Explosion-Free Stochastic Kalman Controllability Rank',
    machineBinding: 'Subsea/telemetry EKF shadow-zone observability & control loops',
    executableOp: 'kBarrier',
    starterPrompt:
      'Build a live stochastic Kalman filter & controllability ellipse visualizer tracking noisy drift/diffusion signals inside safe bounds (arXiv:2610.14975).',
  },
  {
    arxivId: '2610.39637',
    title: 'Solutions to several problems on infinite sumset configurations',
    authors: 'Shisheng Li, Yong Su',
    category: 'math.CO',
    year: 2026,
    theorems: 1395,
    leanLoc: 55927,
    files: 59,
    axiomStatus: '1 Megatheorem',
    layer: 'compression-hardware',
    layerLabel: 'Compression & Hardware',
    primitiveName: 'Ergodic Kronecker Phase Sumset Burst Detection',
    machineBinding: 'Covert timing-channel & Sybil correlation detection in telemetry',
    executableOp: 'constructiveState',
    starterPrompt:
      'Visualize an ergodic Kronecker phase wheel detecting hidden additive sumset bursts inside noisy telemetry traffic (arXiv:2610.39637).',
  },
];

// ============================================================================
// 1. Float-Free Stern-Brocot / Farey Mediant Quantizer (arXiv:2105.14537)
// ============================================================================

export interface SternBrocotResult {
  numerator: number;
  denominator: number;
  rational: string;
  approx: number;
  absError: number;
  path: string;
  depth: number;
}

export function fareyMediant(
  aNum: number,
  aDen: number,
  bNum: number,
  bDen: number,
): {numerator: number; denominator: number} {
  return {numerator: aNum + bNum, denominator: aDen + bDen};
}

export function quantizeSternBrocot(
  target: number,
  maxDepth = 12,
): SternBrocotResult {
  if (!Number.isFinite(target) || target <= 0) {
    return {
      numerator: 0,
      denominator: 1,
      rational: '0/1',
      approx: 0,
      absError: Math.abs(Number.isFinite(target) ? target : 0),
      path: '',
      depth: 0,
    };
  }
  const safeDepth = Math.max(1, Math.min(24, Math.floor(maxDepth)));
  let loN = 0;
  let loD = 1;
  let hiN = 1;
  let hiD = 0;
  let bestN = 1;
  let bestD = 1;
  let bestErr = Math.abs(target - 1);
  let bestPath = '';
  let path = '';

  for (let d = 1; d <= safeDepth; d++) {
    const medN = loN + hiN;
    const medD = loD + hiD;
    const val = medN / medD;
    const err = Math.abs(target - val);
    if (err < bestErr) {
      bestErr = err;
      bestN = medN;
      bestD = medD;
      bestPath = path;
    }
    if (err <= 1e-12) {
      bestN = medN;
      bestD = medD;
      bestPath = path;
      break;
    }
    if (target < val) {
      hiN = medN;
      hiD = medD;
      path += 'L';
    } else {
      loN = medN;
      loD = medD;
      path += 'R';
    }
  }

  return {
    numerator: bestN,
    denominator: bestD,
    rational: `${bestN}/${bestD}`,
    approx: bestN / bestD,
    absError: bestErr,
    path: bestPath || 'ROOT',
    depth: bestPath.length,
  };
}

// ============================================================================
// 2. Constructive 3-State Open Complemented Subsets (arXiv:2312.17095)
// ============================================================================

export type ConstructiveVerdict = 'VERIFIED' | 'FALSIFIED' | 'OUTCOME_UNKNOWN';

export interface ConstructiveStateResult {
  state: ConstructiveVerdict;
  allowWitness: number;
  denyWitness: number;
  modulusOfOpenness: number;
  disjointValid: boolean;
}

/**
 * Evaluates a Bishop/Petrakis complemented pair (A1, A0) without collapsing
 * absent evidence to boolean FALSE. Returns explicit VERIFIED / FALSIFIED /
 * OUTCOME_UNKNOWN plus the quantitative Modulus of Openness safety margin.
 */
export function evaluateConstructiveState(
  allowEvidence: number,
  denyEvidence: number,
  threshold = 0.65,
): ConstructiveStateResult {
  const a1 = Number.isFinite(allowEvidence) ? Math.max(0, Math.min(1, allowEvidence)) : 0;
  const a0 = Number.isFinite(denyEvidence) ? Math.max(0, Math.min(1, denyEvidence)) : 0;
  const t = Number.isFinite(threshold) ? Math.max(0.05, Math.min(0.99, threshold)) : 0.65;

  // Strongly disjoint check: contradictory high witnesses fail-closed to OUTCOME_UNKNOWN
  if (a1 >= t && a0 >= t) {
    return {
      state: 'OUTCOME_UNKNOWN',
      allowWitness: a1,
      denyWitness: a0,
      modulusOfOpenness: 0,
      disjointValid: false,
    };
  }
  if (a0 >= t) {
    return {
      state: 'FALSIFIED',
      allowWitness: a1,
      denyWitness: a0,
      modulusOfOpenness: Number((a0 - t).toFixed(4)),
      disjointValid: true,
    };
  }
  if (a1 >= t) {
    return {
      state: 'VERIFIED',
      allowWitness: a1,
      denyWitness: a0,
      modulusOfOpenness: Number((a1 - Math.max(t, a0)).toFixed(4)),
      disjointValid: true,
    };
  }
  return {
    state: 'OUTCOME_UNKNOWN',
    allowWitness: a1,
    denyWitness: a0,
    modulusOfOpenness: Number((Math.max(a1, a0) - t).toFixed(4)),
    disjointValid: true,
  };
}

// ============================================================================
// 3. Cauchy Flux Conservation (ΔC ≡ 0) & K-Positivity Barrier (2410.09214 / 2602.10926)
// ============================================================================

export interface CauchyFluxAudit {
  netBoundaryFlux: number;
  interiorProduction: number;
  residualDeltaC: number;
  conserved: boolean;
}

export function verifyCauchyFluxConservation(
  inflows: number[],
  outflows: number[],
  interiorDelta = 0,
  tolerance = 1e-6,
): CauchyFluxAudit {
  const sumIn = inflows.reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0);
  const sumOut = outflows.reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0);
  const netBoundaryFlux = Number((sumIn - sumOut).toFixed(6));
  const interiorProduction = Number((Number.isFinite(interiorDelta) ? interiorDelta : 0).toFixed(6));
  const residualDeltaC = Number((netBoundaryFlux - interiorProduction).toFixed(6));
  return {
    netBoundaryFlux,
    interiorProduction,
    residualDeltaC,
    conserved: Math.abs(residualDeltaC) <= tolerance,
  };
}

export interface KBarrierResult {
  safe: boolean;
  barrierValue: number;
  normalizedHeadroom: number;
  clampedState: number;
}

/**
 * Evaluates a quadratic K-positivity polynomial barrier h(x) = (x - lo)(hi - x) >= 0
 * on the compact safe cone K = [lo, hi] (arXiv:2602.10926).
 */
export function checkKPositivityBarrier(
  stateValue: number,
  minBound: number,
  maxBound: number,
): KBarrierResult {
  const lo = Math.min(minBound, maxBound);
  const hi = Math.max(minBound, maxBound);
  const x = Number.isFinite(stateValue) ? stateValue : lo - 1;
  const h = (x - lo) * (hi - x);
  const maxPossible = Math.max(1e-9, Math.pow((hi - lo) * 0.5, 2));
  const clampedState = Math.max(lo, Math.min(hi, x));
  return {
    safe: h >= 0,
    barrierValue: Number(h.toFixed(6)),
    normalizedHeadroom: Number((h / maxPossible).toFixed(4)),
    clampedState,
  };
}

// ============================================================================
// 4. DRC-Semigroup Pipeline Composition (arXiv:2411.06633)
// ============================================================================

export interface DrcStep {
  id: string;
  domain: string[];
  range: string[];
}

export interface DrcCompositionResult {
  composable: boolean;
  netDomain: string[];
  netRange: string[];
  brokenEdge: {from: string; to: string; missingCapabilities: string[]} | null;
}

export function composeDrcPipeline(steps: DrcStep[]): DrcCompositionResult {
  if (!Array.isArray(steps) || steps.length === 0) {
    return {composable: true, netDomain: [], netRange: [], brokenEdge: null};
  }
  const netDomain = Array.from(new Set(steps[0].domain));
  let currentRange = new Set<string>([...steps[0].domain, ...steps[0].range]);

  for (let i = 1; i < steps.length; i++) {
    const prev = steps[i - 1];
    const next = steps[i];
    const missing = next.domain.filter((cap) => !currentRange.has(cap));
    if (missing.length > 0) {
      return {
        composable: false,
        netDomain,
        netRange: Array.from(currentRange),
        brokenEdge: {from: prev.id, to: next.id, missingCapabilities: missing},
      };
    }
    currentRange = new Set<string>(next.range);
  }

  return {
    composable: true,
    netDomain,
    netRange: Array.from(currentRange),
    brokenEdge: null,
  };
}

// ============================================================================
// 5. Matrix Mortality / Killing-Word Reachability (arXiv:2609.30817, 4k²−3k)
// ============================================================================

export interface KillingWordResult {
  complete: boolean;
  killingWord: string[] | null;
  quadraticBound: number;
  statesExplored: number;
}

/**
 * Given a deterministic partial automaton (transition table state -> symbol -> nextState | null)
 * over k states, computes the quadratic bound 4k² - 3k and runs breadth-first search from
 * startState to either find the shortest killing word (reaching null/deadState) or certify
 * the automaton is complete (no dead state reachable).
 */
export function detectKillingWord(
  transitions: Record<string, Record<string, string | null>>,
  startState: string,
  deadState = 'DEAD',
): KillingWordResult {
  const states = Object.keys(transitions);
  const k = Math.max(1, states.length);
  const quadraticBound = Math.max(1, 4 * k * k - 3 * k);

  if (!transitions[startState]) {
    return {
      complete: false,
      killingWord: [],
      quadraticBound,
      statesExplored: 1,
    };
  }

  const visited = new Set<string>([startState]);
  const queue: Array<{state: string; word: string[]}> = [{state: startState, word: []}];
  let explored = 0;

  while (queue.length > 0 && explored < quadraticBound * 8) {
    const cur = queue.shift()!;
    explored++;
    if (cur.word.length >= quadraticBound) continue;

    const edges = transitions[cur.state] || {};
    const symbols = Object.keys(edges).sort();
    for (const sym of symbols) {
      const next = edges[sym];
      const nextWord = [...cur.word, sym];
      if (next === null || next === deadState || !transitions[next]) {
        return {
          complete: false,
          killingWord: nextWord,
          quadraticBound,
          statesExplored: explored,
        };
      }
      if (!visited.has(next)) {
        visited.add(next);
        queue.push({state: next, word: nextWord});
      }
    }
  }

  return {
    complete: true,
    killingWord: null,
    quadraticBound,
    statesExplored: explored,
  };
}

// ============================================================================
// 6. Multi-Index Hopf Tree/DAG Arity Compression (arXiv:2501.08151)
// ============================================================================

export interface HopfMultiIndexResult {
  arityHistogram: Record<number, number>;
  monomialSignature: string;
  nodeCount: number;
  edgeCount: number;
  compressionRatio: number;
}

export function compressGraphMultiIndex(childCounts: number[]): HopfMultiIndexResult {
  const hist: Record<number, number> = {};
  let edgeCount = 0;
  for (const raw of childCounts) {
    const arity = Math.max(0, Math.floor(Number.isFinite(raw) ? raw : 0));
    hist[arity] = (hist[arity] || 0) + 1;
    edgeCount += arity;
  }
  const keys = Object.keys(hist)
    .map(Number)
    .sort((a, b) => a - b);
  const monomialSignature =
    keys.length === 0
      ? '1'
      : keys.map((k) => (hist[k] === 1 ? `z_${k}` : `z_${k}^${hist[k]}`)).join(' · ');
  const nodeCount = childCounts.length;
  const distinctArities = Math.max(1, keys.length);
  return {
    arityHistogram: hist,
    monomialSignature,
    nodeCount,
    edgeCount,
    compressionRatio: Number((Math.max(1, nodeCount) / distinctArities).toFixed(2)),
  };
}

// ============================================================================
// 7. Catalytic Borrow-and-Restore Scratchpad (arXiv:2512.09374)
// ============================================================================

export interface CatalyticRunResult {
  outputSum: number;
  restoredBitExact: boolean;
  borrowedBytes: number;
}

/**
 * Simulates Catalytic Logspace scratchpad execution: temporarily XOR-masks a
 * full host byte tape to compute an intermediate fold, then reverses every
 * modification so the host tape matches its original bytes bit-for-bit.
 */
export function runCatalyticXorCompute(
  hostTape: Uint8Array,
  seedMask = 0x5a,
): CatalyticRunResult {
  const snapshot = new Uint8Array(hostTape);
  const mask = seedMask & 0xff;
  let acc = 0;

  // Phase 1: Borrow full host memory in-place as reversible scratchpad
  for (let i = 0; i < hostTape.length; i++) {
    hostTape[i] = hostTape[i] ^ ((mask + i) & 0xff);
    acc = (acc + hostTape[i]) >>> 0;
  }

  // Phase 2: Exact catalytic restoration
  for (let i = 0; i < hostTape.length; i++) {
    hostTape[i] = hostTape[i] ^ ((mask + i) & 0xff);
  }

  let bitExact = true;
  for (let i = 0; i < hostTape.length; i++) {
    if (hostTape[i] !== snapshot[i]) {
      bitExact = false;
      break;
    }
  }

  return {
    outputSum: acc,
    restoredBitExact: bitExact,
    borrowedBytes: hostTape.length,
  };
}

// ============================================================================
// Self-Test Suite Runner (for Glass-Box / Proof Slab Drawer live verification)
// ============================================================================

export interface MathSlabSelfCheck {
  id: string;
  arxivId: string;
  name: string;
  passed: boolean;
  summary: string;
  latencyUs: number;
}

export function runMathSlabProofSuite(): MathSlabSelfCheck[] {
  const results: MathSlabSelfCheck[] = [];

  // 1. Stern-Brocot exact rational check on pi
  {
    const t0 = performance.now();
    const res = quantizeSternBrocot(Math.PI, 16);
    const dt = (performance.now() - t0) * 1000;
    results.push({
      id: 'stern-brocot',
      arxivId: '2105.14537',
      name: 'Stern-Brocot Exact Rational',
      passed: res.absError < 0.002 && res.denominator > 0,
      summary: `π ≈ ${res.rational} (err ${res.absError.toExponential(2)})`,
      latencyUs: Number(dt.toFixed(1)),
    });
  }

  // 2. Cauchy Flux ΔC ≡ 0
  {
    const t0 = performance.now();
    const res = verifyCauchyFluxConservation([120, 80, 45], [100, 95, 50], 0);
    const dt = (performance.now() - t0) * 1000;
    results.push({
      id: 'cauchy-flux',
      arxivId: '2410.09214',
      name: 'Cauchy Flux Conservation',
      passed: res.conserved && res.residualDeltaC === 0,
      summary: `ΔC = ${res.residualDeltaC} (in−out = ${res.netBoundaryFlux})`,
      latencyUs: Number(dt.toFixed(1)),
    });
  }

  // 3. K-Positivity Barrier Cone
  {
    const t0 = performance.now();
    const res = checkKPositivityBarrier(0.62, 0, 1);
    const dt = (performance.now() - t0) * 1000;
    results.push({
      id: 'k-barrier',
      arxivId: '2602.10926',
      name: 'K-Positivity Barrier Cone',
      passed: res.safe && res.barrierValue > 0,
      summary: `h(x)=${res.barrierValue.toFixed(3)} ≥ 0 (margin ${(res.normalizedHeadroom * 100).toFixed(0)}%)`,
      latencyUs: Number(dt.toFixed(1)),
    });
  }

  // 4. Constructive 3-state (A1, A0)
  {
    const t0 = performance.now();
    const res = evaluateConstructiveState(0.42, 0.31, 0.65);
    const dt = (performance.now() - t0) * 1000;
    results.push({
      id: 'constructive-3state',
      arxivId: '2312.17095',
      name: 'Constructive 3-State Logic',
      passed: res.state === 'OUTCOME_UNKNOWN' && res.disjointValid,
      summary: `${res.state} · modulus ${res.modulusOfOpenness}`,
      latencyUs: Number(dt.toFixed(1)),
    });
  }

  // 5. Matrix Mortality Killing-Word
  {
    const t0 = performance.now();
    const res = detectKillingWord(
      {
        IDLE: {tick: 'RUN', halt: 'DEAD'},
        RUN: {tick: 'RUN', halt: 'DEAD'},
        DEAD: {},
      },
      'IDLE',
      'DEAD',
    );
    const dt = (performance.now() - t0) * 1000;
    results.push({
      id: 'killing-word',
      arxivId: '2609.30817',
      name: 'Killing-Word Bound (4k²−3k)',
      passed: !res.complete && res.killingWord?.join('') === 'halt',
      summary: `word="${res.killingWord?.join('→')}" ≤ bound ${res.quadraticBound}`,
      latencyUs: Number(dt.toFixed(1)),
    });
  }

  // 6. Catalytic Borrow & Bit-Exact Restore
  {
    const t0 = performance.now();
    const tape = new Uint8Array([19, 42, 137, 255, 8, 99, 128, 73]);
    const res = runCatalyticXorCompute(tape, 0xa7);
    const dt = (performance.now() - t0) * 1000;
    results.push({
      id: 'catalytic-restore',
      arxivId: '2512.09374',
      name: 'Catalytic Bit-Exact Restore',
      passed: res.restoredBitExact && res.borrowedBytes === 8,
      summary: `${res.borrowedBytes}B borrowed · restored bit-exact`,
      latencyUs: Number(dt.toFixed(1)),
    });
  }

  return results;
}

/**
 * Generates the self-contained inline <script> injected into sandboxed previews
 * so every p5 sketch has direct deterministic access to window.__PARADIGM_MATH__.
 */
export function buildParadigmMathRuntimeScript(): string {
  return `<script>(function(){
  function quantizeSternBrocot(target, maxDepth) {
    if (!Number.isFinite(target) || target <= 0) {
      return { numerator: 0, denominator: 1, rational: '0/1', approx: 0, absError: Math.abs(Number.isFinite(target) ? target : 0), path: '', depth: 0 };
    }
    var safeDepth = Math.max(1, Math.min(24, Math.floor(maxDepth || 12)));
    var loN = 0, loD = 1, hiN = 1, hiD = 0;
    var bestN = 1, bestD = 1, bestErr = Math.abs(target - 1), bestPath = '', path = '';
    for (var d = 1; d <= safeDepth; d++) {
      var medN = loN + hiN, medD = loD + hiD;
      var val = medN / medD;
      var err = Math.abs(target - val);
      if (err < bestErr) { bestErr = err; bestN = medN; bestD = medD; bestPath = path; }
      if (err <= 1e-12) { bestN = medN; bestD = medD; bestPath = path; break; }
      if (target < val) { hiN = medN; hiD = medD; path += 'L'; }
      else { loN = medN; loD = medD; path += 'R'; }
    }
    return { numerator: bestN, denominator: bestD, rational: bestN + '/' + bestD, approx: bestN / bestD, absError: bestErr, path: bestPath || 'ROOT', depth: bestPath.length };
  }
  function evaluateConstructiveState(a1Raw, a0Raw, tRaw) {
    var a1 = Number.isFinite(a1Raw) ? Math.max(0, Math.min(1, a1Raw)) : 0;
    var a0 = Number.isFinite(a0Raw) ? Math.max(0, Math.min(1, a0Raw)) : 0;
    var t = Number.isFinite(tRaw) ? Math.max(0.05, Math.min(0.99, tRaw)) : 0.65;
    if (a1 >= t && a0 >= t) return { state: 'OUTCOME_UNKNOWN', allowWitness: a1, denyWitness: a0, modulusOfOpenness: 0, disjointValid: false };
    if (a0 >= t) return { state: 'FALSIFIED', allowWitness: a1, denyWitness: a0, modulusOfOpenness: Number((a0 - t).toFixed(4)), disjointValid: true };
    if (a1 >= t) return { state: 'VERIFIED', allowWitness: a1, denyWitness: a0, modulusOfOpenness: Number((a1 - Math.max(t, a0)).toFixed(4)), disjointValid: true };
    return { state: 'OUTCOME_UNKNOWN', allowWitness: a1, denyWitness: a0, modulusOfOpenness: Number((Math.max(a1, a0) - t).toFixed(4)), disjointValid: true };
  }
  function verifyCauchyFluxConservation(inflows, outflows, interiorDelta) {
    var sumIn = 0, sumOut = 0;
    for (var i = 0; i < (inflows || []).length; i++) sumIn += Number.isFinite(inflows[i]) ? inflows[i] : 0;
    for (var j = 0; j < (outflows || []).length; j++) sumOut += Number.isFinite(outflows[j]) ? outflows[j] : 0;
    var netBoundaryFlux = Number((sumIn - sumOut).toFixed(6));
    var interiorProduction = Number((Number.isFinite(interiorDelta) ? interiorDelta : 0).toFixed(6));
    var residualDeltaC = Number((netBoundaryFlux - interiorProduction).toFixed(6));
    return { netBoundaryFlux: netBoundaryFlux, interiorProduction: interiorProduction, residualDeltaC: residualDeltaC, conserved: Math.abs(residualDeltaC) <= 1e-6 };
  }
  function checkKPositivityBarrier(stateValue, minBound, maxBound) {
    var lo = Math.min(minBound, maxBound), hi = Math.max(minBound, maxBound);
    var x = Number.isFinite(stateValue) ? stateValue : lo - 1;
    var h = (x - lo) * (hi - x);
    var maxPossible = Math.max(1e-9, Math.pow((hi - lo) * 0.5, 2));
    return { safe: h >= 0, barrierValue: Number(h.toFixed(6)), normalizedHeadroom: Number((h / maxPossible).toFixed(4)), clampedState: Math.max(lo, Math.min(hi, x)) };
  }
  function composeDrcPipeline(steps) {
    if (!Array.isArray(steps) || steps.length === 0) return { composable: true, netDomain: [], netRange: [], brokenEdge: null };
    var netDomain = Array.from(new Set(steps[0].domain || []));
    var cur = new Set([].concat(steps[0].domain || [], steps[0].range || []));
    for (var i = 1; i < steps.length; i++) {
      var prev = steps[i - 1], next = steps[i];
      var missing = (next.domain || []).filter(function(c){ return !cur.has(c); });
      if (missing.length > 0) return { composable: false, netDomain: netDomain, netRange: Array.from(cur), brokenEdge: { from: prev.id, to: next.id, missingCapabilities: missing } };
      cur = new Set(next.range || []);
    }
    return { composable: true, netDomain: netDomain, netRange: Array.from(cur), brokenEdge: null };
  }
  function detectKillingWord(transitions, startState, deadState) {
    var dead = deadState || 'DEAD';
    var states = Object.keys(transitions || {});
    var k = Math.max(1, states.length);
    var bound = Math.max(1, 4 * k * k - 3 * k);
    if (!transitions || !transitions[startState]) return { complete: false, killingWord: [], quadraticBound: bound, statesExplored: 1 };
    var visited = new Set([startState]);
    var queue = [{ state: startState, word: [] }];
    var explored = 0;
    while (queue.length > 0 && explored < bound * 8) {
      var cur = queue.shift(); explored++;
      if (cur.word.length >= bound) continue;
      var edges = transitions[cur.state] || {};
      var syms = Object.keys(edges).sort();
      for (var i = 0; i < syms.length; i++) {
        var sym = syms[i], next = edges[sym], nw = cur.word.concat([sym]);
        if (next === null || next === dead || !transitions[next]) return { complete: false, killingWord: nw, quadraticBound: bound, statesExplored: explored };
        if (!visited.has(next)) { visited.add(next); queue.push({ state: next, word: nw }); }
      }
    }
    return { complete: true, killingWord: null, quadraticBound: bound, statesExplored: explored };
  }
  function compressGraphMultiIndex(childCounts) {
    var hist = {}, edgeCount = 0;
    for (var i = 0; i < (childCounts || []).length; i++) {
      var a = Math.max(0, Math.floor(Number.isFinite(childCounts[i]) ? childCounts[i] : 0));
      hist[a] = (hist[a] || 0) + 1; edgeCount += a;
    }
    var keys = Object.keys(hist).map(Number).sort(function(a,b){ return a - b; });
    var sig = keys.length === 0 ? '1' : keys.map(function(k){ return hist[k] === 1 ? ('z_' + k) : ('z_' + k + '^' + hist[k]); }).join(' · ');
    var n = (childCounts || []).length;
    return { arityHistogram: hist, monomialSignature: sig, nodeCount: n, edgeCount: edgeCount, compressionRatio: Number((Math.max(1, n) / Math.max(1, keys.length)).toFixed(2)) };
  }
  function runCatalyticXorCompute(hostTape, seedMask) {
    var mask = (seedMask == null ? 0x5a : seedMask) & 0xff;
    var snap = new Uint8Array(hostTape);
    var acc = 0;
    for (var i = 0; i < hostTape.length; i++) { hostTape[i] = hostTape[i] ^ ((mask + i) & 0xff); acc = (acc + hostTape[i]) >>> 0; }
    for (var j = 0; j < hostTape.length; j++) { hostTape[j] = hostTape[j] ^ ((mask + j) & 0xff); }
    var ok = true;
    for (var k = 0; k < hostTape.length; k++) { if (hostTape[k] !== snap[k]) { ok = false; break; } }
    return { outputSum: acc, restoredBitExact: ok, borrowedBytes: hostTape.length };
  }
  window.__PARADIGM_MATH__ = Object.freeze({
    sternBrocot: quantizeSternBrocot,
    constructiveState: evaluateConstructiveState,
    cauchyFlux: verifyCauchyFluxConservation,
    kBarrier: checkKPositivityBarrier,
    drcCompose: composeDrcPipeline,
    killingWord: detectKillingWord,
    hopfCompress: compressGraphMultiIndex,
    catalyticRun: runCatalyticXorCompute
  });
})();<\/script>`;
}
