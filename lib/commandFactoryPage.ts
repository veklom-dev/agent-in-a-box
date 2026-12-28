/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Modular Command Factory — Separate Authoritative Operations Console (`/command-factory`).
 *
 * Intentionally decoupled from Agent In A Box's creative studio frontend.
 * Consumes the exact same Shared Intent & Evidence backend API (`/api/unified/sessions`,
 * `/api/governance/epoch`, `/api/mcp/rpc`) so operators can monitor live execution,
 * inspect chained RFC 8785 receipts, verify telemetry, trigger authoritative E-Stop
 * commands, and verify Copilot tandem reports referencing the exact same sessionId & executionId.
 */

export function renderCommandFactoryHtml(): string {
  return `<!DOCTYPE html>
<html lang="en-CA">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>VEKLOM Command Factory — Authoritative Operations Console</title>
  <style>
    :root {
      --bg: #070d14;
      --surface: #0d1622;
      --surface-2: #122030;
      --border: #1e3348;
      --border-strong: #2c4a66;
      --text: #e6f0f8;
      --muted: #8ea6bc;
      --cyan: #22d3ee;
      --emerald: #34d399;
      --amber: #f59e0b;
      --rose: #fb7185;
      --mono: ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, monospace;
      --sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--sans);
      font-size: 13.5px;
      line-height: 1.45;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 20px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .brand {
      display: flex;
      align-items: baseline;
      gap: 10px;
    }
    .brand-title {
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--cyan);
    }
    .brand-sub {
      font-size: 12px;
      color: var(--muted);
    }
    .top-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .btn {
      appearance: none;
      border: 1px solid var(--border-strong);
      background: var(--surface-2);
      color: var(--text);
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn:hover { border-color: var(--cyan); color: var(--cyan); }
    .btn-danger { border-color: var(--rose); color: var(--rose); }
    .btn-danger:hover { background: rgba(251, 113, 133, 0.14); color: #fecdd3; border-color: var(--rose); }
    .btn-primary { background: var(--cyan); color: #05131e; border-color: var(--cyan); }
    .btn-primary:hover { background: #38e0fa; color: #05131e; }
    .layout {
      max-width: 1360px;
      margin: 0 auto;
      padding: 20px;
      display: grid;
      grid-template-columns: 300px minmax(0, 1fr);
      gap: 18px;
    }
    @media (max-width: 900px) {
      .layout { grid-template-columns: 1fr; }
    }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 14px;
      margin-bottom: 16px;
    }
    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--border);
    }
    .panel-title {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .mono { font-family: var(--mono); font-variant-numeric: tabular-nums; }
    .status-ok { color: var(--emerald); font-weight: 700; }
    .status-warn { color: var(--amber); font-weight: 700; }
    .status-bad { color: var(--rose); font-weight: 700; }
    .session-item {
      width: 100%;
      text-align: left;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 10px;
      border-radius: 6px;
      margin-bottom: 8px;
      cursor: pointer;
    }
    .session-item.active { border-color: var(--cyan); }
    .session-id { font-size: 12px; font-weight: 700; color: var(--cyan); }
    .session-meta { font-size: 11px; color: var(--muted); margin-top: 3px; }
    .kv-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 10px;
    }
    .kv-cell {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 10px;
    }
    .kv-label {
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
      margin-bottom: 4px;
    }
    .kv-value { font-size: 13px; font-weight: 600; word-break: break-all; }
    .stage-strip {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 8px;
      margin-top: 10px;
    }
    @media (max-width: 640px) {
      .stage-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    .stage-box {
      padding: 8px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      font-size: 11.5px;
      text-align: center;
    }
    .stage-box.done {
      border-color: var(--emerald);
      color: var(--emerald);
      font-weight: 700;
    }
    .timeline-row {
      border: 1px solid var(--border);
      background: var(--surface-2);
      border-radius: 6px;
      padding: 9px 10px;
      margin-bottom: 8px;
    }
    .timeline-head {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      font-size: 11.5px;
      flex-wrap: wrap;
    }
    .timeline-detail {
      font-size: 12px;
      color: var(--muted);
      margin-top: 4px;
    }
    pre.json-box {
      margin: 0;
      padding: 12px;
      background: #050a10;
      border: 1px solid var(--border);
      border-radius: 6px;
      color: #c8e1f5;
      font-family: var(--mono);
      font-size: 11.5px;
      overflow-x: auto;
      max-height: 280px;
    }
    .claims-list {
      margin: 0;
      padding-left: 18px;
      color: var(--muted);
      font-size: 12px;
    }
    .claims-list li { margin-bottom: 6px; }
    .empty-state {
      color: var(--muted);
      font-size: 12.5px;
      padding: 12px 0;
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="brand">
      <span class="brand-title">VEKLOM Command Factory</span>
      <span class="brand-sub">Separate Operations Console · Shared Intent &amp; Evidence Contract</span>
    </div>
    <div class="top-actions">
      <button id="cfRefreshBtn" type="button" class="btn">Refresh Now</button>
      <button id="cfSpawnBtn" type="button" class="btn btn-primary">Init VEKLOM-UNIFIED-SESSION-001</button>
      <button id="cfEstopBtn" type="button" class="btn btn-danger">Toggle Authority E-Stop</button>
      <a href="/" class="btn">Open Agent In A Box Studio</a>
    </div>
  </header>

  <main class="layout">
    <aside>
      <section class="panel" data-testid="cf-sessions-panel">
        <div class="panel-head">
          <span class="panel-title">Authoritative Sessions</span>
          <span id="cfSessionCount" class="mono">0</span>
        </div>
        <div id="cfSessionList"></div>
      </section>

      <section class="panel" data-testid="cf-workspaces-panel">
        <div class="panel-head">
          <span class="panel-title">Connected Workspaces (Multi-Box)</span>
          <span id="cfWorkspaceCount" class="mono">0</span>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
          <button id="cfSpawnClassroomBtn" type="button" class="btn" style="font-size:11px;padding:4px 8px;">Classroom 3-Box</button>
          <button id="cfSpawnTeamsBtn" type="button" class="btn" style="font-size:11px;padding:4px 8px;">Teams 3-Box</button>
        </div>
        <div id="cfWorkspaceList"></div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <span class="panel-title">Engineering Claims Boundary</span>
        </div>
        <ul id="cfClaimsList" class="claims-list"></ul>
      </section>
    </aside>

    <section id="cfDetailColumn" data-testid="cf-detail-panel">
      <div class="panel">
        <div class="panel-head">
          <span class="panel-title">Authoritative Execution Record</span>
          <span id="cfAuthorityStatus" class="mono">LOADING…</span>
        </div>
        <div id="cfMetaGrid" class="kv-grid"></div>
        <div id="cfStageStrip" class="stage-strip"></div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <span class="panel-title">Live Observed Telemetry &amp; Governed Parameters</span>
          <span id="cfTelemetryBadge" class="mono">—</span>
        </div>
        <div id="cfParamGrid" class="kv-grid"></div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <span class="panel-title">Chained RFC-8785 Receipt &amp; Execution Timeline</span>
          <span id="cfReceiptSummary" class="mono">—</span>
        </div>
        <div id="cfTimelineList"></div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <span class="panel-title">Structured Copilot Verification Payload (Machine-Readable JSON)</span>
          <span id="cfCopilotVerdict" class="mono">—</span>
        </div>
        <pre id="cfCopilotJson" class="json-box">{}</pre>
      </div>
    </section>
  </main>

  <script>
    (function () {
      const qs = new URLSearchParams(window.location.search);
      let activeSessionId = qs.get('session') || 'VEKLOM-UNIFIED-SESSION-001';
      let currentEStop = false;

      function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = String(text);
        return node;
      }

      function clearNode(node) {
        while (node.firstChild) node.removeChild(node.firstChild);
      }

      async function loadAll() {
        try {
          const wsRes = await fetch('/api/workspaces', {cache: 'no-store'});
          if (wsRes.ok) {
            const wsData = await wsRes.json();
            const workspaces = Array.isArray(wsData.workspaces) ? wsData.workspaces : [];
            const wsCountEl = document.getElementById('cfWorkspaceCount');
            if (wsCountEl) wsCountEl.textContent = String(workspaces.length);
            const wsListEl = document.getElementById('cfWorkspaceList');
            if (wsListEl) {
              clearNode(wsListEl);
              if (workspaces.length === 0) {
                wsListEl.appendChild(el('div', 'empty-state', 'No connected multi-box workspaces yet.'));
              } else {
                for (const w of workspaces) {
                  const row = el('div', 'timeline-row');
                  const head = el('div', 'timeline-head mono');
                  head.appendChild(el('span', '', w.workspaceId));
                  head.appendChild(
                    el(
                      'span',
                      w.frozen ? 'status-bad' : 'status-ok',
                      w.frozen ? 'FROZEN (423)' : (w.released ? 'RELEASED' : 'ACTIVE'),
                    ),
                  );
                  row.appendChild(head);
                  row.appendChild(
                    el(
                      'div',
                      'timeline-detail mono',
                      w.edition.toUpperCase() +
                        ' · ' +
                        (w.participants ? w.participants.length : 0) +
                        ' isolated boxes · ' +
                        (w.receipts ? w.receipts.length : 0) +
                        ' chained receipts · chain ' +
                        (w.receiptChainValid ? 'INTACT' : 'BROKEN'),
                    ),
                  );
                  wsListEl.appendChild(row);
                }
              }
            }
          }

          const listRes = await fetch('/api/unified/sessions', {cache: 'no-store'});
          const listData = await listRes.json();
          const sessions = Array.isArray(listData.sessions) ? listData.sessions : [];
          currentEStop = Boolean(listData.eStopHalted);
          document.getElementById('cfSessionCount').textContent = String(sessions.length);

          const estopBtn = document.getElementById('cfEstopBtn');
          estopBtn.textContent = currentEStop ? 'Clear Authority E-Stop' : 'Engage Authority E-Stop';

          const listEl = document.getElementById('cfSessionList');
          clearNode(listEl);

          if (sessions.length === 0) {
            listEl.appendChild(el('div', 'empty-state', 'No active unified sessions yet. Click "Init VEKLOM-UNIFIED-SESSION-001" or start from Agent In A Box / Copilot MCP.'));
            renderEmptyDetail();
            return;
          }

          if (!sessions.some((s) => s.sessionId === activeSessionId)) {
            activeSessionId = sessions[0].sessionId;
          }

          for (const s of sessions) {
            const btn = el('button', 'session-item' + (s.sessionId === activeSessionId ? ' active' : ''));
            btn.type = 'button';
            btn.appendChild(el('div', 'session-id mono', s.sessionId));
            btn.appendChild(el('div', 'session-meta mono', s.executionId + ' · ' + s.authorityDecision + ' · ' + s.receiptCount + ' receipts'));
            btn.addEventListener('click', () => {
              activeSessionId = s.sessionId;
              loadAll();
            });
            listEl.appendChild(btn);
          }

          const detailRes = await fetch('/api/unified/sessions/' + encodeURIComponent(activeSessionId), {cache: 'no-store'});
          if (!detailRes.ok) {
            renderEmptyDetail();
            return;
          }
          const detail = await detailRes.json();
          renderDetail(detail);
        } catch (err) {
          document.getElementById('cfAuthorityStatus').textContent = 'SYNC ERROR';
        }
      }

      function renderEmptyDetail() {
        document.getElementById('cfAuthorityStatus').textContent = 'IDLE';
        clearNode(document.getElementById('cfMetaGrid'));
        clearNode(document.getElementById('cfStageStrip'));
        clearNode(document.getElementById('cfParamGrid'));
        clearNode(document.getElementById('cfTimelineList'));
        document.getElementById('cfCopilotJson').textContent = '{}';
      }

      function renderDetail(detail) {
        const cf = detail.commandFactory;
        const report = detail.copilotReport;
        if (!cf) return;

        const statusEl = document.getElementById('cfAuthorityStatus');
        statusEl.textContent = cf.eStopHalted
          ? 'E-STOP HALTED (423)'
          : cf.authorityDecision + ' · ' + cf.authorityRuleId + ' · Epoch ' + cf.systemEpoch;
        statusEl.className = 'mono ' + (cf.eStopHalted || cf.authorityDecision === 'BLOCK' ? 'status-bad' : 'status-ok');

        const metaEl = document.getElementById('cfMetaGrid');
        clearNode(metaEl);
        const metaRows = [
          ['Authoritative Session ID', cf.sessionId],
          ['Execution ID', cf.executionId + ' (v' + cf.executionVersion + ')'],
          ['Initiator', cf.initiator],
          ['Receipt Chain', (cf.receiptChainValid ? 'VALID' : 'BROKEN') + ' · ' + cf.receiptCount + ' chained'],
          ['Latest Receipt Digest', cf.latestReceiptDigest],
          ['Code Digest', cf.codeDigest],
        ];
        for (const [k, v] of metaRows) {
          const cell = el('div', 'kv-cell');
          cell.appendChild(el('div', 'kv-label', k));
          cell.appendChild(el('div', 'kv-value mono', v));
          metaEl.appendChild(cell);
        }

        const stageEl = document.getElementById('cfStageStrip');
        clearNode(stageEl);
        const stages = [
          ['create', '1. Create'],
          ['control', '2. Control'],
          ['execute', '3. Execute'],
          ['verify', '4. Verify'],
          ['improve', '5. Improve'],
        ];
        for (const [key, label] of stages) {
          const done = Boolean(cf.completedStages && cf.completedStages[key]);
          stageEl.appendChild(el('div', 'stage-box mono' + (done ? ' done' : ''), label + (done ? ' ✓' : ' ·')));
        }

        const tel = cf.latestTelemetry;
        const telBadge = document.getElementById('cfTelemetryBadge');
        telBadge.textContent = tel
          ? tel.fps + ' FPS · ' + tel.frameMs + ' ms · ' + tel.health + ' (' + tel.activeCanvasMode.toUpperCase() + ')'
          : 'Awaiting Agent In A Box telemetry sample';
        telBadge.className = 'mono ' + (tel ? (tel.health === 'NOMINAL' ? 'status-ok' : 'status-warn') : '');

        const paramEl = document.getElementById('cfParamGrid');
        clearNode(paramEl);
        for (const p of cf.parameters || []) {
          const cell = el('div', 'kv-cell');
          cell.appendChild(el('div', 'kv-label', 'Parameter · ' + p.name));
          cell.appendChild(el('div', 'kv-value mono', String(p.value)));
          paramEl.appendChild(cell);
        }

        const rcptSum = document.getElementById('cfReceiptSummary');
        rcptSum.textContent = (cf.receiptChainValid ? 'INTACT' : 'BROKEN') + ' · ' + cf.receiptCount + ' receipts';
        rcptSum.className = 'mono ' + (cf.receiptChainValid ? 'status-ok' : 'status-bad');

        const tlEl = document.getElementById('cfTimelineList');
        clearNode(tlEl);
        const items = Array.isArray(cf.recentTimeline) ? cf.recentTimeline.slice().reverse() : [];
        for (const ev of items) {
          const row = el('div', 'timeline-row');
          const head = el('div', 'timeline-head mono');
          head.appendChild(el('span', '', ev.stage.toUpperCase() + ' · ' + ev.action + ' (' + ev.actor + ')'));
          head.appendChild(el('span', ev.decision === 'BLOCK' ? 'status-bad' : 'status-ok', ev.decision + ' · ' + ev.receiptDigest));
          row.appendChild(head);
          row.appendChild(el('div', 'timeline-detail', ev.detail));
          tlEl.appendChild(row);
        }

        const verdictEl = document.getElementById('cfCopilotVerdict');
        verdictEl.textContent = report ? report.overallStatus + ' · ' + report.findings.length + ' findings' : '—';
        verdictEl.className = 'mono ' + (report && report.overallStatus === 'VERIFIED' ? 'status-ok' : 'status-warn');
        document.getElementById('cfCopilotJson').textContent = JSON.stringify(report || {}, null, 2);

        const claimsEl = document.getElementById('cfClaimsList');
        clearNode(claimsEl);
        if (cf.claimsBoundary) {
          for (const val of Object.values(cf.claimsBoundary)) {
            claimsEl.appendChild(el('li', '', String(val)));
          }
        }
      }

      document.getElementById('cfRefreshBtn').addEventListener('click', loadAll);
      document.getElementById('cfSpawnBtn').addEventListener('click', async () => {
        await fetch('/api/unified/sessions', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            sessionId: 'VEKLOM-UNIFIED-SESSION-001',
            initiator: 'command-factory',
          }),
        });
        activeSessionId = 'VEKLOM-UNIFIED-SESSION-001';
        loadAll();
      });
      document.getElementById('cfSpawnClassroomBtn').addEventListener('click', async () => {
        await fetch('/api/workspaces/demo', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({edition: 'classroom'}),
        });
        loadAll();
      });
      document.getElementById('cfSpawnTeamsBtn').addEventListener('click', async () => {
        await fetch('/api/workspaces/demo', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({edition: 'teams'}),
        });
        loadAll();
      });
      document.getElementById('cfEstopBtn').addEventListener('click', async () => {
        await fetch('/api/governance/estop', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({halted: !currentEStop}),
        });
        loadAll();
      });

      loadAll();
      window.setInterval(loadAll, 3500);
    })();
  </script>
</body>
</html>`;
}
