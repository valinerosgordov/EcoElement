import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCdekSelection, deliveryReducer, initialDeliveryState } from '../src/checkout/deliveryState.ts';
import type { CdekCity, DeliveryOption, DeliveryPoint } from '../src/types/index.ts';

const cdek: DeliveryOption = { provider: 'СДЭК', name: 'ПВЗ', price: 300, deliveryDays: '2 дня', tariffCode: 136, deliveryMode: 4, cityCode: 44 };
const yandex: DeliveryOption = { provider: 'Яндекс', name: 'Курьер', price: 450, deliveryDays: '1 день' };
const point: DeliveryPoint = {
  provider: 'СДЭК', code: 'MSK1', name: 'Москва', address: 'Москва, ул. Ленина, 1',
  phone: null, workSchedule: null, type: 'PVZ', cityCode: 44,
};

const moscow: CdekCity = { code: 44, city: 'Москва', region: 'Москва', subRegion: null };
function selectMoscow() {
  let state = deliveryReducer(initialDeliveryState, { type: 'cityChanged', city: 'Москва' });
  state = deliveryReducer(state, { type: 'citiesLoaded', requestId: state.requestId, cities: [moscow] });
  return deliveryReducer(state, { type: 'citySelected', city: moscow });
}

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
  let state = selectMoscow();
  state = deliveryReducer(state, { type: 'loaded', requestId: state.requestId, options: [cdek], pickupPoints: [point] });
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
  let state = selectMoscow();
  state = deliveryReducer(state, { type: 'loaded', requestId: state.requestId, options: [cdek], pickupPoints: [point] });
  state = deliveryReducer(state, { type: 'pointSelected', point });
  state = deliveryReducer(state, { type: 'methodChanged', method: 'yandex' });

  assert.equal(state.selectedPoint, null);
  assert.equal(state.selectedOption, null);
  assert.equal(deliveryReducer(state, { type: 'optionSelected', option: cdek }).selectedOption, null);
});

test('a failed points lookup does not discard a successful delivery calculation', () => {
  const fetching = selectMoscow();
  const loaded = deliveryReducer(fetching, {
    type: 'loaded', requestId: fetching.requestId, options: [cdek], pickupPoints: [],
  });
  assert.equal(loaded.selectedOption, cdek);
  assert.equal(loaded.error, false);
  assert.equal(loaded.loading, false);
});

const postamat: DeliveryOption = { ...cdek, tariffCode: 368, deliveryMode: 7 };
const locker: DeliveryPoint = { ...point, code: 'MSK2', type: 'POSTAMAT' };

test('CDEK pickup retains paid tariff and only accepts matching point type and city', () => {
  let state = selectMoscow();
  state = deliveryReducer(state, { type: 'loaded', requestId: state.requestId, options: [cdek, postamat], pickupPoints: [point, locker] });
  assert.equal(deliveryReducer(state, { type: 'pointSelected', point: locker }).selectedPoint, null);
  state = deliveryReducer(state, { type: 'pointSelected', point });
  assert.equal(state.selectedOption?.price, 300);
  assert.deepEqual(buildCdekSelection(state.selectedOption, state.selectedPoint, ''), { tariffCode: 136, deliveryMode: 4, cityCode: 44, pointCode: 'MSK1' });
  state = deliveryReducer(state, { type: 'optionSelected', option: postamat });
  assert.equal(state.selectedPoint, null);
  assert.equal(buildCdekSelection(postamat, point, ''), null);
  assert.equal(buildCdekSelection(postamat, { ...locker, cityCode: 270 }, ''), null);
  state = deliveryReducer(state, { type: 'pointSelected', point: locker });
  assert.equal(buildCdekSelection(postamat, state.selectedPoint, '')?.pointCode, 'MSK2');
});

test('door delivery requires address and never submits a stale pickup point', () => {
  const door = { ...cdek, tariffCode: 137, deliveryMode: 3 };
  assert.equal(buildCdekSelection(door, point, '  '), null);
  assert.deepEqual(buildCdekSelection(door, point, ' Улица 1 '), { tariffCode: 137, deliveryMode: 3, cityCode: 44, address: 'Улица 1' });
});

test('CDEK defaults to warehouse pickup tariff 136', () => {
  const fulfillment: DeliveryOption = { ...cdek, tariffCode: 357, price: 10, name: 'Фулфилмент' };
  const door: DeliveryOption = { ...cdek, tariffCode: 137, deliveryMode: 3, price: 50, name: 'Курьер' };
  let state = selectMoscow();
  state = deliveryReducer(state, {
    type: 'loaded', requestId: state.requestId, options: [fulfillment, door, cdek], pickupPoints: [point],
  });
  assert.equal(state.selectedOption?.tariffCode, 136);
});

test('legacy CDEK quotes without structured tariff metadata cannot be selected', () => {
  const legacy = { provider: 'СДЭК', name: 'Курьер', price: 300, deliveryDays: null };
  const state = deliveryReducer(initialDeliveryState, { type: 'loaded', requestId: 0, options: [legacy], pickupPoints: [] });
  assert.equal(state.selectedOption, null);
  assert.equal(buildCdekSelection(legacy, point, 'Улица 1'), null);
});

test('ambiguous city results require explicit selection and never accept text-only quotes', () => {
  const otherMoscow: CdekCity = { ...moscow, code: 999, region: 'Другой регион', subRegion: 'Район' };
  let state = deliveryReducer(initialDeliveryState, { type: 'cityChanged', city: 'Москва' });
  state = deliveryReducer(state, { type: 'citiesLoaded', requestId: state.requestId, cities: [moscow, otherMoscow] });
  assert.equal(state.selectedCity, null);
  assert.equal(state.loading, false);
  state = deliveryReducer(state, { type: 'loaded', requestId: state.requestId, options: [cdek], pickupPoints: [point] });
  assert.equal(state.selectedOption, null);
  state = deliveryReducer(state, { type: 'citySelected', city: otherMoscow });
  assert.equal(state.selectedCity?.code, 999);
  state = deliveryReducer(state, { type: 'loaded', requestId: state.requestId, options: [cdek], pickupPoints: [point] });
  assert.equal(state.selectedOption, null, 'a quote for a different city code must be rejected');
  assert.equal(deliveryReducer(state, { type: 'pointSelected', point }).selectedPoint, null);
});

test('editing a selected city invalidates selection, quotes, and stale city search responses', () => {
  const selected = selectMoscow();
  const edited = deliveryReducer(selected, { type: 'cityChanged', city: 'Моск' });
  assert.equal(edited.selectedCity, null);
  assert.deepEqual(edited.cities, []);
  assert.equal(edited.selectedOption, null);
  assert.equal(deliveryReducer(edited, { type: 'citiesLoaded', requestId: selected.requestId, cities: [moscow] }), edited);
  assert.equal(deliveryReducer(edited, { type: 'citySelected', city: moscow }), edited);
  assert.equal(deliveryReducer(edited, { type: 'loaded', requestId: selected.requestId, options: [cdek], pickupPoints: [point] }), edited);
});

test('city lookup failure leaves no selectable old city and no endless spinner', () => {
  const selected = selectMoscow();
  const edited = deliveryReducer(selected, { type: 'cityChanged', city: 'Казань' });
  const failed = deliveryReducer(edited, { type: 'citiesLoaded', requestId: edited.requestId, cities: [], error: true });
  assert.equal(failed.citySearchError, true);
  assert.equal(failed.searchingCities, false);
  assert.equal(failed.loading, false);
  assert.equal(failed.selectedCity, null);
  assert.equal(failed.selectedOption, null);
  assert.equal(deliveryReducer(failed, { type: 'citiesLoaded', requestId: selected.requestId, cities: [moscow] }), failed);
});
