const router = require('express').Router();
const Admin = require('../models/Admin');
const validate = require('../middleware/validate');
const { login } = require('../utils/schemas');
const { loginLimiter } = require('../middleware/rateLimit');
const { setAuthCookie, clearAuthCookie, requireAdmin } = require('../middleware/auth');

const bcrypt = require('bcryptjs');
// Real hash computed at startup so unknown emails cost the same time as wrong passwords.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

// The IP limiter stops one machine guessing. This stops many machines guessing at one account:
// ten wrong passwords for the same address lock that address out for fifteen minutes, whatever the IP.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 10;
const LOCK_MS = 15 * 60 * 1000;
const fails = new Map(); // email -> { count, first, until }

const accountKey = (email) => String(email || '').trim().toLowerCase();

function lockedMinutes(email) {
  const key = accountKey(email);
  const rec = fails.get(key);
  if (!rec) return 0;
  if (rec.until) {
    if (rec.until > Date.now()) return Math.ceil((rec.until - Date.now()) / 60000);
    fails.delete(key);
    return 0;
  }
  if (Date.now() - rec.first > WINDOW_MS) fails.delete(key);
  return 0;
}

function recordFailure(email) {
  const key = accountKey(email);
  const now = Date.now();
  const rec = fails.get(key) || { count: 0, first: now, until: 0 };
  if (now - rec.first > WINDOW_MS) { rec.count = 0; rec.first = now; }
  rec.count += 1;
  if (rec.count >= MAX_FAILS) rec.until = now + LOCK_MS;
  fails.set(key, rec);
  // A bounded map: a flood of made-up addresses must not grow it without limit.
  if (fails.size > 5000) {
    for (const [k, v] of fails) if (!v.until && now - v.first > WINDOW_MS) fails.delete(k);
    if (fails.size > 5000) fails.clear();
  }
}

router.post('/login', loginLimiter, validate(login), async (req, res, next) => {
  try {
    const wait = lockedMinutes(req.body.email);
    if (wait) {
      return res.status(429).json({
        error: 'ACCOUNT_LOCKED',
        message: `Too many wrong passwords for this account. Try again in ${wait} minute${wait === 1 ? '' : 's'}.`,
      });
    }
    const admin = await Admin.findOne({ email: req.body.email }).select('+passwordHash');
    const ok = await bcrypt.compare(req.body.password, admin ? admin.passwordHash : DUMMY_HASH);
    if (!admin || !ok) {
      recordFailure(req.body.email);
      return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Wrong email or password' });
    }
    fails.delete(accountKey(req.body.email));
    setAuthCookie(res, admin._id);
    res.json({ admin: { email: admin.email } });
  } catch (e) {
    next(e);
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAdmin, (req, res) => res.json({ admin: { email: req.admin.email } }));

module.exports = router;
