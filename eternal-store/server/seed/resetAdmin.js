// Usage: set ADMIN_EMAIL and ADMIN_PASSWORD in .env, then `npm run admin:reset`.
// Replaces the single admin account's credentials. Does not touch products or categories.
const mongoose = require('mongoose');
const env = require('../config/env');
const Admin = require('../models/Admin');

(async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Set a valid ADMIN_EMAIL in .env');
  if (password.length < 10 || /^(change-this-password-now|replace-with)/i.test(password)) throw new Error('Set ADMIN_PASSWORD in .env (10+ characters, not an example value)');
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 });
  await Admin.deleteMany({});
  await Admin.create({ email, passwordHash: await Admin.hashPassword(password) });
  console.log(`Admin credentials replaced: ${email}`);
  await mongoose.disconnect();
})().catch((e) => { console.error('Failed:', e.message); process.exit(1); });
