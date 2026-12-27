// The one place a cart line is turned into a price. The cart preview and the order both call this,
// so what a shopper sees in the cart is what the order records and what WhatsApp receives.
const normSize = (s) => String(s || '').trim().toLowerCase();

// Find the size option a cart line means. Normally the id matches. If the admin re-created the
// product's options (older data) or removed that size, fall back to the size the cart remembers, and
// for a single-size product to its only option.
function resolveOption(product, item) {
  const byId = product.options.find((o) => String(o._id) === String(item.optionId));
  if (byId) return byId;
  if (item.size || item.label) {
    const byVariant = product.options.find((o) => normSize(o.size) === normSize(item.size) && normSize(o.label) === normSize(item.label));
    if (byVariant) return byVariant;
    const bySize = product.options.find((o) => normSize(o.size) === normSize(item.size) && !o.label);
    if (bySize) return bySize;
  }
  if (product.options.length === 1) return product.options[0];
  return null;
}

// items: [{ productId, optionId, qty, size }] as validated by the schema.
// productsById: Map<string, product lean doc>
// -> { items: [{ ...line, available, reason?, slug, image, nameAr, nameEn, size, label, priceEGP, lineTotal }],
//      total, allAvailable, missing: [{ productId, optionId }] }
// A line whose product no longer exists is dropped: it comes back in `missing` so the cart can forget it
// instead of showing a line nobody can buy. A product that exists but lost the chosen size stays a line
// with reason NOT_FOUND, because there is still something to tell the shopper about it.
function priceCart(items, productsById) {
  let total = 0;
  const missing = [];
  const lines = [];
  for (const it of items) {
    const p = productsById.get(String(it.productId));
    if (!p) {
      missing.push({ productId: it.productId, optionId: it.optionId });
      continue;
    }
    const opt = resolveOption(p, it);
    if (!opt) {
      lines.push({ ...it, available: false, reason: 'NOT_FOUND' });
      continue;
    }
    const info = {
      slug: p.slug,
      image: opt.image || (p.images && p.images[0]) || '',
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      size: opt.size || '',
      label: opt.label || '',
      priceEGP: opt.priceEGP,
      inStock: p.inStock,
    };
    if (!p.inStock) {
      lines.push({ ...it, ...info, available: false, reason: 'OUT_OF_STOCK' });
      continue;
    }
    const lineTotal = opt.priceEGP * it.qty;
    total += lineTotal;
    lines.push({ ...it, ...info, available: true, lineTotal });
  }
  return { items: lines, total, allAvailable: lines.every((i) => i.available), missing };
}

module.exports = { resolveOption, priceCart, normSize };
