import { useEffect } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AdminProvider, useAdmin } from '../../context/AdminContext';
import { useLang } from '../../context/LangContext';
import Wordmark from '../../components/ui/Wordmark';
import { Loading } from '../../components/ui/States';

// Provider + noindex for every /admin/* page.
export function AdminShell() {
  useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex, nofollow';
    document.head.appendChild(m);
    return () => m.remove();
  }, []);
  return (
    <AdminProvider>
      <Outlet />
    </AdminProvider>
  );
}

// Protected area: redirects to login unless the session cookie is valid.
export function RequireAdmin() {
  const { status, admin, logout } = useAdmin();
  const { t, toggle } = useLang();
  const location = useLocation();
  if (status === 'loading') return <div className="mx-auto max-w-6xl px-4 pt-8"><Loading label={t('admin.loading')} /></div>;
  if (status === 'out') return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;

  const linkCls = ({ isActive }) => `block py-2 font-semibold ${isActive ? 'border-b-2 border-olive-deep text-olive-deep' : 'text-ink/80 hover:text-olive-deep'}`;
  return (
    <div className="min-h-screen">
      <header className="border-b border-gold/70 bg-cream">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-3 text-olive-deep">
            <Wordmark height={30} />
            <span className="border border-olive-deep px-2 py-0.5 text-sm font-bold">{t('admin.nav.label')}</span>
          </div>
          <nav className="flex items-center gap-5" aria-label="Admin">
            <NavLink to="/admin/orders" className={linkCls}>{t('admin.nav.orders')}</NavLink>
            <NavLink to="/admin/products" className={linkCls}>{t('admin.nav.products')}</NavLink>
            <NavLink to="/admin/categories" className={linkCls}>{t('admin.nav.categories')}</NavLink>
            <NavLink to="/admin/shipping" className={linkCls}>{t('admin.nav.shipping')}</NavLink>
            <Link to="/" className="py-2 text-sm font-semibold text-olive-deep underline underline-offset-4">{t('admin.nav.store')}</Link>
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-ink/80 md:inline" dir="ltr">{admin?.email}</span>
            <button type="button" onClick={toggle} className="btn-ghost px-3 py-1.5 text-sm">{t('langToggle')}</button>
            <button type="button" onClick={logout} className="btn-ghost px-3 py-1.5 text-sm">{t('admin.nav.logout')}</button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
