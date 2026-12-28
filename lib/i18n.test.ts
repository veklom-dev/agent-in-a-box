import test from 'node:test';
import assert from 'node:assert/strict';
import {getMissingTranslations, normalizeLocale, t} from './i18n';

test('en-CA and fr-CA catalogs have 100% key parity with zero missing keys', () => {
  assert.deepEqual(getMissingTranslations('en-CA'), []);
  assert.deepEqual(getMissingTranslations('fr-CA'), []);
  assert.equal(t('en-CA', 'toolbar.pocketKnife'), 'Pocket Knife');
  assert.equal(t('fr-CA', 'toolbar.pocketKnife'), 'Couteau Suisse');
});

test('normalizeLocale maps fr variants to fr-CA and defaults to en-CA', () => {
  assert.equal(normalizeLocale('fr-CA'), 'fr-CA');
  assert.equal(normalizeLocale('fr'), 'fr-CA');
  assert.equal(normalizeLocale('en-US'), 'en-CA');
  assert.equal(normalizeLocale(null), 'en-CA');
});
