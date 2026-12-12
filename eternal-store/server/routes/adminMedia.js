const router = require('express').Router();
const mongoose = require('mongoose');
const Media = require('../models/Media');
const Product = require('../models/Product');
const { requireAdmin } = require('../middleware/auth');

// Every media id a product actually uses: gallery photos and per-variant photos.
async function usedMediaIds() {
  const products = await Product.find({}).select('images options.image').lean();
  const used = new Set();
  const add = (url) => {
    const m = /^\/media\/([a-f0-9]{24})$/i.exec(String(url || ''));
    if (m) used.add(m[1].toLowerCase());
  };
  for (const p of products) {
    (p.images || []).forEach(add);
    (p.options || []).forEach((o) => add(o.image));
  }
  return used;
}

// The library: what is stored, how big, and whether a product still points at it.
router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const used = await usedMediaIds();
    const docs = await Media.find({}).select('contentType byteSize width height createdAt').sort({ createdAt: 1 }).lean();
    res.json({
      media: docs.map((d) => ({
        id: String(d._id),
        url: `/media/${d._id}`,
        contentType: d.contentType,
        byteSize: d.byteSize,
        width: d.width,
        height: d.height,
        createdAt: d.createdAt,
        used: used.has(String(d._id).toLowerCase()),
      })),
    });
  } catch (e) {
    next(e);
  }
});

// Only unreferenced images can go: a photo a product shows is never deleted by accident.
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'NOT_FOUND', message: 'No such image' });
    const used = await usedMediaIds();
    if (used.has(String(id).toLowerCase())) {
      return res.status(409).json({ error: 'MEDIA_IN_USE', message: 'That image is still used by a product.' });
    }
    const result = await Media.deleteOne({ _id: id });
    if (!result.deletedCount) return res.status(404).json({ error: 'NOT_FOUND', message: 'No such image' });
    res.json({ deleted: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
