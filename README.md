<<<<<<< HEAD
# ☁️ CloudWise — Intelligent Cloud Cost Optimization & Auto Scaling Advisor

> Compare multi-cloud costs, simulate auto scaling, and get transparent service/deployment-model recommendations — in one professional SaaS dashboard.

![CloudWise](docs/screenshots/dashboard.png)

**Stack:** Next.js 14 (App Router) · React 18 · Tailwind CSS · PostgreSQL (node-postgres) · Recharts · JavaScript · Node test runner

---

## ✨ Features

| # | Feature | Where |
|---|---------|-------|
| 1 | **Cloud Cost Calculator** — AWS / Azure / Google Cloud / DigitalOcean comparison from CPU, RAM, storage, bandwidth & workload inputs; hourly / monthly / yearly estimates; cheapest option + savings % | `/calculator` · `POST /api/calculate` |
| 2 | **Auto Scaling Simulator** — traffic patterns (steady / diurnal / growth / spiky), per-instance capacity, min–max instance limits, cooldowns, scaling-event timeline, SLA breaches, cost vs static fleets | `/scaling` · `POST /api/simulate` |
| 3 | **Service Model Advisor** — IaaS / PaaS / SaaS weighted scoring from budget, control, maintenance, scalability, speed & customization needs, with published reasoning | `/service-model` · `POST /api/recommend` |
| 4 | **Deployment Advisor** — Public / Private / Hybrid / Community scoring from cost, privacy, compliance, scalability, existing infra & sector-sharing needs | `/deployment` · `POST /api/recommend` |
| 5 | **Interactive Dashboard** — KPI cards, cost bar chart, traffic+scaling composed chart, 12-month savings projection, recommendation summary, sample scenarios | `/` |
| 6 | **Scenario Management** — save / edit / delete / reload scenarios in PostgreSQL, shareable `/s/<shareId>` URLs with live read-only recomputation, JSON export | `/scenarios` · `/s/:shareId` · CRUD API |
| 7 | **UI/UX** — dark & light mode, responsive collapsible sidebar, glassmorphism cards, animated KPI counters, skeleton loaders, toasts, blue-purple cloud theme | all pages |
| 8 | **Calculation engine** — transparent rule-based formulas (published below & in-app), configurable pricing (`lib/pricing.js`), full input validation with per-field errors | `lib/*.js` |
| 9 | **Quality** — 45 unit tests, CI workflow, Dockerfile + docker-compose, `.env.example`, seed script, this README | `tests/` · `.github/` · `Dockerfile` |

---

## 🚀 Quick start

### Option A — zero-config demo (no database needed)

```bash
git clone https://github.com/your-username/cloudwise.git
cd cloudwise
npm install
npm run dev          # http://localhost:3000
```

Without `DATABASE_URL`, CloudWise uses a **JSON file store** (`.data/scenarios.json`) — every feature works, and the sidebar badge shows `Demo store`.

### Option B — full PostgreSQL setup

```bash
# 1. start Postgres (any 12+) and create a database "cloudwise"
# 2. configure
cp .env.example .env
#    edit DATABASE_URL=postgres://postgres:postgres@localhost:5432/cloudwise

# 3. initialize schema + seed demo data
npm run db:init
npm run seed

npm run dev
```

The sidebar badge switches to **PostgreSQL connected**. Schema is also auto-provisioned on first API use, so step 3's `db:init` is optional.

### Option C — Docker Compose (app + Postgres, one command)

```bash
docker compose up --build
# → app on http://localhost:3000, Postgres on 5432
# schema auto-applied, demo scenarios auto-seeded on boot
```

### Production build

```bash
npm run build
npm start            # respects PORT env var
```

### Vercel + serverless Postgres (Neon/Supabase)

1. Push to GitHub → import the repo on Vercel.
2. Add env var `DATABASE_URL` (Neon connection string).
3. Deploy — schema auto-provisions on first request. Done.

---

## 🧪 Tests

```bash
npm test
```

45 unit tests cover the three engines and the pricing catalog:

- `tests/calculator.test.js` — instance fitting, cost math, cheapest/savings, billing-model discounts, region multipliers, free-egress deduction, invalid inputs, right-sizing tip, no-fit edge cases
- `tests/scaling.test.js` — series generation, min/max clamping, cooldown policy, deterministic seeded PRNG, SLA/availability math, cost integration, impossible configurations
- `tests/advisor.test.js` — weighted scoring, rankings, rule notes, tie determinism, validation
- `tests/pricing.test.js` — catalog integrity (unique ids, positive rates, discount ordering), formatting helpers

CI (`.github/workflows/ci.yml`) runs tests + production build on every push/PR.

---

## 🧮 Calculation engine (transparent, rule-based)

### Cost engine (`lib/calculator.js`)

```
fits(provider)  = ∃ instance with vCPU ≥ need AND RAM ≥ need
compute$/month  = hourly × (1 − billingDiscount) × regionMultiplier × servers × hoursPerMonth
storage$/month  = storageGB × storagePerGBMonth
egress$/month   = max(0, bandwidthGB − freeEgressGB) × pricePerGB
monthly         = compute + storage + egress      hourly = monthly ÷ 730      yearly = monthly × 12
savings%        = (priciest − cheapest) ÷ priciest × 100
```

**Right-sizing rule:** if average utilization ≤ 50%, a spec sized to `ceil(need × utilization ÷ 50)` still keeps ~50% peak headroom — the engine quantifies the saving.

### Scaling engine (`lib/scaling.js`)

```
desired   = ceil(rps × (1 + headroom%) ÷ rpsPerInstance)   clamped to [min, max]
scale-up  : immediate (cooldown default 0 min)
scale-down: only after scaleDownCooldownMin — prevents flapping
unserved  = max(0, rps − instances × rpsPerInstance)  →  availability = 1 − unserved/total
cost      = Σ(instances × interval) × instanceHourly
```

Spiky traffic uses a **seeded PRNG** — identical inputs + seed always reproduce the identical trace, so simulations are shareable and testable.

### Advisor engines (`lib/advisor.js`)

```
score(option) = Σ(yourNeedₖ × fitOptionₖ) ÷ Σ(yourNeedₖ × 10) × 100
```

Fit values per option are published constants; deterministic business rules (e.g. *compliance ≥ 8 AND sensitivity ≥ 8 → private/hybrid*) add explanation notes and a small, documented bonus to the leading option. Every UI card shows the contributing criteria — no black boxes.

---

## 🔧 Configuring pricing

All prices live in **one file**: `lib/pricing.js` (instance hourly rates, storage, egress, free-egress allowances, region multipliers, billing-model discounts). Edit values → restart → every page, API response, chart and saved scenario recomputes. **All figures are estimates for education/demonstration, not billing data.**

---

## 🗄️ Database schema (`db/schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS scenarios (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  share_id    TEXT NOT NULL UNIQUE,
  data        JSONB  NOT NULL DEFAULT '{}'::jsonb,   -- {calculator, scaling, serviceModel, deployment}
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_scenarios_updated_at ON scenarios (updated_at DESC);
```

`lib/db.js` exposes one async interface (`listScenarios`, `getScenario`, `getScenarioByShareId`, `createScenario`, `updateScenario`, `deleteScenario`) with two implementations: **PostgreSQL** (when `DATABASE_URL` is set) and a **JSON file store** (demo mode). The rest of the app never knows the difference.

---

## 🔌 API reference

| Method | Endpoint | Body / Params | Returns |
|--------|----------|---------------|---------|
| POST | `/api/calculate` | workload spec | per-provider hourly/monthly/yearly, breakdown, cheapest, savings, billing comparison, right-size tip |
| POST | `/api/simulate` | traffic + fleet policy | time series, scaling events, KPIs (availability, breaches, cost, savings), warnings |
| POST | `/api/recommend` | `{type, inputs}` | ranked options with scores, reasoning, examples |
| GET | `/api/pricing` | — | full configurable pricing catalog + presets |
| GET | `/api/scenarios` | — | `{storage, count, scenarios[]}` |
| POST | `/api/scenarios` | `{name, description?, data}` | created scenario (201) |
| GET/PATCH/DELETE | `/api/scenarios/:id` | — | read / update / delete |
| GET | `/api/scenarios/share/:shareId` | — | resolve share link |

Validation errors return **400** with `{error, fields: {field: message}}` — the forms render them inline. Engines also run **server-side** in the share view, so shared links work even if you only ship the server.

---

## 📁 Project structure

```
cloudwise/
├── app/
│   ├── page.js                  # Dashboard (KPIs, charts, recommendations)
│   ├── calculator/page.js       # Cost Calculator
│   ├── scaling/page.js          # Auto Scaling Simulator
│   ├── service-model/page.js    # IaaS/PaaS/SaaS Advisor
│   ├── deployment/page.js       # Public/Private/Hybrid/Community Advisor
│   ├── scenarios/page.js        # Scenario management (CRUD, share, export)
│   ├── s/[shareId]/page.js      # Shareable read-only scenario view (SSR)
│   ├── architecture/page.js     # In-app architecture cheat-sheet
│   └── api/                     # calculate · simulate · recommend · pricing · scenarios
├── components/                  # Sidebar, AppShell, Theme, Toast, Modal, fields, charts, ui
├── lib/                         # pricing · calculator · scaling · advisor · db · validate · format · client
├── tests/                       # 45 unit tests (node:test, zero extra deps)
├── db/schema.sql                # PostgreSQL schema
├── scripts/                     # seed.js · db-init.js
├── Dockerfile · docker-compose.yml
├── .github/workflows/ci.yml     # tests + build on push/PR
└── .env.example
```

---

## 🏗️ Architecture

```
┌────────────────────────── Browser ──────────────────────────┐
│  Next.js client pages (dashboard, tools) · Recharts · Tailwind│
└──────────────┬──────────────────────────────┬───────────────┘
               │ fetch (JSON)                 │ server-rendered share view
┌──────────────▼──────────────────────────────▼───────────────┐
│  Next.js Route Handlers (/api/*) — validation + errors       │
└──────────────┬──────────────────────────────────────────────┘
               │ import (same modules)
┌──────────────▼──────────────────────────────────────────────┐
│  Pure JS engines: lib/calculator · lib/scaling · lib/advisor │
└──────────────┬──────────────────────────────────────────────┘
               │ async interface
┌──────────────▼──────────────────────────────────────────────┐
│  lib/db.js → PostgreSQL (DATABASE_URL) │ file fallback       │
└─────────────────────────────────────────────────────────────┘
```

- **Deterministic engines** — pure functions, unit-tested, reused by API routes *and* server components (single source of truth).
- **Dual storage** — PostgreSQL for production; identical file-backed interface for zero-setup demos.
- **Shareable scenarios** — inputs stored as JSONB; share pages **recompute results live** server-side, so links never go stale.
- **Reproducible simulations** — seeded PRNG makes spiky traffic deterministic.

---

## 🎤 Demo script for judges (2 minutes)

1. **Dashboard** — live KPIs, cost bars, traffic-vs-instances chart, savings projection.
2. **Cost Calculator** — pick a preset, drag utilization to 20% → right-sizing insight appears; switch to Spot → −65%.
3. **Scaling Simulator** — run the flash-sale preset → watch scaling events, availability, SLA breaches; set max too low → engine warns.
4. **Advisors** — fintech profile → Private/Hybrid + IaaS with published reasoning.
5. **Scenarios** — save, copy share link, open in incognito → live recomputed read-only view.
6. **CLI** — `npm test` → 45/45 passing.

## 🗺️ Evaluation-criteria map

| Criterion | Evidence |
|-----------|----------|
| Deployment (15) | `npm run dev` / `docker compose up` / Vercel+Neon paths, Dockerfile, compose w/ healthchecks, seed & db:init scripts, CI |
| Cloud Architecture (20) | 4 engines (cost, scaling, 2 advisory), layered diagram above + in-app `/architecture` page, dual-mode data layer |
| Functionality (20) | All 8 feature groups fully wired — no placeholder buttons; API-verified; loading/error/empty states everywhere |
| Code & GitHub (10) | Modular components, documented `lib/`, README, LICENSE, CI, 45 unit tests, conventional-commit-friendly structure |
| Innovation (10) | Shareable live-recomputed scenario URLs, seeded reproducible simulations, right-sizing insight, billing-model planner, dual storage with graceful degradation, deterministic engine reused SSR + API |
| UI/UX (5) | Dark/light themes, glassmorphism, animated counters & skeletons, responsive sidebar, toasts, blue-purple cloud identity |

## ⚠️ Disclaimer

All prices are **configurable estimates** for education — verify against official pricing pages before any real purchasing decision.

## 📄 License

MIT — see [LICENSE](LICENSE).
=======
# Cloud-computing-project-
cloud computing project 
>>>>>>> f72382b96f810bf536f82d4313823c32f78a3620
