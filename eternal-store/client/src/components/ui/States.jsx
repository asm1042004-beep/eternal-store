import { useLang } from '../../context/LangContext';

export function Loading({ label }) {
  const { t } = useLang();
  return (
    <div role="status" className="py-16 text-center text-olive-deep">
      <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-olive-deep border-t-transparent" aria-hidden="true" />
      <p className="mt-3">{label || t('states.loading')}</p>
    </div>
  );
}

export function ErrorBox({ onRetry, title, body }) {
  const { t } = useLang();
  return (
    <div role="alert" className="mx-auto max-w-md border border-olive-deep/60 p-6 text-center">
      <h2 className="text-lg font-bold text-olive-deep">{title || t('states.error')}</h2>
      <p className="mt-2 text-ink/80">{body || t('states.errorBody')}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-primary mt-4">
          {t('states.retry')}
        </button>
      )}
    </div>
  );
}

export function EmptyBox({ title, body, action }) {
  return (
    <div className="mx-auto max-w-md border border-dashed border-olive-deep/50 p-8 text-center">
      <h2 className="text-lg font-bold text-olive-deep">{title}</h2>
      {body && <p className="mt-2 text-ink/80">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function CardSkeletons({ count = 4 }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <li key={i}>
          <div className="aspect-[4/5] bg-beige/60" />
          <div className="mt-2 h-24 border border-beige" />
        </li>
      ))}
    </ul>
  );
}
