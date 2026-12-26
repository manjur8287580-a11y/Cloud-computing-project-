import { notFound } from 'next/navigation';
import Link from 'next/link';
import db from '@/lib/db';
import { calculateCosts } from '@/lib/calculator';
import { simulateScaling } from '@/lib/scaling';
import { recommendServiceModel, recommendDeployment } from '@/lib/advisor';
import { currency } from '@/lib/format';

export const dynamic = 'force-dynamic';

const SECTION_TITLES = {
  calculator: 'Cloud Cost Comparison',
  scaling: 'Auto Scaling Simulation',
  serviceModel: 'Service Model Recommendation',
  deployment: 'Deployment Model Recommendation',
};

function Section({ title, subtitle, children }) {
  return (
    <section className="glass-card p-5">
      <h2 className="text-sm font-bold">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default async function SharedScenarioPage({ params }) {
  const scenario = await db.getScenarioByShareId(params.shareId).catch(() => null);
  if (!scenario) notFound();

  const data = scenario.data || {};
  const calc = (() => {
    try {
      return data.calculator ? calculateCosts(data.calculator) : null;
    } catch {
      return { error: true };
    }
  })();
  const scale = (() => {
    try {
      return data.scaling ? simulateScaling(data.scaling) : null;
    } catch {
      return { error: true };
    }
  })();
  const service = (() => {
    try {
      return data.serviceModel ? recommendServiceModel(data.serviceModel) : null;
    } catch {
      return { error: true };
    }
  })();
  const deploy = (() => {
    try {
      return data.deployment ? recommendDeployment(data.deployment) : null;
    } catch {
      return { error: true };
    }
  })();

  return (
    <div className="page-enter mx-auto max-w-5xl space-y-5">
      <div className="gradient-border glass-card p-6">
        <span className="chip border border-blue-500/25 bg-blue-500/10 text-blue-500">Shared scenario</span>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight">{scenario.name}</h1>
        {scenario.description && (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">{scenario.description}</p>
        )}
        <p className="mt-2 text-[11px] text-slate-400">
          Created {new Date(scenario.createdAt).toLocaleString('en-US')} · read-only recomputation of saved inputs
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {data.calculator && (
            <Link className="btn-primary !text-xs" href={`/calculator?load=${scenario.shareId}&name=${encodeURIComponent(scenario.name)}`}>
              Edit in Cost Calculator
            </Link>
          )}
          {data.scaling && (
            <Link className="btn-ghost !text-xs" href={`/scaling?load=${scenario.shareId}&name=${encodeURIComponent(scenario.name)}`}>
              Edit in Scaling Simulator
            </Link>
          )}
          {data.serviceModel && (
            <Link className="btn-ghost !text-xs" href={`/service-model?load=${scenario.shareId}&name=${encodeURIComponent(scenario.name)}`}>
              Edit in Service Advisor
            </Link>
          )}
          {data.deployment && (
            <Link className="btn-ghost !text-xs" href={`/deployment?load=${scenario.shareId}&name=${encodeURIComponent(scenario.name)}`}>
              Edit in Deployment Advisor
            </Link>
          )}
        </div>
      </div>

      {calc && !calc.error && (
        <Section title={SECTION_TITLES.calculator} subtitle={`${calc.region.label} · ${calc.pricingModel.label}`}>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-100/70 p-4 text-center dark:bg-white/[0.04]">
              <p className="text-[10px] font-bold uppercase text-slate-400">Cheapest</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums">{currency(calc.cheapest.monthly)}/mo</p>
              <p className="text-[11px] text-slate-400">{calc.cheapest.providerName} · {calc.cheapest.instance?.name}</p>
            </div>
            <div className="rounded-xl bg-slate-100/70 p-4 text-center dark:bg-white/[0.04]">
              <p className="text-[10px] font-bold uppercase text-slate-400">Potential savings</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-emerald-500">{calc.savings.percent}%</p>
              <p className="text-[11px] text-slate-400">{currency(calc.savings.yearly)}/yr vs {calc.mostExpensive.providerName}</p>
            </div>
            <div className="rounded-xl bg-slate-100/70 p-4 text-center dark:bg-white/[0.04]">
              <p className="text-[10px] font-bold uppercase text-slate-400">Configuration</p>
              <p className="mt-1 text-sm font-bold">{calc.input.serverCount} × ({calc.input.vcpu} vCPU / {calc.input.ramGB} GB)</p>
              <p className="text-[11px] text-slate-400">{calc.input.storageGB} GB storage · {calc.input.bandwidthGB} GB egress</p>
            </div>
          </div>
        </Section>
      )}

      {scale && !scale.error && (
        <Section title={SECTION_TITLES.scaling} subtitle={`${scale.input.pattern} · ${scale.input.baseRps}–${scale.input.peakRps} rps · ${scale.input.minInstances}–${scale.input.maxInstances} instances`}>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-100/70 p-4 text-center dark:bg-white/[0.04]">
              <p className="text-[10px] font-bold uppercase text-slate-400">Availability</p>
              <p className={`mt-1 text-lg font-extrabold tabular-nums ${scale.kpis.slaMet ? 'text-emerald-500' : 'text-rose-500'}`}>{scale.kpis.availabilityPct}%</p>
            </div>
            <div className="rounded-xl bg-slate-100/70 p-4 text-center dark:bg-white/[0.04]">
              <p className="text-[10px] font-bold uppercase text-slate-400">Scaling events</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums">{scale.kpis.scalingEvents}</p>
            </div>
            <div className="rounded-xl bg-slate-100/70 p-4 text-center dark:bg-white/[0.04]">
              <p className="text-[10px] font-bold uppercase text-slate-400">Cost</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums">{currency(scale.kpis.autoScaledCost)}</p>
            </div>
            <div className="rounded-xl bg-slate-100/70 p-4 text-center dark:bg-white/[0.04]">
              <p className="text-[10px] font-bold uppercase text-slate-400">Breach minutes</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums">{scale.kpis.breachMinutes}</p>
            </div>
          </div>
        </Section>
      )}

      {(service || deploy) && (
        <div className="grid gap-4 md:grid-cols-2">
          {service && !service.error && (
            <Section title={SECTION_TITLES.serviceModel}>
              <p className="text-sm font-bold">{service.winner.label}</p>
              <p className="mt-1 text-xs text-slate-400">score {service.winner.score}/100 · {service.winner.tagline}</p>
              <ul className="mt-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                {service.winner.strengths.slice(0, 3).map((s) => (
                  <li key={s.key}>• {s.label}: fit {s.fit}/10 vs need {s.need}/10</li>
                ))}
              </ul>
            </Section>
          )}
          {deploy && !deploy.error && (
            <Section title={SECTION_TITLES.deployment}>
              <p className="text-sm font-bold">{deploy.winner.label}</p>
              <p className="mt-1 text-xs text-slate-400">score {deploy.winner.score}/100 · {deploy.winner.tagline}</p>
              <ul className="mt-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                {deploy.winner.strengths.slice(0, 3).map((s) => (
                  <li key={s.key}>• {s.label}: fit {s.fit}/10 vs need {s.need}/10</li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}

      <p className="pb-4 text-center text-[11px] text-slate-400 dark:text-slate-500">
        Recomputed live from stored inputs via the same rule-based engines — nothing here is a screenshot.
      </p>
    </div>
  );
}
