// Run: npm test  (no database needed; the model layer is stubbed and the network is stubbed)
// Covers the optional Cloudinary storage adapter: with the three env vars set, validated images go to
// Cloudinary and only the https URL is stored; with them unset, the local disk path works as before.
process.env.MONGO_URI = 'mongodb://x/x';
process.env.JWT_SECRET = 'x'.repeat(40);
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const Admin = require('../models/Admin');
const Product = require('../models/Product');
const Category = require('../models/Category');
const app = require('../app');
const cloudinary = require('../utils/cloudinary');
const { cspDirectives } = require('../config/csp');

const ID = 'a'.repeat(24);
const CAT = 'c'.repeat(24);
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'products');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');
const CLOUD_URL = 'https://res.cloudinary.com/demo/image/upload/v1712345678/eternal-products/photo.png';

let base, srv, cookie;

Admin.findOne = () => ({ select: async () => ({ _id: ID, email: 'a@x.com', passwordHash: require('bcryptjs').hashSync('right-password-1', 4) }) });
Admin.findById = () => ({ select: async () => ({ email: 'a@x.com' }) });

const clearCloud = () => { delete process.env.CLOUDINARY_CLOUD_NAME; delete process.env.CLOUDINARY_API_KEY; delete process.env.CLOUDINARY_API_SECRET; };
const setCloud = () => {
  process.env.CLOUDINARY_CLOUD_NAME = 'demo';
  process.env.CLOUDINARY_API_KEY = '123456789012345';
  process.env.CLOUDINARY_API_SECRET = 'super-secret-value';
};

test.before(async () => {
  clearCloud();
  await new Promise((r) => { srv = app.listen(0, () => { base = `http://localhost:${srv.address().port}`; r(); }); });
  const res = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'a@x.com', password: 'right-password-1' }) });
  cookie = res.headers.get('set-cookie').split(';')[0];
});
test.after(() => { srv.close(); clearCloud(); });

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

test('without Cloudinary configured, uploads keep writing to local disk exactly as before', async () => {
  assert.equal(cloudinary.isEnabled(), false);
  const { status, body } = await upload('local-test.png');
  assert.equal(status, 201);
  assert.match(body.images[0], /^\/uploads\/products\/.+\.png$/);
  const file = path.join(UPLOAD_DIR, path.basename(body.images[0]));
  assert.equal(fs.existsSync(file), true, 'the file should exist on disk');
  fs.unlinkSync(file);
});

test('with Cloudinary configured, the image goes to Cloudinary and only its https URL is returned', async () => {
  setCloud();
  assert.equal(cloudinary.isEnabled(), true);
  const calls = [];
  const realFetch = global.fetch;
  global.fetch = async (url, init) => {
    if (!String(url).startsWith('https://api.cloudinary.com')) return realFetch(url, init); // our own HTTP calls stay real
    calls.push({ url: String(url), init });
    return { ok: true, status: 200, json: async () => ({ secure_url: CLOUD_URL, public_id: 'eternal-products/photo' }) };
  };
  const before = fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR) : [];
  try {
    const { status, body } = await upload('cloud.png');
    assert.equal(status, 201);
    assert.deepEqual(body.images, [CLOUD_URL]);
    const after = fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR) : [];
    assert.deepEqual(after, before, 'nothing should be written to the local uploads folder');
  } finally {
    global.fetch = realFetch;
  }
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.cloudinary.com/v1_1/demo/image/upload');
  const form = calls[0].init.body;
  assert.equal(form.get('folder'), 'eternal-products');
  assert.equal(form.get('api_key'), '123456789012345');
  assert.match(String(form.get('signature')), /^[a-f0-9]{40}$/);
  assert.ok(form.get('file'), 'the image itself is sent');
  assert.ok(form.get('timestamp'));
});

test('a Cloudinary failure answers 503 UPLOAD_FAILED and stores nothing', async () => {
  setCloud();
  const realFetch = global.fetch;
  global.fetch = async (url, init) => {
    if (!String(url).startsWith('https://api.cloudinary.com')) return realFetch(url, init);
    return { ok: false, status: 500, text: async () => 'boom' };
  };
  try {
    const { status, body } = await upload('fails.png');
    assert.equal(status, 503);
    assert.equal(body.error, 'UPLOAD_FAILED');
    assert.match(body.message, /storage is unavailable/i);
  } finally {
    global.fetch = realFetch;
  }
});

test('product images may be our local paths or our Cloudinary URLs, and nothing else', async () => {
  Category.exists = async () => ({ _id: CAT });
  Product.create = async (doc) => doc;
  const ok = await call('POST', '/api/products', productBody([CLOUD_URL]));
  assert.equal(ok.status, 201);
  const local = await call('POST', '/api/products', productBody(['/uploads/placeholders/oil-bottle.svg']));
  assert.equal(local.status, 201);
  for (const bad of ['https://evil.example/x.png', 'https://res.cloudinary.com/other.example/x.png', 'https://res.cloudinary.com/demo/image/upload/a.svg']) {
    const r = await call('POST', '/api/products', productBody([bad]));
    assert.equal(r.status, 400, bad);
    assert.equal(r.body.error, 'VALIDATION_ERROR');
  }
});

test('deleting a product asks Cloudinary to remove its image and never fails when that call fails', async () => {
  setCloud();
  const seen = [];
  const realFetch = global.fetch;
  global.fetch = async (url, init) => {
    if (!String(url).startsWith('https://api.cloudinary.com')) return realFetch(url, init);
    seen.push({ url: String(url), form: init.body });
    return { ok: true, status: 200, json: async () => ({ result: 'ok' }) };
  };
  Product.findByIdAndDelete = async () => ({ images: [CLOUD_URL, '/uploads/placeholders/oil-bottle.svg'] });
  try {
    const r = await call('DELETE', `/api/products/${ID}`);
    assert.equal(r.status, 200);
  } finally {
    global.fetch = realFetch;
  }
  assert.equal(seen.length, 1, 'one remote delete, and no call for the placeholder');
  assert.equal(seen[0].url, 'https://api.cloudinary.com/v1_1/demo/image/destroy');
  assert.equal(seen[0].form.get('public_id'), 'eternal-products/photo');
  assert.match(String(seen[0].form.get('signature')), /^[a-f0-9]{40}$/);

  // A network failure while cleaning up must not break the delete.
  const realFetch2 = global.fetch;
  global.fetch = async (url, init) => {
    if (!String(url).startsWith('https://api.cloudinary.com')) return realFetch2(url, init);
    throw new Error('network down');
  };
  Product.findByIdAndDelete = async () => ({ images: [CLOUD_URL] });
  try {
    const r = await call('DELETE', `/api/products/${ID}`);
    assert.equal(r.status, 200);
  } finally {
    global.fetch = realFetch2;
  }
});

test('the production CSP allows Cloudinary images next to self and data:', () => {
  assert.ok(cspDirectives.imgSrc.includes('https://res.cloudinary.com'));
  assert.ok(cspDirectives.imgSrc.includes("'self'"));
  assert.ok(cspDirectives.imgSrc.includes('data:'));
});

test('the running production app really sends that CSP header', () => {
  const script = `
    const app = require('./app');
    const srv = app.listen(0, async () => {
      const res = await fetch('http://127.0.0.1:' + srv.address().port + '/api/health');
      console.log(res.headers.get('content-security-policy') || 'NONE');
      srv.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000);
  `;
  const out = execFileSync(process.execPath, ['-e', script], {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      MONGO_URI: 'mongodb://x/x',
      JWT_SECRET: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6',
      PUBLIC_URL: 'https://eternal.example.test',
      WHATSAPP_NUMBER: '201055789555',
      CLIENT_ORIGIN: '',
    },
  });
  assert.match(out, /img-src 'self' data: https:\/\/res\.cloudinary\.com/);
});
