# OpenTrade

OpenTrade is an open-source, cloud-deployed quantitative trading system for a UK-based individual trading stocks (and eventually pairs) against publicly available market data and broker APIs. It covers the full loop: ingest data → research and backtest strategies (with AI assistance in signal-finding) → paper/sandbox trade → go live → monitor and adjust, all through one platform usable from web and mobile.

This `plan/` directory is the living specification. Nothing here is implementation yet; it is the design each part of the system should be built against. Treat it the way an engineering team would treat an RFC set: update it when a decision changes, don't let code silently drift from it.

## Why this shape

- **One person, many roles.** The same person is the quant researcher, the platform engineer, and the end user. The platform has to be usable solo: good defaults, AI assistance where it removes grunt work (signal search, data enrichment), but no multi-tenant/organization complexity Wire-style products need.
- **UK-based, publicly available APIs only.** No proprietary data feeds, no prime brokerage. Data sources and brokers are chosen from what a UK retail/professional individual can actually get API access to (see [compliance/broker-api-landscape.md](./compliance/broker-api-landscape.md)). This constrains realistic asset classes (listed equities/ETFs first) and frequency (intraday, not HFT: see [trading/strategy-scope.md](./trading/strategy-scope.md)).
- **Self-hosted-first, cloud-deployed.** Every stateful service (Postgres, object storage, ArcticDB, cache) runs as a container the system operates, provisioned onto cloud compute by Pulumi, rather than bound to a specific cloud vendor's managed database/queue products. This avoids lock-in and keeps the whole stack reproducible on a laptop or a fresh VM. See [infra/philosophy.md](./infra/philosophy.md).
- **API-first, strictly typed, one monorepo.** A single contract (OpenAPI, generated from the NestJS backend) drives a shared types package that the web app, mobile app, and any future SDK all consume. No hand-maintained duplicate types. See [standards/README.md](./standards/README.md).
- **Research and execution share one path.** A strategy written and backtested in the research stack is the same code that runs live; there is no separate "production rewrite." See [backtesting/research-to-live.md](./backtesting/research-to-live.md).

## Directory map

| Directory | Contents |
| --- | --- |
| [system_architecture/](./system_architecture/) | Service boundaries, monorepo layout, request flow, deployment topology |
| [data/](./data/) | Market data sources, ETL pipelines, ArcticDB + object storage, alternative data, LLM-based enrichment |
| [research/](./research/) | Python research stack (uv, ruff, Jupyter), notebook-to-strategy workflow, research API/DB |
| [backtesting/](./backtesting/) | Backtesting engine design, strategy catalogue, performance metrics, research-to-live path |
| [trading/](./trading/) | Execution engine, broker integrations, sandbox/paper trading, live monitoring, strategy scope (what we actually trade) |
| [ai/](./ai/) | AI-assisted signal finding, background strategy search, LLM data enrichment jobs |
| [infra/](./infra/) | Pulumi (TypeScript) infra, Docker topology, environments, self-hosting philosophy |
| [compliance/](./compliance/) | UK regulatory posture, broker/data API terms-of-service constraints, security/threat model |
| [standards/](./standards/) | Cross-cutting engineering conventions: API design, numeric/money data, auth, monorepo tooling |
| [product/](./product/) | What the product actually does screen-by-screen; phased roadmap |

## Reading order for a newcomer

1. [product/vision.md](./product/vision.md) and [product/roadmap.md](./product/roadmap.md) — what we're building and in what order.
2. [system_architecture/overview.md](./system_architecture/overview.md) — the shape of the whole system.
3. [data/overview.md](./data/overview.md) — nothing else works without data landing somewhere queryable.
4. [standards/README.md](./standards/README.md) — conventions that apply everywhere else in this plan.
5. Then whichever vertical (research, backtesting, trading, ai) is currently being built.

## Non-negotiables

- **TypeScript monorepo** (Turborepo + Bun) for everything client/API-facing: web, mobile, NestJS API, shared packages. Strict mode, no implicit `any`.
- **Python** for everything quantitative: ETL, research, backtesting, strategy execution logic. `uv` for environment/dependency management, `ruff` for lint/format, latest stable Python minor version that the quant/data ecosystem (numpy, polars, arcticdb) fully supports (currently 3.13, see [research/python-stack.md](./research/python-stack.md)).
- **Self-hosted stateful services**: Postgres, Redis, MinIO (S3-compatible object storage), ArcticDB (on top of the same object storage). No managed RDS/ElastiCache/S3-direct dependency baked into application code; the cloud provider supplies compute and networking, Pulumi provisions the rest as containers.
- **Docker is the only deployment unit.** Every service ships as an image. Compose for the default single/small-node target; a Kubernetes path exists for later scale, same images.
- **Pulumi (TypeScript)** for all infrastructure. No Terraform/CloudFormation.
- **Better Auth** for authentication across web and mobile, backed by Postgres, fronting the NestJS API.
- **One shared types package** generated from the API's OpenAPI contract; web, mobile, and SDKs all import it. No hand-duplicated DTOs.
- **Strategies are code, not config-only.** A strategy is a Python object with a declared interface; backtest and live execution both run it unmodified. See [backtesting/strategy-interface.md](./backtesting/strategy-interface.md).
- **Everything that touches money starts in a sandbox.** Live deployment of any strategy requires first running in a paper/sandbox broker environment; see [trading/sandbox-environment.md](./trading/sandbox-environment.md).

## Status

Planning only. No application code exists yet. This document set is the target to build toward; see [product/roadmap.md](./product/roadmap.md) for phasing.
