const router = require('express').Router();
const validate = require('../middleware/validate');
const S = require('../utils/schemas');
const { requireAdmin } = require('../middleware/auth');
const { GOVERNORATES, ZONE_LABELS, listGovernorates, readRates, saveRates } = require('../config/shipping');

router.use(requireAdmin);

// The delivery rate table: every governorate the shop delivers to, grouped by zone, with the fee the
// brand set (or null when it is still open).
const table = (rates) => ({
  rates,
  governorates: listGovernorates(rates),
  zones: Object.entries(ZONE_LABELS).map(([slug, names]) => ({ slug, ...names })),
  total: GOVERNORATES.length,
  priced: GOVERNORATES.filter((g) => rates[g.slug] != null).length,
});

router.get('/shipping', async (req, res, next) => {
  try {
    res.json(table(await readRates()));
  } catch (e) {
    next(e);
  }
});

// Save the whole table. A blank field means "no rate yet" and is stored as absent, never as 0.
router.put('/shipping', validate(S.shippingRates), async (req, res, next) => {
  try {
    const incoming = req.body.rates || {};
    const cleaned = {};
    Object.entries(incoming).forEach(([slug, fee]) => {
      if (fee == null || fee === '') return;
      cleaned[slug] = fee;
    });
    const saved = await saveRates(cleaned);
    res.json(table(saved));
  } catch (e) {
    next(e);
  }
});

module.exports = router;
