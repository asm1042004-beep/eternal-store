import { useEffect, useMemo, useState } from 'react';
import { useLang } from '../../context/LangContext';
import { adminApi } from '../../api/client';
import useApi, { useDocumentTitle } from '../../hooks/useApi';
import { Loading, ErrorBox } from '../../components/ui/States';
import { Flash } from '../../components/admin/Fields';

// The delivery rate table. It ships EMPTY on purpose: a fee the brand has not set is shown to the
// shopper as «يُحدَّد عند التأكيد», never as a number that looks like a quote.
export default function AdminShipping() {
  const { t, lang } = useLang();
  useDocumentTitle(`${t('admin.shipping.title')} — Eternal`);
  const res = useApi((s) => adminApi.shippingSettings(s), 'admin-shipping');

  const [fees, setFees] = useState({}); // slug -> string as typed ('' = no rate)
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(null);
  const [errors, setErrors] = useState({});

  const governorates = res.data?.governorates || [];
  const zones = res.data?.zones || [];

  // Load what the server has. Blank stays blank, so "not priced" is visible as an empty box.
  useEffect(() => {
    if (!res.data) return;
    const next = {};
    res.data.governorates.forEach((g) => { next[g.slug] = g.feeEGP == null ? '' : String(g.feeEGP); });
    setFees(next);
  }, [res.data]);

  const byZone = useMemo(
    () => zones.map((z) => ({ ...z, rows: governorates.filter((g) => g.zone === z.slug) })),
    [zones, governorates]
  );
  const priced = governorates.filter((g) => String(fees[g.slug] ?? '').trim() !== '').length;

  const set = (slug) => (value) => {
    setFees((f) => ({ ...f, [slug]: value }));
    setErrors((e) => ({ ...e, [slug]: undefined }));
  };

  const save = async (ev) => {
    ev.preventDefault();
    setFlash(null);
    const next = {};
    const rates = {};
    governorates.forEach((g) => {
      const raw = String(fees[g.slug] ?? '').trim();
      if (!raw) return; // left blank: no rate yet
      const n = Number(raw);
      if (!Number.isInteger(n) || n < 0 || n > 9999) { next[g.slug] = t('admin.shipping.invalid'); return; }
      rates[g.slug] = n;
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const saved = await adminApi.saveShippingSettings(rates);
      const fresh = {};
      saved.governorates.forEach((g) => { fresh[g.slug] = g.feeEGP == null ? '' : String(g.feeEGP); });
      setFees(fresh);
      setFlash({ type: 'ok', text: t('admin.shipping.saved') });
    } catch (err) {
      if (err.status === 401) return;
      setFlash({ type: 'error', text: t('admin.shipping.saveFail') });
    } finally {
      setSaving(false);
    }
  };

  if (res.loading && !res.data) return <Loading label={t('admin.loading')} />;
  if (res.error) return <ErrorBox onRetry={res.reload} />;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-olive-deep">{t('admin.shipping.title')}</h1>
      <p className="mt-2 text-sm text-ink/80">{t('admin.shipping.intro')}</p>
      <p className="mt-1 text-sm font-semibold text-olive-deep" data-testid="priced-count">
        {t('admin.shipping.pricedCount', { n: priced, total: governorates.length })}
      </p>

      {flash && <div className="mt-4"><Flash flash={flash} /></div>}

      <form onSubmit={save} className="mt-6">
        {byZone.map((zone) => (
          <section key={zone.slug} className="mb-6">
            <h2 className="rule pb-2 text-lg font-bold text-olive-deep">{lang === 'ar' ? zone.nameAr : zone.nameEn}</h2>
            <ul className="mt-2 divide-y divide-olive-deep/10">
              {zone.rows.map((g) => (
                <li key={g.slug} className="flex items-center justify-between gap-4 py-2">
                  <label htmlFor={`fee-${g.slug}`} className="font-semibold">{lang === 'ar' ? g.nameAr : g.nameEn}</label>
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-2">
                    <input
                      id={`fee-${g.slug}`} name={g.slug} type="text" inputMode="numeric" maxLength={4} autoComplete="off"
                      className={`field w-24 text-end ${errors[g.slug] ? 'border-2 border-ink' : ''}`}
                      value={fees[g.slug] ?? ''} onChange={(e) => set(g.slug)(e.target.value)}
                      placeholder={t('admin.shipping.blank')} aria-invalid={errors[g.slug] ? 'true' : undefined}
                    />
                      <span className="w-10 text-sm text-ink/80">{t('currency')}</span>
                    </div>
                    {errors[g.slug] && <p role="alert" className="text-sm font-semibold">{errors[g.slug]}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <div className="flex items-center gap-4">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? t('admin.common.saving') : t('admin.common.save')}</button>
          {errors && Object.keys(errors).length > 0 && <p role="alert" className="text-sm font-semibold">{t('admin.shipping.fixErrors')}</p>}
        </div>
      </form>
    </div>
  );
}
