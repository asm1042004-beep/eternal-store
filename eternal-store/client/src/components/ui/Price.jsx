import { useLang } from '../../context/LangContext';

export default function Price({ value, from = false, className = '' }) {
  const { t } = useLang();
  return (
    <span className={className}>
      {from && <span className="me-1 text-ink/80">{t('product.from')}</span>}
      <bdi className="font-semibold">{value} {t('currency')}</bdi>
    </span>
  );
}
