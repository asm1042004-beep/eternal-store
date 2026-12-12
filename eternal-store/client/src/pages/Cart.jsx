import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { useCart, lineKey, MAX_QTY } from '../context/CartContext';
import { api, waLink } from '../api/client';
import { useDocumentTitle } from '../hooks/useApi';
import { buildOrderMessage } from '../utils/orderMessage';
import Price from '../components/ui/Price';
import { Loading, ErrorBox, EmptyBox } from '../components/ui/States';
import { WhatsAppIcon, ArrowIcon } from '../components/ui/Icons';

export default function Cart() {
  const { t, lang } = useLang();
  useDocumentTitle(`${t('cart.title')} — Eternal`);
  const { items, setQty, remove, clear, syncPrices } = useCart();

  const [check, setCheck] = useState(null); // latest server answer
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [notice, setNotice] = useState(null); // { changes, fromOrder }
  const [busy, setBusy] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [waUrl, setWaUrl] = useState('');
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Ask the server for live prices/stock. Returns { res, changes } where changes = lines whose price differs from what the shopper saw.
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
    syncPrices(fresh);
    setCheck(res);
    return { res, changes };
  }, [lang, syncPrices]);

  const idsKey = items.map(lineKey).join('|');
  useEffect(() => {
    if (!itemsRef.current.length) { setStatus('ready'); return undefined; }
    const ac = new AbortController();
    setStatus((s) => (check ? s : 'loading'));
    runCheck(ac.signal)
      .then(({ changes }) => { setStatus('ready'); setNotice(changes.length ? { changes, fromOrder: false } : null); })
      .catch((e) => { if (e.name !== 'AbortError') setStatus('error'); });
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  const retry = () => { setStatus('loading'); runCheck().then(({ changes }) => { setStatus('ready'); setNotice(changes.length ? { changes, fromOrder: false } : null); }).catch(() => setStatus('error')); };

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

  const order = async () => {
    setBusy(true); setOrderError(''); setWaUrl('');
    try {
      const { res, changes } = await runCheck();
      if (changes.length) { setNotice({ changes, fromOrder: true }); return; }
      setNotice(null);
      if (!res.allAvailable) return; // rows now show what is unavailable; ordering stays blocked
      const cfg = await api.config();
      if (!cfg.whatsappNumber) { setOrderError(t('cart.noNumber')); return; }
      const text = buildOrderMessage({
        items: res.items, total: res.total, lang,
        s: { hello: t('orderMsg.hello'), total: t('orderMsg.total'), bye: t('orderMsg.bye'), currency: t('currency') },
      });
      const url = waLink(cfg.whatsappNumber, text);
      setWaUrl(url);
      const w = window.open(url, '_blank');
      if (w) w.opener = null;
    } catch {
      setOrderError(t('cart.orderError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold text-olive-deep">{t('cart.title')}</h1>

      {notice && (
        <div role="alert" className="mb-5 border border-olive-deep bg-beige/60 p-4">
          <p className="font-semibold">{t('cart.pricesUpdated')}</p>
          <ul className="mt-1 list-disc ps-5">
            {notice.changes.map((c) => <li key={c.name}>{t('cart.priceChanged', { name: c.name, from: c.from, to: c.to })}</li>)}
          </ul>
          {notice.fromOrder && <p className="mt-2 font-semibold">{t('cart.reviewThenOrder')}</p>}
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
          <span className="font-bold text-olive-deep">{t('cart.total')}</span>
          <span data-testid="cart-total"><Price value={total} /></span>
        </p>
        {blocked && <p role="alert" className="mt-3 font-semibold">{t('cart.removeToOrder')}</p>}
        <button type="button" onClick={order} disabled={busy || blocked || total === 0} className="btn-primary mt-4 w-full">
          <WhatsAppIcon /> {busy ? t('cart.ordering') : t('cart.order')}
        </button>
        {orderError && <p role="alert" className="mt-3 font-semibold">{orderError}</p>}
        {waUrl && (
          <p role="status" className="mt-3 text-sm">
            {t('cart.opened')}{' '}
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-olive-deep underline underline-offset-4">{t('cart.notOpened')}</a>
          </p>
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
