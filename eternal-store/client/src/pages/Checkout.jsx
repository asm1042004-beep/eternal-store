import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { useCart, lineKey } from '../context/CartContext';
import { api, waLink } from '../api/client';
import useApi, { useDocumentTitle } from '../hooks/useApi';
import { buildOrderMessage } from '../utils/orderMessage';
import Price from '../components/ui/Price';
import { Loading, ErrorBox, EmptyBox } from '../components/ui/States';
import { WhatsAppIcon, ArrowIcon, CheckIcon } from '../components/ui/Icons';

const DRAFT = 'eternal_checkout_v1';
const NAME_MAX = 80;
const ADDRESS_MAX = 300;
const NOTES_MAX = 300;

// The same normalisation the server does, so what the shopper sees validated is what the server accepts.
// Arabic-Indic digits are converted first: a number typed on an Arabic keyboard is the same number.
const ARABIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;
const toWesternDigits = (v) =>
  String(v || '').replace(ARABIC_DIGITS, (d) => {
    const code = d.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
const normalizePhone = (v) =>
  toWesternDigits(v)
    .replace(/[\s()\-.]/g, '')
    .replace(/^(?:\+?20|0020)/, '0');
const PHONE_PATTERN = /^01\d{9}$/;

const loadDraft = () => {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT) || '{}');
    return { name: '', phone: '', phone2: '', governorate: '', address: '', notes: '', ...d };
  } catch {
    return { name: '', phone: '', phone2: '', governorate: '', address: '', notes: '' };
  }
};

export default function Checkout() {
  const { t, lang } = useLang();
  useDocumentTitle(t('titles.checkout'));
  const navigate = useNavigate();
  const { items, syncPrices, clear } = useCart();

  const shippingList = useApi((s) => api.shipping(s), 'shipping');
  const cfg = useApi(() => api.config(), 'config');

  const [form, setForm] = useState(loadDraft);
  const [showPhone2, setShowPhone2] = useState(() => Boolean(loadDraft().phone2));
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState('details'); // details | review | done
  const [check, setCheck] = useState(null);
  const [checkStatus, setCheckStatus] = useState('loading'); // loading | ready | error
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(''); // order error text
  const [order, setOrder] = useState(null); // the recorded order
  const [waUrl, setWaUrl] = useState('');
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const governorates = shippingList.data?.governorates || [];
  const chosen = governorates.find((g) => g.slug === form.governorate) || null;
  const govName = (g) => (g ? (lang === 'ar' ? g.nameAr : g.nameEn) : '');

  // Keep the draft so a refresh or a trip back to the cart does not lose what was typed.
  useEffect(() => {
    try { localStorage.setItem(DRAFT, JSON.stringify(form)); } catch { /* storage unavailable */ }
  }, [form]);

  const runCheck = useCallback(async (signal) => {
    const res = await api.validateCart(itemsRef.current, signal);
    const fresh = {};
    res.items.forEach((r) => { if (r.priceEGP) fresh[lineKey(r)] = r.priceEGP; });
    syncPrices(fresh);
    setCheck(res);
    return res;
  }, [syncPrices]);

  const idsKey = items.map(lineKey).join('|');
  useEffect(() => {
    if (!itemsRef.current.length) { setCheckStatus('ready'); return undefined; }
    const ac = new AbortController();
    setCheckStatus('loading');
    runCheck(ac.signal)
      .then(() => setCheckStatus('ready'))
      .catch((e) => { if (e.name !== 'AbortError') setCheckStatus('error'); });
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  const subtotal = useMemo(
    () => (check ? check.items.reduce((s, i) => (i.available ? s + i.priceEGP * i.qty : s), 0) : 0),
    [check]
  );
  // null until a governorate is chosen, and null again when the brand has not priced that governorate:
  // both read as "not a number yet", never as 0 EGP.
  const shippingEGP = chosen && chosen.feeEGP != null ? chosen.feeEGP : null;
  const total = subtotal + (shippingEGP || 0);
  const blocked = Boolean(check && !check.allAvailable);

  const set = (field) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((x) => ({ ...x, [field]: undefined }));
  };

  // Live check, the same one the submit uses: an 11-digit number that does not start 01 is wrong the
  // moment the eleventh digit lands, without waiting for the shopper to leave the field.
  const phoneIssue = (value, required) => {
    const raw = String(value || '').trim();
    if (!raw) return required ? t('checkout.phoneRequired') : '';
    return PHONE_PATTERN.test(normalizePhone(raw)) ? '' : t('checkout.phoneInvalid');
  };
  const livePhoneError = () => {
    const raw = String(form.phone || '').trim();
    const shown = phoneIssue(form.phone, true);
    if (!shown) return '';
    if (!raw) return touched.phone ? shown : '';
    return normalizePhone(raw).length >= 11 || touched.phone ? shown : '';
  };
  const livePhone2Error = () => {
    const raw = String(form.phone2 || '').trim();
    if (!raw) return '';
    const shown = phoneIssue(form.phone2, false);
    return shown && (normalizePhone(raw).length >= 11 || touched.phone2) ? shown : '';
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = t('checkout.nameShort');
    const p1 = phoneIssue(form.phone, true);
    if (p1) next.phone = p1;
    const p2 = phoneIssue(form.phone2, false);
    if (p2) next.phone2 = p2;
    if (!chosen) next.governorate = t('checkout.governorateRequired');
    if (form.address.trim().length < 10) next.address = t('checkout.addressShort');
    setErrors(next);
    setTouched({ phone: true, phone2: true });
    return Object.keys(next).length === 0;
  };

  const toReview = (e) => {
    e.preventDefault();
    if (!validate()) return;
    setProblem('');
    setStep('review');
    const scrollArea = document.getElementById('storefront-scroll');
    if (scrollArea) scrollArea.scrollTop = 0;
  };

  const confirm = async () => {
    setBusy(true);
    setProblem('');
    try {
      const placed = await api.createOrder({
        items: items.map(({ productId, optionId, qty, size }) => ({ productId, optionId, qty, ...(size ? { size } : {}) })),
        customer: {
          name: form.name.trim(),
          phone: normalizePhone(form.phone),
          phone2: form.phone2.trim() ? normalizePhone(form.phone2) : '',
          governorate: form.governorate,
          address: form.address.trim(),
          notes: form.notes.trim(),
        },
        lang,
      });
      const o = placed.order;
      const number = cfg.data?.whatsappNumber;
      const text = buildOrderMessage({
        lang,
        code: o.code,
        items: o.items,
        subtotalEGP: o.subtotalEGP,
        shippingEGP: o.shippingEGP,
        totalEGP: o.totalEGP,
        customer: o.customer,
        s: {
          hello: t('orderMsg.hello'), subtotal: t('orderMsg.subtotal'), shipping: t('orderMsg.shipping'), total: t('orderMsg.total'),
          shippingTbd: t('orderMsg.shippingTbd'), shippingIncluded: t('orderMsg.shippingIncluded'),
          totalBeforeShipping: t('orderMsg.totalBeforeShipping'),
          name: t('orderMsg.name'), phone: t('orderMsg.phone'), phone2: t('orderMsg.phone2'), governorate: t('orderMsg.governorate'),
          address: t('orderMsg.address'), notes: t('orderMsg.notes'), bye: t('orderMsg.bye'), currency: t('currency'),
        },
      });
      const url = number ? waLink(number, text) : '';
      setOrder(o);
      setWaUrl(url);
      setStep('done');
      clear();
      const scrollArea = document.getElementById('storefront-scroll');
      if (scrollArea) scrollArea.scrollTop = 0;
      if (url) {
        const w = window.open(url, '_blank');
        if (w) w.opener = null;
      }
    } catch (err) {
      if (err.code === 'CART_CHANGED') {
        setProblem(t('checkout.changed'));
        runCheck().catch(() => {});
        setStep('details');
      } else if (err.status === 429) {
        setProblem(t('checkout.rateLimited'));
      } else if (err.status === 400 && err.details?.length) {
        const next = {};
        err.details.forEach((d) => {
          const key = d.path.split('.').pop();
          if (key === 'name') next.name = t('checkout.nameShort');
          if (key === 'phone') next.phone = t('checkout.phoneInvalid');
          if (key === 'phone2') next.phone2 = t('checkout.phoneInvalid');
          if (key === 'governorate') next.governorate = t('checkout.governorateRequired');
          if (key === 'address') next.address = t('checkout.addressShort');
        });
        setErrors(next);
        setStep('details');
      } else {
        setProblem(t('checkout.error'));
      }
    } finally {
      setBusy(false);
    }
  };

  if (!items.length && step !== 'done') {
    return (
      <div>
        <h1 className="mb-6 text-3xl font-bold text-olive-deep">{t('checkout.title')}</h1>
        <EmptyBox title={t('checkout.empty')} body={t('checkout.emptyBody')} action={<Link to="/shop" className="btn-primary">{t('checkout.emptyAction')}</Link>} />
      </div>
    );
  }

  if (step === 'done' && order) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="border border-olive-deep p-6">
          <p className="flex items-center gap-2 text-2xl font-bold text-olive-deep"><CheckIcon width={24} height={24} /> {t('checkout.successTitle')}</p>
          <p className="mt-3 text-ink/90">{t('checkout.successBody', { code: order.code })}</p>
          <dl className="mt-5 space-y-1 text-sm">
            <div className="flex justify-between gap-4"><dt>{t('checkout.code')}</dt><dd className="font-bold" dir="ltr">{order.code}</dd></div>
            <div className="flex justify-between gap-4"><dt>{t('checkout.subtotal')}</dt><dd><Price value={order.subtotalEGP} /></dd></div>
            <div className="flex justify-between gap-4">
              <dt>{t('checkout.shipping')}</dt>
              <dd>{order.shippingEGP == null ? <span className="text-ink/70">{t('checkout.shippingTbd')}</span> : <Price value={order.shippingEGP} />}</dd>
            </div>
            <div className="flex justify-between gap-4 text-base"><dt className="font-bold">{t('checkout.total')}</dt><dd className="font-bold"><Price value={order.totalEGP} /></dd></div>
            {order.shippingEGP == null && <p className="text-end text-sm text-ink/70">{t('checkout.totalBeforeShipping')}</p>}
          </dl>
          {waUrl && (
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5 w-full">
              <WhatsAppIcon /> {t('checkout.openWhatsApp')}
            </a>
          )}
          <Link to="/shop" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-olive-deep underline-offset-4 hover:underline">
            {t('cart.continue')} <ArrowIcon width={16} height={16} />
          </Link>
        </div>
      </div>
    );
  }

  if (checkStatus === 'error' && !check) {
    return <ErrorBox onRetry={() => { setCheckStatus('loading'); runCheck().then(() => setCheckStatus('ready')).catch(() => setCheckStatus('error')); }} />;
  }
  if (!check || shippingList.loading) return <Loading />;

  const field = 'field mt-1 w-full';
  const err = (key) => errors[key] && <p role="alert" className="mt-1 text-sm font-semibold text-ink">{errors[key]}</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold text-olive-deep">{t('checkout.title')}</h1>
      <p className="mt-1 text-sm text-ink/70">{t('checkout.progress', { n: step === 'details' ? 1 : 2 })}</p>

      {problem && <p role="alert" className="mt-4 border border-olive-deep bg-beige/60 p-3 font-semibold">{problem}</p>}

      {blocked && (
        <p role="alert" className="mt-4 border border-olive-deep bg-beige/60 p-3 font-semibold">
          {t('cart.removeToOrder')} <Link to="/cart" className="underline underline-offset-4">{t('cart.title')}</Link>
        </p>
      )}

      {step === 'details' ? (
        <form onSubmit={toReview} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="co-name" className="font-semibold text-olive-deep">{t('checkout.name')}</label>
            <input id="co-name" name="name" className={field} value={form.name} onChange={set('name')} maxLength={NAME_MAX}
              placeholder={t('checkout.namePlaceholder')} autoComplete="name" required aria-invalid={Boolean(errors.name)} />
            {err('name')}
          </div>

          <div>
            <label htmlFor="co-phone" className="font-semibold text-olive-deep">{t('checkout.phone')}</label>
            <input id="co-phone" name="phone" type="tel" inputMode="tel" dir="ltr" className={field} value={form.phone}
              onChange={set('phone')} onBlur={() => setTouched((x) => ({ ...x, phone: true }))} maxLength={20}
              placeholder={t('checkout.phonePlaceholder')} autoComplete="tel" required
              aria-invalid={Boolean(livePhoneError() || errors.phone)} aria-describedby={(livePhoneError() || errors.phone) ? undefined : 'co-phone-hint'} />
            {(livePhoneError() || errors.phone)
              ? <p role="alert" className="mt-1 text-sm font-semibold text-ink">{livePhoneError() || errors.phone}</p>
              : <p id="co-phone-hint" className="mt-1 text-sm text-ink/70">{t('checkout.phoneHint')}</p>}

            {!showPhone2 ? (
              <button type="button" onClick={() => setShowPhone2(true)}
                className="mt-2 min-h-[44px] text-sm font-semibold text-olive-deep underline underline-offset-4">
                {t('checkout.addPhone2')}
              </button>
            ) : (
              <div className="mt-4">
                <label htmlFor="co-phone2" className="font-semibold text-olive-deep">{t('checkout.phone2')}</label>
                <input id="co-phone2" name="phone2" type="tel" inputMode="tel" dir="ltr" className={field} value={form.phone2}
                  onChange={set('phone2')} onBlur={() => setTouched((x) => ({ ...x, phone2: true }))} maxLength={20}
                  placeholder={t('checkout.phonePlaceholder')} autoComplete="tel-national"
                  aria-invalid={Boolean(livePhone2Error() || errors.phone2)} />
                {(livePhone2Error() || errors.phone2) && <p role="alert" className="mt-1 text-sm font-semibold text-ink">{livePhone2Error() || errors.phone2}</p>}
                <button type="button" onClick={() => { setShowPhone2(false); setForm((f) => ({ ...f, phone2: '' })); setErrors((x) => ({ ...x, phone2: undefined })); }}
                  className="mt-1 text-sm text-ink/70 underline underline-offset-4">{t('checkout.removePhone2')}</button>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="co-gov" className="font-semibold text-olive-deep">{t('checkout.governorate')}</label>
            <select id="co-gov" name="governorate" className={field} value={form.governorate} onChange={set('governorate')} required aria-invalid={Boolean(errors.governorate)}>
              <option value="">{t('checkout.chooseGovernorate')}</option>
              {governorates.map((g) => (
                <option key={g.slug} value={g.slug}>{govName(g)}</option>
              ))}
            </select>
            {err('governorate')}
          </div>

          <div>
            <label htmlFor="co-address" className="font-semibold text-olive-deep">{t('checkout.address')}</label>
            <textarea id="co-address" name="address" rows={3} className={field} value={form.address} onChange={set('address')} maxLength={ADDRESS_MAX}
              placeholder={t('checkout.addressPlaceholder')} autoComplete="street-address" required aria-invalid={Boolean(errors.address)} />
            {err('address')}
          </div>

          <div>
            <label htmlFor="co-notes" className="font-semibold text-olive-deep">{t('checkout.notes')}</label>
            <textarea id="co-notes" name="notes" rows={2} className={field} value={form.notes} onChange={set('notes')} maxLength={NOTES_MAX} placeholder={t('checkout.notesPlaceholder')} />
          </div>

          <OrderTotals t={t} subtotal={subtotal} chosen={chosen} shippingEGP={shippingEGP} total={total} govName={govName} />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link to="/cart" className="inline-flex items-center gap-1.5 text-sm font-semibold text-olive-deep underline-offset-4 hover:underline">
              <ArrowIcon width={16} height={16} className="rotate-180" /> {t('checkout.backToCart')}
            </Link>
            <button type="submit" className="btn-primary" disabled={blocked}>{t('checkout.toReview')} <ArrowIcon width={16} height={16} /></button>
          </div>
        </form>
      ) : (
        <div className="mt-6">
          <h2 className="text-xl font-bold text-olive-deep">{t('checkout.reviewTitle')}</h2>

          <ul className="mt-4">
            {check.items.map((i) => (
              <li key={`${i.productId}:${i.optionId}`} className="rule flex items-center gap-3 py-3">
                {i.image
                  ? <img src={i.image} alt="" width="56" height="70" className="h-[70px] w-14 shrink-0 bg-beige/50 object-cover" />
                  : <div className="h-[70px] w-14 shrink-0 bg-beige/50" />}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-olive-deep">{(lang === 'ar' ? i.nameAr : i.nameEn) || i.nameAr}</p>
                  <p className="text-sm text-ink/80">
                    {[i.label, i.size].filter(Boolean).join(' · ')}
                    {[i.label, i.size].filter(Boolean).length ? ' · ' : ''}
                    <bdi>{i.qty} × {i.priceEGP} {t('currency')}</bdi>
                  </p>
                </div>
                <span className="shrink-0 text-end"><Price value={i.priceEGP * i.qty} /></span>
              </li>
            ))}
          </ul>

          <OrderTotals t={t} subtotal={subtotal} chosen={chosen} shippingEGP={shippingEGP} total={total} govName={govName} />

          <div className="rule mt-4 pt-4 text-sm">
            <p className="font-semibold text-olive-deep">{form.name}</p>
            <p dir="ltr" className="text-start"><bdi>{normalizePhone(form.phone)}</bdi></p>
            {form.phone2.trim() && <p dir="ltr" className="text-start"><bdi>{normalizePhone(form.phone2)}</bdi></p>}
            <p>{govName(chosen)} — {form.address}</p>
            {form.notes && <p className="text-ink/80">{form.notes}</p>}
          </div>

          <p className="mt-4 text-sm text-ink/80">{t('checkout.shippingNote')}</p>

          <button type="button" onClick={confirm} disabled={busy || blocked} className="btn-primary mt-4 w-full disabled:cursor-not-allowed disabled:border-ink/40 disabled:bg-transparent disabled:text-ink/70">
            <WhatsAppIcon /> {busy ? t('checkout.confirming') : t('checkout.confirm')}
          </button>
          <div className="mt-3 flex items-center justify-between">
            <button type="button" onClick={() => setStep('details')} className="text-sm font-semibold text-olive-deep underline underline-offset-4">{t('checkout.editDetails')}</button>
            <button type="button" onClick={() => navigate('/cart')} className="text-sm font-semibold text-olive-deep underline underline-offset-4">{t('checkout.backToCart')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

// The money block used on both steps. Shipping is a number only once a governorate with a rate is
// chosen; otherwise it says what it is instead of showing 0 EGP.
function OrderTotals({ t, subtotal, chosen, shippingEGP, total, govName }) {
  const shipping = !chosen ? t('cart.shippingNote') : shippingEGP == null ? t('checkout.shippingTbd') : null;
  return (
    <dl className="rule mt-6 space-y-1 pt-4">
      <div className="flex justify-between gap-4"><dt>{t('checkout.subtotal')}</dt><dd><Price value={subtotal} /></dd></div>
      <div className="flex justify-between gap-4">
        <dt>{chosen ? t('checkout.shippingTo', { gov: govName(chosen) }) : t('checkout.shipping')}</dt>
        <dd>{shipping ? <span className="text-ink/70">{shipping}</span> : <Price value={shippingEGP} />}</dd>
      </div>
      <div className="flex justify-between gap-4 pt-2 text-lg">
        <dt className="font-bold text-olive-deep">{t('checkout.total')}</dt>
        <dd data-testid="checkout-total"><Price value={total} /></dd>
      </div>
      {chosen && (
        <p className="text-end text-sm text-ink/70">{shippingEGP == null ? t('checkout.totalBeforeShipping') : t('checkout.shippingIncluded')}</p>
      )}
    </dl>
  );
}
