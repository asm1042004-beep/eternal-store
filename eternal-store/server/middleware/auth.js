const jwt = require('jsonwebtoken');
const env = require('../config/env');
const Admin = require('../models/Admin');

const COOKIE = 'eternal_admin';

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: 'lax',
  path: '/',
  maxAge: env.jwtExpiresHours * 3600 * 1000,
});

function setAuthCookie(res, adminId) {
  const token = jwt.sign({ sub: String(adminId) }, env.jwtSecret, {
    expiresIn: `${env.jwtExpiresHours}h`,
    algorithm: 'HS256',
  });
  res.cookie(COOKIE, token, cookieOptions());
}

function clearAuthCookie(res) {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE, opts);
}

async function requireAdmin(req, res, next) {
  try {
    const token = req.cookies && req.cookies[COOKIE];
    if (!token) return res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Login required' });
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    const admin = await Admin.findById(payload.sub).select('email');
    if (!admin) return res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Login required' });
    req.admin = admin;
    next();
  } catch {
    res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Login required' });
  }
}

module.exports = { setAuthCookie, clearAuthCookie, requireAdmin };
