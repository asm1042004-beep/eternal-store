import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { api } from '../api/client';
import useApi, { useDocumentTitle } from '../hooks/useApi';
import ProductCard from '../components/product/ProductCard';
import { CardSkeletons, ErrorBox, EmptyBox } from '../components/ui/States';
import { SearchIcon, FilterIcon } from '../components/ui/Icons';

const SORTS = ['newest', 'best', 'price-asc', 'price-desc'];
const PAGE_SIZE = 12;
const digits = (v) => v.replace(/\D/g, '').slice(0, 6);

// Local text state that commits to the URL after a pause, and follows the URL when it changes elsewhere.
function useCommitted(urlValue, commit, clean = (v) => v) {
  const [value, setValue] = useState(urlValue);
  useEffect(() => { setValue(urlValue); }, [urlValue]);
  useEffect(() => {
    if (value === urlValue) return undefined;
    const id = setTimeout(() => commit(value), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return [value, (v) => setValue(clean(v))];
}

export default function Shop() {
  const { t, L } = useLang();
  useDocumentTitle(t('titles.shop'));
  const [sp, setSp] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);

  const q = sp.get('q') || '';
  const category = sp.get('category') || '';
  const min = digits(sp.get('min') || '');
  const max = digits(sp.get('max') || '');
  const sort = SORTS.includes(sp.get('sort')) ? sp.get('sort') : 'newest';
  const page = Math.max(1, parseInt(sp.get('page'), 10) || 1);

  const update = (patch) => {
    const next = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v == null || (k === 'sort' && v === 'newest') || (k === 'page' && v === 1)) next.delete(k);
      else next.set(k, v);
    });
    if (!('page' in patch)) next.delete('page');
    setSp(next, { replace: true });
  };

  const [qInput, setQInput] = useCommitted(q, (v) => update({ q: v.trim() }));
  const [minInput, setMinInput] = useCommitted(min, (v) => update({ min: v }), digits);
  const [maxInput, setMaxInput] = useCommitted(max, (v) => update({ max: v }), digits);

  const cats = useApi((s) => api.categories(s), 'cats');
  const params = { search: q, category, minPrice: min, maxPrice: max, sort, page, limit: PAGE_SIZE };
  const list = useApi((s) => api.products(params, s), JSON.stringify(params), { keepPrevious: true });

  useEffect(() => {
    if (list.data && list.data.pages > 0 && page > list.data.pages) update({ page: list.data.pages });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.data]);

  const hasFilters = Boolean(q || category || min || max || sort !== 'newest');
  const clear = () => setSp({}, { replace: true });
  const total = list.data?.total ?? 0;

  const chip = (active) => `border px-3 py-1.5 text-sm font-semibold min-h-[40px] ${active ? 'border-olive-deep bg-olive-deep text-cream' : 'border-olive-deep/60 text-olive-deep hover:bg-beige'}`;

  return (
    <div>
      <h1 className="text-3xl font-bold text-olive-deep">{t('shop.title')}</h1>

      <div className="mt-5 flex gap-2">
        <div className="relative flex-1">
          <label htmlFor="shop-search" className="sr-only">{t('shop.searchLabel')}</label>
          <SearchIcon className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-olive-deep" />
          <input id="shop-search" type="search" value={qInput} onChange={(e) => setQInput(e.target.value.slice(0, 60))} placeholder={t('shop.search')} className="field ps-10" />
        </div>
        <button type="button" className="btn-ghost md:hidden" aria-expanded={showFilters} aria-controls="filters" onClick={() => setShowFilters((s) => !s)}>
          <FilterIcon /> {t('shop.filters')}
        </button>
      </div>

      <div id="filters" className={`${showFilters ? 'block' : 'hidden'} mt-4 space-y-4 border border-olive-deep/40 p-4 md:block md:border-0 md:p-0`}>
        <div role="group" aria-label={t('shop.category')} className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!category} className={chip(!category)} onClick={() => update({ category: '' })}>{t('shop.all')}</button>
          {(cats.data?.categories || []).map((c) => (
            <button key={c._id} type="button" aria-pressed={category === c.slug} className={chip(category === c.slug)} onClick={() => update({ category: c.slug })}>
              {L(c, 'name')}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <fieldset>
            <legend className="mb-1 text-sm font-semibold text-olive-deep">{t('shop.price')}</legend>
            <div className="flex items-center gap-2">
              <input aria-label={t('shop.min')} placeholder={t('shop.min')} inputMode="numeric" value={minInput} onChange={(e) => setMinInput(e.target.value)} className="field w-24" />
              <span aria-hidden="true">–</span>
              <input aria-label={t('shop.max')} placeholder={t('shop.max')} inputMode="numeric" value={maxInput} onChange={(e) => setMaxInput(e.target.value)} className="field w-24" />
            </div>
          </fieldset>
          <div>
            <label htmlFor="sort" className="mb-1 block text-sm font-semibold text-olive-deep">{t('shop.sort')}</label>
            <select id="sort" value={sort} onChange={(e) => update({ sort: e.target.value })} className="field">
              {SORTS.map((s) => <option key={s} value={s}>{t(`shop.sorts.${s}`)}</option>)}
            </select>
          </div>
          {hasFilters && <button type="button" onClick={clear} className="btn-ghost">{t('shop.clear')}</button>}
        </div>
      </div>

      <div className="rule mt-6 pt-4" aria-live="polite">
        {list.data && <p className="mb-4 text-sm text-ink/80">{t('shop.results', { n: total })}</p>}
        {list.error && !list.data && <ErrorBox onRetry={list.reload} />}
        {list.loading && !list.data && <CardSkeletons count={8} />}
        {list.data && total === 0 && (
          <EmptyBox
            title={t('shop.emptyTitle')}
            body={t('shop.emptyBody')}
            action={hasFilters && <button type="button" onClick={clear} className="btn-primary">{t('shop.clear')}</button>}
          />
        )}
        {list.data && total > 0 && (
          <div className={list.loading ? 'opacity-60' : ''}>
            <ul className="grid grid-cols-2 items-stretch gap-x-3 gap-y-6 md:grid-cols-4 md:gap-x-4 md:gap-y-8">
              {list.data.products.map((p, i) => <li key={p._id} className="flex"><ProductCard product={p} eager={i < 4} /></li>)}
            </ul>
            {list.data.pages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
                <button type="button" className="pager" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>{t('shop.prev')}</button>
                <span className="px-1 text-xs text-ink/80">{t('shop.page', { p: page, n: list.data.pages })}</span>
                <button type="button" className="pager" disabled={page >= list.data.pages} onClick={() => update({ page: page + 1 })}>{t('shop.next')}</button>
              </nav>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
