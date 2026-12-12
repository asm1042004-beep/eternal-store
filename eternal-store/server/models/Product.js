const mongoose = require('mongoose');

const bilingual = (max, extra = {}) => ({ type: String, trim: true, maxlength: max, default: '', ...extra });

// One entry per size (oils: 30ml / 60ml) or a single entry for single-price items.
const optionSchema = new mongoose.Schema(
  {
    // Optional variant label ("عود", "جوز الهند") when the product is one item with several choices.
    label: { type: String, trim: true, maxlength: 40, default: '' },
    size: { type: String, trim: true, maxlength: 20, default: '' }, // "30ml", "125ml", or '' if unknown
    priceEGP: { type: Number, required: true, min: 1, max: 100000 },
    image: { type: String, trim: true, maxlength: 300, default: '' }, // optional per-variant photo
    // Optional per-variant copy: when set, the product page shows it instead of the product's own.
    descriptionAr: { type: String, trim: true, maxlength: 1200, default: '' },
    descriptionEn: { type: String, trim: true, maxlength: 1200, default: '' },
    benefitsAr: { type: [{ type: String, trim: true, maxlength: 160 }], default: [] },
    benefitsEn: { type: [{ type: String, trim: true, maxlength: 160 }], default: [] },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    nameAr: bilingual(120, { required: true }),
    nameEn: bilingual(120, { required: true }),
    descriptionAr: bilingual(1200),
    descriptionEn: bilingual(1200),
    // Apothecary label: name + main ingredient + size (size comes from options)
    mainIngredientAr: bilingual(80, { required: true }),
    mainIngredientEn: bilingual(80, { required: true }),
    ingredientsAr: bilingual(600),
    ingredientsEn: bilingual(600),
    benefitsAr: { type: [{ type: String, trim: true, maxlength: 160 }], default: [] },
    benefitsEn: { type: [{ type: String, trim: true, maxlength: 160 }], default: [] },
    howToUseAr: bilingual(800),
    howToUseEn: bilingual(800),
    tipAr: bilingual(300),
    tipEn: bilingual(300),
    options: {
      type: [optionSchema],
      validate: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= 6, 'A product needs 1 to 6 size/price options'],
    },
    minPriceEGP: { type: Number, index: true }, // derived, used for price filter/sort
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    images: { type: [{ type: String, trim: true, maxlength: 300 }], default: [] },
    isFeatured: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    inStock: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.pre('validate', function () {
  if (this.options && this.options.length) {
    this.minPriceEGP = Math.min(...this.options.map((o) => o.priceEGP));
  }
});

module.exports = mongoose.model('Product', productSchema);
