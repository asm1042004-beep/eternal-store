const { z } = require('zod');
const { findGovernorate } = require('../config/shipping');

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens').max(80);
const text = (max, min = 0) => z.string().trim().min(min).max(max);
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
// Only images we stored ourselves: the /media/<id> rows in the database, legacy local-disk files,
// and the seeded placeholders. Any outside URL is refused.
const imagePath = z
  .string()
  .max(400)
  .regex(
    /^(\/media\/[a-f\d]{24}|\/uploads\/(products|placeholders)\/[\w.-]+\.(jpg|png|webp|svg))$/i,
    'Invalid image path'
  );

const login = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(200),
});

const category = z.object({
  slug,
  nameAr: text(80, 1),
  nameEn: text(80, 1),
  descriptionAr: text(400).optional(),
  descriptionEn: text(400).optional(),
  order: z.number().int().min(0).max(1000).optional(),
});

const option = z.object({
  // Kept when an existing product is edited so a saved product keeps its size ids (carts depend on them).
  _id: objectId.optional(),
  // Optional variant identity: a scent or type name, its own photo and its own copy.
  label: text(40).optional().default(''),
  image: z.union([imagePath, z.literal('')]).optional().default(''),
  descriptionAr: text(1200).optional().default(''),
  descriptionEn: text(1200).optional().default(''),
  benefitsAr: z.array(text(160, 1)).max(8).optional().default([]),
  benefitsEn: z.array(text(160, 1)).max(8).optional().default([]),
  size: text(20).optional().default(''),
  priceEGP: z.number().positive().max(100000),
});

const product = z.object({
  slug,
  nameAr: text(120, 1),
  nameEn: text(120, 1),
  descriptionAr: text(1200).optional(),
  descriptionEn: text(1200).optional(),
  mainIngredientAr: text(80, 1),
  mainIngredientEn: text(80, 1),
  ingredientsAr: text(600).optional(),
  ingredientsEn: text(600).optional(),
  benefitsAr: z.array(text(160, 1)).max(8).optional(),
  benefitsEn: z.array(text(160, 1)).max(8).optional(),
  howToUseAr: text(800).optional(),
  howToUseEn: text(800).optional(),
  tipAr: text(300).optional(),
  tipEn: text(300).optional(),
  options: z.array(option).min(1).max(6),
  category: objectId,
  images: z.array(imagePath).max(8).optional(),
  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  inStock: z.boolean().optional(),
});

const productPatchFlags = z
  .object({ isFeatured: z.boolean(), isBestSeller: z.boolean(), inStock: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one flag');

const productQuery = z.object({
  search: z.string().trim().max(60).optional(),
  category: slug.optional(), // category slug
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(['shelf', 'newest', 'price-asc', 'price-desc', 'best']).optional().default('shelf'),
  featured: z.enum(['true', 'false']).optional(),
  bestSeller: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(24),
});

const cartCheck = z.object({
  items: z
    .array(
      z.object({
        productId: objectId,
        optionId: objectId,
        qty: z.number().int().min(1).max(50),
        // The size the shopper picked. Used only when the option id no longer exists (options re-created or removed).
        size: z.string().trim().max(20).optional(),
      })
    )
    .min(1)
    .max(50),
});

// ---- orders ---------------------------------------------------------------
// Egyptian mobile: 11 digits starting 01. Arabic-Indic digits are converted first, so a number typed
// on an Arabic keyboard is the same number, and the +20 / 0020 spellings are stored as 01…
const ARABIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;
const toWesternDigits = (v) =>
  String(v || '').replace(ARABIC_DIGITS, (d) => {
    const code = d.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });

const normalizePhone = (v) =>
  toWesternDigits(v)
    .replace(/[\s()\-.]/g, '')
    .replace(/^(?:\+?20|0020)/, '0');

const PHONE_PATTERN = /^01\d{9}$/;

const phone = z
  .string()
  .trim()
  .max(20)
  .transform(normalizePhone)
  .refine((v) => PHONE_PATTERN.test(v), 'Enter an Egyptian mobile number, for example 01012345678');

const orderCreate = z.object({
  items: cartCheck.shape.items,
  customer: z.object({
    name: text(80, 2),
    phone,
    // A second delivery number is optional and independent of the WhatsApp number.
    phone2: z.union([phone, z.literal('')]).optional().default(''),
    governorate: z.string().trim().max(40).refine((v) => Boolean(findGovernorate(v)), 'Choose a governorate'),
    address: text(300, 10),
    notes: text(300).optional().default(''),
  }),
  lang: z.enum(['ar', 'en']).optional().default('ar'),
});

// Delivery rates as the admin panel sends them: { cairo: 60, aswan: 85 } with blank rows omitted.
const shippingRates = z.object({
  rates: z
    .record(z.string().max(40), z.number().int().min(0).max(9999).nullable())
    .refine((r) => Object.keys(r).every((slug) => Boolean(findGovernorate(slug))), 'Unknown governorate'),
});

const ORDER_STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const orderStatus = z.object({ status: z.enum(ORDER_STATUSES) });

const orderQuery = z.object({
  status: z.enum([...ORDER_STATUSES, 'all']).optional().default('all'),
  q: z.string().trim().max(40).optional().default(''),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(20),
});

module.exports = {
  login, category, product, productPatchFlags, productQuery, cartCheck, orderCreate, orderStatus, orderQuery,
  shippingRates, ORDER_STATUSES, normalizePhone, toWesternDigits, PHONE_PATTERN,
};
