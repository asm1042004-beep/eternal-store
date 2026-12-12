const router = require('express').Router();
const Category = require('../models/Category');
const Product = require('../models/Product');
const validate = require('../middleware/validate');
const { category: categorySchema } = require('../utils/schemas');
const { requireAdmin } = require('../middleware/auth');

const isId = (v) => /^[a-f\d]{24}$/i.test(v);

router.get('/', async (req, res, next) => {
  try {
    const [cats, counts] = await Promise.all([
      Category.find().sort({ order: 1, createdAt: 1 }).lean(),
      Product.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }]),
    ]);
    const map = new Map(counts.map((c) => [String(c._id), c.n]));
    res.json({ categories: cats.map((c) => ({ ...c, productCount: map.get(String(c._id)) || 0 })) });
  } catch (e) {
    next(e);
  }
});

router.post('/', requireAdmin, validate(categorySchema), async (req, res, next) => {
  try {
    const cat = await Category.create(req.body);
    res.status(201).json({ category: cat });
  } catch (e) {
    next(e);
  }
});

router.put('/:id', requireAdmin, validate(categorySchema), async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid id' });
    const cat = await Category.findById(req.params.id);
    if (!cat) return res.status(404).json({ error: 'NOT_FOUND', message: 'Category not found' });
    cat.set(req.body);
    await cat.save();
    res.json({ category: cat });
  } catch (e) {
    next(e);
  }
});

// 409 CATEGORY_NOT_EMPTY if any product belongs to it (enforced in the model hook).
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid id' });
    const cat = await Category.findById(req.params.id);
    if (!cat) return res.status(404).json({ error: 'NOT_FOUND', message: 'Category not found' });
    await cat.deleteOne();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
