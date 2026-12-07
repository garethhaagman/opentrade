# Roadmap

Phased so that each phase produces something usable on its own, and so later phases (sandbox trading, AI search) only get built on top of a data/backtesting foundation that's already trustworthy. Don't start a phase's build before its prerequisites are genuinely solid; a flashy AI-search feature sitting on top of an unreliable data pipeline is worse than not having it.

## Phase 0: foundations

- Git repo, monorepo scaffolding (Turborepo/Bun for TS, uv workspace for Python), CI skeleton (lint/typecheck/test on every package).
- Pulumi project skeleton: network + Postgres + Redis + MinIO provisioned, Docker Compose working locally (see [../infra/pulumi-layout.md](../infra/pulumi-layout.md), [../infra/docker-topology.md](../infra/docker-topology.md)).
- Better Auth wired into a minimal `apps/api` + `apps/web` (login works; nothing else yet).
- `@opentrade/types`, `@opentrade/db`, `@opentrade/config` package shells.

## Phase 1: data

- First market data source integrated end to end: fetch → land raw → parse/validate → ArcticDB (see [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md), [../data/arcticdb-schema.md](../data/arcticdb-schema.md)).
- Reference data: symbology, trading calendars, corporate actions for the chosen initial universe (see [../data/reference-data.md](../data/reference-data.md)).
- Data explorer screen in `apps/web`: browse symbols, chart price series, see pipeline health (see [../research/research-api-and-ui.md](../research/research-api-and-ui.md)).
- `../data/market-data-sources.md` and `../compliance/broker-and-data-api-terms.md` populated with a real, verified chosen source, not placeholders.

## Phase 2: research and backtesting

- `apps/research` Jupyter environment wired to real ArcticDB/Postgres data (see [../research/python-stack.md](../research/python-stack.md)).
- `Strategy` base class, at least one working template (single-instrument momentum or mean-reversion), full backtest engine with realistic fill simulation (see [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md), [../backtesting/fill-simulation.md](../backtesting/fill-simulation.md)).
- Backtest report with the full required metrics/disclosure set (see [../backtesting/metrics-and-reporting.md](../backtesting/metrics-and-reporting.md)), rendered in `apps/web`.
- Strategy catalogue (see [../backtesting/strategy-catalogue.md](../backtesting/strategy-catalogue.md)) as a real, persisted feature, not a spreadsheet.

## Phase 3: broker integration and sandbox trading

- Broker selected and verified against the full checklist in [../trading/broker-selection.md](../trading/broker-selection.md); entry recorded in [../compliance/broker-and-data-api-terms.md](../compliance/broker-and-data-api-terms.md).
- `BrokerAdapter` built; sandbox deployment working end to end: promote a backtest, watch it trade on paper, see fills on the live dashboard (see [../trading/order-lifecycle.md](../trading/order-lifecycle.md), [../trading/sandbox-environment.md](../trading/sandbox-environment.md)).
- Alerting (loss limits, broker connectivity, data staleness) wired up for real, not just designed (see [../trading/live-monitoring.md](../trading/live-monitoring.md)).
- The app-wide Live/Sandbox mode switch, including step-up re-authentication, built before any live deployment is possible, not retrofitted after (see [../trading/live-vs-sandbox-mode.md](../trading/live-vs-sandbox-mode.md)).

## Phase 4: live trading

- Promotion-to-live flow, with real risk limits enforced (see [../trading/order-lifecycle.md](../trading/order-lifecycle.md), [../backtesting/research-to-live.md](../backtesting/research-to-live.md)).
- UK retail trading compliance review against the actual chosen broker/account (see [../compliance/uk-retail-trading-rules.md](../compliance/uk-retail-trading-rules.md)) before the first live order, not after.
- Mobile app (`apps/mobile`): monitoring + pause/resume control, sharing `@opentrade/api-client`/`@opentrade/ui` with web (see [../system_architecture/overview.md](../system_architecture/overview.md)).

## Phase 5: AI-assisted signal finding

- LLM enrichment pipeline for at least one alt-data source (news/filings text is the recommended starting point, see [../data/alternative-data.md](../data/alternative-data.md), [../ai/llm-enrichment-architecture.md](../ai/llm-enrichment-architecture.md)).
- Custom dataset builder UI (see [../data/custom-datasets-and-enrichment.md](../data/custom-datasets-and-enrichment.md)).
- Background strategy search loop running continuously, with the multiple-testing discipline and sandbox-only guardrails from day one of this phase, not retrofitted later (see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)).

## Phase 6: pairs trading and scope expansion

- Pairs/relative-value strategy template (see [../trading/strategy-scope.md](../trading/strategy-scope.md)).
- Revisit scope expansion (crypto, options) only with a specific, evidenced reason, per [../trading/strategy-scope.md](../trading/strategy-scope.md)'s own stated revisiting criteria.

## Ongoing, every phase

- [../standards/](../standards/) conventions applied from day one, not retrofitted; the lint plugins (`@opentrade/eslint-plugin-api`, etc.) get built once there's enough controller/strategy surface area for hand-review to be the bottleneck, not before.
- Every new external API dependency gets a [../compliance/broker-and-data-api-terms.md](../compliance/broker-and-data-api-terms.md) entry before code is written against it.
