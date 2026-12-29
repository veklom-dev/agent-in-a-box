/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Semmelweis-ISO Centerpiece Landing & Live Demo Workbench (/iso-demo)
 * Mounted alongside existing box.veklom.com with ZERO changes to `/` UX.
 * Bilingual en-CA / fr-CA, epistemic badges (no generic spinners), zero mocks.
 */

export function renderIsoCenterpieceHtml(): string {
  return `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>VEKLOM Agent In A Box — Semmelweis-ISO Live Centerpiece</title>
<style>
  :root { --bg:#070b10; --panel:#0d1520; --border:#1e2d3d; --text:#e6eef6; --muted:#8ea4bc; --cyan:#22d3ee; --verified:#10b981; --warn:#f59e0b; --danger:#ef4444; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"IBM Plex Sans","Segoe UI",system-ui,sans-serif; background:var(--bg); color:var(--text); padding:24px 32px; line-height:1.45; }
  header { display:flex; justify-content:space-between; align-items:flex-start; border-bottom:1px solid var(--border); padding-bottom:16px; margin-bottom:20px; gap:16px; flex-wrap:wrap; }
  h1 { margin:0 0 6px; font-size:22px; }
  .sub { color:var(--muted); font-size:13px; }
  button { background:#0b4f6c; color:#fff; border:1px solid #22d3ee55; border-radius:8px; padding:9px 14px; font-weight:600; cursor:pointer; font-size:13px; }
  button:hover { background:#0e6285; }
  button.alt { background:var(--panel); border-color:var(--border); color:var(--text); }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:12px; margin-bottom:18px; }
  .card { background:var(--panel); border:1px solid var(--border); border-radius:10px; padding:14px; }
  .badge { display:inline-block; padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:700; }
  .verified { background:rgba(16,185,129,0.16); color:var(--verified); border:1px solid rgba(16,185,129,0.45); }
  .present { background:rgba(183,196,214,0.14); color:#b7c4d6; border:1px solid rgba(183,196,214,0.35); }
  pre { background:#05080c; border:1px solid var(--border); border-radius:8px; padding:14px; overflow:auto; font-size:12px; color:#bfefff; }
  .row { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:14px; }
</style>
</head>
<body>
  <header>
    <div>
      <h1 id="title">VEKLOM Agent In A Box — Semmelweis-ISO Live Centerpiece</h1>
      <div class="sub" id="subtitle">Engineering Evidence Baseline · Local Bare-Metal Verification (VERIFIED_LOCAL — Not External Certification) · ISO-01..09 &amp; SEMM-01..05.</div>
    </div>
    <div class="row">
      <button class="alt" onclick="setLang('en-CA')">en-CA</button>
      <button class="alt" onclick="setLang('fr-CA')">fr-CA</button>
      <span class="badge verified" id="epistemic">VERIFIED_LOCAL · BASELINE</span>
    </div>
  </header>

  <section class="card" style="margin-bottom:16px">
    <div class="row">
      <button onclick="runBench()" id="btnBench">Run Live Bare-Metal Benchmark (ISO-05..09)</button>
      <button class="alt" onclick="runDemo('autonomous-browser')">Demo: Browser</button>
      <button class="alt" onclick="runDemo('fintech-x402-treasury')">Demo: FinTech x402</button>
      <button class="alt" onclick="runDemo('healthcare-law25-egress')">Demo: Law 25 / Santé</button>
      <button class="alt" onclick="runDemo('industrial-subsea-diode')">Demo: Subsea Diode</button>
      <button class="alt" onclick="runDemo('enterprise-devops-cicd')">Demo: CI/CD Sandbox</button>
    </div>
    <pre id="out">Click a button above to run real bare-metal benchmarks or vertical demos on this host.</pre>
  </section>

  <div class="grid" id="cards"></div>

<script>
const I18N = {
  'en-CA': {
    title: 'VEKLOM Agent In A Box — Semmelweis-ISO Live Centerpiece',
    subtitle: 'Engineering Evidence Baseline · Local Bare-Metal Verification (VERIFIED_LOCAL — Not External Certification) · ISO-01..09 & SEMM-01..05.',
    btnBench: 'Run Live Bare-Metal Benchmark (ISO-05..09)',
  },
  'fr-CA': {
    title: 'VEKLOM Agent In A Box — Vitrine interactive Semmelweis-ISO',
    subtitle: 'Base de preuves d’ingénierie · Vérification locale sur matériel nu (VERIFIED_LOCAL — non certifié par un tiers) · ISO-01..09 et SEMM-01..05.',
    btnBench: 'Lancer le banc d’essai sur matériel nu (ISO-05..09)',
  },
};
function setLang(l) {
  document.getElementById('title').textContent = I18N[l].title;
  document.getElementById('subtitle').textContent = I18N[l].subtitle;
  document.getElementById('btnBench').textContent = I18N[l].btnBench;
}
async function loadMatrix() {
  const r = await fetch('/api/iso/matrix');
  const d = await r.json();
  document.getElementById('cards').innerHTML = d.isoMatrix.map(x =>
    '<div class="card"><strong>' + x.id + '</strong> <span class="badge present">' + x.era + '</span><div style="margin:6px 0;font-size:13px">' + x.invariant + '</div><div class="sub">' + x.repos.join(', ') + '</div></div>'
  ).join('');
}
async function runBench() {
  const el = document.getElementById('out');
  el.textContent = 'Running bare-metal ISO-05..09 suite...';
  const r = await fetch('/api/iso/benchmark', { method: 'POST' });
  el.textContent = JSON.stringify(await r.json(), null, 2);
}
async function runDemo(id) {
  const el = document.getElementById('out');
  el.textContent = 'Executing scenario ' + id + '...';
  const r = await fetch('/api/iso/demo/' + encodeURIComponent(id), { method: 'POST' });
  el.textContent = JSON.stringify(await r.json(), null, 2);
}
loadMatrix();
</script>
</body>
</html>`;
}
