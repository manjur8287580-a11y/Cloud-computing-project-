'use client';

import { useEffect, useState } from 'react';
import SaveScenarioButton from '@/components/SaveScenarioButton';
import { Panel, Spinner, EmptyState } from '@/components/ui';
import { SliderField } from '@/components/Fields';
import { ScoreBar } from '@/components/ScoreBar';
import { apiFetch, queryParam } from '@/lib/client';
import { IconGlobe, IconRefresh, IconCheck, IconInfo } from '@/components/icons';

const DEFAULTS = { dataSensitivity: 5, compliance: 5, costOptimization: 7, scalability: 8, existingInfra: 4, community: 3 };

const CRITERIA = [
  { key: 'dataSensitivity', label: 'Data sensitivity', low: 'Public data', high: 'Highly confidential' },
  { key: 'compliance', label: 'Compliance strictness', low: 'No mandates', high: 'GDPR / HIPAA / PCI' },
  { key: 'costOptimization', label: 'Cost optimization focus', low: 'Cost secondary', high: 'Minimize spend' },
  { key: 'scalability', label: 'Scalability variability', low: 'Predictable load', high: 'Unpredictable spikes' },
  { key: 'existingInfra', label: 'Existing on-prem investment', low: 'None', high: 'Large data centre' },
  { key: 'community', label: 'Community / sector sharing', low: 'Solo organization', high: 'Industry peers' },
];

export default function DeploymentPage() {
  const [inputs, setInputs] = useState(DEFAULTS);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState(null);
  const [loadedFrom, setLoadedFrom] = useState(null);

  const set = (key) => (v) => setInputs((f) => ({ ...f, [key]: v }));

  useEffect(() => {
    const loadId = queryParam('load');
    if (!loadId) return;
    apiFetch(`/api/scenarios/share/${encodeURIComponent(loadId)}`)
      .catch(() => apiFetch(`/api/scenarios/${encodeURIComponent(loadId)}`))
      .then((s) => {
        if (s?.data?.deployment) {
          setInputs({ ...DEFAULTS, ...s.data.deployment });
          setLoadedFrom(s);
        }
      })
      .catch(() => {});
  }, []);

  const run = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setFormError(null);
    try {
      const res = await apiFetch('/api/recommend', { method: 'POST', body: { type: 'deployment', inputs } });
      setResult(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-enter grid gap-6 lg:grid-cols-[380px_1fr]">
      <form onSubmit={run} noValidate className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        {loadedFrom && (
          <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-xs">
            <b>{loadedFrom.name}</b> loaded — adjust sliders, then Update.
          </div>
        )}
        <Panel title="Your constraints" subtitle="Rate each dimension 0–10 — Public, Private, Hybrid and Community are scored live">
          <div className="space-y-5">
            {CRITERIA.map((c) => (
              <SliderField key={c.key} label={c.label} value={inputs[c.key]} onChange={set(c.key)} min={0} max={10} />
            ))}
          </div>
          {formError && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-500">{formError}</p>}
          <div className="mt-5 flex gap-2">
            <button className="btn-primary flex-1" type="submit" disabled={loading}>
              {loading ? <Spinner /> : <IconGlobe width={15} height={15} />}
              {loading ? 'Scoring models…' : 'Get recommendation'}
            </button>
            <button className="btn-ghost" type="button" onClick={() => setInputs(DEFAULTS)} aria-label="Reset">
              <IconRefresh width={15} height={15} />
            </button>
          </div>
          <SaveScenarioButton section="deployment" data={{ deployment: inputs }} className="btn-ghost mt-2 w-full" label="Save as scenario" />
        </Panel>
        <div className="glass-card p-4 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          <p className="mb-1 flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-300">
            <IconInfo width={12} height={12} /> How scoring works
          </p>
          Each deployment model has published fit values per criterion; your slider values weight them. Deterministic
          business rules (e.g. strict compliance → private core) add explanation notes — never hidden score tweaks.
        </div>
      </form>

      <div className="space-y-4">
        {!result && !loading && (
          <EmptyState
            icon={IconGlobe}
            title="No recommendation yet"
            body="Rate your constraints and get a ranked Public / Private / Hybrid / Community recommendation with pros, cons and examples."
          />
        )}

        {loading && (
          <div className="space-y-4">
            <div className="skeleton h-36 w-full" />
            <div className="skeleton h-36 w-full" />
            <div className="skeleton h-36 w-full" />
          </div>
        )}

        {result && !loading && (
          <>
            <div className="glass-card border-violet-500/30 p-5 animate-fade-up">
              <span className="chip bg-gradient-to-r from-blue-600 to-violet-600 text-white">
                <IconCheck width={11} height={11} /> Recommended
              </span>
              <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-lg">
                  <h2 className="text-xl font-extrabold">{result.winner.label}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{result.winner.tagline}</p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-extrabold tabular-nums text-gradient">{result.winner.score}</p>
                  <p className="text-[11px] text-slate-400">+{result.confidence} pts over next best</p>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {result.ruleNotes.map((n, i) => (
                  <p key={i} className="flex items-start gap-2 rounded-lg bg-violet-500/[0.07] p-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <IconInfo width={12} height={12} className="mt-0.5 shrink-0 text-violet-500" /> {n}
                  </p>
                ))}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {result.ranked.map((opt, i) => (
                <div
                  key={opt.id}
                  className={`glass-card p-5 animate-fade-up ${i === 0 ? 'border-violet-500/30' : ''}`}
                  style={{ animationDelay: `${60 + i * 60}ms` }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">{opt.label}</h3>
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-extrabold tabular-nums">{opt.score}<span className="text-[10px] text-slate-400">/100</span></span>
                      {i === 0 && <span className="chip bg-emerald-500/10 text-emerald-500">winner</span>}
                    </div>
                  </div>
                  <div className="mt-2.5"><ScoreBar score={opt.score} delay={i * 80} /></div>
                  <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {opt.pros.slice(0, 2).map((p) => (
                      <p key={p} className="flex gap-1.5">
                        <IconCheck width={11} height={11} className="mt-1 shrink-0 text-emerald-500" /> {p}
                      </p>
                    ))}
                    {opt.cons.slice(0, 1).map((c) => (
                      <p key={c} className="flex gap-1.5">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="mt-1 shrink-0 text-rose-400"><path d="M18 6 6 18M6 6l12 12" /></svg>
                        {c}
                      </p>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {opt.examples.map((ex) => (
                      <span key={ex} className="chip bg-slate-500/10 text-[10px] text-slate-500 dark:text-slate-400">{ex}</span>
                    ))}
                  </div>
                  {i === 0 && <p className="mt-3 text-[11px] italic text-slate-400">Best for: {opt.bestFor}</p>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
