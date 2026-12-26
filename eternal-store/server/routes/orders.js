const crypto = require('crypto');
const router = require('express').Router();
const Product = require('../models/Product');
const Order = require('../models/Order');
const validate = require('../middleware/validate');
const S = require('../utils/schemas');
const { priceCart } = require('../utils/cartLines');
const { findGovernorate, shippingFee, listGovernorates } = require('../config/shipping');
const { orderLimiter } = require('../middleware/rateLimit');

// ET-261226-8F3K: readable over the phone and unique. Crockford-ish alphabet, no vowels, no 0/O/1/I.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const codeBody = (n) => Array.from({ length: n }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
const datePart = (d = new Date()) => [String(d.getFullYear()).slice(2), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('');
const newCode = () => `ET-${datePart()}-${codeBody(4)}`;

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
  shippingEGP: o.shippingEGP,
  totalEGP: o.totalEGP,
});

router.get('/governorates', (req, res) => res.json({ governorates: listGovernorates(), currency: 'EGP' }));

// Place an order. Prices and stock are re-read here, never taken from the client, and the delivery fee
// comes from the governorate table. A changed cart comes back as 409 so the shopper can see it first.
router.post('/', orderLimiter, validate(S.orderCreate), async (req, res, next) => {
  try {
    const { items, customer, lang } = req.body;
    const ids = [...new Set(items.map((i) => i.productId))];
    const products = await Product.find({ _id: { $in: ids } }).lean();
    const priced = priceCart(items, new Map(products.map((p) => [String(p._id), p])));

    if (!priced.allAvailable) {
      return res.status(409).json({
        error: 'CART_CHANGED',
        message: 'Some items in the cart are no longer available at the same price',
        items: priced.items,
      });
    }

    const gov = findGovernorate(customer.governorate);
    const shippingEGP = shippingFee(customer.governorate);
    if (!gov || shippingEGP == null) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: [{ path: 'customer.governorate', message: 'Unknown governorate' }],
      });
    }

    const subtotalEGP = priced.total;
    const payload = {
      customer: {
        name: customer.name,
        phone: customer.phone,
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
      totalEGP: subtotalEGP + shippingEGP,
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
