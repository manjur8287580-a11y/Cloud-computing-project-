'use client';

import useCountUp from './useCountUp';
import { currency } from '@/lib/format';

/** Dashboard KPI card with animated count-up value. */
export function KpiCard({ icon, label, value, display, prefix = '', suffix = '', decimals = 0, sub, tone = 'blue', delay = 0, loading }) {
  const animated = useCountUp(loading ? 0 : value, 800);
  const Icon = icon;

  const tones = {
    blue: 'from-blue-500 to-blue-600',
    violet: 'from-violet-500 to-purple-600',
    emerald: 'from-emerald-500 to-teal-600',
    amber: 'from-amber-500 to-orange-600',
    rose: 'from-rose-500 to-pink-600',
    indigo: 'from-indigo-500 to-blue-600',
  };

  if (loading) {
    return (
      <div className="glass-card p-5">
        <div className="skeleton h-4 w-24" />
        <div className="skeleton mt-3 h-8 w-32" />
        <div className="skeleton mt-3 h-3 w-20" />
      </div>
    );
  }

  const text =
    display !== undefined
      ? display
      : `${prefix}${animated.toLocaleString('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}${suffix}`;

  return (
    <div className="glass-card group relative overflow-hidden p-5 transition-transform duration-200 hover:-translate-y-0.5 animate-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <div className={`absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-to-br ${tones[tone]} opacity-10 blur-xl transition-opacity group-hover:opacity-25`} />
      <div className="flex items-center gap-2">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${tones[tone]} text-white shadow-sm`}>
          <Icon width={15} height={15} />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <div className="mt-3 text-2xl font-extrabold tracking-tight tabular-nums sm:text-[1.7rem]">{text}</div>
      {sub && <div className="mt-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">{sub}</div>}
    </div>
  );
}

/** Panel with a title row. */
export function Panel({ title, subtitle, action, children, className = '', delay = 0 }) {
  return (
    <section className={`glass-card p-5 animate-fade-up ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Spinner({ className = '' }) {
  return (
    <svg className={`animate-spin ${className}`} width="16" height="16" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyState({ icon, title, body, action }) {
  const Icon = icon;
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-6 py-14 text-center dark:border-white/10">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/15 to-violet-500/15 text-blue-500 dark:text-violet-300">
        <Icon width={22} height={22} />
      </span>
      <h3 className="mt-3 text-sm font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400 dark:text-slate-500">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ProviderBadge({ name, color, small }) {
  return (
    <span
      className={`chip ${small ? 'text-[10px]' : ''}`}
      style={{ backgroundColor: `${color}1A`, color, border: `1px solid ${color}33` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {name}
    </span>
  );
}

export function WarningBar({ children }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
      <svg className="mt-0.5 shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
      <span>{children}</span>
    </div>
  );
}

export { currency };
