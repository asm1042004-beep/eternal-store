const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');
const env = require('./config/env');
const { cspDirectives } = require('./config/csp');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/error');
const { renderProductPage, renderDefaultPage } = require('./utils/ogRenderer');

const app = express();
app.disable('x-powered-by');
if (env.isProd) app.set('trust proxy', 1); // correct client IP for rate limiting behind a proxy

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // lets the Vite dev client load /uploads images
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: env.isProd ? { useDefaults: true, directives: cspDirectives } : false,
  })
);
// The dev client runs on another origin; in production the storefront is served by this same app.
// The storefront may be served from its own static host (Render Static Site), which keeps the page
// instant while the API service wakes up. Only these origins may call the API with cookies.
const allowedOrigins = [env.clientOrigin, env.storefrontOrigin].filter(Boolean);
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// API answers are personal to the request (session, live prices): never let a proxy or browser cache them.
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d', index: false, dotfiles: 'ignore' }));

app.use('/media', require('./routes/media'));

app.get('/api/health', (req, res) => res.json({ ok: true }));
// Keep the admin panel and the API out of search engines.
app.get('/robots.txt', (req, res) =>
  res.type('text/plain').send('User-agent: *\nDisallow: /admin\nDisallow: /api\nAllow: /\n')
);
app.get('/api/config', (req, res) =>
  res.json({
    whatsappNumber: env.whatsappNumber,
    currency: 'EGP',
  })
);

app.use('/api', apiLimiter);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/admin/orders', require('./routes/adminOrders'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/admin/media', require('./routes/adminMedia'));
app.use('/api/admin/settings', require('./routes/adminSettings'));
app.use('/api', notFound);

// Share-friendly HTML (title, description, Open Graph). Uses the built client when present.
app.get('/product/:slug', async (req, res, next) => {
  try {
    const { status, html } = await renderProductPage(req.params.slug);
    res.status(status).type('html').send(html);
  } catch (e) {
    next(e);
  }
});

// Admin pages must never be indexed.
app.use('/admin', (req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); });

const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  // SPA fallback for page routes only; missing files under /uploads or /assets stay real 404s.
  app.use((req, res, next) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || /^\/(uploads|assets)\//.test(req.path)) return next();
    res.type('html').send(renderDefaultPage(req.path));
  });
} else if (env.isProd) {
  console.warn('[app] client/dist is missing, so only the API is served. Run `npm run build` before starting in production.');
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
