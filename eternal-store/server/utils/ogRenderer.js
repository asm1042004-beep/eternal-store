const fs = require('fs');
const path = require('path');
const env = require('../config/env');
const Product = require('../models/Product');

const INDEX = path.join(__dirname, '..', '..', 'client', 'dist', 'index.html');

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const FALLBACK = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Eternal</title></head><body><div id="root"></div></body></html>`;

function baseHtml() {
  try {
    return fs.readFileSync(INDEX, 'utf8');
  } catch {
    return FALLBACK; // client not built yet (development)
  }
}

function inject(html, { title, description, image, url }) {
  const tags = [
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Eternal">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:locale" content="ar_EG">`,
    `<meta property="og:locale:alternate" content="en_US">`,
    image ? `<meta property="og:image" content="${esc(image)}">` : '',
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
  ].join('\n    ');
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/i, '');
  return out.replace(/<\/head>/i, `    <title>${esc(title)}</title>\n    ${tags}\n  </head>`);
}

const abs = (p) => (p ? (/^https?:/.test(p) ? p : `${env.publicUrl}${p}`) : '');

// OG renderers can't read SVG placeholders, so they are skipped as share images.
const shareImage = (images = []) => abs(images.find((i) => !i.endsWith('.svg')) || '');

async function renderProductPage(slug) {
  const html = baseHtml();
  const p = await Product.findOne({ slug: String(slug).toLowerCase() }).lean();
  if (!p) return { status: 404, html: inject(html, { title: 'Eternal | غير موجود', description: 'Eternal — بيت عطارة مصري للزيوت الطبيعية ومنتجات العناية.', image: '', url: env.publicUrl }) };
  const from = p.minPriceEGP ? ` — من ${p.minPriceEGP} جنيه` : '';
  const desc = (p.descriptionAr || p.descriptionEn || `${p.nameAr} من Eternal`).replace(/\s+/g, ' ').slice(0, 155);
  return {
    status: 200,
    html: inject(html, {
      title: `${p.nameAr} | ${p.nameEn} — Eternal`,
      description: `${desc}${from}`.slice(0, 200),
      image: shareImage(p.images),
      url: `${env.publicUrl}/product/${p.slug}`,
    }),
  };
}

function renderDefaultPage(urlPath = '/') {
  return inject(baseHtml(), {
    title: 'Eternal — زيوت طبيعية ومنتجات عناية',
    description: 'Eternal بيت عطارة مصري: زيوت طبيعية وكريمات وتركيبات للعناية. اطلب مباشرة على واتساب.',
    image: '',
    url: `${env.publicUrl}${urlPath}`,
  });
}

module.exports = { renderProductPage, renderDefaultPage };
