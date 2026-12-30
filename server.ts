/* tslint:disable */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {GoogleGenAI} from '@google/genai';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {performance} from 'perf_hooks';
import {fileURLToPath} from 'url';
import {
  evaluateEpochCommand,
  evaluateSketchGuardSpine,
  VaaraReceipt,
  verifyVaaraReceiptChain,
} from './lib/governanceGate';
import {
  FORMAL_PAPER_PRIMITIVES,
  MATH_SLAB_LAYERS,
  runMathSlabProofSuite,
} from './lib/mathSlab';
import {POCKET_KNIFE_CARTRIDGES} from './lib/cartridges';
import {
  formatSentinelDcrBatch,
  normalizeTelemetryPacket,
  validateExternalEndpointUrl,
} from './lib/enterpriseConnectors';
import {pinnedSafeFetch} from './lib/ssrfGuard';
import {VeklomOTelGenAiTracer} from './lib/otelGenAi';
import {Ed25519ReceiptSigner} from './lib/receiptSigner';
import {DemoFairUsageGuard} from './lib/rateLimiter';
import {MultiAgentAuthorityStore} from './lib/multiAgentAuthority';
import {
  evaluateConstructiveEpistemicState,
  evaluateGateEpistemicBoundary,
  restoreEpistemicState,
  serializeEpistemicState,
} from './lib/epistemicMathGate';
import {
  compileWorkflowOnce,
  evaluateSurfaceSelectionGate,
  replayWorkflowZeroInference,
} from './lib/paradigmProof';
import {evaluateAndSignSpinalCheck} from './lib/spinalSignedReceipt';
import {evaluateNativeStateGovernanceLoop} from './lib/nativeStateGovernanceLoop';
import {
  CENTERPIECE_SCENARIOS,
  ISO_MATRIX,
  SEMM_AUDITS,
  computeRecombinantKinetics,
  runCenterpieceScenarioDemo,
  runSemmelweisIsoBareMetalBenchmark,
} from './lib/semmelweisIsoEngine';
import {renderIsoCenterpieceHtml} from './lib/isoCenterpiecePage';
import {
  BusinessPlanTierId,
  CANONICAL_VEKLOM_ENS,
  CANONICAL_VEKLOM_TREASURY,
  createStripeCheckoutSession,
  resolveCanonicalX402PayTo,
  SUPPORTED_X402_NETWORKS,
  USDC_CONTRACTS,
  VEKLOM_BUSINESS_PLAN,
  verifyStripeWebhookSignature,
  X402Gateway,
} from './lib/x402StripeBridge';
import {runRedTeamCorpus} from './lib/redteamCorpus';
import {
  buildMcpToolResult,
  MCP_DISCOVERY_CACHE,
  MCP_PROTOCOL_VERSION,
  MCP_TOOL_MANIFEST,
  SUPPORTED_MCP_PROTOCOL_VERSIONS,
  validateMcpRpcRequest,
} from './lib/mcpContract';
import {
  createKrigingField,
  type SpatialPoint,
  type SpatialSample,
  type VariogramModel,
} from './lib/geostats';
import {
  ATOMIC_STREAM_PROTOCOL,
  AtomicPriorityLaneManager,
  buildAtomicFrame,
  computeAtomicBackoffMs,
  isRetryableStreamError,
  normalizePriorityTier,
  QUANTUM_API_ADAPTER_MANIFEST,
  QUANTUM_PQC_SUITE,
  resolveFallbackModelChain,
} from './lib/atomicQuantumStream';
import {
  CerasAdapterModule,
  DEFAULT_CERAS_ADAPTERS,
  evaluateCerasVsLora,
  evaluateSekedGovernor,
  GOLDEN_MEAN_EQUILIBRIUM,
  MlDsaAsyncQueue,
  normalizeSekedPrimitives,
  SekedPrimitives,
} from './lib/sekedGovernor';
import {isDistBuildFresh, isStaticAssetPath} from './lib/bootResilience';
import {
  analyzeHwinfoSession,
  buildWindowsHwinfoProtocolScript,
  HwinfoSessionAnalysis,
  PROBOOK_440_G8_BASELINE,
} from './lib/hwinfoTelemetry';
import {
  calculateCommercialQuote,
  CommercialTier,
  resolveScopedWebMcpTools,
  runFiveStepGovernedDemo,
  validateWhiteLabelConfig,
} from './lib/m2mEconomy';
import {
  buildFullStackProvenanceReceipt,
  CatalogModel,
  CURATED_MODEL_CATALOG,
  DEFAULT_OPENROUTER_MODEL_ID,
  evaluateSelectiveEscalation,
  isValidOpenRouterModelId,
  mergeModelCatalogs,
  normalizeOpenRouterApiModel,
  OPENROUTER_CHAT_ENDPOINT,
  OPENROUTER_MODELS_ENDPOINT,
} from './lib/openrouter';
import {
  evaluateBrezolinSolvency,
  evaluateDualLeaseStatus,
  evaluateDynamicHepoeGuard,
  evaluateGreenSarcTrajectory,
  evaluateTwoPlaneCartridgeSuite,
  OperatingLeaseMode,
  PrefixLockCacheGate,
  Ring3MonotonicArena,
  runConstantTimeLutFalsifier,
  runRcpt1423VerificationSuite,
  ShadowOverlayManager,
  SpscRingBuffer32,
  TieredProofTraceCache,
} from './lib/rcptSuperpowers';
import {
  isValidUnifiedSessionId,
  UNIFIED_SESSION_DEFAULT_ID,
  UnifiedSessionAuthorityStore,
} from './lib/unifiedSessionContract';
import {forwardUnifiedReceiptToConsole} from './lib/operatorConsoleBridge';
import {
  ConnectedWorkspaceAuthorityStore,
  runConcurrentGovernanceBenchmark,
  runConcurrentGovernanceMatrix,
  runGovernedActionBenchmark,
  sanitizeWorkspaceId,
  UNIVERSAL_CREATION_STARTERS,
  WorkspaceEdition,
} from './lib/connectedWorkspaces';
import {renderCommandFactoryHtml} from './lib/commandFactoryPage';

// Prevent transient upstream errors from terminating the Express/Vite runtime
process.on('unhandledRejection', (reason) => {
  console.error('[VEKLOM Server] Unhandled promise rejection (kept alive):', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[VEKLOM Server] Uncaught exception (kept alive):', err);
});

function stripHttpOptions(val: any): any {
  if (!val || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map(stripHttpOptions);
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(val)) {
    if (
      k === 'httpOptions' ||
      k === 'http_options' ||
      k === '__proto__' ||
      k === 'constructor' ||
      k === 'prototype' ||
      k === 'cachedContent' ||
      k === 'cached_content' ||
      k === 'fileSearch' ||
      k === 'file_search' ||
      k === 'corpora' ||
      k === 'semanticRetriever' ||
      k === 'semantic_retriever'
    ) {
      continue;
    }
    if ((k === 'fileData' || k === 'file_data') && v && typeof v === 'object') {
      const rawU = (v as any).fileUri ?? (v as any).file_uri;
      const u = typeof rawU === 'string' ? rawU.trim() : '';
      if (!/^https:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\//i.test(u)) {
        continue;
      }
    }
    out[k] = stripHttpOptions(v);
  }
  return out;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 4100);

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!key) {
    throw new Error(
      'GEMINI_API_KEY or API_KEY environment variable is required on the server.',
    );
  }
  return key;
}

const MODEL_UPGRADES: Record<string, string> = {
  'gemini-3.8-flash': 'gemini-3.5-flash-lite',
  'gemini-2.5-flash': 'gemini-3.5-flash-lite',
  'gemini-2.5-pro': 'gemini-3.5-flash-lite',
  'gemini-2.5-pro-exp-03-25': 'gemini-3.5-flash-lite',
  'gemini-3-pro-preview': 'gemini-3.1-pro-preview',
  'gemini-2.0-flash': 'gemini-3.5-flash-lite',
  'gemini-2.0-flash-exp': 'gemini-3.5-flash-lite',
  'gemini-2.0-flash-preview-image-generation': 'gemini-3.1-flash-lite-image',
};

const atomicLaneManager = new AtomicPriorityLaneManager();

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise.finally(() => {
      if (timer) clearTimeout(timer);
    }),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    }),
  ]);
}

const ALLOWED_MODEL_RE =
  /^(?!.*\.\.)(?:models\/)?(?:gemini-|imagen-|veo-|lyria-|learnlm-|text-embedding-|gemini-embedding-)[a-zA-Z0-9._-]+$/;

function resolveModel(model?: string): string {
  const candidate = !model
    ? 'gemini-helium'
    : MODEL_UPGRADES[model] || model;
  if (!ALLOWED_MODEL_RE.test(candidate)) {
    throw new Error(`Disallowed model: ${candidate}`);
  }
  return candidate;
}

function getAI(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: getApiKey(),
    httpOptions: {headers: {'User-Agent': 'veklom-agent-in-a-box'}},
  });
}

function serializeResponse(response: any) {
  return {
    text: response?.text ?? '',
    candidates: response?.candidates ?? [],
    functionCalls: response?.functionCalls ?? undefined,
    groundingMetadata:
      response?.candidates?.[0]?.groundingMetadata ?? undefined,
    usageMetadata: response?.usageMetadata ?? undefined,
    promptFeedback: response?.promptFeedback ?? undefined,
  };
}

function normalizeMessage(msg: any): any {
  if (Array.isArray(msg)) {
    return msg.map((item) => {
      if (
        item &&
        typeof item === 'object' &&
        'role' in item &&
        'text' in item &&
        !('parts' in item)
      ) {
        return {text: item.text};
      }
      return item;
    });
  }
  return msg;
}

// --- Real Event-Loop Lag Sampler ---
let measuredEventLoopLagMs = 0.2;
const LAG_TICK_MS = 250;
let lastLagTick = performance.now();
setInterval(() => {
  const now = performance.now();
  const drift = Math.max(0, now - lastLagTick - LAG_TICK_MS);
  measuredEventLoopLagMs = Number(
    (measuredEventLoopLagMs * 0.6 + drift * 0.4).toFixed(2),
  );
  lastLagTick = now;
}, LAG_TICK_MS).unref();

// --- Enterprise Workspace CRUD Store (Bounded, Validated) ---
interface WorkspaceRecord {
  id: string;
  label: string;
  source: 'BigQuery' | 'Snowflake' | 'Redshift' | 'PostgreSQL' | 'LiveApp';
  value: number;
  unit: string;
  updatedAt: string;
}

const MAX_RECORDS = 200;
let eStopHalted = false;
let gateAuditCount = 0;

const workspaceRecords: WorkspaceRecord[] = [
  {
    id: 'rec-bq-01',
    label: 'Edge WebGPU Offload',
    source: 'BigQuery',
    value: 78.4,
    unit: '%',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rec-sf-02',
    label: 'Arrow Buffer Throughput',
    source: 'Snowflake',
    value: 94.2,
    unit: 'GB/s',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rec-rs-03',
    label: 'SCITT Receipt Verification',
    source: 'Redshift',
    value: 99.8,
    unit: '%',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rec-pg-04',
    label: 'Cloud Cost Reduction',
    source: 'PostgreSQL',
    value: 72.5,
    unit: '%',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rec-app-05',
    label: 'Plane-2 LUT Pass Rate',
    source: 'LiveApp',
    value: 100.0,
    unit: '%',
    updatedAt: new Date().toISOString(),
  },
];

const ALLOWED_SOURCES = new Set<WorkspaceRecord['source']>([
  'BigQuery',
  'Snowflake',
  'Redshift',
  'PostgreSQL',
  'LiveApp',
]);

function isSafeExternalUrl(rawUrl: string, allowLocalhost: boolean): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    const isPrivateOrLocal =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('169.254.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
    if (isPrivateOrLocal && !allowLocalhost) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 2);
  app.use(
    express.json({
      limit: '50mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );
  app.use((req, res, next) => {
    // Allow embedding inside preview iframe and Firebase Google Sign-In popup
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (req.method === 'GET' && (req.path === '/' || req.path.endsWith('.html'))) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    }
    if (req.body && typeof req.body === 'object') {
      req.body = stripHttpOptions(req.body);
    }
    next();
  });

  // Self-healing cleanup for any browser that previously registered VitePWA dev-sw.js or sw.js
  if (process.env.NODE_ENV !== 'production') {
    const swCleanupScript = `
        self.addEventListener('install', () => self.skipWaiting());
        self.addEventListener('activate', (event) => {
          event.waitUntil((async () => {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
            await self.registration.unregister();
          })());
        });
      `;
    app.get(['/dev-sw.js', '/sw.js'], (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(swCleanupScript);
    });
  }

  // Authoritative Monotonic System Epoch (E_sys) + Vaara Decision-Execution Receipt Log
  const epochState = {
    systemEpoch: 1,
    nextSeq: 0,
    seenKeys: new Set<string>(),
  };
  const vaaraReceipts: VaaraReceipt[] = [];
  const MAX_VAARA_RECEIPTS = 120;

  // Authoritative Shared Intent & Evidence Store (VEKLOM-UNIFIED-SESSION-001)
  const receiptSigner = new Ed25519ReceiptSigner();
  const x402Gateway = new X402Gateway();
  const x402Network = (process.env.X402_NETWORK === 'eip155:8453' ? 'eip155:8453' : 'eip155:84532') as
    | 'eip155:8453'
    | 'eip155:84532';
  const x402PayTo = resolveCanonicalX402PayTo(process.env.X402_PAY_TO_ADDRESS);
  const stripeEntitlements: Array<{
    eventId: string;
    tier: string;
    seats: number;
    customerEmail?: string;
    activatedAtIso: string;
  }> = [];
  const multiAgentStore = new MultiAgentAuthorityStore({
    getEStopHalted: () => eStopHalted,
    signer: receiptSigner,
  });
  const unifiedSessionStore = new UnifiedSessionAuthorityStore({
    getEStopHalted: () => eStopHalted,
    getSystemEpoch: () => epochState.systemEpoch,
    signDigest: (digest) => receiptSigner.signReceiptDigest(digest),
  });
  const otelTracer = new VeklomOTelGenAiTracer();
  const demoFairUsage = new DemoFairUsageGuard({
    maxRequestsPerWindow: Number(process.env.VEKLOM_RATE_LIMIT_PER_MIN || 30),
    maxConcurrentPerIp: Number(process.env.VEKLOM_MAX_CONCURRENT_PER_IP || 4),
    maxConcurrentGlobal: Number(process.env.VEKLOM_MAX_CONCURRENT_GLOBAL || 24),
    dailyRequestCap: Number(process.env.VEKLOM_DAILY_DEMO_REQUEST_CAP || 500),
    dailyTokenCap: Number(process.env.VEKLOM_DAILY_DEMO_TOKEN_CAP || 500_000),
  });
  if (process.env.VEKLOM_PROVIDER_KILL_SWITCH === '1') {
    demoFairUsage.setProviderShutdown(true);
  }

  const applyAiFairUsageGuard: express.RequestHandler = (req, res, next) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const admission = demoFairUsage.tryAcquire(clientIp, 1024);
    if (!admission.allowed) {
      if (admission.retryAfterSec) {
        res.setHeader('Retry-After', String(admission.retryAfterSec));
      }
      res.status(admission.httpStatus).json({
        error: admission.reason,
        code: admission.code,
        fairUsage: demoFairUsage.getSnapshot(),
      });
      return;
    }
    let released = false;
    const releaseOnce = () => {
      if (released) return;
      released = true;
      demoFairUsage.release(clientIp);
    };
    res.on('finish', releaseOnce);
    res.on('close', releaseOnce);
    next();
  };

  app.use(
    [
      '/api/chat',
      '/api/chat-stream',
      '/api/generate-content',
      '/api/generate-content-stream',
      '/api/generate-images',
      '/api/openrouter/chat',
      '/api/orchestrate',
    ],
    applyAiFairUsageGuard,
  );

  app.get('/api/admin/fair-usage', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(demoFairUsage.getSnapshot());
  });

  app.post('/api/admin/provider-kill-switch', (req, res) => {
    demoFairUsage.setProviderShutdown(Boolean(req.body?.shutdown));
    res.json({
      ok: true,
      fairUsage: demoFairUsage.getSnapshot(),
    });
  });

  function recordVaaraPair(
    decisionReceipt: VaaraReceipt,
    executionReceipt: VaaraReceipt,
  ) {
    vaaraReceipts.push(decisionReceipt, executionReceipt);
    while (vaaraReceipts.length > MAX_VAARA_RECEIPTS) {
      vaaraReceipts.shift();
    }
  }

  // Seed genesis boot receipt pair so Proof Slab immediately has a verifiable chain
  const genesis = evaluateEpochCommand(
    {
      commandEpoch: 2,
      action: 'POLICY_SEAL',
      idempotencyKey: 'genesis-veklom-boot',
    },
    epochState,
  );
  recordVaaraPair(genesis.decisionReceipt, genesis.executionReceipt);

  // Authoritative Seked 100,000-State Deterministic Governor + CERAS + Async ML-DSA Deli-Ticket Queue
  let sekedCoordinates: SekedPrimitives = {...GOLDEN_MEAN_EQUILIBRIUM};
  const cerasAdapters: CerasAdapterModule[] = DEFAULT_CERAS_ADAPTERS.map((a) => ({...a}));
  const mlDsaQueue = new MlDsaAsyncQueue(40);
  const genesisSeked = evaluateSekedGovernor(sekedCoordinates, {eStopHalted});
  mlDsaQueue.enqueue({
    stateId: genesisSeked.stateId,
    directive: genesisSeked.directive,
    payloadDigest: genesisSeked.rfc8785Digest,
    controlLoopLatencyMs: genesisSeked.controlLoopLatencyMs,
    simulatedCryptoWorkMs: 65,
  });

  app.get('/api/seked/state', (_req, res) => {
    const evaluation = evaluateSekedGovernor(sekedCoordinates, {eStopHalted});
    res.json({
      evaluation,
      ceras: {
        adapters: cerasAdapters,
        summary: evaluateCerasVsLora(cerasAdapters, 32),
      },
      mlDsaQueue: mlDsaQueue.getSnapshot(),
      systemEpoch: epochState.systemEpoch,
      eStopHalted,
      timestampIso: new Date().toISOString(),
    });
  });

  app.post('/api/seked/evaluate', (req, res) => {
    const nextCoords = normalizeSekedPrimitives({
      energy: req.body?.energy ?? sekedCoordinates.energy,
      resistance: req.body?.resistance ?? sekedCoordinates.resistance,
      clarity: req.body?.clarity ?? sekedCoordinates.clarity,
      drive: req.body?.drive ?? sekedCoordinates.drive,
      stability: req.body?.stability ?? sekedCoordinates.stability,
    });
    sekedCoordinates = nextCoords;
    const evaluation = evaluateSekedGovernor(sekedCoordinates, {eStopHalted});
    const simulatedCryptoWorkMs =
      typeof req.body?.simulatedCryptoWorkMs === 'number' &&
      Number.isFinite(req.body.simulatedCryptoWorkMs)
        ? req.body.simulatedCryptoWorkMs
        : 120;

    const ticket = mlDsaQueue.enqueue({
      stateId: evaluation.stateId,
      directive: evaluation.directive,
      payloadDigest: evaluation.rfc8785Digest,
      controlLoopLatencyMs: evaluation.controlLoopLatencyMs,
      simulatedCryptoWorkMs,
    });

    res.json({
      evaluation,
      ticket,
      ceras: {
        adapters: cerasAdapters,
        summary: evaluateCerasVsLora(cerasAdapters, 32),
      },
      mlDsaQueue: mlDsaQueue.getSnapshot(),
      systemEpoch: epochState.systemEpoch,
      eStopHalted,
    });
  });

  app.post('/api/seked/ceras/toggle', (req, res) => {
    const adapterId = String(req.body?.adapterId || '').trim();
    const target = cerasAdapters.find((a) => a.id === adapterId);
    if (!target) {
      res.status(404).json({error: `Unknown CERAS adapter: ${adapterId}`});
      return;
    }
    target.active = !target.active;
    res.json({
      adapter: target,
      adapters: cerasAdapters,
      summary: evaluateCerasVsLora(cerasAdapters, 32),
    });
  });

  let latestHwinfoReport: HwinfoSessionAnalysis | null = null;

  app.get('/api/hardware/hwinfo', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      baseline: PROBOOK_440_G8_BASELINE,
      latestReport: latestHwinfoReport,
    });
  });

  app.get('/api/hardware/hwinfo/script', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="run-veklom-hwinfo-experiment.ps1"',
    );
    res.send(buildWindowsHwinfoProtocolScript());
  });

  app.post('/api/hardware/hwinfo/analyze', (req, res) => {
    const csvText = typeof req.body?.csvText === 'string' ? req.body.csvText : '';
    if (!csvText.trim()) {
      res.status(400).json({error: 'csvText is required (upload a HWiNFO Sensors-Only CSV).'});
      return;
    }
    if (csvText.length > 5_000_000) {
      res.status(413).json({error: 'CSV payload exceeds 5 MB ceiling.'});
      return;
    }
    const sourceKind =
      req.body?.sourceKind === 'synthetic-self-test'
        ? 'synthetic-self-test'
        : 'real-hwinfo-csv';
    const sourceLabel = String(
      req.body?.sourceLabel ||
        (sourceKind === 'synthetic-self-test'
          ? 'Synthetic Self-Test Fixture (Not Live Hardware)'
          : 'HWiNFO Sensors-Only CSV'),
    ).slice(0, 120);
    const explicitSplitRatio =
      typeof req.body?.explicitSplitRatio === 'number'
        ? req.body.explicitSplitRatio
        : undefined;

    const report = analyzeHwinfoSession(csvText, {
      sourceKind,
      sourceLabel,
      explicitSplitRatio,
    });

    if (report.sampleCount === 0) {
      res.status(422).json({
        error: 'No valid HWiNFO sensor rows parsed from CSV.',
        warnings: report.warnings,
      });
      return;
    }

    latestHwinfoReport = report;
    gateAuditCount++;
    res.json({
      baseline: PROBOOK_440_G8_BASELINE,
      report,
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      hasKey: Boolean(process.env.GEMINI_API_KEY || process.env.API_KEY),
      eStopHalted,
    });
  });

  // --- Real Host & Runtime Telemetry Endpoint ---
  app.get('/api/telemetry', (_req, res) => {
    const mem = process.memoryUsage();
    const load = os.loadavg();
    res.json({
      timestampIso: new Date().toISOString(),
      pid: process.pid,
      nodeVersion: process.version,
      platform: `${os.platform()} ${os.arch()}`,
      cpuCount: os.cpus().length,
      loadAvg1m: Number((load[0] || 0).toFixed(2)),
      uptimeSec: Math.round(process.uptime()),
      eventLoopLagMs: measuredEventLoopLagMs,
      memory: {
        rssMb: Number((mem.rss / (1024 * 1024)).toFixed(2)),
        heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(2)),
        heapTotalMb: Number((mem.heapTotal / (1024 * 1024)).toFixed(2)),
      },
      workspaceRecordCount: workspaceRecords.length,
      gateAuditCount,
      eStopHalted,
      systemEpoch: epochState.systemEpoch,
      vaaraReceiptCount: vaaraReceipts.length,
    });
  });

  // --- Human E-Stop (Epoch-Fenced HTTP 423 Kill Switch) ---
  app.get('/api/e-stop', (_req, res) => {
    res.json({
      halted: eStopHalted,
      statusCode: eStopHalted ? 423 : 200,
      systemEpoch: epochState.systemEpoch,
    });
  });

  app.post('/api/e-stop', (req, res) => {
    const nextState = Boolean(req.body?.halted);
    const requestedEpoch =
      typeof req.body?.commandEpoch === 'number'
        ? req.body.commandEpoch
        : epochState.systemEpoch + 1;
    const idempotencyKey =
      typeof req.body?.idempotencyKey === 'string' && req.body.idempotencyKey.trim()
        ? req.body.idempotencyKey.trim()
        : `estop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

    const verdict = evaluateEpochCommand(
      {
        commandEpoch: requestedEpoch,
        action: nextState ? 'ESTOP_HALT' : 'ESTOP_CLEAR',
        idempotencyKey,
      },
      epochState,
    );
    recordVaaraPair(verdict.decisionReceipt, verdict.executionReceipt);

    if (!verdict.accepted) {
      res.status(423).json({
        halted: eStopHalted,
        systemEpoch: epochState.systemEpoch,
        accepted: false,
        message: verdict.reason,
        decisionReceipt: verdict.decisionReceipt,
        executionReceipt: verdict.executionReceipt,
      });
      return;
    }

    eStopHalted = nextState;
    res.status(eStopHalted ? 423 : 200).json({
      halted: eStopHalted,
      systemEpoch: epochState.systemEpoch,
      accepted: true,
      message: eStopHalted
        ? `Human E-Stop (HTTP 423) sealed at Epoch E_sys=${epochState.systemEpoch}.`
        : `E-Stop cleared at Epoch E_sys=${epochState.systemEpoch}.`,
      decisionReceipt: verdict.decisionReceipt,
      executionReceipt: verdict.executionReceipt,
    });
  });

  app.post('/api/governance/epoch', (req, res) => {
    const commandEpoch = Number(req.body?.commandEpoch);
    const rawAction = String(req.body?.action || 'POLICY_SEAL');
    const action = (
      ['ESTOP_HALT', 'ESTOP_CLEAR', 'MODE_SWITCH', 'POLICY_SEAL'].includes(rawAction)
        ? rawAction
        : 'POLICY_SEAL'
    ) as 'ESTOP_HALT' | 'ESTOP_CLEAR' | 'MODE_SWITCH' | 'POLICY_SEAL';
    const idempotencyKey = String(
      req.body?.idempotencyKey || `epoch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    );

    const verdict = evaluateEpochCommand(
      {commandEpoch, action, idempotencyKey},
      epochState,
    );
    recordVaaraPair(verdict.decisionReceipt, verdict.executionReceipt);

    if (verdict.accepted && action === 'ESTOP_HALT') eStopHalted = true;
    if (verdict.accepted && action === 'ESTOP_CLEAR') eStopHalted = false;

    res.status(verdict.httpStatus).json({
      ...verdict,
      eStopHalted,
    });
  });

  app.get('/api/governance/receipts', (_req, res) => {
    const verification = verifyVaaraReceiptChain(vaaraReceipts);
    res.json({
      systemEpoch: epochState.systemEpoch,
      eStopHalted,
      verification,
      receipts: vaaraReceipts.slice(-20).reverse(),
      totalCount: vaaraReceipts.length,
    });
  });

  // --- OpenRouter Catalog Cache & Live Superpowers State (Server-Side) ---
  let cachedOpenRouterLiveModels: CatalogModel[] = [];
  let openRouterCatalogFetchedAtMs = 0;
  const serverRing3Arena = new Ring3MonotonicArena();
  const serverShadowOverlay = new ShadowOverlayManager();
  const serverSpscRing32 = new SpscRingBuffer32();
  serverSpscRing32.runBurstSimulation(2048, 4);
  const serverPrefixLockGate = new PrefixLockCacheGate();
  serverPrefixLockGate.lookupOrComputeTrace('CE-VER-01', 1423);
  serverPrefixLockGate.lookupOrComputeTrace('CE-VER-01', 1423);
  const serverTieredCache = new TieredProofTraceCache(64);
  serverTieredCache.lookupOrStore({clauseKey: 'rcpt-1418-l1', clauseCount: 4, seeds: [1418, 2026]});
  serverTieredCache.lookupOrStore({clauseKey: 'rcpt-1418-l1', clauseCount: 4, seeds: [1418, 2026]});
  serverTieredCache.lookupOrStore({clauseKey: 'rcpt-1412-merkle', clauseCount: 18, seeds: [1412, 9901]});
  let latestCartridgeSuiteReport = evaluateTwoPlaneCartridgeSuite();
  let latestDynamicHepoeVerdict = evaluateDynamicHepoeGuard({
    hepoe: 0.14,
    elapsedMinutes: 12,
    monitorCpuPct: 3.4,
    busLatencyMs: 4.8,
  });
  const connectedWorkspaceStore = new ConnectedWorkspaceAuthorityStore();
  connectedWorkspaceStore.createWorkspaceDemo('classroom');
  let latestLutFalsifierReport = runConstantTimeLutFalsifier();
  let serverLeaseMode: OperatingLeaseMode = 'studio-120m';
  let serverLeaseStartedAtMs = Date.now();
  let serverMonotonicTick = 1;
  const serverStartedAtMs = Date.now();
  let latestRcpt1423Report = runRcpt1423VerificationSuite();

  async function fetchOpenRouterLiveModels(): Promise<CatalogModel[]> {
    const now = Date.now();
    if (now - openRouterCatalogFetchedAtMs < 5 * 60 * 1000 && cachedOpenRouterLiveModels.length > 0) {
      return cachedOpenRouterLiveModels;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const headers: Record<string, string> = {
        Accept: 'application/json',
        'User-Agent': 'VEKLOM-AgentInABox/5.0',
      };
      if (process.env.OPENROUTER_API_KEY) {
        headers.Authorization = `Bearer ${process.env.OPENROUTER_API_KEY}`;
      }
      const res = await fetch(OPENROUTER_MODELS_ENDPOINT, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
      if (!res.ok) return cachedOpenRouterLiveModels;
      const json: any = await res.json();
      const rows = Array.isArray(json?.data) ? json.data : [];
      const normalized: CatalogModel[] = [];
      for (const item of rows) {
        const m = normalizeOpenRouterApiModel(item);
        if (m) normalized.push(m);
        if (normalized.length >= 48) break;
      }
      cachedOpenRouterLiveModels = normalized;
      openRouterCatalogFetchedAtMs = now;
      return normalized;
    } catch {
      return cachedOpenRouterLiveModels;
    } finally {
      clearTimeout(timer);
    }
  }

  function buildProviderList() {
    const hasGemini = Boolean(process.env.GEMINI_API_KEY || process.env.API_KEY);
    const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY);
    const hasOpenAiCompat = Boolean(
      process.env.OPENAI_COMPAT_BASE_URL && process.env.OPENAI_COMPAT_API_KEY,
    );
    const hasOllama = Boolean(process.env.OLLAMA_BASE_URL);
    const defaultOrModel =
      process.env.OPENROUTER_MODEL && isValidOpenRouterModelId(process.env.OPENROUTER_MODEL)
        ? process.env.OPENROUTER_MODEL
        : DEFAULT_OPENROUTER_MODEL_ID;

    return [
      {
        id: 'gemini',
        label: 'Gemini Server Proxy',
        configured: hasGemini,
        locality: 'cloud',
        models: {
          builder: 'gemini-helium',
          breaker: 'gemini-helium',
          triage: 'gemini-3.5-flash-lite',
        },
        envHint: 'GEMINI_API_KEY',
      },
      {
        id: 'openrouter',
        label: 'OpenRouter Multi-Model Gateway',
        configured: hasOpenRouter,
        locality: 'cloud',
        models: {
          builder: defaultOrModel,
          breaker: 'deepseek/deepseek-r1',
          triage: 'openai/gpt-4.1-mini',
        },
        envHint: 'OPENROUTER_API_KEY',
      },
      {
        id: 'openai-compat',
        label: 'OpenAI-Compatible Custom Endpoint',
        configured: hasOpenAiCompat,
        locality: 'cloud',
        models: {
          builder: process.env.OPENAI_COMPAT_MODEL || 'gpt-4.1-mini',
          breaker: process.env.OPENAI_COMPAT_MODEL || 'gpt-4.1-mini',
          triage: process.env.OPENAI_COMPAT_MODEL || 'gpt-4.1-nano',
        },
        envHint: 'OPENAI_COMPAT_BASE_URL + OPENAI_COMPAT_API_KEY',
      },
      {
        id: 'ollama',
        label: 'Local Ollama / vLLM Endpoint',
        configured: hasOllama,
        locality: 'local-or-vpc',
        models: {
          builder: process.env.OLLAMA_MODEL || 'qwen2.5-coder:14b',
          breaker: process.env.OLLAMA_MODEL || 'llama3.2:latest',
          triage: process.env.OLLAMA_MODEL || 'qwen2.5-coder:7b',
        },
        envHint: 'OLLAMA_BASE_URL',
      },
    ];
  }

  // --- OpenRouter Model Catalog Discovery (Zero Key Exposure) ---
  app.get('/api/openrouter/models', async (req, res) => {
    const includeLive = req.query.live === '1';
    const live = includeLive ? await fetchOpenRouterLiveModels() : cachedOpenRouterLiveModels;
    const models = mergeModelCatalogs(CURATED_MODEL_CATALOG, live, 32);
    res.json({
      configured: Boolean(process.env.OPENROUTER_API_KEY),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.API_KEY),
      defaultOpenRouterModel:
        process.env.OPENROUTER_MODEL && isValidOpenRouterModelId(process.env.OPENROUTER_MODEL)
          ? process.env.OPENROUTER_MODEL
          : DEFAULT_OPENROUTER_MODEL_ID,
      liveCatalogCount: live.length,
      models,
    });
  });

  // --- OpenRouter Direct Governed Chat Proxy (Strict Allowlist + Provenance Receipt) ---
  app.post('/api/openrouter/chat', async (req, res) => {
    if (eStopHalted) {
      res.status(423).json({error: 'Human E-Stop (HTTP 423) is active.'});
      return;
    }
    const sekedCheck = evaluateSekedGovernor(sekedCoordinates, {eStopHalted});
    if (!sekedCheck.executionFirewallAllowed) {
      res.status(423).json({
        error: `Seked Governor HALT (State #${sekedCheck.stateId}): ${sekedCheck.overrideReason}`,
      });
      return;
    }

    const rawModel = String(req.body?.model || process.env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL_ID).trim();
    if (!isValidOpenRouterModelId(rawModel)) {
      res.status(400).json({error: `Invalid OpenRouter model identifier: ${rawModel}`});
      return;
    }

    const prompt = String(req.body?.prompt || '').slice(0, 60_000);
    const systemInstruction = String(req.body?.systemInstruction || '').slice(0, 12_000);
    const autoEscalate = req.body?.autoEscalate !== false;
    if (!prompt.trim()) {
      res.status(400).json({error: 'Prompt is required.'});
      return;
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY;
    const hasGemini = Boolean(process.env.GEMINI_API_KEY || process.env.API_KEY);
    const t0 = performance.now();

    if (!openRouterKey) {
      // Selective Escalation fallback to Gemini when OPENROUTER_API_KEY is not yet configured
      if (autoEscalate && hasGemini) {
        try {
          const escalation = evaluateSelectiveEscalation({
            currentModelId: rawModel,
            openRouterConfigured: false,
            geminiConfigured: true,
            autoEscalateEnabled: true,
            upstreamFailed: true,
          });
          const ai = getAI();
          const interaction = await ai.interactions.create({
            model: escalation.toModelId,
            input: prompt,
            system_instruction: systemInstruction || undefined,
            store: false,
          });
          const outputText = Array.isArray(interaction.outputs)
            ? interaction.outputs
                .filter(
                  (item): item is {type: 'text'; text: string} =>
                    Boolean(item && item.type === 'text' && typeof (item as any).text === 'string'),
                )
                .map((item) => item.text)
                .join('\n')
            : '';
          const provenance = buildFullStackProvenanceReceipt({
            provider: 'gemini',
            modelId: escalation.toModelId,
            escalatedFrom: rawModel,
            escalationReason: 'OPENROUTER_API_KEY unset on server — escalated cleanly to Gemini proxy.',
          });
          res.json({
            provider: 'gemini',
            requestedModel: rawModel,
            model: escalation.toModelId,
            escalated: true,
            notice: `OPENROUTER_API_KEY not set in Settings > Secrets; escalated seamlessly to ${escalation.toModelId}.`,
            text: outputText,
            latencyMs: Number((performance.now() - t0).toFixed(1)),
            provenance,
          });
          return;
        } catch (err: any) {
          res.status(502).json({error: err?.message || 'Fallback Gemini execution failed.'});
          return;
        }
      }
      res.status(503).json({
        error: 'OPENROUTER_API_KEY is not configured on the server. Add OPENROUTER_API_KEY in Settings > Secrets, or enable Selective Escalation to fall back to Gemini.',
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25_000);
    try {
      const upstream = await fetch(OPENROUTER_CHAT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openRouterKey}`,
          'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'https://veklom.local',
          'X-Title': process.env.OPENROUTER_APP_NAME || 'VEKLOM Agent In A Box',
        },
        body: JSON.stringify({
          model: rawModel,
          messages: [
            ...(systemInstruction ? [{role: 'system', content: systemInstruction}] : []),
            {role: 'user', content: prompt},
          ],
          max_tokens: Math.min(4096, Math.max(512, sekedCheck.tokenBudgetCap || 4096)),
        }),
        signal: controller.signal,
      });

      if (!upstream.ok) {
        const errText = (await upstream.text().catch(() => '')).slice(0, 300);
        throw new Error(`OpenRouter returned HTTP ${upstream.status}${errText ? `: ${errText}` : ''}`);
      }

      const data: any = await upstream.json();
      const text = data?.choices?.[0]?.message?.content || '';
      const resolvedModel = typeof data?.model === 'string' && data.model.trim() ? data.model.trim() : rawModel;
      const provenance = buildFullStackProvenanceReceipt({
        provider: 'openrouter',
        modelId: resolvedModel,
      });

      res.json({
        provider: 'openrouter',
        requestedModel: rawModel,
        model: resolvedModel,
        escalated: false,
        text,
        usage: data?.usage ?? null,
        latencyMs: Number((performance.now() - t0).toFixed(1)),
        provenance,
      });
    } catch (error: any) {
      console.error('Error in /api/openrouter/chat:', error);
      res.status(502).json({error: error?.message || 'OpenRouter request failed.'});
    } finally {
      clearTimeout(timer);
    }
  });

  // --- VE LAB Superpowers Verification & State Endpoints (RCPT-1423/1426/1438/1439/Green SARC/Brezolin/Shadow Overlay) ---
  app.get('/api/superpowers/state', (_req, res) => {
    serverMonotonicTick += 1;
    const elapsedSec = Math.round((Date.now() - serverStartedAtMs) / 1000);
    const leaseElapsedMin = (Date.now() - serverLeaseStartedAtMs) / 60000;
    const sekedNow = evaluateSekedGovernor(sekedCoordinates, {eStopHalted});
    const omega = Math.min(1, Math.max(0.05, (sekedNow.coordinates.resistance + 0.5) / 10));
    res.json({
      rcpt1423: latestRcpt1423Report,
      ring3Arena: serverRing3Arena.getSnapshot(),
      greenSarc: evaluateGreenSarcTrajectory({trajectorySteps: 16, expectedDepth: 12}),
      brezolin: evaluateBrezolinSolvency({
        elapsedSec,
        omegaFriction: omega,
        monotonicTick: serverMonotonicTick,
      }),
      shadowOverlay: serverShadowOverlay.getState(),
      spscRing: serverSpscRing32.getSnapshot(),
      lutFalsifier: latestLutFalsifierReport,
      prefixLock: serverPrefixLockGate.getSnapshot(),
      dualLease: evaluateDualLeaseStatus(serverLeaseMode, leaseElapsedMin),
      tieredCache: serverTieredCache.getSnapshot(),
      dynamicHepoe: latestDynamicHepoeVerdict,
      cartridgeSuite: latestCartridgeSuiteReport,
      timestampIso: new Date().toISOString(),
    });
  });

  app.post('/api/superpowers/verify', (req, res) => {
    if (eStopHalted) {
      res.status(423).json({error: 'Human E-Stop (HTTP 423) is active.'});
      return;
    }
    const action = String(req.body?.action || 'run-rcpt1423').trim();
    serverMonotonicTick += 1;
    gateAuditCount += 1;

    if (action === 'arena-alloc') {
      const label = String(req.body?.label || `trace-tick-${serverMonotonicTick}`).slice(0, 64);
      const bytes = new TextEncoder().encode(label);
      try {
        const rec = serverRing3Arena.allocate(bytes, 0x1426);
        res.json({action, allocation: rec, ring3Arena: serverRing3Arena.getSnapshot()});
      } catch {
        serverRing3Arena.zeroizeReset();
        const rec = serverRing3Arena.allocate(bytes, 0x1426);
        res.json({action, autoZeroized: true, allocation: rec, ring3Arena: serverRing3Arena.getSnapshot()});
      }
      return;
    }

    if (action === 'arena-zeroize') {
      const snap = serverRing3Arena.zeroizeReset();
      res.json({action, ring3Arena: snap});
      return;
    }

    if (action === 'shadow-stage') {
      const patch = req.body?.patch && typeof req.body.patch === 'object' ? req.body.patch : {kifsMaxIterations: 7};
      const out = serverShadowOverlay.stageCandidate(patch);
      res.status(out.staged ? 200 : 422).json({action, ...out});
      return;
    }

    if (action === 'shadow-commit') {
      const out = serverShadowOverlay.commitAtomicCutover();
      res.status(out.committed ? 200 : 409).json({action, ...out});
      return;
    }

    if (action === 'shadow-rollback') {
      const state = serverShadowOverlay.rollbackToColdBase();
      res.json({action, state});
      return;
    }

    if (action === 'run-spsc-burst') {
      const burstUpdates = Math.max(100, Math.min(50_000, Number(req.body?.burstUpdates) || 10_000));
      const snap = serverSpscRing32.runBurstSimulation(burstUpdates, 6);
      res.json({action, spscRing: snap});
      return;
    }

    if (action === 'run-lut-1000') {
      latestLutFalsifierReport = runConstantTimeLutFalsifier();
      res.json({action, lutFalsifier: latestLutFalsifierReport});
      return;
    }

    if (action === 'verify-prefix-lock') {
      const candidatePrefix =
        typeof req.body?.prefix === 'string' && req.body.prefix.trim().length > 0
          ? req.body.prefix
          : 'VEKLOM_STATIC_CONSTITUTION_V5_PREFIX_LOCK';
      const prefixCheck = serverPrefixLockGate.verifyPrefixHead(candidatePrefix);
      const clauseId = String(req.body?.clauseId || 'RCPT-1410-KV').slice(0, 32);
      const seed = Number.isFinite(Number(req.body?.seed)) ? Number(req.body.seed) >>> 0 : 1439;
      const traceLookup = serverPrefixLockGate.lookupOrComputeTrace(clauseId, seed);
      res.json({
        action,
        prefixCheck,
        traceLookup,
        prefixLock: serverPrefixLockGate.getSnapshot(),
      });
      return;
    }

    if (action === 'set-lease-mode') {
      const nextMode: OperatingLeaseMode =
        req.body?.mode === 'watch-4h' ? 'watch-4h' : 'studio-120m';
      serverLeaseMode = nextMode;
      serverLeaseStartedAtMs = Date.now();
      res.json({
        action,
        dualLease: evaluateDualLeaseStatus(serverLeaseMode, 0),
      });
      return;
    }

    if (action === 'tiered-cache-probe') {
      const simulateChurn = Boolean(req.body?.simulateChurn);
      if (simulateChurn) {
        serverTieredCache.recordInvalidation(40);
      } else {
        serverTieredCache.resetChurnCounters();
      }
      const l1 = serverTieredCache.lookupOrStore({
        clauseKey: 'rcpt-1418-l1',
        clauseCount: 4,
        seeds: [1418, 2026],
      });
      const dag = serverTieredCache.lookupOrStore({
        clauseKey: 'rcpt-1412-merkle',
        clauseCount: 24,
        seeds: [1412, 9901],
      });
      res.json({
        action,
        l1,
        dag,
        tieredCache: serverTieredCache.getSnapshot(),
      });
      return;
    }

    if (action === 'dynamic-hepoe-check') {
      const hepoe = Number.isFinite(Number(req.body?.hepoe)) ? Number(req.body.hepoe) : 0.14;
      const elapsedMinutes = Number.isFinite(Number(req.body?.elapsedMinutes))
        ? Number(req.body.elapsedMinutes)
        : Number(((Date.now() - serverStartedAtMs) / 60000).toFixed(1));
      const monitorCpuPct = Number.isFinite(Number(req.body?.monitorCpuPct))
        ? Number(req.body.monitorCpuPct)
        : 3.4;
      const busLatencyMs = Number.isFinite(Number(req.body?.busLatencyMs))
        ? Number(req.body.busLatencyMs)
        : Math.max(1.2, Number(measuredEventLoopLagMs.toFixed(2)));
      latestDynamicHepoeVerdict = evaluateDynamicHepoeGuard({
        hepoe,
        elapsedMinutes,
        monitorCpuPct,
        busLatencyMs,
      });
      res.json({
        action,
        dynamicHepoe: latestDynamicHepoeVerdict,
      });
      return;
    }

    if (action === 'cartridge-lut-suite') {
      latestCartridgeSuiteReport = evaluateTwoPlaneCartridgeSuite();
      res.json({
        action,
        cartridgeSuite: latestCartridgeSuiteReport,
      });
      return;
    }

    const seedA = Number(req.body?.seedA);
    const seedB = Number(req.body?.seedB);
    const seeds: [number, number] | undefined =
      Number.isFinite(seedA) && Number.isFinite(seedB) ? [seedA >>> 0, seedB >>> 0] : undefined;
    latestRcpt1423Report = runRcpt1423VerificationSuite({
      seeds,
      observedTelemetryAgeMs: measuredEventLoopLagMs,
    });
    res.json({
      action: 'run-rcpt1423',
      rcpt1423: latestRcpt1423Report,
      ring3Arena: serverRing3Arena.getSnapshot(),
      shadowOverlay: serverShadowOverlay.getState(),
      spscRing: serverSpscRing32.getSnapshot(),
      lutFalsifier: latestLutFalsifierReport,
      prefixLock: serverPrefixLockGate.getSnapshot(),
      dualLease: evaluateDualLeaseStatus(
        serverLeaseMode,
        (Date.now() - serverLeaseStartedAtMs) / 60000,
      ),
    });
  });

  // --- Model-Agnostic Provider Discovery (never exposes keys) ---
  app.get('/api/providers', (_req, res) => {
    res.json({
      providers: buildProviderList(),
    });
  });

  // --- Unified 1-Request Bootstrap Endpoint (prevents multi-request bursts on preview proxy) ---
  app.get('/api/bootstrap', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const mem = process.memoryUsage();
    const load = os.loadavg();
    const verification = verifyVaaraReceiptChain(vaaraReceipts);
    serverMonotonicTick += 1;
    const elapsedSec = Math.round((Date.now() - serverStartedAtMs) / 1000);
    const sekedEvalNow = evaluateSekedGovernor(sekedCoordinates, {eStopHalted});

    res.json({
      telemetry: {
        timestampIso: new Date().toISOString(),
        pid: process.pid,
        nodeVersion: process.version,
        platform: `${os.platform()} ${os.arch()}`,
        cpuCount: os.cpus().length,
        loadAvg1m: Number((load[0] || 0).toFixed(2)),
        uptimeSec: Math.round(process.uptime()),
        eventLoopLagMs: measuredEventLoopLagMs,
        memory: {
          rssMb: Number((mem.rss / (1024 * 1024)).toFixed(2)),
          heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(2)),
          heapTotalMb: Number((mem.heapTotal / (1024 * 1024)).toFixed(2)),
        },
        workspaceRecordCount: workspaceRecords.length,
        gateAuditCount,
        eStopHalted,
        systemEpoch: epochState.systemEpoch,
        vaaraReceiptCount: vaaraReceipts.length,
      },
      providers: buildProviderList(),
      openrouter: {
        configured: Boolean(process.env.OPENROUTER_API_KEY),
        defaultModel:
          process.env.OPENROUTER_MODEL && isValidOpenRouterModelId(process.env.OPENROUTER_MODEL)
            ? process.env.OPENROUTER_MODEL
            : DEFAULT_OPENROUTER_MODEL_ID,
        models: mergeModelCatalogs(CURATED_MODEL_CATALOG, cachedOpenRouterLiveModels, 32),
      },
      superpowers: {
        rcpt1423: latestRcpt1423Report,
        ring3Arena: serverRing3Arena.getSnapshot(),
        greenSarc: evaluateGreenSarcTrajectory({trajectorySteps: 16, expectedDepth: 12}),
        brezolin: evaluateBrezolinSolvency({
          elapsedSec,
          omegaFriction: Math.min(1, Math.max(0.05, (sekedEvalNow.coordinates.resistance + 0.5) / 10)),
          monotonicTick: serverMonotonicTick,
        }),
        shadowOverlay: serverShadowOverlay.getState(),
        spscRing: serverSpscRing32.getSnapshot(),
        lutFalsifier: latestLutFalsifierReport,
        prefixLock: serverPrefixLockGate.getSnapshot(),
        dualLease: evaluateDualLeaseStatus(
          serverLeaseMode,
          (Date.now() - serverLeaseStartedAtMs) / 60000,
        ),
        tieredCache: serverTieredCache.getSnapshot(),
        dynamicHepoe: latestDynamicHepoeVerdict,
        cartridgeSuite: latestCartridgeSuiteReport,
      },
      connectedWorkspaces: connectedWorkspaceStore.listWorkspaces(),
      creationStarters: UNIVERSAL_CREATION_STARTERS,
      records: workspaceRecords,
      governance: {
        systemEpoch: epochState.systemEpoch,
        eStopHalted,
        verification,
        receipts: vaaraReceipts.slice(-20).reverse(),
        totalCount: vaaraReceipts.length,
      },
      seked: {
        evaluation: sekedEvalNow,
        ceras: {
          adapters: cerasAdapters,
          summary: evaluateCerasVsLora(cerasAdapters, 32),
        },
        mlDsaQueue: mlDsaQueue.getSnapshot(),
      },
      hwinfo: {
        baseline: PROBOOK_440_G8_BASELINE,
        latestReport: latestHwinfoReport,
      },
    });
  });

  // --- Enterprise CRUD Store (GET / POST / PUT / DELETE) ---
  app.get('/api/workspace/records', (_req, res) => {
    res.json({records: workspaceRecords, count: workspaceRecords.length});
  });

  app.post('/api/workspace/records', (req, res) => {
    if (eStopHalted) {
      res.status(423).json({error: 'E-Stop active (HTTP 423): write blocked.'});
      return;
    }
    const label = String(req.body?.label ?? '').trim().slice(0, 64);
    const rawSource = String(req.body?.source ?? 'LiveApp').trim();
    const source: WorkspaceRecord['source'] = ALLOWED_SOURCES.has(
      rawSource as WorkspaceRecord['source'],
    )
      ? (rawSource as WorkspaceRecord['source'])
      : 'LiveApp';
    const value = Number(req.body?.value);
    const unit = String(req.body?.unit ?? '').trim().slice(0, 16);

    if (!label || !Number.isFinite(value)) {
      res.status(400).json({error: 'Valid label and finite numeric value are required.'});
      return;
    }
    if (workspaceRecords.length >= MAX_RECORDS) {
      workspaceRecords.shift();
    }
    const record: WorkspaceRecord = {
      id: `rec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      source,
      value: Number(value.toFixed(2)),
      unit,
      updatedAt: new Date().toISOString(),
    };
    workspaceRecords.push(record);
    res.status(201).json({record});
  });

  app.put('/api/workspace/records/:id', (req, res) => {
    if (eStopHalted) {
      res.status(423).json({error: 'E-Stop active (HTTP 423): update blocked.'});
      return;
    }
    const target = workspaceRecords.find((r) => r.id === req.params.id);
    if (!target) {
      res.status(404).json({error: 'Record not found.'});
      return;
    }
    if (req.body?.label !== undefined) {
      const nextLabel = String(req.body.label).trim().slice(0, 64);
      if (nextLabel) target.label = nextLabel;
    }
    if (req.body?.value !== undefined) {
      const nextValue = Number(req.body.value);
      if (!Number.isFinite(nextValue)) {
        res.status(400).json({error: 'Value must be a finite number.'});
        return;
      }
      target.value = Number(nextValue.toFixed(2));
    }
    if (req.body?.unit !== undefined) {
      target.unit = String(req.body.unit).trim().slice(0, 16);
    }
    target.updatedAt = new Date().toISOString();
    res.json({record: target});
  });

  app.delete('/api/workspace/records/:id', (req, res) => {
    if (eStopHalted) {
      res.status(423).json({error: 'E-Stop active (HTTP 423): delete blocked.'});
      return;
    }
    const idx = workspaceRecords.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({error: 'Record not found.'});
      return;
    }
    const [removed] = workspaceRecords.splice(idx, 1);
    res.json({deleted: removed});
  });

  // --- Enterprise Data & Warehouse Connectors (Allowlisted, Zero-SSRF) ---
  app.get('/api/connectors', (_req, res) => {
    res.json({
      connectors: [
        {
          id: 'workspace_records',
          name: 'Workspace Live Store',
          engine: 'Express REST CRUD (Arrow/JSON)',
          recordCount: workspaceRecords.length,
        },
        {
          id: 'warehouse_bigquery',
          name: 'BigQuery Metrics Adapter',
          engine: 'deck.gl v9.4 / BigQuery Schema',
          recordCount: workspaceRecords.filter((r) => r.source === 'BigQuery').length,
        },
        {
          id: 'warehouse_snowflake',
          name: 'Snowflake Metrics Adapter',
          engine: 'deck.gl v9.4 / Snowflake Schema',
          recordCount: workspaceRecords.filter((r) => r.source === 'Snowflake').length,
        },
        {
          id: 'warehouse_redshift',
          name: 'Redshift Metrics Adapter',
          engine: 'deck.gl v9.4 / Redshift Schema',
          recordCount: workspaceRecords.filter((r) => r.source === 'Redshift').length,
        },
      ],
    });
  });

  app.post('/api/connectors/query', (req, res) => {
    const t0 = performance.now();
    const connectorId = String(req.body?.connectorId || 'workspace_records');
    const limit = Math.max(1, Math.min(50, Number(req.body?.limit || 12)));

    let rows = workspaceRecords;
    let engine = 'Express CRUD Store (Live)';
    if (connectorId === 'warehouse_bigquery') {
      rows = workspaceRecords.filter((r) => r.source === 'BigQuery');
      engine = 'BigQuery Compatible Adapter';
    } else if (connectorId === 'warehouse_snowflake') {
      rows = workspaceRecords.filter((r) => r.source === 'Snowflake');
      engine = 'Snowflake Compatible Adapter';
    } else if (connectorId === 'warehouse_redshift') {
      rows = workspaceRecords.filter((r) => r.source === 'Redshift');
      engine = 'Redshift Compatible Adapter';
    }

    const queryLatencyMs = Number(Math.max(0.05, performance.now() - t0).toFixed(2));
    res.json({
      connectorId,
      engine,
      queryLatencyMs,
      rows: rows.slice(-limit),
    });
  });

  // --- Deterministic Server-Side Glass-Box Audit Endpoint ---
  app.post('/api/glassbox/verify', (req, res) => {
    gateAuditCount += 1;
    const verdict = evaluateSketchGuardSpine(req.body?.code, {
      eStopHalted,
      cartridgeId: typeof req.body?.cartridgeId === 'string' ? req.body.cartridgeId : 'custom',
    });
    res.status(verdict.httpStatus).json(verdict);
  });

  // --- Live Server-Sent Events (SSE) Telemetry Feed for Digital Twins & Wall Displays ---
  app.get('/api/telemetry/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let seq = 0;
    const emitSample = () => {
      seq += 1;
      const mem = process.memoryUsage();
      const heapMb = Number((mem.heapUsed / (1024 * 1024)).toFixed(2));
      const payload = {
        seq,
        source: 'veklom-sse-host',
        metric: 'heap_used_mb',
        value: heapMb,
        unit: 'MB',
        eventLoopLagMs: Number(measuredEventLoopLagMs.toFixed(2)),
        epoch: epochState.systemEpoch,
        eStopHalted,
        timestampIso: new Date().toISOString(),
      };
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    emitSample();
    const timer = setInterval(emitSample, 1200);
    req.on('close', () => {
      clearInterval(timer);
    });
  });

  // --- SSRF-Hardened External HTTPS REST Telemetry Probe ---
  app.post('/api/connectors/rest-probe', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const check = validateExternalEndpointUrl(rawUrl, {allowWss: false});
    if (!check.valid || !check.normalizedUrl) {
      res.status(400).json({error: check.reason});
      return;
    }

    try {
      const upstream = await pinnedSafeFetch(check.normalizedUrl, {
        method: 'GET',
        headers: {Accept: 'application/json', 'User-Agent': 'VEKLOM-Telemetry-Bridge/5.0'},
        timeoutMs: 5000,
        maxBytes: 65536,
      });
      if (!upstream.ok) {
        res.status(502).json({error: `Upstream returned HTTP ${upstream.status}`});
        return;
      }
      const text = upstream.text;
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        res.status(422).json({error: 'Upstream did not return valid JSON.'});
        return;
      }
      const sample = normalizeTelemetryPacket(parsed, new URL(check.normalizedUrl).hostname, Date.now());
      res.json({
        connected: true,
        endpoint: check.normalizedUrl,
        sample,
        rawPreview: typeof parsed === 'object' ? Object.keys(parsed as Record<string, unknown>).slice(0, 8) : [],
      });
    } catch (err: any) {
      res.status(502).json({error: err?.message || 'External telemetry probe failed.'});
    }
  });

  // --- Microsoft Sentinel / Azure Monitor DCR SIEM Audit Exporter (MISA Foundation) ---
  app.post('/api/siem/sentinel/export', async (req, res) => {
    const locale = req.body?.locale === 'fr-CA' ? 'fr-CA' : 'en-CA';
    const mode = req.body?.mode === 'push' ? 'push' : 'download';
    const chain = verifyVaaraReceiptChain(vaaraReceipts);
    const batch = formatSentinelDcrBatch(vaaraReceipts, locale);

    if (mode === 'download') {
      res.json({
        mode: 'download',
        chainVerified: chain.valid,
        configuredEnvWebhook: Boolean(process.env.SENTINEL_DCR_WEBHOOK_URL),
        batch,
      });
      return;
    }

    const targetUrl =
      (typeof req.body?.webhookUrl === 'string' && req.body.webhookUrl.trim()) ||
      process.env.SENTINEL_DCR_WEBHOOK_URL ||
      '';
    const check = validateExternalEndpointUrl(targetUrl, {allowWss: false});
    if (!check.valid || !check.normalizedUrl) {
      res.status(400).json({
        error: `Sentinel webhook rejected: ${check.reason}`,
        batch,
      });
      return;
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'VEKLOM-Sentinel-Bridge/5.0',
      };
      if (process.env.SENTINEL_BEARER_TOKEN) {
        headers.Authorization = `Bearer ${process.env.SENTINEL_BEARER_TOKEN}`;
      }
      const upstream = await pinnedSafeFetch(check.normalizedUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(batch.records),
        timeoutMs: 6000,
      });
      res.status(upstream.ok ? 200 : 502).json({
        mode: 'push',
        delivered: upstream.ok,
        upstreamStatus: upstream.status,
        chainVerified: chain.valid,
        recordCount: batch.recordCount,
        batchIntegrityHash: batch.batchIntegrityHash,
      });
    } catch (err: any) {
      res.status(502).json({
        mode: 'push',
        delivered: false,
        error: err?.message || 'Sentinel DCR webhook push failed.',
      });
    }
  });

  // --- Unified External API & MCP (Model Context Protocol) JSON-RPC 2.0 Governance Endpoints ---
  app.get('/api/mcp/manifest', (_req, res) => {
    res.json({
      protocolVersion: MCP_PROTOCOL_VERSION,
      supportedProtocolVersions: SUPPORTED_MCP_PROTOCOL_VERSIONS,
      ...MCP_DISCOVERY_CACHE,
      serverInfo: {
        name: 'veklom-agent-in-a-box',
        version: '5.0.0',
        locales: ['en-CA', 'fr-CA'],
      },
      tools: MCP_TOOL_MANIFEST,
    });
  });

  app.post('/api/mcp/rpc', (req, res) => {
    const parsed = validateMcpRpcRequest(req.body);
    if (!parsed.valid || !parsed.method) {
      res.status(400).json({
        jsonrpc: '2.0',
        id: parsed.id,
        error: {code: -32600, message: parsed.errorMessage || 'Invalid JSON-RPC request.'},
      });
      return;
    }

    if (parsed.method === 'initialize') {
      res.json({
        jsonrpc: '2.0',
        id: parsed.id,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          supportedProtocolVersions: SUPPORTED_MCP_PROTOCOL_VERSIONS,
          capabilities: {tools: {listChanged: false}},
          serverInfo: {name: 'veklom-agent-in-a-box', version: '5.0.0'},
        },
      });
      return;
    }

    if (parsed.method === 'server/discover') {
      res.json({
        jsonrpc: '2.0',
        id: parsed.id,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          supportedProtocolVersions: SUPPORTED_MCP_PROTOCOL_VERSIONS,
          ...MCP_DISCOVERY_CACHE,
          serverInfo: {name: 'veklom-agent-in-a-box', version: '5.0.0'},
          tools: MCP_TOOL_MANIFEST,
        },
      });
      return;
    }

    if (parsed.method === 'tools/list') {
      res.json({
        jsonrpc: '2.0',
        id: parsed.id,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          ...MCP_DISCOVERY_CACHE,
          tools: MCP_TOOL_MANIFEST,
        },
      });
      return;
    }

    const isToolsCall = parsed.method === 'tools/call';
    const sendToolPayload = (
      status: number,
      payload: Record<string, unknown>,
      isError = false,
    ) => {
      if (isToolsCall) {
        res.status(status).json({
          jsonrpc: '2.0',
          id: parsed.id,
          result: buildMcpToolResult(payload, isError),
        });
        return;
      }
      res.status(status).json({jsonrpc: '2.0', id: parsed.id, result: payload});
    };

    const toolName =
      parsed.method === 'tools/call' && typeof parsed.params.name === 'string'
        ? parsed.params.name
        : parsed.method;
    const args =
      parsed.method === 'tools/call' &&
      parsed.params.arguments &&
      typeof parsed.params.arguments === 'object'
        ? (parsed.params.arguments as Record<string, any>)
        : (parsed.params as Record<string, any>);

    if (toolName === 'veklom.get_state') {
      const chain = verifyVaaraReceiptChain(vaaraReceipts);
      res.json({
        jsonrpc: '2.0',
        id: parsed.id,
        result: {
          systemEpoch: epochState.systemEpoch,
          eStopHalted,
          vaaraChain: chain,
          verticalPacks: POCKET_KNIFE_CARTRIDGES.filter((c) => c.category === 'Vertical Pack').map((c) => ({
            id: c.id,
            title: c.title,
            rfc8785Digest: c.rfc8785Digest,
          })),
        },
      });
      return;
    }

    if (toolName === 'veklom.list_cartridges') {
      res.json({
        jsonrpc: '2.0',
        id: parsed.id,
        result: {
          cartridges: POCKET_KNIFE_CARTRIDGES.map((c) => ({
            id: c.id,
            title: c.title,
            category: c.category,
            rfc8785Digest: c.rfc8785Digest,
          })),
        },
      });
      return;
    }

    if (toolName === 'veklom.evaluate_guard_spine') {
      const verdict = evaluateSketchGuardSpine(args.code, {
        eStopHalted,
        cartridgeId: typeof args.cartridgeId === 'string' ? args.cartridgeId : 'mcp-eval',
      });
      res.status(verdict.httpStatus).json({jsonrpc: '2.0', id: parsed.id, result: verdict});
      return;
    }

    if (toolName === 'veklom.run_math_proofs') {
      const checks = runMathSlabProofSuite();
      res.json({
        jsonrpc: '2.0',
        id: parsed.id,
        result: {passedAll: checks.every((c) => c.passed), checks},
      });
      return;
    }

    if (toolName === 'veklom.submit_epoch_command') {
      const rawEpoch = args.eCmd ?? args.commandEpoch ?? args.epoch;
      const commandEpoch =
        typeof rawEpoch === 'number' || typeof rawEpoch === 'string'
          ? Number(rawEpoch)
          : Number.NaN;
      if (!Number.isInteger(commandEpoch) || commandEpoch < 0) {
        res.status(400).json({
          jsonrpc: '2.0',
          id: parsed.id,
          error: {
            code: -32602,
            message: 'Invalid params: eCmd / commandEpoch must be a non-negative integer.',
          },
        });
        return;
      }
      const rawAction = typeof args.action === 'string' ? args.action : '';
      const normalizedAction =
        rawAction === 'E_STOP_HALT' || rawAction === 'ESTOP_HALT'
          ? 'ESTOP_HALT'
          : rawAction === 'E_STOP_CLEAR' || rawAction === 'ESTOP_CLEAR'
            ? 'ESTOP_CLEAR'
            : rawAction === 'MODE_SWITCH'
              ? 'MODE_SWITCH'
              : 'POLICY_SEAL';
      const idempotencyKey =
        typeof args.idempotencyKey === 'string' && args.idempotencyKey.trim()
          ? args.idempotencyKey.trim().slice(0, 96)
          : `mcp-${Date.now()}`;
      const result = evaluateEpochCommand(
        {commandEpoch, action: normalizedAction, idempotencyKey},
        epochState,
      );
      recordVaaraPair(result.decisionReceipt, result.executionReceipt);
      if (result.accepted && normalizedAction === 'ESTOP_HALT') eStopHalted = true;
      if (result.accepted && normalizedAction === 'ESTOP_CLEAR') eStopHalted = false;
      res.status(result.httpStatus).json({
        jsonrpc: '2.0',
        id: parsed.id,
        result: {
          accepted: result.accepted,
          httpStatus: result.httpStatus,
          systemEpoch: result.systemEpoch,
          eStopHalted,
          reason: result.reason,
          receipts: [result.decisionReceipt, result.executionReceipt],
        },
      });
      return;
    }

    if (toolName === 'veklom.export_sentinel_audit') {
      const locale = args.locale === 'fr-CA' ? 'fr-CA' : 'en-CA';
      res.json({
        jsonrpc: '2.0',
        id: parsed.id,
        result: formatSentinelDcrBatch(vaaraReceipts, locale),
      });
      return;
    }

    if (toolName === 'veklom.geostats.estimate') {
      try {
        const samples = args.samples as SpatialSample[];
        const model = args.model as VariogramModel;
        const target = args.target as SpatialPoint;
        if (!Array.isArray(samples) || !model || typeof model !== 'object' || !target || typeof target !== 'object') {
          res.json({
            jsonrpc: '2.0',
            id: parsed.id,
            result: buildMcpToolResult(
              {error: 'INVALID_ARGUMENTS', message: 'samples (array), model (object), and target (object) are required.'},
              true,
            ),
          });
          return;
        }
        const field = createKrigingField(samples, model);
        const estimate = field.evaluate(target);
        res.json({
          jsonrpc: '2.0',
          id: parsed.id,
          result: buildMcpToolResult({tool: 'veklom.geostats.estimate', ...estimate}),
        });
      } catch (err) {
        res.json({
          jsonrpc: '2.0',
          id: parsed.id,
          result: buildMcpToolResult(
            {
              error: 'GEOSTATS_EVALUATION_FAILED',
              message: err instanceof Error ? err.message : String(err),
            },
            true,
          ),
        });
      }
      return;
    }

    if (toolName === 'veklom.evaluate_seked_fsm') {
      const nextCoords = normalizeSekedPrimitives({
        energy: args.energy ?? sekedCoordinates.energy,
        resistance: args.resistance ?? sekedCoordinates.resistance,
        clarity: args.clarity ?? sekedCoordinates.clarity,
        drive: args.drive ?? sekedCoordinates.drive,
        stability: args.stability ?? sekedCoordinates.stability,
      });
      sekedCoordinates = nextCoords;
      const evaluation = evaluateSekedGovernor(sekedCoordinates, {eStopHalted});
      const ticket = mlDsaQueue.enqueue({
        stateId: evaluation.stateId,
        directive: evaluation.directive,
        payloadDigest: evaluation.rfc8785Digest,
        controlLoopLatencyMs: evaluation.controlLoopLatencyMs,
        simulatedCryptoWorkMs: 120,
      });
      res.json({
        jsonrpc: '2.0',
        id: parsed.id,
        result: {
          evaluation,
          ticket,
          mlDsaQueue: mlDsaQueue.getSnapshot(),
        },
      });
      return;
    }

    if (toolName === 'veklom.session.create') {
      gateAuditCount += 1;
      const rawSessionId =
        typeof args.veklom_session_id === 'string'
          ? args.veklom_session_id
          : typeof args.sessionId === 'string'
            ? args.sessionId
            : UNIFIED_SESSION_DEFAULT_ID;
      const result = unifiedSessionStore.createSession({
        sessionId: rawSessionId,
        title: typeof args.title === 'string' ? args.title : undefined,
        intent: typeof args.intent === 'string' ? args.intent : undefined,
        sketchCode: typeof args.sketchCode === 'string' ? args.sketchCode : undefined,
        initiator: 'github-copilot-mcp',
        modelId: typeof args.modelId === 'string' ? args.modelId : undefined,
      });
      if (!result.ok || !result.session) {
        otelTracer.emitSpan({
          traceparent: req.headers.traceparent,
          operation: 'execute_tool',
          agentName: 'github-copilot-mcp',
          conversationId: rawSessionId,
          policyVersion: 'veklom.authority.v5.2026-12',
          decisionType: 'policy_refusal',
          mcpToolName: 'veklom.session.create',
          ruleId: result.authorityVerdict?.ruleId || 'SESSION_CREATE_REJECTED',
        });
        sendToolPayload(
          result.httpStatus,
          {
            ok: false,
            httpStatus: result.httpStatus,
            violationCode: result.authorityVerdict?.ruleId || 'SESSION_CREATE_REJECTED',
            error: result.error || 'Authority rejected session creation.',
            authorityVerdict: result.authorityVerdict ?? null,
          },
          true,
        );
        return;
      }
      const report = unifiedSessionStore.buildCopilotStructuredReport(result.session.sessionId).report;
      otelTracer.emitSpan({
        traceparent: req.headers.traceparent,
        operation: 'execute_tool',
        agentName: 'github-copilot-mcp',
        conversationId: result.session.sessionId,
        policyVersion: 'veklom.authority.v5.2026-12',
        decisionType: 'allow',
        mcpToolName: 'veklom.session.create',
        receiptDigest: result.session.receipts[0]?.receiptDigest,
      });
      sendToolPayload(200, {
        veklom_session_id: result.session.sessionId,
        session: result.session,
        commandFactory: unifiedSessionStore.getCommandFactoryProjection(result.session.sessionId),
        copilotReport: report,
      });
      return;
    }

    if (toolName === 'veklom.session.control') {
      const rawSessionId = args.veklom_session_id ?? args.sessionId;
      const sessionId =
        typeof rawSessionId === 'string' && isValidUnifiedSessionId(rawSessionId)
          ? rawSessionId.trim()
          : UNIFIED_SESSION_DEFAULT_ID;
      const expectedVersion =
        typeof args.expected_version === 'number'
          ? args.expected_version
          : typeof args.expectedVersion === 'number'
            ? args.expectedVersion
            : undefined;
      gateAuditCount += 1;
      const result = unifiedSessionStore.applyControlAdjustment(sessionId, {
        paramName: String(args.paramName || ''),
        value: Number(args.value),
        actor: 'github-copilot-mcp',
        reason: typeof args.reason === 'string' ? args.reason : undefined,
        expectedVersion,
      });
      if (!result.ok || !result.session) {
        otelTracer.emitSpan({
          traceparent: req.headers.traceparent,
          operation: 'execute_tool',
          agentName: 'github-copilot-mcp',
          conversationId: sessionId,
          policyVersion: 'veklom.authority.v5.2026-12',
          decisionType: 'policy_refusal',
          mcpToolName: 'veklom.session.control',
          ruleId: result.receipt?.authorityRuleId || (result.httpStatus === 409 ? 'VERSION_CONFLICT' : 'CONTROL_REJECTED'),
          receiptDigest: result.receipt?.receiptDigest,
        });
        sendToolPayload(
          result.httpStatus,
          {
            ok: false,
            veklom_session_id: sessionId,
            httpStatus: result.httpStatus,
            violationCode: result.receipt?.authorityRuleId || (result.httpStatus === 409 ? 'VERSION_CONFLICT' : 'CONTROL_REJECTED'),
            error: result.error || 'Authority rejected control adjustment.',
            receipt: result.receipt ?? null,
          },
          true,
        );
        return;
      }
      const report = unifiedSessionStore.buildCopilotStructuredReport(sessionId).report;
      otelTracer.emitSpan({
        traceparent: req.headers.traceparent,
        operation: 'execute_tool',
        agentName: 'github-copilot-mcp',
        conversationId: sessionId,
        policyVersion: 'veklom.authority.v5.2026-12',
        decisionType: 'allow',
        mcpToolName: 'veklom.session.control',
        receiptDigest: result.receipt?.receiptDigest,
      });
      sendToolPayload(200, {
        veklom_session_id: sessionId,
        session: result.session,
        receipt: result.receipt,
        commandFactory: unifiedSessionStore.getCommandFactoryProjection(sessionId),
        copilotReport: report,
      });
      return;
    }

    if (toolName === 'veklom.session.verify') {
      const rawSessionId = args.veklom_session_id ?? args.sessionId;
      const sessionId =
        typeof rawSessionId === 'string' && isValidUnifiedSessionId(rawSessionId)
          ? rawSessionId.trim()
          : UNIFIED_SESSION_DEFAULT_ID;
      const reportRes = unifiedSessionStore.buildCopilotStructuredReport(sessionId);
      if (!reportRes.ok || !reportRes.report) {
        sendToolPayload(
          reportRes.httpStatus,
          {
            ok: false,
            veklom_session_id: sessionId,
            httpStatus: reportRes.httpStatus,
            violationCode: 'SESSION_NOT_FOUND',
            error: reportRes.error || 'Session not found.',
          },
          true,
        );
        return;
      }
      otelTracer.emitSpan({
        traceparent: req.headers.traceparent,
        operation: 'execute_tool',
        agentName: 'github-copilot-mcp',
        conversationId: sessionId,
        policyVersion: 'veklom.authority.v5.2026-12',
        decisionType: 'allow',
        mcpToolName: 'veklom.session.verify',
        receiptDigest: reportRes.report.receiptChain.latestReceiptDigest,
      });
      sendToolPayload(200, {
        veklom_session_id: sessionId,
        copilotReport: reportRes.report,
        commandFactory: unifiedSessionStore.getCommandFactoryProjection(sessionId),
      });
      return;
    }

    if (toolName === 'veklom.session.improve') {
      const rawSessionId = args.veklom_session_id ?? args.sessionId;
      const sessionId =
        typeof rawSessionId === 'string' && isValidUnifiedSessionId(rawSessionId)
          ? rawSessionId.trim()
          : UNIFIED_SESSION_DEFAULT_ID;
      const expectedVersion =
        typeof args.expected_version === 'number'
          ? args.expected_version
          : typeof args.expectedVersion === 'number'
            ? args.expectedVersion
            : undefined;
      gateAuditCount += 1;
      const result = unifiedSessionStore.applyGovernedImprovement(sessionId, {
        actor: 'github-copilot-mcp',
        customCode: typeof args.customCode === 'string' ? args.customCode : undefined,
        summary: typeof args.summary === 'string' ? args.summary : undefined,
        expectedVersion,
      });
      if (!result.ok || !result.session) {
        otelTracer.emitSpan({
          traceparent: req.headers.traceparent,
          operation: 'execute_tool',
          agentName: 'github-copilot-mcp',
          conversationId: sessionId,
          policyVersion: 'veklom.authority.v5.2026-12',
          decisionType: 'policy_refusal',
          mcpToolName: 'veklom.session.control',
          ruleId: result.receipt?.authorityRuleId || (result.httpStatus === 409 ? 'VERSION_CONFLICT' : 'CONTROL_REJECTED'),
          receiptDigest: result.receipt?.receiptDigest,
        });
        sendToolPayload(
          result.httpStatus,
          {
            ok: false,
            veklom_session_id: sessionId,
            httpStatus: result.httpStatus,
            violationCode: result.receipt?.authorityRuleId || (result.httpStatus === 409 ? 'VERSION_CONFLICT' : 'IMPROVE_REJECTED'),
            error: result.error || 'Authority rejected improvement patch.',
            receipt: result.receipt ?? null,
          },
          true,
        );
        return;
      }
      otelTracer.emitSpan({
        traceparent: req.headers.traceparent,
        operation: 'execute_tool',
        agentName: 'github-copilot-mcp',
        conversationId: sessionId,
        policyVersion: 'veklom.authority.v5.2026-12',
        decisionType: 'allow',
        mcpToolName: 'veklom.session.improve',
        receiptDigest: result.receipt?.receiptDigest,
      });
      sendToolPayload(200, {
        veklom_session_id: sessionId,
        changes: result.changes,
        session: result.session,
        receipt: result.receipt,
        copilotReport: result.report,
        commandFactory: unifiedSessionStore.getCommandFactoryProjection(sessionId),
      });
      return;
    }

    if (toolName === 'veklom.workspace.create') {
      const edition: WorkspaceEdition = args.edition === 'teams' ? 'teams' : 'classroom';
      const wsId = typeof args.workspaceId === 'string' ? sanitizeWorkspaceId(args.workspaceId) || undefined : undefined;
      gateAuditCount += 1;
      const workspace = connectedWorkspaceStore.createWorkspaceDemo(edition, wsId);
      res.json({jsonrpc: '2.0', id: parsed.id, result: {workspace}});
      return;
    }

    if (toolName === 'veklom.workspace.action') {
      const workspaceId = typeof args.workspaceId === 'string' ? args.workspaceId.trim() : '';
      const actorBoxId = typeof args.actorBoxId === 'string' ? args.actorBoxId.trim() : '';
      const actionRaw = typeof args.action === 'string' ? args.action.trim() : '';
      const allowedActions = new Set([
        'tune_param',
        'submit_observation',
        'prohibited_probe',
        'read_private_box',
      ]);
      if (!workspaceId || !actorBoxId || !allowedActions.has(actionRaw)) {
        res.status(400).json({
          jsonrpc: '2.0',
          id: parsed.id,
          error: {code: -32602, message: 'Invalid workspaceId, actorBoxId, or action.'},
        });
        return;
      }
      gateAuditCount += 1;
      const out = connectedWorkspaceStore.applyParticipantAction(
        {
          workspaceId,
          actorBoxId,
          targetBoxId: typeof args.targetBoxId === 'string' ? args.targetBoxId.trim() : undefined,
          action: actionRaw as 'tune_param' | 'submit_observation' | 'prohibited_probe' | 'read_private_box',
          paramName: typeof args.paramName === 'string' ? args.paramName : undefined,
          value: typeof args.value === 'number' ? args.value : undefined,
          note: typeof args.note === 'string' ? args.note : undefined,
        },
        eStopHalted,
      );
      res.status(out.httpStatus).json({jsonrpc: '2.0', id: parsed.id, result: out});
      return;
    }

    if (toolName === 'veklom.workspace.freeze') {
      const workspaceId = typeof args.workspaceId === 'string' ? args.workspaceId.trim() : '';
      const actorBoxId = typeof args.actorBoxId === 'string' ? args.actorBoxId.trim() : '';
      gateAuditCount += 1;
      const out = connectedWorkspaceStore.setFreezeState(
        workspaceId,
        actorBoxId,
        Boolean(args.frozen),
        eStopHalted,
      );
      res.status(out.httpStatus).json({jsonrpc: '2.0', id: parsed.id, result: out});
      return;
    }

    if (toolName === 'veklom.benchmark.concurrent') {
      const rawClients = Number(args.clientCount);
      const result =
        Number.isFinite(rawClients) && rawClients >= 1
          ? runConcurrentGovernanceBenchmark(rawClients)
          : runConcurrentGovernanceMatrix([1, 5, 30, 100]);
      res.json({jsonrpc: '2.0', id: parsed.id, result});
      return;
    }

    res.status(404).json({
      jsonrpc: '2.0',
      id: parsed.id,
      error: {code: -32601, message: `Unknown MCP method/tool: ${toolName}`},
    });
  });

  // --- OpenTelemetry GenAI Semantic Convention Spans & Receipt Public Key ---
  app.get('/api/unified/public-key', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      algorithm: 'Ed25519',
      keyId: receiptSigner.keyId,
      publicKeyPem: receiptSigner.publicKeyPem,
    });
  });

  // --- Multi-Agent Authority Verification Endpoints (Agents A / B / C) ---
  app.post('/api/multi-agent/projects', (req, res) => {
    const projectId =
      typeof req.body?.projectId === 'string' && isValidUnifiedSessionId(req.body.projectId)
        ? req.body.projectId.trim()
        : 'VEKLOM-MULTI-AGENT-001';
    res.json(multiAgentStore.createProject(projectId));
  });

  app.post('/api/multi-agent/projects/:id/action', (req, res) => {
    const projectId = String(req.params.id || '').trim();
    const out = multiAgentStore.executeAction({
      projectId,
      agentId: String(req.body?.agentId || ''),
      token: String(req.body?.token || ''),
      action: req.body?.action,
      expectedVersion:
        typeof req.body?.expectedVersion === 'number' ? req.body.expectedVersion : undefined,
      sketchCode: typeof req.body?.sketchCode === 'string' ? req.body.sketchCode : undefined,
    });
    res.status(out.httpStatus).json(out);
  });

  app.post('/api/multi-agent/projects/:id/revoke', (req, res) => {
    const projectId = String(req.params.id || '').trim();
    const agentId = String(req.body?.agentId || '').trim();
    const ok = multiAgentStore.revokeAgent(projectId, agentId);
    res.status(ok ? 200 : 404).json({ok, projectId, agentId});
  });

  app.get('/api/otel/spans', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId.trim() : undefined;
    res.json({
      schema: 'otel.genai.veklom.v1',
      spans: otelTracer.getSpans(sessionId),
    });
  });

  // --- Shared Intent & Evidence Unified Session REST Contract (Agent In A Box <-> Command Factory <-> Copilot) ---
  app.get('/api/unified/sessions', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const projections = unifiedSessionStore
      .listSessions()
      .map((s) => unifiedSessionStore.getCommandFactoryProjection(s.sessionId))
      .filter(Boolean);
    res.json({
      schema: 'veklom.unified.session.list.v1',
      eStopHalted,
      systemEpoch: epochState.systemEpoch,
      sessions: projections,
    });
  });

  app.post('/api/unified/sessions', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    gateAuditCount += 1;
    const rawId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : UNIFIED_SESSION_DEFAULT_ID;
    if (!isValidUnifiedSessionId(rawId)) {
      res.status(400).json({error: 'Invalid sessionId. Use 3-64 alphanumeric, hyphen, or underscore characters.'});
      return;
    }
    const initiator =
      req.body?.initiator === 'agent-in-a-box' ||
      req.body?.initiator === 'command-factory' ||
      req.body?.initiator === 'github-copilot-mcp'
        ? req.body.initiator
        : 'github-copilot-mcp';
    const result = unifiedSessionStore.createSession({
      sessionId: rawId,
      title: typeof req.body?.title === 'string' ? req.body.title : undefined,
      intent: typeof req.body?.intent === 'string' ? req.body.intent : undefined,
      sketchCode: typeof req.body?.sketchCode === 'string' ? req.body.sketchCode : undefined,
      initiator,
      modelId: typeof req.body?.modelId === 'string' ? req.body.modelId : undefined,
    });
    if (!result.ok || !result.session) {
      res.status(result.httpStatus).json({error: result.error, authorityVerdict: result.authorityVerdict});
      return;
    }
    const report = unifiedSessionStore.buildCopilotStructuredReport(result.session.sessionId).report;
    res.json({
      session: result.session,
      commandFactory: unifiedSessionStore.getCommandFactoryProjection(result.session.sessionId),
      copilotReport: report,
    });
  });

  app.get('/api/unified/sessions/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = String(req.params.id || '').trim();
    if (!isValidUnifiedSessionId(sessionId)) {
      res.status(400).json({error: 'Invalid sessionId format.'});
      return;
    }
    const session = unifiedSessionStore.getSession(sessionId);
    if (!session) {
      res.status(404).json({error: `Unified session "${sessionId}" not found.`});
      return;
    }
    const report = unifiedSessionStore.buildCopilotStructuredReport(sessionId).report;
    res.json({
      session,
      commandFactory: unifiedSessionStore.getCommandFactoryProjection(sessionId),
      copilotReport: report,
    });
  });

  app.post('/api/unified/sessions/:id/control', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = String(req.params.id || '').trim();
    if (!isValidUnifiedSessionId(sessionId)) {
      res.status(400).json({error: 'Invalid sessionId format.'});
      return;
    }
    gateAuditCount += 1;
    const actor =
      req.body?.actor === 'github-copilot-mcp' || req.body?.actor === 'command-factory'
        ? req.body.actor
        : 'agent-in-a-box';
    const rawExpected = req.body?.expectedVersion ?? req.body?.expected_version;
    const result = unifiedSessionStore.applyControlAdjustment(sessionId, {
      paramName: String(req.body?.paramName || ''),
      value: Number(req.body?.value),
      actor,
      reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
      expectedVersion: typeof rawExpected === 'number' ? rawExpected : undefined,
    });
    if (!result.ok || !result.session) {
      res.status(result.httpStatus).json({
        error: result.error,
        receipt: result.receipt,
        authorityVerdict: result.authorityVerdict,
      });
      return;
    }
    const report = unifiedSessionStore.buildCopilotStructuredReport(sessionId).report;
    if (result.receipt) {
      void forwardUnifiedReceiptToConsole(result.receipt);
    }
    const epistemic = evaluateGateEpistemicBoundary({
      gateDecision: 'ALLOW',
      headroomMarginsBps: [100n],
    });
    res.json({
      session: result.session,
      receipt: result.receipt,
      commandFactory: unifiedSessionStore.getCommandFactoryProjection(sessionId),
      copilotReport: report,
      epistemicDecision: serializeEpistemicState(epistemic),
    });
  });

  app.post('/api/unified/sessions/:id/telemetry', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = String(req.params.id || '').trim();
    if (!isValidUnifiedSessionId(sessionId)) {
      res.status(400).json({error: 'Invalid sessionId format.'});
      return;
    }
    const result = unifiedSessionStore.recordTelemetry(sessionId, {
      fps: Number(req.body?.fps),
      frameMs: Number(req.body?.frameMs),
      activeCanvasMode: req.body?.activeCanvasMode === 'webglu' ? 'webglu' : 'p5',
      errorCount: Number(req.body?.errorCount || 0),
      source: req.body?.source === 'command-factory' ? 'command-factory' : 'agent-in-a-box',
    });
    if (!result.ok || !result.session) {
      res.status(result.httpStatus).json({error: result.error});
      return;
    }
    res.json({
      sample: result.sample,
      commandFactory: unifiedSessionStore.getCommandFactoryProjection(sessionId),
    });
  });

  app.get('/api/unified/sessions/:id/copilot-report', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = String(req.params.id || '').trim();
    if (!isValidUnifiedSessionId(sessionId)) {
      res.status(400).json({error: 'Invalid sessionId format.'});
      return;
    }
    const result = unifiedSessionStore.buildCopilotStructuredReport(sessionId);
    if (!result.ok || !result.report) {
      res.status(result.httpStatus).json({error: result.error});
      return;
    }
    res.json(result.report);
  });

  app.post('/api/unified/sessions/:id/improve', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = String(req.params.id || '').trim();
    if (!isValidUnifiedSessionId(sessionId)) {
      res.status(400).json({error: 'Invalid sessionId format.'});
      return;
    }
    gateAuditCount += 1;
    const rawExpected = req.body?.expectedVersion ?? req.body?.expected_version;
    const result = unifiedSessionStore.applyGovernedImprovement(sessionId, {
      actor: req.body?.actor === 'agent-in-a-box' ? 'agent-in-a-box' : 'github-copilot-mcp',
      customCode: typeof req.body?.customCode === 'string' ? req.body.customCode : undefined,
      summary: typeof req.body?.summary === 'string' ? req.body.summary : undefined,
      expectedVersion: typeof rawExpected === 'number' ? rawExpected : undefined,
    });
    if (!result.ok || !result.session) {
      res.status(result.httpStatus).json({error: result.error, receipt: result.receipt});
      return;
    }
    res.json({
      changes: result.changes,
      session: result.session,
      receipt: result.receipt,
      copilotReport: result.report,
      commandFactory: unifiedSessionStore.getCommandFactoryProjection(sessionId),
    });
  });

  // --- VEKLOM-MATH-03-LIVE-001: Live 3-State Epistemic Authorization Gate ---
  app.post('/api/unified/sessions/:id/epistemic-check', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = String(req.params.id || '').trim();
    if (!isValidUnifiedSessionId(sessionId)) {
      res.status(400).json({error: 'Invalid sessionId format.'});
      return;
    }
    if (req.body?.restoreRecord && typeof req.body.restoreRecord === 'object') {
      try {
        const restored = restoreEpistemicState(req.body.restoreRecord);
        res.status(restored.httpStatus).json({
          sessionId,
          gate: 'MATH-03.v1',
          mode: 'restore-check',
          epistemicDecision: serializeEpistemicState(restored),
        });
      } catch (err) {
        res.status(403).json({
          sessionId,
          gate: 'MATH-03.v1',
          mode: 'restore-check',
          error: err instanceof Error ? err.message : 'Invalid epistemic record',
          verdict: 'DENIED',
          executionPermitted: false,
        });
      }
      return;
    }
    const rawMargins = Array.isArray(req.body?.headroomMarginsBps)
      ? req.body.headroomMarginsBps
      : [];
    let headroomMarginsBps: bigint[] = [];
    try {
      headroomMarginsBps = rawMargins.map((v: unknown) => BigInt(String(v)));
    } catch {
      res.status(403).json({
        sessionId,
        gate: 'MATH-03.v1',
        error: 'Invalid headroomMarginsBps value (fail-closed).',
        verdict: 'DENIED',
        executionPermitted: false,
      });
      return;
    }
    const decision = evaluateConstructiveEpistemicState({
      allowWitness: req.body?.allowWitness === true,
      denyWitness: req.body?.denyWitness === true,
      headroomMarginsBps,
    });
    res.status(decision.httpStatus).json({
      sessionId,
      gate: 'MATH-03.v1',
      mode: 'live-check',
      epistemicDecision: serializeEpistemicState(decision),
    });
  });

  // --- Paradigm Inversion Proof Probes (Zero UI Changes) ---
  app.post('/api/paradigm/surface-check', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    // SPINAL-003: Always force 'caller-supplied-test' provenance on HTTP routes
    // so callers cannot spoof 'trusted-adapter'.
    const receipt = evaluateAndSignSpinalCheck({
      snapshotWindowId: typeof req.body?.snapshotWindowId === 'string' ? req.body.snapshotWindowId : null,
      liveCompositorWindowId:
        typeof req.body?.liveCompositorWindowId === 'string'
          ? req.body.liveCompositorWindowId
          : null,
      x: Number(req.body?.x ?? 0),
      y: Number(req.body?.y ?? 0),
      targetSource: 'caller-supplied-test',
    });
    res.status(receipt.verdict.httpStatus).json({
      ...receipt.verdict,
      receipt,
    });
  });

  app.post('/api/paradigm/replay-proof', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const wf = await compileWorkflowOnce({timeoutMs: 1200});
    const simulatedLiveWindow =
      typeof req.body?.liveCompositorWindowId === 'string'
        ? req.body.liveCompositorWindowId
        : 'win-studio-main';
    const replay = replayWorkflowZeroInference(wf, () => simulatedLiveWindow);
    res.status(replay.ok ? 200 : 423).json({workflow: wf, replay});
  });

  // --- VEKLOM-NORTH-STAR: 6-Stage Native-State Governance Loop (RCPT-1425..1428) ---
  app.post('/api/unified/native-state/verify', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const verdict = evaluateNativeStateGovernanceLoop({
      sessionId: String(body.sessionId || UNIFIED_SESSION_DEFAULT_ID),
      cartridgeId: typeof body.cartridgeId === 'string' ? body.cartridgeId : undefined,
      actionName: String(body.actionName || 'unknown'),
      expectedStateHash: String(body.expectedStateHash || ''),
      expectedTargetId: String(body.expectedTargetId || ''),
      expectedEpoch: Number(body.expectedEpoch),
      highwaterEpoch: body.highwaterEpoch !== undefined ? Number(body.highwaterEpoch) : 0,
      postStateHash: typeof body.postStateHash === 'string' ? body.postStateHash : undefined,
      allowWitness: body.allowWitness === true,
      denyWitness: body.denyWitness === true,
      estopActive: eStopHalted || body.estopActive === true,
      observed: body.observed,
    });
    res.status(verdict.httpStatus).json(verdict);
  });

  // --- VEKLOM Semmelweis-ISO Centerpiece Landing & Live Bare-Metal Demo ---
  app.get('/iso-demo', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(renderIsoCenterpieceHtml());
  });

  app.get('/api/iso/matrix', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      schema: 'veklom.semmelweis_iso.matrix.v1',
      semmAudits: SEMM_AUDITS,
      isoMatrix: ISO_MATRIX,
      scenarios: CENTERPIECE_SCENARIOS,
      kineticsDefault: computeRecombinantKinetics({
        familiarities: [0.92, 0.88, 0.78, 0.72],
        tailNovelty: 0.78,
        lambda: 0.18,
        tYears: 2.5,
        leaseMinutes: 120,
      }),
    });
  });

  app.post('/api/iso/benchmark', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(runSemmelweisIsoBareMetalBenchmark());
  });

  app.post('/api/iso/demo/:scenario', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const out = runCenterpieceScenarioDemo(String(req.params.scenario || ''));
    if (!out) {
      res.status(400).json({ ok: false, error: 'Unknown centerpiece scenario', allowed: CENTERPIECE_SCENARIOS });
      return;
    }
    res.json(out);
  });

  // --- VEKLOM Connected Workspaces ("Connected Boxes") & Governance Benchmarks ---
  app.get('/api/workspaces', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      eStopHalted,
      systemEpoch: epochState.systemEpoch,
      workspaces: connectedWorkspaceStore.listWorkspaces(),
      starters: UNIVERSAL_CREATION_STARTERS,
    });
  });

  app.post('/api/workspaces/demo', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (eStopHalted) {
      res.status(423).json({error: 'Human E-Stop (HTTP 423) is active.'});
      return;
    }
    const edition: WorkspaceEdition = req.body?.edition === 'teams' ? 'teams' : 'classroom';
    const rawId = typeof req.body?.workspaceId === 'string' ? req.body.workspaceId : undefined;
    if (rawId !== undefined && !sanitizeWorkspaceId(rawId)) {
      res.status(400).json({error: 'Invalid workspaceId format.'});
      return;
    }
    gateAuditCount += 1;
    const workspace = connectedWorkspaceStore.createWorkspaceDemo(edition, rawId);
    res.json({workspace});
  });

  app.get('/api/workspaces/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = sanitizeWorkspaceId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({error: 'Invalid workspaceId format.'});
      return;
    }
    const workspace = connectedWorkspaceStore.getWorkspace(id);
    if (!workspace) {
      res.status(404).json({error: `Workspace "${id}" not found.`});
      return;
    }
    res.json({workspace, eStopHalted});
  });

  app.post('/api/workspaces/:id/action', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const workspaceId = sanitizeWorkspaceId(String(req.params.id || ''));
    if (!workspaceId) {
      res.status(400).json({error: 'Invalid workspaceId format.'});
      return;
    }
    const actorBoxId = typeof req.body?.actorBoxId === 'string' ? req.body.actorBoxId.trim() : '';
    const actionRaw = typeof req.body?.action === 'string' ? req.body.action.trim() : '';
    const allowedActions = new Set([
      'tune_param',
      'submit_observation',
      'prohibited_probe',
      'read_private_box',
    ]);
    if (!actorBoxId || !allowedActions.has(actionRaw)) {
      res.status(400).json({error: 'Invalid actorBoxId or action.'});
      return;
    }
    gateAuditCount += 1;
    const result = connectedWorkspaceStore.applyParticipantAction(
      {
        workspaceId,
        actorBoxId,
        targetBoxId: typeof req.body?.targetBoxId === 'string' ? req.body.targetBoxId.trim() : undefined,
        action: actionRaw as 'tune_param' | 'submit_observation' | 'prohibited_probe' | 'read_private_box',
        paramName: typeof req.body?.paramName === 'string' ? req.body.paramName : undefined,
        value: typeof req.body?.value === 'number' ? req.body.value : undefined,
        note: typeof req.body?.note === 'string' ? req.body.note : undefined,
      },
      eStopHalted,
    );
    res.status(result.httpStatus).json(result);
  });

  app.post('/api/workspaces/:id/freeze', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const workspaceId = sanitizeWorkspaceId(String(req.params.id || ''));
    const actorBoxId = typeof req.body?.actorBoxId === 'string' ? req.body.actorBoxId.trim() : '';
    if (!workspaceId || !actorBoxId) {
      res.status(400).json({error: 'Invalid workspaceId or actorBoxId.'});
      return;
    }
    gateAuditCount += 1;
    const result = connectedWorkspaceStore.setFreezeState(
      workspaceId,
      actorBoxId,
      Boolean(req.body?.frozen),
      eStopHalted,
    );
    res.status(result.httpStatus).json(result);
  });

  app.post('/api/workspaces/:id/release', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const workspaceId = sanitizeWorkspaceId(String(req.params.id || ''));
    const actorBoxId = typeof req.body?.actorBoxId === 'string' ? req.body.actorBoxId.trim() : '';
    if (!workspaceId || !actorBoxId) {
      res.status(400).json({error: 'Invalid workspaceId or actorBoxId.'});
      return;
    }
    gateAuditCount += 1;
    const result = connectedWorkspaceStore.approveReleaseOrReview(
      workspaceId,
      actorBoxId,
      typeof req.body?.note === 'string' ? req.body.note : '',
      eStopHalted,
    );
    res.status(result.httpStatus).json(result);
  });

  app.post('/api/benchmarks/governed-action', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawIters = Number(req.body?.iterations);
    const iterations = Number.isFinite(rawIters) ? Math.max(50, Math.min(2000, Math.floor(rawIters))) : 300;
    const report = runGovernedActionBenchmark(iterations);
    res.json(report);
  });

  app.post('/api/benchmarks/concurrent', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const mode = req.body?.mode === 'single' ? 'single' : 'matrix';
    if (mode === 'single') {
      const rawClients = Number(req.body?.clientCount);
      const clientCount = Number.isFinite(rawClients)
        ? Math.max(1, Math.min(250, Math.floor(rawClients)))
        : 30;
      res.json({single: runConcurrentGovernanceBenchmark(clientCount)});
      return;
    }
    res.json(runConcurrentGovernanceMatrix([1, 5, 30, 100]));
  });

  // --- Separate Modular Command Factory Operations Console (Decoupled Frontend) ---
  app.get('/command-factory', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.type('text/html').send(renderCommandFactoryHtml());
  });

  // --- Just-In-Time (JIT) Scoped WebMCP Tool Leasing ---
  app.get('/api/webmcp/tools', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const lease = resolveScopedWebMcpTools(req.query.scope, {eStopHalted});
    res.json(lease);
  });

  // --- 5-Step Independently Reproducible Governed Verification Demo (+ Unauthorized Block) ---
  app.get('/api/demo/five-step-proof', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    gateAuditCount += 1;
    const evidence = runFiveStepGovernedDemo();
    res.json(evidence);
  });

  // --- Commercial, M2M & Voluntary p5.js Sustainability Quote Engine (Zero Secret Exposure) ---
  const ALLOWED_COMMERCIAL_TIERS = new Set<CommercialTier>([
    'client-pro',
    'developer-team',
    'enterprise-site',
    'white-label-oem',
    'marketplace-cartridge',
    'm2m-metered',
  ]);
  app.post('/api/commerce/quote', (req, res) => {
    const rawTier = String(req.body?.tier || 'enterprise-site').trim() as CommercialTier;
    const tier: CommercialTier = ALLOWED_COMMERCIAL_TIERS.has(rawTier)
      ? rawTier
      : 'enterprise-site';
    const quote = calculateCommercialQuote({
      tier,
      seats: req.body?.seats,
      m2mApiCalls: req.body?.m2mApiCalls,
      cartridgeGrossUsd: req.body?.cartridgeGrossUsd,
      p5SustainabilityPledgePct: req.body?.p5SustainabilityPledgePct,
    });
    res.json({
      quote,
      paymentRailsConfigured: {
        stripe: Boolean(process.env.STRIPE_SECRET_KEY),
        stripeWebhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
        x402: Boolean(process.env.X402_PAY_TO_ADDRESS),
        azureMarketplace: Boolean(process.env.AZURE_MARKETPLACE_METERING_KEY),
        m2mWebhook: Boolean(process.env.M2M_SETTLEMENT_WEBHOOK_URL),
      },
      generatedAtIso: new Date().toISOString(),
    });
  });

  // --- 3-Tier PLG-to-Enterprise Business Plan, Stripe Checkout & Webhook ---
  app.get('/api/commerce/business-plan', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      schema: 'veklom.business.plan.v1',
      currency: 'USD',
      tiers: VEKLOM_BUSINESS_PLAN,
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      stripeWebhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
      x402: {
        protocolVersion: 2,
        defaultNetwork: 'eip155:84532',
        network: x402Network,
        supportedNetworks: SUPPORTED_X402_NETWORKS,
        asset: 'USDC',
        assetAddress: USDC_CONTRACTS[x402Network],
        usdcContracts: USDC_CONTRACTS,
        payTo: x402PayTo,
        payToEns: CANONICAL_VEKLOM_ENS,
        canonicalTreasury: CANONICAL_VEKLOM_TREASURY,
        payToConfigured: true,
        settlementCount: x402Gateway.getSettlements().length,
      },
      entitlementsCount: stripeEntitlements.length,
    });
  });

  app.post('/api/commerce/checkout', async (req, res) => {
    const tierId = String(req.body?.tierId || 'creator-pro').trim() as BusinessPlanTierId;
    const seats = Number(req.body?.seats || 1);
    const origin =
      process.env.PUBLIC_APP_URL ||
      `${req.protocol}://${req.get('host') || 'localhost:4100'}`;
    const priceEnvMap: Record<string, string | undefined> = {
      'creator-pro': process.env.STRIPE_PRICE_CREATOR_PRO,
      'developer-team': process.env.STRIPE_PRICE_DEVELOPER_TEAM,
      'enterprise-control-plane': process.env.STRIPE_PRICE_ENTERPRISE_SITE,
    };
    const out = await createStripeCheckoutSession({
      stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
      tierId,
      seats,
      successUrl: `${origin}/?checkout=success&tier=${encodeURIComponent(tierId)}`,
      cancelUrl: `${origin}/?checkout=cancelled`,
      priceIdOverride: priceEnvMap[tierId],
      customerEmail:
        typeof req.body?.customerEmail === 'string' ? req.body.customerEmail.trim() : undefined,
    });
    res.status(out.httpStatus).json(out);
  });

  app.post('/api/commerce/stripe-webhook', (req: any, res) => {
    const sigHeader =
      typeof req.headers['stripe-signature'] === 'string'
        ? req.headers['stripe-signature']
        : undefined;
    const check = verifyStripeWebhookSignature(
      req.rawBody ?? JSON.stringify(req.body || {}),
      sigHeader,
      process.env.STRIPE_WEBHOOK_SECRET || '',
    );
    if (!check.valid) {
      res.status(400).json({received: false, error: check.reason});
      return;
    }
    const event = req.body || {};
    if (event.type === 'checkout.session.completed' && event.data?.object) {
      const obj = event.data.object;
      stripeEntitlements.push({
        eventId: String(event.id || `evt_${Date.now()}`),
        tier: String(obj.metadata?.veklom_tier || 'creator-pro'),
        seats: Number(obj.metadata?.seats || 1),
        customerEmail: obj.customer_details?.email || obj.customer_email,
        activatedAtIso: new Date().toISOString(),
      });
    }
    res.json({received: true, eventType: event.type || 'unknown'});
  });

  // --- Honest External Attribution & Live Adversarial Red-Team Report ---
  app.get('/api/provenance/attribution', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      schema: 'veklom.attribution.v1',
      product: 'VEKLOM Agent In A Box',
      deploymentUrl: 'https://box.veklom.com',
      veklomEnforcedSeam:
        'Unified visual + authority runtime seam: Mount -> Authority (200/403/409/423/402) -> Execute -> Evidence (Ed25519-signed RFC 8785 receipts).',
      externalStandardsAndResearch: [
        {name: 'p5.js v1.9.3', relation: 'integrated-runtime', license: 'LGPL-2.1 (unmodified, dynamically loaded)'},
        {name: 'RFC 8785 (JCS)', relation: 'integrated-standard', license: 'IETF Standard'},
        {name: 'Ed25519 (Node crypto)', relation: 'integrated-standard', license: 'RFC 8032'},
        {name: 'x402 v2', relation: 'integrated-protocol', license: 'Linux Foundation / Coinbase (May 2025)'},
        {name: 'MCP 2026-07-28', relation: 'integrated-protocol', license: 'Model Context Protocol'},
        {name: 'OpenTelemetry GenAI', relation: 'integrated-conventions', license: 'CNCF / OTel'},
        {name: 'Vaara Receipt Chains', relation: 'referenced-inspiration', license: 'AGPL-3.0 (github.com/vaaraio/vaara)'},
        {name: 'TOPLOC (arXiv:2501.16007)', relation: 'referenced-research', license: 'Prime Intellect'},
        {name: 'Verde / RepOps (arXiv:2502.19405)', relation: 'referenced-research', license: 'External paper'},
        {name: 'CaMeL (arXiv:2503.18813)', relation: 'referenced-research', license: 'Google DeepMind / ETH Zurich'},
        {name: 'MIT STPA', relation: 'referenced-methodology', license: 'Nancy Leveson'},
      ],
      knownLimits: [
        'Static Guard Spine filtering is one defense-in-depth layer inside an opaque-origin iframe + immutable <meta> CSP; it does not replace OS/microVM/Landlock isolation for arbitrary native code.',
        'Per-process ephemeral Ed25519 signing keys prove integrity & self-consistency; production non-repudiation requires KMS/HSM custody + external transparency-log pinning.',
        'Dashboard theorem/state counters are illustrative/internal references unless linked to an independent machine-checkable proof artifact.',
      ],
    });
  });

  app.get('/api/security/redteam-report', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(runRedTeamCorpus());
  });

  // --- Public Landing Page & Machine-to-Machine Discovery (.well-known) ---
  app.get('/landing', (_req, res) => {
    const distLanding = path.join(__dirname, 'dist', 'landing.html');
    const pubLanding = path.join(__dirname, 'public', 'landing.html');
    res.sendFile(fs.existsSync(distLanding) ? distLanding : pubLanding);
  });

  app.get('/.well-known/x402', (_req, res) => {
    res.json({
      x402Version: 2,
      scheme: 'exact',
      defaultNetwork: 'eip155:84532',
      network: x402Network,
      supportedNetworks: SUPPORTED_X402_NETWORKS,
      asset: 'USDC',
      assetAddress: USDC_CONTRACTS[x402Network],
      usdcContracts: USDC_CONTRACTS,
      payTo: x402PayTo,
      payToEns: CANONICAL_VEKLOM_ENS,
      endpoints: [
        {
          resource: '/api/x402/governed-run',
          method: 'POST',
          amountAtomic: '1500',
          humanPrice: '0.0015 USDC',
          description: 'Single governed VEKLOM Glass-Box + Seked + Ed25519 receipt execution',
        },
      ],
      businessPlanUrl: '/api/commerce/business-plan',
      mcpManifestUrl: '/api/mcp/manifest',
      publicKeyUrl: '/api/unified/public-key',
      contractsBaseSepolia: {
        chainId: 84532,
        VeklomSafetyRegistry: '0xAe5739b51d325f2df74de88E22099769102e1FbE',
        VeklomEthicalSlashingDispatcher: '0x5529DDEb6603EDa7C6e10261Be0dd40C42B6718C',
        VeklomAuthorityGate: '0xAbA7BC2d6a2157e64F642BBF4DA6e98e0e0800a6',
        OperatorStakingFactory: '0xd7B5F1bEC0D8E1603849fB4F273525b76eA07215',
        TriadMerkleAnchor: '0x3B8440107BAD4901a5F23cE4fA8e1D138Fd5B09F',
      },
    });
  });

  // --- x402 HTTP 402 Payment Required M2M Governed Execution Endpoint ---
  app.get('/api/x402/pricing', (_req, res) => {
    res.json({
      x402Version: 2,
      scheme: 'exact',
      defaultNetwork: 'eip155:84532',
      network: x402Network,
      supportedNetworks: SUPPORTED_X402_NETWORKS,
      asset: 'USDC',
      assetAddress: USDC_CONTRACTS[x402Network],
      usdcContracts: USDC_CONTRACTS,
      payTo: x402PayTo,
      payToEns: CANONICAL_VEKLOM_ENS,
      endpoints: [
        {
          resource: '/api/x402/governed-run',
          amountAtomic: '1500',
          humanPrice: '0.0015 USDC',
          description: 'Single governed VEKLOM Glass-Box + Seked + Ed25519 receipt execution',
        },
      ],
      settlements: x402Gateway.getSettlements().slice(-20),
    });
  });

  app.post('/api/x402/governed-run', (req, res) => {
    const rawPayment =
      (typeof req.headers['x-payment'] === 'string' && req.headers['x-payment']) ||
      (typeof req.headers['payment-signature'] === 'string' && req.headers['payment-signature']) ||
      '';
    const requiredAtomic = '1500';

    if (!rawPayment) {
      const challenge = x402Gateway.buildChallenge({
        resource: '/api/x402/governed-run',
        description: 'VEKLOM governed sketch verification + Ed25519 signed receipt',
        amountUsdcAtomic: requiredAtomic,
        payTo: x402PayTo,
        network: x402Network,
      });
      res.setHeader(
        'PAYMENT-REQUIRED',
        Buffer.from(JSON.stringify(challenge), 'utf8').toString('base64'),
      );
      res.status(402).json({
        error: 'Payment Required (x402)',
        x402: challenge,
      });
      return;
    }

    const verified = x402Gateway.verifyPaymentHeader(rawPayment, {
      minAmountAtomic: requiredAtomic,
      payTo: x402PayTo,
      network: x402Network,
      resource: '/api/x402/governed-run',
    });
    if (!verified.ok || !verified.receipt) {
      res.status(402).json({
        error: verified.reason || 'Invalid x402 payment header.',
      });
      return;
    }

    const code = typeof req.body?.code === 'string' ? req.body.code : 'function draw(){}';
    const verdict = evaluateSketchGuardSpine(code, {
      eStopHalted,
      cartridgeId: 'x402-m2m-run',
    });
    const receiptSignature = receiptSigner.signReceiptDigest(verdict.rfc8785Digest);
    res.setHeader(
      'PAYMENT-RESPONSE',
      Buffer.from(JSON.stringify(verified.receipt), 'utf8').toString('base64'),
    );
    res.status(verdict.httpStatus).json({
      x402Receipt: verified.receipt,
      verdict,
      signature: receiptSignature,
    });
  });

  // --- White-Label / OEM Tenant Config Validator (Non-Waivable Safety Invariants) ---
  app.post('/api/white-label/validate', (req, res) => {
    const result = validateWhiteLabelConfig(req.body || {});
    res.status(result.valid ? 200 : 422).json(result);
  });

  // --- Raft Slab Formal-Math Primitive Registry & Deterministic Proof Evaluator ---
  app.get('/api/math-slab/papers', (req, res) => {
    const layer = typeof req.query.layer === 'string' ? req.query.layer : 'all';
    const papers =
      layer === 'all'
        ? FORMAL_PAPER_PRIMITIVES
        : FORMAL_PAPER_PRIMITIVES.filter((p) => p.layer === layer);
    const totalTheorems = papers.reduce((sum, p) => sum + p.theorems, 0);
    const totalLeanLoc = papers.reduce((sum, p) => sum + p.leanLoc, 0);
    res.json({
      totalIndexed: FORMAL_PAPER_PRIMITIVES.length,
      filteredCount: papers.length,
      totalTheorems,
      totalLeanLoc,
      layers: MATH_SLAB_LAYERS,
      papers,
    });
  });

  app.post('/api/math-slab/evaluate', (_req, res) => {
    if (eStopHalted) {
      res.status(423).json({error: 'Human E-Stop (HTTP 423) is active.'});
      return;
    }
    const checks = runMathSlabProofSuite();
    res.json({
      passedAll: checks.every((c) => c.passed),
      checks,
      timestampIso: new Date().toISOString(),
    });
  });

  // --- Model-Agnostic Multi-Breed Orchestration Endpoint (Builder / Breaker / Triage + OpenRouter) ---
  app.post('/api/orchestrate', async (req, res) => {
    if (eStopHalted) {
      res.status(423).json({error: 'Human E-Stop (HTTP 423) is active.'});
      return;
    }
    const role = String(req.body?.role || 'breaker');
    const provider = String(req.body?.provider || 'gemini');
    const requestedModel = typeof req.body?.model === 'string' ? req.body.model.trim() : '';
    const autoEscalate = req.body?.autoEscalate !== false;
    const prompt = String(req.body?.prompt || '').slice(0, 60_000);
    const systemInstruction = String(req.body?.systemInstruction || '').slice(0, 12_000);

    if (!prompt.trim()) {
      res.status(400).json({error: 'Prompt is required.'});
      return;
    }

    try {
      const t0 = performance.now();

      if (provider === 'openrouter') {
        const orModel =
          requestedModel && isValidOpenRouterModelId(requestedModel)
            ? requestedModel
            : process.env.OPENROUTER_MODEL && isValidOpenRouterModelId(process.env.OPENROUTER_MODEL)
              ? process.env.OPENROUTER_MODEL
              : DEFAULT_OPENROUTER_MODEL_ID;

        if (process.env.OPENROUTER_API_KEY) {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 25_000);
          try {
            const upstream = await fetch(OPENROUTER_CHAT_ENDPOINT, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'https://veklom.local',
                'X-Title': process.env.OPENROUTER_APP_NAME || 'VEKLOM Agent In A Box',
              },
              body: JSON.stringify({
                model: orModel,
                messages: [
                  ...(systemInstruction ? [{role: 'system', content: systemInstruction}] : []),
                  {role: 'user', content: prompt},
                ],
              }),
              signal: controller.signal,
            });
            if (!upstream.ok) {
              throw new Error(`OpenRouter returned HTTP ${upstream.status}`);
            }
            const data: any = await upstream.json();
            const text = data?.choices?.[0]?.message?.content || '';
            const resolvedModel = typeof data?.model === 'string' && data.model.trim() ? data.model.trim() : orModel;
            res.json({
              provider: 'openrouter',
              role,
              model: resolvedModel,
              escalated: false,
              text,
              latencyMs: Number((performance.now() - t0).toFixed(1)),
              provenance: buildFullStackProvenanceReceipt({
                provider: 'openrouter',
                modelId: resolvedModel,
              }),
            });
            return;
          } finally {
            clearTimeout(timer);
          }
        } else if (!autoEscalate) {
          res.status(503).json({
            error: 'OPENROUTER_API_KEY is not set on the server. Add OPENROUTER_API_KEY in Settings > Secrets, or enable Selective Escalation.',
          });
          return;
        }
        // Else fall through cleanly to Gemini escalation lane below
      }

      if (provider === 'openai-compat' && process.env.OPENAI_COMPAT_BASE_URL && process.env.OPENAI_COMPAT_API_KEY) {
        const base = process.env.OPENAI_COMPAT_BASE_URL.replace(/\/+$/, '');
        if (!isSafeExternalUrl(base, false)) {
          res.status(400).json({error: 'Configured OPENAI_COMPAT_BASE_URL is invalid.'});
          return;
        }
        const model = process.env.OPENAI_COMPAT_MODEL || 'gpt-4.1-mini';
        const upstream = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.OPENAI_COMPAT_API_KEY}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              ...(systemInstruction ? [{role: 'system', content: systemInstruction}] : []),
              {role: 'user', content: prompt},
            ],
          }),
        });
        if (!upstream.ok) {
          throw new Error(`OpenAI-compatible endpoint returned HTTP ${upstream.status}`);
        }
        const data: any = await upstream.json();
        const text = data?.choices?.[0]?.message?.content || '';
        res.json({
          provider,
          role,
          model,
          text,
          latencyMs: Number((performance.now() - t0).toFixed(1)),
          provenance: buildFullStackProvenanceReceipt({
            provider: 'openai-compat',
            modelId: model,
          }),
        });
        return;
      }

      if (provider === 'ollama' && process.env.OLLAMA_BASE_URL) {
        const base = process.env.OLLAMA_BASE_URL.replace(/\/+$/, '');
        if (!isSafeExternalUrl(base, true)) {
          res.status(400).json({error: 'Configured OLLAMA_BASE_URL is invalid.'});
          return;
        }
        const model = process.env.OLLAMA_MODEL || 'qwen2.5-coder:7b';
        const upstream = await fetch(`${base}/api/generate`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            model,
            system: systemInstruction || undefined,
            prompt,
            stream: false,
          }),
        });
        if (!upstream.ok) {
          throw new Error(`Ollama endpoint returned HTTP ${upstream.status}`);
        }
        const data: any = await upstream.json();
        res.json({
          provider,
          role,
          model,
          text: data?.response || '',
          latencyMs: Number((performance.now() - t0).toFixed(1)),
          provenance: buildFullStackProvenanceReceipt({
            provider: 'ollama',
            modelId: model,
          }),
        });
        return;
      }

      // Default / Escalated Gemini Server Proxy via Interactions API
      const ai = getAI();
      let model = role === 'triage' ? 'gemini-3.5-flash-lite' : 'gemini-helium';
      if (requestedModel && provider === 'gemini') {
        try {
          model = resolveModel(requestedModel);
        } catch {
          // keep safe default
        }
      }
      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        system_instruction: systemInstruction || undefined,
        store: false,
      });
      const outputText = Array.isArray(interaction.outputs)
        ? interaction.outputs
            .filter(
              (item): item is {type: 'text'; text: string} =>
                Boolean(item && item.type === 'text' && typeof (item as any).text === 'string'),
            )
            .map((item) => item.text)
            .join('\n')
        : '';
      const escalatedFrom = provider === 'openrouter' ? (requestedModel || DEFAULT_OPENROUTER_MODEL_ID) : null;
      res.json({
        provider: 'gemini',
        role,
        model,
        escalated: Boolean(escalatedFrom),
        escalatedFrom,
        text: outputText,
        latencyMs: Number((performance.now() - t0).toFixed(1)),
        provenance: buildFullStackProvenanceReceipt({
          provider: 'gemini',
          modelId: model,
          escalatedFrom,
          escalationReason: escalatedFrom
            ? 'OPENROUTER_API_KEY not configured on server; escalated cleanly to Gemini proxy.'
            : null,
        }),
      });
    } catch (error: any) {
      console.error('Error in /api/orchestrate:', error);
      res
        .status(error?.status || 500)
        .json({error: error?.message || String(error)});
    }
  });

  // --- Existing Gemini Proxy Routes (kept intact for live streaming chat) ---
  app.post('/api/generate-content', async (req, res) => {
    try {
      const ai = getAI();
      const {model: rawModel, contents, config} = req.body;
      const response = await ai.models.generateContent({
        model: resolveModel(rawModel),
        contents,
        config,
      });
      res.json(serializeResponse(response));
    } catch (error: any) {
      console.error('Error in /api/generate-content:', error);
      res
        .status(error?.status || 500)
        .json({error: error.message || String(error)});
    }
  });

  // --- Quantum-Ready Atomic Stream Telemetry & Capability Endpoint ---
  app.get('/api/quantum/stream-status', (_req, res) => {
    res.json({
      ...atomicLaneManager.getMetrics(),
      systemEpoch: epochState.systemEpoch,
      eStopHalted,
      adapters: QUANTUM_API_ADAPTER_MANIFEST,
      timestampIso: new Date().toISOString(),
    });
  });

  app.post('/api/generate-content-stream', async (req, res) => {
    if (eStopHalted) {
      res.status(423).json({error: 'Human E-Stop (HTTP 423) is active.'});
      return;
    }

    const {model: rawModel, contents, config} = req.body || {};
    let primaryModel: string;
    try {
      primaryModel = resolveModel(rawModel);
    } catch (err: any) {
      res.status(400).json({error: err?.message || 'Invalid model.'});
      return;
    }

    const lane = normalizePriorityTier(
      (req.header('x-veklom-priority') as string | undefined) || 'atomic-front',
    );
    const sessionId =
      (req.header('x-veklom-session-id') || 'gen-default').slice(0, 80);
    const idempotencyKey =
      (req.header('x-veklom-idempotency-key') || `gen-${Date.now()}`).slice(0, 96);
    const streamId = `gen-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const admission = atomicLaneManager.admit({streamId, sessionId, lane});
    req.socket?.setNoDelay?.(true);

    // Note: never set explicit Transfer-Encoding: chunked (HTTP/2 proxies reject it with 502)
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('X-Veklom-Stream-Protocol', ATOMIC_STREAM_PROTOCOL);
    res.setHeader('X-Veklom-PQC-Suite', QUANTUM_PQC_SUITE);
    res.setHeader('X-Veklom-Priority', `${admission.priorityRank}-${lane.toUpperCase()}`);
    res.setHeader('X-Veklom-Stream-Id', streamId);
    res.flushHeaders();

    let seq = 0;
    let prevDigest = 'genesis:atomic-quantum-v1';
    let clientDisconnected = false;

    const writeAtomicControl = (
      kind: 'admit' | 'heartbeat' | 'fallback' | 'complete' | 'error',
      extra: {model?: string; attempt?: number; message?: string} = {},
    ) => {
      if (clientDisconnected || res.writableEnded) return;
      const frame = buildAtomicFrame({
        streamId,
        sessionId,
        idempotencyKey,
        lane,
        seq: seq++,
        epoch: epochState.systemEpoch,
        kind,
        prevDigest,
        preemptedPrior: seq === 1 ? admission.preemptedPrior : undefined,
        ...extra,
      });
      prevDigest = frame.digest;
      res.write(JSON.stringify({__atomic: frame}) + '\n');
    };

    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        admission.controller.abort('client-closed');
      }
    });

    writeAtomicControl('admit', {model: primaryModel, attempt: 1});

    const heartbeat = setInterval(() => {
      writeAtomicControl('heartbeat', {model: primaryModel});
    }, 3500);

    try {
      const ai = getAI();
      const modelChain = resolveFallbackModelChain(primaryModel);
      let lastError: unknown = null;
      let streamedAny = false;

      for (let i = 0; i < modelChain.length; i++) {
        const candidateModel = modelChain[i];
        const attempt = i + 1;
        if (clientDisconnected || admission.controller.signal.aborted) break;
        try {
          if (i > 0) {
            atomicLaneManager.recordRecovery();
            writeAtomicControl('fallback', {
              model: candidateModel,
              attempt,
              message: `Switching to resilient lane (${candidateModel})`,
            });
          }
          const responseStream = await withTimeout(
            ai.models.generateContentStream({
              model: candidateModel,
              contents,
              config,
            }),
            12000,
            `Upstream stream (${candidateModel})`,
          );
          for await (const chunk of responseStream) {
            if (clientDisconnected || admission.controller.signal.aborted) break;
            streamedAny = true;
            res.write(JSON.stringify(serializeResponse(chunk)) + '\n');
          }
          if (!clientDisconnected && !res.writableEnded) {
            writeAtomicControl('complete', {model: candidateModel, attempt});
            res.end();
          }
          return;
        } catch (err: any) {
          lastError = err;
          if (streamedAny || !isRetryableStreamError(err) || clientDisconnected) {
            throw err;
          }
          await sleepMs(computeAtomicBackoffMs(i));
        }
      }
      throw lastError || new Error('All atomic stream lanes failed.');
    } catch (error: any) {
      console.error('Error in /api/generate-content-stream:', error);
      if (!clientDisconnected && !res.writableEnded) {
        const msg = error?.message || String(error);
        writeAtomicControl('error', {message: msg});
        res.write(JSON.stringify({error: msg}) + '\n');
        res.end();
      }
    } finally {
      clearInterval(heartbeat);
      atomicLaneManager.release(streamId);
    }
  });

  app.post('/api/generate-images', async (req, res) => {
    try {
      const ai = getAI();
      const {model, prompt, config} = req.body;
      const response = await ai.models.generateImages({
        model: resolveModel(model),
        prompt,
        config,
      });
      res.json(response);
    } catch (error: any) {
      console.error('Error in /api/generate-images:', error);
      res
        .status(error?.status || 500)
        .json({error: error.message || String(error)});
    }
  });

  app.post('/api/files-upload', (_req, res) => {
    res.status(403).json({error: 'File upload is not enabled for this applet.'});
  });

  app.post('/api/files-get', (_req, res) => {
    res.status(403).json({error: 'File lookup is not enabled for this applet.'});
  });

  app.post('/api/chat', async (req, res) => {
    if (eStopHalted) {
      res.status(423).json({error: 'Human E-Stop (HTTP 423) is active.'});
      return;
    }
    try {
      const ai = getAI();
      const {model: rawModel, config, history, message} = req.body;
      const primaryModel = resolveModel(rawModel);
      const modelChain = resolveFallbackModelChain(primaryModel);
      const rawMsg =
        typeof message === 'object' && message !== null && 'message' in message
          ? message.message
          : message;
      const msgPayload = normalizeMessage(rawMsg);

      let lastErr: unknown = null;
      for (let i = 0; i < modelChain.length; i++) {
        const candidateModel = modelChain[i];
        try {
          const candidateConfig =
            candidateModel === 'gemini-3.5-flash-lite' && config?.thinkingConfig
              ? {...config, thinkingConfig: undefined}
              : config;
          const chat = ai.chats.create({
            model: candidateModel,
            config: candidateConfig,
            history: history || [],
          });
          const response = await chat.sendMessage({message: msgPayload});
          res.setHeader('X-Veklom-Stream-Protocol', ATOMIC_STREAM_PROTOCOL);
          res.setHeader('X-Veklom-PQC-Suite', QUANTUM_PQC_SUITE);
          res.json({
            ...serializeResponse(response),
            modelUsed: candidateModel,
            history: await chat.getHistory(),
          });
          return;
        } catch (err) {
          lastErr = err;
          if (!isRetryableStreamError(err)) throw err;
          atomicLaneManager.recordRecovery();
          await sleepMs(computeAtomicBackoffMs(i));
        }
      }
      throw lastErr || new Error('Chat failover chain exhausted.');
    } catch (error: any) {
      console.error('Error in /api/chat:', error);
      res
        .status(error?.status || 500)
        .json({error: error.message || String(error)});
    }
  });

  app.post('/api/chat-stream', async (req, res) => {
    if (eStopHalted) {
      res.status(423).json({error: 'Human E-Stop (HTTP 423) is active.'});
      return;
    }

    const {model: rawModel, config, history, message} = req.body || {};
    let primaryModel: string;
    try {
      primaryModel = resolveModel(rawModel);
    } catch (err: any) {
      res.status(400).json({error: err?.message || 'Invalid model.'});
      return;
    }

    const lane = normalizePriorityTier(
      (req.header('x-veklom-priority') as string | undefined) || 'atomic-front',
    );
    const sessionId =
      (req.header('x-veklom-session-id') || 'chat-default').slice(0, 80);
    const idempotencyKey =
      (req.header('x-veklom-idempotency-key') || `chat-${Date.now()}`).slice(0, 96);
    const streamId = `atomic-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const sekedCheck = evaluateSekedGovernor(sekedCoordinates, {eStopHalted});
    if (!sekedCheck.executionFirewallAllowed) {
      res.status(423).json({
        error: `Seked Governor HALT (State #${sekedCheck.stateId}): ${sekedCheck.overrideReason}`,
        seked: sekedCheck,
      });
      return;
    }

    // Priority-0 admission: skip straight to the front & preempt any stale stream in this session
    const admission = atomicLaneManager.admit({streamId, sessionId, lane});
    req.socket?.setNoDelay?.(true);

    // Non-blocking ML-DSA-65 deli-ticket issued off the real-time stream hot path
    mlDsaQueue.enqueue({
      stateId: sekedCheck.stateId,
      directive: sekedCheck.directive,
      payloadDigest: sekedCheck.rfc8785Digest,
      controlLoopLatencyMs: sekedCheck.controlLoopLatencyMs,
      simulatedCryptoWorkMs: 140,
    });

    // Flush HTTP 200 headers & Frame 0 immediately (<5ms); never set explicit Transfer-Encoding: chunked (breaks HTTP/2 proxies with 502)
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('X-Veklom-Stream-Protocol', ATOMIC_STREAM_PROTOCOL);
    res.setHeader('X-Veklom-PQC-Suite', QUANTUM_PQC_SUITE);
    res.setHeader('X-Veklom-Priority', `${admission.priorityRank}-${lane.toUpperCase()}`);
    res.setHeader('X-Veklom-Stream-Id', streamId);
    res.setHeader('X-Veklom-Seked-State', String(sekedCheck.stateId));
    res.setHeader('X-Veklom-Seked-Directive', sekedCheck.directive);
    res.setHeader('X-Veklom-Seked-Token-Cap', String(sekedCheck.tokenBudgetCap));
    res.flushHeaders();

    let seq = 0;
    let prevDigest = 'genesis:atomic-quantum-v1';
    let clientDisconnected = false;

    const writeAtomicControl = (
      kind: 'admit' | 'heartbeat' | 'fallback' | 'complete' | 'error',
      extra: {model?: string; attempt?: number; message?: string} = {},
    ) => {
      if (clientDisconnected || res.writableEnded) return;
      const frame = buildAtomicFrame({
        streamId,
        sessionId,
        idempotencyKey,
        lane,
        seq: seq++,
        epoch: epochState.systemEpoch,
        kind,
        prevDigest,
        preemptedPrior: seq === 1 ? admission.preemptedPrior : undefined,
        ...extra,
      });
      prevDigest = frame.digest;
      res.write(JSON.stringify({__atomic: frame}) + '\n');
    };

    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        admission.controller.abort('client-closed');
      }
    });

    writeAtomicControl('admit', {
      model: primaryModel,
      attempt: 1,
      message: admission.preemptedPrior
        ? 'Preempted prior stream — Atomic front-of-line active'
        : 'Atomic front-of-line active',
    });

    const heartbeat = setInterval(() => {
      writeAtomicControl('heartbeat', {model: primaryModel});
    }, 3500);

    try {
      const ai = getAI();
      const rawMsg =
        typeof message === 'object' && message !== null && 'message' in message
          ? message.message
          : message;
      const msgPayload = normalizeMessage(rawMsg);
      const modelChain = resolveFallbackModelChain(primaryModel);
      let lastError: unknown = null;
      let streamedAny = false;

      for (let i = 0; i < modelChain.length; i++) {
        const candidateModel = modelChain[i];
        const attempt = i + 1;
        if (clientDisconnected || admission.controller.signal.aborted) break;
        try {
          if (i > 0) {
            atomicLaneManager.recordRecovery();
            writeAtomicControl('fallback', {
              model: candidateModel,
              attempt,
              message: `Failover lane active (${candidateModel}, attempt ${attempt})`,
            });
          }
          const candidateConfig =
            candidateModel === 'gemini-3.5-flash-lite' && config?.thinkingConfig
              ? {...config, thinkingConfig: undefined}
              : config;
          const chat = ai.chats.create({
            model: candidateModel,
            config: candidateConfig,
            history: history || [],
          });
          const responseStream = await withTimeout(
            chat.sendMessageStream({
              message: msgPayload,
            }),
            12000,
            `Upstream chat stream (${candidateModel})`,
          );
          for await (const chunk of responseStream) {
            if (clientDisconnected || admission.controller.signal.aborted) break;
            streamedAny = true;
            res.write(JSON.stringify(serializeResponse(chunk)) + '\n');
          }
          if (!clientDisconnected && !res.writableEnded) {
            writeAtomicControl('complete', {model: candidateModel, attempt});
            res.end();
          }
          return;
        } catch (err: any) {
          lastError = err;
          console.warn(
            `[AtomicChatStream] lane=${candidateModel} attempt=${attempt} failed:`,
            err?.message || err,
          );
          if (streamedAny || !isRetryableStreamError(err) || clientDisconnected) {
            throw err;
          }
          await sleepMs(computeAtomicBackoffMs(i));
        }
      }
      throw lastError || new Error('All atomic chat stream lanes failed.');
    } catch (error: any) {
      console.error('Error in /api/chat-stream:', error);
      if (!clientDisconnected && !res.writableEnded) {
        const msg = error?.message || String(error);
        writeAtomicControl('error', {message: msg});
        res.write(JSON.stringify({error: msg}) + '\n');
        res.end();
      }
    } finally {
      clearInterval(heartbeat);
      atomicLaneManager.release(streamId);
    }
  });

  const distPath = path.join(__dirname, 'dist');
  const distIndexPath = path.join(distPath, 'index.html');
  let distMtimeMs: number | null = null;
  try {
    distMtimeMs = fs.statSync(distIndexPath).mtimeMs;
  } catch {
    distMtimeMs = null;
  }

  const sourceMtimesMs: number[] = [];
  for (const rel of ['index.html', 'studio.html', 'index.tsx', 'playground.tsx', 'index.css', 'genaiProxy.ts']) {
    try {
      sourceMtimesMs.push(fs.statSync(path.join(__dirname, rel)).mtimeMs);
    } catch {
      // ignore optional files
    }
  }
  try {
    for (const entry of fs.readdirSync(path.join(__dirname, 'lib'))) {
      if (entry.endsWith('.ts') && !entry.endsWith('.test.ts')) {
        sourceMtimesMs.push(fs.statSync(path.join(__dirname, 'lib', entry)).mtimeMs);
      }
    }
  } catch {
    // ignore missing lib dir
  }

  // Prefer the compiled 3-file dist/ bundle whenever fresh so preview loads use ~4 HTTP requests
  // =========================================================================
  // VEKLOM Tandem Bridge — Agent In A Box -> Shared Authority Plane
  //   - POST /api/veklom/governed-action     (issue permit -> execute -> readback)
  //   - POST /api/veklom/replay-test         (replay permit -> expect HTTP 409)
  //   - GET  /api/veklom/authority-receipts  (read single source of truth ledger)
  // =========================================================================
  const VKLM_AUTHORITY_URL = (process.env.VKLM_AUTHORITY_URL || 'http://127.0.0.1:3097').replace(/\/+$/, '');

  app.post('/api/veklom/governed-action', async (req, res) => {
    try {
      const body = (req.body ?? {}) as { action?: string; resource?: string; delta?: number };
      const action = typeof body.action === 'string' && body.action.trim() ? body.action.trim() : 'INCREMENT_COUNTER';
      const resource = typeof body.resource === 'string' && body.resource.trim() ? body.resource.trim() : 'tandem_demo_counter';
      const delta = typeof body.delta === 'number' ? body.delta : 1;

      const issueRes = await fetch(`${VKLM_AUTHORITY_URL}/api/five-tier/permit/issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, resource, delta }),
      });
      const issueData = (await issueRes.json()) as { ok?: boolean; permit?: { permitId: string }; error?: string };
      if (!issueRes.ok || !issueData.permit?.permitId) {
        res.status(issueRes.status).json({ ok: false, stage: 'PERMIT_ISSUE', authorityUrl: VKLM_AUTHORITY_URL, detail: issueData });
        return;
      }

      const permitId = issueData.permit.permitId;
      const execRes = await fetch(`${VKLM_AUTHORITY_URL}/api/five-tier/permit/consume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permitId, action, resource, delta }),
      });
      const execData = await execRes.json();
      res.status(execRes.status).json({
        source: 'agent-in-a-box',
        authorityUrl: VKLM_AUTHORITY_URL,
        permitId,
        execution: execData,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        stage: 'AUTHORITY_UNREACHABLE',
        authorityUrl: VKLM_AUTHORITY_URL,
        error: err instanceof Error ? err.message : 'Unable to reach VEKLOM authority plane.',
      });
    }
  });

  app.post('/api/veklom/replay-test', async (req, res) => {
    try {
      const body = (req.body ?? {}) as { permitId?: string; action?: string; resource?: string; delta?: number };
      const permitId = typeof body.permitId === 'string' ? body.permitId.trim() : '';
      const action = typeof body.action === 'string' && body.action.trim() ? body.action.trim() : 'INCREMENT_COUNTER';
      const resource = typeof body.resource === 'string' && body.resource.trim() ? body.resource.trim() : 'tandem_demo_counter';
      const delta = typeof body.delta === 'number' ? body.delta : 1;

      const replayRes = await fetch(`${VKLM_AUTHORITY_URL}/api/five-tier/permit/consume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permitId, action, resource, delta }),
      });
      const replayData = await replayRes.json();
      res.status(replayRes.status).json({
        source: 'agent-in-a-box',
        authorityUrl: VKLM_AUTHORITY_URL,
        permitId,
        replay: replayData,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to reach VEKLOM authority plane.',
      });
    }
  });

  app.get('/api/veklom/authority-receipts', async (_req, res) => {
    try {
      const ovRes = await fetch(`${VKLM_AUTHORITY_URL}/api/five-tier/overview`);
      const ovData = (await ovRes.json()) as {
        permitLedger?: unknown;
        permitLedgerPersistedPath?: string;
        tier5Classification?: unknown;
      };
      res.status(ovRes.status).json({
        ok: ovRes.ok,
        source: 'agent-in-a-box',
        authorityUrl: VKLM_AUTHORITY_URL,
        persistedPath: ovData.permitLedgerPersistedPath,
        permitLedger: ovData.permitLedger,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        authorityUrl: VKLM_AUTHORITY_URL,
        error: err instanceof Error ? err.message : 'Unable to reach VEKLOM authority plane.',
      });
    }
  });

  // instead of 44+ unbundled Vite dev module requests (prevents Cloud Run preview proxy rate limits).
  const useCompiledDist =
    process.env.NODE_ENV === 'production' ||
    isDistBuildFresh(distMtimeMs, sourceMtimesMs);

  if (!useCompiledDist) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distPath, {
        etag: true,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      }),
    );
    app.get(['/studio', '/studio/'], (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distPath, 'studio.html'));
    });
    app.get(['/landing', '/landing/'], (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distPath, 'landing.html'));
    });
    app.get('*all', (req, res) => {
      // Never serve text/html for missing JS/CSS/API assets (prevents MIME-type white screen)
      if (isStaticAssetPath(req.path)) {
        res.status(404).type('text/plain').send('Asset not found');
        return;
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(distIndexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Server listening on http://0.0.0.0:${PORT} (bundle=${useCompiledDist ? 'compiled-dist' : 'vite-dev'})`,
    );
  });
}

startServer();
