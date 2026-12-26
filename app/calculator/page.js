'use client';

import { useEffect, useState } from 'react';
import CostBarChart from '@/components/charts/CostBarChart';
import SaveScenarioButton from '@/components/SaveScenarioButton';
import { Panel, Spinner, ProviderBadge, WarningBar, EmptyState } from '@/components/ui';
import { NumberField, SelectField, SegmentedControl, SliderField } from '@/components/Fields';
import { apiFetch, queryParam } from '@/lib/client';
import { currency } from '@/lib/format';
import { IconCalculator, IconTrendingDown, IconCheck, IconRefresh, IconSparkles, IconArrowRight } from '@/components/icons';

const DEFAULTS = {
  workloadType: 'web_app',
  serverCount: 3,
  vcpu: 2,
  ramGB: 4,
  storageGB: 100,
  bandwidthGB: 500,
  utilization: 60,
  pricingModel: 'on_demand',
  regionId: 'us-east',
};

const PRESETS = [
  { value: 'web_app', label: 'Web App' },
  { value: 'api_backend', label: 'API' },
  { value: 'database', label: 'Database' },
  { value: 'ml_batch', label: 'ML / Batch' },
  { value: 'microservices', label: 'Microservices' },
];

const PRESET_META = {
  web_app: { serverCount: 3, vcpu: 2, ramGB: 4, storageGB: 80, bandwidthGB: 500, utilization: 60 },
  api_backend: { serverCount: 2, vcpu: 4, ramGB: 8, storageGB: 100, bandwidthGB: 1000, utilization: 65 },
  database: { serverCount: 1, vcpu: 4, ramGB: 16, storageGB: 500, bandwidthGB: 200, utilization: 70 },
  ml_batch: { serverCount: 1, vcpu: 8, ramGB: 32, storageGB: 250, bandwidthGB: 300, utilization: 85 },
  microservices: { serverCount: 6, vcpu: 2, ramGB: 8, storageGB: 60, bandwidthGB: 800, utilization: 55 },
};

export default function CalculatorPage() {
  const [form, setForm] = useState(DEFAULTS);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [loadedFrom, setLoadedFrom] = useState(null);

  const set = (key) => (v) => setForm((f) => ({ ...f, [key]: v }));

  // load scenario via ?load=<shareId|id>
  useEffect(() => {
    const loadId = queryParam('load');
    if (!loadId) return;
    apiFetch(`/api/scenarios/share/${encodeURIComponent(loadId)}`)
      .catch(() => apiFetch(`/api/scenarios/${encodeURIComponent(loadId)}`))
      .then((s) => {
        if (s?.data?.calculator) {
          setForm({ ...DEFAULTS, ...s.data.calculator });
          setLoadedFrom(s);
        }
      })
      .catch(() => {});
  }, []);

  const applyPreset = (preset) => {
    setForm((f) => ({ ...f, workloadType: preset, ...(PRESET_META[preset] || {}) }));
  };

  const run = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError(null);
    try {
      const res = await apiFetch('/api/calculate', { method: 'POST', body: form });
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

  return (
    <div className="page-enter grid gap-6 lg:grid-cols-[380px_1fr]">
      {/* -------- form column -------- */}
      <form onSubmit={run} noValidate className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        {loadedFrom && (
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs">
            <b>{loadedFrom.name}</b> loaded — edit freely, then Update the scenario.
          </div>
        )}

        <Panel title="Workload requirements" subtitle="Pick a preset, then fine-tune — every field feeds the transparent engine">
          <div className="space-y-4">
            <SegmentedControl label="Workload preset" value={form.workloadType} onChange={applyPreset} options={PRESETS} />

            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Servers" name="serverCount" value={form.serverCount} onChange={set('serverCount')} min={1} max={500} error={errors.serverCount} />
              <SliderField label="Avg utilization" value={form.utilization} onChange={set('utilization')} min={10} max={100} step={5} format={(v) => `${v}%`} error={errors.utilization} />
              <NumberField label="vCPU / server" name="vcpu" value={form.vcpu} onChange={set('vcpu')} min={1} max={128} error={errors.vcpu} />
              <NumberField label="RAM / server" name="ramGB" value={form.ramGB} onChange={set('ramGB')} min={0.5} max={1024} step={0.5} suffix="GB" error={errors.ramGB} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Storage (total)" name="storageGB" value={form.storageGB} onChange={set('storageGB')} min={0} max={100000} suffix="GB" error={errors.storageGB} />
              <NumberField label="Egress / month" name="bandwidthGB" value={form.bandwidthGB} onChange={set('bandwidthGB')} min={0} max={1000000} suffix="GB" error={errors.bandwidthGB} />
            </div>

            <SelectField
              label="Region"
              name="regionId"
              value={form.regionId}
              onChange={set('regionId')}
              options={[
                { value: 'us-east', label: 'US East (N. Virginia) — ×1.00' },
                { value: 'us-west', label: 'US West (Oregon) — ×1.02' },
                { value: 'eu-west', label: 'EU (Ireland) — ×1.04' },
                { value: 'ap-south', label: 'Asia Pacific (Mumbai) — ×1.06' },
                { value: 'ap-southeast', label: 'Asia Pacific (Singapore) — ×1.08' },
              ]}
            />

            <SegmentedControl
              label="Pricing model"
              value={form.pricingModel}
              onChange={set('pricingModel')}
              options={[
                { value: 'on_demand', label: 'On-Demand' },
                { value: 'reserved_1yr', label: 'Reserved 1y' },
                { value: 'reserved_3yr', label: 'Reserved 3y' },
                { value: 'spot', label: 'Spot' },
              ]}
            />
          </div>

          {formError && (
            <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-500">{formError}</p>
          )}

          <div className="mt-4 flex gap-2">
            <button className="btn-primary flex-1" type="submit" disabled={loading}>
              {loading ? <Spinner /> : <IconCalculator width={15} height={15} />}
              {loading ? 'Comparing clouds…' : 'Compare 4 clouds'}
            </button>
            <button className="btn-ghost" type="button" onClick={reset} aria-label="Reset form">
              <IconRefresh width={15} height={15} />
            </button>
          </div>
          <SaveScenarioButton
            section="calculator"
            data={{ calculator: form }}
            className="btn-ghost mt-2 w-full"
            label="Save as scenario"
          />
        </Panel>

        <p className="px-1 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
          Engine rules: cheapest instance with ≥ your vCPU & RAM per provider · storage & egress billed at sample
          list rates after free allowance · billing-model discounts apply to compute only.
        </p>
      </form>

      {/* -------- results column -------- */}
      <div className="space-y-4">
        {!result && !loading && (
          <EmptyState
            icon={IconCalculator}
            title="No comparison yet"
            body="Set your workload on the left and hit “Compare 4 clouds” — hourly, monthly and yearly estimates for AWS, Azure, Google Cloud and DigitalOcean will appear here."
          />
        )}

        {loading && (
          <div className="space-y-4">
            <div className="skeleton h-28 w-full" />
            <div className="skeleton h-72 w-full" />
            <div className="grid grid-cols-2 gap-3">
              <div className="skeleton h-40" />
              <div className="skeleton h-40" />
            </div>
          </div>
        )}

        {result && !loading && (
          <>
            {/* cheapest banner */}
            <div className="gradient-border glass-card relative overflow-hidden p-5 animate-fade-up">
              <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-gradient-to-br from-emerald-500/15 to-blue-500/15 blur-2xl" />
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="chip border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <IconCheck width={11} height={11} /> Cheapest option
                  </span>
                  <div className="mt-2 flex items-center gap-2.5">
                    <ProviderBadge name={result.cheapest.providerName} color={result.cheapest.color} />
                    <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                      {result.cheapest.instance?.name} × {result.input.serverCount}
                    </span>
                  </div>
                  <p className="mt-2.5 text-3xl font-extrabold tabular-nums tracking-tight">
                    {currency(result.cheapest.monthly)}
                    <span className="text-sm font-semibold text-slate-400">/mo</span>
                    <span className="ml-2 text-sm font-semibold text-slate-400">· {currency(result.cheapest.hourly, { decimals: 4 })}/hr · {currency(result.cheapest.yearly)}/yr</span>
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-500/10 p-4 text-right">
                  <p className="flex items-center justify-end gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    <IconTrendingDown width={12} height={12} /> Potential savings
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {result.savings.percent}%
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {currency(result.savings.monthly)}/mo · {currency(result.savings.yearly)}/yr
                    <br />vs {result.mostExpensive.providerName}
                  </p>
                </div>
              </div>
            </div>

            {result.warnings?.map((w, i) => (
              <WarningBar key={i}>{w}</WarningBar>
            ))}

            <Panel title="Provider comparison" subtitle={`${result.region.label} · ${result.pricingModel.label} · ${result.input.hoursPerMonth} hrs/month — estimated costs`} delay={40}>
              <CostBarChart results={result.results} serverCount={result.input.serverCount} />
            </Panel>

            <div className="grid gap-3 sm:grid-cols-2">
              {result.results.map((r, i) => (
                <div
                  key={r.provider}
                  className={`glass-card relative p-4 transition-transform hover:-translate-y-0.5 animate-fade-up ${r.fits && r.provider === result.cheapest.provider ? 'gradient-border' : ''}`}
                  style={{ animationDelay: `${80 + i * 50}ms` }}
                >
                  {r.fits && r.provider === result.cheapest.provider && (
                    <span className="absolute right-3 top-3 chip bg-gradient-to-r from-blue-600 to-violet-600 text-[9px] text-white">BEST VALUE</span>
                  )}
                  <div className="flex items-center gap-2">
                    <ProviderBadge name={r.providerName} color={r.color} />
                  </div>
                  {r.fits ? (
                    <>
                      <p className="mt-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {r.instance.name} · {r.instance.vcpu} vCPU / {r.instance.ramGB} GB
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-lg bg-slate-100/80 p-2 dark:bg-white/[0.04]">
                          <p className="text-[9px] font-bold uppercase text-slate-400">Hourly</p>
                          <p className="text-xs font-bold tabular-nums">{currency(r.hourly, { decimals: 4 })}</p>
                        </div>
                        <div className="rounded-lg bg-slate-100/80 p-2 dark:bg-white/[0.04]">
                          <p className="text-[9px] font-bold uppercase text-slate-400">Monthly</p>
                          <p className="text-xs font-bold tabular-nums">{currency(r.monthly)}</p>
                        </div>
                        <div className="rounded-lg bg-slate-100/80 p-2 dark:bg-white/[0.04]">
                          <p className="text-[9px] font-bold uppercase text-slate-400">Yearly</p>
                          <p className="text-xs font-bold tabular-nums">{currency(r.yearly)}</p>
                        </div>
                      </div>
                      <p className="mt-2 text-[10px] leading-relaxed text-slate-400 dark:text-slate-500">
                        compute {currency(r.breakdown.computeMonthly)} · storage {currency(r.breakdown.storageMonthly)} · egress {currency(r.breakdown.bandwidthMonthly)}
                      </p>
                    </>
                  ) : (
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-400">{r.reason}</p>
                  )}
                </div>
              ))}
            </div>

            <Panel title="Billing model comparison" subtitle={`Same ${result.cheapest.providerName} deployment — commitment discounts (compute only)`} delay={120}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400 dark:border-white/10">
                      <th className="pb-2 pr-3 font-bold">Model</th>
                      <th className="pb-2 pr-3 font-bold">Eff. hourly</th>
                      <th className="pb-2 pr-3 font-bold">Monthly</th>
                      <th className="pb-2 pr-3 font-bold">Yearly</th>
                      <th className="pb-2 font-bold">vs On-Demand</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.billingComparison.map((b) => (
                      <tr key={b.id} className={`border-b border-slate-100 last:border-0 dark:border-white/[0.05] ${b.id === result.input.pricingModel ? 'bg-blue-500/[0.06]' : ''}`}>
                        <td className="py-2.5 pr-3">
                          <span className="font-bold">{b.label}</span>
                          <span className="block text-[10px] text-slate-400">{b.note}</span>
                        </td>
                        <td className="py-2.5 pr-3 tabular-nums">{currency(b.effectiveHourly, { decimals: 5 })}</td>
                        <td className="py-2.5 pr-3 font-bold tabular-nums">{currency(b.totalMonthly)}</td>
                        <td className="py-2.5 pr-3 tabular-nums">{currency(b.yearly)}</td>
                        <td className="py-2.5 tabular-nums">
                          {b.vsOnDemandPercent > 0 ? (
                            <span className="font-bold text-emerald-500">−{b.vsOnDemandPercent}%</span>
                          ) : (
                            <span className="text-slate-400">baseline</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            {result.rightSize && (
              <div className="glass-card border-emerald-500/30 p-5 animate-fade-up" style={{ animationDelay: '160ms' }}>
                <span className="chip border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <IconSparkles width={11} height={11} /> Right-sizing insight
                </span>
                <p className="mt-2.5 text-sm leading-relaxed">
                  {result.rightSize.rationale} Switching to <b>{result.rightSize.providerName} {result.rightSize.instanceId}</b> ({result.rightSize.targetVcpu} vCPU / {result.rightSize.targetRam} GB) costs{' '}
                  <b>{currency(result.rightSize.monthly)}/mo</b> — saving <b className="text-emerald-500">{currency(result.rightSize.savingMonthly)}/mo ({result.rightSize.savingPercent}%)</b>.
                </p>
              </div>
            )}

            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Estimates generated by the rule-based engine (POST /api/calculate) from configurable sample pricing — see <a href="/architecture" className="text-blue-500 hover:underline">Architecture</a> for formulas. <IconArrowRight width={10} height={10} className="inline" />
            </p>
          </>
        )}
      </div>
    </div>
  );
}
