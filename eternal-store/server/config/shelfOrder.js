// The order the shop grid uses by default (`sort=shelf`).
//
// Every product photo is shot on the same beige backdrop, so two bottles with the same label colour
// read as twins when they sit side by side. The shelf therefore alternates label colour and category
// instead of showing the catalogue in creation order: next to each card is a card that looks different.
// A product missing from this list (one added from the admin panel) follows the listed ones, newest first.
//
// When the catalogue changes, re-cut the list so neighbours still differ in label colour and category.
// The label colour of each card is written next to it to make that checkable at a glance.
const SHELF_ORDER = [
  'argan-oil', // orange label
  'natural-powder-body-scrub', // white jar
  'rosemary-oil', // green label
  'amrita-hair-growth', // orange label
  'watercress-oil', // green label
  'saad-oil', // orange label
  'lavender-oil', // purple label
  'camel-milk-cream', // white and pink jar
  'coconut-oil', // orange label
  'tea-tree-oil', // green label
  'jojoba-oil', // dark brown label
  'sweet-almond-oil', // orange label
  'olive-oil', // green label
  'castor-oil', // orange label
];

module.exports = SHELF_ORDER;
