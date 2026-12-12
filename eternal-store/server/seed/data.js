// Catalog transcribed from the Eternal price sheets. Descriptions are draft cosmetic copy
// (no medical claims); ingredient lists only name what the sheets name. Edit all of it in Admin.

const categories = [
  { slug: 'natural-oils', nameAr: 'الزيوت الطبيعية', nameEn: 'Natural Oils', order: 1,
    descriptionAr: 'زيوت عطارية للشعر والبشرة والجسم، بأحجام 30 و60 مل.', descriptionEn: 'Traditional attar oils for hair, skin and body, in 30 and 60 ml.' },
  { slug: 'skin-care', nameAr: 'العناية بالبشرة', nameEn: 'Skin Care', order: 2,
    descriptionAr: 'كريمات بحليب الإبل بخمس روائح.', descriptionEn: 'Camel milk creams in five scents.' },
  { slug: 'hair-care', nameAr: 'العناية بالشعر', nameEn: 'Hair Care', order: 3,
    descriptionAr: 'تركيبات AMRITA للشعر.', descriptionEn: 'AMRITA hair blends.' },
  { slug: 'body-care', nameAr: 'العناية بالجسم', nameEn: 'Body Care', order: 4,
    descriptionAr: 'مقشرات للجسم.', descriptionEn: 'Body scrubs.' },
];

const PATCH_AR = ' جرّب كمية صغيرة على جزء محدود من الجلد أولًا.';
const PATCH_EN = ' Try a small amount on a patch of skin first.';
const USE_STD = {
  ar: 'ضع بضع قطرات على الشعر أو البشرة ودلّكها بلطف.' + PATCH_AR,
  en: 'Apply a few drops to hair or skin and massage gently.' + PATCH_EN,
};
const USE_DILUTE = {
  ar: 'يُخفَّف بزيت أساسي مثل اللوز أو جوز الهند قبل الاستخدام، ولا يوضع نقيًا على الجلد.' + PATCH_AR,
  en: 'Dilute with a base oil such as almond or coconut before use; do not apply neat to skin.' + PATCH_EN,
};

// [slug, nameAr, nameEn, ingAr, ingEn, descAr, descEn, benefitAr, benefitEn, use, [[size, price]...], flags]
const oils = [
  ['argan-oil', 'زيت الأرجان', 'Argan Oil', 'أرجان', 'Argan', 'زيت الأرجان للعناية اليومية بالشعر والبشرة، قوامه خفيف وسهل الامتصاص.', 'Argan oil for everyday hair and skin care, light in texture and easy to absorb.', 'ترطيب وملمس ناعم', 'Moisturizing, soft feel', USE_STD, [['30ml', 150]], { isFeatured: true, isBestSeller: true }],
  ['rosemary-oil', 'زيت الروزماري', 'Rosemary Oil', 'روزماري', 'Rosemary', 'زيت الروزماري للعناية بفروة الرأس والشعر، برائحة عشبية منعشة.', 'Rosemary oil for scalp and hair care, with a fresh herbal scent.', 'مناسب لتدليك فروة الرأس', 'Good for scalp massage', USE_DILUTE, [['30ml', 120], ['60ml', 170]], { isFeatured: true, isBestSeller: true }],
  ['tea-tree-oil', 'زيت شجرة الشاي', 'Tea Tree Oil', 'شجرة الشاي', 'Tea tree', 'زيت شجرة الشاي برائحة نظيفة وقوية، يُضاف إلى روتين العناية بعد تخفيفه.', 'Tea tree oil with a clean, sharp scent, added to a care routine once diluted.', 'رائحة نظيفة ومنعشة', 'Clean, fresh scent', USE_DILUTE, [['30ml', 110], ['60ml', 160]], {}],
  ['sweet-almond-oil', 'زيت اللوز الحلو', 'Sweet Almond Oil', 'لوز حلو', 'Sweet almond', 'زيت اللوز الحلو خفيف وناعم، مناسب للتدليك وترطيب البشرة والشعر.', 'Sweet almond oil is light and smooth, suited to massage and moisturizing skin and hair.', 'ترطيب خفيف للبشرة والشعر', 'Light moisture for skin and hair', USE_STD, [['30ml', 99], ['60ml', 130]], { isBestSeller: true }],
  ['coconut-oil', 'زيت جوز الهند', 'Coconut Oil', 'جوز الهند', 'Coconut', 'زيت جوز الهند لترطيب الشعر والجسم وللتدليك.', 'Coconut oil for moisturizing hair and body, and for massage.', 'ترطيب للشعر والجسم', 'Moisturizes hair and body', USE_STD, [['30ml', 70], ['60ml', 99]], {}],
  ['jojoba-oil', 'زيت الجوجوبا', 'Jojoba Oil', 'جوجوبا', 'Jojoba', 'زيت الجوجوبا قوامه خفيف وسريع الامتصاص، يصلح للبشرة والشعر.', 'Jojoba oil is light and quick to absorb, for skin and hair.', 'قوام خفيف لا يثقل', 'Light, non-heavy texture', USE_STD, [['30ml', 70], ['60ml', 99]], {}],
  ['lavender-oil', 'زيت اللافندر', 'Lavender Oil', 'لافندر', 'Lavender', 'زيت اللافندر برائحة هادئة، للتدليك وللعناية بالبشرة والشعر.', 'Lavender oil with a calm scent, for massage and skin and hair care.', 'رائحة هادئة ومريحة', 'Calm, relaxing scent', USE_DILUTE, [['30ml', 80], ['60ml', 110]], {}],
  ['olive-oil', 'زيت الزيتون', 'Olive Oil', 'زيتون', 'Olive', 'زيت الزيتون التقليدي للعناية بالشعر والبشرة والجسم.', 'Classic olive oil for hair, skin and body care.', 'ترطيب تقليدي للشعر والجسم', 'Traditional moisture for hair and body', USE_STD, [['30ml', 70], ['60ml', 99]], {}],
  ['arugula-oil', 'زيت الجرجير', 'Arugula (Gargeer) Oil', 'جرجير', 'Arugula', 'زيت الجرجير من الزيوت العطارية المعروفة للعناية بالشعر والبشرة.', 'Arugula (gargeer) oil, a well-known attar oil for hair and skin care.', 'من زيوت العطارة التقليدية', 'A traditional attar oil', USE_STD, [['30ml', 80], ['60ml', 110]], {}],
  ['castor-oil', 'زيت الخروع', 'Castor Oil', 'خروع', 'Castor', 'زيت الخروع كثيف القوام، يُستخدم للعناية بالشعر والحواجب.', 'Castor oil has a thick texture, used for hair and brow care.', 'قوام كثيف يدوم على الشعر', 'Thick texture that stays on hair', USE_STD, [['30ml', 60], ['60ml', 95]], {}],
  ['nutgrass-oil', 'زيت السعد', 'Nutgrass (Saad) Oil', 'سعد', 'Nutgrass', 'زيت السعد من الزيوت العطارية التقليدية، برائحة مميزة، للتدليك والعناية بالجسم.', 'Nutgrass (saad) oil, a traditional attar oil with a distinctive scent, for massage and body care.', 'رائحة عطارية مميزة', 'Distinctive attar scent', USE_STD, [['30ml', 65], ['60ml', 99]], {}],
];

const scents = [
  ['lavender', 'اللافندر', 'Lavender', true],
  ['white-rose', 'الورد الأبيض', 'White Rose', false],
  ['lemon', 'الليمون', 'Lemon', false],
  ['coconut', 'جوز الهند', 'Coconut', false],
  ['oud', 'العود', 'Oud', false],
];

function buildProducts() {
  const list = [];
  for (const [slug, nameAr, nameEn, ingAr, ingEn, dAr, dEn, bAr, bEn, use, opts, flags] of oils) {
    list.push({
      cat: 'natural-oils', slug, nameAr, nameEn, descriptionAr: dAr, descriptionEn: dEn,
      mainIngredientAr: ingAr, mainIngredientEn: ingEn, ingredientsAr: nameAr, ingredientsEn: nameEn,
      benefitsAr: [bAr], benefitsEn: [bEn], howToUseAr: use.ar, howToUseEn: use.en,
      options: opts.map(([size, priceEGP]) => ({ size, priceEGP })), image: 'oil-bottle.svg', ...flags,
    });
  }
  for (const [key, ar, en, featured] of scents) {
    list.push({
      cat: 'skin-care', slug: `camel-milk-cream-${key}`,
      nameAr: `كريم Camel Milk برائحة ${ar}`, nameEn: `Camel Milk Cream — ${en}`,
      descriptionAr: `كريم مرطب للبشرة بحليب الإبل، برائحة ${ar}.`, descriptionEn: `Moisturizing skin cream made with camel milk, ${en} scented.`,
      mainIngredientAr: 'حليب الإبل', mainIngredientEn: 'Camel milk',
      ingredientsAr: `حليب الإبل، رائحة ${ar}`, ingredientsEn: `Camel milk, ${en} scent`,
      benefitsAr: ['ترطيب يومي للبشرة'], benefitsEn: ['Daily moisture for skin'],
      howToUseAr: 'ضع كمية صغيرة على بشرة نظيفة ودلّكها حتى تُمتص.' + PATCH_AR,
      howToUseEn: 'Smooth a small amount over clean skin until absorbed.' + PATCH_EN,
      options: [{ size: '', priceEGP: 120 }], image: 'cream-jar.svg', isFeatured: featured,
    });
  }
  list.push(
    {
      cat: 'hair-care', slug: 'amrita-hair-blend-fullness',
      nameAr: 'تركيبة AMRITA لكثافة الشعر', nameEn: 'AMRITA Hair Blend — Fullness',
      descriptionAr: 'تركيبة زيوت للعناية بالشعر وفروة الرأس لمن يهتم بكثافة شعره.', descriptionEn: 'An oil blend for hair and scalp care, for those who want fuller-looking hair.',
      mainIngredientAr: 'تركيبة زيوت', mainIngredientEn: 'Oil blend', ingredientsAr: '', ingredientsEn: '',
      benefitsAr: ['عناية بالشعر وفروة الرأس'], benefitsEn: ['Hair and scalp care'],
      howToUseAr: 'دلّك فروة الرأس والشعر بكمية مناسبة، واتركها ثم اغسل الشعر.' + PATCH_AR,
      howToUseEn: 'Massage into scalp and hair, leave on, then wash out.' + PATCH_EN,
      options: [{ size: '125ml', priceEGP: 199 }], image: 'hair-bottle.svg', isFeatured: true,
    },
    {
      cat: 'hair-care', slug: 'amrita-hair-blend-dry-frizzy',
      nameAr: 'تركيبة AMRITA للشعر الهايش والجاف', nameEn: 'AMRITA Hair Blend — Frizzy & Dry Hair',
      descriptionAr: 'تركيبة زيوت للعناية بالشعر الهايش والجاف.', descriptionEn: 'An oil blend for caring for frizzy and dry hair.',
      mainIngredientAr: 'تركيبة زيوت', mainIngredientEn: 'Oil blend', ingredientsAr: '', ingredientsEn: '',
      benefitsAr: ['ترطيب ولمعان للشعر الجاف'], benefitsEn: ['Moisture and shine for dry hair'],
      howToUseAr: 'ضع كمية قليلة على أطراف الشعر وطوله ومشّطه بلطف.' + PATCH_AR,
      howToUseEn: 'Work a small amount through lengths and ends, then comb gently.' + PATCH_EN,
      options: [{ size: '125ml', priceEGP: 199 }], image: 'hair-bottle.svg',
    }
  );
  // Body scrubs: the sheet lists "50 ج.م" (price), size not given.
  for (const [slug, nameAr, nameEn, ingAr, ingEn, dAr, dEn] of [
    ['black-seed-body-scrub', 'مقشر للجسم من حبة البركة', 'Black Seed Body Scrub', 'حبة البركة', 'Black seed', 'مقشر لطيف للجسم لإزالة الجلد الميت وترك البشرة ناعمة الملمس.', 'A gentle body scrub that lifts dead skin and leaves skin feeling smooth.'],
    ['coconut-body-scrub', 'مقشر للجسم من جوز الهند', 'Coconut Body Scrub', 'جوز الهند', 'Coconut', 'مقشر للجسم بجوز الهند يترك البشرة ناعمة الملمس.', 'A coconut body scrub that leaves skin feeling smooth.'],
  ]) {
    list.push({
      cat: 'body-care', slug, nameAr, nameEn, descriptionAr: dAr, descriptionEn: dEn,
      mainIngredientAr: ingAr, mainIngredientEn: ingEn, ingredientsAr: ingAr, ingredientsEn: ingEn,
      benefitsAr: ['تقشير لطيف'], benefitsEn: ['Gentle exfoliation'],
      howToUseAr: 'دلّك به الجسم المبلل بحركات دائرية ثم اشطف جيدًا. تجنّب الجلد المجروح.' + PATCH_AR,
      howToUseEn: 'Massage over wet skin in circles, then rinse well. Avoid broken skin.' + PATCH_EN,
      options: [{ size: '', priceEGP: 50 }], image: 'scrub-jar.svg', isFeatured: slug === 'black-seed-body-scrub',
    });
  }
  return list;
}

module.exports = { categories, buildProducts };
