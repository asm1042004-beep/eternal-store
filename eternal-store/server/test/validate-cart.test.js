// Run: npm test  (no database needed; the model layer is stubbed)
process.env.MONGO_URI = 'mongodb://x/x';
process.env.JWT_SECRET = 'x'.repeat(40);
const test = require('node:test');
const assert = require('node:assert');
const Product = require('../models/Product');
const app = require('../app');

const A = 'a'.repeat(24), B = 'b'.repeat(24), O1 = '1'.repeat(24), O2 = '2'.repeat(24), O3 = '3'.repeat(24);
const db = [
  { _id: A, slug: 'rosemary-oil', nameAr: 'زيت الروزماري', nameEn: 'Rosemary Oil', images: ['/uploads/placeholders/oil-bottle.svg'], inStock: true, options: [{ _id: O1, size: '30ml', priceEGP: 120 }, { _id: O2, size: '60ml', priceEGP: 170 }] },
  { _id: B, slug: 'castor-oil', nameAr: 'زيت الخروع', nameEn: 'Castor Oil', images: [], inStock: false, options: [{ _id: O3, size: '30ml', priceEGP: 60 }] },
];
Product.find = () => ({ lean: async () => db });

let base, srv;
test.before(() => new Promise((r) => { srv = app.listen(0, () => { base = `http://localhost:${srv.address().port}`; r(); }); }));
test.after(() => srv.close());
const post = (items) => fetch(`${base}/api/products/validate-cart`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items }) }).then(async (r) => ({ status: r.status, body: await r.json() }));

test('returns live prices, line totals and total for in-stock items', async () => {
  const { status, body } = await post([{ productId: A, optionId: O2, qty: 2 }]);
  assert.equal(status, 200);
  assert.equal(body.items[0].priceEGP, 170);
  assert.equal(body.items[0].lineTotal, 340);
  assert.equal(body.items[0].slug, 'rosemary-oil');
  assert.equal(body.total, 340);
  assert.equal(body.allAvailable, true);
});
test('out-of-stock items are unavailable and not counted in the total', async () => {
  const { body } = await post([{ productId: A, optionId: O1, qty: 1 }, { productId: B, optionId: O3, qty: 3 }]);
  assert.equal(body.items[1].available, false);
  assert.equal(body.items[1].reason, 'OUT_OF_STOCK');
  assert.equal(body.total, 120);
  assert.equal(body.allAvailable, false);
});
test('a product that left the shop is dropped from the cart instead of blocking it', async () => {
  const goneId = 'c'.repeat(24);
  const { body } = await post([{ productId: goneId, optionId: O1, qty: 1 }, { productId: A, optionId: O1, qty: 1 }]);
  assert.deepEqual(body.items.map((i) => i.slug), ['rosemary-oil']);
  assert.deepEqual(body.missing, [{ productId: goneId, optionId: O1 }]);
  assert.equal(body.total, 120);
  assert.equal(body.allAvailable, true);
});
test('an option that no longer exists on a product that does is still a line, marked NOT_FOUND', async () => {
  const { body } = await post([{ productId: A, optionId: 'd'.repeat(24), qty: 1 }]);
  assert.equal(body.items[0].reason, 'NOT_FOUND');
  assert.deepEqual(body.missing, []);
  assert.equal(body.allAvailable, false);
});
test('rejects bad input', async () => {
  assert.equal((await post([])).status, 400);
  assert.equal((await post([{ productId: A, optionId: O1, qty: 0 }])).status, 400);
  assert.equal((await post([{ productId: 'x', optionId: O1, qty: 1 }])).status, 400);
});
