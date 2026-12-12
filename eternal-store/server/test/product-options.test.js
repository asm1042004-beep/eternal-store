// Run: npm test  (no database needed; the model layer is stubbed)
// Covers the size-option ids that carts depend on: editing a product must not re-create them,
// and validate-cart must still resolve a line whose option id no longer exists.
process.env.MONGO_URI = 'mongodb://x/x';
process.env.JWT_SECRET = 'x'.repeat(40);
const test = require('node:test');
const assert = require('node:assert');
const Admin = require('../models/Admin');
const Product = require('../models/Product');
const Category = require('../models/Category');
const app = require('../app');

const ADMIN_ID = 'a'.repeat(24);
const CAT = 'c'.repeat(24);
const PRODUCT = '1'.repeat(24);
const O30 = '2'.repeat(24);
const O60 = '3'.repeat(24);
const STRANGER = '4'.repeat(24);

let base, srv, cookie;

Admin.findOne = () => ({ select: async () => ({ _id: ADMIN_ID, email: 'a@x.com', passwordHash: require('bcryptjs').hashSync('right-password-1', 4) }) });
Admin.findById = () => ({ select: async () => ({ email: 'a@x.com' }) });
Category.exists = async () => ({ _id: CAT });

test.before(async () => {
  await new Promise((r) => { srv = app.listen(0, () => { base = `http://localhost:${srv.address().port}`; r(); }); });
  const res = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'a@x.com', password: 'right-password-1' }) });
  cookie = res.headers.get('set-cookie').split(';')[0];
});
test.after(() => srv.close());

const call = (method, url, body, auth = true) => fetch(base + url, { method, headers: { 'content-type': 'application/json', ...(auth ? { cookie } : {}) }, body: body && JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() }));

const baseBody = (options) => ({
  slug: 'rosemary-oil', nameAr: 'زيت', nameEn: 'Rosemary Oil', mainIngredientAr: 'روزماري', mainIngredientEn: 'Rosemary',
  options, category: CAT, images: ['/uploads/placeholders/oil-bottle.svg'],
});

function fakeProduct() {
  return {
    _id: PRODUCT,
    images: ['/uploads/placeholders/oil-bottle.svg'],
    options: [{ _id: O30, size: '30ml', priceEGP: 120 }, { _id: O60, size: '60ml', priceEGP: 170 }],
    set(v) { this.saved = v; },
    async save() {},
  };
}

test('editing a product keeps the ids of its existing size options', async () => {
  const doc = fakeProduct();
  Product.findById = async () => doc;
  const r = await call('PUT', `/api/products/${PRODUCT}`, baseBody([
    { _id: O30, size: '30ml', priceEGP: 125 },
    { _id: O60, size: '60ml', priceEGP: 170 },
  ]));
  assert.equal(r.status, 200);
  assert.deepEqual(doc.saved.options.map((o) => String(o._id)), [O30, O60]);
  assert.deepEqual(doc.saved.options.map((o) => o.priceEGP), [125, 170]);
});

test('editing a product gives a new size a fresh id and drops ids it does not own', async () => {
  const doc = fakeProduct();
  Product.findById = async () => doc;
  const r = await call('PUT', `/api/products/${PRODUCT}`, baseBody([
    { _id: O30, size: '30ml', priceEGP: 120 },
    { size: '100ml', priceEGP: 210 },
    { _id: STRANGER, size: '60ml', priceEGP: 170 },
  ]));
  assert.equal(r.status, 200);
  const saved = doc.saved.options;
  assert.equal(saved.length, 3);
  assert.equal(String(saved[0]._id), O30);
  assert.equal(saved[1]._id, undefined, 'a newly added size must not carry an id');
  assert.equal(saved[1].size, '100ml');
  assert.equal(saved[2]._id, undefined, 'an id belonging to another product must be dropped');
});

test('creating a product ignores size ids sent by the client', async () => {
  let created;
  Product.create = async (doc) => { created = doc; return doc; };
  const r = await call('POST', '/api/products', baseBody([{ _id: O30, size: '30ml', priceEGP: 120 }]));
  assert.equal(r.status, 201);
  assert.equal(created.options[0]._id, undefined);
  assert.equal(created.options[0].size, '30ml');
});

test('an invalid size id is rejected by validation, not stored', async () => {
  Product.findById = async () => fakeProduct();
  const r = await call('PUT', `/api/products/${PRODUCT}`, baseBody([{ _id: 'not-an-id', size: '30ml', priceEGP: 120 }]));
  assert.equal(r.status, 400);
  assert.equal(r.body.error, 'VALIDATION_ERROR');
});

// ---- validate-cart ----
const db = [{ _id: PRODUCT, slug: 'rosemary-oil', nameAr: 'زيت الروزماري', nameEn: 'Rosemary Oil', images: ['/uploads/placeholders/oil-bottle.svg'], inStock: true, options: [{ _id: O30, size: '30ml', priceEGP: 120 }, { _id: O60, size: '60ml', priceEGP: 170 }] }];
Product.find = () => ({ lean: async () => db });
const cart = (items) => call('POST', '/api/products/validate-cart', { items }, false);

test('a cart line whose option id no longer exists is matched by its size, at the live price', async () => {
  const { status, body } = await cart([{ productId: PRODUCT, optionId: STRANGER, size: '60ml', qty: 2 }]);
  assert.equal(status, 200);
  assert.equal(body.items[0].available, true);
  assert.equal(body.items[0].size, '60ml');
  assert.equal(body.items[0].priceEGP, 170);
  assert.equal(body.items[0].lineTotal, 340);
  assert.equal(body.items[0].optionId, STRANGER, 'the line keeps the id the cart sent so the cart can still match it');
  assert.equal(body.allAvailable, true);
});

test('a stale option id with no size on a multi-size product stays unavailable', async () => {
  const { body } = await cart([{ productId: PRODUCT, optionId: STRANGER, qty: 1 }]);
  assert.equal(body.items[0].available, false);
  assert.equal(body.items[0].reason, 'NOT_FOUND');
});

test('a stale option id with an unknown size stays unavailable', async () => {
  const { body } = await cart([{ productId: PRODUCT, optionId: STRANGER, size: '999ml', qty: 1 }]);
  assert.equal(body.items[0].available, false);
  assert.equal(body.items[0].reason, 'NOT_FOUND');
});

test('a single-size product still resolves a stale option id', async () => {
  const single = [{ _id: '5'.repeat(24), slug: 'cream', nameAr: 'كريم', nameEn: 'Cream', images: [], inStock: true, options: [{ _id: '6'.repeat(24), size: '', priceEGP: 120 }] }];
  Product.find = () => ({ lean: async () => single });
  const { body } = await cart([{ productId: '5'.repeat(24), optionId: STRANGER, qty: 1 }]);
  assert.equal(body.items[0].available, true);
  assert.equal(body.items[0].priceEGP, 120);
});

test('stock is still reported when the line was matched by size', async () => {
  const out = [{ ...db[0], inStock: false }];
  Product.find = () => ({ lean: async () => out });
  const { body } = await cart([{ productId: PRODUCT, optionId: STRANGER, size: '30ml', qty: 1 }]);
  assert.equal(body.items[0].available, false);
  assert.equal(body.items[0].reason, 'OUT_OF_STOCK');
  assert.equal(body.total, 0);
});

test('the cart still rejects malformed lines', async () => {
  const bad = await cart([{ productId: 'zz', optionId: O30, qty: 0 }]);
  assert.equal(bad.status, 400);
  const longSize = await cart([{ productId: PRODUCT, optionId: O30, size: 'x'.repeat(21), qty: 1 }]);
  assert.equal(longSize.status, 400);
});
