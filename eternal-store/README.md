# Eternal — natural oils & cosmetics storefront

A bilingual (Arabic RTL by default, English LTR) storefront for **Eternal**, an Egyptian attar house.
Visitors browse products, build a cart, and send the order on **WhatsApp**. There is no online payment.
Prices are in **EGP**. One admin manages categories, products and images.

**Stack:** React (Vite) + Tailwind · Node.js + Express · MongoDB (Mongoose)

```
eternal-store/
├── server/                 Express API, models, auth, uploads, OG tags, seed
│   ├── config/             env, db connection, CSP
│   ├── models/             Admin, Category, Product
│   ├── middleware/         auth, validation, upload, rate limits, errors
│   ├── routes/             auth, categories, products, uploads
│   ├── utils/              ogRenderer (share tags), zod schemas, slugify, Cloudinary adapter
│   ├── seed/               seed.js, resetAdmin.js, catalog data, placeholder art
│   ├── uploads/            product images (placeholders/ is seeded, products/ is runtime)
│   └── test/               API tests (no database or network needed)
└── client/                 React app
    └── src/                api, context, components, pages (+ pages/admin), locales, tests
```

## Requirements

- Node.js 18 or newer (developed on 22)
- MongoDB 5+ (local install or an Atlas connection string)

## Setup

```bash
npm run install:all                 # installs server + client dependencies
cp server/.env.example server/.env  # then edit it (see below)
npm run seed                        # creates the admin, 4 categories and 14 products
```

### Environment (`server/.env`)

`.env.example` documents every variable with safe placeholder values. `server/.env` is git-ignored; never commit it.

| Variable | Required | Meaning |
|---|---|---|
| `MONGO_URI` | always | MongoDB 5+ connection string, e.g. `mongodb://127.0.0.1:27017/eternal` or an Atlas URI. |
| `JWT_SECRET` | always | Signs the admin cookie. At least 32 random characters. Generate one: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. Changing it signs every admin out. |
| `WHATSAPP_NUMBER` | always | Digits only, international format, no `+`. Egypt: `20` + number without the leading `0` (01055789537 becomes `201055789537`). The cart sends orders here. |
| `PUBLIC_URL` | production | Public https address of the site, no trailing slash. Absolute Open Graph URLs and images are built from it. Defaults to `http://localhost:<PORT>` locally. |
| `NODE_ENV` | production | `production` turns on secure cookies, CSP, proxy trust and the startup checks below. |
| `PORT` | no | Default `5000`. |
| `JWT_EXPIRES_HOURS` | no | Admin session length. Default `8`. |
| `STOREFRONT_ORIGIN` | static host | https origin of the storefront when it is served from its own static host, no trailing slash. It is the only extra origin allowed to call the API with cookies. Leave unset when the storefront is served by the API app itself. |
| `VITE_API_BASE` | client build | Build-time variable for the client: the API's https URL, no trailing slash, when the storefront is hosted separately (`render.yaml` sets it on the static site). Unset means same-origin requests. |
| `CLIENT_ORIGIN` | dev only | Origin allowed to call the API with cookies (the Vite dev server). Default `http://localhost:5173`; in production the storefront is served by the same app, so it can be left out. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | for seeding | Credentials of the single admin. Password: 10+ characters, not an example value. Read only by `npm run seed` and `npm run admin:reset`. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | optional | When all three are set, product images are uploaded to Cloudinary (folder `eternal-products`) and only their https URL is stored. Leave all three empty to keep images on local disk. See *Image storage* below. |

**Production startup checks.** With `NODE_ENV=production` the server refuses to start (exit code 1, with a message saying what to set) when:

- `JWT_SECRET` is missing, shorter than 32 characters, a placeholder such as the one in `.env.example`, or a patterned string like `aaaa…`;
- `PUBLIC_URL` is missing or still a localhost address, because every shared product link would carry a broken preview URL;
- `WHATSAPP_NUMBER` is missing or not 10–15 digits, because the shop could not receive a single order.

In development the same problems only print a warning, so local work and the test suites run unchanged. A non-https `PUBLIC_URL`, a localhost `CLIENT_ORIGIN` or a placeholder `ADMIN_PASSWORD` print a warning in production rather than blocking startup.

## Run in development

Two terminals:

```bash
npm run server   # API on http://localhost:5000
npm run client   # storefront on http://localhost:5173 (proxies /api and /uploads to the API)
```

Storefront: `http://localhost:5173` · Admin: `http://localhost:5173/admin`

## Build and run in production

```bash
npm run build    # builds client/dist
NODE_ENV=production npm start
```

Express then serves the API, the uploaded images **and** the built client on one port. Product links
(`/product/<slug>`) are rendered with a proper `<title>`, description and Open Graph tags so shared links
show a preview.

### Going live checklist

1. **Environment:** copy `server/.env.example` to `server/.env` on the host and set `NODE_ENV=production`, a real `MONGO_URI`, a fresh `JWT_SECRET` (the server refuses to start otherwise), the real `PUBLIC_URL` (for example `https://eternal.example.com`) and `WHATSAPP_NUMBER`. Leave `CLIENT_ORIGIN` out unless a separate dev client calls the API.
2. **HTTPS:** put the app behind HTTPS (a host-provided certificate, or nginx/Caddy in front). The admin cookie is `Secure` in production, so the panel only works over https. Forward `X-Forwarded-*`; the app already trusts one proxy hop (`trust proxy 1`) for rate limiting.
3. **Database:** a MongoDB 5+ instance (Atlas or the host's add-on). Run `npm run seed` once, then `npm run admin:reset` whenever the admin password must change.
4. **Media:** either keep `server/uploads/products/` on a persistent disk, or configure Cloudinary so images are stored remotely (required on hosts with an ephemeral filesystem).
5. **Build:** run `npm run build` on the host (or in the build step) so `client/dist` exists; without it the server logs a warning and serves only the API.
6. **Process:** run `npm start` under a process manager (systemd, pm2, Docker restart policy) so it restarts on crash or reboot. The server handles `SIGTERM` by finishing requests and closing the database.
7. **Health check:** point the host's health check at `GET /api/health` (returns `{ "ok": true }`).
8. **First check:** open the storefront, add something to the cart and press *Order via WhatsApp*, then sign in at `/admin` and save a product.

### Backups and restore

Two things hold all the state: the database and the uploaded images.

```bash
# database
mongodump --uri "$MONGO_URI" --archive=eternal-$(date +%F).gz --gzip
# media
 tar czf eternal-uploads-$(date +%F).tar.gz -C server/uploads products

# restore
mongorestore --uri "$MONGO_URI" --archive=eternal-YYYY-MM-DD.gz --gzip
tar xzf eternal-uploads-YYYY-MM-DD.tar.gz -C server/uploads
```

Back up the two together and keep them in step: image paths are stored in the database, so restoring one
without the other leaves products pointing at missing files. A daily database dump plus a media archive after
catalogue changes is enough for a shop of this size.

### Image storage

Product images go to one of two places, decided by the environment:

- **Local disk (default).** `server/uploads/products/`, served from `/uploads/...`. Needs a persistent volume.
- **Cloudinary.** Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` and every
  validated upload is sent to Cloudinary in the folder `eternal-products`; the product stores the returned
  `https://res.cloudinary.com/...` URL. This is what you want on any host whose disk is wiped on restart
  (Render free, Heroku, most free PaaS).

Both paths pass the same checks first (MIME, magic-byte signature, 5 MB per image, 8 per product). Removing
an image — or deleting a product — removes the local file or asks Cloudinary to delete its copy; a failed
remote delete is logged and never blocks the save. The production CSP allows images from
`res.cloudinary.com`, `'self'` and `data:`.

If the upload to Cloudinary fails, the admin sees `503 UPLOAD_FAILED` and nothing is stored.

## Free Deployment Guide (GitHub + MongoDB Atlas + Render + Cloudinary)

The whole shop runs on free tiers: the site on Render Free, the database on MongoDB Atlas M0, product photos
on Cloudinary Free. `render.yaml` in the repo root describes the service.

**1. GitHub.** Push the repository (`.env` is git-ignored; nothing secret is committed).

```bash
git init && git add . && git commit -m "Eternal store"
git remote add origin git@github.com:<you>/eternal-store.git && git push -u origin main
```

**2. MongoDB Atlas (M0).** Create a free cluster, a database user, and allow access from `0.0.0.0/0`
(Render's IPs are not fixed on the free plan). Copy the SRV string and add the database name:
`mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/eternal`.

**3. Cloudinary (free).** From the dashboard copy *Cloud name*, *API Key* and *API Secret*. Without these,
uploaded photos are written to Render's disk and disappear on the next restart or deploy.

**4. Render.** *New → Web Service*, connect the repository, plan **Free**. Render reads `render.yaml`, or set it
by hand:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |

`npm start` runs `NODE_ENV=production` Express on `process.env.PORT`. Dependencies for both packages are
installed by the root `postinstall` (`npm run install:all`), and `npm run build` produces `client/dist`, which
the server serves itself.

**5. Environment variables** in the Render dashboard:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | generated by `render.yaml`, or a fresh 32+ character random string |
| `MONGO_URI` | the Atlas SRV string |
| `PUBLIC_URL` | the service URL Render gives you, e.g. `https://eternal-store.onrender.com` (no trailing slash) |
| `WHATSAPP_NUMBER` | digits only, e.g. `201055789537` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | the admin account to create |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from step 3 |

Do not set `CLIENT_ORIGIN`: in production the storefront is served by the same app. The server refuses to
start (and Render shows the reason in the log) if `JWT_SECRET`, `PUBLIC_URL` or `WHATSAPP_NUMBER` is missing
or still a localhost/placeholder value.

**6. Seed once.** In the Render dashboard open *Shell* and run `npm run seed`. It creates the admin, the four
categories and the 14 products. `npm run admin:reset` changes the admin password later without touching the
catalog.

**7. Check.** Open the site, add a product to the cart, press *Order via WhatsApp*, then sign in at `/admin`
and save a product.

### What bites on the free tiers

- **Cold starts.** A Render free instance sleeps after about 15 minutes without traffic; the next request waits
  30–60 seconds while it boots. Visitors and the admin will see a slow first page, not an error. A free uptime
  pinger that hits `/api/health` every 10 minutes keeps it awake (allowed, but it uses the free instance hours).
- **Ephemeral disk.** Anything written to `server/uploads/products/` is lost on every deploy or restart. That is
  why Cloudinary should be configured before photos are uploaded in production; with it, the disk only holds
  the seed placeholders that ship in the repo.
- **Atlas M0 limits.** 512 MB of storage and a shared CPU. Plenty for this catalog; the connection string must
  include a database name, and the cluster pauses after long inactivity (the first query after that is slower).
- **Cloudinary free.** 25 credits a month (roughly 25 GB of delivery). Our 5 MB per-image limit is well under
  their 10 MB upload cap, and images are served from their CDN, which also keeps Render's bandwidth low.
- **Single instance.** The app keeps no state outside MongoDB and the image store, so one instance is fine, but
  the login rate limit is per IP in memory and resets when the service restarts.

## Seed data

`npm run seed` is safe to repeat: it creates the admin only if none exists and adds only missing
categories/products, so it never overwrites your edits.

- `npm run seed -- --reset` wipes admins, products and categories, then reseeds everything.
- `npm run admin:reset` replaces the admin credentials from `.env` without touching the catalog (use it if you forget the password). It signs out any open admin session, because the account is recreated.

The catalog comes from the Eternal price sheets (11 oils with 30/60 ml options, 5 camel milk creams, 1 AMRITA hair blend, 1 body scrub with 2 types).
Descriptions are draft cosmetic copy, and products use consistent placeholder art until you upload real photographs in Admin.
Ingredient lists are filled in only where the sheets name the ingredient. Where one is missing the product page says so.

### Shop order

The shop grid opens in the order in `server/config/shelfOrder.js`, not in creation order. Every product
photo is shot on the same backdrop, so two bottles with the same label colour look like the same product
when they sit side by side; the list alternates label colour and category so neighbours always differ.
A product missing from the list (one added from the admin panel) follows the listed ones, newest first.
When the catalogue changes, re-cut the list. `sort=newest`, `best`, `price-asc` and `price-desc` still work
through the shop's sort menu and the API.

## Admin panel

Open `/admin` and sign in with the seeded account. There is no public registration; the admin exists only because of the seed script.

- **Products:** create, edit, delete (with confirmation); toggle *Featured*, *Best seller* and *In stock* straight from the list. Out-of-stock products cannot be added to the cart.
- **Sizes and prices:** each product has 1–6 size/price options (for example 30 ml and 60 ml). Products with no size on the sheet can leave size empty.
- **Images:** JPEG, PNG or WebP, 5 MB each, up to 8 per product. Types are checked in the browser and again on the server by file signature (not just the file name or reported type). The first image is the main one.
- **Categories:** create, edit, reorder shelves. A category that still has products **cannot be deleted** (the server answers `409 CATEGORY_NOT_EMPTY`).
- Sessions last 8 hours; an expired session returns you to the login page.

## How ordering works

1. The cart lives in the browser (`localStorage`): product id, size option, size name, quantity, and the price the shopper last saw.
2. **Order via WhatsApp** first calls `POST /api/products/validate-cart`.
   - Out-of-stock items block the order, and a size the admin removed stays visible with a note.
   - A product deleted from the shop is dropped from the cart automatically, with a notice, instead of blocking the order.
   - If any price changed, the new price is shown and the order is **not** sent until the shopper presses the button again.
   - Otherwise WhatsApp opens with a prefilled message (items, sizes, quantities, unit and line prices, total), in the active language.

## API summary

Public: `GET /api/products` (`search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`), `GET /api/products/:slugOrId`, `GET /api/products/:slugOrId/related`, `POST /api/products/validate-cart`, `GET /api/categories`, `GET /api/config`, `GET /api/health`.
Auth: `POST /api/auth/login` (rate limited), `POST /api/auth/logout`, `GET /api/auth/me`.
Admin (cookie required): `POST/PUT/DELETE /api/products`, `PATCH /api/products/:id/flags`, `POST/PUT/DELETE /api/categories`, `POST /api/uploads`.

## Security notes

- Passwords are hashed with bcrypt (cost 12). The session is a JWT in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production); the token is never readable by page scripts.
- Login is limited to 8 failed attempts per 15 minutes per IP, and responses do not reveal whether the email exists.
- All input is validated with zod on the server (and mirrored in the browser). Product image paths must be our own `/uploads/...` files or our own `https://res.cloudinary.com/...` URLs.
- Uploaded files are re-validated by signature, renamed randomly, and never executed. SVG uploads are not accepted.
- Helmet headers and a restrictive CSP are on in production (`script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, images from `'self'`, `data:` and `res.cloudinary.com`, fonts only from Google Fonts); `/admin` is `noindex`.
- In production the server refuses to start with a weak or placeholder `JWT_SECRET`, a localhost `PUBLIC_URL` or a missing/invalid `WHATSAPP_NUMBER` (see Environment above).
- Error responses keep their `{ error, message }` shape. Unexpected failures return a generic `SERVER_ERROR` with status 500 and never a stack trace, driver message or internal path; the detail goes to the server log only.
- `/api` responses are sent with `Cache-Control: no-store`, so a proxy or browser cannot serve one shopper's prices or session answer to another.
- JSON bodies are capped at 100 kB and uploads at 5 MB per image, 8 images per product.

## Tests

```bash
npm test             # server (API, auth, uploads + Cloudinary adapter, CSP, OG, delete guard) + client (storefront, cart, admin)
```

The server tests stub the database and the network, so they run anywhere without credentials. A full run
against a real MongoDB is the final check: seed, then click through storefront, cart and admin once. The
Cloudinary path is covered with a stubbed API (request shape, failure handling, remote cleanup); a real
upload needs real credentials.

## Known limitations

- Stock is a simple in/out switch per product, not a quantity.
- The shop price filter and sort use each product's lowest size price.
- Images uploaded in the admin form but never saved with a product stay in `server/uploads/products/` (or on Cloudinary); delete stray files occasionally.
- On hosts with an ephemeral disk (Render free and similar) product images must go to Cloudinary, or they are lost on the next restart.
- One admin account only. Use `npm run admin:reset` to change its credentials.
- If a size option is deleted in the admin, a cart holding that exact option falls back to the option with the same size name; a cart line saved before the size was stored in the cart (older version) can only fall back when the product has a single size.
- On some mobile browsers the WhatsApp window may be blocked after the price check; the cart then shows a link to open it.
