import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../../context/LangContext';
import { adminApi, api } from '../../api/client';
import useApi, { useDocumentTitle } from '../../hooks/useApi';
import { Loading, ErrorBox, EmptyBox } from '../../components/ui/States';
import { Flash, Switch } from '../../components/admin/Fields';

async function fetchAll(signal) {
  const all = [];
  for (let page = 1; ; page += 1) {
    const r = await api.products({ limit: 60, page, sort: 'newest' }, signal);
    all.push(...r.products);
    if (page >= r.pages) return all;
  }
}

export default function AdminProducts() {
  const { t, L } = useLang();
  useDocumentTitle(`${t('admin.products.title')} — Eternal`);
  const location = useLocation();
  const res = useApi(fetchAll, 'admin-products');
  const [overrides, setOverrides] = useState({}); // id -> { flag: bool } while/after toggling
  const [removed, setRemoved] = useState(new Set());
  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [filter, setFilter] = useState('');
  const [flash, setFlash] = useState(location.state?.saved ? { type: 'ok', text: t('admin.products.saved') } : null);

  const rows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return (res.data || [])
      .filter((p) => !removed.has(p._id))
      .map((p) => ({ ...p, ...(overrides[p._id] || {}) }))
      .filter((p) => !q || [p.nameAr, p.nameEn, p.slug].some((v) => v.toLowerCase().includes(q)));
  }, [res.data, overrides, removed, filter]);

  const toggle = async (p, flag, value) => {
    setFlash(null);
    setOverrides((o) => ({ ...o, [p._id]: { ...o[p._id], [flag]: value } })); // optimistic
    try {
      await adminApi.setFlags(p._id, { [flag]: value });
    } catch (e) {
      if (e.status !== 401) setFlash({ type: 'error', text: t('admin.products.toggleFail') });
      setOverrides((o) => ({ ...o, [p._id]: { ...o[p._id], [flag]: !value } }));
    }
  };

  const del = async (p) => {
    setBusyId(p._id);
    setFlash(null);
    try {
      await adminApi.deleteProduct(p._id);
      setRemoved((s) => new Set(s).add(p._id));
      setFlash({ type: 'ok', text: t('admin.products.deleted') });
    } catch (e) {
      if (e.status !== 401) setFlash({ type: 'error', text: t('admin.products.deleteFail') });
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold text-olive-deep">{t('admin.products.title')}</h1>
        <Link to="/admin/products/new" className="btn-primary">{t('admin.products.new')}</Link>
      </div>
      <div className="mt-5 max-w-sm">
        <label htmlFor="admin-filter" className="sr-only">{t('admin.products.filter')}</label>
        <input id="admin-filter" className="field" placeholder={t('admin.products.filter')} value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      <div className="mt-4" aria-live="polite"><Flash flash={flash} /></div>

      {res.loading && <Loading />}
      {res.error && <ErrorBox onRetry={res.reload} />}
      {res.data && rows.length === 0 && <EmptyBox title={res.data.length ? t('admin.products.noMatch') : t('admin.products.empty')} />}
      {res.data && rows.length > 0 && (
        <>
          <p className="mb-2 text-sm text-ink/80">{t('admin.products.count', { n: rows.length })}</p>
          <ul>
            {rows.map((p) => {
              const prices = p.options.map((o) => o.priceEGP);
              const price = Math.min(...prices) === Math.max(...prices) ? `${prices[0]}` : `${Math.min(...prices)}–${Math.max(...prices)}`;
              return (
                <li key={p._id} className="rule flex flex-wrap items-center gap-x-4 gap-y-1 py-3" data-testid="admin-product-row">
                  <img src={p.images?.[0]} alt="" width="48" height="60" loading="lazy" className="h-[60px] w-12 shrink-0 bg-beige/50 object-cover" />
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-bold text-olive-deep">{L(p, 'name')}</p>
                    <p className="text-sm text-ink/80"><bdi>{p.slug}</bdi> · {L(p.category, 'name')} · <bdi>{price} EGP</bdi></p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4">
                    <Switch checked={!!p.isFeatured} label={t('admin.products.featured')} onChange={(v) => toggle(p, 'isFeatured', v)} />
                    <Switch checked={!!p.isBestSeller} label={t('admin.products.best')} onChange={(v) => toggle(p, 'isBestSeller', v)} />
                    <Switch checked={!!p.inStock} label={t('admin.products.inStock')} onChange={(v) => toggle(p, 'inStock', v)} />
                  </div>
                  <div className="flex items-center gap-2">
                    <Link to={`/admin/products/${p._id}`} className="btn-ghost px-3 py-1.5 text-sm" aria-label={t('admin.products.editName', { name: L(p, 'name') })}>{t('admin.common.edit')}</Link>
                    {confirmId === p._id ? (
                      <>
                        <button type="button" disabled={busyId === p._id} onClick={() => del(p)} className="btn-primary px-3 py-1.5 text-sm">{t('admin.common.confirmDelete')}</button>
                        <button type="button" onClick={() => setConfirmId(null)} className="btn-ghost px-3 py-1.5 text-sm">{t('admin.common.cancel')}</button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setConfirmId(p._id)} className="btn-ghost px-3 py-1.5 text-sm" aria-label={t('admin.products.deleteName', { name: L(p, 'name') })}>{t('admin.common.delete')}</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
