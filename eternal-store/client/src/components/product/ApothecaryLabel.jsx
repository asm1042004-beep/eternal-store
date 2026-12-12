import { useLang } from '../../context/LangContext';

// Signature label: product name, main ingredient, size. `size` overrides the sizes derived from options.
export default function ApothecaryLabel({ product, size, compact = false }) {
  const { t, L } = useLang();
  const sizes = size !== undefined ? size : [...new Set((product.options || []).map((o) => o.size).filter(Boolean))].join(' · ');
  const sizesText = sizes || t('label.noSize');

  // In a two-column mobile grid the label has ~150px to work with: two fixed lines for the name,
  // then one tidy line per row, so nothing wraps into its neighbour or overflows the frame.
  if (compact) {
    // The ingredient can be long ("١١ زيتاً طبيعياً وفيتامينات"): it gets two lines, the size one.
    const Row = ({ k, v, lines = 1 }) => (
      <div className="flex items-baseline justify-between gap-2">
        <dt className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-olive-deep/70">{t(k)}</dt>
        <dd className={`min-w-0 text-[11px] font-semibold leading-4 text-ink ${lines > 1 ? 'line-clamp-2 text-end' : 'truncate'}`}>{v}</dd>
      </div>
    );
    return (
      <div className="border border-olive-deep/25 bg-cream p-1">
        <div className="border border-gold/60 px-2.5 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-olive-deep/70">{t('label.name')}</p>
          <p className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-5 text-olive-deep">{L(product, 'name')}</p>
          <dl className="mt-1.5 space-y-0.5 border-t border-gold/60 pt-1.5">
            <Row k="label.ingredient" v={L(product, 'mainIngredient')} lines={2} />
            <Row k="label.size" v={sizesText} />
          </dl>
        </div>
      </div>
    );
  }

  const rows = [
    ['label.ingredient', L(product, 'mainIngredient')],
    ['label.size', sizesText],
  ];
  return (
    <div className="border border-olive-deep bg-cream p-1">
      <div className="border border-gold/70 px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-olive-deep/80">{t('label.name')}</p>
        <p className="text-xl font-bold leading-snug text-olive-deep">{L(product, 'name')}</p>
        <dl className="mt-1.5 grid grid-cols-2 gap-x-4 border-t border-gold/70 pt-1.5">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-olive-deep/80">{t(k)}</dt>
              <dd className="text-base font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
