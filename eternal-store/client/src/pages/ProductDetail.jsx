import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { MAX_QTY } from '../context/CartContext';
import { api, waLink } from '../api/client';
import useApi, { useDocumentTitle } from '../hooks/useApi';
import ApothecaryLabel from '../components/product/ApothecaryLabel';
import AddToCartButton from '../components/product/AddToCartButton';
import ProductCard from '../components/product/ProductCard';
import Price from '../components/ui/Price';
import { Loading, ErrorBox, EmptyBox } from '../components/ui/States';
import { ArrowIcon, WhatsAppIcon } from '../components/ui/Icons';

export default function ProductDetail() {
  const { slug } = useParams();
  const { t, L, lang } = useLang();
  const res = useApi((s) => api.product(slug, s), `p:${slug}`);
  const rel = useApi((s) => api.related(slug, s), `r:${slug}`);
  const cfg = useApi(() => api.config(), 'config');
  const [optionId, setOptionId] = useState(null);
  const [qty, setQty] = useState(1);
  const [imgIdx, setImgIdx] = useState(0);

  const p = res.data?.product;
  useEffect(() => { setOptionId(null); setQty(1); setImgIdx(0); }, [slug]);
  useDocumentTitle(p ? `${L(p, 'name')} — Eternal` : 'Eternal');

  if (res.loading) return <Loading />;
  if (res.error?.status === 404) {
    return <EmptyBox title={t('product.notFound')} body={t('product.notFoundBody')} action={<Link to="/shop" className="btn-primary">{t('product.back')}</Link>} />;
  }
  if (res.error) return <ErrorBox onRetry={res.reload} />;

  const option = p.options.find((o) => o._id === optionId) || p.options[0];
  const multi = p.options.length > 1;
  const images = p.images || [];
  const hasVariants = p.options.some((o) => o.label);
  const gallery = option.image && !images.includes(option.image) ? [option.image, ...images] : images;
  const ingredients = L(p, 'ingredients');
  const optionBenefits = (lang === 'ar' ? option.benefitsAr : option.benefitsEn) || [];
  const benefits = optionBenefits.length ? optionBenefits : (lang === 'ar' ? p.benefitsAr : p.benefitsEn);
  const optionDescription = (lang === 'ar' ? option.descriptionAr : option.descriptionEn) || '';
  const tip = lang === 'ar' ? p.tipAr : p.tipEn;
  const number = cfg.data?.whatsappNumber;

  return (
    <article>
      <Link to="/shop" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-olive-deep hover:underline">
        <ArrowIcon width={16} height={16} className="rotate-180" /> {t('product.back')}
      </Link>
      <div className="grid gap-8 md:grid-cols-2">
        <div role="group" aria-label={t('product.gallery')}>
          <div className="aspect-[4/5] border border-olive-deep/10 bg-cream">
            {gallery[imgIdx] && <img src={gallery[imgIdx]} alt={L(p, 'name')} width="600" height="750" fetchpriority="high" className="h-full w-full object-cover p-[8%]" />}
          </div>
          {gallery.length > 1 && (
            <ul className="mt-3 flex gap-2">
              {gallery.map((src, i) => (
                <li key={src}>
                  <button type="button" onClick={() => setImgIdx(i)} aria-label={t('product.image', { n: i + 1 })} aria-current={i === imgIdx} className={`block h-20 w-16 border ${i === imgIdx ? 'border-olive-deep' : 'border-beige'}`}>
                    <img src={src} alt="" width="64" height="80" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          {p.category && (
            <Link to={`/shop?category=${p.category.slug}`} className="text-sm font-semibold text-olive-deep underline-offset-4 hover:underline">{L(p.category, 'name')}</Link>
          )}
          <h1 className="mt-1 text-3xl font-bold text-olive-deep">{L(p, 'name')}</h1>
          <div className="mt-4"><ApothecaryLabel product={p} size={option.size || undefined} /></div>

          {multi && (
            <div className="mt-5" role="radiogroup" aria-label={hasVariants ? t('product.chooseVariant') : t('product.chooseSize')}>
              <p className="mb-2 text-sm font-semibold text-olive-deep">{hasVariants ? t('product.chooseVariant') : t('product.chooseSize')}</p>
              <div className="flex flex-wrap gap-2">
                {p.options.map((o) => {
                  const on = o._id === option._id;
                  return (
                    <button key={o._id} type="button" role="radio" aria-checked={on} onClick={() => setOptionId(o._id)} className={`border px-4 py-2 font-semibold min-h-[44px] ${on ? 'border-olive-deep bg-olive-deep text-cream' : 'border-olive-deep/60 text-olive-deep hover:bg-beige'}`}>
                      <bdi>{o.label || o.size}</bdi> · <bdi>{o.priceEGP} {t('currency')}</bdi>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="mt-5 text-2xl"><Price value={option.priceEGP} /></p>
          <p className={`mt-1 font-semibold ${p.inStock ? 'text-olive-deep' : 'text-ink'}`}>
            {p.inStock ? t('product.inStock') : t('product.outOfStock')}
          </p>

          <div className="mt-5 flex flex-wrap items-end gap-5">
            <div>
              <p className="mb-2 text-sm font-semibold text-olive-deep" id="qty-label">{t('product.qty')}</p>
              <div className="inline-flex items-center border border-olive-deep/60" role="group" aria-labelledby="qty-label">
                <button type="button" className="min-h-[44px] w-11 text-xl font-semibold disabled:opacity-40" aria-label={t('cart.decrease')} disabled={!p.inStock || qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                <span className="min-w-9 text-center font-semibold" aria-live="polite" data-testid="product-qty">{qty}</span>
                <button type="button" className="min-h-[44px] w-11 text-xl font-semibold disabled:opacity-40" aria-label={t('cart.increase')} disabled={!p.inStock || qty >= MAX_QTY} onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}>+</button>
              </div>
            </div>
            <div className="min-w-[12rem] flex-1">
              <AddToCartButton product={p} optionId={option._id} qty={qty} />
            </div>
          </div>

          <Link to="/cart" className="mt-2 inline-block text-sm font-semibold text-olive-deep underline-offset-4 hover:underline">{t('cart.viewCart')}</Link>

          {number && (
            <a href={waLink(number, t('product.waAsk', { name: L(p, 'name') }))} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-3">
              <WhatsAppIcon /> {t('product.askWa')}
            </a>
          )}

          <div className="mt-8 space-y-6">
            {(optionDescription || L(p, 'description')) && <Section title={t('product.description')}><p>{optionDescription || L(p, 'description')}</p></Section>}
            <Section title={t('product.ingredients')}>
              <p>{ingredients || t('product.noIngredients')}</p>
            </Section>
            {tip && <Section title={t('product.tip')}><p>{tip}</p></Section>}
            {benefits?.length > 0 && (
              <Section title={t('product.benefits')}>
                <ul className="list-disc ps-5">{benefits.map((b) => <li key={b}>{b}</li>)}</ul>
              </Section>
            )}
            {L(p, 'howToUse') && <Section title={t('product.howTo')}><p>{L(p, 'howToUse')}</p></Section>}
          </div>
        </div>
      </div>

      <section className="mt-16" aria-labelledby="related">
        <h2 id="related" className="mb-5 text-2xl font-bold text-olive-deep">{t('product.related')}</h2>
        {rel.loading && <Loading />}
        {rel.error && <ErrorBox onRetry={rel.reload} />}
        {rel.data && (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {rel.data.products.map((r) => <li key={r._id}><ProductCard product={r} /></li>)}
          </ul>
        )}
      </section>
    </article>
  );
}

function Section({ title, children }) {
  return (
    <section className="rule pt-4">
      <h2 className="mb-2 text-lg font-bold text-olive-deep">{title}</h2>
      <div className="text-ink/90 leading-relaxed">{children}</div>
    </section>
  );
}
