import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderPaymentHeaders, rememberOrderPaymentToken } from '../src/checkout/paymentAccess.ts';

test('payment credential is scoped to an order and retained for the gateway return', () => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    setItem: (key: string, value: string) => values.set(key, value),
    getItem: (key: string) => values.get(key) ?? null,
  } });
  rememberOrderPaymentToken(1, 'private-order-token');
  assert.deepEqual(orderPaymentHeaders(1), { 'X-Order-Token': 'private-order-token' });
  assert.deepEqual(orderPaymentHeaders(2), {});
  assert.deepEqual(orderPaymentHeaders(2, 'issued-at-checkout'), { 'X-Order-Token': 'issued-at-checkout' });
});

test('blocked browser storage does not turn a placed order into a failed checkout', () => {
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new Error('Storage blocked'); } });
  assert.doesNotThrow(() => rememberOrderPaymentToken(1, 'issued-at-checkout'));
  assert.deepEqual(orderPaymentHeaders(1, 'issued-at-checkout'), { 'X-Order-Token': 'issued-at-checkout' });
  assert.deepEqual(orderPaymentHeaders(1), {});
});
