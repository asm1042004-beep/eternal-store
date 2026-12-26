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
    // Audit trail for every admin write: who changed what, when. It goes to the platform log, which
    // is the only place an operator can see it after the fact.
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.on('finish', () => {
        console.log(
          JSON.stringify({
            at: new Date().toISOString(),
            admin: admin.email,
            method: req.method,
            path: req.originalUrl,
            status: res.statusCode,
          })
        );
      });
    }
    next();
  } catch {
    res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Login required' });
  }
}

module.exports = { setAuthCookie, clearAuthCookie, requireAdmin };
