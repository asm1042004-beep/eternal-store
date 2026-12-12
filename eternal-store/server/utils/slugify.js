// Latin + Arabic friendly slug. Product/category slugs are normally supplied as English kebab-case.
module.exports = function slugify(input = '') {
  return String(input)
    .normalize('NFKD')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
};
