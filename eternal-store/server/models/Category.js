const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    nameAr: { type: String, required: true, trim: true, maxlength: 80 },
    nameEn: { type: String, required: true, trim: true, maxlength: 80 },
    descriptionAr: { type: String, trim: true, maxlength: 400, default: '' },
    descriptionEn: { type: String, trim: true, maxlength: 400, default: '' },
    order: { type: Number, default: 0 }, // shelf order on the storefront
  },
  { timestamps: true }
);

// Delete protection lives in the model so no route can bypass it.
categorySchema.pre('deleteOne', { document: true, query: false }, async function () {
  const count = await mongoose.model('Product').countDocuments({ category: this._id });
  if (count > 0) {
    const err = new Error(`Category has ${count} product(s). Move or delete them first.`);
    err.status = 409;
    err.code = 'CATEGORY_NOT_EMPTY';
    throw err;
  }
});

module.exports = mongoose.model('Category', categorySchema);
