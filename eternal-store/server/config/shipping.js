// Delivery is cash-on-delivery and priced by governorate, in four zones. Every order pays one fee,
// whatever its size. The storefront, the order total and the admin panel all read this file, so a
// rate change is one edit here and nothing else.
//
// ⚠️ THE FEES BELOW ARE THE BRAND'S DELIVERY RATES. They must be confirmed by the brand before the
// store takes real orders: a wrong number is a wrong price on a customer's order.
const ZONES = {
  cairo: 60, // القاهرة والجيزة والقليوبية
  delta: 70, // الإسكندرية والدلتا والقناة
  upper: 85, // الصعيد
  remote: 110, // المناطق البعيدة
};

// slug is what the client sends back; the fee is always looked up here, never trusted from the client.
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

// The list the storefront shows, with the fee already resolved.
const listGovernorates = () =>
  GOVERNORATES.map((g) => ({ slug: g.slug, nameAr: g.nameAr, nameEn: g.nameEn, feeEGP: ZONES[g.zone] }));

const findGovernorate = (slug) => bySlug.get(String(slug || '')) || null;

// null means "not a governorate we deliver to", which the order route answers with a 400.
const shippingFee = (slug) => {
  const g = findGovernorate(slug);
  return g ? ZONES[g.zone] : null;
};

module.exports = { ZONES, GOVERNORATES, listGovernorates, findGovernorate, shippingFee };
