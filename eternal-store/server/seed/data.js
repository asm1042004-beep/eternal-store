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
  const core = [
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

  // ---- The eleven oils from his final list: 30 ml and 60 ml, priced separately ----
  const oils = [
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "argan-oil",
      nameAr: "زيت الأرجان المغربي", nameEn: "Moroccan Argan Oil",
      mainIngredientAr: "أرجان", mainIngredientEn: "Argan",
      ingredientsAr: "أرجان", ingredientsEn: "Argan",
      descriptionAr: "سر العناية الطبيعية بالشعر والبشرة! يُعرف زيت الأرجان بغناه بالأحماض الدهنية وفيتامين E، ويُعد من أشهر الزيوت المستخدمة في روتين الجمال؛ لمنح الشعر مظهرًا أكثر نعومة ولمعانًا، ومساعدة البشرة على الاحتفاظ برطوبتها.",
      descriptionEn: "The secret of natural hair and skin care. Argan oil is known for its richness in fatty acids and vitamin E, and is one of the most used oils in a beauty routine: for hair that looks softer and shinier, and for skin that holds on to its moisture.",
      benefitsAr: ["يساعد على ترطيب البشرة وتقليل الإحساس بالجفاف", "يمنح الشعر مظهرًا أكثر نعومة ولمعانًا", "يساعد على تحسين مظهر الأطراف الجافة", "مناسب للعناية بالأظافر والجلد المحيط بها"],
      benefitsEn: ["Helps moisturize the skin and reduce the feeling of dryness", "Leaves hair looking softer and shinier", "Helps improve the look of dry ends", "Suitable for nails and the skin around them"],
      howToUseAr: "للشعر: توضع قطرات قليلة على الأطراف، أو يستخدم كحمام زيت قبل الغسيل. للبشرة: توضع كمية صغيرة على بشرة نظيفة. للأظافر: تدلك قطرات قليلة حول الأظافر.", howToUseEn: "Hair: a few drops on the ends, or as an oil bath before washing. Skin: a small amount on clean skin. Nails: massage a few drops around the nails.",
      tipAr: "ابدأ بكمية صغيرة للحصول على أفضل استفادة دون إثقال الشعر.", tipEn: "Start with a small amount to get the benefit without weighing hair down.",
      options: [{ size: '30ml', priceEGP: 150 }], isFeatured: true, isBestSeller: true,
    },
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "rosemary-oil",
      nameAr: "زيت الروزماري", nameEn: "Rosemary Oil",
      mainIngredientAr: "روزماري", mainIngredientEn: "Rosemary",
      ingredientsAr: "روزماري", ingredientsEn: "Rosemary",
      descriptionAr: "خطوة مميزة في روتين العناية بفروة الرأس والشعر! يشتهر زيت الروزماري باستخدامه في مستحضرات العناية بالشعر، ويدخل في روتينات تدليك فروة الرأس للمساعدة في تحسين مظهر الشعر والعناية بالفروة.",
      descriptionEn: "A considered step in a scalp and hair routine. Rosemary oil is well known in hair care products and features in scalp massage routines that help improve the look of hair and care for the scalp.",
      benefitsAr: ["يدخل في روتين العناية بفروة الرأس", "مناسب لتركيبات العناية بالشعر", "يستخدم ضمن روتينات تدليك فروة الرأس بعد تخفيفه", "يتميز برائحته العشبية المعروفة"],
      benefitsEn: ["Part of a scalp care routine", "Suited to hair care blends", "Used in scalp massage routines once diluted", "Known for its herbal scent"],
      howToUseAr: "يُخفف بزيت ناقل مثل زيت جوز الهند أو اللوز الحلو قبل وضعه على فروة الرأس. لا يستخدم مركزًا مباشرة على الجلد.", howToUseEn: "Dilute with a carrier oil such as coconut or sweet almond before applying to the scalp. Never use it neat on the skin.",
      tipAr: "اختبر التركيبة المخففة على منطقة صغيرة من الجلد قبل الاستخدام.", tipEn: "Test the diluted blend on a small patch of skin first.",
      options: [{ size: '30ml', priceEGP: 120 }, { size: '60ml', priceEGP: 170 }], isFeatured: true, isBestSeller: true,
    },
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "tea-tree-oil",
      nameAr: "زيت شجرة الشاي", nameEn: "Tea Tree Oil",
      mainIngredientAr: "شجرة الشاي", mainIngredientEn: "Tea tree",
      ingredientsAr: "شجرة الشاي", ingredientsEn: "Tea tree",
      descriptionAr: "العناية بالبشرة تبدأ باختيار المكونات المناسبة! يُعرف زيت شجرة الشاي بخصائصه المميزة، ويُستخدم على نطاق واسع في تركيبات العناية بالبشرة الدهنية والبشرة المعرضة للحبوب، كما يدخل في بعض منتجات العناية بفروة الرأس.",
      descriptionEn: "Skin care starts with the right ingredients. Tea tree oil is known for its distinct character and is widely used in care blends for oily skin and skin prone to breakouts, and features in some scalp products too.",
      benefitsAr: ["يدخل في تركيبات العناية بالبشرة الدهنية", "مناسب لروتين العناية بالبشرة المعرضة لظهور الحبوب", "يدخل في بعض تركيبات العناية بفروة الرأس", "يتميز برائحته العشبية القوية والمنعشة"],
      benefitsEn: ["Used in care blends for oily skin", "Suits a routine for skin prone to breakouts", "Features in some scalp care blends", "Known for its strong, fresh herbal scent"],
      howToUseAr: "يُخفف بزيت ناقل مناسب قبل الاستخدام الموضعي، ولا يوضع مركزًا مباشرة على البشرة أو فروة الرأس.", howToUseEn: "Dilute with a suitable carrier oil before topical use; never apply it neat to skin or scalp.",
      tipAr: "تجنب ملامسة العينين، ولا تستخدمه على الجلد المتهيج أو المجروح.", tipEn: "Avoid contact with the eyes, and do not use it on irritated or broken skin.",
      options: [{ size: '30ml', priceEGP: 110 }, { size: '60ml', priceEGP: 160 }],
    },
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "sweet-almond-oil",
      nameAr: "زيت اللوز الحلو", nameEn: "Sweet Almond Oil",
      mainIngredientAr: "لوز حلو", mainIngredientEn: "Sweet almond",
      ingredientsAr: "لوز حلو", ingredientsEn: "Sweet almond",
      descriptionAr: "نعومة وترطيب في كل قطرة! زيت اللوز الحلو من الزيوت النباتية المحبوبة في عالم العناية بالبشرة والشعر، بفضل تركيبته الغنية بالأحماض الدهنية وملمسه المناسب للتدليك، مما يجعله خيارًا مميزًا لمنح البشرة ملمسًا ناعمًا والشعر مظهرًا أكثر حيوية.",
      descriptionEn: "Softness and moisture in every drop. Sweet almond oil is one of the best loved plant oils in skin and hair care, thanks to a blend rich in fatty acids and a texture made for massage, which makes it a considered choice for skin that feels soft and hair that looks more alive.",
      benefitsAr: ["يساعد على ترطيب البشرة الجافة", "يمنح البشرة ملمسًا ناعمًا ومرنًا", "مناسب لروتين تدليك الجسم", "يساعد على تنعيم الشعر وتقليل مظهر الهيشان"],
      benefitsEn: ["Helps moisturize dry skin", "Leaves skin feeling soft and supple", "Suits a body massage routine", "Helps soften hair and reduce the look of frizz"],
      howToUseAr: "للبشرة: يدلك على الجسم بعد الاستحمام. للشعر: يوضع على الأطراف أو يستخدم كحمام زيت قبل الغسيل. للتدليك: يستخدم مباشرة بكمية مناسبة.", howToUseEn: "Skin: massage over the body after a bath. Hair: on the ends or as an oil bath before washing. Massage: use directly in a suitable amount.",
      tipAr: "يمكن استخدامه كزيت ناقل لتخفيف بعض الزيوت العطرية.", tipEn: "It can be used as a carrier oil to dilute some aromatic oils.",
      options: [{ size: '30ml', priceEGP: 99 }, { size: '60ml', priceEGP: 130 }],
    },
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "coconut-oil",
      nameAr: "زيت جوز الهند العضوي", nameEn: "Organic Coconut Oil",
      mainIngredientAr: "جوز الهند", mainIngredientEn: "Coconut",
      ingredientsAr: "جوز الهند", ingredientsEn: "Coconut",
      descriptionAr: "العناية الطبيعية بالشعر الجاف تبدأ من الترطيب والتغذية! يُعد زيت جوز الهند من أشهر الزيوت المستخدمة للعناية بالشعر، وتُظهر الأبحاث قدرته على تقليل فقدان البروتين من الشعر عند استخدامه قبل الغسيل أو بعده.",
      descriptionEn: "Natural care for dry hair starts with moisture and nourishment. Coconut oil is one of the most used oils in hair care, and research shows it can reduce protein loss from hair whether used before or after washing.",
      benefitsAr: ["يساعد على تقليل فقدان البروتين من الشعر", "يمنح الشعر الجاف ملمسًا أكثر نعومة", "يساعد على ترطيب المناطق الجافة من الجسم", "مناسب لحمامات الزيت والعناية بالأطراف"],
      benefitsEn: ["Helps reduce protein loss from hair", "Leaves dry hair feeling softer", "Helps moisturize dry areas of the body", "Suited to oil baths and end care"],
      howToUseAr: "للشعر: يوضع قبل الاستحمام على الشعر والأطراف، ثم يُغسل جيدًا. للجسم: تدلك كمية مناسبة على المناطق الجافة. للأطراف: تستخدم قطرات قليلة حسب احتياج الشعر.", howToUseEn: "Hair: apply to hair and ends before washing, then rinse well. Body: massage a suitable amount onto dry areas. Ends: a few drops as the hair needs.",
      tipAr: "ابدأ بكمية قليلة؛ فقد يكون قوامه ثقيلًا على بعض أنواع الشعر.", tipEn: "Start with a little; it can feel heavy on some hair types.",
      options: [{ size: '30ml', priceEGP: 70 }, { size: '60ml', priceEGP: 99 }],
    },
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "jojoba-oil",
      nameAr: "زيت الجوجوبا العضوي", nameEn: "Organic Jojoba Oil",
      mainIngredientAr: "جوجوبا", mainIngredientEn: "Jojoba",
      ingredientsAr: "جوجوبا", ingredientsEn: "Jojoba",
      descriptionAr: "توازن طبيعي في روتين العناية بالبشرة والشعر! يتميز زيت الجوجوبا بتركيبته الشمعية السائلة القريبة من بعض مكونات الزيوت الطبيعية الموجودة على سطح البشرة، مما يجعله خيارًا مميزًا في مستحضرات الترطيب والعناية اليومية.",
      descriptionEn: "Natural balance in a skin and hair routine. Jojoba oil has a liquid wax structure close to some of the natural oils found on the skin surface, which makes it a considered choice in moisturizing and everyday care.",
      benefitsAr: ["يساعد على ترطيب البشرة", "مناسب لروتين العناية بالبشرة الدهنية والمختلطة حسب تحمل البشرة", "يساعد على تنعيم الشعر وتقليل مظهر الجفاف", "مناسب لتدليك البشرة وفروة الرأس"],
      benefitsEn: ["Helps moisturize the skin", "Suits a routine for oily and combination skin, as the skin tolerates it", "Helps soften hair and reduce the look of dryness", "Suitable for skin and scalp massage"],
      howToUseAr: "للبشرة: توضع قطرات قليلة على بشرة نظيفة. للشعر: يستخدم على الأطراف أو ضمن حمام الزيت. للتدليك: يستخدم بكمية مناسبة.", howToUseEn: "Skin: a few drops on clean skin. Hair: on the ends or in an oil bath. Massage: in a suitable amount.",
      tipAr: "اختبره على منطقة صغيرة أولًا إذا كانت بشرتك معرضة للتحسس.", tipEn: "Test it on a small area first if your skin is sensitive.",
      options: [{ size: '30ml', priceEGP: 70 }, { size: '60ml', priceEGP: 99 }],
    },
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "olive-oil",
      nameAr: "زيت الزيتون", nameEn: "Olive Oil",
      mainIngredientAr: "زيتون", mainIngredientEn: "Olive",
      ingredientsAr: "زيتون", ingredientsEn: "Olive",
      descriptionAr: "من الطبيعة إلى روتين العناية! زيت الزيتون غني بالأحماض الدهنية ومركبات مضادة للأكسدة، ويُستخدم تقليديًا في العناية بالشعر والبشرة، خاصة للمساعدة على تنعيم المناطق الجافة ومنحها ملمسًا أكثر مرونة.",
      descriptionEn: "From nature into a care routine. Olive oil is rich in fatty acids and antioxidant compounds and is used traditionally in hair and skin care, especially to help soften dry areas and give them a more supple feel.",
      benefitsAr: ["يساعد على ترطيب البشرة الجافة", "يمنح الشعر ملمسًا أكثر نعومة", "مناسب لحمامات الزيت قبل الاستحمام", "يساعد على تنعيم المناطق الخشنة من الجسم"],
      benefitsEn: ["Helps moisturize dry skin", "Leaves hair feeling softer", "Suited to oil baths before washing", "Helps soften rough areas of the body"],
      howToUseAr: "للشعر: يوضع على الأطراف أو كحمام زيت قبل الغسيل. للجسم: تدلك كمية قليلة على المناطق الجافة. لليدين والقدمين: يستخدم ضمن روتين الترطيب.", howToUseEn: "Hair: on the ends or as an oil bath before washing. Body: massage a little onto dry areas. Hands and feet: part of a moisturizing routine.",
      tipAr: "استخدم كمية معتدلة؛ فقوامه أثقل من بعض الزيوت الأخرى.", tipEn: "Use a moderate amount; it is heavier than some other oils.",
      options: [{ size: '30ml', priceEGP: 70 }, { size: '60ml', priceEGP: 99 }],
    },
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "watercress-oil",
      nameAr: "زيت الجرجير", nameEn: "Watercress Oil",
      mainIngredientAr: "جرجير", mainIngredientEn: "Watercress",
      ingredientsAr: "جرجير", ingredientsEn: "Watercress",
      descriptionAr: "اختيار مميز لمحبي العناية الطبيعية بالشعر! يشتهر زيت الجرجير في وصفات العناية التقليدية بالشعر، ويُستخدم لتغذية الشعر وتنعيمه وتحسين مظهره، خاصة عند إدخاله في روتين حمامات الزيت المنتظمة.",
      descriptionEn: "A considered choice for lovers of natural hair care. Watercress oil is well known in traditional hair care, used to nourish, soften and improve the look of hair, especially within a regular oil bath routine.",
      benefitsAr: ["يساعد على تنعيم الشعر الجاف", "يمنح الشعر مظهرًا أكثر لمعانًا وحيوية", "يدخل في وصفات العناية بالشعر وفروة الرأس", "يساعد على تقليل مظهر الجفاف والهيشان"],
      benefitsEn: ["Helps soften dry hair", "Leaves hair looking shinier and more alive", "Features in hair and scalp care blends", "Helps reduce the look of dryness and frizz"],
      howToUseAr: "يوزع على الشعر والأطراف، أو يستخدم كحمام زيت قبل الاستحمام، ثم يُغسل بالشامبو.", howToUseEn: "Spread over hair and ends, or use as an oil bath before a bath, then wash out with shampoo.",
      tipAr: "الانتظام في روتين العناية المناسب أهم من استخدام كميات كبيرة في المرة الواحدة.", tipEn: "A consistent routine matters more than using large amounts at once.",
      options: [{ size: '30ml', priceEGP: 80 }, { size: '60ml', priceEGP: 110 }],
    },
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "lavender-oil",
      nameAr: "زيت اللافندر", nameEn: "Lavender Oil",
      mainIngredientAr: "لافندر", mainIngredientEn: "Lavender",
      ingredientsAr: "لافندر", ingredientsEn: "Lavender",
      descriptionAr: "لحظات من الهدوء تبدأ برائحة اللافندر! يتميز زيت اللافندر برائحته الزهرية الهادئة، ويُعد من أشهر الزيوت العطرية المستخدمة في عالم الاسترخاء والعلاج بالروائح والتركيبات العطرية.",
      descriptionEn: "Quiet moments that begin with the scent of lavender. Lavender oil has a calm floral note and is one of the best known aromatic oils used for relaxation, in scent work and in fragrance blends.",
      benefitsAr: ["يساعد على خلق أجواء هادئة ومريحة", "مناسب لروتين الاسترخاء قبل النوم", "يدخل في تركيبات زيوت التدليك والعناية بالجسم", "يستخدم في صناعة العطور والمنتجات العطرية المنزلية", "يضيف لمسة عطرية مميزة لتركيبات العناية بالشعر والبشرة"],
      benefitsEn: ["Helps create a calm, comfortable atmosphere", "Suits a relaxing routine before sleep", "Features in massage and body care blends", "Used in fragrance and home scent products", "Adds a distinctive note to hair and skin care blends"],
      howToUseAr: "للفواحة: وفق تعليمات جهاز نشر الزيوت العطرية. للتركيبات: يضاف بتركيز مناسب حسب نوع المنتج. للتدليك: يجب التأكد من ملاءمة التركيز وطريقة التخفيف قبل الاستخدام على الجلد.", howToUseEn: "Diffuser: follow the diffuser instructions. Blends: add at a concentration suited to the product. Massage: check the concentration and dilution before use on skin.",
      tipAr: "اجعل رائحة اللافندر جزءًا من روتينك المسائي الهادئ.", tipEn: "Make the lavender scent part of a quiet evening routine.",
      options: [{ size: '30ml', priceEGP: 80 }, { size: '60ml', priceEGP: 110 }],
    },
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "castor-oil",
      nameAr: "زيت الخروع", nameEn: "Castor Oil",
      mainIngredientAr: "خروع", mainIngredientEn: "Castor",
      ingredientsAr: "خروع", ingredientsEn: "Castor",
      descriptionAr: "قوام غني وعناية مكثفة! يشتهر زيت الخروع بقوامه الكثيف وتركيبته الغنية بحمض الريسينوليك، ويُستخدم في روتين العناية بالشعر والحواجب لترطيبها وتنعيمها وتحسين مظهرها.",
      descriptionEn: "A rich texture and concentrated care. Castor oil is known for its thick consistency and its ricinoleic acid content, and is used in hair and brow routines to moisturize, soften and improve their look.",
      benefitsAr: ["يساعد على ترطيب الشعر الجاف", "يمنح الشعر مظهرًا أكثر نعومة", "مناسب للعناية بالحواجب", "يدخل في تركيبات زيوت الشعر والخلطات الطبيعية", "يساعد على تنعيم المناطق الجافة من البشرة"],
      benefitsEn: ["Helps moisturize dry hair", "Leaves hair looking softer", "Suited to brow care", "Features in hair oil blends and natural mixes", "Helps soften dry areas of the skin"],
      howToUseAr: "للشعر: يمكن مزجه بزيت أخف مثل اللوز الحلو لتسهيل توزيعه. للحواجب: تستخدم كمية صغيرة جدًا مع تجنب ملامسة العينين. للبشرة: يستخدم بكمية محدودة على منطقة صغيرة.", howToUseEn: "Hair: mix with a lighter oil such as sweet almond to spread it easily. Brows: a very small amount, avoiding the eyes. Skin: a limited amount on a small area.",
      tipAr: "بسبب قوامه الكثيف، يفضل مزجه بزيت ناقل أخف عند استخدامه على مساحات واسعة.", tipEn: "Because it is thick, mix it with a lighter carrier oil when using it over larger areas.",
      options: [{ size: '30ml', priceEGP: 60 }, { size: '60ml', priceEGP: 95 }],
    },
    {
      cat: 'natural-oils', image: 'oil-bottle.svg', slug: "saad-oil",
      nameAr: "زيت السعد", nameEn: "Saad Oil",
      mainIngredientAr: "سعد", mainIngredientEn: "Cyperus (saad)",
      ingredientsAr: "سعد", ingredientsEn: "Cyperus (saad)",
      descriptionAr: "من أشهر الزيوت المستخدمة في وصفات العناية التقليدية بالبشرة بعد إزالة الشعر! يُعرف زيت السعد بمكانته في روتينات العناية بالجسم، ويُستخدم لتدليك البشرة وترطيبها بعد إزالة الشعر.",
      descriptionEn: "One of the best known oils in traditional skin care after hair removal. Saad oil holds a place in body care routines and is used to massage and moisturize the skin after hair removal.",
      benefitsAr: ["يساعد على ترطيب البشرة بعد إزالة الشعر", "يمنح الجلد ملمسًا ناعمًا", "يدخل في روتين العناية بالجسم", "مناسب للتدليك والعناية بالمناطق الجافة"],
      benefitsEn: ["Helps moisturize skin after hair removal", "Leaves skin feeling soft", "Part of a body care routine", "Suited to massage and dry areas"],
      howToUseAr: "بعد إزالة الشعر وتنظيف البشرة وتجفيفها وهدوء الجلد، توضع كمية مناسبة وتدلك بلطف على البشرة السليمة.", howToUseEn: "After hair removal, once the skin is clean, dry and settled, apply a suitable amount and massage gently onto healthy skin.",
      tipAr: "لا يستخدم مباشرة على الجلد المتهيج أو المجروح.", tipEn: "Do not use it directly on irritated or broken skin.",
      options: [{ size: '30ml', priceEGP: 65 }, { size: '60ml', priceEGP: 99 }],
    },
  ];
  return [...oils, ...core];
}

module.exports = { categories, buildProducts };
