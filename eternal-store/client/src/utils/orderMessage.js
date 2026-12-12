// items: validated lines from the server ({ nameAr, nameEn, size, priceEGP, qty }).
// s: already-translated strings { hello, total, bye, currency } for the active language.
export function buildOrderMessage({ lang, items, s }) {
  const name = (i) => (lang === 'ar' ? i.nameAr : i.nameEn);
  const cur = s.currency;
  const lines = items.map(
    (i, n) => `${n + 1}. ${name(i)}${i.size ? ` (${i.size})` : ''}\n   ${i.qty} × ${i.priceEGP} ${cur} = ${i.qty * i.priceEGP} ${cur}`
  );
  const total = items.reduce((sum, i) => sum + i.qty * i.priceEGP, 0);
  return [s.hello, '', ...lines, '', `${s.total}: ${total} ${cur}`, '', s.bye].join('\n');
}
