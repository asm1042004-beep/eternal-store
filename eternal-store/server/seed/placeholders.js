// Flat, consistent placeholder art (no gradients). Replaced per product via Admin uploads.
const fs = require('fs');
const path = require('path');

const frame = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" role="img" aria-label="Eternal placeholder">
<rect width="600" height="750" fill="#F7F1E3"/>
<rect x="24" y="24" width="552" height="702" fill="none" stroke="#A8863A" stroke-width="1"/>
${inner}
<text x="300" y="690" text-anchor="middle" font-family="Cairo, sans-serif" font-size="22" letter-spacing="8" fill="#6B7A3A">ETERNAL</text>
</svg>`;

const label = (y) => `<rect x="215" y="${y}" width="170" height="130" fill="#E5D6B8" stroke="#3B4524" stroke-width="1.5"/>
<line x1="231" y1="${y + 40}" x2="369" y2="${y + 40}" stroke="#A8863A" stroke-width="1"/>
<line x1="231" y1="${y + 90}" x2="369" y2="${y + 90}" stroke="#A8863A" stroke-width="1"/>`;

const files = {
  'oil-bottle.svg': frame(`<rect x="270" y="150" width="60" height="50" fill="#F7F1E3" stroke="#3B4524" stroke-width="3"/>
<rect x="260" y="110" width="80" height="40" fill="#3B4524"/>
<path d="M270 200 L210 260 V560 H390 V260 L330 200 Z" fill="#6B7A3A" stroke="#3B4524" stroke-width="3"/>
${label(340)}`),
  'hair-bottle.svg': frame(`<rect x="262" y="130" width="76" height="40" fill="#3B4524"/>
<rect x="225" y="170" width="150" height="400" fill="#6B7A3A" stroke="#3B4524" stroke-width="3"/>
${label(340)}`),
  'cream-jar.svg': frame(`<rect x="180" y="300" width="240" height="60" fill="#3B4524"/>
<rect x="190" y="360" width="220" height="210" fill="#6B7A3A" stroke="#3B4524" stroke-width="3"/>
${label(390).replace(/height="130"/, 'height="150"')}`),
  'scrub-jar.svg': frame(`<rect x="170" y="280" width="260" height="70" fill="#3B4524"/>
<rect x="180" y="350" width="240" height="240" fill="#6B7A3A" stroke="#3B4524" stroke-width="3"/>
${label(405).replace(/height="130"/, 'height="150"')}`),
};

module.exports = function writePlaceholders() {
  const dir = path.join(__dirname, '..', 'uploads', 'placeholders');
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, svg] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), svg);
};
