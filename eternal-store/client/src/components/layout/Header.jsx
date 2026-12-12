import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useLang } from '../../context/LangContext';
import { useCart } from '../../context/CartContext';
import Wordmark from '../ui/Wordmark';
import { MenuIcon, CloseIcon, CartIcon } from '../ui/Icons';

export default function Header() {
  const { t, toggle } = useLang();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  const links = [
    ['/', 'nav.home', true],
    ['/shop', 'nav.shop'],
    ['/about', 'nav.about'],
    ['/contact', 'nav.contact'],
  ];
  const linkCls = ({ isActive }) =>
    `block py-2 font-semibold ${isActive ? 'text-olive-deep border-b-2 border-olive-deep' : 'text-ink/80 hover:text-olive-deep'}`;

  return (
    <header className="sticky top-0 z-20 border-b border-gold/70 bg-cream">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" aria-label="Eternal" className="text-olive-deep">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {links.map(([to, key, end]) => (
            <NavLink key={to} to={to} end={end} className={linkCls}>{t(key)}</NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button type="button" onClick={toggle} className="btn-ghost px-3 py-1.5 text-sm" lang={t('langToggle') === 'English' ? 'en' : 'ar'}>
            {t('langToggle')}
          </button>
          <Link to="/cart" className="btn-ghost relative px-2.5" aria-label={count ? t('cart.itemsIn', { n: count }) : t('cart.title')}>
            <CartIcon />
            {count > 0 && (
              <span data-testid="cart-count" className="absolute -top-2 end-[-6px] min-w-5 rounded-full bg-olive-deep px-1.5 text-center text-xs font-bold leading-5 text-cream">{count}</span>
            )}
          </Link>
          <button
            type="button"
            className="btn-ghost px-2.5 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t('nav.close') : t('nav.menu')}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" className="border-t border-gold/70 px-4 pb-3 md:hidden" aria-label="Main">
          {links.map(([to, key, end]) => (
            <NavLink key={to} to={to} end={end} className={linkCls}>{t(key)}</NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
