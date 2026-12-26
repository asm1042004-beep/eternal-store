const { rateLimit } = require('express-rate-limit');

const json = (message) => (req, res) =>
  res.status(429).json({ error: 'RATE_LIMITED', message });

// Strict: 8 login attempts per 15 minutes per IP (successful logins don't count).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: json('Too many login attempts. Try again in 15 minutes.'),
});

// Loose limiter for the whole API.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: json('Too many requests. Slow down.'),
});

// Orders create a record the shop has to act on, so they are capped per IP as well.
// 12 orders per connection per 10 minutes is plenty for a shopper and stops a script. The env override
// exists so the test suite can place more than a dozen orders without tripping the limiter.
const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: Number(process.env.ORDER_RATE_LIMIT) || 12,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: json('Too many orders from this connection. Try again in a few minutes.'),
});

module.exports = { loginLimiter, apiLimiter, orderLimiter };
