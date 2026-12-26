'use client';

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { currency } from '@/lib/format';

function SavingsTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 text-xs shadow-card backdrop-blur dark:border-white/10 dark:bg-night-800/95">
      <div className="mb-1 font-bold">Month {label}</div>
      <div className="flex justify-between gap-6 text-slate-500 dark:text-slate-400">
        <span>Cumulative saving</span>
        <span className="font-bold tabular-nums text-emerald-500">{currency(d.saving)}</span>
      </div>
      <div className="flex justify-between gap-6 text-slate-500 dark:text-slate-400">
        <span>Paying optimized</span>
        <span className="font-semibold tabular-nums">{currency(d.paying)}</span>
      </div>
      <div className="flex justify-between gap-6 text-slate-500 dark:text-slate-400">
        <span>Paying unoptimized</span>
        <span className="font-semibold tabular-nums">{currency(d.counterfactual)}</span>
      </div>
    </div>
  );
}

/** 12-month cumulative savings projection (cheapest vs most expensive provider). */
export default function SavingsAreaChart({ cheapestMonthly, expensiveMonthly, height = 240 }) {
  const data = Array.from({ length: 12 }, (_, i) => {
    const paying = Math.round(cheapestMonthly * (i + 1) * 100) / 100;
    const counterfactual = Math.round(expensiveMonthly * (i + 1) * 100) / 100;
    return { month: i + 1, paying, counterfactual, saving: Math.round((counterfactual - paying) * 100) / 100 };
  });

  return (
    <div style={{ width: '100%', height }} className="text-slate-500 dark:text-slate-400">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="saveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#10B981" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: 'var(--chart-axis)' }} tickFormatter={(m) => `M${m}`} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10, fill: 'var(--chart-axis)' }}
            tickFormatter={(v) => currency(v, { compact: true })}
            width={52}
          />
          <Tooltip content={<SavingsTooltip />} cursor={{ stroke: 'rgba(100,116,139,0.3)', strokeDasharray: '4 4' }} />
          <Area type="monotone" dataKey="saving" name="Cumulative savings" stroke="#10B981" strokeWidth={2} fill="url(#saveFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
