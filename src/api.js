// One place that talks to the backend.
const BASE = import.meta.env.VITE_API_URL || 'https://localhost:7140';
const TOKEN_KEY = 'shop_token';
const USER_KEY = 'shop_user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
};
export function saveSession(auth) {
  localStorage.setItem(TOKEN_KEY, auth.token);
  localStorage.setItem(
    USER_KEY,
    JSON.stringify({ userId: auth.userId, username: auth.username, role: auth.role })
  );
}
export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// Called when the server says 401 (token missing/expired). Set by AuthProvider.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

export class ApiError extends Error {
  constructor(status, body, retryAfter) {
    super(body?.message || 'خطای ناشناخته');
    this.status = status;
    this.body = body || {};
    this.code = body?.code;
    this.errors = body?.errors;
    this.traceId = body?.traceId;
    this.retryAfter = retryAfter ?? body?.retryAfterSeconds;
  }
}

function toQuery(params) {
  const q = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.append(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

export async function api(path, { method = 'GET', body, params, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}${toQuery(params)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, { message: 'ارتباط با سرور برقرار نشد. مطمئن شوید بک‌اند در حال اجراست.' });
  }

  if (res.status === 204) return null;

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    if (res.status === 401 && token && auth) onUnauthorized();
    throw new ApiError(res.status, data, Number(res.headers.get('Retry-After')) || undefined);
  }
  return data;
}

// Used when the server's own message is missing or is not in Persian.
const HAS_PERSIAN = /[؀-ۿ]/;
const STATUS_FA = {
  400: 'اطلاعات واردشده معتبر نیست.',
  401: 'احراز هویت انجام نشد. لطفاً دوباره وارد شوید.',
  403: 'شما اجازه انجام این کار را ندارید.',
  404: 'مورد درخواستی پیدا نشد.',
  409: 'این کار به دلیل تداخل با اطلاعات موجود انجام نشد.',
  429: 'تعداد تلاش‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.',
  500: 'خطایی در سرور رخ داد. لطفاً بعداً دوباره تلاش کنید.',
};

// Turn any error into a readable Persian string (with field errors if present).
// `overrides` lets a page choose its own text for a status, e.g. { 401: '...' } on the login page.
export function errorText(e, overrides = {}) {
  if (!(e instanceof ApiError)) return 'خطای ناشناخته';
  let msg = e.body?.message || '';
  if (e.errors) {
    const all = Object.values(e.errors).flat();
    if (all.length) msg = all.join(' | ');
  }
  // Never show English text to the customer.
  if (!HAS_PERSIAN.test(msg)) msg = overrides[e.status] ?? STATUS_FA[e.status] ?? 'خطای ناشناخته';
  if (e.status === 429 && e.retryAfter) msg += ` (${e.retryAfter.toLocaleString('fa-IR')} ثانیه صبر کنید)`;
  if (e.status === 500 && e.traceId) msg += ` (کد پیگیری: ${e.traceId})`;
  return msg;
}
