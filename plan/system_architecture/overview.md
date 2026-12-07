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
│  (React,     │      │  (ETL pipelines, backtest runner,          │
│   React      │      │   order-status poller, AI signal search,    │
│   Native)    │      │   LLM enrichment jobs; Python + TypeScript)  │
└─────────────┘      └──────────────┬───────────────────────────┘
                                      │
                                      ▼
                             ┌──────────────────┐
                             │  broker APIs /     │
                             │  market data APIs   │
                             │  (external, public)  │
                             └──────────────────┘
```

| Service | Responsibility | Language |
| --- | --- | --- |
| `api` | HTTP + SSE surface, auth, strategy/deployment/order CRUD, permission enforcement | TypeScript (NestJS) |
| `postgres` | System of record: strategies, deployments, orders, fills, accounts, users, job queue (`SKIP LOCKED` tables) | - |
| `redis` | Reconstructible state only: session cache, rate limits, idempotency keys, realtime pub/sub fan-out | - |
| `object storage` (MinIO) | Raw/landing-zone data (satellite imagery, scraped text, PDFs, model artifacts), ArcticDB's backing store, backups | - |
| `arcticdb` | Time-series market data: OHLCV bars at multiple granularities, tick data, computed features | - |
| `worker` | Everything long-running or scheduled: ETL pipeline runs, backtests, the order-status poller, the AI background strategy search loop, LLM dataset-enrichment jobs | Python (quant/data logic) + TypeScript (job orchestration, where it wraps Python subprocess/RPC calls) |
| `web` | Full research + monitoring + control UI: data exploration, strategy authoring/backtesting, live dashboard, deployment control | TypeScript (React + Vite) |
| `mobile` | Monitoring + control, deliberately a subset of `web`'s surface: view performance, pause/resume a deployment, approve an AI-suggested strategy for sandbox. Not a notebook-equivalent research environment. | TypeScript (React Native) |

`worker` is deliberately polyglot. Job orchestration (claiming queued jobs, retry/backoff, writing status back to Postgres) is simplest to keep consistent with `api`'s TypeScript codebase and DB access layer; the actual quant logic (backtesting math, broker API calls, LLM enrichment, strategy execution) is Python, since that's where the ecosystem (numpy/polars/pandas, ArcticDB's own client, ML/LLM tooling) lives. The boundary is a narrow RPC/subprocess interface, not a rewrite of the quant logic in TypeScript. See [strategy-execution-model.md](./strategy-execution-model.md).

## Request flow (example: place a live order from an AI-suggested, owner-approved strategy)

1. AI background search (in `worker`, Python) finds a backtest result above the owner's configured quality bar, writes a `deployment_candidate` row, and emits a `signal_search.candidate_found` event (see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)).
2. Owner reviews the candidate in `web` or `mobile`, inspects the backtest report, and clicks "promote to sandbox." This hits `POST /v1/backtests/{id}/promote` on `api`, authenticated by the owner's own Better Auth session, never by the AI job's scoped API key (see [../standards/api/permissions.md](../standards/api/permissions.md)).
3. `api` creates a `Deployment` row (`environment: sandbox`), writes it in the same transaction as a `deployment.created` outbox event, and the `worker`'s execution loop picks it up.
4. The strategy now runs live (against the sandbox broker environment) inside `worker`: on each new bar/tick from `arcticdb`'s live-refresh pipeline, it evaluates its `on_bar`/`on_tick` hook, which may return zero or more order intents.
5. Order intents go through the same order-submission code path backtest uses for its fill simulation, except this path calls the real (sandbox) broker API, writes the resulting `Order` row to Postgres, and the outbox relay fans out `order.submitted`/`order.filled` events over SSE to anything watching (the live dashboard in `web`/`mobile`).
6. Once the owner is satisfied with sandbox behavior, the exact same promotion flow (`POST /v1/deployments/{id}/promote-to-live`) switches `environment: live`, nothing else changes: same strategy code, same execution loop, a different broker API base URL and real-money account.

## What's explicitly out of scope for v1

Sub-second/HFT execution, options/derivatives, anything requiring colocated infrastructure or a direct exchange feed. See [../trading/strategy-scope.md](../trading/strategy-scope.md) for why, and what's in scope instead.
