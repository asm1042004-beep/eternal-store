const multer = require('multer');
const path = require('path');
const fs = require('fs/promises');
const crypto = require('crypto');
const cloudinary = require('../utils/cloudinary');

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB per image
const MAX_FILES = 8;
const DIR = path.join(__dirname, '..', 'uploads', 'products');

// Files are held in memory, verified by real signature (not the client-sent MIME), then written.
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

async function saveImages(req, res, next) {
  try {
    const files = req.files || [];
    if (!files.length) {
      return res.status(400).json({ error: 'NO_FILES', message: 'Attach at least one image in field "images"' });
    }
    const typed = files.map((f) => ({ f, ext: detectType(f.buffer) }));
    if (typed.some((t) => !t.ext)) {
      return res.status(400).json({ error: 'INVALID_FILE_TYPE', message: 'File content is not a valid JPEG, PNG or WebP image' });
    }
    // Cloud storage when it is configured (free hosts lose their disk on restart), local disk otherwise.
    if (cloudinary.isEnabled()) {
      try {
        req.savedImages = await Promise.all(typed.map(({ f, ext }) => cloudinary.uploadImage(f.buffer, ext)));
      } catch (e) {
        console.error(`[uploads] Cloudinary upload failed: ${e.message}`);
        const err = new Error('Image storage is unavailable right now. Try again in a moment.');
        err.status = 503;
        err.code = 'UPLOAD_FAILED';
        err.expose = true;
        return next(err);
      }
      return next();
    }
    await fs.mkdir(DIR, { recursive: true });
    const urls = [];
    for (const { f, ext } of typed) {
      const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
      await fs.writeFile(path.join(DIR, name), f.buffer);
      urls.push(`/uploads/products/${name}`);
    }
    req.savedImages = urls;
    next();
  } catch (e) {
    next(e);
  }
}

module.exports = { uploadImages: upload.array('images', MAX_FILES), saveImages, MAX_BYTES, UPLOAD_DIR: DIR };
