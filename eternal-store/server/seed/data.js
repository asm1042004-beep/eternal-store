// The final catalog Ahmed approved. Everything here is editable afterwards from the admin dashboard;
// this file only seeds an empty database (or replaces it with `npm run seed -- --reset`).
// Copy rules: no medical claims, no invented ingredients, sizes and prices exactly as he gave them.

const categories = [
  { slug: 'natural-oils', nameAr: 'الزيوت الطبيعية', nameEn: 'Natural Oils', order: 1,
    descriptionAr: 'زيوت طبيعية للشعر والبشرة.', descriptionEn: 'Natural oils for hair and skin.' },
  { slug: 'skin-care', nameAr: 'العناية بالبشرة', nameEn: 'Skin Care', order: 2,
    descriptionAr: 'كريم حليب الإبل بخمس روائح.', descriptionEn: 'Camel milk cream in five scents.' },
  { slug: 'hair-care', nameAr: 'العناية بالشعر', nameEn: 'Hair Care', order: 3,
    descriptionAr: 'تركيبات AMRITA للشعر.', descriptionEn: 'AMRITA hair blends.' },
  { slug: 'body-care', nameAr: 'العناية بالجسم', nameEn: 'Body Care', order: 4,
    descriptionAr: 'مقشرات الجسم الطبيعية.', descriptionEn: 'Natural body scrubs.' },
];

// The scrub's instructions are shared by both types, so they live on the product.
const SCRUB_USE_AR =
  'طريقة الاستخدام:\n' +
  '١. تؤخذ كمية مناسبة من المقشر في وعاء نظيف.\n' +
  '٢. يضاف ماء الورد أو الماء الفاتر تدريجياً مع التقليب حتى الوصول إلى قوام مناسب للفرد.\n' +
  '٣. يوزع الخليط على الجسم المبلل.\n' +
  '٤. تدلك البشرة بلطف بحركات دائرية دون فرك قوي.\n' +
  '٥. يشطف الجسم جيداً بالماء الفاتر.\n' +
  '٦. يستخدم مرطب مناسب بعد التقشير.\n' +
  'يُحضّر المقدار المطلوب وقت الاستخدام مباشرة، ولا يُخزن بعد إضافة الماء أو ماء الورد.\n' +
  'معدل الاستخدام: مرة أسبوعياً كبداية، ويمكن زيادة الاستخدام حسب طبيعة البشرة وتحملها.';
const SCRUB_USE_EN =
  'How to use:\n' +
  '1. Take a suitable amount of the scrub into a clean bowl.\n' +
  '2. Add rose water or lukewarm water gradually while stirring until it reaches an easy-to-spread texture.\n' +
  '3. Spread the mix over damp skin.\n' +
  '4. Massage the skin gently in circles, without strong rubbing.\n' +
  '5. Rinse the body well with lukewarm water.\n' +
  '6. Use a suitable moisturizer afterwards.\n' +
  'Mix only the amount you need at the time; do not store it after adding water or rose water.\n' +
  'Suggested rate: once a week to begin with, then more often depending on your skin and how it tolerates exfoliation.';

function buildProducts() {
  return [
    // ---- 1. Camel milk cream: one product, five scents the shopper picks ----
    {
      cat: 'skin-care', image: 'cream-jar.svg', slug: 'camel-milk-cream',
      nameAr: 'كريم حليب الإبل', nameEn: 'Camel Milk Cream',
      mainIngredientAr: 'حليب الإبل', mainIngredientEn: 'Camel milk',
      ingredientsAr: 'حليب الإبل', ingredientsEn: 'Camel milk',
      descriptionAr:
        'كريم حليب الإبل من Eternal، تجربة عناية تجمع بين الترطيب والنعومة واللمسة العطرية المميزة. يمنح بشرتك إحساساً بالنعومة والانتعاش، مع خمس روائح فاخرة مستوحاة من الطبيعة لتناسب مختلف الأذواق، وتضيف لمسة من العناية والتميز إلى روتينك اليومي.',
      descriptionEn:
        'Camel Milk Cream by Eternal brings moisture, softness and a distinctive scent together in one care ritual. It leaves skin feeling soft and refreshed, with five scents drawn from nature to suit different tastes, adding a touch of care and character to your everyday routine.',
      benefitsAr: [], benefitsEn: [],
      howToUseAr: 'ضعي كمية مناسبة على البشرة ودلّكيها بلطف حتى تمتصها.', howToUseEn: 'Apply a suitable amount to the skin and massage gently until absorbed.',
      options: [
        { label: 'عود', size: '125ml', priceEGP: 120 },
        { label: 'لافندر', size: '125ml', priceEGP: 120 },
        { label: 'ليمون', size: '125ml', priceEGP: 120 },
        { label: 'جوز الهند', size: '125ml', priceEGP: 120 },
        { label: 'جاسمين ماسك', size: '125ml', priceEGP: 120 },
      ],
      isFeatured: true, isBestSeller: true,
    },

    // ---- 2. Argan oil: one size only ----
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: 'argan-oil',
      nameAr: 'زيت الأرجان الطبيعي', nameEn: 'Natural Argan Oil',
      mainIngredientAr: 'أرجان', mainIngredientEn: 'Argan',
      ingredientsAr: 'زيت أرجان طبيعي', ingredientsEn: 'Natural argan oil',
      descriptionAr:
        'زيت الأرجان الطبيعي من Eternal، المعروف بالذهب السائل، اختيار مميز للعناية بالشعر والبشرة. غني بالأحماض الدهنية ومضادات الأكسدة الطبيعية، ويساعد على ترطيب الشعر وتنعيمه وتحسين لمعانه، كما يساعد على ترطيب البشرة والحفاظ على نعومتها وحيويتها.',
      descriptionEn:
        'Natural Argan Oil by Eternal, known as liquid gold, is a considered choice for hair and skin care. Rich in fatty acids and natural antioxidants, it helps moisturize and soften hair and improve its shine, and helps moisturize skin and keep it soft and supple.',
      benefitsAr: [], benefitsEn: [],
      howToUseAr: 'ضعي بضع قطرات على الشعر أو البشرة ودلّكيها بلطف.', howToUseEn: 'Apply a few drops to hair or skin and massage gently.',
      options: [{ size: '30ml', priceEGP: 150 }],
      isFeatured: true,
    },

    // ---- 3. Powder body scrub: one product, two types, each with its own copy ----
    {
      cat: 'body-care', image: 'scrub-jar.svg', slug: 'natural-powder-body-scrub',
      nameAr: 'مقشر الجسم الطبيعي البودرة', nameEn: 'Natural Powder Body Scrub',
      mainIngredientAr: 'مكونات نباتية مطحونة', mainIngredientEn: 'Ground botanical ingredients',
      ingredientsAr: 'مكونات نباتية مطحونة', ingredientsEn: 'Ground botanical ingredients',
      descriptionAr:
        'مقشر الجسم الطبيعي من Eternal، مصنوع من مكونات نباتية مطحونة، ليمنحك تجربة تقشير طبيعية تساعد على إزالة خلايا الجلد الميتة والشوائب السطحية، وتحسين ملمس البشرة ونعومتها، لتستمتعي ببشرة أكثر نعومة ونضارة.',
      descriptionEn:
        'The Natural Body Scrub by Eternal is made from ground botanical ingredients for a natural exfoliating ritual that helps lift dead skin cells and surface impurities and improve the skin\'s texture and softness, leaving skin smoother and fresher.',
      benefitsAr: [], benefitsEn: [],
      howToUseAr: SCRUB_USE_AR, howToUseEn: SCRUB_USE_EN,
      options: [
        {
          label: 'مقشر جوز الهند', size: '50g', priceEGP: 50,
          descriptionAr:
            'امنحي بشرتك تجربة عناية طبيعية مع مقشر جوز الهند من Eternal. بتركيبته الطبيعية من جوز الهند، يجمع بين التقشير والعناية بملمس البشرة، ليساعد على التخلص من خلايا الجلد الميتة وتحسين نعومة البشرة، لتستمتعي بملمس حريري وإحساس بالنعومة والانتعاش.',
          descriptionEn:
            'Give your skin a natural care ritual with the Coconut Body Scrub by Eternal. With its natural coconut base it combines exfoliation with care for the skin\'s texture, helping clear dead skin cells and improve softness, for a silky feel of softness and freshness.',
          benefitsAr: [
            'تقشير البشرة وإزالة الخلايا الميتة',
            'تحسين ملمس البشرة الخشن',
            'المساعدة على منح البشرة ملمساً ناعماً وحريرياً',
            'تحسين مظهر البشرة الجافة',
            'إضافة لمسة من النعومة إلى روتين العناية بالجسم',
          ],
          benefitsEn: [
            'Exfoliates the skin and lifts dead cells',
            'Improves rough skin texture',
            'Helps leave skin soft and silky',
            'Improves the look of dry skin',
            'Adds a touch of softness to a body care routine',
          ],
        },
        {
          label: 'مقشر حبة البركة', size: '50g', priceEGP: 50,
          descriptionAr:
            'اكتشفي تجربة التقشير الطبيعي مع مقشر حبة البركة من Eternal. بتركيبته الطبيعية من حبة البركة، يمنح بشرتك عناية مميزة من خلال التقشير وإزالة الخلايا الميتة والشوائب السطحية، ليساعد على تجديد ملمس البشرة وتحسين مظهرها، لتبدو أكثر نظافة ونضارة وحيوية.',
          descriptionEn:
            'Discover a natural exfoliating ritual with the Black Seed Body Scrub by Eternal. With its natural black seed base it gives the skin considered care through exfoliation, lifting dead cells and surface impurities, helping renew the skin\'s texture and improve its look so it appears cleaner, fresher and more alive.',
          benefitsAr: [
            'المساعدة على تنظيف سطح البشرة من الشوائب',
            'إزالة خلايا الجلد الميتة',
            'تحسين ملمس البشرة ومظهرها',
            'المساعدة على التخلص من تراكمات الجلد السطحية',
            'منح البشرة إحساساً بالنظافة والانتعاش',
          ],
          benefitsEn: [
            'Helps clean surface impurities from the skin',
            'Lifts dead skin cells',
            'Improves the skin\'s texture and look',
            'Helps clear surface build-up on the skin',
            'Leaves skin feeling clean and fresh',
          ],
        },
      ],
      isFeatured: true, isBestSeller: true,
    },

    // ---- 4 and 5. The two AMRITA blends, each its own product ----
    {
      cat: 'hair-care', image: 'hair-bottle.svg', slug: 'amrita-hair-growth',
      nameAr: 'AMRITA لزيادة نمو الشعر ومنع التساقط', nameEn: 'AMRITA — Hair Growth & Anti-Shedding',
      mainIngredientAr: '١١ زيتاً طبيعياً وفيتامينات', mainIngredientEn: '11 natural oils and vitamins',
      ingredientsAr: '١١ نوعاً من الزيوت الطبيعية، فيتامينات', ingredientsEn: '11 natural oils, vitamins',
      descriptionAr:
        'تركيبة طبيعية متكاملة تجمع بين 11 نوعاً من الزيوت الطبيعية المعروفة بفاعليتها في العناية بالشعر وتغذية فروة الرأس، والمساعدة على تحفيز نمو الشعر وتعزيز كثافته والحد من التساقط، ومدعمة بمجموعة من الفيتامينات التي تمنح الشعر عناية وتغذية متكاملة، لتساعد على الحصول على شعر أكثر كثافة وقوة وحيوية.',
      descriptionEn:
        'A complete natural blend of 11 botanical oils known for hair care and scalp nourishment, helping to encourage hair growth, support density and limit shedding, supported by a group of vitamins that give hair complete care and nourishment for hair that looks denser, stronger and more alive.',
      benefitsAr: [], benefitsEn: [],
      howToUseAr: 'ضعي كمية مناسبة على فروة الرأس والشعر ودلّكي بلطف.', howToUseEn: 'Apply a suitable amount to scalp and hair and massage gently.',
      options: [{ size: '125ml', priceEGP: 199 }],
      isFeatured: true, isBestSeller: true,
    },
    {
      cat: 'hair-care', image: 'hair-bottle.svg', slug: 'amrita-soft-shiny',
      nameAr: 'AMRITA للشعر الناعم واللامع', nameEn: 'AMRITA — Soft & Shiny Hair',
      mainIngredientAr: '١١ زيتاً طبيعياً وفيتامينات', mainIngredientEn: '11 natural oils and vitamins',
      ingredientsAr: '١١ نوعاً من الزيوت الطبيعية، فيتامينات', ingredientsEn: '11 natural oils, vitamins',
      descriptionAr:
        'تركيبة طبيعية مميزة تجمع بين 11 نوعاً من الزيوت الطبيعية المعروفة بفاعليتها في تنعيم الشعر وترطيبه والعناية به، والمساعدة على التخلص من الهيشان والجفاف وتحسين ملمس الشعر ولمعانه، ومدعمة بالفيتامينات لتمنح الشعر تغذية وعناية متكاملة، وتساعد على الحصول على شعر أكثر ناعمة وانسيابية ولمعاناً.',
      descriptionEn:
        'A distinctive natural blend of 11 botanical oils known for softening, moisturizing and caring for hair, helping to calm frizz and dryness and improve the hair\'s texture and shine, supported by vitamins for complete nourishment and care, for hair that looks softer, smoother and glossier.',
      benefitsAr: [], benefitsEn: [],
      howToUseAr: 'ضعي كمية قليلة على أطراف الشعر وطوله ومشّطيه بلطف.', howToUseEn: 'Work a small amount through lengths and ends, then comb gently.',
      options: [{ size: '125ml', priceEGP: 199 }],
    },
  ];
}

module.exports = { categories, buildProducts };
