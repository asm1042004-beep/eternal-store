import { Link } from 'react-router-dom';
import { useLang } from '../../context/LangContext';
import ApothecaryLabel from './ApothecaryLabel';
import AddToCartButton from './AddToCartButton';
import Price from '../ui/Price';

export default function ProductCard({ product, eager = false }) {
  const { t, L } = useLang();
  const img = product.images?.[0];
  const multi = (product.options || []).length > 1;
  return (
    <div>
      <Link to={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden bg-beige/50">
          {img && (
            <img
              src={img}
              alt={L(product, 'name')}
              width="600"
              height="750"
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              className={`h-full w-full object-cover ${product.inStock ? '' : 'opacity-60'}`}
            />
          )}
          {!product.inStock && (
            <span className="absolute start-0 top-3 bg-ink px-3 py-1 text-sm font-semibold text-cream">{t('states.outOfStock')}</span>
          )}
        </div>
        <div className="mt-2">
          <ApothecaryLabel product={product} compact />
        </div>
        <p className="mt-2 text-sm">
          <Price value={product.minPriceEGP} from={multi} />
        </p>
      </Link>
      <div className="mt-2">
        {multi && product.inStock ? (
          <Link to={`/product/${product.slug}`} className="btn-ghost w-full py-2 text-sm">{t('cart.chooseSize')}</Link>
        ) : (
          <AddToCartButton product={product} optionId={product.options[0]._id} compact />
        )}
      </div>
    </div>
  );
}
