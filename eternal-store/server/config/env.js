// Loads server/.env and validates the configuration.
// Development stays forgiving (warnings); production refuses to start with a configuration that would
// expose the admin panel, break shared links or leave the shop unable to receive orders.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });

const isProd = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 5000;

const fail = (message) => {
  console.error(`\n[config] ${message}\n`);
  process.exit(1);
};
const warn = (message) => console.warn(`[config] warning: ${message}`);

// ---- always required -------------------------------------------------------
const required = ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) fail(`Missing required env vars: ${missing.join(', ')} (see .env.example)`);

// ---- JWT secret ------------------------------------------------------------
const jwtSecret = process.env.JWT_SECRET || '';
const PLACEHOLDER_SECRETS = [/change[-_ ]?me/i, /replace[-_ ]?(me|with)/i, /^(secret|password|pass|jwt[-_]?secret|your[-_]?secret|my[-_]?secret|test|example|placeholder|dev|development|production)$/i];
const looksLikePlaceholder = PLACEHOLDER_SECRETS.some((rx) => rx.test(jwtSecret));
const tooFewChars = new Set(jwtSecret).size < 8; // "aaaa…", "abcabc…" and other patterned secrets
const weakSecret = jwtSecret.length < 32 || looksLikePlaceholder || tooFewChars;
if (isProd && weakSecret) {
  fail(
    'JWT_SECRET is missing, too short, repeated or a placeholder. Production needs a random secret of at least 32 characters.\n' +
      'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"'
  );
}
if (!isProd && (jwtSecret.length < 32 || looksLikePlaceholder)) {
  warn('JWT_SECRET is short or a placeholder. That is fine for local work; production refuses to start with it.');
}

// ---- public URL (Open Graph tags, absolute links) --------------------------
const rawPublicUrl = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const isLocalUrl = (u) => /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i.test(u);
if (isProd) {
  if (!rawPublicUrl) {
    fail('PUBLIC_URL is required in production: the public https address of the site, e.g. https://eternal.example.com (no trailing slash). Shared product links and their previews are built from it.');
  }
  if (isLocalUrl(rawPublicUrl)) {
    fail(`PUBLIC_URL is set to ${rawPublicUrl}, which only works on the server itself. Set it to the real https address, e.g. https://eternal.example.com (no trailing slash).`);
  }
  if (!/^https:\/\//i.test(rawPublicUrl)) {
    warn('PUBLIC_URL is not https. Shared links will not preview correctly and the admin cookie is Secure, so the panel only works over https.');
  }
}
const publicUrl = rawPublicUrl || `http://localhost:${port}`;

// ---- WhatsApp number (the only way an order reaches the shop) --------------
const whatsappNumber = (process.env.WHATSAPP_NUMBER || '').replace(/\D/g, '');
const whatsappLooksValid = /^\d{10,15}$/.test(whatsappNumber);
if (isProd && !whatsappLooksValid) {
  fail('WHATSAPP_NUMBER must be set in production: digits only, international format without + (Egypt: 20 + the number without the leading 0). It is the only way an order reaches the shop.');
}
if (!isProd && !whatsappLooksValid) {
  warn('WHATSAPP_NUMBER is missing or not 10-15 digits, so the cart cannot send an order.');
}

// ---- session length --------------------------------------------------------
const jwtExpiresHours = Number(process.env.JWT_EXPIRES_HOURS) || 8;
if (process.env.JWT_EXPIRES_HOURS && (!Number.isFinite(Number(process.env.JWT_EXPIRES_HOURS)) || jwtExpiresHours < 1 || jwtExpiresHours > 720)) {
  warn(`JWT_EXPIRES_HOURS=${process.env.JWT_EXPIRES_HOURS} is not a sensible number of hours; using ${jwtExpiresHours}.`);
}

// ---- browser origin allowed to call the API with cookies -------------------
// Only the Vite dev server needs this; in production the client is served by this same app.
const clientOrigin = (process.env.CLIENT_ORIGIN || (isProd ? publicUrl : 'http://localhost:5173')).replace(/\/$/, '');
if (isProd && isLocalUrl(clientOrigin) && clientOrigin !== publicUrl) {
  warn(`CLIENT_ORIGIN=${clientOrigin} is a local address. In production the storefront is served from PUBLIC_URL, so CLIENT_ORIGIN can be removed.`);
}

// ---- admin credentials (read by the seed scripts only) ---------------------
const adminPassword = process.env.ADMIN_PASSWORD || '';
if (isProd) {
  if (!adminPassword) warn('ADMIN_PASSWORD is not set, so `npm run seed` will refuse to create the admin account.');
  else if (adminPassword.length < 10 || adminPassword === 'change-this-password-now') {
    warn('ADMIN_PASSWORD is the example value or shorter than 10 characters, so `npm run seed` will refuse it. Set a real password before seeding.');
  }
}

// ---- optional Cloudinary image storage -------------------------------------
// All three set: product images are uploaded to Cloudinary and only their https URL is stored.
// None set: images stay on local disk under server/uploads/products/ (the default).
const cloudinary = {
  cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
  apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
};
const cloudinaryValues = [cloudinary.cloudName, cloudinary.apiKey, cloudinary.apiSecret];
const cloudinaryConfigured = cloudinaryValues.every(Boolean);
if (!cloudinaryConfigured && cloudinaryValues.some(Boolean)) {
  warn('Cloudinary is only partly configured (needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET). Images will stay on local disk.');
}
if (cloudinaryConfigured && isProd) {
  console.log('[config] Cloudinary image storage enabled (folder eternal-products).');
}

module.exports = {
  isProd,
  port,
  mongoUri: process.env.MONGO_URI,
  jwtSecret,
  jwtExpiresHours,
  clientOrigin,
  publicUrl,
  whatsappNumber,
  cloudinary,
  cloudinaryConfigured,
};
