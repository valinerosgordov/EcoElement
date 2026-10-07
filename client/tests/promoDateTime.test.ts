import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromLocalDateTimeInput, toLocalDateTimeInput } from '../src/pages/admin/promoDateTime.ts';

test('promo date entered locally round trips through UTC API storage', () => {
  const input = '2026-10-05T19:30';
  const utc = fromLocalDateTimeInput(input)!;
  assert.equal(utc, new Date(2026, 9, 5, 19, 30).toISOString());
  assert.equal(toLocalDateTimeInput(utc), input);
  assert.equal(toLocalDateTimeInput(utc.replace(/Z$/, '')), input);
});

test('promo dates preserve timezone offsets and optional empty periods', () => {
  assert.equal(toLocalDateTimeInput('2026-10-05T19:30:00+03:00'), toLocalDateTimeInput('2026-10-05T16:30:00Z'));
  assert.equal(fromLocalDateTimeInput(''), null);
  assert.equal(toLocalDateTimeInput(null), '');
});
