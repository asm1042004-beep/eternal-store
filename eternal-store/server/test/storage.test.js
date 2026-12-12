// Run: npm test  (no database needed; the model layer is stubbed)
// Covers image storage in the database: uploads are compressed to WebP, stored as a Media row, served
// back from /media/<id> with a long cache, and deleted with the product that referenced them.
process.env.MONGO_URI = 'mongodb://x/x';
process.env.JWT_SECRET = 'x'.repeat(40);
const test = require('node:test');
const assert = require('node:assert');
const Admin = require('../models/Admin');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Media = require('../models/Media');
const app = require('../app');
const { cspDirectives } = require('../config/csp');

const ID = 'a'.repeat(24);
const CAT = 'c'.repeat(24);
const MEDIA_ID = 'f'.repeat(24);
const sharp = require('sharp');
let PNG; // a real 1600x2000 photo-like PNG, built once below

let base, srv, cookie, stored, deleted;

Admin.findOne = () => ({ select: async () => ({ _id: ID, email: 'a@x.com', passwordHash: require('bcryptjs').hashSync('right-password-1', 4) }) });
Admin.findById = () => ({ select: async () => ({ email: 'a@x.com' }) });

Media.create = async (doc) => { stored.push({ ...doc, _id: MEDIA_ID }); return { _id: MEDIA_ID }; };
Media.findById = (id) => ({
  select: () => ({
    lean: async () => {
      const hit = stored.find((d) => d._id === id);
      return hit || null;
    },
  }),
});
Media.deleteMany = async (q) => { deleted.push(q); return { deletedCount: 1 }; };

test.before(async () => {
  PNG = await sharp({ create: { width: 1600, height: 2000, channels: 3, background: { r: 198, g: 176, b: 140 } } }).png().toBuffer();
  await new Promise((r) => { srv = app.listen(0, () => { base = `http://localhost:${srv.address().port}`; r(); }); });
  const res = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'a@x.com', password: 'right-password-1' }) });
  cookie = res.headers.get('set-cookie').split(';')[0];
});
test.after(() => srv.close());
test.beforeEach(() => { stored = []; deleted = []; });

const call = (method, url, body, auth = true) => fetch(base + url, { method, headers: { 'content-type': 'application/json', ...(auth ? { cookie } : {}) }, body: body && JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() }));
const upload = (name = 'a.png', buf = PNG, type = 'image/png') => {
  const form = new FormData();
  form.append('images', new Blob([buf], { type }), name);
  return fetch(`${base}/api/uploads`, { method: 'POST', headers: { cookie }, body: form }).then(async (r) => ({ status: r.status, body: await r.json() }));
};
const productBody = (images) => ({
  slug: 'test-product', nameAr: 'منتج', nameEn: 'Test', mainIngredientAr: 'م', mainIngredientEn: 'M',
  options: [{ size: '', priceEGP: 10 }], category: CAT, images,
});

test('an upload is compressed to WebP, stored in the database, and returns a /media/<id> path', async () => {
  const { status, body } = await upload('photo.png');
  assert.equal(status, 201);
  assert.deepEqual(body.images, [`/media/${MEDIA_ID}`]);
  assert.equal(stored.length, 1);
  assert.equal(stored[0].contentType, 'image/webp');
  assert.ok(stored[0].data.length > 0, 'the compressed bytes are stored');
  assert.equal(stored[0].byteSize, stored[0].data.length);
  assert.equal(stored[0].width, 1400, 'stored width is capped');
  assert.equal(stored[0].height, 1750, 'aspect ratio is kept');
  assert.ok(stored[0].data.length < PNG.length, 'the stored image is smaller than the upload');
});

test('a file that is not a real image is refused and stores nothing', async () => {
  const form = new FormData();
  form.append('images', new Blob([Buffer.from('not an image at all')], { type: 'image/png' }), 'fake.png');
  const r = await fetch(`${base}/api/uploads`, { method: 'POST', headers: { cookie }, body: form });
  assert.equal(r.status, 400);
  assert.equal((await r.json()).error, 'INVALID_FILE_TYPE');
  assert.equal(stored.length, 0);
});

test('a stored image is served from /media/<id> with a long cache and the right type', async () => {
  await upload('photo.png');
  const res = await fetch(`${base}/media/${MEDIA_ID}`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/webp');
  assert.match(res.headers.get('cache-control'), /immutable/);
  const bytes = Buffer.from(await res.arrayBuffer());
  assert.equal(bytes.length, stored[0].data.length);
});

test('an unknown or malformed media id answers 404', async () => {
  assert.equal((await fetch(`${base}/media/${'b'.repeat(24)}`)).status, 404);
  assert.equal((await fetch(`${base}/media/not-an-id`)).status, 404);
});

test('product images may be our /media paths or seeded placeholders, and nothing else', async () => {
  Category.exists = async () => ({ _id: CAT });
  Product.create = async (doc) => doc;
  const ok = await call('POST', '/api/products', productBody([`/media/${MEDIA_ID}`]));
  assert.equal(ok.status, 201);
  const local = await call('POST', '/api/products', productBody(['/uploads/placeholders/oil-bottle.svg']));
  assert.equal(local.status, 201);
  for (const bad of ['https://evil.example/x.png', 'https://res.cloudinary.com/demo/image/upload/a.png', '/media/short']) {
    const r = await call('POST', '/api/products', productBody([bad]));
    assert.equal(r.status, 400, bad);
    assert.equal(r.body.error, 'VALIDATION_ERROR');
  }
});

test('deleting a product removes the images it stored, and never fails when that delete fails', async () => {
  Product.findByIdAndDelete = async () => ({ images: [`/media/${MEDIA_ID}`, '/uploads/placeholders/oil-bottle.svg'] });
  const r = await call('DELETE', `/api/products/${ID}`);
  assert.equal(r.status, 200);
  assert.equal(deleted.length, 1, 'one delete call, and none for the placeholder');
  assert.deepEqual(deleted[0]._id.$in, [MEDIA_ID]);

  Media.deleteMany = async () => { throw new Error('mongo down'); };
  const r2 = await call('DELETE', `/api/products/${ID}`);
  assert.equal(r2.status, 200, 'a failed cleanup must not break the delete');
});

test('the production CSP allows only our own images', () => {
  assert.ok(cspDirectives.imgSrc.includes("'self'"));
  assert.ok(cspDirectives.imgSrc.includes('data:'));
  assert.ok(!cspDirectives.imgSrc.includes('https://res.cloudinary.com'));
});
