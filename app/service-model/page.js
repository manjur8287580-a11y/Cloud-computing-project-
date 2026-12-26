'use client';

import { useEffect, useState } from 'react';
import SaveScenarioButton from '@/components/SaveScenarioButton';
import { Panel, Spinner, WarningBar, EmptyState } from '@/components/ui';
import { SliderField } from '@/components/Fields';
import { ScoreBar } from '@/components/ScoreBar';
import { apiFetch, queryParam } from '@/lib/client';
import { IconLayers, IconRefresh, IconCheck, IconInfo } from '@/components/icons';

const DEFAULTS = { control: 6, opsExpertise: 5, budgetTightness: 6, scalability: 8, speed: 7, customization: 4 };

const CRITERIA = [
  { key: 'control', label: 'Control over infrastructure', low: 'Fully managed', high: 'Raw access' },
  { key: 'opsExpertise', label: 'Ops expertise available', low: 'No DevOps team', high: 'Strong DevOps' },
  { key: 'budgetTightness', label: 'Budget tightness', low: 'Budget flexible', high: 'Minimize TCO' },
  { key: 'scalability', label: 'Scalability demand', low: 'Stable load', high: 'Spiky growth' },
  { key: 'speed', label: 'Time-to-market pressure', low: 'Can iterate slowly', high: 'Ship this week' },
  { key: 'customization', label: 'Custom runtime needs', low: 'Standard stack', high: 'Special binaries' },
];

export default function ServiceModelPage() {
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
        if (s?.data?.serviceModel) {
          setInputs({ ...DEFAULTS, ...s.data.serviceModel });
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
      const res = await apiFetch('/api/recommend', { method: 'POST', body: { type: 'service-model', inputs } });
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
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs">
            <b>{loadedFrom.name}</b> loaded — adjust sliders, then Update.
          </div>
        )}
        <Panel title="Your requirements" subtitle="Rate each dimension 0–10 — the engine weights options against your needs">
          <div className="space-y-5">
            {CRITERIA.map((c) => (
              <SliderField key={c.key} label={c.label} value={inputs[c.key]} onChange={set(c.key)} min={0} max={10} />
            ))}
          </div>
          {formError && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-500">{formError}</p>}
          <div className="mt-5 flex gap-2">
            <button className="btn-primary flex-1" type="submit" disabled={loading}>
              {loading ? <Spinner /> : <IconLayers width={15} height={15} />}
              {loading ? 'Scoring options…' : 'Get recommendation'}
            </button>
            <button className="btn-ghost" type="button" onClick={() => setInputs(DEFAULTS)} aria-label="Reset">
              <IconRefresh width={15} height={15} />
            </button>
          </div>
          <SaveScenarioButton section="serviceModel" data={{ serviceModel: inputs }} className="btn-ghost mt-2 w-full" label="Save as scenario" />
        </Panel>
        <div className="glass-card p-4 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          <p className="mb-1 flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-300">
            <IconInfo width={12} height={12} /> How scoring works
          </p>
          score(option) = Σ(your need × option fit) ÷ maximum possible, normalized to 0–100. Fit values and business
          rules are published in the README — the advice is fully auditable.
        </div>
      </form>

      <div className="space-y-4">
        {!result && !loading && (
          <EmptyState
            icon={IconLayers}
            title="No recommendation yet"
            body="Move the requirement sliders and get a ranked IaaS / PaaS / SaaS recommendation with the reasoning spelled out."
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
            <div className="glass-card border-blue-500/30 p-5 animate-fade-up">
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
                  <p key={i} className="flex items-start gap-2 rounded-lg bg-blue-500/[0.07] p-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <IconSparkleish /> {n}
                  </p>
                ))}
              </div>
            </div>

            <div className="grid gap-3">
              {result.ranked.map((opt, i) => (
                <div
                  key={opt.id}
                  className={`glass-card p-5 animate-fade-up ${i === 0 ? 'border-blue-500/30' : ''}`}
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
                  <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                    <div>
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-500">Why it fits you</p>
                      <ul className="space-y-1 text-slate-500 dark:text-slate-400">
                        {opt.strengths.slice(0, 2).map((s) => (
                          <li key={s.key} className="flex gap-1.5"><IconCheckTiny /> {s.label}: fit {s.fit}/10 vs your need {s.need}/10</li>
                        ))}
                        {opt.pros.slice(0, 1).map((p) => <li key={p} className="flex gap-1.5"><IconCheckTiny /> {p}</li>)}
                      </ul>
                    </div>
                    <div>
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-rose-400">Trade-offs</p>
                      <ul className="space-y-1 text-slate-500 dark:text-slate-400">
                        {opt.weaknesses.slice(0, 2).map((w) => (
                          <li key={w.key} className="flex gap-1.5"><IconXtiny /> {w.label}: fit {w.fit}/10 vs your need {w.need}/10</li>
                        ))}
                        {opt.cons.slice(0, 1).map((c) => <li key={c} className="flex gap-1.5"><IconXtiny /> {c}</li>)}
                      </ul>
                    </div>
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

function IconSparkleish() {
  return (
    <svg className="mt-0.5 shrink-0 text-blue-500" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3 1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3Z" />
    </svg>
  );
}
function IconCheckTiny() {
  return (
    <svg className="mt-0.5 shrink-0 text-emerald-500" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconXtiny() {
  return (
    <svg className="mt-0.5 shrink-0 text-rose-400" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}
