import Link from 'next/link';
import { Panel } from '@/components/ui';

export const metadata = { title: 'Architecture — CloudWise' };

const stack = [
  { layer: 'Frontend', tech: 'Next.js 14 (App Router) · React 18 · Tailwind CSS · Recharts', detail: 'Server components for the share view, client components for interactive tools, CSS-variable theming for dark/light.' },
  { layer: 'API layer', tech: 'Next.js Route Handlers (REST)', detail: '/api/calculate · /api/simulate · /api/recommend · /api/pricing · /api/scenarios CRUD — input validation with per-field errors.' },
  { layer: 'Engines', tech: 'Pure-JS rule-based modules (lib/)', detail: 'lib/calculator.js · lib/scaling.js · lib/advisor.js — deterministic, unit-tested, zero dependencies, shared by API and server components.' },
  { layer: 'Data layer', tech: 'PostgreSQL 16 via node-postgres', detail: 'scenarios table (JSONB payloads). Auto-provisioning schema; graceful JSON-file fallback store for zero-setup demo mode.' },
  { layer: 'Deployment', tech: 'Docker / docker-compose / Vercel', detail: 'Multi-stage Dockerfile, compose stack with health-checked Postgres, seed script, CI workflow.' },
];

const endpoints = [
  ['POST', '/api/calculate', 'Multi-cloud cost comparison (validation + engine)'],
  ['POST', '/api/simulate', 'Auto scaling simulation (traffic → instances → SLA)'],
  ['POST', '/api/recommend', '{type:"service-model"|"deployment", inputs} → ranked advice'],
  ['GET', '/api/pricing', 'Configurable pricing catalog & presets'],
  ['GET', '/api/scenarios', 'List scenarios + active storage mode'],
  ['POST', '/api/scenarios', 'Create scenario {name, description, data}'],
  ['GET/PATCH/DELETE', '/api/scenarios/:id', 'Read / update / delete one scenario'],
  ['GET', '/api/scenarios/share/:shareId', 'Resolve shareable link'],
];

export default function ArchitecturePage() {
  return (
    <div className="page-enter mx-auto max-w-5xl space-y-5">
      <div className="gradient-border glass-card p-6">
        <h2 className="text-xl font-extrabold tracking-tight">How CloudWise is built</h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          Every number in the UI is produced by a pure, deterministic JavaScript engine — the REST API is a thin
          validated wrapper around the same modules the server components call directly. This page is the
          architecture cheat-sheet for the viva/demo.
        </p>
      </div>

      <Panel title="Layered architecture" subtitle="Presentation → API → engines → data">
        <div className="space-y-3">
          {stack.map((s, i) => (
            <div key={s.layer} className="flex flex-col gap-1 rounded-xl border border-slate-200 p-4 dark:border-white/[0.07] sm:flex-row sm:items-center sm:gap-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-[11px] font-extrabold text-white">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold">{s.layer}</p>
                <p className="text-[11px] font-semibold text-blue-500 dark:text-violet-300">{s.tech}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">{s.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="API surface" subtitle="All JSON, validation errors return 400 with per-field messages">
          <div className="space-y-2">
            {endpoints.map(([method, path, desc]) => (
              <div key={path} className="flex items-baseline gap-2 text-xs">
                <span className="chip shrink-0 bg-blue-500/10 text-[9px] text-blue-500">{method}</span>
                <code className="shrink-0 font-bold text-slate-600 dark:text-slate-300">{path}</code>
                <span className="text-[11px] text-slate-400">{desc}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Database schema" subtitle="PostgreSQL — db/schema.sql (JSONB keeps the payload schema-flexible)">
          <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-[11px] leading-relaxed text-slate-200" style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
{`CREATE TABLE scenarios (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT DEFAULT '',
  share_id    TEXT UNIQUE,
  data        JSONB,      -- calculator / scaling /
                          -- serviceModel / deployment
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);`}
          </pre>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
            No DATABASE_URL? The identical async interface is served by a JSON file store (demo mode) — the UI badge
            in the sidebar shows which mode is live.
          </p>
        </Panel>
      </div>

      <Panel title="Engine formulas" subtitle="Rule-based and published — nothing hidden">
        <div className="grid gap-3 text-xs leading-relaxed md:grid-cols-3">
          <div className="rounded-xl border border-blue-500/20 bg-blue-500/[0.05] p-4">
            <p className="font-bold text-blue-500">Cost engine</p>
            <p className="mt-1.5 text-slate-500 dark:text-slate-400">
              compute = hourly × (1 − billing discount) × region multiplier × servers × hours<br />
              storage = GB × rate<br />
              egress = max(0, GB − free) × rate<br />
              savings = (priciest − cheapest) ÷ priciest
            </p>
          </div>
          <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.05] p-4">
            <p className="font-bold text-violet-500">Scaling engine</p>
            <p className="mt-1.5 text-slate-500 dark:text-slate-400">
              desired = ceil(rps × (1 + headroom) ÷ rpsPerInstance), clamped [min, max]<br />
              scale-down waits for cooldown<br />
              availability = 1 − unserved ÷ total<br />
              cost = ∫ instances dt × hourly
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4">
            <p className="font-bold text-emerald-500">Advisor engines</p>
            <p className="mt-1.5 text-slate-500 dark:text-slate-400">
              score = Σ(need × fit) ÷ Σ(need × 10) × 100<br />
              + deterministic rule notes<br />
              (e.g. compliance ≥ 8 & sensitivity ≥ 8 → private/hybrid)
            </p>
          </div>
        </div>
      </Panel>

      <Panel title="Deployment paths" subtitle="Pick one for the demo — all three are wired up">
        <div className="grid gap-3 md:grid-cols-3 text-xs">
          <div className="rounded-xl border border-slate-200 p-4 dark:border-white/[0.07]">
            <p className="font-bold">1 · Local dev</p>
            <code className="mt-1.5 block rounded bg-slate-950 p-2 text-[10px] text-slate-200">npm install
npm run seed
npm run dev</code>
            <p className="mt-1.5 text-slate-400">Zero-config demo store — Postgres optional.</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-white/[0.07]">
            <p className="font-bold">2 · Docker Compose</p>
            <code className="mt-1.5 block rounded bg-slate-950 p-2 text-[10px] text-slate-200">docker compose up --build</code>
            <p className="mt-1.5 text-slate-400">App + PostgreSQL 16 with health checks and auto-seed.</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-white/[0.07]">
            <p className="font-bold">3 · Vercel + Neon</p>
            <code className="mt-1.5 block rounded bg-slate-950 p-2 text-[10px] text-slate-200">vercel deploy --prod</code>
            <p className="mt-1.5 text-slate-400">Set DATABASE_URL to a Neon/Supabase Postgres — schema auto-provisions.</p>
          </div>
        </div>
      </Panel>

      <p className="pb-4 text-center text-xs text-slate-400">
        Full details, marks mapping and setup guide live in the <Link href="/scenarios" className="text-blue-500 hover:underline">README.md</Link> of the repository.
      </p>
    </div>
  );
}
