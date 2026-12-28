/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Browser WebMCP Bridge (Just-In-Time Scoped Tool Leasing)
 * Registers only the least-privilege VEKLOM tools authorized for the active scope
 * onto navigator.modelContext (when available) and window.__VEKLOM_WEBMCP__.
 */
(function initVeklomWebMcpBridge(globalObj) {
  async function connectVeklomWebMcp(options) {
    const opts = options || {};
    const baseUrl = String(opts.baseUrl || '').replace(/\/+$/, '');
    const scope = String(opts.scope || 'observer').toLowerCase();

    const leaseRes = await fetch(
      `${baseUrl}/api/webmcp/tools?scope=${encodeURIComponent(scope)}`,
      {headers: {Accept: 'application/json'}},
    );
    if (!leaseRes.ok) {
      throw new Error(`WebMCP lease request failed (HTTP ${leaseRes.status})`);
    }
    const lease = await leaseRes.json();

    const executeTool = async (toolName, args) => {
      if (lease.eStopHalted) {
        return {
          httpStatus: 423,
          payload: { error: { code: 'e_stop_halted', message: 'E-Stop (HTTP 423) is active: WebMCP call blocked' } },
        };
      }
      const toolMeta = registeredTools.find((t) => t.name === toolName);
      if (!toolMeta) {
        return {
          httpStatus: 403,
          payload: { error: { code: 'tool_not_leased', message: `Tool "${toolName}" is not in active lease scope "${scope}"` } },
        };
      }
      const rpcRes = await fetch(`${baseUrl}/api/mcp/rpc`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: `webmcp-${Date.now().toString(36)}`,
          method: 'tools/call',
          params: {name: toolName, arguments: args || {}},
        }),
      });
      const payload = await rpcRes.json();
      return {httpStatus: rpcRes.status, payload};
    };

    const registeredTools = (lease.tools || []).map((tool) => ({
      name: String(tool.name || '').slice(0, 30),
      description: String(tool.description || '').slice(0, 500),
      inputSchema: tool.inputSchema,
      mutating: Boolean(tool.mutating),
      readOnlyHint: !tool.mutating,
      consequentialHint: Boolean(tool.mutating),
      untrustedContentHint: Boolean(tool.untrustedContentHint),
      estimatedMeterUnits: Number(tool.estimatedMeterUnits || 1),
      execute: (args) => executeTool(String(tool.name || '').slice(0, 30), args),
    }));

    // Register with emerging W3C/Browser navigator.modelContext if present
    if (
      typeof navigator !== 'undefined' &&
      navigator.modelContext &&
      typeof navigator.modelContext.registerTool === 'function'
    ) {
      for (const tool of registeredTools) {
        try {
          navigator.modelContext.registerTool({
            name: tool.name,
            description: tool.description,
            inputSchema: tool.inputSchema,
            execute: tool.execute,
          });
        } catch (_err) {
          // Ignore duplicate registration across hot-reconnects
        }
      }
    }

    const handle = {
      protocol: lease.protocol,
      scope: lease.requestedScope,
      eStopHalted: Boolean(lease.eStopHalted),
      policyNote: lease.policyNote,
      tools: registeredTools,
      executeTool,
    };

    globalObj.__VEKLOM_WEBMCP__ = handle;
    return handle;
  }

  globalObj.connectVeklomWebMcp = connectVeklomWebMcp;
})(typeof window !== 'undefined' ? window : globalThis);
