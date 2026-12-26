// The order code a customer reads back over the phone: ET-261226-8F3K.
// Crockford-ish alphabet: no vowels (no accidental words), no 0/O/1/I (nothing misheard).
// 32^4 = 1,048,576 codes per day, and the route retries on the unique index if one ever collides.
const crypto = require('crypto');

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const BODY_LENGTH = 4;

const body = (n = BODY_LENGTH) =>
  Array.from({ length: n }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');

const datePart = (d = new Date()) =>
  [String(d.getFullYear()).slice(2), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('');

const newCode = (d = new Date()) => `ET-${datePart(d)}-${body()}`;

module.exports = { newCode, datePart, body, ALPHABET, PATTERN: /^ET-\d{6}-[2-9A-HJ-NP-Z]{4}$/ };
