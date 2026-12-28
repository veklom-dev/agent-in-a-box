/* tslint:disable */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Atomic Priority & Quantum-Ready Client Stream Proxy.
 * - Priority-0 ("atomic-front") headers + preemptive session abort so new user
 *   prompts skip straight to the front of the queue.
 * - Automatic 3-attempt exponential backoff recovery on transient 502/503/504/429
 *   and network resets before yielding tokens.
 * - Seamless non-streaming `/api/chat` fallback if a reverse proxy breaks streaming.
 * - Transparent handling of NIST PQC-aligned `__atomic` NDJSON control frames.
 */

import {
  ATOMIC_STREAM_PROTOCOL,
  AtomicStreamEnvelope,
  computeAtomicBackoffMs,
  isRetryableStreamError,
  isRetryableStreamStatus,
  QUANTUM_PQC_SUITE,
} from './lib/atomicQuantumStream';

export * from '@google/genai';

export interface AtomicStreamOptions {
  sessionId?: string;
  priority?: 'atomic-front' | 'standard' | 'background';
  signal?: AbortSignal;
  onAtomicEvent?: (frame: AtomicStreamEnvelope) => void;
  fallbackEndpoint?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeIdempotencyKey(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

async function postJson(
  endpoint: string,
  body: any,
  headersExtra: Record<string, string> = {},
) {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Veklom-Stream-Protocol': ATOMIC_STREAM_PROTOCOL,
          'X-Veklom-PQC-Suite': QUANTUM_PQC_SUITE,
          'X-Veklom-Priority': 'atomic-front',
          ...headersExtra,
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({error: res.statusText}));
        const errorObj: any = new Error(
          err.error || `Request to ${endpoint} failed with status ${res.status}`,
        );
        errorObj.status = res.status;
        if (isRetryableStreamStatus(res.status) && attempt < 2) {
          lastError = errorObj;
          await sleep(computeAtomicBackoffMs(attempt));
          continue;
        }
        throw errorObj;
      }
      return res.json();
    } catch (err) {
      lastError = err;
      if (isRetryableStreamError(err) && attempt < 2) {
        await sleep(computeAtomicBackoffMs(attempt));
        continue;
      }
      throw err;
    }
  }
  throw lastError || new Error(`Request to ${endpoint} failed.`);
}

async function* postStream(
  endpoint: string,
  body: any,
  opts: AtomicStreamOptions = {},
) {
  const sessionId = opts.sessionId || `sess-${Math.random().toString(36).slice(2, 10)}`;
  const idempotencyKey = makeIdempotencyKey('atomic');
  const priority = opts.priority || 'atomic-front';
  const maxAttempts = 3;
  let yieldedModelChunk = false;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (opts.signal?.aborted) {
      return;
    }
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: opts.signal,
        headers: {
          'Content-Type': 'application/json',
          'X-Veklom-Stream-Protocol': ATOMIC_STREAM_PROTOCOL,
          'X-Veklom-PQC-Suite': QUANTUM_PQC_SUITE,
          'X-Veklom-Priority': priority,
          'X-Veklom-Session-Id': sessionId,
          'X-Veklom-Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok || !res.body) {
        const errBody = await res.json().catch(() => ({error: res.statusText}));
        const err: any = new Error(
          errBody.error ||
            `Stream request to ${endpoint} failed with status ${res.status}`,
        );
        err.status = res.status;
        if (!yieldedModelChunk && isRetryableStreamStatus(res.status) && attempt < maxAttempts - 1) {
          lastError = err;
          await sleep(computeAtomicBackoffMs(attempt));
          continue;
        }
        throw err;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, {stream: true});
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim()) continue;
          const parsed = JSON.parse(line);
          if (parsed.__atomic) {
            opts.onAtomicEvent?.(parsed.__atomic as AtomicStreamEnvelope);
            continue;
          }
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          yieldedModelChunk = true;
          yield parsed;
        }
      }

      if (buffer.trim()) {
        const parsed = JSON.parse(buffer);
        if (parsed.__atomic) {
          opts.onAtomicEvent?.(parsed.__atomic as AtomicStreamEnvelope);
        } else if (parsed.error) {
          throw new Error(parsed.error);
        } else {
          yieldedModelChunk = true;
          yield parsed;
        }
      }

      // Stream finished cleanly
      return;
    } catch (err: any) {
      if (opts.signal?.aborted || err?.name === 'AbortError') {
        return;
      }
      lastError = err;
      if (!yieldedModelChunk && isRetryableStreamError(err) && attempt < maxAttempts - 1) {
        await sleep(computeAtomicBackoffMs(attempt));
        continue;
      }
      break;
    }
  }

  // Last-resort automatic atomic fallback to non-streaming /api/chat if proxy killed streaming before first token
  if (!yieldedModelChunk && opts.fallbackEndpoint && !opts.signal?.aborted) {
    try {
      const recovered = await postJson(opts.fallbackEndpoint, body, {
        'X-Veklom-Session-Id': sessionId,
        'X-Veklom-Idempotency-Key': `${idempotencyKey}-fallback`,
      });
      yield recovered;
      return;
    } catch {
      // Fall through and throw the original error below
    }
  }

  throw lastError || new Error(`Stream request to ${endpoint} failed.`);
}

async function resolveConfig(cfg: any) {
  if (!cfg || !Array.isArray(cfg.tools)) return cfg;
  const resolvedTools = await Promise.all(
    cfg.tools.map(async (t: any) =>
      t && typeof t.tool === 'function' ? await t.tool() : t,
    ),
  );
  return {...cfg, tools: resolvedTools};
}

class ProxiedChat {
  private model: string;
  private config: any;
  private history: any[];
  private readonly sessionId: string;
  private activeAbort: AbortController | null = null;

  constructor(params: {model: string; config?: any; history?: any[]}) {
    this.model = params.model;
    this.config = params.config;
    this.history = params.history ? [...params.history] : [];
    this.sessionId = `veklom-chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  async sendMessage(params: any) {
    const message =
      typeof params === 'object' && params !== null && 'message' in params
        ? params.message
        : params;
    const mergedConfig =
      typeof params === 'object' && params !== null && 'config' in params
        ? {...this.config, ...params.config}
        : this.config;
    const wireConfig = await resolveConfig(mergedConfig);
    const result = await postJson(
      '/api/chat',
      {
        model: this.model,
        config: wireConfig,
        history: this.history,
        message,
      },
      {'X-Veklom-Session-Id': this.sessionId},
    );
    if (result.history) {
      this.history = result.history;
    }
    return result;
  }

  async sendMessageStream(params: any) {
    // Preempt any stuck prior stream on this session so new prompt skips straight to front
    if (this.activeAbort) {
      this.activeAbort.abort('superseded-by-new-atomic-prompt');
    }
    const controller = new AbortController();
    this.activeAbort = controller;

    const message =
      typeof params === 'object' && params !== null && 'message' in params
        ? params.message
        : params;
    const mergedConfig =
      typeof params === 'object' && params !== null && 'config' in params
        ? {...this.config, ...params.config}
        : this.config;
    const onAtomicEvent =
      typeof params === 'object' && params !== null && typeof params.onAtomicEvent === 'function'
        ? params.onAtomicEvent
        : undefined;

    const self = this;
    const userParts = Array.isArray(message)
      ? message.map((m) =>
          typeof m === 'string' ? {text: m} : m?.text ? {text: m.text} : m,
        )
      : [{text: String(message)}];
    self.history.push({role: 'user', parts: userParts});

    async function* streamGenerator() {
      const callableTools = (mergedConfig?.tools || []).filter(
        (t: any) => t && typeof t.callTool === 'function',
      );
      const wireConfig = await resolveConfig(mergedConfig);
      let currentMessage: any = message;
      try {
        for (let turn = 0; turn < 5; turn++) {
          let fullText = '';
          const functionCalls: any[] = [];
          const modelParts: any[] = [];
          for await (const chunk of postStream(
            '/api/chat-stream',
            {
              model: self.model,
              config: wireConfig,
              history: self.history.slice(0, -1),
              message: currentMessage,
            },
            {
              sessionId: self.sessionId,
              priority: 'atomic-front',
              signal: controller.signal,
              onAtomicEvent,
              fallbackEndpoint: '/api/chat',
            },
          )) {
            fullText += chunk.text || '';
            for (const cand of chunk.candidates || []) {
              for (const part of cand.content?.parts || []) {
                modelParts.push(part);
                if (part.functionCall) {
                  functionCalls.push(part.functionCall);
                }
              }
            }
            yield chunk;
          }
          self.history.push({
            role: 'model',
            parts: modelParts.length > 0 ? modelParts : [{text: fullText}],
          });
          if (functionCalls.length > 0 && callableTools.length > 0) {
            const toolResponses: any[] = [];
            for (const ct of callableTools) {
              const resParts = await ct.callTool(functionCalls);
              if (Array.isArray(resParts)) toolResponses.push(...resParts);
            }
            if (toolResponses.length > 0) {
              currentMessage = toolResponses;
              self.history.push({role: 'user', parts: toolResponses});
              continue;
            }
          }
          break;
        }
      } finally {
        if (self.activeAbort === controller) {
          self.activeAbort = null;
        }
      }
    }
    return streamGenerator();
  }

  async getHistory() {
    return this.history;
  }
}

export class GoogleGenAI {
  constructor(_options?: any) {}

  models = {
    generateContent: (params: any) => postJson('/api/generate-content', params),
    generateContentStream: (params: any) =>
      Promise.resolve(
        postStream('/api/generate-content-stream', params, {
          priority: 'atomic-front',
          fallbackEndpoint: '/api/generate-content',
        }),
      ),
    generateImages: (params: any) => postJson('/api/generate-images', params),
  };

  files = {
    upload: async (params: any) => {
      const file: File | Blob = params.file;
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Data = btoa(binary);
      return postJson('/api/files-upload', {
        displayName:
          params.config?.displayName || (file as File).name || 'upload',
        mimeType: params.config?.mimeType || file.type || 'video/mp4',
        base64Data,
      });
    },
    get: (params: any) => postJson('/api/files-get', params),
  };

  chats = {
    create: (params: any) => new ProxiedChat(params),
  };
}
