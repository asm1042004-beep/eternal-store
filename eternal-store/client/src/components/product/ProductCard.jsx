import { Link } from 'react-router-dom';
import { useLang } from '../../context/LangContext';
import ApothecaryLabel from './ApothecaryLabel';
import AddToCartButton from './AddToCartButton';
import Price from '../ui/Price';

// One card shape at every width: square photo, two-line title, label, price, and exactly one action
// pinned to the bottom, so a row of cards lines up whatever the product name length is.
export default function ProductCard({ product, eager = false }) {
  const { t, L } = useLang();
  const img = product.images?.[0];
  const multi = (product.options || []).length > 1;
  const href = `/product/${product.slug}`;

  return (
    <div className="flex h-full w-full flex-col">
      <Link to={href} className="block" tabIndex={-1} aria-hidden="true">
        <div className="relative aspect-square w-full overflow-hidden border border-olive-deep/10 bg-cream">
          {img && (
            <img
              src={img}
              alt={L(product, 'name')}
              width="600"
              height="600"
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              className={`h-full w-full object-cover p-[10%] ${product.inStock ? '' : 'opacity-60'}`}
            />
          )}
          {!product.inStock && (
            <span className="absolute start-0 top-2 bg-ink px-2 py-0.5 text-xs font-semibold text-cream">{t('states.outOfStock')}</span>
          )}
        </div>
      </Link>
      <div className="mt-2 flex flex-1 flex-col">
        <ApothecaryLabel product={product} compact />
        <div className="mt-auto pt-2">
          <p className="mb-1.5 text-sm leading-tight">
            <Price value={product.minPriceEGP} from={multi} />
          </p>
          {multi && product.inStock ? (
            <Link to={href} className="btn-ghost w-full px-2 py-2 text-xs">{t('cart.chooseSize')}</Link>
          ) : (
            <AddToCartButton product={product} optionId={product.options[0]._id} compact />
          )}
        </div>
      </div>
    </div>
  );
}
