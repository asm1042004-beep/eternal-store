const router = require('express').Router();
const { requireAdmin } = require('../middleware/auth');
const { uploadImages, saveImages } = require('../middleware/upload');

// multipart field name: "images" (up to 8 files, JPEG/PNG/WebP, 5 MB each). Returns URLs to put in product.images.
router.post('/', requireAdmin, uploadImages, saveImages, (req, res) => {
  res.status(201).json({ images: req.savedImages });
});

module.exports = router;
