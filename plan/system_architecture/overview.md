# Architecture overview

## Why self-hosted-first, cloud-deployed

OpenTrade runs on cloud compute (so it's reachable from anywhere, and so background jobs like AI signal search and scheduled ETL run without a laptop being on), but every stateful service it depends on, Postgres, Redis, object storage, ArcticDB, runs as a container the system operates rather than a cloud vendor's managed product. Three reasons this matters even for a single-user system:

- **Portability.** The whole stack should come up identically on a cloud VM, a home server, or a laptop for local dev, from the same Docker Compose file. No code path should assume "this only runs on AWS."
- **Cost control.** Managed equivalents (RDS, ElastiCache, a managed time-series DB) cost meaningfully more at small scale than self-run containers on a modest VM, and this is a project with no revenue funding it.
- **No silent vendor dependency.** A strategy that's live and trading real money should not go down because a managed service had an unrelated regional outage outside this project's control, nor should migrating providers ever require more than repointing DNS and redeploying the same images.

The cost of this choice: OpenTrade (meaning, the owner) is responsible for backups, upgrades, and operational health of Postgres/Redis/MinIO/ArcticDB. See [../infra/self-hosting-tradeoffs.md](../infra/self-hosting-tradeoffs.md) for what that commits to operationally, and why it's still the right call at this scale.

## Service boundaries

```text
┌──────────────┐     ┌───────────────┐     ┌──────────────────┐
│   api         │────▶│  postgres      │     │  object storage   │
│ (NestJS,      │     │ (system of     │     │  (MinIO, S3-       │
│  HTTP + SSE)  │     │  record)       │     │  compatible)       │
└──┬───────┬────┘     └──────┬────────┘     └─────────┬─────────┘
   │       │                 │                          │
   │       ▼                 │                          ▼
   │  ┌──────────┐           │                   ┌─────────────┐
   │  │ redis     │          │                   │  arcticdb    │
   │  │ (cache,   │          │                   │  (time-series │
   │  │  pub/sub) │          │                   │   market data) │
   │  └──────────┘           │                   └──────┬───────┘
   │                          │                           │
   ▼                          ▼                           ▼
┌─────────────┐      ┌──────────────────────────────────────────┐
│  web / mobile│      │  worker                                   │
│  (React,     │      │  orchestration: claims lighter jobs       │
│   React      │      │   directly, starts/signals Temporal        │
│   Native)    │      │   workflows for everything heavier)          │
└─────────────┘      └──────────────┬───────────────────────────┘
                                      │
                      ┌───────────────┼───────────────────┐
                      ▼               ▼                     ▼
              ┌──────────────┐ ┌──────────────┐    ┌──────────────┐
              │  temporal      │ │  apps/etl,     │    │  broker APIs / │
              │  (durable       │ │  backtesting,   │    │  market data    │
              │   workflow        │ │  research,        │    │  APIs (external, │
              │   engine)           │ │  strategies         │    │  public)           │
              └──────────────┘ └──────────────┘    └──────────────┘
```

| Service | Responsibility | Language |
| --- | --- | --- |
| `api` | HTTP + SSE surface, auth, strategy/deployment/order CRUD, permission enforcement | TypeScript (NestJS) |
| `postgres` | System of record: strategies, deployments, orders, fills, accounts, users, job queue (`SKIP LOCKED` tables for lighter jobs not modeled as Temporal workflows) | - |
| `redis` | Reconstructible state only: session cache, rate limits, idempotency keys, realtime pub/sub fan-out | - |
| `object storage` (MinIO) | Raw/landing-zone data (satellite imagery, scraped text, PDFs, model artifacts), ArcticDB's backing store, backups | - |
| `arcticdb` | Time-series market data: OHLCV bars at multiple granularities, tick data, computed features | - |
| `temporal` | Durable workflow engine: ETL pipeline runs, backtest runs, the AI background strategy search loop, LLM dataset-enrichment jobs, all as workflows/activities (see [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)) | - |
| `worker` | TypeScript job orchestration for anything not modeled as a Temporal workflow (the order-status poller, see [../trading/order-lifecycle.md](../trading/order-lifecycle.md)), plus starting/signalling Temporal workflows that run in `etl`/`backtesting` | TypeScript |
| `etl` / `research` / `backtesting` / `strategies` | ETL pipelines, research data API, backtest engine + fill simulation, strategy definitions + live/sandbox execution engine; each its own FastAPI-fronted app (except `strategies`, no HTTP surface) per [../standards/fastapi-service-structure.md](../standards/fastapi-service-structure.md) | Python |
| `web` | Full research + monitoring + control UI: data exploration, strategy authoring/backtesting, live dashboard, deployment control, live/sandbox mode switch (see [../trading/live-vs-sandbox-mode.md](../trading/live-vs-sandbox-mode.md)) | TypeScript (React + Vite) |
| `mobile` | Monitoring + control, deliberately a subset of `web`'s surface: view performance, pause/resume a deployment, approve an AI-suggested strategy for sandbox. Not a notebook-equivalent research environment. | TypeScript (React Native) |

The system is polyglot by service, not by file: each app is either TypeScript or Python, never a mix within one app. TypeScript owns the owner-facing contract (`api`) and lightweight orchestration (`worker`); Python owns everything quant/data (ETL, research, backtesting, strategy execution), since that's where the ecosystem (numpy/polars/pandas, ArcticDB's own client, ML/LLM tooling, Temporal's Python SDK) lives. See [strategy-execution-model.md](./strategy-execution-model.md).

## Request flow (example: place a live order from an AI-suggested, owner-approved strategy)

1. The background signal-search workflow (running in `apps/backtesting`'s Temporal worker, see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)) finds a backtest result above the owner's configured quality bar, writes a `deployment_candidate` row, and emits a `signal_search.candidate_found` event.
2. Owner reviews the candidate in `web` or `mobile`, inspects the backtest report, and clicks "promote to sandbox." This hits `POST /v1/backtests/{id}/promote` on `api`, authenticated by the owner's own Better Auth session, never by the AI job's scoped API key (see [../standards/api/permissions.md](../standards/api/permissions.md)).
3. `api` creates a `Deployment` row (`environment: sandbox`), writes it in the same transaction as a `deployment.created` outbox event, and `worker` picks it up, starting the strategy's live/sandbox execution loop in `apps/strategies` (via `apps/backtesting`'s execution engine).
4. The strategy now runs live (against the sandbox broker environment): on each new bar/tick from `arcticdb`'s live-refresh pipeline, it evaluates its `on_bar`/`on_tick` hook, which may return zero or more order intents.
5. Order intents go through the same order-submission code path backtest uses for its fill simulation, except this path calls the real (sandbox) broker API, writes the resulting `Order` row to Postgres, and the outbox relay fans out `order.submitted`/`order.filled` events over SSE to anything watching (the live dashboard in `web`/`mobile`).
6. Once the owner is satisfied with sandbox behavior, the exact same promotion flow (`POST /v1/deployments/{id}/promote-to-live`) switches `environment: live`, nothing else changes: same strategy code, same execution loop, a different broker API base URL and real-money account. This action is only reachable from the app's Live mode (see [../trading/live-vs-sandbox-mode.md](../trading/live-vs-sandbox-mode.md)), which requires its own step-up re-authentication.

## What's explicitly out of scope for v1

Sub-second/HFT execution, options/derivatives, anything requiring colocated infrastructure or a direct exchange feed. See [../trading/strategy-scope.md](../trading/strategy-scope.md) for why, and what's in scope instead.
