import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { api, ApiError, AuthStorageError } from '../src/services/api.ts';
import type { AuthResponse, User } from '../src/types/index.ts';

const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
const storage = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  },
});
Object.defineProperty(globalThis, 'window', { configurable: true, value: new EventTarget() });

const { useAuthStore } = await import('../src/store/useAuthStore.ts');

const user: User = {
  id: 1,
  email: 'customer@example.test',
  firstName: 'Покупатель',
  lastName: null,
  phone: null,
  role: 'Customer',
};
const refreshedAuth: AuthResponse = { accessToken: 'new-access', refreshToken: 'new-refresh', user };

beforeEach(() => {
  storage.clear();
  localStorage.setItem('accessToken', 'old-access');
  localStorage.setItem('refreshToken', 'old-refresh');
  useAuthStore.setState({ user, isAuthenticated: true, isLoading: false });
});

after(() => {
  if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
  else Reflect.deleteProperty(globalThis, 'localStorage');
  if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
  else Reflect.deleteProperty(globalThis, 'window');
});

function assertSignedOut(): void {
  assert.equal(localStorage.getItem('accessToken'), null);
  assert.equal(localStorage.getItem('refreshToken'), null);
  assert.equal(useAuthStore.getState().isAuthenticated, false);
  assert.equal(useAuthStore.getState().user, null);
}

test('blocked browser storage leaves a usable guest session and reports login failure clearly', async (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, get: () => { throw new Error('SecurityError'); },
  });
  t.after(() => Object.defineProperty(globalThis, 'localStorage', descriptor));
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(url);
    return Response.json(url === '/api/auth/login' ? refreshedAuth : []);
  });
  await useAuthStore.getState().loadUser();
  assert.equal(useAuthStore.getState().isLoading, false);
  assert.equal(useAuthStore.getState().isAuthenticated, false);
  await api.delivery.getCdekCities('Москва');
  assert.deepEqual(requests, [`/api/delivery/cities/cdek?city=${encodeURIComponent('Москва')}`]);
  await assert.rejects(useAuthStore.getState().login({ email: user.email, password: 'test-password' }),
    (error: unknown) => error instanceof AuthStorageError && /Разрешите хранение данных сайта/.test(error.message));
  assert.equal(useAuthStore.getState().isAuthenticated, false);
  assert.doesNotThrow(() => useAuthStore.getState().logout());
});

function assertSessionPreserved(): void {
  assert.equal(localStorage.getItem('accessToken'), 'old-access');
  assert.equal(localStorage.getItem('refreshToken'), 'old-refresh');
  assert.equal(useAuthStore.getState().isAuthenticated, true);
  assert.deepEqual(useAuthStore.getState().user, user);
}

test('an expired refresh token clears the active store as well as saved tokens', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }));

  await assert.rejects(api.orders.getAll(), (error: unknown) => error instanceof ApiError && error.status === 401);

  assertSignedOut();
});

test('an unauthorized request without a refresh token signs out immediately', async (t) => {
  localStorage.removeItem('refreshToken');
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }));

  await assert.rejects(api.orders.getAll(), (error: unknown) => error instanceof ApiError && error.status === 401);

  assert.equal(fetchMock.mock.callCount(), 1);
  assertSignedOut();
});

test('concurrent unauthorized requests share refresh and retry with the rotated access token', async (t) => {
  let refreshCalls = 0;
  const retries: string[] = [];
  t.mock.method(globalThis, 'fetch', async (input: string, options?: RequestInit) => {
    if (input === '/api/auth/refresh') {
      refreshCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 0));
      return Response.json(refreshedAuth);
    }
    if (new Headers(options?.headers).get('Authorization') === 'Bearer old-access') {
      return new Response(null, { status: 401 });
    }
    assert.equal(new Headers(options?.headers).get('Authorization'), 'Bearer new-access');
    retries.push(input);
    return Response.json([]);
  });

  await Promise.all([api.orders.getAll(), api.bonuses.getBalance()]);

  assert.equal(refreshCalls, 1);
  assert.equal(retries.length, 2);
  assert.equal(localStorage.getItem('refreshToken'), 'new-refresh');
  assert.equal(useAuthStore.getState().isAuthenticated, true);
  assert.deepEqual(useAuthStore.getState().user, user);
});

test('a rejected retry after refresh also clears the session', async (t) => {
  t.mock.method(globalThis, 'fetch', async (input: string) => input === '/api/auth/refresh'
    ? Response.json(refreshedAuth)
    : new Response(null, { status: 401 }));

  await assert.rejects(api.orders.getAll(), (error: unknown) => error instanceof ApiError && error.status === 401);

  assertSignedOut();
});

for (const status of [0, 429, 503]) {
  test(`refresh failure ${status} preserves the session and reports the actual failure`, async (t) => {
    t.mock.method(globalThis, 'fetch', async (input: string) => {
      if (input !== '/api/auth/refresh') return new Response(null, { status: 401 });
      if (status === 0) throw new TypeError('Failed to fetch');
      return Response.json({ error: 'Попробуйте позже' }, { status });
    });

    await assert.rejects(api.orders.getAll(), (error: unknown) => error instanceof ApiError && error.status === status);

    assertSessionPreserved();
  });

  test(`profile load failure ${status} does not delete a recoverable session`, async (t) => {
    useAuthStore.setState({ isLoading: true });
    t.mock.method(globalThis, 'fetch', async () => {
      if (status === 0) throw new TypeError('Failed to fetch');
      return new Response(null, { status });
    });

    await useAuthStore.getState().loadUser();

    assertSessionPreserved();
    assert.equal(useAuthStore.getState().isLoading, false);
  });
}

test('a refresh started before logout cannot restore saved tokens', async (t) => {
  let finishRefresh!: (response: Response) => void;
  let refreshStarted!: () => void;
  const started = new Promise<void>((resolve) => { refreshStarted = resolve; });
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    if (input !== '/api/auth/refresh') return new Response(null, { status: 401 });
    refreshStarted();
    return new Promise<Response>((resolve) => { finishRefresh = resolve; });
  });

  const pending = api.orders.getAll();
  const rejected = assert.rejects(pending, (error: unknown) => error instanceof ApiError && error.status === 401);
  await started;
  useAuthStore.getState().logout();
  finishRefresh(Response.json(refreshedAuth));
  await rejected;

  assertSignedOut();
});

test('an old refresh rejection cannot sign out a newly authenticated session', async (t) => {
  let finishRefresh!: (response: Response) => void;
  let refreshStarted!: () => void;
  const started = new Promise<void>((resolve) => { refreshStarted = resolve; });
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    if (input === '/api/auth/login') return Response.json(refreshedAuth);
    if (input !== '/api/auth/refresh') return new Response(null, { status: 401 });
    refreshStarted();
    return new Promise<Response>((resolve) => { finishRefresh = resolve; });
  });

  const pending = api.orders.getAll();
  const rejected = assert.rejects(pending, (error: unknown) => error instanceof ApiError && error.status === 401);
  await started;
  await useAuthStore.getState().login({ email: user.email, password: 'test-password' });
  finishRefresh(new Response(null, { status: 401 }));
  await rejected;

  assert.equal(localStorage.getItem('accessToken'), refreshedAuth.accessToken);
  assert.equal(localStorage.getItem('refreshToken'), refreshedAuth.refreshToken);
  assert.equal(useAuthStore.getState().isAuthenticated, true);
});

test('loading with no saved access token clears stale authenticated state', async () => {
  localStorage.removeItem('accessToken');

  await useAuthStore.getState().loadUser();

  assert.equal(useAuthStore.getState().isAuthenticated, false);
  assert.equal(useAuthStore.getState().user, null);
  assert.equal(useAuthStore.getState().isLoading, false);
});

test('a profile response arriving after logout cannot authenticate the user again', async (t) => {
  let finishProfile!: (response: Response) => void;
  t.mock.method(globalThis, 'fetch', () => new Promise<Response>((resolve) => { finishProfile = resolve; }));

  const pending = useAuthStore.getState().loadUser();
  useAuthStore.getState().logout();
  finishProfile(Response.json(user));
  await pending;

  assertSignedOut();
  assert.equal(useAuthStore.getState().isLoading, false);
});

for (const status of [200, 404]) {
  test(`a late profile response ${status} cannot overwrite or clear a new login`, async (t) => {
    const nextUser: User = { ...user, id: 2, email: 'another@example.test' };
    const nextAuth: AuthResponse = { ...refreshedAuth, user: nextUser };
    let finishProfile!: (response: Response) => void;
    t.mock.method(globalThis, 'fetch', async (input: string) => {
      if (input === '/api/auth/login') return Response.json(nextAuth);
      return new Promise<Response>((resolve) => { finishProfile = resolve; });
    });

    const pending = useAuthStore.getState().loadUser();
    await useAuthStore.getState().login({ email: nextUser.email, password: 'test-password' });
    finishProfile(status === 200 ? Response.json(user) : new Response(null, { status }));
    await pending;

    assert.equal(localStorage.getItem('accessToken'), nextAuth.accessToken);
    assert.equal(localStorage.getItem('refreshToken'), nextAuth.refreshToken);
    assert.deepEqual(useAuthStore.getState().user, nextUser);
    assert.equal(useAuthStore.getState().isAuthenticated, true);
    assert.equal(useAuthStore.getState().isLoading, false);
  });
}
