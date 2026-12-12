import { useState } from 'react';
import { useLang } from '../../context/LangContext';
import { adminApi, api } from '../../api/client';
import useApi, { useDocumentTitle } from '../../hooks/useApi';
import { Loading, ErrorBox, EmptyBox } from '../../components/ui/States';
import { Flash, TextField } from '../../components/admin/Fields';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const blank = { slug: '', nameAr: '', nameEn: '', descriptionAr: '', descriptionEn: '', order: '0' };

export default function AdminCategories() {
  const { t, L } = useLang();
  useDocumentTitle(`${t('admin.categories.title')} — Eternal`);
  const res = useApi((s) => api.categories(s), 'admin-categories');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blank);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const reset = () => { setEditingId(null); setForm(blank); setSlugTouched(false); setErrors({}); };

  const startEdit = (c) => {
    setEditingId(c._id); setSlugTouched(true); setErrors({}); setFlash(null);
    setForm({ slug: c.slug, nameAr: c.nameAr, nameEn: c.nameEn, descriptionAr: c.descriptionAr || '', descriptionEn: c.descriptionEn || '', order: String(c.order ?? 0) });
  };

  const validate = () => {
    const e = {};
    if (!SLUG.test(form.slug.trim()) || form.slug.trim().length > 80) e.slug = t('admin.form.slugInvalid');
    ['nameAr', 'nameEn'].forEach((k) => {
      const v = form[k].trim();
      if (!v) e[k] = t('admin.common.required'); else if (v.length > 80) e[k] = t('admin.common.tooLong', { n: 80 });
    });
    ['descriptionAr', 'descriptionEn'].forEach((k) => { if (form[k].trim().length > 400) e[k] = t('admin.common.tooLong', { n: 400 }); });
    const o = Number(form.order);
    if (form.order.trim() === '' || !Number.isInteger(o) || o < 0 || o > 1000) e.order = t('admin.categories.orderInvalid');
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setFlash(null);
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await adminApi.saveCategory(editingId, {
        slug: form.slug.trim(), nameAr: form.nameAr.trim(), nameEn: form.nameEn.trim(),
        descriptionAr: form.descriptionAr.trim(), descriptionEn: form.descriptionEn.trim(), order: Number(form.order),
      });
      setFlash({ type: 'ok', text: t(editingId ? 'admin.categories.updated' : 'admin.categories.created') });
      reset();
      res.reload();
    } catch (err) {
      if (err.status === 401) return;
      const next = {};
      if (err.code === 'DUPLICATE') next.slug = t('admin.categories.slugTaken');
      (err.details || []).forEach((d) => { next[d.path] = d.message; });
      setErrors(next);
      setFlash({ type: 'error', text: t('admin.categories.saveFail') });
    } finally {
      setSaving(false);
    }
  };

  const del = async (c) => {
    setFlash(null);
    try {
      await adminApi.deleteCategory(c._id);
      setFlash({ type: 'ok', text: t('admin.categories.deleted') });
      if (editingId === c._id) reset();
      res.reload();
    } catch (err) {
      if (err.status === 401) return;
      setFlash({ type: 'error', text: err.code === 'CATEGORY_NOT_EMPTY' ? t('admin.categories.notEmpty') : t('admin.categories.deleteFail') });
    } finally {
      setConfirmId(null);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold text-olive-deep">{t('admin.categories.title')}</h1>
      <div className="mt-4" aria-live="polite"><Flash flash={flash} /></div>

      <form onSubmit={submit} noValidate className="border border-olive-deep/40 p-4" aria-label={t(editingId ? 'admin.categories.editing' : 'admin.categories.new')}>
        <h2 className="mb-3 text-lg font-bold text-olive-deep">{t(editingId ? 'admin.categories.editing' : 'admin.categories.new')}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField id="c-nameAr" label={t('admin.categories.nameAr')} dir="rtl" value={form.nameAr} onChange={set('nameAr')} error={errors.nameAr} />
          <TextField id="c-nameEn" label={t('admin.categories.nameEn')} dir="ltr" value={form.nameEn} onChange={(v) => setForm((f) => ({ ...f, nameEn: v, slug: slugTouched ? f.slug : slugify(v) }))} error={errors.nameEn} />
          <TextField id="c-slug" label={t('admin.categories.slug')} hint={t('admin.form.slugHint')} dir="ltr" value={form.slug} onChange={(v) => { setSlugTouched(true); set('slug')(v.toLowerCase()); }} error={errors.slug} />
          <TextField id="c-order" label={t('admin.categories.order')} inputMode="numeric" dir="ltr" value={form.order} onChange={set('order')} error={errors.order} />
          <TextField id="c-descriptionAr" textarea rows={2} label={t('admin.categories.descAr')} dir="rtl" value={form.descriptionAr} onChange={set('descriptionAr')} error={errors.descriptionAr} />
          <TextField id="c-descriptionEn" textarea rows={2} label={t('admin.categories.descEn')} dir="ltr" value={form.descriptionEn} onChange={set('descriptionEn')} error={errors.descriptionEn} />
        </div>
        <div className="mt-4 flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary">{saving ? t('admin.common.saving') : t('admin.common.save')}</button>
          {editingId && <button type="button" className="btn-ghost" onClick={reset}>{t('admin.common.cancel')}</button>}
        </div>
      </form>

      <div className="mt-8">
        {res.loading && !res.data && <Loading />}
        {res.error && <ErrorBox onRetry={res.reload} />}
        {res.data && res.data.categories.length === 0 && <EmptyBox title={t('admin.categories.empty')} />}
        {res.data && res.data.categories.length > 0 && (
          <ul>
            {res.data.categories.map((c) => (
              <li key={c._id} className="rule flex flex-wrap items-center gap-x-4 gap-y-1 py-3" data-testid="admin-category-row">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-bold text-olive-deep">{L(c, 'name')}</p>
                  <p className="text-sm text-ink/80"><bdi>{c.slug}</bdi> · {t('admin.categories.products', { n: c.productCount })}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" className="btn-ghost px-3 py-1.5 text-sm" onClick={() => startEdit(c)} aria-label={`${t('admin.common.edit')} ${L(c, 'name')}`}>{t('admin.common.edit')}</button>
                  {confirmId === c._id ? (
                    <>
                      <button type="button" className="btn-primary px-3 py-1.5 text-sm" onClick={() => del(c)}>{t('admin.common.confirmDelete')}</button>
                      <button type="button" className="btn-ghost px-3 py-1.5 text-sm" onClick={() => setConfirmId(null)}>{t('admin.common.cancel')}</button>
                    </>
                  ) : (
                    <button type="button" className="btn-ghost px-3 py-1.5 text-sm" onClick={() => setConfirmId(c._id)} aria-label={`${t('admin.common.delete')} ${L(c, 'name')}`}>{t('admin.common.delete')}</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
