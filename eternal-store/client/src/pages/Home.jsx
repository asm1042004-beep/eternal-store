import { Link } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { api, waLink } from '../api/client';
import useApi, { useDocumentTitle } from '../hooks/useApi';
import ProductCard from '../components/product/ProductCard';
import Price from '../components/ui/Price';
import { Loading, ErrorBox, EmptyBox } from '../components/ui/States';
import { ArrowIcon, WhatsAppIcon } from '../components/ui/Icons';

export default function Home() {
  const { t, lang, L } = useLang();
  useDocumentTitle(t('titles.home'));
  const catalog = useApi(async (signal) => {
    const [p, c, cfg] = await Promise.all([api.products({ limit: 60 }, signal), api.categories(signal), api.config().catch(() => null)]);
    return { products: p.products, categories: c.categories, number: cfg?.whatsappNumber };
  }, 'home');

  if (catalog.loading) return <Loading />;
  if (catalog.error) return <ErrorBox onRetry={catalog.reload} />;

  const { products, categories, number } = catalog.data;
  if (!products.length) return <EmptyBox title={t('shop.emptyCatalog')} />;

  const featured = products.filter((p) => p.isFeatured);
  const best = products.filter((p) => p.isBestSeller);

  // The hero carries one real product card. Chosen by looking at every featured photo at 300 px
  // wide: only the body scrub's printed label still reads at that size (the argan and rosemary
  // bottle labels and the camel milk cream turn to mush). AMRITA is excluded by name.
  const HERO_SLUG = 'natural-powder-body-scrub';
  const heroProduct = products.find((p) => p.slug === HERO_SLUG)
    || featured.find((p) => p.slug !== 'amrita-hair-growth');

  return (
    <div className="space-y-16">
      {/* Hero: the brand statement beside one real product, so the first screen says "store". */}
      <section aria-labelledby="hero-title" className="border-b border-gold/40 py-10 md:py-14">
        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,360px)] md:gap-12">
          <div className="text-center md:text-start">
            <h1
              id="hero-title"
              className={`mx-auto max-w-2xl ${lang === 'ar' ? 'font-display text-5xl leading-[1.5] md:text-6xl' : 'text-4xl font-bold leading-tight md:text-5xl'} text-olive-deep md:mx-0`}
            >
              {t('hero.title')}
            </h1>
            <div className="mx-auto mt-6 h-px w-24 bg-gold md:mx-0" aria-hidden="true" />
            <p className="mx-auto mt-6 max-w-lg text-lg text-ink/90 md:mx-0">{t('hero.body')}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link to="/shop" className="btn-primary">{t('hero.shop')} <ArrowIcon /></Link>
              {number && (
                <a href={waLink(number, t('contact.waMsg'))} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                  <WhatsAppIcon /> {t('hero.ask')}
                </a>
              )}
            </div>
            <ul className="mx-auto mt-8 grid max-w-3xl gap-2 text-sm text-ink/85 sm:grid-cols-3 md:mx-0 md:mt-10">
              {['hero.trust1', 'hero.trust2', 'hero.trust3'].map((k) => (
                <li key={k} className="flex items-center justify-center gap-2 md:justify-start">
                  <span className="h-1.5 w-1.5 shrink-0 bg-gold" aria-hidden="true" />
                  {t(k)}
                </li>
              ))}
            </ul>
          </div>
          {heroProduct && (
            <div className="mx-auto w-full max-w-[340px] md:mx-0 md:max-w-none">
              <ProductCard product={heroProduct} eager />
            </div>
          )}
        </div>
      </section>

      {/* Category shelves */}
      <section aria-labelledby="shelves">
        <h2 id="shelves" className="text-2xl font-bold text-olive-deep">{t('home.shelves')}</h2>
        <p className="mt-1 text-ink/80">{t('home.shelvesBody')}</p>
        <div className="mt-6 space-y-10">
          {categories.map((c) => {
            const items = products.filter((p) => p.category?.slug === c.slug);
            if (!items.length) return null;
            return (
              <div key={c._id} className="rule pt-5">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-xl font-bold text-olive-deep">{L(c, 'name')}</h3>
                    <p className="text-sm text-ink/80">{L(c, 'description')}</p>
                  </div>
                  <Link to={`/shop?category=${c.slug}`} className="inline-flex items-center gap-1.5 font-semibold text-olive-deep underline-offset-4 hover:underline">
                    {t('home.viewAll')} ({t('home.count', { n: c.productCount })}) <ArrowIcon width={16} height={16} />
                  </Link>
                </div>
                <ul className="grid grid-cols-2 gap-x-4 md:grid-cols-4">
                  {items.slice(0, 4).map((p) => <li key={p._id}><ProductCard product={p} /></li>)}
                </ul>
                <div className="mt-3 h-2 border-t-2 border-olive-deep/50 bg-beige" aria-hidden="true" />
              </div>
            );
          })}
        </div>
      </section>

      {featured.length > 0 && (
        <section aria-labelledby="featured">
          <h2 id="featured" className="mb-5 text-2xl font-bold text-olive-deep">{t('home.featured')}</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {featured.slice(0, 8).map((p) => <li key={p._id}><ProductCard product={p} /></li>)}
          </ul>
        </section>
      )}

      {best.length > 0 && (
        <section aria-labelledby="best" className="max-w-2xl">
          <h2 id="best" className="mb-4 text-2xl font-bold text-olive-deep">{t('home.best')}</h2>
          <ul>
            {best.slice(0, 6).map((p) => (
              <li key={p._id} className="rule">
                <Link to={`/product/${p.slug}`} className="flex items-center gap-3 py-3 hover:bg-beige/40">
                  <span className="h-[60px] w-12 shrink-0 border border-olive-deep/10 bg-cream p-1"><img src={p.images?.[0]} alt="" width="48" height="60" loading="lazy" className="h-full w-full object-cover" /></span>
                  <span className="font-semibold">{L(p, 'name')}</span>
                  <span className="mx-1 min-w-4 flex-1 self-end border-b border-dotted border-olive-deep/50" aria-hidden="true" />
                  <Price value={p.minPriceEGP} from={p.options.length > 1} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
