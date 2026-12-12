import { Link } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { api, waLink } from '../api/client';
import useApi, { useDocumentTitle } from '../hooks/useApi';
import ProductCard from '../components/product/ProductCard';
import ApothecaryLabel from '../components/product/ApothecaryLabel';
import Price from '../components/ui/Price';
import { Loading, ErrorBox, EmptyBox } from '../components/ui/States';
import { ArrowIcon, WhatsAppIcon } from '../components/ui/Icons';

export default function Home() {
  const { t, lang, L } = useLang();
  useDocumentTitle(t('titles.home'));
  const catalog = useApi(async (signal) => {
    const [p, c, cfg] = await Promise.all([api.products({ limit: 60 }, signal), api.categories(signal), api.config().catch(() => null)]);
    return { products: p.products, categories: c.categories, number: cfg?.whatsappNumber, heroImage: cfg?.heroImage || '' };
  }, 'home');

  if (catalog.loading) return <Loading />;
  if (catalog.error) return <ErrorBox onRetry={catalog.reload} />;

  const { products, categories, number, heroImage } = catalog.data;
  if (!products.length) return <EmptyBox title={t('shop.emptyCatalog')} />;

  const featured = products.filter((p) => p.isFeatured);
  const best = products.filter((p) => p.isBestSeller);
  const hero = products.find((p) => p.isFeatured && p.isBestSeller) || featured[0] || products[0];
  const heroImg = heroImage || hero.images?.[0];

  return (
    <div className="space-y-16">
      {/* Hero: one product photograph, its label beneath */}
      <section className="grid items-center gap-8 md:grid-cols-2">
        <div>
          <h1 className={`${lang === 'ar' ? 'font-display text-5xl leading-[1.5] md:text-6xl' : 'text-4xl font-bold leading-tight md:text-5xl'} text-olive-deep`}>
            {t('hero.title')}
          </h1>
          <p className="mt-4 max-w-md text-lg text-ink/90">{t('hero.body')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/shop" className="btn-primary">{t('hero.shop')} <ArrowIcon /></Link>
            {number && (
              <a href={waLink(number, t('contact.waMsg'))} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                <WhatsAppIcon /> {t('hero.ask')}
              </a>
            )}
          </div>
        </div>
        <Link to={heroImage ? '/shop' : `/product/${hero.slug}`} className="block md:mx-auto md:w-4/5">
          {heroImg && (
            <img
              src={heroImg}
              alt={heroImage ? t('hero.title') : L(hero, 'name')}
              width="600"
              height="750"
              fetchpriority="high"
              className="aspect-[4/5] w-full bg-beige/50 object-cover"
            />
          )}
          {/* A marketing photo already carries the branding, so the apothecary label only sits under a product shot. */}
          {!heroImage && <div className="-mt-6 px-4"><ApothecaryLabel product={hero} compact /></div>}
        </Link>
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
                  <img src={p.images?.[0]} alt="" width="48" height="60" loading="lazy" className="h-[60px] w-12 shrink-0 bg-beige/50 object-cover" />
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
