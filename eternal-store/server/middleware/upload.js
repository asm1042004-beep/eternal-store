const multer = require('multer');
const sharp = require('sharp');
const Media = require('../models/Media');

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB per uploaded file
const MAX_FILES = 8;
const MAX_WIDTH = Number(process.env.IMAGE_MAX_WIDTH) || 1400; // stored width, never upscaled
const QUALITY = Number(process.env.IMAGE_QUALITY) || 80;

// Files are held in memory, verified by real signature (not the client-sent MIME), then compressed.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: MAX_FILES },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return cb(null, true);
    const err = new Error('Only JPEG, PNG or WebP images are allowed');
    err.status = 400;
    err.code = 'INVALID_FILE_TYPE';
    cb(err);
  },
});

function detectType(buf) {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

// One compressed WebP per upload: bounded width, metadata stripped, small enough to serve fast.
async function compress(buffer) {
  const out = await sharp(buffer, { failOn: 'error' })
    .rotate() // honour EXIF orientation, then drop the metadata
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: QUALITY, effort: 4 })
    .toBuffer({ resolveWithObject: true });
  return { data: out.data, contentType: 'image/webp', width: out.info.width, height: out.info.height };
}

async function saveImages(req, res, next) {
  try {
    const files = req.files || [];
    if (!files.length) {
      return res.status(400).json({ error: 'NO_FILES', message: 'Attach at least one image in field "images"' });
    }
    if (files.some((f) => !detectType(f.buffer))) {
      return res.status(400).json({ error: 'INVALID_FILE_TYPE', message: 'File content is not a valid JPEG, PNG or WebP image' });
    }
    const urls = [];
    for (const f of files) {
      const img = await compress(f.buffer);
      const doc = await Media.create({ ...img, byteSize: img.data.length });
      urls.push(`/media/${doc._id}`);
    }
    req.savedImages = urls;
    next();
  } catch (e) {
    if (e && /unsupported image format|Input buffer/i.test(e.message || '')) {
      const err = new Error('That file could not be read as an image. Try a JPEG or PNG.');
      err.status = 400;
      err.code = 'INVALID_IMAGE';
      err.expose = true;
      return next(err);
    }
    console.error(`[uploads] storing the image failed: ${e.message}`);
    const err = new Error('Image storage is unavailable right now. Try again in a moment.');
    err.status = 503;
    err.code = 'UPLOAD_FAILED';
    err.expose = true;
    return next(err);
  }
}

module.exports = { uploadImages: upload.array('images', MAX_FILES), saveImages, MAX_BYTES };
