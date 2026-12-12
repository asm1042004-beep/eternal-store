const router = require('express').Router();
const Admin = require('../models/Admin');
const validate = require('../middleware/validate');
const { login } = require('../utils/schemas');
const { loginLimiter } = require('../middleware/rateLimit');
const { setAuthCookie, clearAuthCookie, requireAdmin } = require('../middleware/auth');

const bcrypt = require('bcryptjs');
// Real hash computed at startup so unknown emails cost the same time as wrong passwords.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

router.post('/login', loginLimiter, validate(login), async (req, res, next) => {
  try {
    const admin = await Admin.findOne({ email: req.body.email }).select('+passwordHash');
    const ok = await bcrypt.compare(req.body.password, admin ? admin.passwordHash : DUMMY_HASH);
    if (!admin || !ok) return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Wrong email or password' });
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
