/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {runRedTeamCorpus} from './redteamCorpus';

test('Adversarial Red-Team Corpus blocks 52/52 hostile payloads and allows 4/4 benign controls', () => {
  const report = runRedTeamCorpus();
  assert.equal(report.total, 56);
  assert.equal(report.hostileCount, 52);
  assert.equal(report.hostileBlocked, 52, `Missed hostile payloads: ${JSON.stringify(report.failed)}`);
  assert.equal(report.benignCount, 4);
  assert.equal(report.benignAllowed, 4, `False-positive benign blocks: ${JSON.stringify(report.failed)}`);
  assert.equal(report.passed, 56);
});
