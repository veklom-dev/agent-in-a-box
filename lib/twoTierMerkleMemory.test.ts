import test from 'node:test';
import assert from 'node:assert/strict';
import {TwoTierMerkleMemory} from './twoTierMerkleMemory';

test('RCPT-1429: permanent-bit rules survive 10 years of decay while transient notes evict', () => {
  const mem = new TwoTierMerkleMemory({
    maxTransientEntries: 4,
    maxTransientAgeMs: 365 * 24 * 60 * 60 * 1000,
  });
  const t0 = 1_700_000_000_000;
  const tenYearsMs = 10 * 365 * 24 * 60 * 60 * 1000;

  const perm = mem.put({id: 'rule-law-0', content: 'Fail closed on HTTP 423', permanent: true, nowMs: t0});
  mem.put({id: 'note-year-1', content: 'temporary scratch note', permanent: false, nowMs: t0});

  const evicted = mem.sweepDecay(t0 + tenYearsMs);
  assert.equal(evicted, 1);

  const permRead = mem.get('rule-law-0');
  assert.equal(permRead.found, true);
  assert.equal(permRead.tier, 'permanent');
  assert.equal(permRead.integrityOk, true);
  assert.equal(permRead.entry?.hash, perm.hash);

  const noteRead = mem.get('note-year-1');
  assert.equal(noteRead.found, false);
});

test('RCPT-1429: transient cache stays strictly bounded under burst writes', () => {
  const mem = new TwoTierMerkleMemory({maxTransientEntries: 5});
  for (let i = 0; i < 20; i += 1) {
    mem.put({id: `t-${i}`, content: `payload-${i}`, permanent: false});
  }
  const s = mem.stats();
  assert.equal(s.transientCount, 5);
  assert.equal(s.decayedCount, 15);
});
