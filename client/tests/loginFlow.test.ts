import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getLoginErrorMessage, getPostLoginPath } from '../src/auth/loginFlow.ts';

test('an administrator returns to the requested admin page after login', () => {
  assert.equal(getPostLoginPath({ from: '/admin' }, 'Admin'), '/admin');
});

test('a customer who requested admin goes to the cabinet without a redirect loop', () => {
  assert.equal(getPostLoginPath({ from: '/admin' }, 'Customer'), '/cabinet');
  assert.equal(getPostLoginPath({ from: '/admin' }), '/cabinet');
});

test('ordinary logins keep the cabinet destination', () => {
  assert.equal(getPostLoginPath(null, 'Admin'), '/cabinet');
  assert.equal(getPostLoginPath(undefined, 'Customer'), '/cabinet');
});

test('login return state cannot redirect to an external or unsupported address', () => {
  for (const from of ['https://example.test', '//example.test', '/admin/unknown', 42, null]) {
    assert.equal(getPostLoginPath({ from }, 'Admin'), '/cabinet');
  }
  assert.equal(getPostLoginPath('/admin', 'Admin'), '/cabinet');
});

test('invalid credentials preserve the API explanation', () => {
  assert.equal(getLoginErrorMessage(400, 'Неверный email или пароль'), 'Неверный email или пароль');
  assert.equal(getLoginErrorMessage(401), 'Неверный email или пароль');
});

test('rate limiting and server failures are not reported as a wrong password', () => {
  assert.match(getLoginErrorMessage(429), /Подождите минуту/);
  assert.match(getLoginErrorMessage(500, 'Internal Server Error'), /временно недоступен/);
  assert.match(getLoginErrorMessage(503), /временно недоступен/);
});

test('network and access failures have actionable explanations', () => {
  assert.match(getLoginErrorMessage(), /Проверьте соединение/);
  assert.match(getLoginErrorMessage(0), /Проверьте соединение/);
  assert.match(getLoginErrorMessage(403), /Доступ к аккаунту ограничен/);
});
