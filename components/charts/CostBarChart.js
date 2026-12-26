'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts';
import { currency } from '@/lib/format';

function CostTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 text-xs shadow-card backdrop-blur dark:border-white/10 dark:bg-night-800/95">
      <div className="mb-1.5 flex items-center gap-2 font-bold">
        <span className="h-2 w-2 rounded-full" style={{ background: d.fill }} />
        {d.providerName}
      </div>
      {d.fits ? (
        <>
          <div className="flex justify-between gap-6 text-slate-500 dark:text-slate-400">
            <span>Monthly</span>
            <span className="font-bold tabular-nums text-slate-800 dark:text-slate-100">{currency(d.monthly)}</span>
          </div>
          <div className="flex justify-between gap-6 text-slate-500 dark:text-slate-400">
            <span>Yearly</span>
            <span className="font-semibold tabular-nums">{currency(d.yearly)}</span>
          </div>
          <div className="mt-1 border-t border-slate-200 pt-1 text-[10px] dark:border-white/10">
            {d.instanceName} × {d.serverCount} servers
          </div>
        </>
      ) : (
        <div className="text-[10px] text-slate-400">No fitting instance</div>
      )}
    </div>
  );
}

/** Monthly cost comparison across providers. */
export default function CostBarChart({ results, serverCount = 1, height = 280 }) {
  const data = results
    .filter((r) => r.fits)
    .map((r) => ({
      name: r.providerName,
      providerName: r.providerName,
      monthly: r.monthly,
      yearly: r.yearly,
      fill: r.color,
      instanceName: r.instance?.name,
      serverCount,
    }));

  const cheapest = data.reduce((min, d) => (d.monthly < min ? d.monthly : min), Infinity);

  return (
    <div style={{ width: '100%', height }} className="text-slate-500 dark:text-slate-400">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 24, right: 8, left: 0, bottom: 4 }} barCategoryGap="28%">
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
            tickFormatter={(v) => currency(v, { compact: true })}
            width={52}
          />
          <Tooltip content={<CostTooltip />} cursor={{ fill: 'rgba(100,116,139,0.08)' }} />
          <Bar dataKey="monthly" radius={[8, 8, 0, 0]} maxBarSize={64}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.fill} opacity={d.monthly === cheapest ? 1 : 0.55} />
            ))}
            <LabelList
              dataKey="monthly"
              position="top"
              formatter={(v) => currency(v, { compact: true, decimals: 0 })}
              style={{ fontSize: 11, fontWeight: 700, fill: 'var(--chart-axis)' }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
