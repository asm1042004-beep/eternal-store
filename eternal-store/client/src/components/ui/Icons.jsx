const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false };

export const SearchIcon = (p) => (<svg {...base} {...p}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>);
export const MenuIcon = (p) => (<svg {...base} {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>);
export const CloseIcon = (p) => (<svg {...base} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>);
export const FilterIcon = (p) => (<svg {...base} {...p}><path d="M4 6h16M7 12h10M10 18h4" /></svg>);
// Chevron that points "forward" in the reading direction (flips under RTL via CSS class rtl:-scale-x-100).
export const ArrowIcon = (p) => (<svg {...base} {...p} className={`rtl:-scale-x-100 ${p.className || ''}`}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
export const WhatsAppIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M4 20l1.2-4A8 8 0 1 1 8 18.8L4 20z" />
    <path d="M9 9.2c.3 2.2 2.6 4.6 5 5.3l1.2-1.2-1.8-1-.8.7c-.9-.4-1.7-1.2-2.1-2.1l.7-.8-1-1.8L9 9.2z" />
  </svg>
);
export const CartIcon = (p) => (<svg {...base} {...p}><path d="M3 4h2.5l2 11h9.5l2-8H7" /><circle cx="9" cy="19" r="1.3" /><circle cx="16.5" cy="19" r="1.3" /></svg>);
export const CheckIcon = (p) => (<svg {...base} {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>);
