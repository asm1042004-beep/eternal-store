import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLang } from '../../context/LangContext';
import { adminApi, waLink } from '../../api/client';
import useApi, { useDocumentTitle } from '../../hooks/useApi';
import { Loading, ErrorBox, EmptyBox } from '../../components/ui/States';
import { ArrowIcon, WhatsAppIcon } from '../../components/ui/Icons';
import { StatusBadge } from './AdminOrders';

const STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const fmtDateTime = (v, lang) =>
  new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(v));

// 01055789537 -> 201055789537, the international form wa.me needs.
const waNumber = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('20')) return digits;
  if (digits.startsWith('0')) return `20${digits.slice(1)}`;
  return digits;
};

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { t, lang } = useLang();
  useDocumentTitle(`${t('admin.orders.title')} — Eternal`);
  const res = useApi((s) => adminApi.order(id, s), `order:${id}`);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(null);

  const order = res.data?.order;
  useEffect(() => { if (order) setStatus(order.status); }, [order]);

  if (res.loading) return <Loading />;
  if (res.error?.status === 404) return <EmptyBox title={t('admin.orders.notFound')} action={<Link to="/admin/orders" className="btn-primary">{t('admin.orders.back')}</Link>} />;
  if (res.error) return <ErrorBox onRetry={res.reload} />;
  if (!order) return null;

  const save = async () => {
    setSaving(true);
    setFlash(null);
    try {
      await adminApi.setOrderStatus(order._id, status);
      setFlash({ type: 'ok', text: t('admin.orders.statusSaved') });
      res.reload();
    } catch {
      setFlash({ type: 'error', text: t('admin.orders.statusFail') });
    } finally {
      setSaving(false);
    }
  };

  const gov = lang === 'ar' ? order.customer.governorateAr : order.customer.governorateEn;
  const waText = t('admin.orders.waMsg', { name: order.customer.name, code: order.code });

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-olive-deep hover:underline">
        <ArrowIcon width={16} height={16} className="rotate-180" /> {t('admin.orders.back')}
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-olive-deep" dir="ltr">{order.code}</h1>
          <p className="mt-1 text-sm text-ink/80">{t('admin.orders.placedAt')}: {fmtDateTime(order.createdAt, lang)}</p>
        </div>
        <StatusBadge status={order.status} t={t} />
      </div>

      <section className="rule mt-6 pt-4">
        <h2 className="text-lg font-bold text-olive-deep">{t('admin.orders.items')}</h2>
        <ul className="mt-2">
          {order.items.map((i, n) => (
            <li key={`${i.slug}-${n}`} className="flex items-center gap-3 border-b border-beige py-2">
              {i.image ? <img src={i.image} alt="" width="48" height="60" className="h-[60px] w-12 shrink-0 bg-beige/50 object-cover" /> : <div className="h-[60px] w-12 shrink-0 bg-beige/50" />}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-olive-deep">{lang === 'ar' ? i.nameAr : i.nameEn || i.nameAr}</p>
                <p className="text-sm text-ink/80">
                  {[i.label, i.size].filter(Boolean).join(' · ')}
                  {[i.label, i.size].filter(Boolean).length ? ' · ' : ''}
                  <bdi>{i.qty} × {i.unitPriceEGP} {t('currency')}</bdi>
                </p>
              </div>
              <span className="shrink-0 font-semibold"><bdi>{i.lineTotalEGP} {t('currency')}</bdi></span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between"><dt>{t('admin.orders.subtotal')}</dt><dd><bdi>{order.subtotalEGP} {t('currency')}</bdi></dd></div>
          <div className="flex justify-between">
            <dt>{t('admin.orders.shipping')} — {gov}</dt>
            <dd>{order.shippingEGP == null
              ? <span className="font-semibold">{t('admin.orders.shippingTbd')}</span>
              : <bdi>{order.shippingEGP} {t('currency')}</bdi>}</dd>
          </div>
          <div className="flex justify-between pt-1 text-base"><dt className="font-bold">{t('admin.orders.total')}</dt><dd className="font-bold"><bdi>{order.totalEGP} {t('currency')}</bdi></dd></div>
        </dl>
      </section>

      <section className="rule mt-6 pt-4">
        <h2 className="text-lg font-bold text-olive-deep">{t('admin.orders.customer')}</h2>
        <dl className="mt-2 space-y-1 text-sm">
          <div className="flex gap-2"><dt className="min-w-24 text-ink/70">{t('admin.orders.name')}</dt><dd className="font-semibold">{order.customer.name}</dd></div>
          <div className="flex gap-2"><dt className="min-w-24 text-ink/70">{t('admin.orders.phone')}</dt><dd className="font-semibold" dir="ltr">{order.customer.phone}</dd></div>
          <div className="flex gap-2"><dt className="min-w-24 text-ink/70">{t('admin.orders.governorate')}</dt><dd>{gov}</dd></div>
          <div className="flex gap-2"><dt className="min-w-24 text-ink/70">{t('admin.orders.address')}</dt><dd>{order.customer.address}</dd></div>
          {order.customer.notes && <div className="flex gap-2"><dt className="min-w-24 text-ink/70">{t('admin.orders.notes')}</dt><dd>{order.customer.notes}</dd></div>}
        </dl>
        <a href={waLink(waNumber(order.customer.phone), waText)} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-4">
          <WhatsAppIcon /> {t('admin.orders.whatsapp')}
        </a>
      </section>

      <section className="rule mt-6 pt-4">
        <h2 className="text-lg font-bold text-olive-deep">{t('admin.orders.updateStatus')}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <label htmlFor="order-status" className="sr-only">{t('admin.orders.updateStatus')}</label>
          <select id="order-status" className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`admin.orders.status.${s}`)}</option>)}
          </select>
          <button type="button" onClick={save} disabled={saving || status === order.status} className="btn-primary disabled:cursor-not-allowed disabled:border-ink/40 disabled:bg-transparent disabled:text-ink/70">
            {saving ? t('admin.common.saving') : t('admin.common.save')}
          </button>
          <span aria-live="polite" className={`text-sm font-semibold ${flash?.type === 'error' ? 'text-ink' : 'text-olive-deep'}`}>{flash?.text || ''}</span>
        </div>
      </section>
    </div>
  );
}
