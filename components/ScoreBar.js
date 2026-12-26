'use client';

/** Score bar used by both advisors to visualize option fit. */
export function ScoreBar({ score, color = '#5B72F2', delay = 0 }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/[0.07]">
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{
          width: `${Math.max(3, Math.min(100, score))}%`,
          background: `linear-gradient(90deg, ${color}, #8B5CF6)`,
          transitionDelay: `${delay}ms`,
        }}
      />
    </div>
  );
}

export function ScoreRing({ score, size = 54 }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const filled = (Math.min(100, score) / 100) * c;
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" className="text-slate-200 dark:text-white/10" strokeWidth="6" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="url(#ringGrad)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${c}`}
        style={{ transition: 'stroke-dasharray .8s cubic-bezier(.21,.6,.35,1)' }}
      />
      <defs>
        <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
    </svg>
  );
}
