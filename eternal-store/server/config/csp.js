// Content Security Policy for production. Kept in one place so the header and the tests agree.
// Product images may live on our own disk (/uploads/...) or on Cloudinary (secure_url), hence the
// extra image host. Fonts come from Google Fonts; everything else is same-origin.
const IMAGE_HOSTS = ["'self'", 'data:', 'https://res.cloudinary.com'];

const cspDirectives = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'"],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  fontSrc: ["'self'", 'https://fonts.gstatic.com'],
  imgSrc: IMAGE_HOSTS,
  connectSrc: ["'self'"],
  objectSrc: ["'none'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
  frameAncestors: ["'none'"],
};

module.exports = { cspDirectives, IMAGE_HOSTS };
