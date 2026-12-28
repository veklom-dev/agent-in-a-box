import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

function readActiveRules(): string {
  return fs.existsSync(rulesPath)
    ? fs.readFileSync(rulesPath, 'utf8')
    : fs.readFileSync(draftPath, 'utf8');
}

test('Firestore rules enforce Eight Pillars invariants and cover every blueprint collection', () => {
  const rules = readActiveRules();
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

  // Pillar 0: Default-deny catch-all at top
  assert.ok(rules.includes("rules_version = '2';"));
  assert.ok(rules.includes('match /{document=**}'));
  assert.ok(rules.includes('allow read, write: if false;'));

  // Every collection in firebase-blueprint.json has an explicit match block
  for (const collectionPath of Object.keys(blueprint.firestore)) {
    assert.ok(
      rules.includes(`match ${collectionPath}`),
      `Missing match block for blueprint path ${collectionPath}`,
    );
  }

  // Dirty Dozen Guardrails verification
  // 1-2. Verified auth & email_verified check (no email spoofing)
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  // 3-6. Validation blueprints called in create & update + strict hasOnly & immutable ownerId
  assert.ok(rules.includes('isValidUserProfile(incoming())'));
  assert.ok(rules.includes('isValidCloudWorkspace(incoming())'));
  assert.ok(rules.includes('incoming().ownerId == existing().ownerId'));
  assert.ok(rules.includes('affectedKeys().hasOnly('));
  // 7. Temporal integrity using request.time
  assert.ok(rules.includes('incoming().createdAt == request.time'));
  assert.ok(rules.includes('incoming().updatedAt == request.time'));
  // 8-9. ID poisoning & Denial-of-Wallet size caps synced verbatim with blueprint
  assert.ok(rules.includes('isValidId(workspaceId)'));
  assert.ok(rules.includes('data.code.size() <= 65536'));
  assert.ok(rules.includes('data.title.size() <= 120'));
  // 10. Enum allowlists
  assert.ok(rules.includes("data.draftingGrid in ['none', 'midnight-dots', 'drafting-green', 'blueprint-steel']"));
  assert.ok(rules.includes("data.authorityMode in ['studio', 'watch']"));
  assert.ok(rules.includes("data.locale in ['en-CA', 'fr-CA']"));
  // 11-12. PII isolation & Secure List Query enforcer
  assert.ok(rules.includes('allow get: if isSignedIn() && isValidId(userId) && (userId == request.auth.uid || isAdmin());'));
  assert.ok(rules.includes('allow list: if isSignedIn() && (existing().ownerId == request.auth.uid || isAdmin());'));
});
