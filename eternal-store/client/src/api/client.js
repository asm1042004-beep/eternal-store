// When the storefront is served from its own static host, the API lives on another origin.
// Set VITE_API_BASE at build time (e.g. https://eternal-store.onrender.com); unset keeps same-origin.
const BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, code = '', details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let unauthorizedHandler = null;
export const setUnauthorizedHandler = (fn) => { unauthorizedHandler = fn; };

async function request(path, signal, init = {}) {
  let res;
  try {
    res = await fetch(BASE + path, { signal, credentials: 'include', ...init });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('NETWORK', 0);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (res.status === 401 && unauthorizedHandler && !path.startsWith('/api/auth/')) unauthorizedHandler();
    const err = new ApiError(body.message || 'Request failed', res.status, body.error || '', body.details || []);
    err.body = body; // callers that need more than the message (e.g. the changed cart lines)
    throw err;
  }
  return res.json();
}

const qs = (params = {}) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== '' && v != null && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

let configPromise = null;

export const api = {
  products: (params, signal) => request(`/api/products${qs(params)}`, signal),
  product: (slug, signal) => request(`/api/products/${encodeURIComponent(slug)}`, signal),
  related: (slug, signal) => request(`/api/products/${encodeURIComponent(slug)}/related`, signal),
  validateCart: (items, signal) =>
    request('/api/products/validate-cart', signal, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items.map(({ productId, optionId, size, qty }) => ({ productId, optionId, qty, ...(size ? { size } : {}) })) }),
    }),
  categories: (signal) => request('/api/categories', signal),
  shipping: (signal) => request('/api/orders/governorates', signal),
  createOrder: (body) =>
    request('/api/orders', undefined, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  config: () => {
    configPromise ||= request('/api/config').catch((e) => {
      configPromise = null;
      throw e;
    });
    return configPromise;
  },
};

export const resetConfigCache = () => { configPromise = null; };

export const waLink = (number, text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

const json = (method, path, body) =>
  request(path, undefined, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });

// Admin endpoints (cookie auth). Reads reuse the public `api`.
export const adminApi = {
  me: (signal) => request('/api/auth/me', signal),
  login: (email, password) => json('POST', '/api/auth/login', { email, password }),
  logout: () => json('POST', '/api/auth/logout'),
  saveProduct: (id, body) => (id ? json('PUT', `/api/products/${id}`, body) : json('POST', '/api/products', body)),
  deleteProduct: (id) => json('DELETE', `/api/products/${id}`),
  setFlags: (id, flags) => json('PATCH', `/api/products/${id}/flags`, flags),
  orders: (params, signal) => request(`/api/admin/orders${qs(params)}`, signal),
  order: (id, signal) => request(`/api/admin/orders/${encodeURIComponent(id)}`, signal),
  setOrderStatus: (id, status) => json('PATCH', `/api/admin/orders/${id}/status`, { status }),
  deleteOrder: (id) => json('DELETE', `/api/admin/orders/${id}`),
  shippingSettings: (signal) => request('/api/admin/settings/shipping', signal),
  saveShippingSettings: (rates) => json('PUT', '/api/admin/settings/shipping', { rates }),
  saveCategory: (id, body) => (id ? json('PUT', `/api/categories/${id}`, body) : json('POST', '/api/categories', body)),
  deleteCategory: (id) => json('DELETE', `/api/categories/${id}`),
  upload: (files) => {
    const fd = new FormData();
    files.forEach((f) => fd.append('images', f));
    return request('/api/uploads', undefined, { method: 'POST', body: fd });
  },
};
