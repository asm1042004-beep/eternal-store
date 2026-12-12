import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLang } from '../../context/LangContext';
import { adminApi, api } from '../../api/client';
import useApi, { useDocumentTitle } from '../../hooks/useApi';
import { Loading, ErrorBox, EmptyBox } from '../../components/ui/States';
import { Switch, TextField, Field } from '../../components/admin/Fields';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 8;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const blank = () => ({
  slug: '', nameAr: '', nameEn: '', category: '', descriptionAr: '', descriptionEn: '', mainIngredientAr: '', mainIngredientEn: '',
  ingredientsAr: '', ingredientsEn: '', benefitsAr: '', benefitsEn: '', howToUseAr: '', howToUseEn: '', tipAr: '', tipEn: '',
  options: [{ label: '', size: '', price: '', image: '', descriptionAr: '', descriptionEn: '', benefitsAr: '', benefitsEn: '' }], images: [], isFeatured: false, isBestSeller: false, inStock: true,
});
const fromProduct = (p) => ({
  ...blank(), ...Object.fromEntries(['slug', 'nameAr', 'nameEn', 'descriptionAr', 'descriptionEn', 'mainIngredientAr', 'mainIngredientEn', 'ingredientsAr', 'ingredientsEn', 'howToUseAr', 'howToUseEn', 'tipAr', 'tipEn'].map((k) => [k, p[k] || ''])),
  category: p.category?._id || p.category || '',
  benefitsAr: (p.benefitsAr || []).join('\n'), benefitsEn: (p.benefitsEn || []).join('\n'),
  options: p.options.map((o) => ({
    _id: o._id, label: o.label || '', size: o.size || '', price: String(o.priceEGP), image: o.image || '',
    descriptionAr: o.descriptionAr || '', descriptionEn: o.descriptionEn || '',
    benefitsAr: (o.benefitsAr || []).join('\n'), benefitsEn: (o.benefitsEn || []).join('\n'),
  })),
  images: p.images || [], isFeatured: !!p.isFeatured, isBestSeller: !!p.isBestSeller, inStock: p.inStock !== false,
});
const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);

function validate(f, t) {
  const e = {};
  const req = (k, max) => {
    const v = f[k].trim();
    if (!v) e[k] = t('admin.common.required');
    else if (v.length > max) e[k] = t('admin.common.tooLong', { n: max });
  };
  const opt = (k, max) => { if (f[k].trim().length > max) e[k] = t('admin.common.tooLong', { n: max }); };
  if (!f.slug.trim() || !SLUG.test(f.slug.trim()) || f.slug.trim().length > 80) e.slug = t('admin.form.slugInvalid');
  req('nameAr', 120); req('nameEn', 120); req('mainIngredientAr', 80); req('mainIngredientEn', 80);
  if (!f.category) e.category = t('admin.common.required');
  opt('descriptionAr', 1200); opt('descriptionEn', 1200); opt('ingredientsAr', 600); opt('ingredientsEn', 600); opt('howToUseAr', 800); opt('howToUseEn', 800);
  ['benefitsAr', 'benefitsEn'].forEach((k) => {
    const ls = lines(f[k]);
    if (ls.length > 8) e[k] = t('admin.common.tooLong', { n: 8 });
    else if (ls.some((l) => l.length > 160)) e[k] = t('admin.common.tooLong', { n: 160 });
  });
  f.options.forEach((o, i) => {
    const price = Number(o.price);
    if ((o.label || '').trim().length > 40) e[`options.${i}.label`] = t('admin.common.tooLong', { n: 40 });
    if ((o.descriptionAr || '').trim().length > 1200) e[`options.${i}.descriptionAr`] = t('admin.common.tooLong', { n: 1200 });
    if ((o.descriptionEn || '').trim().length > 1200) e[`options.${i}.descriptionEn`] = t('admin.common.tooLong', { n: 1200 });
    if ((o.benefitsAr || '').split('\n').some((l) => l.trim().length > 160)) e[`options.${i}.benefitsAr`] = t('admin.common.tooLong', { n: 160 });
    if ((o.benefitsEn || '').split('\n').some((l) => l.trim().length > 160)) e[`options.${i}.benefitsEn`] = t('admin.common.tooLong', { n: 160 });
    if (o.size.trim().length > 20) e[`options.${i}.size`] = t('admin.common.tooLong', { n: 20 });
    if (o.price.trim() === '' || !Number.isFinite(price) || price <= 0 || price > 100000) e[`options.${i}.priceEGP`] = t('admin.form.priceInvalid');
  });
  return e;
}

const toPayload = (f) => ({
  slug: f.slug.trim(), nameAr: f.nameAr.trim(), nameEn: f.nameEn.trim(), category: f.category,
  descriptionAr: f.descriptionAr.trim(), descriptionEn: f.descriptionEn.trim(),
  mainIngredientAr: f.mainIngredientAr.trim(), mainIngredientEn: f.mainIngredientEn.trim(),
  ingredientsAr: f.ingredientsAr.trim(), ingredientsEn: f.ingredientsEn.trim(),
  benefitsAr: lines(f.benefitsAr), benefitsEn: lines(f.benefitsEn),
  howToUseAr: f.howToUseAr.trim(), howToUseEn: f.howToUseEn.trim(), tipAr: f.tipAr.trim(), tipEn: f.tipEn.trim(),
  options: f.options.map((o) => ({
    ...(o._id ? { _id: o._id } : {}),
    ...((o.label || '').trim() ? { label: o.label.trim() } : {}),
    size: o.size.trim(),
    priceEGP: Number(o.price),
    ...((o.image || '').trim() ? { image: o.image.trim() } : {}),
    ...((o.descriptionAr || '').trim() ? { descriptionAr: o.descriptionAr.trim() } : {}),
    ...((o.descriptionEn || '').trim() ? { descriptionEn: o.descriptionEn.trim() } : {}),
    ...(lines(o.benefitsAr || '').length ? { benefitsAr: lines(o.benefitsAr) } : {}),
    ...(lines(o.benefitsEn || '').length ? { benefitsEn: lines(o.benefitsEn) } : {}),
  })),
  images: f.images, isFeatured: f.isFeatured, isBestSeller: f.isBestSeller, inStock: f.inStock,
});

export default function AdminProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { t, L } = useLang();
  const nav = useNavigate();
  useDocumentTitle(`${t(editing ? 'admin.form.titleEdit' : 'admin.form.titleNew')} — Eternal`);

  const cats = useApi((s) => api.categories(s), 'admin-cats');
  const prod = useApi((s) => (editing ? api.product(id, s) : Promise.resolve(null)), `admin-prod:${id || 'new'}`);

  const [form, setForm] = useState(blank);
  const [loaded, setLoaded] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [uploadErrors, setUploadErrors] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (prod.data?.product) { setForm(fromProduct(prod.data.product)); setSlugTouched(true); setLoaded(true); }
    else if (!editing) setLoaded(true);
  }, [prod.data, editing]);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const setOption = (i, k, v) => setForm((f) => ({ ...f, options: f.options.map((o, j) => (j === i ? { ...o, [k]: v } : o)) }));

  const onNameEn = (v) => setForm((f) => ({ ...f, nameEn: v, slug: slugTouched ? f.slug : slugify(v) }));

  async function onFiles(e) {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const errs = [];
    let ok = files.filter((f) => {
      if (!ALLOWED.includes(f.type)) { errs.push(t('admin.form.badType', { name: f.name })); return false; }
      if (f.size > MAX_BYTES) { errs.push(t('admin.form.tooBig', { name: f.name })); return false; }
      return true;
    });
    const room = MAX_IMAGES - form.images.length;
    if (ok.length > room) { errs.push(t('admin.form.tooMany')); ok = ok.slice(0, Math.max(0, room)); }
    setUploadErrors(errs);
    if (!ok.length) return;
    setUploading(true);
    try {
      const { images } = await adminApi.upload(ok);
      setForm((f) => ({ ...f, images: [...f.images, ...images].slice(0, MAX_IMAGES) }));
    } catch (err) {
      if (err.status !== 401) setUploadErrors((prev) => [...prev, err.message || t('admin.form.uploadFail')]);
    } finally {
      setUploading(false);
    }
  }
  const makeMain = (i) => setForm((f) => ({ ...f, images: [f.images[i], ...f.images.filter((_, j) => j !== i)] }));
  const removeImage = (i) => setForm((f) => ({ ...f, images: f.images.filter((_, j) => j !== i) }));

  async function submit(e) {
    e.preventDefault();
    setFormError('');
    const errs = validate(form, t);
    setErrors(errs);
    if (Object.keys(errs).length) { setFormError(t('admin.form.saveFail')); return; }
    setSaving(true);
    try {
      await adminApi.saveProduct(editing ? id : null, toPayload(form));
      nav('/admin/products', { state: { saved: true } });
    } catch (err) {
      setSaving(false);
      if (err.status === 401) return;
      const next = {};
      if (err.code === 'DUPLICATE') next.slug = t('admin.form.slugTaken');
      (err.details || []).forEach((d) => { next[d.path] = d.message; });
      setErrors(next);
      setFormError(t('admin.form.saveFail'));
    }
  }

  if (cats.loading || prod.loading) return <Loading />;
  if (cats.error) return <ErrorBox onRetry={cats.reload} />;
  if (prod.error?.status === 404) return <EmptyBox title={t('admin.form.notFound')} action={<Link to="/admin/products" className="btn-primary">{t('admin.form.back')}</Link>} />;
  if (prod.error) return <ErrorBox onRetry={prod.reload} />;
  if (!loaded) return <Loading />;

  const E = errors;
  const txt = (k, label, extra = {}) => <TextField id={`f-${k}`} label={label} value={form[k]} onChange={set(k)} error={E[k]} {...extra} />;
  const grid = 'grid gap-4 md:grid-cols-2';

  return (
    <form onSubmit={submit} noValidate>
      <Link to="/admin/products" className="text-sm font-semibold text-olive-deep underline underline-offset-4">{t('admin.form.back')}</Link>
      <h1 className="mt-3 text-3xl font-bold text-olive-deep">{t(editing ? 'admin.form.titleEdit' : 'admin.form.titleNew')}</h1>

      <div className="mt-6 space-y-8">
        <section className={grid} aria-label="Basics">
          <TextField id="f-nameAr" label={t('admin.form.nameAr')} value={form.nameAr} onChange={set('nameAr')} error={E.nameAr} dir="rtl" />
          <TextField id="f-nameEn" label={t('admin.form.nameEn')} value={form.nameEn} onChange={onNameEn} error={E.nameEn} dir="ltr" />
          <TextField id="f-slug" label={t('admin.form.slug')} hint={t('admin.form.slugHint')} value={form.slug} onChange={(v) => { setSlugTouched(true); set('slug')(v.toLowerCase()); }} error={E.slug} dir="ltr" />
          <Field id="f-category" label={t('admin.form.category')} error={E.category}>
            <select id="f-category" className="field" value={form.category} onChange={(e) => set('category')(e.target.value)} aria-invalid={E.category ? 'true' : undefined}>
              <option value="">{t('admin.form.chooseCategory')}</option>
              {(cats.data?.categories || []).map((c) => <option key={c._id} value={c._id}>{L(c, 'name')}</option>)}
            </select>
          </Field>
        </section>

        <section className={grid} aria-label="Apothecary label">
          <TextField id="f-mainIngredientAr" label={t('admin.form.mainAr')} value={form.mainIngredientAr} onChange={set('mainIngredientAr')} error={E.mainIngredientAr} dir="rtl" />
          <TextField id="f-mainIngredientEn" label={t('admin.form.mainEn')} value={form.mainIngredientEn} onChange={set('mainIngredientEn')} error={E.mainIngredientEn} dir="ltr" />
        </section>

        <section className={grid}>
          <TextField id="f-descriptionAr" textarea rows={4} label={t('admin.form.descAr')} value={form.descriptionAr} onChange={set('descriptionAr')} error={E.descriptionAr} dir="rtl" />
          <TextField id="f-descriptionEn" textarea rows={4} label={t('admin.form.descEn')} value={form.descriptionEn} onChange={set('descriptionEn')} error={E.descriptionEn} dir="ltr" />
          <TextField id="f-ingredientsAr" textarea label={t('admin.form.ingAr')} value={form.ingredientsAr} onChange={set('ingredientsAr')} error={E.ingredientsAr} dir="rtl" />
          <TextField id="f-ingredientsEn" textarea label={t('admin.form.ingEn')} value={form.ingredientsEn} onChange={set('ingredientsEn')} error={E.ingredientsEn} dir="ltr" />
          <TextField id="f-benefitsAr" textarea label={t('admin.form.benAr')} value={form.benefitsAr} onChange={set('benefitsAr')} error={E.benefitsAr} dir="rtl" />
          <TextField id="f-benefitsEn" textarea label={t('admin.form.benEn')} value={form.benefitsEn} onChange={set('benefitsEn')} error={E.benefitsEn} dir="ltr" />
          <TextField id="f-howToUseAr" textarea label={t('admin.form.useAr')} value={form.howToUseAr} onChange={set('howToUseAr')} error={E.howToUseAr} dir="rtl" />
          <TextField id="f-howToUseEn" textarea label={t('admin.form.useEn')} value={form.howToUseEn} onChange={set('howToUseEn')} error={E.howToUseEn} dir="ltr" />
          <TextField id="f-tipAr" label={t('admin.form.tipAr')} value={form.tipAr} onChange={set('tipAr')} error={E.tipAr} dir="rtl" />
          <TextField id="f-tipEn" label={t('admin.form.tipEn')} value={form.tipEn} onChange={set('tipEn')} error={E.tipEn} />
        </section>

        <fieldset className="rule pt-4">
          <legend className="text-lg font-bold text-olive-deep">{t('admin.form.options')}</legend>
          <ul className="mt-3 space-y-3">
            {form.options.map((o, i) => (
              <li key={i} className="flex flex-wrap items-start gap-3" data-testid="option-row">
                <div className="w-40">
                  <TextField id={`opt-label-${i}`} label={t('admin.form.variantLabel')} placeholder={t('admin.form.variantLabelPlaceholder')} value={o.label || ''} onChange={(v) => setOption(i, 'label', v)} error={E[`options.${i}.label`]} />
                  <TextField id={`opt-size-${i}`} label={`${t('admin.form.size')} ${i + 1}`} placeholder={t('admin.form.sizePlaceholder')} dir="ltr" value={o.size} onChange={(v) => setOption(i, 'size', v)} error={E[`options.${i}.size`]} />
                </div>
                <div className="w-40">
                  <TextField id={`opt-price-${i}`} label={`${t('admin.form.price')} ${i + 1}`} inputMode="decimal" dir="ltr" value={o.price} onChange={(v) => setOption(i, 'price', v)} error={E[`options.${i}.priceEGP`]} />
                  <TextField id={`opt-image-${i}`} label={t('admin.form.variantImage')} placeholder="/media/..." dir="ltr" value={o.image || ''} onChange={(v) => setOption(i, 'image', v)} />
                  <TextField id={`opt-descAr-${i}`} label={t('admin.form.variantDescAr')} value={o.descriptionAr || ''} onChange={(v) => setOption(i, 'descriptionAr', v)} error={E[`options.${i}.descriptionAr`]} />
                  <TextField id={`opt-descEn-${i}`} label={t('admin.form.variantDescEn')} value={o.descriptionEn || ''} onChange={(v) => setOption(i, 'descriptionEn', v)} error={E[`options.${i}.descriptionEn`]} />
                  <TextField id={`opt-benAr-${i}`} label={t('admin.form.variantBenefitsAr')} value={o.benefitsAr || ''} onChange={(v) => setOption(i, 'benefitsAr', v)} error={E[`options.${i}.benefitsAr`]} />
                  <TextField id={`opt-benEn-${i}`} label={t('admin.form.variantBenefitsEn')} value={o.benefitsEn || ''} onChange={(v) => setOption(i, 'benefitsEn', v)} error={E[`options.${i}.benefitsEn`]} />
                </div>
                {form.options.length > 1 && (
                  <button type="button" className="btn-ghost mt-6 px-3 py-1.5 text-sm" onClick={() => setForm((f) => ({ ...f, options: f.options.filter((_, j) => j !== i) }))}>
                    {t('admin.form.removeOption', { n: i + 1 })}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {form.options.length < 6 ? (
            <button type="button" className="btn-ghost mt-3" onClick={() => setForm((f) => ({ ...f, options: [...f.options, { label: '', size: '', price: '', image: '', descriptionAr: '', descriptionEn: '', benefitsAr: '', benefitsEn: '' }] }))}>{t('admin.form.addOption')}</button>
          ) : <p className="mt-3 text-sm">{t('admin.form.optionsMax')}</p>}
        </fieldset>

        <fieldset className="rule pt-4">
          <legend className="text-lg font-bold text-olive-deep">{t('admin.form.images')}</legend>
          <p className="mt-1 text-sm text-ink/80">{t('admin.form.imagesHint')}</p>
          {form.images.length === 0 && <p className="mt-3 text-sm">{t('admin.form.noImages')}</p>}
          <ul className="mt-3 flex flex-wrap gap-3">
            {form.images.map((src, i) => (
              <li key={src} className="w-28" data-testid="image-item">
                <img src={src} alt="" width="112" height="140" className="h-[140px] w-28 bg-beige/50 object-cover" />
                {i === 0 ? <p className="mt-1 text-xs font-bold text-olive-deep">{t('admin.form.main')}</p> : (
                  <button type="button" className="mt-1 text-xs font-semibold text-olive-deep underline" onClick={() => makeMain(i)}>{t('admin.form.makeMain')}</button>
                )}
                <button type="button" className="mt-1 block min-h-[32px] text-xs font-semibold text-olive-deep underline" onClick={() => removeImage(i)}>{t('admin.form.removeImage', { n: i + 1 })}</button>
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <input ref={fileRef} id="f-upload" type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFiles} disabled={uploading || form.images.length >= MAX_IMAGES} />
            <label htmlFor="f-upload" className={`btn-ghost cursor-pointer ${uploading || form.images.length >= MAX_IMAGES ? 'opacity-50' : ''}`}>
              {uploading ? t('admin.form.uploading') : t('admin.form.upload')}
            </label>
          </div>
          {uploadErrors.length > 0 && <ul role="alert" className="mt-3 space-y-1 text-sm font-semibold">{uploadErrors.map((m, i) => <li key={i}>{m}</li>)}</ul>}
        </fieldset>

        <fieldset className="rule pt-4">
          <legend className="text-lg font-bold text-olive-deep">{t('admin.form.flags')}</legend>
          <div className="mt-2 flex flex-wrap gap-x-6">
            <Switch checked={form.isFeatured} label={t('admin.products.featured')} onChange={set('isFeatured')} />
            <Switch checked={form.isBestSeller} label={t('admin.products.best')} onChange={set('isBestSeller')} />
            <Switch checked={form.inStock} label={t('admin.products.inStock')} onChange={set('inStock')} />
          </div>
        </fieldset>
      </div>

      {formError && <p role="alert" className="mt-6 border border-ink bg-beige p-3 font-semibold">{formError}</p>}
      <div className="mt-6 flex gap-3">
        <button type="submit" disabled={saving || uploading} className="btn-primary">{saving ? t('admin.common.saving') : t('admin.common.save')}</button>
        <Link to="/admin/products" className="btn-ghost">{t('admin.common.cancel')}</Link>
      </div>
    </form>
  );
}
