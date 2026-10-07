import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatOrderDate, formatOrderDateTime } from '../src/checkout/orderDateTime.ts';

test('legacy UTC dates and explicit timezone dates identify the same Moscow order time', () => {
  for (const value of [
    '2026-10-07T21:15:00',
    '2026-10-07T21:15:00Z',
    '2026-10-07T21:15:00.0000000',
    '2026-10-08T00:15:00+03:00',
    '2026-10-07T17:15:00-04:00',
  ]) {
    assert.equal(formatOrderDate(value), '08.10.2026');
    assert.equal(formatOrderDateTime(value), '08.10.2026, 00:15 (МСК)');
  }
});

test('Moscow date changes at 21:00 UTC, matching order filters and CSV', () => {
  assert.equal(formatOrderDate('2026-12-31T20:59:59Z'), '31.12.2026');
  assert.equal(formatOrderDate('2026-12-31T21:00:00Z'), '01.01.2027');
  assert.equal(formatOrderDateTime('2026-12-31T21:00:00'), '01.01.2027, 00:00 (МСК)');
});

test('order dates do not depend on the browser timezone', () => {
  const original = process.env.TZ;
  try {
    for (const timezone of ['UTC', 'America/Los_Angeles', 'Asia/Tokyo']) {
      process.env.TZ = timezone;
      assert.equal(formatOrderDate('2026-10-07T21:15:00'), '08.10.2026');
      assert.equal(formatOrderDateTime('2026-10-07T21:15:00Z'), '08.10.2026, 00:15 (МСК)');
    }
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

test('invalid order timestamps use a neutral placeholder', () => {
  assert.equal(formatOrderDate('invalid'), '—');
  assert.equal(formatOrderDateTime(''), '—');
});
