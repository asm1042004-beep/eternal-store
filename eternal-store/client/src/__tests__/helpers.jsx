import { vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { createRequire } from 'module';
import { LangProvider } from '../context/LangContext';
import { CartProvider } from '../context/CartContext';
import App from '../App';

const require = createRequire(import.meta.url);
const { categories, buildProducts } = require('../../../server/seed/data.js');

const hex = (prefix, n) => `${prefix}${n.toString(16).padStart(23, '0')}`;
export const cats = [];
export const products = [];
function freshFixtures() {
  const c = categories.map((x, i) => ({ ...x, _id: hex('c', i) }));
  const catBy = Object.fromEntries(c.map((x) => [x.slug, x]));
  const p = buildProducts().map(({ cat, image, ...rest }, i) => ({
    ...rest, _id: hex('a', i), images: [`/uploads/placeholders/${image}`],
    options: rest.options.map((o, j) => ({ ...o, _id: hex('b', i * 10 + j) })),
    minPriceEGP: Math.min(...rest.options.map((o) => o.priceEGP)),
    category: { _id: catBy[cat]._id, slug: cat, nameAr: catBy[cat].nameAr, nameEn: catBy[cat].nameEn },
    inStock: rest.slug !== 'castor-oil', isFeatured: !!rest.isFeatured, isBestSeller: !!rest.isBestSeller,
  }));
  cats.splice(0, cats.length, ...c);
  products.splice(0, products.length, ...p);
}
freshFixtures();
export const bySlug = (slug) => products.find((p) => p.slug === slug);

// Mutable knobs a test can flip to simulate the server changing under the shopper.
export const state = { failProducts: false, failValidate: false, price: {}, stock: {}, gone: new Set(), admin: false, loginStatus: 200, uploadStatus: 200, expire: false, flagFail: false, orderFail: false, orderRate: false, cartChanged: false, statusFail: false };

// Orders the mock server has recorded, newest first.
export const orders = [];
export const GOVS = [
  { slug: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', zone: 'cairo', feeEGP: 60 },
  { slug: 'giza', nameAr: 'الجيزة', nameEn: 'Giza', zone: 'cairo', feeEGP: 60 },
  { slug: 'aswan', nameAr: 'أسوان', nameEn: 'Aswan', zone: 'upper', feeEGP: 85 },
  // A governorate the brand has not priced yet: no fee, so the site must say so instead of a number.
  { slug: 'matrouh', nameAr: 'مطروح', nameEn: 'Matrouh', zone: 'remote', feeEGP: null },
];
export const ZONES = [
  { slug: 'cairo', nameAr: 'القاهرة الكبرى', nameEn: 'Greater Cairo' },
  { slug: 'upper', nameAr: 'الصعيد', nameEn: 'Upper Egypt' },
  { slug: 'remote', nameAr: 'المحافظات الحدودية', nameEn: 'Frontier governorates' },
];
export const ADMIN = { email: 'admin@x.com', password: 'secret-pass-123' };
export const calls = []; // [{ url, method, body }]

export function resetMock() {
  freshFixtures();
  Object.assign(state, { failProducts: false, failValidate: false, price: {}, stock: {}, gone: new Set(), admin: false, loginStatus: 200, uploadStatus: 200, expire: false, flagFail: false, orderFail: false, orderRate: false, cartChanged: false, statusFail: false });
  orders.length = 0;
  calls.length = 0;
  localStorage.clear();
  localStorage.setItem('eternal_lang', 'ar');
  global.fetch = vi.fn(async (url, init = {}) => {
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    calls.push({ url, method: init.method || 'GET', body });
    const u = new URL(url, 'http://x');
    const json = (d, status = 200) => ({ ok: status < 400, status, json: async () => d });
    const method = init.method || 'GET';

    // ---- admin ----
    if (u.pathname === '/api/auth/me') return state.admin ? json({ admin: { email: ADMIN.email } }) : json({ message: 'Login required' }, 401);
    if (u.pathname === '/api/auth/login') {
      if (state.loginStatus === 429) return json({ error: 'RATE_LIMITED', message: 'Too many' }, 429);
      if (body.email === ADMIN.email && body.password === ADMIN.password) { state.admin = true; return json({ admin: { email: ADMIN.email } }); }
      return json({ error: 'INVALID_CREDENTIALS', message: 'Wrong email or password' }, 401);
    }
    if (u.pathname === '/api/auth/logout') { state.admin = false; return json({ ok: true }); }
    const isWrite = method !== 'GET' && (u.pathname.startsWith('/api/products') || u.pathname.startsWith('/api/categories') || u.pathname === '/api/uploads') && u.pathname !== '/api/products/validate-cart';
    if (isWrite && (!state.admin || state.expire)) return json({ error: 'UNAUTHENTICATED', message: 'Login required' }, 401);
    if (u.pathname.startsWith('/api/admin/') && (!state.admin || state.expire)) return json({ error: 'UNAUTHENTICATED', message: 'Login required' }, 401);
    if (u.pathname === '/api/uploads') {
      if (state.uploadStatus !== 200) return json({ error: 'INVALID_FILE_TYPE', message: 'File content is not a valid JPEG, PNG or WebP image' }, 400);
      return json({ images: body.getAll('images').map((f, i) => `/uploads/products/${Date.now()}-${i}-${f.name}`.replace(/[^\w./-]/g, '_')) }, 201);
    }
    let m2;
    if (method === 'POST' && u.pathname === '/api/products') {
      if (products.some((p) => p.slug === body.slug)) return json({ error: 'DUPLICATE', message: 'dup', fields: ['slug'] }, 409);
      const cat = cats.find((c) => c._id === body.category);
      const p = { ...body, _id: hex('a', 500 + products.length), category: { _id: cat._id, slug: cat.slug, nameAr: cat.nameAr, nameEn: cat.nameEn }, options: body.options.map((o, j) => ({ ...o, _id: hex('b', 5000 + j) })), minPriceEGP: Math.min(...body.options.map((o) => o.priceEGP)) };
      products.unshift(p);
      return json({ product: p }, 201);
    }
    if ((m2 = u.pathname.match(/^\/api\/products\/([^/]+)\/flags$/)) && method === 'PATCH') {
      if (state.flagFail) return json({ message: 'x' }, 500);
      const p = products.find((x) => x._id === m2[1]); Object.assign(p, body); return json({ product: p });
    }
    if ((m2 = u.pathname.match(/^\/api\/products\/([^/]+)$/)) && method === 'PUT') {
      const i = products.findIndex((x) => x._id === m2[1]);
      const cat = cats.find((c) => c._id === body.category);
      products[i] = { ...products[i], ...body, category: { _id: cat._id, slug: cat.slug, nameAr: cat.nameAr, nameEn: cat.nameEn }, options: body.options.map((o, j) => ({ ...o, _id: o._id || hex('b', 6000 + j) })), minPriceEGP: Math.min(...body.options.map((o) => o.priceEGP)) };
      return json({ product: products[i] });
    }
    if ((m2 = u.pathname.match(/^\/api\/products\/([^/]+)$/)) && method === 'DELETE') {
      const i = products.findIndex((x) => x._id === m2[1]); products.splice(i, 1); return json({ ok: true });
    }
    if (method === 'POST' && u.pathname === '/api/categories') {
      if (cats.some((c) => c.slug === body.slug)) return json({ error: 'DUPLICATE', message: 'dup' }, 409);
      cats.push({ ...body, _id: hex('c', 500 + cats.length) }); return json({ category: body }, 201);
    }
    if ((m2 = u.pathname.match(/^\/api\/categories\/([^/]+)$/)) && method === 'PUT') {
      const i = cats.findIndex((c) => c._id === m2[1]); cats[i] = { ...cats[i], ...body }; return json({ category: cats[i] });
    }
    if ((m2 = u.pathname.match(/^\/api\/categories\/([^/]+)$/)) && method === 'DELETE') {
      const c = cats.find((x) => x._id === m2[1]);
      if (products.some((p) => p.category.slug === c.slug)) return json({ error: 'CATEGORY_NOT_EMPTY', message: 'Category has products' }, 409);
      cats.splice(cats.indexOf(c), 1); return json({ ok: true });
    }


    // ---- delivery + orders ----
    if (u.pathname === '/api/orders/governorates') return json({ governorates: GOVS, currency: 'EGP' });

    if (method === 'POST' && u.pathname === '/api/orders') {
      if (state.orderRate) return json({ error: 'RATE_LIMITED', message: 'Too many orders' }, 429);
      if (state.orderFail) return json({ error: 'SERVER_ERROR', message: 'boom' }, 500);
      const gov = GOVS.find((g) => g.slug === body.customer.governorate);
      if (!gov) return json({ error: 'VALIDATION_ERROR', message: 'Invalid input', details: [{ path: 'customer.governorate', message: 'Unknown governorate' }] }, 400);
      let subtotal = 0;
      const lines = body.items.map((it) => {
        const p = products.find((x) => x._id === it.productId && !state.gone.has(x.slug));
        const o = p && (p.options.find((x) => x._id === it.optionId)
          || (it.size && p.options.find((x) => String(x.size || '').toLowerCase() === String(it.size).trim().toLowerCase()))
          || (p.options.length === 1 ? p.options[0] : null));
        if (!p || !o) return { ...it, available: false, reason: 'NOT_FOUND' };
        const priceEGP = state.price[o._id] ?? o.priceEGP;
        const inStock = state.stock[p.slug] ?? p.inStock;
        if (!inStock) return { ...it, available: false, reason: 'OUT_OF_STOCK' };
        subtotal += priceEGP * it.qty;
        return {
          productId: it.productId, optionId: it.optionId, available: true,
          nameAr: p.nameAr, nameEn: p.nameEn, size: o.size || '', label: o.label || '',
          qty: it.qty, unitPriceEGP: priceEGP, lineTotalEGP: priceEGP * it.qty,
        };
      });
      if (state.cartChanged || lines.some((l) => !l.available)) {
        return json({ error: 'CART_CHANGED', message: 'Some items changed', items: lines }, 409);
      }
      const order = {
        _id: hex('o', 100 + orders.length),
        code: `ET-261226-${String(orders.length + 1).padStart(4, '0')}`,
        status: 'new',
        createdAt: new Date('2026-12-26T10:00:00Z').toISOString(),
        customer: { ...body.customer, governorateAr: gov.nameAr, governorateEn: gov.nameEn },
        items: lines.map(({ available, reason, ...rest }) => rest),
        subtotalEGP: subtotal,
        shippingEGP: gov.feeEGP ?? null,
        shippingPending: gov.feeEGP == null,
        totalEGP: subtotal + (gov.feeEGP || 0),
      };
      orders.unshift(order);
      return json({ order }, 201);
    }

    if (u.pathname === '/api/admin/orders') {
      const g = (k) => u.searchParams.get(k);
      const st = g('status') || 'all';
      const list = orders.filter((o) => st === 'all' || o.status === st);
      const counts = { all: orders.length, new: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
      orders.forEach((o) => { counts[o.status] += 1; });
      return json({
        orders: list.map((o) => ({ _id: o._id, code: o.code, status: o.status, createdAt: o.createdAt, customer: o.customer, itemCount: o.items.reduce((s2, i) => s2 + i.qty, 0), totalEGP: o.totalEGP })),
        total: list.length, page: 1, pages: 1, counts,
      });
    }
    const mo = u.pathname.match(/^\/api\/admin\/orders\/([^/]+)(\/status)?$/);
    if (mo) {
      const o = orders.find((x) => x._id === mo[1]);
      if (!o) return json({ error: 'NOT_FOUND', message: 'Order not found' }, 404);
      if (!mo[2] && method === 'DELETE') {
        const i = orders.indexOf(o);
        orders.splice(i, 1);
        return json({ ok: true, code: o.code });
      }
      if (mo[2] && method === 'PATCH') {
        if (state.statusFail) return json({ error: 'SERVER_ERROR', message: 'x' }, 500);
        o.status = body.status;
        return json({ order: o });
      }
      return json({ order: o });
    }

    if (u.pathname === '/api/admin/settings/shipping') {
      if (!state.admin || state.expire) return json({ error: 'UNAUTHENTICATED', message: 'Login required' }, 401);
      if (method === 'PUT') {
        GOVS.forEach((g) => { g.feeEGP = body.rates[g.slug] ?? null; });
        state.shippingSaved = true;
      }
      return json({ rates: Object.fromEntries(GOVS.filter((g) => g.feeEGP != null).map((g) => [g.slug, g.feeEGP])), governorates: GOVS, zones: ZONES, total: GOVS.length, priced: GOVS.filter((g) => g.feeEGP != null).length });
    }

    if (u.pathname === '/api/config') return json({ whatsappNumber: '201556777696' });
    if (u.pathname === '/api/categories') return json({ categories: cats.map((c) => ({ ...c, productCount: products.filter((p) => p.category.slug === c.slug).length })) });

    if (u.pathname === '/api/products/validate-cart') {
      if (state.failValidate) return json({ message: 'boom' }, 500);
      let total = 0;
      const missing = [];
      const items = [];
      body.items.forEach((it) => {
        const p = products.find((x) => x._id === it.productId && !state.gone.has(x.slug));
        // Mirrors the server: match the option id, then the size the cart remembers, then a single-size product.
        // A product that is gone is dropped from the cart instead of coming back as a line.
        if (!p) { missing.push({ productId: it.productId, optionId: it.optionId }); return; }
        const o = p.options.find((x) => x._id === it.optionId)
          || (it.size && p.options.find((x) => String(x.size || '').toLowerCase() === String(it.size).trim().toLowerCase()))
          || (p.options.length === 1 ? p.options[0] : null);
        if (!o) { items.push({ ...it, available: false, reason: 'NOT_FOUND' }); return; }
        const priceEGP = state.price[o._id] ?? o.priceEGP;
        const inStock = state.stock[p.slug] ?? p.inStock;
        const info = { slug: p.slug, image: p.images[0], nameAr: p.nameAr, nameEn: p.nameEn, size: o.size, priceEGP, inStock };
        if (!inStock) { items.push({ ...it, ...info, available: false, reason: 'OUT_OF_STOCK' }); return; }
        total += priceEGP * it.qty;
        items.push({ ...it, ...info, available: true, lineTotal: priceEGP * it.qty });
      });
      return json({ items, total, allAvailable: items.every((i) => i.available), missing });
    }

    if (u.pathname === '/api/products') {
      if (state.failProducts) return json({ message: 'x' }, 500);
      const g = (k) => u.searchParams.get(k);
      let r = products.filter((p) => (!g('category') || p.category.slug === g('category')) && (!g('search') || p.nameEn.toLowerCase().includes(g('search').toLowerCase()) || p.nameAr.includes(g('search'))) && (!g('minPrice') || p.minPriceEGP >= +g('minPrice')) && (!g('maxPrice') || p.minPriceEGP <= +g('maxPrice')));
      if (g('sort') === 'price-desc') r = [...r].sort((a, b) => b.minPriceEGP - a.minPriceEGP);
      const limit = +g('limit') || 24, page = +g('page') || 1;
      return json({ products: r.slice((page - 1) * limit, page * limit), total: r.length, page, pages: Math.ceil(r.length / limit) });
    }
    const m = u.pathname.match(/^\/api\/products\/([^/]+)(\/related)?$/);
    if (m) {
      const p = products.find((x) => x.slug === m[1] || x._id === m[1]);
      if (!p) return json({ message: 'nf' }, 404);
      return json(m[2] ? { products: products.filter((x) => x.category.slug === p.category.slug && x._id !== p._id).slice(0, 4) } : { product: p });
    }
    return json({}, 404);
  });
}

export const view = (path) =>
  render(<LangProvider><CartProvider><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></CartProvider></LangProvider>);

export const storedCart = () => JSON.parse(localStorage.getItem('eternal_cart_v1') || '[]');
export const seedCart = (lines) => localStorage.setItem('eternal_cart_v1', JSON.stringify(lines));
export const line = (slug, size, qty = 1, price) => {
  const p = bySlug(slug); const o = p.options.find((x) => x.size === size) || p.options[0];
  return { productId: p._id, optionId: o._id, qty, size: o.size || '', price: price ?? o.priceEGP };
};
