// Delivery is cash-on-delivery and priced per governorate.
//
// The fees are NOT in this file. The brand sets them in the admin panel (الشحن), and the table ships
// EMPTY: a number nobody confirmed would read to a customer as a real quote. A governorate with no
// rate is shown as «يُحدَّد عند التأكيد» and its order is recorded with the shipping still open.
//
// Slugs are what the client sends back; the fee is always looked up here, never trusted from the client.
const Setting = require('../models/Setting');

const SETTING_KEY = 'shippingRates';

// Groups for the admin table only. They carry no price of their own.
const ZONE_LABELS = {
  cairo: { nameAr: 'القاهرة الكبرى', nameEn: 'Greater Cairo' },
  delta: { nameAr: 'الإسكندرية والدلتا والقناة', nameEn: 'Alexandria, Delta & Canal' },
  upper: { nameAr: 'الصعيد', nameEn: 'Upper Egypt' },
  remote: { nameAr: 'المحافظات الحدودية', nameEn: 'Frontier governorates' },
};

const GOVERNORATES = [
  { slug: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', zone: 'cairo' },
  { slug: 'giza', nameAr: 'الجيزة', nameEn: 'Giza', zone: 'cairo' },
  { slug: 'qalyubia', nameAr: 'القليوبية', nameEn: 'Qalyubia', zone: 'cairo' },
  { slug: 'alexandria', nameAr: 'الإسكندرية', nameEn: 'Alexandria', zone: 'delta' },
  { slug: 'sharqia', nameAr: 'الشرقية', nameEn: 'Sharqia', zone: 'delta' },
  { slug: 'dakahlia', nameAr: 'الدقهلية', nameEn: 'Dakahlia', zone: 'delta' },
  { slug: 'gharbia', nameAr: 'الغربية', nameEn: 'Gharbia', zone: 'delta' },
  { slug: 'monufia', nameAr: 'المنوفية', nameEn: 'Monufia', zone: 'delta' },
  { slug: 'beheira', nameAr: 'البحيرة', nameEn: 'Beheira', zone: 'delta' },
  { slug: 'kafr-el-sheikh', nameAr: 'كفر الشيخ', nameEn: 'Kafr El-Sheikh', zone: 'delta' },
  { slug: 'damietta', nameAr: 'دمياط', nameEn: 'Damietta', zone: 'delta' },
  { slug: 'port-said', nameAr: 'بورسعيد', nameEn: 'Port Said', zone: 'delta' },
  { slug: 'ismailia', nameAr: 'الإسماعيلية', nameEn: 'Ismailia', zone: 'delta' },
  { slug: 'suez', nameAr: 'السويس', nameEn: 'Suez', zone: 'delta' },
  { slug: 'fayoum', nameAr: 'الفيوم', nameEn: 'Fayoum', zone: 'upper' },
  { slug: 'beni-suef', nameAr: 'بني سويف', nameEn: 'Beni Suef', zone: 'upper' },
  { slug: 'minya', nameAr: 'المنيا', nameEn: 'Minya', zone: 'upper' },
  { slug: 'assiut', nameAr: 'أسيوط', nameEn: 'Assiut', zone: 'upper' },
  { slug: 'sohag', nameAr: 'سوهاج', nameEn: 'Sohag', zone: 'upper' },
  { slug: 'qena', nameAr: 'قنا', nameEn: 'Qena', zone: 'upper' },
  { slug: 'luxor', nameAr: 'الأقصر', nameEn: 'Luxor', zone: 'upper' },
  { slug: 'aswan', nameAr: 'أسوان', nameEn: 'Aswan', zone: 'upper' },
  { slug: 'matrouh', nameAr: 'مطروح', nameEn: 'Matrouh', zone: 'remote' },
  { slug: 'north-sinai', nameAr: 'شمال سيناء', nameEn: 'North Sinai', zone: 'remote' },
  { slug: 'south-sinai', nameAr: 'جنوب سيناء', nameEn: 'South Sinai', zone: 'remote' },
  { slug: 'red-sea', nameAr: 'البحر الأحمر', nameEn: 'Red Sea', zone: 'remote' },
  { slug: 'new-valley', nameAr: 'الوادي الجديد', nameEn: 'New Valley', zone: 'remote' },
];

const bySlug = new Map(GOVERNORATES.map((g) => [g.slug, g]));

const findGovernorate = (slug) => bySlug.get(String(slug || '')) || null;

// Keep only slugs we deliver to and fees that are real numbers. Anything else is dropped, so a bad
// admin payload can never put a nonsense price in front of a customer.
const cleanRates = (raw) => {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  Object.entries(raw).forEach(([slug, fee]) => {
    if (!bySlug.has(slug)) return;
    const n = typeof fee === 'string' ? Number(fee) : fee;
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 9999) return;
    out[slug] = Math.round(n);
  });
  return out;
};

// One small document, read on the order path. Cached briefly so a busy minute is not 200 identical
// queries; saving from the admin panel refreshes the cache immediately.
let cache = { at: 0, rates: {} };
const TTL_MS = 30_000;

const readRates = async () => {
  if (Date.now() - cache.at < TTL_MS) return cache.rates;
  let doc = null;
  try {
    doc = await Setting.findOne({ key: SETTING_KEY }).lean();
  } catch {
    // A settings read that fails must not price an order: treat it as "no rates set".
    doc = null;
  }
  cache = { at: Date.now(), rates: cleanRates(doc && doc.value) };
  return cache.rates;
};

const saveRates = async (raw) => {
  const rates = cleanRates(raw);
  await Setting.findOneAndUpdate({ key: SETTING_KEY }, { $set: { value: rates } }, { upsert: true });
  cache = { at: Date.now(), rates };
  return rates;
};

const clearCache = () => { cache = { at: 0, rates: {} }; };

// The list the storefront shows. feeEGP is null when the brand has not set that governorate yet.
const listGovernorates = (rates = {}) =>
  GOVERNORATES.map((g) => ({
    slug: g.slug,
    nameAr: g.nameAr,
    nameEn: g.nameEn,
    zone: g.zone,
    feeEGP: Number.isFinite(rates[g.slug]) ? rates[g.slug] : null,
  }));

// null means "no rate set", which the storefront shows as «يُحدَّد عند التأكيد».
const feeFor = (rates, slug) => {
  const v = rates && rates[String(slug || '')];
  return Number.isFinite(v) ? v : null;
};

module.exports = {
  SETTING_KEY,
  ZONE_LABELS,
  GOVERNORATES,
  findGovernorate,
  listGovernorates,
  feeFor,
  readRates,
  saveRates,
  clearCache,
  cleanRates,
};
