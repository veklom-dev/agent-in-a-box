import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExecutiveBriefingMarkdown,
  buildGoldStandardBrochureHtml,
  buildLiveProofDossier,
  FRONTIER_PROMPT_RECIPES,
  getManualChapterById,
  getNextTipIndex,
  getPrevTipIndex,
  INTERACTIVE_TIP_STEPS,
  KEYBOARD_SHORTCUTS,
  MANUAL_CHAPTERS,
  PRESENTATION_DEMO_STEPS,
  runLiveManualProofAudit,
  searchManualChapters,
} from './userManual';

test('MANUAL_CHAPTERS covers all 10 essential VEKLOM documentation, playbook, presentation, and community topics', () => {
  assert.equal(MANUAL_CHAPTERS.length, 10);
  const ids = MANUAL_CHAPTERS.map((c) => c.id);
  assert.deepEqual(ids, [
    'overview',
    'ownership',
    'quickstart',
    'seked',
    'governance',
    'windows',
    'limits',
    'showcases',
    'pitchkit',
    'community',
  ]);

  for (const chapter of MANUAL_CHAPTERS) {
    assert.ok(chapter.title.length > 5);
    assert.ok(chapter.sections.length >= 1);
    assert.ok(chapter.keywords.length >= 3);
  }
});

test('Ownership chapter explicitly separates VEKLOM IP from LGPL-2.1 p5.js library', () => {
  const ownership = getManualChapterById('ownership');
  assert.equal(ownership.id, 'ownership');
  const tableSection = ownership.sections.find((s) => s.table);
  assert.ok(tableSection?.table);
  assert.ok(tableSection.table.rows.length >= 4);
  const serialized = JSON.stringify(ownership).toLowerCase();
  assert.ok(serialized.includes('lgpl-2.1'));
  assert.ok(serialized.includes('p5.min.js'));
  assert.ok(serialized.includes('processing foundation'));
});

test('Limits chapter honestly distinguishes proven tests from real engineering boundaries', () => {
  const limits = getManualChapterById('limits');
  assert.equal(limits.id, 'limits');
  const serialized = JSON.stringify(limits).toLowerCase();
  assert.ok(serialized.includes('liboqs'));
  assert.ok(serialized.includes('sharedarraybuffer'));
  assert.ok(serialized.includes('16-box'));
  assert.ok(serialized.includes('trusted signing'));
  assert.ok(serialized.includes('28 w'));
  assert.ok(serialized.includes('2424 mt/s'));
});

test('searchManualChapters filters accurately across titles, keywords, tables, and callouts', () => {
  assert.equal(searchManualChapters('').length, MANUAL_CHAPTERS.length);
  assert.equal(searchManualChapters('   ').length, MANUAL_CHAPTERS.length);

  const p5Hits = searchManualChapters('p5.js');
  assert.ok(p5Hits.some((c) => c.id === 'ownership'));

  const windowsHits = searchManualChapters('tauri msix');
  assert.ok(windowsHits.some((c) => c.id === 'windows'));
  assert.ok(windowsHits.length <= 2);

  const canadaHits = searchManualChapters('montréal');
  assert.ok(canadaHits.some((c) => c.id === 'windows'));

  const sekedHits = searchManualChapters('deli-ticket');
  assert.ok(sekedHits.some((c) => c.id === 'seked'));

  const showcaseHits = searchManualChapters('calculator scada');
  assert.ok(showcaseHits.some((c) => c.id === 'showcases'));

  const pitchHits = searchManualChapters('presentation dossier');
  assert.ok(pitchHits.some((c) => c.id === 'pitchkit'));

  const communityHits = searchManualChapters('marketplace steroids');
  assert.ok(communityHits.some((c) => c.id === 'community'));

  const noHits = searchManualChapters('zzzz_nonexistent_token_999');
  assert.equal(noHits.length, 0);
});

test('INTERACTIVE_TIP_STEPS and wrap-around tip navigation work deterministically', () => {
  assert.equal(INTERACTIVE_TIP_STEPS.length, 6);
  const zones = new Set(INTERACTIVE_TIP_STEPS.map((s) => s.zone));
  assert.equal(zones.size, 6);

  assert.equal(getNextTipIndex(0, 6), 1);
  assert.equal(getNextTipIndex(5, 6), 0);
  assert.equal(getPrevTipIndex(0, 6), 5);
  assert.equal(getPrevTipIndex(3, 6), 2);
  assert.equal(getNextTipIndex(0, 0), 0);
  assert.equal(getPrevTipIndex(0, 0), 0);
  assert.ok(KEYBOARD_SHORTCUTS.length >= 4);
});

test('FRONTIER_PROMPT_RECIPES, PRESENTATION_DEMO_STEPS, live proof dossier, executive brief, and PDF brochure execute real verified checks', () => {
  assert.equal(FRONTIER_PROMPT_RECIPES.length, 4);
  assert.equal(PRESENTATION_DEMO_STEPS.length, 4);

  const audit = runLiveManualProofAudit({
    serverOnline: true,
    serverTelemetryRssMb: 120,
    vaaraReceiptCount: 3,
  });
  assert.equal(audit.allPassed, true);
  assert.equal(audit.passCount, 6);
  assert.equal(audit.totalCount, 6);

  const dossier = buildLiveProofDossier({audit, vaaraReceiptCount: 3});
  assert.equal(dossier.schema, 'veklom.proof-dossier.v1');
  assert.ok(JSON.stringify(dossier).includes('northamerica-northeast1'));
  assert.ok(JSON.stringify(dossier).includes('HTTP 403'));
  assert.ok(JSON.stringify(dossier).includes('State #29281'));

  const brief = buildExecutiveBriefingMarkdown({audit});
  assert.ok(brief.includes('VEKLOM Agent In A Box'));
  assert.ok(brief.includes('3-Minute Live Presentation Script'));
  assert.ok(brief.includes('LGPL-2.1'));
  assert.ok(brief.includes('28 W'));

  const brochureHtml = buildGoldStandardBrochureHtml({audit});
  assert.ok(brochureHtml.startsWith('<!DOCTYPE html>'));
  assert.ok(brochureHtml.includes('@page'));
  assert.ok(brochureHtml.includes('Print / Save as PDF'));
  assert.ok(brochureHtml.includes('p5.js on Cyber-Physical Steroids'));
  assert.ok(brochureHtml.includes('Verified Cartridge Marketplace'));
  assert.ok(brochureHtml.includes('6/6 VERIFIED'));
});


