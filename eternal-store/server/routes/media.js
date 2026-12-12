const router = require('express').Router();
const mongoose = require('mongoose');
const Media = require('../models/Media');

// Public, immutable: the id never changes, so browsers and the CDN in front may keep it for a year.
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).end();
    const doc = await Media.findById(id).select('+data').lean();
    if (!doc) return res.status(404).end();
    // res.end, not res.send: send() appends "; charset=utf-8" to the type, and browsers refuse an
    // image served under nosniff with a charset parameter.
    res.set('Content-Type', doc.contentType || 'application/octet-stream');
    res.set('Content-Length', String(doc.data.length));
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.end(doc.data);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
