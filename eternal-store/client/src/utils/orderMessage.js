// The message the shop receives on WhatsApp. It is built from the order the server recorded, so the
// text and the admin panel can never tell different stories.
//
// items: priced lines from the server ({ nameAr, nameEn, size, label, qty, unitPriceEGP, lineTotalEGP })
// customer: { name, phone, governorateAr, governorateEn, address, notes }
// s: already-translated strings for the active language.
const money = (n, cur) => `${n} ${cur}`;

export function buildOrderMessage({ lang, code, items, subtotalEGP, shippingEGP, totalEGP, customer, s }) {
  const ar = lang === 'ar';
  const cur = s.currency || 'EGP';
  const money = (n) => `${n} ${cur}`;
  const name = (i) => (ar ? i.nameAr : i.nameEn) || i.nameAr;
  const gov = ar ? customer.governorateAr : customer.governorateEn;

  const lines = items.map((i, n) => {
    const variant = [i.label, i.size].filter(Boolean).join(' · ');
    const unit = i.unitPriceEGP ?? i.priceEGP;
    const lineTotal = i.lineTotalEGP ?? unit * i.qty;
    return `${n + 1}. ${name(i)}${variant ? ` (${variant})` : ''}\n   ${i.qty} × ${money(unit)} = ${money(lineTotal)}`;
  });

  const details = [
    `${s.name}: ${customer.name}`,
    `${s.phone}: ${customer.phone}`,
    customer.phone2 ? `${s.phone2 || s.phone}: ${customer.phone2}` : '',
    `${s.governorate}: ${gov}`,
    `${s.address}: ${customer.address}`,
    customer.notes ? `${s.notes}: ${customer.notes}` : '',
  ].filter(Boolean);

  return [
    s.hello.replace('{code}', code),
    '',
    ...lines,
    '',
    `${s.subtotal}: ${money(subtotalEGP)}`,
    shippingEGP == null
      ? `${s.shipping.replace('{gov}', gov)}: ${s.shippingTbd}`
      : `${s.shipping.replace('{gov}', gov)}: ${money(shippingEGP)}`,
    // The label itself says what the number is, so nobody reads a subtotal as a final total.
    shippingEGP == null
      ? `${s.totalBeforeShipping || s.total}: ${money(totalEGP)}`
      : `${s.total}: ${money(totalEGP)} (${s.shippingIncluded})`,
    '',
    ...details,
    '',
    s.bye,
  ].join('\n');
}

// A short question about one product, used by the "ask on WhatsApp" buttons.
export function buildProductQuestion({ lang, name, template }) {
  return template.replace('{name}', name);
}
