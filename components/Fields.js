'use client';

/** Labeled form controls with inline validation errors. */

export function FieldError({ error }) {
  if (!error) return null;
  return <p className="mt-1 text-[11px] font-medium text-red-500 dark:text-red-400">{error}</p>;
}

export function NumberField({ label, name, value, onChange, min, max, step = 1, error, suffix, hint, disabled }) {
  return (
    <div>
      <label className="field-label" htmlFor={name}>
        <span>{label}</span>
        {suffix && <span className="normal-case text-slate-400 dark:text-slate-500">{suffix}</span>}
      </label>
      <input
        id={name}
        name={name}
        type="number"
        className={`input ${error ? 'input-error' : ''}`}
        value={value ?? ''}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        onBlur={(e) => {
          if (e.target.value !== '' && !error) {
            let v = Number(e.target.value);
            if (Number.isFinite(v) && min !== undefined && v < min) onChange(min);
            if (Number.isFinite(v) && max !== undefined && v > max) onChange(max);
          }
        }}
      />
      {hint && !error && <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">{hint}</p>}
      <FieldError error={error} />
    </div>
  );
}

export function SliderField({ label, value, onChange, min = 0, max = 10, step = 1, error, format }) {
  return (
    <div>
      <div className="field-label">
        <span>{label}</span>
        <span className="rounded-md bg-blue-500/10 px-2 py-0.5 font-bold text-blue-600 normal-case dark:text-violet-300">
          {format ? format(value) : value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
      />
      <FieldError error={error} />
    </div>
  );
}

export function SelectField({ label, name, value, onChange, options, error, hint }) {
  return (
    <div>
      <label className="field-label" htmlFor={name}>
        <span>{label}</span>
      </label>
      <select id={name} name={name} className={`input ${error ? 'input-error' : ''}`} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && !error && <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">{hint}</p>}
      <FieldError error={error} />
    </div>
  );
}

export function SegmentedControl({ label, value, onChange, options, error }) {
  return (
    <div>
      <div className="field-label">
        <span>{label}</span>
      </div>
      <div className="grid grid-flow-col auto-cols-fr gap-1 rounded-xl border border-slate-200 bg-slate-100/70 p-1 dark:border-white/10 dark:bg-white/[0.04]">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition-all duration-200 ${
              value === o.value
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-glow'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <FieldError error={error} />
    </div>
  );
}
