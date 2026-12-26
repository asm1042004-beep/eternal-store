import { useEffect, useState } from 'react';
import { useLang } from '../../context/LangContext';
import { useCart } from '../../context/CartContext';
import { CartIcon, CheckIcon } from '../ui/Icons';

// Adds the chosen size and quantity. `qty` comes from the quantity picker on the product page;
// on cards it is always 1.
export default function AddToCartButton({ product, optionId, qty = 1, compact = false }) {
  const { t } = useLang();
  const { add } = useCart();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return undefined;
    const id = setTimeout(() => setDone(false), 2500);
    return () => clearTimeout(id);
  }, [done]);

  const option = product.options.find((o) => o._id === optionId) || product.options[0];
  const out = !product.inStock;
  return (
    <div>
      <button
        type="button"
        disabled={out}
        onClick={() => { add({ productId: product._id, optionId: option._id, size: option.size || '', label: option.label || '', price: option.priceEGP, qty }); setDone(true); }}
        className={`btn-primary w-full disabled:cursor-not-allowed disabled:border-ink/40 disabled:bg-transparent disabled:text-ink/70 ${compact ? 'py-2 text-sm' : ''}`}
      >
        {out ? t('cart.outOfStock') : done ? (<><CheckIcon width={18} height={18} /> {t('cart.added')}</>) : (<><CartIcon width={18} height={18} /> {t('cart.add')}</>)}
      </button>
      <span role="status" className="sr-only">{done ? t('cart.added') : ''}</span>
    </div>
  );
}
