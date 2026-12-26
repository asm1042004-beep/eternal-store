// Run: npm test  (no database needed; the model layer is stubbed)
process.env.MONGO_URI = 'mongodb://x/x';
process.env.JWT_SECRET = 'x'.repeat(40);
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const Admin = require('../models/Admin');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Setting = require('../models/Setting');
const app = require('../app');

const ID = 'a'.repeat(24);
let base, srv, cookie;

Admin.findOne = () => ({ select: async () => ({ _id: ID, email: 'a@x.com', passwordHash: require('bcryptjs').hashSync('right-password-1', 4) }) });
Admin.findById = () => ({ select: async () => ({ email: 'a@x.com' }) });

test.before(async () => {
  await new Promise((r) => { srv = app.listen(0, () => { base = `http://localhost:${srv.address().port}`; r(); }); });
  const res = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'a@x.com', password: 'right-password-1' }) });
  cookie = res.headers.get('set-cookie').split(';')[0];
});
test.after(() => srv.close());
const call = (method, url, body, auth = true) => fetch(base + url, { method, headers: { 'content-type': 'application/json', ...(auth ? { cookie } : {}) }, body: body && JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() }));

test('every admin write route requires the session cookie', async () => {
  for (const [m, u] of [['POST', '/api/products'], ['PUT', `/api/products/${ID}`], ['PATCH', `/api/products/${ID}/flags`], ['DELETE', `/api/products/${ID}`], ['POST', '/api/categories'], ['PUT', `/api/categories/${ID}`], ['DELETE', `/api/categories/${ID}`], ['POST', '/api/uploads'], ['PUT', '/api/admin/settings/shipping'], ['DELETE', `/api/admin/orders/${ID}`]]) {
    assert.equal((await call(m, u, {}, false)).status, 401, `${m} ${u}`);
  }
});

test('flags endpoint only passes the three flags to the database', async () => {
  let seen;
  Product.findByIdAndUpdate = async (id, update) => { seen = update; return { _id: id, ...update.$set }; };
  const r = await call('PATCH', `/api/products/${ID}/flags`, { inStock: false, slug: 'hacked', category: 'x' });
  assert.equal(r.status, 200);
  assert.deepEqual(seen.$set, { inStock: false });
  assert.equal((await call('PATCH', `/api/products/${ID}/flags`, {})).status, 400);
  assert.equal((await call('PATCH', `/api/products/${ID}/flags`, { inStock: 'yes' })).status, 400);
});

test('deleting a category that has products is refused with 409 CATEGORY_NOT_EMPTY', async () => {
  Category.findById = async () => new Category({ _id: ID, slug: 's', nameAr: 'a', nameEn: 'b' });
  Product.countDocuments = async () => 3;
  const r = await call('DELETE', `/api/categories/${ID}`);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'CATEGORY_NOT_EMPTY');
});

test('product images must be our own paths; unknown category is rejected', async () => {
  const good = { slug: 'x', nameAr: 'a', nameEn: 'b', mainIngredientAr: 'a', mainIngredientEn: 'b', options: [{ size: '', priceEGP: 10 }], category: ID };
  const bad = await call('POST', '/api/products', { ...good, images: ['https://evil.example/x.jpg'] });
  assert.equal(bad.status, 400);
  const traversal = await call('POST', '/api/products', { ...good, images: ['/uploads/products/../../.env.jpg'] });
  assert.equal(traversal.status, 400);
  Category.exists = async () => null;
  const noCat = await call('POST', '/api/products', good);
  assert.equal(noCat.status, 400);
  assert.equal(noCat.body.details[0].path, 'category');
});

test('removing an image from a product deletes the stored image, not placeholders', async () => {
  const Media = require('../models/Media');
  const deleted = [];
  Media.deleteMany = async (q) => { deleted.push(q); return { deletedCount: 1 }; };
  const gone = 'd'.repeat(24);
  const doc = { images: [`/media/${gone}`, '/uploads/placeholders/oil-bottle.svg'], set(v) { Object.assign(this, v); }, async save() {} };
  Product.findById = async () => doc;
  Category.exists = async () => ({ _id: ID });
  const body = { slug: 'x', nameAr: 'a', nameEn: 'b', mainIngredientAr: 'a', mainIngredientEn: 'b', options: [{ size: '', priceEGP: 10 }], category: ID, images: ['/uploads/placeholders/oil-bottle.svg'] };
  const r = await call('PUT', `/api/products/${ID}`, body);
  assert.equal(r.status, 200);
  assert.equal(deleted.length, 1);
  assert.deepEqual(deleted[0]._id.$in, [gone], 'only the dropped /media image is deleted');
});

test('admin pages are marked noindex', async () => {
  const r = await fetch(`${base}/admin/products`);
  // Without a built client there is no SPA fallback (404), but the header is set before routing.
  assert.match(r.headers.get('x-robots-tag') || '', /noindex/);
});

test('the delivery rate table saves from the admin panel and refuses nonsense', async () => {
  let saved;
  Setting.findOne = () => ({ lean: async () => null }); // ships empty
  Setting.findOneAndUpdate = async (filter, update) => { saved = update.$set.value; return { ...filter, ...update.$set }; };
  const { clearCache } = require('../config/shipping');
  clearCache();

  const read = await call('GET', '/api/admin/settings/shipping');
  assert.equal(read.status, 200);
  assert.equal(read.body.governorates.length, 27);
  assert.ok(read.body.governorates.every((g) => g.feeEGP === null), 'a fresh install has no prices');

  const put = await call('PUT', '/api/admin/settings/shipping', { rates: { cairo: 70, aswan: 95 } });
  assert.equal(put.status, 200);
  assert.deepEqual(saved, { cairo: 70, aswan: 95 });
  assert.equal(put.body.governorates.find((g) => g.slug === 'cairo').feeEGP, 70);

  // A governorate we do not deliver to, or a fee that is not a number, is refused at the schema.
  assert.equal((await call('PUT', '/api/admin/settings/shipping', { rates: { atlantis: 50 } })).status, 400);
  assert.equal((await call('PUT', '/api/admin/settings/shipping', { rates: { cairo: -5 } })).status, 400);
  assert.equal((await call('PUT', '/api/admin/settings/shipping', { rates: { cairo: 'free' } })).status, 400);
  clearCache();
});

test('deleting an order removes it, and an unknown id is a 404', async () => {
  const Order = require('../models/Order');
  const removed = [];
  Order.findByIdAndDelete = (id) => ({
    lean: async () => {
      if (id !== ID) return null;
      removed.push(id);
      return { _id: id, code: 'ET-261226-R8D5' };
    },
  });
  const r = await call('DELETE', `/api/admin/orders/${ID}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.code, 'ET-261226-R8D5');
  assert.deepEqual(removed, [ID]);

  const missing = await call('DELETE', `/api/admin/orders/${'b'.repeat(24)}`);
  assert.equal(missing.status, 404);

  const bad = await call('DELETE', '/api/admin/orders/not-an-id');
  assert.equal(bad.status, 400);
});
