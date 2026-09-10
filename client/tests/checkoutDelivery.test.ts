import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deliveryReducer, initialDeliveryState } from '../src/checkout/deliveryState.ts';
import type { DeliveryOption, DeliveryPoint } from '../src/types/index.ts';

const cdek: DeliveryOption = { provider: 'СДЭК', name: 'Курьер', price: 300, deliveryDays: '2 дня' };
const yandex: DeliveryOption = { provider: 'Яндекс', name: 'Курьер', price: 450, deliveryDays: '1 день' };
const point: DeliveryPoint = {
  provider: 'СДЭК', code: 'MSK1', name: 'Москва', address: 'Москва, ул. Ленина, 1',
  phone: null, workSchedule: null,
};

test('a delayed delivery response selects the current provider after a method switch', () => {
  const fetching = deliveryReducer(initialDeliveryState, { type: 'cityChanged', city: 'Москва' });
  const switched = deliveryReducer(fetching, { type: 'methodChanged', method: 'yandex' });
  const loaded = deliveryReducer(switched, {
    type: 'loaded', requestId: fetching.requestId, options: [cdek, yandex], pickupPoints: [point],
  });

  assert.equal(loaded.method, 'yandex');
  assert.equal(loaded.selectedOption, yandex);
  assert.equal(loaded.loading, false);
});

test('changing city immediately clears the old tariff and pickup point during debounce', () => {
  let state = deliveryReducer(initialDeliveryState, { type: 'cityChanged', city: 'Москва' });
  state = deliveryReducer(state, { type: 'loaded', requestId: state.requestId, options: [cdek], pickupPoints: [point] });
  state = deliveryReducer(state, { type: 'methodChanged', method: 'pickup' });
  state = deliveryReducer(state, { type: 'pointSelected', point });
  assert.equal(state.selectedPoint, point);

  const changed = deliveryReducer(state, { type: 'cityChanged', city: 'Казань' });
  assert.equal(changed.loading, true);
  assert.equal(changed.selectedPoint, null);
  assert.equal(changed.selectedOption, null);
  assert.deepEqual(changed.options, []);
  assert.deepEqual(changed.pickupPoints, []);
  assert.equal(deliveryReducer(changed, { type: 'pointSelected', point }).selectedPoint, null);
});

test('obsolete responses cannot restore a selection even after returning to the original city', () => {
  const first = deliveryReducer(initialDeliveryState, { type: 'cityChanged', city: 'Москва' });
  const second = deliveryReducer(first, { type: 'cityChanged', city: 'Казань' });
  const third = deliveryReducer(second, { type: 'cityChanged', city: 'Москва' });
  const stale = deliveryReducer(third, {
    type: 'loaded', requestId: first.requestId, options: [cdek], pickupPoints: [point],
  });
  assert.equal(stale, third);
  assert.equal(stale.loading, true);
  assert.equal(stale.selectedOption, null);
});

test('clearing a city clears selections without leaving an endless delivery spinner', () => {
  const fetching = deliveryReducer(initialDeliveryState, { type: 'cityChanged', city: 'Москва' });
  const empty = deliveryReducer(fetching, { type: 'cityChanged', city: ' ' });
  assert.equal(empty.loading, false);
  assert.equal(empty.selectedOption, null);
  assert.equal(empty.selectedPoint, null);
});

test('switching methods clears pickup selection and never retains another provider tariff', () => {
  let state = deliveryReducer(initialDeliveryState, { type: 'cityChanged', city: 'Москва' });
  state = deliveryReducer(state, { type: 'loaded', requestId: state.requestId, options: [cdek], pickupPoints: [point] });
  state = deliveryReducer(state, { type: 'methodChanged', method: 'pickup' });
  state = deliveryReducer(state, { type: 'pointSelected', point });
  state = deliveryReducer(state, { type: 'methodChanged', method: 'yandex' });

  assert.equal(state.selectedPoint, null);
  assert.equal(state.selectedOption, null);
  assert.equal(deliveryReducer(state, { type: 'optionSelected', option: cdek }).selectedOption, null);
});

test('a failed points lookup does not discard a successful delivery calculation', () => {
  const fetching = deliveryReducer(initialDeliveryState, { type: 'cityChanged', city: 'Москва' });
  const loaded = deliveryReducer(fetching, {
    type: 'loaded', requestId: fetching.requestId, options: [cdek], pickupPoints: [],
  });
  assert.equal(loaded.selectedOption, cdek);
  assert.equal(loaded.error, false);
  assert.equal(loaded.loading, false);
});
