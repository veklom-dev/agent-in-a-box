/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Unified External API & Model Context Protocol (MCP) JSON-RPC 2.0 Contract.
 * Enables external AI agents, IDEs, and CI pipelines to inspect state, evaluate
 * Glass-Box policies, run formal math proofs, and submit monotonic Epoch commands.
 */

export interface McpToolAnnotations {
  readOnlyHint: boolean;
  destructiveHint: boolean;
  idempotentHint: boolean;
  openWorldHint: boolean;
}

export interface McpToolDefinition {
  name: string;
  description: string;
  requiresEpoch: boolean;
  annotations?: McpToolAnnotations;
  inputSchema: {
    type: 'object';
    properties: Record<string, {type: string; description: string}>;
    required?: string[];
    additionalProperties?: boolean;
  };
  outputSchema?: {
    type: 'object';
    properties: Record<string, {type: string; description?: string}>;
    required?: string[];
    additionalProperties?: boolean;
  };
}

export interface McpStructuredToolResult {
  isError: boolean;
  content: Array<{type: 'text'; text: string}>;
  structuredContent: Record<string, unknown>;
}

export const MCP_PROTOCOL_VERSION = '2026-07-28';
export const SUPPORTED_MCP_PROTOCOL_VERSIONS = [
  '2026-07-28',
  '2025-06-18',
  '2025-03-26',
] as const;

export const MCP_DISCOVERY_CACHE = {
  ttlMs: 300_000,
  cacheScope: 'server' as const,
};

export function buildMcpToolResult(
  payload: Record<string, unknown>,
  isError = false,
): McpStructuredToolResult {
  return {
    isError,
    content: [{type: 'text', text: JSON.stringify(payload)}],
    structuredContent: payload,
  };
}

export const MCP_TOOL_MANIFEST: McpToolDefinition[] = [
  {
    name: 'veklom.get_state',
    description: 'Returns authoritative VEKLOM system epoch, E-Stop halt status, receipt chain count, and available vertical packs.',
    requiresEpoch: false,
    inputSchema: {type: 'object', properties: {}},
  },
  {
    name: 'veklom.list_cartridges',
    description: 'Lists all Glass-Box verified Vertical Packs and Pocket-Knife cartridges with their RFC-8785 digests.',
    requiresEpoch: false,
    inputSchema: {type: 'object', properties: {}},
  },
  {
    name: 'veklom.evaluate_guard_spine',
    description: 'Runs deterministic fail-closed Glass-Box verification on a candidate p5.js sketch.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        code: {type: 'string', description: 'Candidate p5.js JavaScript source code'},
        cartridgeId: {type: 'string', description: 'Optional cartridge identifier'},
      },
      required: ['code'],
    },
  },
  {
    name: 'veklom.run_math_proofs',
    description: 'Executes all 6 live Raft Slab formal mathematics self-checks (Stern-Brocot, Cauchy Flux, K-Barrier, 3-State, Killing-Word, Hopf/Catalytic).',
    requiresEpoch: false,
    inputSchema: {type: 'object', properties: {}},
  },
  {
    name: 'veklom.submit_epoch_command',
    description: 'Submits a monotonic epoch-fenced governance command (E_cmd > E_sys). Stale or replayed epochs fail closed with HTTP 423.',
    requiresEpoch: true,
    inputSchema: {
      type: 'object',
      properties: {
        eCmd: {type: 'number', description: 'Strictly monotonic epoch integer > E_sys'},
        action: {type: 'string', description: 'Governance action (E_STOP_HALT | E_STOP_CLEAR | POLICY_SEAL | LEASE_RENEW)'},
        idempotencyKey: {type: 'string', description: 'Unique single-use idempotency token'},
      },
      required: ['eCmd', 'action', 'idempotencyKey'],
    },
  },
  {
    name: 'veklom.export_sentinel_audit',
    description: 'Exports the contiguous Vaara Decision->Execution receipt ledger in Microsoft Sentinel VeklomGovernanceAudit_CL DCR format.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        locale: {type: 'string', description: 'en-CA or fr-CA'},
      },
    },
  },
  {
    name: 'veklom.evaluate_seked_fsm',
    description: 'Evaluates the deterministic 100,000-state Seked Governor (Energy, Resistance, Clarity, Drive, Stability), locks token budget on high friction, and issues a non-blocking ML-DSA-65 deli ticket.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        energy: {type: 'number', description: 'Physical / compute capacity (0-9)'},
        resistance: {type: 'number', description: 'Structural overhead / friction (0-9)'},
        clarity: {type: 'number', description: 'Signal purity / semantic clarity (0-9)'},
        drive: {type: 'number', description: 'Actuation momentum (0-9)'},
        stability: {type: 'number', description: 'Equilibrium / invariance (0-9)'},
      },
    },
  },
  {
    name: 'veklom.session.create',
    description:
      'Step 1 (Create): Initiates a governed unified session (e.g. VEKLOM-UNIFIED-SESSION-001) through the VEKLOM authority layer so it appears live in Agent In A Box and Command Factory.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: {type: 'string', description: 'Session identifier (default VEKLOM-UNIFIED-SESSION-001)'},
        veklom_session_id: {type: 'string', description: 'Stateless MCP 2026-07-28 session handle alias'},
        title: {type: 'string', description: 'Human-readable simulation title'},
        intent: {type: 'string', description: 'Goal/intent description'},
        sketchCode: {type: 'string', description: 'Optional candidate p5.js code (defaults to canonical orbital resonance simulation)'},
      },
    },
  },
  {
    name: 'veklom.session.control',
    description:
      'Steps 2-3 (Control -> Execute): Applies a live parameter adjustment through the VEKLOM authority layer and chains a new RFC-8785 execution receipt.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: {type: 'string', description: 'Authoritative session identifier'},
        veklom_session_id: {type: 'string', description: 'Stateless MCP 2026-07-28 session handle alias'},
        expected_version: {type: 'number', description: 'Optional optimistic concurrency version guard'},
        paramName: {type: 'string', description: 'Top-level numeric parameter name (e.g. particleCount, orbitSpeed)'},
        value: {type: 'number', description: 'New numeric value within VEKLOM policy safety bounds'},
        reason: {type: 'string', description: 'Optional operator/Copilot reason'},
      },
      required: ['sessionId', 'paramName', 'value'],
    },
  },
  {
    name: 'veklom.session.verify',
    description:
      'Step 4 (Verify): Returns machine-readable verification evidence (authority verdict, receipt chain validity, observed telemetry, actionable findings, and engineering claims boundary) for Copilot.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: {type: 'string', description: 'Authoritative session identifier'},
        veklom_session_id: {type: 'string', description: 'Stateless MCP 2026-07-28 session handle alias'},
      },
    },
  },
  {
    name: 'veklom.session.improve',
    description:
      'Step 5 (Improve): Consumes structured verification findings and applies a governed optimization/improvement patch through the VEKLOM authority layer.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: {type: 'string', description: 'Authoritative session identifier'},
        veklom_session_id: {type: 'string', description: 'Stateless MCP 2026-07-28 session handle alias'},
        expected_version: {type: 'number', description: 'Optional optimistic concurrency version guard'},
        customCode: {type: 'string', description: 'Optional improved p5.js source code; omit to apply deterministic safe optimizations'},
        summary: {type: 'string', description: 'Short summary of the improvement applied'},
      },
      required: ['sessionId'],
    },
  },
  {
    name: 'veklom.workspace.create',
    description:
      'Creates a 3-box VEKLOM Connected Workspace demo (Classroom: Teacher + 2 Students, or Teams: Lead + 2 Engineers) with isolated boxes and chained RFC-8785 receipts.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        edition: {type: 'string', description: 'classroom or teams'},
        workspaceId: {type: 'string', description: 'Optional workspace identifier'},
      },
      required: ['edition'],
    },
  },
  {
    name: 'veklom.workspace.action',
    description:
      'Executes a governed participant action (tune_param, submit_observation, prohibited_probe, read_private_box) inside a Connected Workspace with strict cross-box isolation.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: {type: 'string', description: 'Connected Workspace identifier'},
        actorBoxId: {type: 'string', description: 'Acting participant box ID'},
        targetBoxId: {type: 'string', description: 'Optional target box ID (cross-box fails closed 403)'},
        action: {type: 'string', description: 'tune_param | submit_observation | prohibited_probe | read_private_box'},
        paramName: {type: 'string', description: 'Parameter name for tune_param'},
        value: {type: 'number', description: 'Numeric value for tune_param'},
        note: {type: 'string', description: 'Observation note for submit_observation'},
      },
      required: ['workspaceId', 'actorBoxId', 'action'],
    },
  },
  {
    name: 'veklom.workspace.freeze',
    description:
      'Engages or clears Authority Session Freeze (HTTP 423) on a Connected Workspace. Restricted to Teacher or Project Lead roles.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: {type: 'string', description: 'Connected Workspace identifier'},
        actorBoxId: {type: 'string', description: 'Authority box ID (teacher-box or lead-box)'},
        frozen: {type: 'boolean', description: 'true to freeze participant mutations (HTTP 423), false to resume'},
      },
      required: ['workspaceId', 'actorBoxId', 'frozen'],
    },
  },
  {
    name: 'veklom.benchmark.concurrent',
    description:
      'Runs VEKLOM-CONCURRENT-GOVERNANCE-001 across N isolated concurrent boxes (e.g. 1, 5, 30 Classroom, 100 Department) verifying latency, 0 cross-session leaks, and 100% receipt integrity.',
    requiresEpoch: false,
    inputSchema: {
      type: 'object',
      properties: {
        clientCount: {type: 'number', description: 'Number of concurrent isolated boxes (1-250); omit to run [1, 5, 30, 100] matrix'},
      },
    },
  },
  {
    name: 'veklom.geostats.estimate',
    description:
      'Evaluates a deterministic 3D Ordinary Kriging continuous field at a target point using anisotropic nested variogram structures (spherical, exponential, gaussian). Returns estimate, variance, weights, and epistemicState (verified | present | degraded).',
    requiresEpoch: false,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      properties: {
        samples: {type: 'array', description: 'Array of measured samples: [{ id, x, y, z, value }]'},
        model: {type: 'object', description: 'VariogramModel: { nugget, structures: [{ type, sill, anisotropy }] }'},
        target: {type: 'object', description: 'Target SpatialPoint to estimate: { x, y, z }'},
      },
      required: ['samples', 'model', 'target'],
      additionalProperties: false,
    },
  },
];

export interface ParsedMcpRpcRequest {
  valid: boolean;
  id: string | number | null;
  method?: string;
  params: Record<string, unknown>;
  errorMessage?: string;
}

export function validateMcpRpcRequest(body: unknown): ParsedMcpRpcRequest {
  if (!body || typeof body !== 'object') {
    return {valid: false, id: null, params: {}, errorMessage: 'Invalid JSON-RPC payload.'};
  }
  const obj = body as Record<string, unknown>;
  const id = typeof obj.id === 'string' || typeof obj.id === 'number' ? obj.id : null;
  if (obj.jsonrpc !== '2.0') {
    return {valid: false, id, params: {}, errorMessage: 'jsonrpc must equal "2.0".'};
  }
  if (typeof obj.method !== 'string' || obj.method.trim().length === 0) {
    return {valid: false, id, params: {}, errorMessage: 'Missing JSON-RPC method string.'};
  }
  const params =
    obj.params && typeof obj.params === 'object' && !Array.isArray(obj.params)
      ? (obj.params as Record<string, unknown>)
      : {};
  return {valid: true, id, method: obj.method.trim(), params};
}
