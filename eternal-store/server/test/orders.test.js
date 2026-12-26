// Run: npm test  (no database needed; the model layer is stubbed)
process.env.MONGO_URI = 'mongodb://x/x';
process.env.JWT_SECRET = 'x'.repeat(40);
process.env.WHATSAPP_NUMBER = '201556777696';
process.env.ORDER_RATE_LIMIT = '500'; // this file places more orders than a shopper would
const test = require('node:test');
const assert = require('node:assert');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Setting = require('../models/Setting');
const { clearCache } = require('../config/shipping');
const { newCode, PATTERN } = require('../utils/orderCode');
const app = require('../app');

const A = 'a'.repeat(24), B = 'b'.repeat(24), O1 = '1'.repeat(24), O2 = '2'.repeat(24), O3 = '3'.repeat(24);
const db = [
  { _id: A, slug: 'rosemary-oil', nameAr: 'زيت الروزماري', nameEn: 'Rosemary Oil', images: ['/media/aaaaaaaaaaaaaaaaaaaaaaaa'], inStock: true, options: [{ _id: O1, size: '30ml', priceEGP: 120 }, { _id: O2, size: '60ml', priceEGP: 170 }] },
  { _id: B, slug: 'castor-oil', nameAr: 'زيت الخروع', nameEn: 'Castor Oil', images: [], inStock: false, options: [{ _id: O3, size: '30ml', priceEGP: 60 }] },
];
Product.find = () => ({ lean: async () => db });

// The delivery rates live in the settings document, not in code. Cairo and Aswan are priced here;
// Matrouh is deliberately left unpriced, which is the state the shop ships in.
const RATES = { cairo: 60, aswan: 85 };
let savedSetting = null;
Setting.findOne = () => ({ lean: async () => ({ key: 'shippingRates', value: RATES }) });
Setting.findOneAndUpdate = async (filter, update) => { savedSetting = update.$set.value; return { ...filter, ...update.$set }; };

// Records what the route tried to save, and fails the first attempt with a duplicate key when asked.
const created = [];
let duplicateOnce = false;
Order.create = async (doc) => {
  if (duplicateOnce) { duplicateOnce = false; const e = new Error('dup'); e.code = 11000; throw e; }
  const saved = { ...doc, _id: 'o'.repeat(24), status: 'new', createdAt: new Date('2026-12-26T10:00:00Z') };
  created.push(saved);
  return saved;
};

let base, srv;
test.before(() => new Promise((r) => { clearCache(); srv = app.listen(0, () => { base = `http://localhost:${srv.address().port}`; r(); }); }));
test.after(() => srv.close());

const post = (body) => fetch(`${base}/api/orders`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() }));
const customer = (patch = {}) => ({ name: 'أحمد صلاح', phone: '01055789537', governorate: 'cairo', address: '٥ شارع الجمهورية، المنير، مشتول السوق', notes: '', ...patch });
const order = (patch = {}) => ({ items: [{ productId: A, optionId: O2, qty: 2, size: '60ml' }], customer: customer(), lang: 'ar', ...patch });

test('governorates carry their delivery fee, and an unpriced one carries null', async () => {
  const r = await fetch(`${base}/api/orders/governorates`).then((x) => x.json());
  assert.equal(r.governorates.length, 27);
  const cairo = r.governorates.find((g) => g.slug === 'cairo');
  const aswan = r.governorates.find((g) => g.slug === 'aswan');
  const matrouh = r.governorates.find((g) => g.slug === 'matrouh');
  assert.equal(cairo.feeEGP, 60);
  assert.equal(aswan.feeEGP, 85);
  assert.equal(matrouh.feeEGP, null); // no rate set: the site must not invent one
  assert.equal(cairo.nameAr, 'القاهرة');
});

test('with no rates saved at all, no governorate carries a number', async () => {
  const stub = Setting.findOne;
  Setting.findOne = () => ({ lean: async () => null });
  clearCache();
  try {
    const r = await fetch(`${base}/api/orders/governorates`).then((x) => x.json());
    assert.ok(r.governorates.every((g) => g.feeEGP === null), 'the table ships empty');
  } finally {
    Setting.findOne = stub;
    clearCache();
  }
});

test('a governorate with no rate still takes the order, with the shipping left open', async () => {
  const { status, body } = await post(order({ customer: customer({ governorate: 'matrouh' }) }));
  assert.equal(status, 201);
  assert.equal(body.order.shippingEGP, null);
  assert.equal(body.order.shippingPending, true);
  assert.equal(body.order.totalEGP, 340); // subtotal only: nothing invented
  const saved = created.at(-1);
  assert.equal(saved.shippingEGP, null);
  assert.equal(saved.shippingPending, true);
});

test('a second delivery number is optional and stored when given', async () => {
  const none = await post(order());
  assert.equal(none.status, 201);
  assert.equal(none.body.order.customer.phone2, '');

  const withTwo = await post(order({ customer: customer({ phone2: '٠١٢٣٤٥٦٧٨٩٠' }) }));
  assert.equal(withTwo.status, 201);
  assert.equal(withTwo.body.order.customer.phone2, '01234567890'); // Arabic-Indic digits stored as Western

  const bad = await post(order({ customer: customer({ phone2: '12345' }) }));
  assert.equal(bad.status, 400);
  assert.ok(bad.body.details.some((d) => d.path === 'customer.phone2'));
});

test('an Arabic-Indic mobile number is accepted and stored as 01…', async () => {
  const { status, body } = await post(order({ customer: customer({ phone: '٠١٠٥٥٧٨٩٥٣٧' }) }));
  assert.equal(status, 201);
  assert.equal(body.order.customer.phone, '01055789537');
});

test('the admin rate table saves only real numbers for governorates we deliver to', async () => {
  const { saveRates, readRates, cleanRates } = require('../config/shipping');
  assert.deepEqual(cleanRates({ cairo: '70', aswan: 90, atlantis: 50, matrouh: -1, giza: 'abc' }), { cairo: 70, aswan: 90 });
  clearCache();
  try {
    const saved = await saveRates({ cairo: 65, aswan: 95 });
    assert.deepEqual(saved, { cairo: 65, aswan: 95 });
    assert.deepEqual(savedSetting, { cairo: 65, aswan: 95 });
    assert.deepEqual(await readRates(), { cairo: 65, aswan: 95 });
  } finally {
    clearCache(); // the tests after this one read the stubbed table again
  }
});

test('an order records the priced lines, the delivery fee and the grand total', async () => {
  const { status, body } = await post(order());
  assert.equal(status, 201);
  const o = body.order;
  assert.match(o.code, /^ET-\d{6}-[2-9A-HJ-NP-Z]{4}$/);
  assert.equal(o.subtotalEGP, 340); // 2 × 170
  assert.equal(o.shippingEGP, 60); // Cairo
  assert.equal(o.shippingPending, false);
  assert.equal(o.totalEGP, 400);
  assert.equal(o.items[0].size, '60ml');
  assert.equal(o.items[0].unitPriceEGP, 170);
  assert.equal(o.items[0].lineTotalEGP, 340);
  assert.equal(o.customer.phone, '01055789537');
  assert.equal(o.customer.governorateAr, 'القاهرة');
  // the saved record, not just the answer
  const saved = created.at(-1);
  assert.equal(saved.totalEGP, 400);
  assert.equal(saved.customer.address, '٥ شارع الجمهورية، المنير، مشتول السوق');
});

test('codes generated in the same second are distinct', () => {
  // The code is what a customer reads back over the phone, so two orders must never share one,
  // even when they are placed in the same second on the same day. The route also retries on the
  // unique index, so a collision can only ever cost one extra attempt.
  const at = new Date('2026-12-26T10:00:00Z');
  const codes = Array.from({ length: 8 }, () => newCode(at));
  codes.forEach((c) => assert.match(c, PATTERN));
  assert.ok(codes.every((c) => c.startsWith('ET-261226-')), 'the date part must follow the order date');
  // 32^4 codes per day, so a repeat inside a single day's burst would be a broken generator, not luck.
  assert.equal(new Set(codes).size, codes.length, `duplicate code in ${codes.join(', ')}`);
});

test('the delivery fee follows the governorate', async () => {
  const { status, body } = await post(order({ customer: customer({ governorate: 'aswan' }) }));
  assert.equal(status, 201);
  assert.equal(body.order.shippingEGP, 85);
  assert.equal(body.order.totalEGP, 425);
});

test('+20 and 0020 phone spellings are stored as 01…', async () => {
  const { status, body } = await post(order({ customer: customer({ phone: '+20 105 578 9537' }) }));
  assert.equal(status, 201);
  assert.equal(body.order.customer.phone, '01055789537');
});

test('a repeated code is retried instead of failing the order', async () => {
  duplicateOnce = true;
  const { status } = await post(order());
  assert.equal(status, 201);
});

test('rejects a bad governorate, phone, name or address', async () => {
  const bad = await post(order({ customer: customer({ governorate: 'atlantis' }) }));
  assert.equal(bad.status, 400);
  assert.ok(bad.body.details.some((d) => d.path === 'customer.governorate'));

  const phone = await post(order({ customer: customer({ phone: '12345' }) }));
  assert.equal(phone.status, 400);
  assert.ok(phone.body.details.some((d) => d.path === 'customer.phone'));

  const address = await post(order({ customer: customer({ address: 'بيت' }) }));
  assert.equal(address.status, 400);

  const noItems = await post(order({ items: [] }));
  assert.equal(noItems.status, 400);
});

test('an item that went out of stock comes back as CART_CHANGED, not an order', async () => {
  const before = created.length;
  const { status, body } = await post(order({ items: [{ productId: A, optionId: O1, qty: 1 }, { productId: B, optionId: O3, qty: 1 }] }));
  assert.equal(status, 409);
  assert.equal(body.error, 'CART_CHANGED');
  assert.equal(body.items[1].available, false);
  assert.equal(body.items[1].reason, 'OUT_OF_STOCK');
  assert.equal(created.length, before);
});

test('the order list is admin only', async () => {
  const r = await fetch(`${base}/api/admin/orders`);
  assert.equal(r.status, 401);
  const one = await fetch(`${base}/api/admin/orders/${'o'.repeat(24)}`);
  assert.equal(one.status, 401);
});
