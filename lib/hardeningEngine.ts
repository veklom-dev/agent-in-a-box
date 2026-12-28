/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AuthorAssociation =
  | 'OWNER'
  | 'MEMBER'
  | 'COLLABORATOR'
  | 'CONTRIBUTOR'
  | 'FIRST_TIME_CONTRIBUTOR'
  | 'NONE';

export interface PrFileChange {
  filename: string;
  previous_filename?: string;
}

export interface LinkedIssueMock {
  number: number;
  state: 'open' | 'closed';
  isPullRequest?: boolean;
  labels: string[];
}

export interface PrSimulationInput {
  authorAssociation: AuthorAssociation;
  isBot?: boolean;
  botLogin?: string;
  changedFilesCount: number;
  files: PrFileChange[];
  prBody: string;
  issues: LinkedIssueMock[];
}

export interface PrAdmissionVerdict {
  allowed: boolean;
  status: 'PASSED' | 'BLOCKED';
  labels: string[];
  reasons: string[];
  matchedSensitivePaths: string[];
}

export interface CdnFinding {
  url: string;
  severity: 'high' | 'medium';
  issue: string;
  recommendation: string;
}

export interface HardeningFileAsset {
  id: string;
  filename: string;
  title: string;
  summary: string;
  content: string;
}

export interface RolloutPhase {
  id: string;
  phase: string;
  timeline: string;
  actions: string;
  exitCriteria: string;
}

const TRUSTED_ASSOCIATIONS = new Set<AuthorAssociation>(['OWNER', 'MEMBER', 'COLLABORATOR']);
const TRUSTED_BOTS = new Set(['dependabot[bot]', 'renovate[bot]']);

export const SENSITIVE_PATH_REGEX = new RegExp(
  [
    '(^|/)(\\.github|\\.devcontainer|auth|crypto|security)/',
    '(^|/)src/(webgl|webgpu|strands)/',
    '(^|/)CODEOWNERS$',
    '(^|/)(\\.npmrc|renovate\\.json)$',
    '(^|/)(package\\.json|package-lock\\.json|pnpm-lock\\.yaml|yarn\\.lock|bun\\.lockb?)$',
    '(^|/)(rollup\\.config\\..*|vite\\.config\\..*|tsconfig\\.json)$',
    '(^|/)(Dockerfile.*|Makefile)$',
  ].join('|'),
  'i',
);

/**
 * Evaluates a pull request against the converged BRD-1413-03 fail-closed pr-admission-gate rules.
 */
export function evaluatePrAdmission(input: PrSimulationInput): PrAdmissionVerdict {
  if (TRUSTED_ASSOCIATIONS.has(input.authorAssociation)) {
    return {
      allowed: true,
      status: 'PASSED',
      labels: [],
      reasons: ['Trusted maintainer association bypassed external friction gate.'],
      matchedSensitivePaths: [],
    };
  }

  if (input.isBot && input.botLogin && TRUSTED_BOTS.has(input.botLogin)) {
    return {
      allowed: true,
      status: 'PASSED',
      labels: [],
      reasons: [`Allowlisted automation bot (${input.botLogin}) permitted.`],
      matchedSensitivePaths: [],
    };
  }

  if (input.changedFilesCount > 3000) {
    return {
      allowed: false,
      status: 'BLOCKED',
      labels: ['needs-maintainer-triage', 'unverified-external'],
      reasons: [
        `PR modifies ${input.changedFilesCount} files (exceeds GitHub 3,000-file listFiles API ceiling).`,
      ],
      matchedSensitivePaths: [],
    };
  }

  const matchedSensitivePaths: string[] = [];
  for (const f of input.files) {
    if (SENSITIVE_PATH_REGEX.test(f.filename)) {
      matchedSensitivePaths.push(f.filename);
    }
    if (f.previous_filename && SENSITIVE_PATH_REGEX.test(f.previous_filename)) {
      matchedSensitivePaths.push(`${f.previous_filename} (renamed -> ${f.filename})`);
    }
  }
  const touchesSensitive = matchedSensitivePaths.length > 0;

  const issueMatches = [...(input.prBody || '').matchAll(/\b(?:closes|fixes|refs)\s+#(\d+)\b/gi)];
  const issueMap = new Map(input.issues.map((iss) => [iss.number, iss]));
  let hasApprovedIssue = false;

  for (const m of issueMatches.slice(0, 5)) {
    const num = Number(m[1]);
    const issue = issueMap.get(num);
    if (
      issue &&
      issue.state === 'open' &&
      !issue.isPullRequest &&
      issue.labels.includes('accepted-for-pr')
    ) {
      hasApprovedIssue = true;
      break;
    }
  }

  const labelsToAdd: string[] = [];
  const reasons: string[] = [];

  if (touchesSensitive) {
    labelsToAdd.push('touches-sensitive-path');
    reasons.push('Modifies security, renderer (webgl/webgpu/strands), build, or dependency files');
  }
  if (!hasApprovedIssue) {
    labelsToAdd.push('missing-approved-issue');
    reasons.push('No open linked issue labeled `accepted-for-pr`');
  }

  if (reasons.length > 0) {
    return {
      allowed: false,
      status: 'BLOCKED',
      labels: ['needs-maintainer-triage', 'unverified-external', ...labelsToAdd],
      reasons,
      matchedSensitivePaths,
    };
  }

  return {
    allowed: true,
    status: 'PASSED',
    labels: [],
    reasons: ['External PR references an open `accepted-for-pr` issue and avoids sensitive paths.'],
    matchedSensitivePaths: [],
  };
}

/**
 * Audits HTML or script tags for floating CDN versions and missing Subresource Integrity (SRI) hashes.
 */
export function auditCdnImports(htmlOrSnippet: string): CdnFinding[] {
  const findings: CdnFinding[] = [];
  const scriptTagRe = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
  let match: RegExpExecArray | null;

  while ((match = scriptTagRe.exec(htmlOrSnippet)) !== null) {
    const fullTag = match[0];
    const url = match[1].trim();
    const isRemote = /^https?:\/\//i.test(url);
    if (!isRemote) continue;

    if (/^http:\/\//i.test(url)) {
      findings.push({
        url,
        severity: 'high',
        issue: 'Insecure HTTP script URL',
        recommendation: 'Switch to HTTPS and pin an exact version with an SRI integrity hash.',
      });
    }

    // Detect floating major or latest tags such as p5@2, ml5@1, @latest, @next
    if (/@(?:\d+(?:\.\d+)?|latest|next|canary)(?:\/|$)/i.test(url) && !/@\d+\.\d+\.\d+/.test(url)) {
      findings.push({
        url,
        severity: 'high',
        issue: 'Floating CDN version tag detected',
        recommendation:
          'Pin an exact semver release (e.g. p5@1.9.3 instead of p5@2 or @latest) to prevent silent upstream mutations.',
      });
    }

    if (!/\bintegrity\s*=\s*["']sha(?:256|384|512)-[^"']+["']/i.test(fullTag)) {
      findings.push({
        url,
        severity: 'medium',
        issue: 'Missing Subresource Integrity (SRI) attribute',
        recommendation:
          'Add integrity="sha384-..." and crossorigin="anonymous" so compromised CDN artifacts fail closed.',
      });
    }
  }

  return findings;
}

export const THREAT_MATRIX = [
  {
    vector: 'Inbound Code Flood',
    mechanism: 'AI-generated PRs, hallucinated dependencies ("slopsquatting"), unreviewed synthetic commits',
    exposure: 'High-volume PRs touching src/webgl/, src/strands/, package.json, or lockfiles',
    control: 'pr-admission-gate.yml + .npmrc',
  },
  {
    vector: 'Automated Vulnerability Probing',
    mechanism: 'LLM-assisted variant scanning flooding repos with unverified narratives or low-signal CVEs',
    exposure: 'Maintainer triage exhaustion across core, p5.sound, and WebGPU experimental issues',
    control: 'SECURITY.md intake contract + isolated runners',
  },
  {
    vector: 'Maintainer & Supply-Chain Exhaustion',
    mechanism: 'Small teams absorbing enterprise/bot traffic; compromised upstream packages & static tokens',
    exposure: 'Tier-0 packages (Tone.js, Rollup plugins) and token-based npm publish',
    control: 'renovate.json cooldowns + OIDC publishing',
  },
];

export const ROLLOUT_PHASES: RolloutPhase[] = [
  {
    id: 'phase-1',
    phase: '1. Shadow Baseline',
    timeline: 'Days 1–14',
    actions:
      'Generate SBOMs; stand up registry proxy with OSV/yank sync; run cooldowns & PR gate in warn mode; catalog Playwright allowlists.',
    exitCriteria: 'Baseline noise measured; zero false-positive blocks on legitimate dev tooling.',
  },
  {
    id: 'phase-2',
    phase: '2. Enforce Ingestion & Gates',
    timeline: 'Days 15–28',
    actions:
      'Commit .npmrc, renovate.json, and pr-admission-gate.yml as required check; enable CVE & untracked-fix bypass labels; publish SECURITY.md & OIDC.',
    exitCriteria: 'Lifecycle scripts blocked on CI & laptops; external PRs gated on accepted-for-pr.',
  },
  {
    id: 'phase-3',
    phase: '3. Mirror Verification',
    timeline: 'Days 29–60',
    actions:
      'Run offline build and Playwright test fire-drills against mirrored Tier-0 dependencies with --network=none; scope co-maintenance hours.',
    exitCriteria: 'Verified zero-rot local mirrors; active remediation plan for fragile Tier-0 packages.',
  },
  {
    id: 'phase-4',
    phase: '4. Governance & Sustainability',
    timeline: 'Days 60–180',
    actions:
      'Lock maintainer grants/retainers (Sovereign Tech Fund model); enforce 90-day expiring risk exceptions tied to funded milestones.',
    exitCriteria: 'Sustainable funding or engineering allocation secured for bus_factor <= 2 deps.',
  },
];

export const HARDENING_FILES: HardeningFileAsset[] = [
  {
    id: 'npmrc',
    filename: '.npmrc',
    title: 'Lifecycle Script Blocking Baseline',
    summary: 'Blocks preinstall/install/postinstall across both CI runners and contributor laptops.',
    content: `# .npmrc — Converged BRD-1413-03 Supply-Chain Baseline
# Enforces lifecycle script blocking on both developer workstations and CI runners.
ignore-scripts=true

# Enforce lockfile usage so dependency integrity hashes remain verifiable.
package-lock=true`,
  },
  {
    id: 'renovate',
    filename: 'renovate.json',
    title: '10-Day Cooldown + SHA Pinning',
    summary: 'Enforces minimumReleaseAge with immediate security-cve-critical-verified bypass and Tier-0 review.',
    content: `{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": [
    "config:recommended",
    "helpers:pinGitHubActionDigests"
  ],
  "minimumReleaseAge": "10 days",
  "internalChecksFilter": "strict",
  "vulnerabilityAlerts": {
    "enabled": true,
    "minimumReleaseAge": null,
    "labels": ["security-cve-critical-verified"]
  },
  "prConcurrentLimit": 5,
  "packageRules": [
    {
      "description": "Pin all GitHub Actions to immutable 40-char commit SHAs",
      "matchManagers": ["github-actions"],
      "pinDigests": true
    },
    {
      "description": "Group non-major devDependencies to reduce triage load",
      "matchDepTypes": ["devDependencies"],
      "matchUpdateTypes": ["minor", "patch"],
      "groupName": "dev-dependencies-non-major"
    },
    {
      "description": "Require manual AppSec/steward review on major upgrades to Tier-0 deps",
      "matchPackageNames": ["tone", "rollup", "esbuild", "@playwright/test"],
      "matchUpdateTypes": ["major"],
      "labels": ["needs-maintainer-triage", "tier0-major-upgrade"]
    }
  ]
}`,
  },
  {
    id: 'pr-gate',
    filename: '.github/workflows/pr-admission-gate.yml',
    title: 'Fail-Closed PR Admission Gate',
    summary: 'Paginates all files, blocks >3,000-file padding & rename evasion, and requires accepted-for-pr.',
    content: `name: pr-admission-gate
on:
  pull_request_target:
    types: [opened, synchronize, reopened, edited]

permissions:
  pull-requests: write
  issues: read
  contents: read

jobs:
  check-contributor-friction:
    runs-on: ubuntu-latest
    steps:
      - name: Gate unverified external PRs (fail-closed)
        uses: actions/github-script@60a0d83039c74a4aee543508d2ffcb1c3799cdea # v7.0.1`,
  },
  {
    id: 'security-md',
    filename: 'SECURITY.md',
    title: 'Vulnerability Intake Contract',
    summary: 'Defines private reporting SLA, In-Scope/Out-of-Scope boundaries, and code-inspection track.',
    content: `# Security Policy & Vulnerability Intake Contract

- Private Reporting: GitHub Private Vulnerability Reporting (5-day ack SLA).
- In-Scope: Sandbox escapes, XSS, supply-chain/CDN integrity, core WebGL/WebGPU/p5.sound flaws.
- Out-of-Scope: User-authored sketch loops or unverified LLM scanner narratives.
- Code-Inspection Track: Exact file, line numbers, and broken invariant when offline PoC is impractical.`,
  },
];

export const PR_SIM_PRESETS: Array<{
  id: string;
  label: string;
  input: PrSimulationInput;
}> = [
  {
    id: 'rename-evasion',
    label: 'Rename Evasion (src/webgl/)',
    input: {
      authorAssociation: 'FIRST_TIME_CONTRIBUTOR',
      changedFilesCount: 2,
      files: [
        {filename: 'docs/notes.md', previous_filename: 'src/webgl/p5.RendererGL.js'},
        {filename: 'README.md'},
      ],
      prBody: 'Fixes #412',
      issues: [{number: 412, state: 'open', labels: ['accepted-for-pr']}],
    },
  },
  {
    id: 'padding-attack',
    label: 'API Limit Padding (>3,000 files)',
    input: {
      authorAssociation: 'NONE',
      changedFilesCount: 3120,
      files: [{filename: 'docs/typo.md'}],
      prBody: 'Refs #1',
      issues: [{number: 1, state: 'open', labels: ['accepted-for-pr']}],
    },
  },
  {
    id: 'unapproved-issue',
    label: 'Missing accepted-for-pr Label',
    input: {
      authorAssociation: 'CONTRIBUTOR',
      changedFilesCount: 1,
      files: [{filename: 'docs/tutorial.md'}],
      prBody: 'Closes #88',
      issues: [{number: 88, state: 'open', labels: ['triage']}],
    },
  },
  {
    id: 'approved-external',
    label: 'Valid External PR (Passes)',
    input: {
      authorAssociation: 'FIRST_TIME_CONTRIBUTOR',
      changedFilesCount: 2,
      files: [{filename: 'docs/optimize-sketches.md'}, {filename: 'examples/particles.js'}],
      prBody: 'Closes #204',
      issues: [{number: 204, state: 'open', labels: ['accepted-for-pr']}],
    },
  },
];
