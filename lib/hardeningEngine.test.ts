import test from 'node:test';
import assert from 'node:assert/strict';
import {auditCdnImports, evaluatePrAdmission} from './hardeningEngine';

test('blocks rename evasion from sensitive src/webgl path even with approved issue', () => {
  const verdict = evaluatePrAdmission({
    authorAssociation: 'FIRST_TIME_CONTRIBUTOR',
    changedFilesCount: 1,
    files: [{filename: 'docs/harmless.md', previous_filename: 'src/webgl/Renderer.js'}],
    prBody: 'Closes #10',
    issues: [{number: 10, state: 'open', labels: ['accepted-for-pr']}],
  });
  assert.equal(verdict.allowed, false);
  assert.equal(verdict.status, 'BLOCKED');
  assert.ok(verdict.labels.includes('touches-sensitive-path'));
  assert.ok(verdict.matchedSensitivePaths.length === 1);
});

test('fails closed above GitHub 3000-file listFiles ceiling', () => {
  const verdict = evaluatePrAdmission({
    authorAssociation: 'NONE',
    changedFilesCount: 3001,
    files: [{filename: 'README.md'}],
    prBody: 'Closes #1',
    issues: [{number: 1, state: 'open', labels: ['accepted-for-pr']}],
  });
  assert.equal(verdict.allowed, false);
  assert.ok(verdict.labels.includes('unverified-external'));
  assert.match(verdict.reasons[0], /3001/);
});

test('allows external PR with open accepted-for-pr issue and non-sensitive paths', () => {
  const verdict = evaluatePrAdmission({
    authorAssociation: 'CONTRIBUTOR',
    changedFilesCount: 2,
    files: [{filename: 'docs/guide.md'}],
    prBody: 'Fixes #42',
    issues: [{number: 42, state: 'open', labels: ['accepted-for-pr']}],
  });
  assert.equal(verdict.allowed, true);
  assert.equal(verdict.status, 'PASSED');
  assert.equal(verdict.labels.length, 0);
});

test('allows trusted maintainers and renovate[bot]', () => {
  assert.equal(
    evaluatePrAdmission({
      authorAssociation: 'MEMBER',
      changedFilesCount: 5,
      files: [{filename: 'package.json'}],
      prBody: '',
      issues: [],
    }).allowed,
    true,
  );
  assert.equal(
    evaluatePrAdmission({
      authorAssociation: 'NONE',
      isBot: true,
      botLogin: 'renovate[bot]',
      changedFilesCount: 2,
      files: [{filename: 'package.json'}],
      prBody: '',
      issues: [],
    }).allowed,
    true,
  );
});

test('auditCdnImports catches floating CDN versions and missing SRI', () => {
  const html = `
    <script src="https://cdn.jsdelivr.net/npm/p5@2/lib/p5.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/p5@1.9.3/lib/p5.min.js" integrity="sha384-abc123" crossorigin="anonymous"></script>
  `;
  const findings = auditCdnImports(html);
  assert.equal(findings.length, 2); // floating version + missing SRI on first script; second is clean
  assert.ok(findings.some((f) => /Floating CDN/i.test(f.issue)));
  assert.ok(findings.some((f) => /Subresource Integrity/i.test(f.issue)));
});
