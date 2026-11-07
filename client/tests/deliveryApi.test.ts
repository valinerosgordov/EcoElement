import assert from 'node:assert/strict';
import { test } from 'node:test';
import { api } from '../src/services/api.ts';

test('city lookup and CDEK requests retain the selected code and encoded city', async (t) => {
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } });
  t.after(() => {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  const urls: URL[] = [];
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    urls.push(new URL(input, 'https://example.test'));
    return new Response('[]', { headers: { 'content-type': 'application/json' } });
  });
  await api.delivery.getCdekCities('Ростов-на-Дону');
  await api.delivery.calculate('Москва', undefined, 44, 'Тверская, 1');
  await api.delivery.getCdekPoints('Москва', 44);
  assert.equal(urls[0].pathname, '/api/delivery/cities/cdek');
  assert.equal(urls[0].searchParams.get('city'), 'Ростов-на-Дону');
  assert.equal(urls[1].searchParams.get('address'), 'Тверская, 1');
  assert.equal(urls[2].searchParams.has('address'), false);
  for (const url of urls.slice(1)) {
    assert.equal(url.searchParams.get('city'), 'Москва');
    assert.equal(url.searchParams.get('cityCode'), '44');
  }
  await api.delivery.calculate('Казань', 1000);
  assert.equal(urls[3].searchParams.get('weight'), '1000');
  assert.equal(urls[3].searchParams.has('cityCode'), false);
});
