'use client';

import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { compactNumber } from '@/lib/format';

function TrafficTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 text-xs shadow-card backdrop-blur dark:border-white/10 dark:bg-night-800/95">
      <div className="mb-1 font-bold">{label}</div>
      <div className="flex justify-between gap-6 text-slate-500 dark:text-slate-400">
        <span>Traffic</span>
        <span className="font-bold tabular-nums text-blue-500">{compactNumber(d.rps)} rps</span>
      </div>
      <div className="flex justify-between gap-6 text-slate-500 dark:text-slate-400">
        <span>Instances</span>
        <span className="font-bold tabular-nums text-violet-500">{d.instances}</span>
      </div>
      <div className="flex justify-between gap-6 text-slate-500 dark:text-slate-400">
        <span>Capacity</span>
        <span className="font-semibold tabular-nums">{compactNumber(d.capacity)} rps</span>
      </div>
      {d.unservedRps > 0 && (
        <div className="mt-1 flex justify-between gap-6 border-t border-slate-200 pt-1 text-red-500 dark:border-white/10">
          <span>Unserved</span>
          <span className="font-bold tabular-nums">{compactNumber(d.unservedRps)} rps</span>
        </div>
      )}
    </div>
  );
}

/** Traffic (area, left axis) + instance count (step line, right axis). */
export default function TrafficChart({ series, height = 300 }) {
  return (
    <div style={{ width: '100%', height }} className="text-slate-500 dark:text-slate-400">
      <ResponsiveContainer>
        <ComposedChart data={series} margin={{ top: 10, right: 4, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="rpsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: 'var(--chart-axis)' }} minTickGap={28} />
          <YAxis
            yAxisId="rps"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10, fill: 'var(--chart-axis)' }}
            tickFormatter={(v) => compactNumber(v)}
            width={48}
          />
          <YAxis
            yAxisId="inst"
            orientation="right"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10, fill: 'var(--chart-axis)' }}
            allowDecimals={false}
            width={30}
          />
          <Tooltip content={<TrafficTooltip />} cursor={{ stroke: 'rgba(100,116,139,0.3)', strokeDasharray: '4 4' }} />
          <Legend
            verticalAlign="top"
            height={28}
            iconType="plainline"
            wrapperStyle={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em' }}
          />
          <Area
            yAxisId="rps"
            type="monotone"
            dataKey="rps"
            name="Traffic (rps)"
            stroke="#3B82F6"
            strokeWidth={2}
            fill="url(#rpsFill)"
            dot={false}
            activeDot={{ r: 4 }}
          />
          <Line
            yAxisId="inst"
            type="stepAfter"
            dataKey="instances"
            name="Instances"
            stroke="#8B5CF6"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
