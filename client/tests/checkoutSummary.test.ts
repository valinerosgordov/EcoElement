import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateEarnedBonuses, formatShippingAddress, getCheckoutBonuses, resolveCheckoutContact } from '../src/checkout/orderSummary.ts';

test('profile arriving after checkout mount fills untouched contact fields', () => {
  const overrides = {};
  assert.deepEqual(resolveCheckoutContact(null, overrides), { name: '', lastName: '', email: '', phone: '' });
  assert.deepEqual(resolveCheckoutContact({ firstName: 'Анна', lastName: 'Пупкина', email: 'anna@example.com', phone: '+79990000000' }, overrides), {
    name: 'Анна', lastName: 'Пупкина', email: 'anna@example.com', phone: '+79990000000',
  });
});

test('late profile updates preserve manually entered values and deliberately cleared fields', () => {
  assert.deepEqual(resolveCheckoutContact({ firstName: 'Анна', lastName: 'Пупкина', email: 'anna@example.com', phone: '+79990000000' }, {
    name: 'Мария', phone: '',
  }), { name: 'Мария', lastName: 'Пупкина', email: 'anna@example.com', phone: '' });
});

test('an expired session removes its bonus discount from guest checkout', () => {
  const account = { userId: 1, balance: 500 };
  const selection = { userId: 1, amount: 300 };
  assert.equal(getCheckoutBonuses(1000, 1, account, selection).spend, 300);
  assert.deepEqual(getCheckoutBonuses(1000, null, account, selection), { balance: 0, maxSpend: 0, spend: 0 });
});

test('changing users cannot reuse the previous balance or bonus selection', () => {
  const selection = { userId: 1, amount: 300 };
  assert.deepEqual(getCheckoutBonuses(1000, 2, { userId: 1, balance: 500 }, selection), { balance: 0, maxSpend: 0, spend: 0 });
  assert.deepEqual(getCheckoutBonuses(1000, 2, { userId: 2, balance: 500 }, selection), { balance: 500, maxSpend: 300, spend: 0 });
});

test('changing cart total clamps the effective bonus discount to the current limit', () => {
  const account = { userId: 1, balance: 500 };
  const selection = { userId: 1, amount: 300 };
  assert.equal(getCheckoutBonuses(100, 1, account, selection).spend, 30);
});

test('manual street and house retain the separately entered city in the order', () => {
  assert.equal(formatShippingAddress(' Казань ', ' ул. Ленина, 1 '), 'Казань, ул. Ленина, 1');
  assert.equal(formatShippingAddress('Москва', 'Московская улица, 1'), 'Москва, Московская улица, 1');
});

test('a complete address from suggestions does not receive a duplicate city', () => {
  assert.equal(formatShippingAddress('Казань', 'Россия, г. Казань, ул. Ленина, 1'), 'Россия, г. Казань, ул. Ленина, 1');
  assert.equal(formatShippingAddress('Казань', 'Казань, ул. Ленина, 1'), 'Казань, ул. Ленина, 1');
});

test('bonus preview uses paid goods after redemption and excludes delivery', () => {
  assert.equal(calculateEarnedBonuses(1000, 0), 50);
  assert.equal(calculateEarnedBonuses(1000, 300), 35);
  assert.equal(calculateEarnedBonuses(0, 0), 0);
});

test('fractional bonus preview matches server rounding to cents with midpoint-to-even', () => {
  assert.equal(calculateEarnedBonuses(1000.10, 0), 50);
  assert.equal(calculateEarnedBonuses(1000.30, 0), 50.02);
  assert.equal(calculateEarnedBonuses(199.99, 0), 10);
  assert.equal(calculateEarnedBonuses(1000, 100.10), 45);
});
