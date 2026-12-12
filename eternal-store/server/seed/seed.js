// Usage:  npm run seed            -> creates the admin (if none) and any missing categories/products
//         npm run seed -- --reset -> wipes admins, products and categories, then reseeds everything
const mongoose = require('mongoose');
const env = require('../config/env');
const Admin = require('../models/Admin');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { categories, buildProducts } = require('./data');
const writePlaceholders = require('./placeholders');

async function main() {
  const reset = process.argv.includes('--reset');
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Set a valid ADMIN_EMAIL in .env');
  // Reject the example values from .env.example as well as anything too short.
  if (password.length < 10 || /^(change-this-password-now|replace-with)/i.test(password)) {
    throw new Error('Set ADMIN_PASSWORD in .env (at least 10 characters, not the example value)');
  }

  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 });
  writePlaceholders();

  if (reset) {
    await Promise.all([Admin.deleteMany({}), Product.deleteMany({}), Category.deleteMany({})]);
    console.log('Reset: cleared admins, products, categories');
  }

  if ((await Admin.countDocuments()) === 0) {
    await Admin.create({ email, passwordHash: await Admin.hashPassword(password) });
    console.log(`Admin created: ${email}`);
  } else {
    console.log('Admin already exists, left unchanged (use --reset to recreate)');
  }

  const catBySlug = {};
  for (const c of categories) {
    let doc = await Category.findOne({ slug: c.slug });
    if (!doc) { doc = await Category.create(c); console.log(`Category added: ${c.slug}`); }
    catBySlug[c.slug] = doc;
  }

  let added = 0;
  for (const { cat, image, ...p } of buildProducts()) {
    if (await Product.exists({ slug: p.slug })) continue;
    await Product.create({ ...p, category: catBySlug[cat]._id, images: [`/uploads/placeholders/${image}`] });
    added++;
  }
  console.log(`Products added: ${added} (total ${await Product.countDocuments()})`);
  await mongoose.disconnect();
}

main().catch((e) => { console.error('Seed failed:', e.message); process.exit(1); });
