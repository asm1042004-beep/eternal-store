// Optional Cloudinary storage for product images (free tier friendly hosts have an ephemeral disk).
// Enabled only when CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are all set;
// otherwise the caller keeps writing to server/uploads/products/ exactly as before.
// Uses the Cloudinary REST API directly with Node's built-in fetch, so there is no extra dependency.
const crypto = require('crypto');

const FOLDER = 'eternal-products';
const CLOUDINARY_URL_RE = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//;

const settings = () => ({
  cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
  apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
});

const isEnabled = () => {
  const { cloudName, apiKey, apiSecret } = settings();
  return Boolean(cloudName && apiKey && apiSecret);
};

const isCloudinaryUrl = (url) => typeof url === 'string' && CLOUDINARY_URL_RE.test(url);

// Cloudinary signs the request parameters (sorted, joined) with the API secret.
const sign = (params, secret) =>
  crypto.createHash('sha1')
    .update(Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&') + secret)
    .digest('hex');

const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

// Upload one already-validated image buffer. Returns the https URL to store in the product.
async function uploadImage(buffer, ext) {
  const { cloudName, apiKey, apiSecret } = settings();
  if (!isEnabled()) throw new Error('Cloudinary is not configured');
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder: FOLDER, timestamp };
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: MIME[ext] || 'application/octet-stream' }), `image.${ext}`);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', FOLDER);
  form.append('signature', sign(params, apiSecret));

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: form });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Cloudinary upload failed (${res.status})${detail ? `: ${detail.slice(0, 200)}` : ''}`);
  }
  const data = await res.json().catch(() => ({}));
  if (!data.secure_url) throw new Error('Cloudinary upload returned no secure_url');
  return data.secure_url;
}

// "…/image/upload/v1712/eternal-products/abc.png" -> "eternal-products/abc"
function publicIdFromUrl(url) {
  const match = String(url).match(/\/image\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-z0-9]+)?$/i);
  return match ? match[1] : null;
}

// Best-effort remote delete: returns false instead of throwing, so a failed cleanup never breaks a save.
async function deleteImageByUrl(url) {
  if (!isEnabled() || !isCloudinaryUrl(url)) return false;
  const publicId = publicIdFromUrl(url);
  if (!publicId) return false;
  const { cloudName, apiKey, apiSecret } = settings();
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp };
  const form = new FormData();
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('public_id', publicId);
  form.append('signature', sign(params, apiSecret));
  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, { method: 'POST', body: form });
    return res.ok;
  } catch (e) {
    console.warn(`[uploads] Cloudinary delete failed for ${url}: ${e.message}`);
    return false;
  }
}

module.exports = { isEnabled, isCloudinaryUrl, uploadImage, deleteImageByUrl, publicIdFromUrl, FOLDER };
