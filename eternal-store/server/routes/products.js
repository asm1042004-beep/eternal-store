const router = require('express').Router();
const fs = require('fs/promises');
const path = require('path');
const Product = require('../models/Product');
const Category = require('../models/Category');
const validate = require('../middleware/validate');
const S = require('../utils/schemas');
const { requireAdmin } = require('../middleware/auth');
const Media = require('../models/Media');

const { priceCart } = require('../utils/cartLines');
const SHELF_ORDER = require('../config/shelfOrder');
const isId = (v) => /^[a-f\d]{24}$/i.test(v);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SORTS = {
  newest: { createdAt: -1 },
  'price-asc': { minPriceEGP: 1, _id: 1 },
  'price-desc': { minPriceEGP: -1, _id: 1 },
  best: { isBestSeller: -1, isFeatured: -1, createdAt: -1 },
};

// Default shelf order: a curated list (config/shelfOrder.js), applied in memory over the filtered set
// because it is not a database field. The shop holds a few dozen products, so the cap below only
// guards against a filter that would pull an unbounded result.
const SHELF_MAX = 500;
const shelfRank = new Map(SHELF_ORDER.map((slug, i) => [slug, i]));
const rank = (slug) => (shelfRank.has(slug) ? shelfRank.get(slug) : SHELF_ORDER.length);

// Remove images we stored when they are no longer referenced: the /media/<id> rows in the database.
// Placeholders and any other URL are never touched, and a failed delete is logged, never thrown.
const MEDIA_URL = /^\/media\/([a-f\d]{24})$/i;
async function removeImages(urls = []) {
  const ids = (urls || []).map((u) => (MEDIA_URL.exec(String(u)) || [])[1]).filter(Boolean);
  if (!ids.length) return;
  await Media.deleteMany({ _id: { $in: ids } }).catch((e) => console.error(`[media] delete failed: ${e.message}`));
}

async function assertCategory(id, res) {
  if (await Category.exists({ _id: id })) return true;
  res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Category does not exist', details: [{ path: 'category', message: 'Unknown category' }] });
  return false;
}

// ---- Public ----
router.get('/', validate(S.productQuery, 'query'), async (req, res, next) => {
  try {
    const q = req.validatedQuery;
    const filter = {};
    if (q.search) {
      const rx = new RegExp(esc(q.search), 'i');
      filter.$or = ['nameAr', 'nameEn', 'mainIngredientAr', 'mainIngredientEn'].map((f) => ({ [f]: rx }));
    }
    if (q.category) {
      const cat = await Category.findOne({ slug: q.category }).select('_id');
      if (!cat) return res.json({ products: [], total: 0, page: q.page, pages: 0 });
      filter.category = cat._id;
    }
    if (q.minPrice != null || q.maxPrice != null) {
      filter.minPriceEGP = {};
      if (q.minPrice != null) filter.minPriceEGP.$gte = q.minPrice;
      if (q.maxPrice != null) filter.minPriceEGP.$lte = q.maxPrice;
    }
    if (q.featured) filter.isFeatured = q.featured === 'true';
    if (q.bestSeller) filter.isBestSeller = q.bestSeller === 'true';

    if (q.sort === 'shelf') {
      const all = await Product.find(filter).populate('category', 'slug nameAr nameEn').sort({ createdAt: -1 }).limit(SHELF_MAX).lean();
      all.sort((a, b) => rank(a.slug) - rank(b.slug)); // stable: products off the list keep newest first
      const start = (q.page - 1) * q.limit;
      const total = await Product.countDocuments(filter);
      return res.json({ products: all.slice(start, start + q.limit), total, page: q.page, pages: Math.ceil(total / q.limit) });
    }

    const [products, total] = await Promise.all([
      Product.find(filter).populate('category', 'slug nameAr nameEn').sort(SORTS[q.sort]).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ products, total, page: q.page, pages: Math.ceil(total / q.limit) });
  } catch (e) {
    next(e);
  }
});

// Re-check prices and stock before building the WhatsApp message (used by the cart and by the order).
// The same function prices the cart preview and the order itself, so the two can never disagree.
router.post('/validate-cart', validate(S.cartCheck), async (req, res, next) => {
  try {
    const ids = [...new Set(req.body.items.map((i) => i.productId))];
    const products = await Product.find({ _id: { $in: ids } }).lean();
    const priced = priceCart(req.body.items, new Map(products.map((p) => [String(p._id), p])));
    res.json(priced);
  } catch (e) {
    next(e);
  }
});

router.get('/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const product = await Product.findOne(isId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() })
      .populate('category', 'slug nameAr nameEn')
      .lean();
    if (!product) return res.status(404).json({ error: 'NOT_FOUND', message: 'Product not found' });
    res.json({ product });
  } catch (e) {
    next(e);
  }
});

router.get('/:idOrSlug/related', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const base = await Product.findOne(isId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() }).select('category').lean();
    if (!base) return res.status(404).json({ error: 'NOT_FOUND', message: 'Product not found' });
    let related = await Product.find({ category: base.category, _id: { $ne: base._id } }).populate('category', 'slug nameAr nameEn').sort({ isBestSeller: -1, createdAt: -1 }).limit(4).lean();
    if (related.length < 4) {
      const have = [base._id, ...related.map((r) => r._id)];
      const more = await Product.find({ _id: { $nin: have } }).populate('category', 'slug nameAr nameEn').sort({ isBestSeller: -1 }).limit(4 - related.length).lean();
      related = related.concat(more);
    }
    res.json({ products: related });
  } catch (e) {
    next(e);
  }
});

// ---- Admin ----
router.post('/', requireAdmin, validate(S.product), async (req, res, next) => {
  try {
    if (!(await assertCategory(req.body.category, res))) return;
    // A new product always gets fresh option ids; ids sent by a client are ignored.
    const options = req.body.options.map(({ _id, ...o }) => o);
    const p = await Product.create({ ...req.body, options });
    res.status(201).json({ product: p });
  } catch (e) {
    next(e);
  }
});

router.put('/:id', requireAdmin, validate(S.product), async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid id' });
    if (!(await assertCategory(req.body.category, res))) return;
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ error: 'NOT_FOUND', message: 'Product not found' });
    const before = p.images.slice();
    // Keep the _id of every option that already belongs to this product: carts reference them.
    // Options the admin added in this save get a fresh id; ids that are not this product's are dropped.
    const { options = [], ...rest } = req.body;
    const owned = new Set((p.options || []).map((o) => String(o._id)));
    const kept = options.map(({ _id, ...o }) => (owned.has(String(_id)) ? { _id, ...o } : o));
    p.set({ benefitsAr: [], benefitsEn: [], images: [], ...rest, options: kept });
    await p.save();
    await removeImages(before.filter((u) => !p.images.includes(u)));
    res.json({ product: p });
  } catch (e) {
    next(e);
  }
});

// Quick toggles: featured / best seller / in stock
router.patch('/:id/flags', requireAdmin, validate(S.productPatchFlags), async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid id' });
    const p = await Product.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!p) return res.status(404).json({ error: 'NOT_FOUND', message: 'Product not found' });
    res.json({ product: p });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid id' });
    const p = await Product.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ error: 'NOT_FOUND', message: 'Product not found' });
    await removeImages(p.images);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
