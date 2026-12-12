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
    res.set('Content-Type', doc.contentType || 'application/octet-stream');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(doc.data);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
