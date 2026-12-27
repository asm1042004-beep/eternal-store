const crypto = require('crypto');
const router = require('express').Router();
const Product = require('../models/Product');
const Order = require('../models/Order');
const validate = require('../middleware/validate');
const S = require('../utils/schemas');
const { priceCart } = require('../utils/cartLines');
const { findGovernorate, feeFor, listGovernorates, readRates } = require('../config/shipping');
const { orderLimiter } = require('../middleware/rateLimit');

const { newCode } = require('../utils/orderCode');

// What the storefront gets back: enough to show the receipt and to build the WhatsApp message.
const forClient = (o) => ({
  code: o.code,
  status: o.status,
  createdAt: o.createdAt,
  customer: o.customer,
  items: o.items.map((i) => ({
    nameAr: i.nameAr,
    nameEn: i.nameEn,
    size: i.size,
    label: i.label,
    qty: i.qty,
    unitPriceEGP: i.unitPriceEGP,
    lineTotalEGP: i.lineTotalEGP,
  })),
  subtotalEGP: o.subtotalEGP,
  shippingEGP: o.shippingEGP ?? null,
  shippingPending: Boolean(o.shippingPending),
  totalEGP: o.totalEGP,
});

// feeEGP is null for a governorate the brand has not priced yet; the storefront says so instead of
// showing a number nobody confirmed.
router.get('/governorates', async (req, res, next) => {
  try {
    const rates = await readRates();
    res.json({ governorates: listGovernorates(rates), currency: 'EGP' });
  } catch (e) {
    next(e);
  }
});

// Place an order. Prices and stock are re-read here, never taken from the client, and the delivery fee
// comes from the governorate table. A changed cart comes back as 409 so the shopper can see it first.
router.post('/', orderLimiter, validate(S.orderCreate), async (req, res, next) => {
  try {
    const { items, customer, lang } = req.body;
    const ids = [...new Set(items.map((i) => i.productId))];
    const products = await Product.find({ _id: { $in: ids } }).lean();
    const priced = priceCart(items, new Map(products.map((p) => [String(p._id), p])));

    // A line whose product was deleted after the shopper added it is dropped by priceCart; the order
    // cannot be placed on the rest, because the shopper has not seen the new total.
    if (priced.missing.length) {
      return res.status(409).json({
        error: 'CART_CHANGED',
        message: 'Some items in the cart are no longer available at the same price',
        items: priced.items,
        missing: priced.missing,
      });
    }

    if (!priced.allAvailable) {
      return res.status(409).json({
        error: 'CART_CHANGED',
        message: 'Some items in the cart are no longer available at the same price',
        items: priced.items,
      });
    }

    const gov = findGovernorate(customer.governorate);
    if (!gov) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: [{ path: 'customer.governorate', message: 'Unknown governorate' }],
      });
    }

    // A governorate with no rate still takes an order: the shipping is left open and settled when the
    // shop confirms, so the customer is never quoted a fee the brand has not set.
    const rates = await readRates();
    const shippingEGP = feeFor(rates, gov.slug);
    const shippingPending = shippingEGP == null;

    const subtotalEGP = priced.total;
    const payload = {
      customer: {
        name: customer.name,
        phone: customer.phone,
        phone2: customer.phone2 || '',
        governorate: gov.slug,
        governorateAr: gov.nameAr,
        governorateEn: gov.nameEn,
        address: customer.address,
        notes: customer.notes || '',
      },
      items: priced.items.map((i) => ({
        product: i.productId,
        optionId: i.optionId,
        slug: i.slug,
        image: i.image,
        nameAr: i.nameAr,
        nameEn: i.nameEn,
        size: i.size,
        label: i.label,
        unitPriceEGP: i.priceEGP,
        qty: i.qty,
        lineTotalEGP: i.lineTotal,
      })),
      subtotalEGP,
      shippingEGP,
      shippingPending,
      totalEGP: subtotalEGP + (shippingPending ? 0 : shippingEGP),
      lang,
    };

    // A code collision is possible in theory, so try a few before giving up.
    let order;
    for (let attempt = 0; attempt < 5 && !order; attempt += 1) {
      try {
        order = await Order.create({ ...payload, code: newCode() });
      } catch (e) {
        if (e.code !== 11000 || attempt === 4) throw e;
      }
    }

    res.status(201).json({ order: forClient(order) });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
