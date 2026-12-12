const router = require('express').Router();
const mongoose = require('mongoose');
const Media = require('../models/Media');

// Public, immutable: the id never changes, so browsers and the CDN in front may keep it for a year.
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).end();
    // Not .lean(): the driver hands back a BSON Binary there, which is not a Buffer and would be
    // stringified on the way out. A hydrated document gives us the real Buffer.
    const doc = await Media.findById(id).select('+data');
    if (!doc) return res.status(404).end();
    const data = doc.data;
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data.buffer ?? data.value ?? data);
    // res.end, not res.send: send() appends "; charset=utf-8" to the type for non-Buffer bodies, and
    // browsers refuse an image served under nosniff with a charset parameter.
    res.set('Content-Type', doc.contentType || 'application/octet-stream');
    res.set('Content-Length', String(buf.length));
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.end(buf);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
