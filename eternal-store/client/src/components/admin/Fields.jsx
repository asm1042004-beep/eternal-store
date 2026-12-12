// Small form primitives shared by the admin screens.
export function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-olive-deep">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-sm text-ink/80">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="mt-1 text-sm font-semibold text-ink">{error}</p>}
    </div>
  );
}

export function TextField({ id, label, value, onChange, error, hint, textarea = false, rows = 3, dir, ...rest }) {
  const cls = `field ${error ? 'border-ink border-2' : ''}`;
  const common = {
    id, value, dir, className: cls,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': error ? `${id}-err` : hint ? `${id}-hint` : undefined,
    onChange: (e) => onChange(e.target.value),
    ...rest,
  };
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      {textarea ? <textarea rows={rows} {...common} /> : <input {...common} />}
    </Field>
  );
}

// Accessible on/off switch.
export function Switch({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold disabled:opacity-50"
    >
      <span className={`relative inline-block h-6 w-11 border border-olive-deep ${checked ? 'bg-olive-deep' : 'bg-cream'}`} aria-hidden="true">
        <span className={`absolute top-0.5 h-4 w-4 ${checked ? 'bg-cream end-0.5' : 'bg-olive-deep start-0.5'}`} />
      </span>
      <span>{label}</span>
    </button>
  );
}

export function Flash({ flash }) {
  if (!flash) return null;
  return (
    <div role={flash.type === 'error' ? 'alert' : 'status'} className={`mb-4 border p-3 font-semibold ${flash.type === 'error' ? 'border-ink bg-beige' : 'border-olive-deep bg-cream'}`}>
      {flash.text}
    </div>
  );
}
