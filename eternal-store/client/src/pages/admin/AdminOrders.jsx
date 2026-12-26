import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLang } from '../../context/LangContext';
import { adminApi } from '../../api/client';
import useApi, { useDocumentTitle } from '../../hooks/useApi';
import { Loading, ErrorBox, EmptyBox } from '../../components/ui/States';
import { ArrowIcon } from '../../components/ui/Icons';

const STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const PAGE_SIZE = 20;

const fmtDate = (v, lang) =>
  new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    timeZone: 'Africa/Cairo',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(v));

export function StatusBadge({ status, t }) {
  const tone = {
    new: 'bg-olive-deep text-cream',
    confirmed: 'border border-olive-deep text-olive-deep',
    shipped: 'border border-ink/40 text-ink',
    delivered: 'bg-beige text-ink border border-olive-deep/40',
    cancelled: 'border border-ink/30 text-ink/60',
  }[status] || 'border border-ink/30 text-ink';
  return <span className={`inline-block px-2 py-0.5 text-xs font-semibold ${tone}`}>{t(`admin.orders.status.${status}`)}</span>;
}

export default function AdminOrders() {
  const { t, lang } = useLang();
  useDocumentTitle(`${t('admin.orders.title')} — Eternal`);
  const [sp, setSp] = useSearchParams();
  const status = sp.get('status') || 'all';
  const page = Math.max(1, parseInt(sp.get('page'), 10) || 1);
  const [q, setQ] = useState(sp.get('q') || '');
  const [search, setSearch] = useState(sp.get('q') || '');
  const [confirmId, setConfirmId] = useState(null); // the order the panel is asking about
  const [busyId, setBusyId] = useState(null);
  const [flash, setFlash] = useState(null);

  const params = useMemo(() => ({ status, q: search, page, limit: PAGE_SIZE }), [status, search, page]);
  const res = useApi((s) => adminApi.orders(params, s), JSON.stringify(params), { keepPrevious: true });

  const setStatus = (value) => {
    const next = new URLSearchParams(sp);
    if (value === 'all') next.delete('status');
    else next.set('status', value);
    next.delete('page');
    setSp(next, { replace: true });
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(sp);
    const v = q.trim();
    if (v) next.set('q', v);
    else next.delete('q');
    next.delete('page');
    setSp(next, { replace: true });
    setSearch(v);
  };

  const goPage = (p) => {
    const next = new URLSearchParams(sp);
    if (p <= 1) next.delete('page');
    else next.set('page', String(p));
    setSp(next, { replace: true });
  };

  const remove = async (id) => {
    setBusyId(id);
    setFlash(null);
    try {
      await adminApi.deleteOrder(id);
      setConfirmId(null);
      setFlash({ type: 'ok', text: t('admin.orders.deleted') });
      res.reload();
    } catch (err) {
      if (err.status === 401) return;
      setFlash({ type: 'error', text: t('admin.orders.deleteFail') });
    } finally {
      setBusyId(null);
    }
  };

  const counts = res.data?.counts;
  const orders = res.data?.orders || [];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold text-olive-deep">{t('admin.orders.title')}</h1>
        {res.data && <p className="text-sm text-ink/80">{t('admin.orders.count', { n: res.data.total })}</p>}
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t('admin.orders.title')}>
        {['all', ...STATUSES].map((s) => {
          const n = s === 'all' ? counts?.all : counts?.[s];
          const on = status === s;
          return (
            <button key={s} type="button" aria-pressed={on} onClick={() => setStatus(s)}
              className={`min-h-[40px] border px-3 py-1.5 text-sm font-semibold ${on ? 'border-olive-deep bg-olive-deep text-cream' : 'border-olive-deep/60 text-olive-deep hover:bg-beige'}`}>
              {s === 'all' ? t('admin.orders.all') : t(`admin.orders.status.${s}`)}
              {typeof n === 'number' ? ` (${n})` : ''}
            </button>
          );
        })}
      </div>

      <form onSubmit={submitSearch} className="mt-4 flex max-w-md gap-2">
        <label htmlFor="order-q" className="sr-only">{t('admin.orders.filter')}</label>
        <input id="order-q" className="field flex-1" placeholder={t('admin.orders.filter')} value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="submit" className="btn-ghost">{t('shop.searchLabel')}</button>
      </form>

      {flash && (
        <p role={flash.type === 'error' ? 'alert' : 'status'}
          className={`mt-4 border p-3 font-semibold ${flash.type === 'error' ? 'border-ink bg-beige' : 'border-olive-deep bg-cream'}`}>
          {flash.text}
        </p>
      )}

      {res.loading && !res.data && <Loading />}
      {res.error && <ErrorBox onRetry={res.reload} />}
      {res.data && orders.length === 0 && (
        <div className="mt-6"><EmptyBox title={search || status !== 'all' ? t('admin.orders.noMatch') : t('admin.orders.empty')} /></div>
      )}

      {orders.length > 0 && (
        <ul className="mt-5">
          {orders.map((o) => (
            <li key={o._id} className="rule flex flex-wrap items-center gap-3 py-3" data-testid="admin-order-row">
              <Link to={`/admin/orders/${o._id}`} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1 hover:bg-beige/40">
                <span className="font-bold text-olive-deep" dir="ltr">{o.code}</span>
                <StatusBadge status={o.status} t={t} />
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block font-semibold">{o.customer.name}</span>
                  <span className="block text-sm text-ink/80" dir="ltr">{o.customer.phone}</span>
                </span>
                <span className="text-sm text-ink/80">{lang === 'ar' ? o.customer.governorateAr : o.customer.governorateEn}</span>
                <span className="text-sm text-ink/80">{fmtDate(o.createdAt, lang)}</span>
                <span className="text-sm text-ink/80">{o.itemCount} ×</span>
                <span className="font-bold"><bdi>{o.totalEGP} {t('currency')}</bdi></span>
                <ArrowIcon width={16} height={16} className="text-olive-deep" />
              </Link>
              {confirmId === o._id ? (
                <span className="flex items-center gap-2">
                  <button type="button" onClick={() => remove(o._id)} disabled={busyId === o._id}
                    className="min-h-[40px] border border-ink bg-ink px-2 py-1 text-xs font-semibold text-cream disabled:opacity-60">
                    {t('admin.common.confirmDelete')}
                  </button>
                  <button type="button" onClick={() => setConfirmId(null)} className="min-h-[40px] px-2 text-xs font-semibold text-olive-deep underline underline-offset-4">
                    {t('admin.common.cancel')}
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmId(o._id)}
                  aria-label={`${t('admin.common.delete')} ${o.code}`}
                  className="min-h-[40px] px-2 text-xs font-semibold text-ink/70 underline underline-offset-4 hover:text-ink">
                  {t('admin.common.delete')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {res.data && res.data.pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
          <button type="button" className="pager" disabled={page <= 1} onClick={() => goPage(page - 1)}>{t('shop.prev')}</button>
          <span className="px-1 text-xs text-ink/80">{t('shop.page', { p: page, n: res.data.pages })}</span>
          <button type="button" className="pager" disabled={page >= res.data.pages} onClick={() => goPage(page + 1)}>{t('shop.next')}</button>
        </nav>
      )}
    </div>
  );
}
