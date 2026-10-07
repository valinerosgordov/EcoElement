import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeOrderStatus } from '../src/pages/admin/orderStatus.ts';

test('a rejected status change exposes the backend explanation without reloading', async () => {
  const message = 'Сначала завершите или отмените платёж и обновите его статус — оплата ещё может поступить.';
  let reloaded = false;
  const result = await changeOrderStatus(
    async () => { throw new Error(message); },
    async () => { reloaded = true; return []; },
  );
  assert.deepEqual(result, { orders: null, error: message });
  assert.equal(reloaded, false);
});

test('status update waits for the refreshed orders before reporting success', async () => {
  const calls: string[] = [];
  const orders = [{ id: 1, status: 'Shipped' }];
  let finishReload!: (value: typeof orders) => void;
  const reload = new Promise<typeof orders>((resolve) => { finishReload = resolve; });
  let finished = false;
  const pending = changeOrderStatus(
    async () => { calls.push('update'); },
    () => { calls.push('reload'); return reload; },
  ).then((result) => { finished = true; return result; });
  await Promise.resolve();
  assert.deepEqual(calls, ['update', 'reload']);
  assert.equal(finished, false);
  finishReload(orders);
  assert.deepEqual(await pending, { orders, error: null });
});

test('a failed reload reports that the status was saved and offers a safe retry', async () => {
  const result = await changeOrderStatus(
    async () => undefined,
    async () => { throw new TypeError('Failed to fetch'); },
  );
  assert.equal(result.orders, null);
  assert.match(result.error ?? '', /Статус сохранён/);
  assert.match(result.error ?? '', /Показать/);
});
