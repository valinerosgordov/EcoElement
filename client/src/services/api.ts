import type {
  Product, Review, ReviewFormData, Inquiry, Certificate, Promotion,
  AuthResponse, LoginData, RegisterData, UpdateProfileData, User,
  Order, CreateOrderData, CreateGuestOrderData, AdminOrder, Dashboard,
  DeliveryOption, DeliveryPoint, CdekCity, BlogArticleDetail, BlogArticlePagedResponse,
  UpsertBlogArticleData, ParsedBlogArticle, ParseBlogArticleData, AudienceCard,
  PaymentInitiation, OrderPaymentStatus,
  InformationSource, PromoCode,
} from '../types';
import { orderPaymentHeaders } from '../checkout/paymentAccess.ts';
import type { EmailSettings, OrderEmailDelivery } from '../types/emailSettings';

const BASE_URL = '/api';
export const AUTH_SESSION_EXPIRED_EVENT = 'ecoelement:auth-session-expired';

export function clearAuthSession(): void {
  for (const key of ['accessToken', 'refreshToken']) {
    try { localStorage.removeItem(key); } catch { /* Storage may be blocked by browser privacy settings. */ }
  }
  window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT));
}

export function readAuthToken(key: 'accessToken' | 'refreshToken'): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export class AuthStorageError extends Error {
  constructor() {
    super('Браузер не разрешает сохранить вход. Разрешите хранение данных сайта и повторите попытку.');
    this.name = 'AuthStorageError';
  }
}

export function saveAuthTokens(data: AuthResponse): void {
  try {
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
  } catch {
    clearAuthSession();
    throw new AuthStorageError();
  }
}

function getAuthHeaders(): HeadersInit {
  const token = readAuthToken('accessToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Error carrying the HTTP status and the server-provided message (Result error /
 *  ProblemDetails detail), so forms can show the real reason instead of a generic one. */
export class ApiError extends Error {
  readonly status: number;
  readonly body?: unknown;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

async function parseError(response: Response): Promise<ApiError> {
  let message = `Ошибка сервера (${response.status})`;
  let body: unknown;
  try {
    const text = await response.text();
    if (text) {
      try { body = JSON.parse(text); } catch { body = text; }
      const record = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null;
      const serverMessage =
        typeof body === 'string' ? body :
        (record?.error as string | undefined) ??
        (record?.detail as string | undefined) ??
        (record?.title as string | undefined) ??
        null;
      if (serverMessage) message = serverMessage;
    }
  } catch { /* fall back to the generic message */ }
  return new ApiError(response.status, message, body);
}

async function parseBody<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  if (!response.headers.get('content-type')?.includes('application/json')) return undefined as T;
  return response.json();
}

let refreshPromise: Promise<boolean> | null = null;

function tryRefreshToken(): Promise<boolean> {
  // Single-flight: concurrent 401s must share ONE refresh call. Otherwise each
  // spends the rotating refresh token and all but one request gets logged out.
  refreshPromise ??= doRefreshToken().finally(() => { refreshPromise = null; });
  return refreshPromise;
}

async function doRefreshToken(): Promise<boolean> {
  const refreshToken = readAuthToken('refreshToken');
  if (!refreshToken) {
    clearAuthSession();
    return false;
  }

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    throw new ApiError(0, 'Не удалось связаться с сервером. Проверьте соединение и попробуйте ещё раз.');
  }

  // A response from a previous session must not log out a newly signed-in user.
  if (readAuthToken('refreshToken') !== refreshToken) return false;

  if (response.status === 401 || response.status === 403) {
    clearAuthSession();
    return false;
  }

  // Rate limits and server/network failures do not mean the session has expired.
  if (!response.ok) throw await parseError(response);

  const data: AuthResponse = await response.json();
  if (readAuthToken('refreshToken') !== refreshToken) return false;
  saveAuthTokens(data);
  return true;
}

async function request<T>(url: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers: HeadersInit = {
    ...options.headers,
    ...(auth ? getAuthHeaders() : {}),
  };

  const response = await fetch(`${BASE_URL}${url}`, { ...options, headers });

  if (response.status === 401 && auth) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      const retryHeaders: HeadersInit = {
        ...options.headers,
        ...getAuthHeaders(),
      };
      const retryToken = readAuthToken('accessToken');
      const retryResponse = await fetch(`${BASE_URL}${url}`, { ...options, headers: retryHeaders });
      if (retryResponse.status === 401 && readAuthToken('accessToken') === retryToken) {
        clearAuthSession();
      }
      if (!retryResponse.ok) throw await parseError(retryResponse);
      return parseBody<T>(retryResponse);
    }
    throw new ApiError(401, 'Требуется вход в аккаунт');
  }

  if (!response.ok) throw await parseError(response);
  return parseBody<T>(response);
}

function fetchJson<T>(url: string, auth = false): Promise<T> {
  return request<T>(url, {}, auth);
}

function postJson<T>(url: string, body: unknown, auth = false): Promise<T> {
  return request<T>(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }, auth);
}

function putJson<T>(url: string, body: unknown, auth = false): Promise<T> {
  return request<T>(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }, auth);
}

function deleteRequest(url: string): Promise<void> {
  return request<void>(url, { method: 'DELETE' }, true);
}

export const api = {
  products: {
    getAll: (category?: number) =>
      fetchJson<Product[]>(category !== undefined ? `/products?category=${category}` : '/products'),
    getBySlug: (slug: string) => fetchJson<Product>(`/products/${slug}`),
  },
  blog: {
    getArticles: (params?: { category?: number; tag?: string; page?: number; pageSize?: number }) => {
      const query = new URLSearchParams();
      if (params?.category !== undefined) query.set('category', String(params.category));
      if (params?.tag) query.set('tag', params.tag);
      if (params?.page) query.set('page', String(params.page));
      if (params?.pageSize) query.set('pageSize', String(params.pageSize));
      const suffix = query.toString();
      return fetchJson<BlogArticlePagedResponse>(suffix ? `/blog/articles?${suffix}` : '/blog/articles');
    },
    getBySlug: (slug: string) => fetchJson<BlogArticleDetail>(`/blog/articles/${encodeURIComponent(slug)}`),
    getTags: () => fetchJson<string[]>('/blog/tags'),
  },
  reviews: {
    getGroups: () => fetchJson<import('../types').ReviewProductGroup[]>('/reviews/groups'),
    getAll: (productId?: number) =>
      fetchJson<Review[]>(productId !== undefined ? `/reviews?productId=${productId}` : '/reviews'),
    submit: (data: ReviewFormData) => postJson<Review>('/reviews', data),
  },
  inquiries: {
    submit: (data: Inquiry) => postJson<void>('/inquiries', data),
  },
  content: {
    getCertificates: () => fetchJson<Certificate[]>('/content/certificates'),
    getAudience: () => fetchJson<AudienceCard[]>('/content/audience'),
    getPromotions: () => fetchJson<Promotion[]>('/content/promotions'),
    getInformationSources: () => fetchJson<InformationSource[]>('/content/information-sources'),
    validatePromoCode: (code: string, items: { productId: number; quantity: number }[]) =>
      postJson<{ code: string; discountAmount: number; subtotal: number; total: number; eligibleSubtotal: number; appliesToPromotionalProducts: boolean }>('/promocodes/validate', { code, items }),
  },
  auth: {
    register: (data: RegisterData) => postJson<AuthResponse>('/auth/register', data),
    login: (data: LoginData) => postJson<AuthResponse>('/auth/login', data),
    requestPasswordReset: (email: string) => postJson<{ message: string }>('/auth/forgot-password', { email }),
    resetPassword: (token: string, password: string) => postJson<{ message: string }>('/auth/reset-password', { token, password }),
    refresh: (refreshToken: string) => postJson<AuthResponse>('/auth/refresh', { refreshToken }),
    getProfile: () => fetchJson<User>('/auth/me', true),
    updateProfile: (data: UpdateProfileData) => putJson<User>('/auth/me', data, true),
  },
  orders: {
    create: (data: CreateOrderData) => postJson<Order>('/orders/', data, true),
    createGuest: (data: CreateGuestOrderData) => postJson<Order>('/orders/guest', data),
    getAll: () => fetchJson<Order[]>('/orders/', true),
  },
  payments: {
    initiate: (orderId: number, token?: string | null) => request<PaymentInitiation>(`/payments/orders/${orderId}`, {
      method: 'POST', headers: orderPaymentHeaders(orderId, token),
    }, true),
    getStatus: (orderId: number) => request<OrderPaymentStatus>(`/payments/orders/${orderId}/status`, {
      headers: orderPaymentHeaders(orderId), cache: 'no-store',
    }, true),
  },
  delivery: {
    getCdekCities: (city: string) =>
      fetchJson<CdekCity[]>(`/delivery/cities/cdek?city=${encodeURIComponent(city)}`),
    calculate: (city: string, weight?: number, cityCode?: number, address?: string) =>
      fetchJson<DeliveryOption[]>(`/delivery/calculate?city=${encodeURIComponent(city)}${weight ? `&weight=${weight}` : ''}${cityCode ? `&cityCode=${cityCode}` : ''}${address ? `&address=${encodeURIComponent(address)}` : ''}`),
    getCdekPoints: (city: string, cityCode?: number) =>
      fetchJson<DeliveryPoint[]>(`/delivery/points/cdek?city=${encodeURIComponent(city)}${cityCode ? `&cityCode=${cityCode}` : ''}`),
    getBoxberryPoints: (city: string) =>
      fetchJson<DeliveryPoint[]>(`/delivery/points/boxberry?city=${encodeURIComponent(city)}`),
    getYandexPoints: (city: string) =>
      fetchJson<DeliveryPoint[]>(`/delivery/points/yandex?city=${encodeURIComponent(city)}`),
    getYandexPrice: (pointId: string) =>
      fetchJson<{ pointId: string; address: string; price: number; days: number }>(`/delivery/yandex/price?pointId=${encodeURIComponent(pointId)}`),
  },
  admin: {
    getEmailSettings: () => fetchJson<EmailSettings>('/admin/email-settings', true),
    updateEmailSettings: (data: Pick<EmailSettings, 'enabled' | 'recipients'>) =>
      putJson<EmailSettings>('/admin/email-settings', data, true),
    getEmailDeliveries: () => fetchJson<OrderEmailDelivery[]>('/admin/email-settings/deliveries', true),
    getDashboard: () => fetchJson<Dashboard>('/admin/dashboard', true),
    getOrders: (status?: string, from?: string, to?: string) => {
      const query = new URLSearchParams();
      if (status) query.set('status', status);
      if (from) query.set('from', from);
      if (to) query.set('to', to);
      const suffix = query.toString();
      return fetchJson<AdminOrder[]>(suffix ? `/admin/orders?${suffix}` : '/admin/orders', true);
    },
    getOrder: (id: number) => fetchJson<AdminOrder>(`/admin/orders/${id}`, true),
    exportOrders: async (from?: string, to?: string) => {
      const query = new URLSearchParams();
      if (from) query.set('from', from);
      if (to) query.set('to', to);
      const response = await fetch(`${BASE_URL}/admin/orders/export${query.toString() ? `?${query}` : ''}`, { headers: getAuthHeaders() });
      if (!response.ok) throw await parseError(response);
      return response.blob();
    },
    updateOrderStatus: (id: number, status: number) =>
      putJson<AdminOrder>(`/admin/orders/${id}/status`, { status }, true),
    getProducts: () => fetchJson<Product[]>('/admin/products', true),
    createProduct: (data: Partial<Product>) => postJson<Product>('/admin/products', data, true),
    updateProduct: (id: number, data: Partial<Product>) => putJson<Product>(`/admin/products/${id}`, data, true),
    reorderProducts: (ids: number[]) => postJson<void>('/admin/products/reorder', { ids }, true),
    deleteProduct: (id: number) => deleteRequest(`/admin/products/${id}`),
    getReviews: () => fetchJson<Review[]>('/admin/reviews', true),
    updateReviewGroups: (id: number, productGroupKeys: string[]) => putJson<void>(`/admin/reviews/${id}/groups`, { productGroupKeys }, true),
    approveReview: (id: number) => putJson<void>(`/admin/reviews/${id}/approve`, {}, true),
    deleteReview: (id: number) => deleteRequest(`/admin/reviews/${id}`),
    getUsers: () => fetchJson<User[]>('/admin/users', true),
    getAudience: () => fetchJson<AudienceCard[]>('/admin/audience', true),
    updateAudience: (key: string, productIds: number[]) =>
      putJson<AudienceCard>(`/admin/audience/${encodeURIComponent(key)}`, { productIds }, true),
    getInformationSources: () => fetchJson<InformationSource[]>('/admin/checkout-options/information-sources', true),
    createInformationSource: (data: { name: string; sortOrder: number; isActive: boolean }) =>
      postJson<InformationSource>('/admin/checkout-options/information-sources', data, true),
    updateInformationSource: (id: number, data: { name: string; sortOrder: number; isActive: boolean }) =>
      putJson<InformationSource>(`/admin/checkout-options/information-sources/${id}`, data, true),
    deleteInformationSource: (id: number) => deleteRequest(`/admin/checkout-options/information-sources/${id}`),
    getPromoCodes: () => fetchJson<PromoCode[]>('/admin/promocodes/', true),
    createPromoCode: (data: Partial<PromoCode>) => postJson<PromoCode>('/admin/promocodes/', data, true),
    updatePromoCode: (id: number, data: Partial<PromoCode>) => putJson<PromoCode>(`/admin/promocodes/${id}`, data, true),
    deletePromoCode: (id: number) => deleteRequest(`/admin/promocodes/${id}`),
    getTexts: () => fetchJson<{ key: string; value: string; description?: string }[]>('/admin/texts/', true),
    updateText: (key: string, value: string) => putJson<void>(`/admin/texts/${encodeURIComponent(key)}`, { value }, true),
    getBlogArticles: (page = 1, pageSize = 100) =>
      fetchJson<BlogArticlePagedResponse>(`/admin/blog/articles?page=${page}&pageSize=${pageSize}`, true),
    getBlogArticle: (id: number) => fetchJson<BlogArticleDetail>(`/admin/blog/articles/${id}`, true),
    createBlogArticle: (data: UpsertBlogArticleData) =>
      postJson<BlogArticleDetail>('/admin/blog/articles', data, true),
    updateBlogArticle: (id: number, data: UpsertBlogArticleData) =>
      putJson<BlogArticleDetail>(`/admin/blog/articles/${id}`, data, true),
    deleteBlogArticle: (id: number) => deleteRequest(`/admin/blog/articles/${id}`),
    publishBlogArticle: (id: number) => postJson<void>(`/admin/blog/articles/${id}/publish`, {}, true),
    unpublishBlogArticle: (id: number) => postJson<void>(`/admin/blog/articles/${id}/unpublish`, {}, true),
    parseBlogUrl: (data: ParseBlogArticleData) => postJson<ParsedBlogArticle>('/admin/blog/parse-url', data, true),
    /** Uploads an image file and returns the public url to store in imageUrls / coverImageUrl.
     *  Content-Type is intentionally NOT set: the browser adds the multipart boundary itself. */
    uploadImage: async (file: File): Promise<{ url: string }> => {
      const formData = new FormData();
      formData.append('file', file);
      try {
        const result = await request<{ url: string }>('/admin/upload', { method: 'POST', body: formData }, true);
        if (!result || typeof result.url !== 'string' || result.url.length === 0) {
          throw new ApiError(502, 'Сервер не вернул ссылку на загруженное фото');
        }
        return result;
      } catch (err) {
        if (err instanceof ApiError) throw err;
        throw new ApiError(0, 'Не удалось связаться с сервером. Проверьте соединение и попробуйте ещё раз.');
      }
    },
    uploadDocument: (file: File) => {
      const data = new FormData();
      data.append('file', file);
      return request<{ url: string }>('/admin/documents', { method: 'POST', body: data }, true);
    },
    uploadVideo: (file: File) => {
      const data = new FormData();
      data.append('file', file);
      return request<{ url: string }>('/admin/videos', { method: 'POST', body: data }, true);
    },
  },
  texts: {
    getAll: () => fetchJson<Record<string, string>>('/content/texts'),
  },
  bonuses: {
    getBalance: () => fetchJson<{ balance: number; transactions: Array<{ id: number; amount: number; type: string; orderId?: number; description?: string; createdAt: string }> }>('/bonuses/', true),
  },
};
