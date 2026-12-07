# OpenTrade

OpenTrade is an **API-first**, self-hosted quantitative trading system. It covers the full loop for a single owner: ingest market data, research and backtest strategies with AI assistance in signal-finding, paper-trade in a sandbox, go live, and monitor and adjust — usable from web and mobile. The contract for the system is the [OpenAPI specification](./plan/standards/api/openapi.yaml), **generated** from the running API's `@nestjs/swagger` decorators and never hand-edited: the web app, mobile app, and research stack are all peers that consume the same surface.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-async-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)](https://redis.io)
[![Temporal](https://img.shields.io/badge/Temporal-workflows-000000?logo=temporal&logoColor=white)](https://temporal.io)
[![Pulumi](https://img.shields.io/badge/Pulumi-TypeScript-8A3391?logo=pulumi&logoColor=white)](https://www.pulumi.com)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com)
[![Bun](https://img.shields.io/badge/Bun-1.3-000000?logo=bun&logoColor=white)](https://bun.sh)
[![Turborepo](https://img.shields.io/badge/Turborepo-2-EF4444?logo=turborepo&logoColor=white)](https://turborepo.com)
[![uv](https://img.shields.io/badge/uv-managed-DE5FE9?logo=python&logoColor=white)](https://docs.astral.sh/uv/)

## Principles

| Principle                               | Meaning                                                                                                                                       |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| API-first                               | Every capability exists in the HTTP API before any UI; one generated OpenAPI contract drives every client.                                    |
| Self-hosted-first                       | Postgres, Redis, object storage, and the time-series store run as owner-operated containers, not managed cloud products.                      |
| Research and execution share one path   | A strategy written and backtested in the research stack is the exact same code that runs live, unmodified.                                    |
| Everything starts in a sandbox          | Live deployment of any strategy requires first running in a paper/sandbox broker environment.                                                 |
| AI assists, never trades unsupervised   | Background signal-search can only ever reach sandbox-scoped credentials; promotion to live is always an explicit, human-authenticated action. |
| Strictly typed, no hand-duplicated DTOs | Generated Pydantic models and TypeScript types both derive from the same OpenAPI contract.                                                    |

## Architecture

```mermaid
flowchart LR
    subgraph clients["Clients"]
        browser["Browser / mobile app"]
    end

    subgraph opentrade["OpenTrade"]
        web["web (React + Vite)\nresearch UI, live/sandbox dashboard"]
        api["api (NestJS)\nREST + SSE, auth, RBAC"]
        worker["worker (TypeScript)\norder-status poller, job orchestration"]
        postgres[("Postgres\nsystem of record")]
        redis[("Redis\ncache, idempotency keys,\npresence, pub/sub")]
        objectStore[("Object storage\nMinIO, S3-compatible")]
        timeseries[("Time-series store\nOHLCV bars, ticks, features")]
        temporal[("Temporal\ndurable workflows")]
        quant["quant (FastAPI)\npipelines + datasets + backtests routers,\none process"]
        strategies["strategies (Python)\nstrategy code + execution engine,\nno HTTP surface of its own"]
    end

    subgraph brokers["External (public APIs)"]
        brokerApi["Broker APIs\nsandbox + live"]
        marketData["Market data APIs"]
    end

    browser -- "REST (fetch)" --> api
    browser -- "SSE\norder fills, P&L, backtest progress" --> api

    api -- "system-of-record reads/writes" --> postgres
    api -- "cache, idempotency, rate limits,\nrealtime fan-out" --> redis
    api -- "service-to-service" --> quant

    worker -- "claims lighter jobs" --> postgres
    worker -- "starts/signals workflows" --> temporal

    quant -- "writes bars/ticks" --> timeseries
    quant -- "raw/landing-zone data" --> objectStore
    quant -- "pulls" --> marketData
    quant -- "imports" --> strategies
    quant -- "durable workflow runs" --> temporal

    strategies -- "live/sandbox order intents" --> brokerApi
```

Every stateful service runs as a container the system itself operates — Postgres, Redis, object storage, and the time-series store are provisioned by Pulumi onto plain cloud compute, never bound to a vendor's managed database product. `api` is the single owner-facing contract; `quant` is one internal, service-to-service FastAPI process (three domain routers — data pipelines, research datasets, backtest execution — mounted on one app) that only `api` and `worker` call directly. Splitting `quant` into separate deployable services is a reasonable later step once one of those domains actually needs independent scaling, not a default. `strategies` has no HTTP surface at all — it's a Python package imported by `quant` (for backtest runs) and the live/sandbox execution path, so the exact same strategy code runs in both places.

## Setup

**Requires:** [Bun](https://bun.sh) 1.3+, [uv](https://docs.astral.sh/uv/) (Python 3.13 toolchain), and Docker.

```bash
bun install        # TypeScript workspace (api, worker, web, shared packages)
uv sync --all-packages   # Python workspace (quant, strategies)
make dev            # full stack: postgres, redis, object storage, temporal, api, worker, quant, web
```

### Local services

| Service               | URL                                                      |
| --------------------- | -------------------------------------------------------- |
| Web app               | [http://localhost:5173](http://localhost:5173)           |
| API                   | [http://localhost:3000](http://localhost:3000)           |
| API docs (OpenAPI UI) | [http://localhost:3000/docs](http://localhost:3000/docs) |
| Quant service         | [http://localhost:8001](http://localhost:8001)           |

Run `make` with no target for the full list, including `make data-up` (just Postgres/Redis/object storage/time-series store, for research work without the full app stack) and `make observability-up` (optional local Grafana stack).

### Checks

```bash
bun run typecheck    # turbo run typecheck, every TS package
bun run lint         # Ultracite (Biome) + custom API lint rules
uv run --all-packages pyright   # Python type checking
make test-py          # pytest, once per Python app
```

After an API change, regenerate the contract and the generated Python models:

```bash
make openapi-export       # regenerate plan/standards/api/openapi.yaml from the running NestJS decorators
make py-shared-generate     # regenerate the shared Pydantic models from that spec
```

## Quick integration paths

1. **Own session (web/mobile)**: log in with a Better Auth session; every strategy/backtest/deployment/order endpoint is reachable under `/v1`.
2. **Scripts and notebooks**: issue a scoped API key (`ot_sk_scoped_...`) from the web app's settings page, with exactly the read/write scopes that caller needs — a research notebook gets `strategies:read`, never `orders:write`.
3. **Background signal search**: runs entirely against `orders:write:sandbox`-scoped credentials. Promoting a backtest result to a live deployment is always a separate, owner-authenticated action (`POST /v1/backtests/{id}/promote`, then `POST /v1/deployments/{id}/promote-to-live`), never something a scoped key can trigger itself.
