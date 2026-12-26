'use client';

import { useEffect, useState } from 'react';
import TrafficChart from '@/components/charts/TrafficChart';
import SaveScenarioButton from '@/components/SaveScenarioButton';
import { Panel, Spinner, WarningBar, EmptyState, KpiCard } from '@/components/ui';
import { NumberField, SelectField, SliderField } from '@/components/Fields';
import { apiFetch, queryParam } from '@/lib/client';
import { currency, compactNumber } from '@/lib/format';
import { IconActivity, IconShield, IconZap, IconDollar, IconRefresh, IconTrendingDown } from '@/components/icons';

const DEFAULTS = {
  pattern: 'diurnal',
  baseRps: 120,
  peakRps: 900,
  durationHours: 24,
  stepMinutes: 15,
  rpsPerInstance: 120,
  minInstances: 2,
  maxInstances: 15,
  headroomPercent: 30,
  scaleUpCooldownMin: 0,
  scaleDownCooldownMin: 15,
  instanceHourly: 0.0416,
  slaTargetPercent: 99.9,
  seed: 42,
};

export default function ScalingPage() {
  const [form, setForm] = useState(DEFAULTS);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [loadedFrom, setLoadedFrom] = useState(null);

  const set = (key) => (v) => setForm((f) => ({ ...f, [key]: v }));

  useEffect(() => {
    const loadId = queryParam('load');
    if (!loadId) return;
    apiFetch(`/api/scenarios/share/${encodeURIComponent(loadId)}`)
      .catch(() => apiFetch(`/api/scenarios/${encodeURIComponent(loadId)}`))
      .then((s) => {
        if (s?.data?.scaling) {
          setForm({ ...DEFAULTS, ...s.data.scaling });
          setLoadedFrom(s);
        }
      })
      .catch(() => {});
  }, []);

  const run = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError(null);
    try {
      const res = await apiFetch('/api/simulate', { method: 'POST', body: form });
      setResult(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrors(err.fields || {});
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setForm(DEFAULTS);
    setResult(null);
    setErrors({});
    setFormError(null);
  };

  const maxCapacity = (form.maxInstances || 0) * (form.rpsPerInstance || 0);

  return (
    <div className="page-enter grid gap-6 lg:grid-cols-[380px_1fr]">
      <form onSubmit={run} noValidate className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        {loadedFrom && (
          <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-xs">
            <b>{loadedFrom.name}</b> loaded — tweak parameters, then Update.
          </div>
        )}

        <Panel title="Traffic profile" subtitle="Generate the incoming workload your fleet must absorb">
          <div className="space-y-4">
            <SelectField
              label="Traffic pattern"
              value={form.pattern}
              onChange={set('pattern')}
              options={[
                { value: 'diurnal', label: 'Diurnal cycle (peak at 14:00)' },
                { value: 'steady', label: 'Steady traffic' },
                { value: 'growth', label: 'Linear growth' },
                { value: 'spiky', label: 'Random spikes (flash sale)' },
              ]}
            />
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Base traffic" name="baseRps" value={form.baseRps} onChange={set('baseRps')} min={1} max={1000000} suffix="rps" error={errors.baseRps} />
              <NumberField label="Peak traffic" name="peakRps" value={form.peakRps} onChange={set('peakRps')} min={1} max={1000000} suffix="rps" error={errors.peakRps} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Duration" name="durationHours" value={form.durationHours} onChange={set('durationHours')} min={1} max={72} suffix="hours" error={errors.durationHours} />
              <NumberField label="Step" name="stepMinutes" value={form.stepMinutes} onChange={set('stepMinutes')} min={5} max={60} suffix="min" error={errors.stepMinutes} />
            </div>
          </div>
        </Panel>

        <Panel title="Fleet & policy" subtitle="Mirrors a real auto scaling group (min/max, headroom, cooldowns)">
          <div className="space-y-4">
            <NumberField label="Capacity per instance" name="rpsPerInstance" value={form.rpsPerInstance} onChange={set('rpsPerInstance')} min={1} max={100000} suffix="rps" hint="Requests/sec one server can handle" error={errors.rpsPerInstance} />
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Min instances" name="minInstances" value={form.minInstances} onChange={set('minInstances')} min={0} max={500} error={errors.minInstances} />
              <NumberField label="Max instances" name="maxInstances" value={form.maxInstances} onChange={set('maxInstances')} min={1} max={500} error={errors.maxInstances} hint={`Max capacity: ${compactNumber(maxCapacity)} rps`} />
            </div>
            <SliderField label="Headroom buffer" value={form.headroomPercent} onChange={set('headroomPercent')} min={0} max={100} step={5} format={(v) => `${v}%`} hint="Scale to rps × (1 + headroom)" error={errors.headroomPercent} />
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Scale-up cooldown" name="scaleUpCooldownMin" value={form.scaleUpCooldownMin} onChange={set('scaleUpCooldownMin')} min={0} max={60} suffix="min" error={errors.scaleUpCooldownMin} />
              <NumberField label="Scale-down cooldown" name="scaleDownCooldownMin" value={form.scaleDownCooldownMin} onChange={set('scaleDownCooldownMin')} min={0} max={240} suffix="min" error={errors.scaleDownCooldownMin} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Instance cost" name="instanceHourly" value={form.instanceHourly} onChange={set('instanceHourly')} min={0.001} max={100} step={0.001} suffix="$/hr" error={errors.instanceHourly} />
              <NumberField label="SLA target" name="slaTargetPercent" value={form.slaTargetPercent} onChange={set('slaTargetPercent')} min={90} max={99.99} step={0.05} suffix="%" error={errors.slaTargetPercent} />
            </div>
          </div>

          {formError && (
            <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-500">{formError}</p>
          )}

          <div className="mt-4 flex gap-2">
            <button className="btn-primary flex-1" type="submit" disabled={loading}>
              {loading ? <Spinner /> : <IconZap width={15} height={15} />}
              {loading ? 'Simulating…' : 'Run 24h simulation'}
            </button>
            <button className="btn-ghost" type="button" onClick={reset} aria-label="Reset">
              <IconRefresh width={15} height={15} />
            </button>
          </div>
          <SaveScenarioButton section="scaling" data={{ scaling: form }} className="btn-ghost mt-2 w-full" label="Save as scenario" />
        </Panel>
      </form>

      <div className="space-y-4">
        {!result && !loading && (
          <EmptyState
            icon={IconActivity}
            title="No simulation yet"
            body="Configure a traffic pattern and fleet policy, then run the simulation — you'll see instance scaling over time, scaling events, cost and SLA breaches."
          />
        )}

        {loading && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="skeleton h-28" />
              <div className="skeleton h-28" />
              <div className="skeleton h-28" />
              <div className="skeleton h-28" />
            </div>
            <div className="skeleton h-72 w-full" />
          </div>
        )}

        {result && !loading && (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <KpiCard
                icon={IconShield}
                label="Availability"
                value={result.kpis.availabilityPct}
                decimals={3}
                suffix="%"
                sub={`SLA ${result.kpis.slaTargetPercent}% — ${result.kpis.slaMet ? 'met ✓' : 'missed ✗'}`}
                tone={result.kpis.slaMet ? 'emerald' : 'rose'}
              />
              <KpiCard icon={IconActivity} label="Scaling events" value={result.kpis.scalingEvents} sub={`peak ${result.kpis.peakInstances} · avg ${result.kpis.avgInstances}`} tone="violet" delay={40} />
              <KpiCard icon={IconDollar} label="Simulation cost" value={result.kpis.autoScaledCost} prefix="$" decimals={2} sub={`${result.input.durationHours}h window`} tone="blue" delay={80} />
              <KpiCard icon={IconTrendingDown} label="vs always-peak" value={result.kpis.savingsVsStaticPeakPercent} suffix="%" decimals={1} sub={`${currency(result.kpis.savingsVsStaticPeak)} saved`} tone="emerald" delay={120} />
            </div>

            {result.warnings.map((w, i) => (
              <WarningBar key={i}>{w}</WarningBar>
            ))}

            <Panel title="Traffic vs instances" subtitle="Blue area = incoming rps · purple step line = fleet size (right axis)" delay={60}>
              <TrafficChart series={result.series} height={320} />
            </Panel>

            <div className="grid gap-4 xl:grid-cols-2">
              <Panel title="Scaling events timeline" subtitle={`${result.events.length} policy-driven scale actions`} delay={100}>
                {result.events.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">No scaling events — the fleet absorbed all traffic within min/max bounds.</p>
                ) : (
                  <ol className="relative space-y-3 border-l border-slate-200 pl-4 dark:border-white/10">
                    {result.events.map((ev, i) => (
                      <li key={i} className="relative animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
                        <span className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ${ev.direction === 'up' ? 'bg-violet-500 ring-violet-500/15' : 'bg-blue-400 ring-blue-400/15'}`} />
                        <div className="flex items-baseline gap-2">
                          <span className="text-xs font-bold tabular-nums">{ev.time}</span>
                          <span className={`chip ${ev.direction === 'up' ? 'bg-violet-500/10 text-violet-500 dark:text-violet-300' : 'bg-blue-500/10 text-blue-500 dark:text-blue-300'}`}>
                            {ev.from} → {ev.to} {ev.direction === 'up' ? '▲' : '▼'}
                          </span>
                          <span className="text-[10px] text-slate-400">{compactNumber(ev.rps)} rps</span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">{ev.reason}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </Panel>

              <Panel title="What-if baselines" subtitle="Same window, fixed fleets — why auto scaling pays" delay={140}>
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3.5">
                    <div>
                      <p className="font-bold">Auto scaled ({result.input.minInstances}–{result.input.maxInstances})</p>
                      <p className="text-[11px] text-slate-400">availability {result.kpis.availabilityPct}%</p>
                    </div>
                    <p className="text-base font-extrabold tabular-nums text-emerald-500">{currency(result.kpis.autoScaledCost)}</p>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-white/10">
                    <div>
                      <p className="font-bold">Always {result.input.maxInstances} instances (peak-provisioned)</p>
                      <p className="text-[11px] text-slate-400">zero breaches, maximum idle waste</p>
                    </div>
                    <p className="text-base font-extrabold tabular-nums">{currency(result.kpis.staticPeakCost)}</p>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-white/10">
                    <div>
                      <p className="font-bold">Always {result.input.minInstances} instance(s) (min only)</p>
                      <p className="text-[11px] text-slate-400">
                        availability {result.kpis.staticMinAvailabilityPct}% — {result.kpis.staticMinAvailabilityPct < result.input.slaTargetPercent ? 'breaches SLA ✗' : 'meets SLA ✓'}
                      </p>
                    </div>
                    <p className="text-base font-extrabold tabular-nums">{currency(result.kpis.staticMinCost)}</p>
                  </div>
                  <p className="pt-1 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
                    Unserved requests: {compactNumber(result.kpis.unservedRequests)} of {compactNumber(result.kpis.totalRequests)} ({result.kpis.errorRatePct}% error rate) · breach minutes: {result.kpis.breachMinutes}
                  </p>
                </div>
              </Panel>
            </div>

            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Deterministic engine (POST /api/simulate) — same inputs & seed always produce the same trace, so you can share and reproduce any run.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
