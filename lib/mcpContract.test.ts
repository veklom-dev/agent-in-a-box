import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMcpToolResult,
  MCP_PROTOCOL_VERSION,
  MCP_TOOL_MANIFEST,
  validateMcpRpcRequest,
} from './mcpContract';

test('MCP tool manifest exposes all 16 governed tools including unified session, connected workspaces, and concurrent benchmark', () => {
  assert.equal(MCP_TOOL_MANIFEST.length, 16);
  const epochTool = MCP_TOOL_MANIFEST.find((t) => t.name === 'veklom.submit_epoch_command');
  assert.ok(epochTool);
  assert.equal(epochTool.requiresEpoch, true);
  const sekedTool = MCP_TOOL_MANIFEST.find((t) => t.name === 'veklom.evaluate_seked_fsm');
  assert.ok(sekedTool);
  for (const name of [
    'veklom.session.create',
    'veklom.session.control',
    'veklom.session.verify',
    'veklom.session.improve',
    'veklom.workspace.create',
    'veklom.workspace.action',
    'veklom.workspace.freeze',
    'veklom.benchmark.concurrent',
  ]) {
    assert.ok(
      MCP_TOOL_MANIFEST.find((t) => t.name === name),
      `Missing MCP governed tool: ${name}`,
    );
  }
});

test('validateMcpRpcRequest enforces JSON-RPC 2.0 structure fail-closed', () => {
  assert.equal(validateMcpRpcRequest(null).valid, false);
  assert.equal(validateMcpRpcRequest({jsonrpc: '1.0', method: 'tools/list'}).valid, false);
  const ok = validateMcpRpcRequest({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: 'veklom.get_state'}});
  assert.equal(ok.valid, true);
  assert.equal(ok.method, 'tools/call');
});

test('MCP 2026-07-28 structured tool result mirrors JSON into TextContent and preserves isError', () => {
  assert.equal(MCP_PROTOCOL_VERSION, '2026-07-28');
  const res = buildMcpToolResult({ok: false, violationCode: 'R-PARAM-BOUNDS'}, true);
  assert.equal(res.isError, true);
  assert.equal(res.structuredContent.violationCode, 'R-PARAM-BOUNDS');
  assert.equal(res.content[0].type, 'text');
  assert.equal(JSON.parse(res.content[0].text).violationCode, 'R-PARAM-BOUNDS');
});
