const router = require('express').Router();
const Order = require('../models/Order');
const validate = require('../middleware/validate');
const S = require('../utils/schemas');
const { requireAdmin } = require('../middleware/auth');

router.use(requireAdmin);

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Orders the shop has received, newest first. `q` looks in the order code, the customer's name and phone.
router.get('/', validate(S.orderQuery, 'query'), async (req, res, next) => {
  try {
    const q = req.validatedQuery;
    const filter = {};
    if (q.status !== 'all') filter.status = q.status;
    if (q.q) {
      const rx = new RegExp(esc(q.q), 'i');
      filter.$or = [{ code: rx }, { 'customer.name': rx }, { 'customer.phone': rx }];
    }
    const [orders, total, counts] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      Order.countDocuments(filter),
      Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    ]);
    const byStatus = { new: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
    counts.forEach((c) => { byStatus[c._id] = c.n; });
    res.json({
      orders: orders.map((o) => ({
        _id: o._id,
        code: o.code,
        status: o.status,
        createdAt: o.createdAt,
        customer: { name: o.customer.name, phone: o.customer.phone, governorate: o.customer.governorate, governorateAr: o.customer.governorateAr, governorateEn: o.customer.governorateEn },
        itemCount: o.items.reduce((s, i) => s + i.qty, 0),
        totalEGP: o.totalEGP,
      })),
      total,
      page: q.page,
      pages: Math.ceil(total / q.limit),
      counts: { ...byStatus, all: Object.values(byStatus).reduce((a, b) => a + b, 0) },
    });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid id' });
    const order = await Order.findById(req.params.id).lean();
    if (!order) return res.status(404).json({ error: 'NOT_FOUND', message: 'Order not found' });
    res.json({ order });
  } catch (e) {
    next(e);
  }
});

// Removing an order is permanent and only ever done by hand from the admin panel (a test order, a
// duplicate, a cancellation the shop does not want to keep). The panel asks before calling this.
router.delete('/:id', async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid id' });
    const order = await Order.findByIdAndDelete(req.params.id).lean();
    if (!order) return res.status(404).json({ error: 'NOT_FOUND', message: 'Order not found' });
    res.json({ ok: true, code: order.code });
  } catch (e) {
    next(e);
  }
});

router.patch('/:id/status', validate(S.orderStatus), async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid id' });
    const order = await Order.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status } }, { new: true }).lean();
    if (!order) return res.status(404).json({ error: 'NOT_FOUND', message: 'Order not found' });
    res.json({ order });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
