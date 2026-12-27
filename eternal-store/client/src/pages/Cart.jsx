import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { useCart, lineKey, MAX_QTY } from '../context/CartContext';
import { api } from '../api/client';
import { useDocumentTitle } from '../hooks/useApi';
import Price from '../components/ui/Price';
import { Loading, ErrorBox, EmptyBox } from '../components/ui/States';
import { ArrowIcon } from '../components/ui/Icons';

// The cart is the first step of the order: it re-checks prices and stock, then hands over to
// /checkout, which collects the delivery details and places the order.
export default function Cart() {
  const { t, lang } = useLang();
  useDocumentTitle(`${t('cart.title')} — Eternal`);
  const { items, setQty, remove, removeMany, clear, syncPrices } = useCart();

  const [check, setCheck] = useState(null); // latest server answer
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [notice, setNotice] = useState(null); // lines whose price moved since the shopper added them
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Ask the server for live prices/stock. Returns the answer and the lines whose price differs.
  const runCheck = useCallback(async (signal) => {
    const current = itemsRef.current;
    const res = await api.validateCart(current, signal);
    const changes = [];
    const fresh = {};
    res.items.forEach((r) => {
      const k = lineKey(r);
      const line = current.find((i) => lineKey(i) === k);
      if (r.priceEGP) fresh[k] = r.priceEGP;
      if (r.available && line && line.price && line.price !== r.priceEGP) {
        changes.push({ name: lang === 'ar' ? r.nameAr : r.nameEn, from: line.price, to: r.priceEGP });
      }
    });
    // A product that left the shop since it was added: forget the line instead of showing a row
    // nobody can buy, and say so once.
    const gone = res.missing || [];
    if (gone.length) removeMany(gone.map((m) => lineKey(m)));
    syncPrices(fresh);
    setCheck(res);
    return { res, changes, gone: gone.length };
  }, [lang, syncPrices, removeMany]);

  const idsKey = items.map(lineKey).join('|');
  useEffect(() => {
    if (!itemsRef.current.length) { setStatus('ready'); return undefined; }
    const ac = new AbortController();
    setStatus((s) => (check ? s : 'loading'));
    runCheck(ac.signal)
      .then(({ changes, gone }) => { setStatus('ready'); if (changes.length || gone) setNotice({ changes, gone }); })
      .catch((e) => { if (e.name !== 'AbortError') setStatus('error'); });
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  const retry = () => {
    setStatus('loading');
    runCheck()
      .then(({ changes, gone }) => { setStatus('ready'); if (changes.length || gone) setNotice({ changes, gone }); })
      .catch(() => setStatus('error'));
  };

  if (!items.length) {
    return (
      <div>
        <h1 className="mb-6 text-3xl font-bold text-olive-deep">{t('cart.title')}</h1>
        <EmptyBox title={t('cart.empty')} body={t('cart.emptyBody')} action={<Link to="/shop" className="btn-primary">{t('cart.continue')}</Link>} />
      </div>
    );
  }
  if (status === 'error' && !check) return <ErrorBox onRetry={retry} />;
  if (!check) return <Loading label={t('cart.checking')} />;

  const rows = items
    .map((line) => ({ line, data: check.items.find((r) => lineKey(r) === lineKey(line)) }))
    .filter((r) => r.data);
  const total = rows.reduce((sum, { line, data }) => (data.available ? sum + data.priceEGP * line.qty : sum), 0);
  const blocked = rows.some(({ data }) => !data.available);

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold text-olive-deep">{t('cart.title')}</h1>

      {notice && (
        <div role="alert" className="mb-5 border border-olive-deep bg-beige/60 p-4">
          {notice.gone > 0 && <p className="font-semibold">{t('cart.removedGone')}</p>}
          {notice.changes.length > 0 && (
            <>
              <p className="font-semibold">{t('cart.pricesUpdated')}</p>
              <ul className="mt-1 list-disc ps-5">
                {notice.changes.map((c) => <li key={c.name}>{t('cart.priceChanged', { name: c.name, from: c.from, to: c.to })}</li>)}
              </ul>
            </>
          )}
        </div>
      )}

      <ul>
        {rows.map(({ line, data }) => {
          const key = lineKey(line);
          const ok = data.available;
          return (
            <li key={key} className="rule flex gap-3 py-4" data-testid="cart-row">
              <Link to={data.slug ? `/product/${data.slug}` : '/shop'} className="shrink-0">
                {data.image
                  ? <img src={data.image} alt="" width="72" height="90" loading="lazy" className={`h-[90px] w-[72px] bg-beige/50 object-cover ${ok ? '' : 'opacity-50'}`} />
                  : <div className="h-[90px] w-[72px] bg-beige/50" />}
              </Link>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-olive-deep">{(lang === 'ar' ? data.nameAr : data.nameEn) || t('cart.gone')}</p>
                {data.label && <p className="text-sm font-semibold"><bdi>{data.label}</bdi></p>}
                {data.size && <p className="text-sm"><bdi>{data.size}</bdi></p>}
                {ok ? (
                  <p className="text-sm text-ink/80">{t('cart.unit')}: <Price value={data.priceEGP} /></p>
                ) : (
                  <p role="status" className="mt-1 inline-block bg-ink px-2 py-0.5 text-sm font-semibold text-cream">
                    {data.reason === 'NOT_FOUND' ? t('cart.gone') : t('cart.outOfStock')}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center border border-olive-deep/60" role="group" aria-label={t('cart.qty')}>
                    <button type="button" className="min-h-[44px] w-11 text-xl font-semibold disabled:opacity-40" aria-label={t('cart.decrease')} disabled={!ok || line.qty <= 1} onClick={() => setQty(key, line.qty - 1)}>−</button>
                    <span className="min-w-8 text-center font-semibold" aria-live="polite" data-testid="qty">{line.qty}</span>
                    <button type="button" className="min-h-[44px] w-11 text-xl font-semibold disabled:opacity-40" aria-label={t('cart.increase')} disabled={!ok || line.qty >= MAX_QTY} onClick={() => setQty(key, line.qty + 1)}>+</button>
                  </div>
                  <button type="button" onClick={() => remove(key)} className="min-h-[44px] px-2 text-sm font-semibold text-olive-deep underline underline-offset-4">{t('cart.remove')}</button>
                </div>
              </div>
              {ok && (
                <div className="shrink-0 text-end">
                  <p className="text-xs text-ink/80">{t('cart.lineTotal')}</p>
                  <Price value={data.priceEGP * line.qty} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="rule mt-2 max-w-md pt-4 md:ms-auto">
        <p className="flex items-baseline justify-between text-xl">
          <span className="font-bold text-olive-deep">{t('cart.subtotal')}</span>
          <span data-testid="cart-total"><Price value={total} /></span>
        </p>
        <p className="mt-1 text-sm text-ink/80">{t('cart.shippingNote')}</p>
        {blocked && <p role="alert" className="mt-3 font-semibold">{t('cart.removeToOrder')}</p>}
        {blocked ? (
          <button type="button" disabled className="btn-primary mt-4 w-full disabled:cursor-not-allowed disabled:border-ink/40 disabled:bg-transparent disabled:text-ink/70">
            {t('cart.checkout')} <ArrowIcon width={16} height={16} />
          </button>
        ) : (
          <Link to="/checkout" className="btn-primary mt-4 w-full">{t('cart.checkout')} <ArrowIcon width={16} height={16} /></Link>
        )}
        <p className="mt-4 text-sm text-ink/80">{t('cart.note')}</p>
        <div className="mt-4 flex items-center justify-between">
          <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-semibold text-olive-deep underline-offset-4 hover:underline">{t('cart.continue')} <ArrowIcon width={16} height={16} /></Link>
          <button type="button" onClick={clear} className="min-h-[44px] text-sm font-semibold text-olive-deep underline underline-offset-4">{t('cart.clear')}</button>
        </div>
      </div>
    </div>
  );
}
