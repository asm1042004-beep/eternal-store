import { useLang } from '../../context/LangContext';

// Signature label: product name, main ingredient, size. `size` overrides the sizes derived from options.
export default function ApothecaryLabel({ product, size, compact = false }) {
  const { t, L } = useLang();
  const sizes = size !== undefined ? size : [...new Set((product.options || []).map((o) => o.size).filter(Boolean))].join(' · ');
  const rows = [
    ['label.ingredient', L(product, 'mainIngredient')],
    ['label.size', sizes || t('label.noSize')],
  ];
  return (
    <div className="border border-olive-deep bg-cream p-1">
      <div className={`border border-gold/70 ${compact ? 'px-2.5 py-2' : 'px-4 py-3'}`}>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-olive-deep/80">{t('label.name')}</p>
        <p className={`${compact ? 'text-base' : 'text-xl'} font-bold leading-snug text-olive-deep`}>{L(product, 'name')}</p>
        <dl className={`mt-1.5 border-t border-gold/70 pt-1.5 ${compact ? 'space-y-0.5' : 'grid grid-cols-2 gap-x-4'}`}>
          {rows.map(([k, v]) => (
            <div key={k} className={compact ? 'flex items-baseline justify-between gap-2 text-sm' : ''}>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-olive-deep/80">{t(k)}</dt>
              <dd className={compact ? 'font-semibold' : 'text-base font-semibold'}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
