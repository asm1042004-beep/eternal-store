const mongoose = require('mongoose');

// A line as it was priced and recorded at the moment the order was placed. Names, size and prices are
// copied in on purpose: editing a product later must never rewrite an order the shop already has.
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    optionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    slug: { type: String, trim: true, maxlength: 90, default: '' },
    image: { type: String, trim: true, maxlength: 300, default: '' },
    nameAr: { type: String, trim: true, maxlength: 140, required: true },
    nameEn: { type: String, trim: true, maxlength: 140, default: '' },
    size: { type: String, trim: true, maxlength: 20, default: '' },
    label: { type: String, trim: true, maxlength: 40, default: '' },
    unitPriceEGP: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1, max: 50 },
    lineTotalEGP: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 80, required: true },
    phone: { type: String, trim: true, maxlength: 20, required: true }, // 01xxxxxxxxx, already normalized
    phone2: { type: String, trim: true, maxlength: 20, default: '' }, // optional second delivery number
    governorate: { type: String, trim: true, maxlength: 40, required: true }, // slug from config/shipping.js
    governorateAr: { type: String, trim: true, maxlength: 60, default: '' },
    governorateEn: { type: String, trim: true, maxlength: 60, default: '' },
    address: { type: String, trim: true, maxlength: 300, required: true },
    notes: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { _id: false }
);

// The shop's working states. "new" is what the storefront creates; the rest are set by the admin.
const STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const orderSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true }, // ET-261226-8F3K
    customer: { type: customerSchema, required: true },
    items: {
      type: [orderItemSchema],
      validate: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= 50, 'An order needs 1 to 50 lines'],
    },
    subtotalEGP: { type: Number, required: true, min: 0 },
    // null when the brand has not set a rate for that governorate yet: the order is still taken and
    // the shipping is settled when the shop confirms. totalEGP is then the subtotal alone.
    shippingEGP: { type: Number, default: null, min: 0 },
    shippingPending: { type: Boolean, default: false },
    totalEGP: { type: Number, required: true, min: 0 },
    status: { type: String, enum: STATUSES, default: 'new', index: true },
    lang: { type: String, enum: ['ar', 'en'], default: 'ar' }, // the language the order was placed in
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
module.exports.STATUSES = STATUSES;
