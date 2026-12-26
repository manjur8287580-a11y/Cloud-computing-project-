'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import CostBarChart from '@/components/charts/CostBarChart';
import TrafficChart from '@/components/charts/TrafficChart';
import SavingsAreaChart from '@/components/charts/SavingsAreaChart';
import { KpiCard, Panel, Spinner, ProviderBadge } from '@/components/ui';
import { ScoreBar } from '@/components/ScoreBar';
import { apiFetch } from '@/lib/client';
import { currency, pct, compactNumber } from '@/lib/format';
import { IconZap, IconDollar, IconTrendingDown, IconShield, IconActivity, IconSparkles, IconArrowRight, IconCalculator, IconSave } from '@/components/icons';

const DEMO_CALC = {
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

const DEMO_SCALE = {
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
};

const DEMO_SERVICE = { control: 6, opsExpertise: 5, budgetTightness: 6, scalability: 8, speed: 7, customization: 4 };
const DEMO_DEPLOY = { dataSensitivity: 5, compliance: 5, costOptimization: 7, scalability: 8, existingInfra: 4, community: 3 };

export default function DashboardPage() {
  const [calc, setCalc] = useState(null);
  const [scale, setScale] = useState(null);
  const [service, setService] = useState(null);
  const [deploy, setDeploy] = useState(null);
  const [scenarios, setScenarios] = useState([]);
  const [error, setError] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      apiFetch('/api/calculate', { method: 'POST', body: DEMO_CALC }),
      apiFetch('/api/simulate', { method: 'POST', body: DEMO_SCALE }),
      apiFetch('/api/recommend', { method: 'POST', body: { type: 'service-model', inputs: DEMO_SERVICE } }),
      apiFetch('/api/recommend', { method: 'POST', body: { type: 'deployment', inputs: DEMO_DEPLOY } }),
      apiFetch('/api/scenarios'),
    ])
      .then(([c, s, sv, dp, sc]) => {
        if (!alive) return;
        setCalc(c);
        setScale(s);
        setService(sv);
        setDeploy(dp);
        setScenarios((sc.scenarios || []).slice(0, 3));
        setLoaded(true);
      })
      .catch((e) => {
        if (alive) {
          setError(e.message);
          setLoaded(true);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="gradient-border glass-card relative overflow-hidden p-6 sm:p-8 animate-fade-up">
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-gradient-to-br from-blue-500/20 to-violet-600/20 blur-3xl animate-float-slow" />
        <div className="relative max-w-2xl">
          <span className="chip border border-violet-500/20 bg-violet-500/10 text-violet-500 dark:text-violet-300">
            <IconSparkles width={12} height={12} /> Hackathon-ready cloud intelligence
          </span>
          <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
            Cut cloud spend. Predict scaling. <span className="text-gradient">Decide with data.</span>
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            CloudWise compares real deployment options across AWS, Azure, Google Cloud and DigitalOcean,
            simulates auto scaling against live traffic patterns, and recommends the right service and
            deployment models — every number backed by a transparent, rule-based engine.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link href="/calculator" className="btn-primary">
              <IconCalculator width={15} height={15} /> Open Cost Calculator
            </Link>
            <Link href="/scaling" className="btn-ghost">
              <IconZap width={15} height={15} /> Run Scaling Simulation
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <Panel>
          <p className="text-sm text-red-500">
            {error} — try refreshing. The calculation APIs must be reachable for live data.
          </p>
        </Panel>
      )}

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          loading={!loaded}
          icon={IconDollar}
          label="Cheapest cloud"
          value={calc?.cheapest?.monthly ?? 0}
          prefix="$"
          decimals={0}
          sub={calc ? `${calc.cheapest.providerName} · ${calc.cheapest.instance?.name}` : ''}
          tone="blue"
          delay={0}
        />
        <KpiCard
          loading={!loaded}
          icon={IconTrendingDown}
          label="Potential savings"
          value={calc?.savings?.percent ?? 0}
          decimals={1}
          suffix="%"
          sub={calc ? `${currency(calc.savings.monthly)}/mo vs priciest` : ''}
          tone="emerald"
          delay={40}
        />
        <KpiCard
          loading={!loaded}
          icon={IconShield}
          label="Simulated availability"
          value={scale?.kpis?.availabilityPct ?? 0}
          decimals={3}
          suffix="%"
          sub={scale ? `SLA target ${scale.kpis.slaTargetPercent}% ${scale.kpis.slaMet ? '· met' : '· missed'}` : ''}
          tone={scale?.kpis?.slaMet ? 'emerald' : 'rose'}
          delay={80}
        />
        <KpiCard
          loading={!loaded}
          icon={IconActivity}
          label="Scaling events"
          value={scale?.kpis?.scalingEvents ?? 0}
          sub={scale ? `peak ${scale.kpis.peakInstances} instances` : ''}
          tone="violet"
          delay={120}
        />
        <KpiCard
          loading={!loaded}
          icon={IconZap}
          label="Auto-scale cost"
          value={scale?.kpis?.autoScaledCost ?? 0}
          prefix="$"
          decimals={2}
          sub={scale ? `saves ${pct(scale.kpis.savingsVsStaticPeakPercent, 0)} vs static` : ''}
          tone="indigo"
          delay={160}
        />
        <KpiCard
          loading={!loaded}
          icon={IconShield}
          label="SLA breach time"
          value={scale?.kpis?.breachMinutes ?? 0}
          suffix=" min"
          sub={scale ? `of ${scale.input.durationHours}h window` : ''}
          tone={scale?.kpis?.breachMinutes > 0 ? 'amber' : 'emerald'}
          delay={200}
        />
      </div>

      {/* Charts */}
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel
          title="Cloud cost comparison"
          subtitle={calc ? `3 servers · 2 vCPU / 4 GB each · 100 GB storage · 500 GB egress — monthly estimates` : 'loading…'}
          delay={60}
          action={
            calc && <Link href="/calculator" className="text-xs font-semibold text-blue-500 hover:underline">Configure →</Link>
          }
        >
          {!loaded ? (
            <div className="skeleton h-64 w-full" />
          ) : (
            <>
              <CostBarChart results={calc.results} serverCount={calc.input.serverCount} />
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                <ProviderBadge name={calc.cheapest.providerName} color={calc.cheapest.color} small />
                <span>
                  cheapest at <b className="text-slate-600 dark:text-slate-300">{currency(calc.cheapest.monthly)}/mo</b> —
                  save {currency(calc.savings.yearly)}/yr vs {calc.mostExpensive.providerName}
                </span>
              </div>
            </>
          )}
        </Panel>

        <Panel
          title="Traffic & auto scaling (24h)"
          subtitle="Diurnal pattern · 120–900 rps · 2–15 instances · 30% headroom"
          delay={100}
          action={
            scale && <Link href="/scaling" className="text-xs font-semibold text-blue-500 hover:underline">Simulate →</Link>
          }
        >
          {!loaded ? <div className="skeleton h-64 w-full" /> : <TrafficChart series={scale.series} />}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Projected 12-month savings" subtitle="Cumulative saving of the cheapest provider vs the most expensive" delay={140}>
          {!loaded ? (
            <div className="skeleton h-52 w-full" />
          ) : (
            <SavingsAreaChart cheapestMonthly={calc.cheapest.monthly} expensiveMonthly={calc.mostExpensive.monthly} />
          )}
        </Panel>

        <Panel title="Recommendation summary" subtitle="Transparent weighted scoring — no black boxes" delay={180}>
          {!loaded ? (
            <div className="skeleton h-52 w-full" />
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-blue-500/20 bg-gradient-to-r from-blue-500/[0.07] to-violet-500/[0.07] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Service model</p>
                    <p className="text-sm font-bold">{service.winner.label}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold tabular-nums">{Math.round(service.winner.score)}<span className="text-xs text-slate-400">/100</span></p>
                    <p className="text-[10px] text-slate-400">+{service.confidence} over {service.runnerUp.label.split(' ')[0]}</p>
                  </div>
                </div>
                <div className="mt-2.5"><ScoreBar score={service.winner.score} /></div>
                <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {service.winner.tagline}
                </p>
              </div>
              <div className="rounded-xl border border-violet-500/20 bg-gradient-to-r from-violet-500/[0.07] to-purple-500/[0.07] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-violet-500">Deployment model</p>
                    <p className="text-sm font-bold">{deploy.winner.label}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold tabular-nums">{Math.round(deploy.winner.score)}<span className="text-xs text-slate-400">/100</span></p>
                    <p className="text-[10px] text-slate-400">+{deploy.confidence} over {deploy.runnerUp.label.split(' ')[0]}</p>
                  </div>
                </div>
                <div className="mt-2.5"><ScoreBar score={deploy.winner.score} color="#8B5CF6" /></div>
                <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {deploy.winner.tagline}
                </p>
              </div>
              <div className="flex gap-2">
                <Link href="/service-model" className="btn-ghost flex-1 !text-xs">Tune service model</Link>
                <Link href="/deployment" className="btn-ghost flex-1 !text-xs">Tune deployment</Link>
              </div>
            </div>
          )}
        </Panel>
      </div>

      {/* Sample scenarios */}
      <Panel
        title="Sample scenarios"
        subtitle="One click to open a pre-configured, shareable analysis"
        delay={220}
        action={<Link href="/scenarios" className="btn-ghost !text-xs"><IconSave width={13} height={13} /> Manage all</Link>}
      >
        {scenarios.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">
            No scenarios yet — run <Link href="/calculator" className="text-blue-500 hover:underline">Cost Calculator</Link> and hit “Save scenario”, or run <code className="rounded bg-slate-200 px-1 dark:bg-white/10">npm run seed</code> to load demo data.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {scenarios.map((s, i) => (
              <Link
                key={s.id}
                href={`/s/${s.shareId}`}
                className="group rounded-xl border border-slate-200 bg-white/60 p-4 transition-all hover:-translate-y-0.5 hover:border-blue-400/50 hover:shadow-glow dark:border-white/[0.06] dark:bg-white/[0.03] animate-fade-up"
                style={{ animationDelay: `${240 + i * 60}ms` }}
              >
                <p className="text-sm font-bold leading-snug group-hover:text-blue-500">{s.name}</p>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
                  {s.description || 'Saved CloudWise scenario'}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {s.sections.map((sec) => (
                    <span key={sec} className="chip bg-blue-500/10 text-[10px] text-blue-500 dark:text-violet-300">{sec}</span>
                  ))}
                </div>
                <span className="mt-2.5 flex items-center gap-1 text-[11px] font-semibold text-blue-500 opacity-0 transition group-hover:opacity-100">
                  Open share view <IconArrowRight width={12} height={12} />
                </span>
              </Link>
            ))}
          </div>
        )}
      </Panel>

      <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
        All figures are estimates from the configurable engine in <code>lib/pricing.js</code> — dashboards recompute live via the REST API.
      </p>
    </div>
  );
}
