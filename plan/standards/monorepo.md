# Monorepo layout

One repo, `apps/` holds every deployable service regardless of language (TypeScript or Python); `packages/` holds shared libraries. Python services are first-class apps, not a side bucket: `apps/etl`, `apps/research`, `apps/backtesting`, and `apps/strategies` sit alongside `apps/web`, `apps/mobile`, `apps/api`, and `apps/worker`.

## TypeScript tooling

- **Runtime / package manager / workspaces**: Bun (`bun.lock`, `workspaces` in the root `package.json`). Apps run TypeScript directly where practical.
- **Build orchestration**: Turborepo (task graph, local cache only; no vendor remote cache needed for a single-developer repo, but not disallowed if it later speeds up CI). Turborepo orchestrates the TypeScript apps/packages only; Python apps are orchestrated by `uv` + `make` targets (see [python-standards.md](./python-standards.md)) and wired into the same root `Makefile` so `make build`/`make test` cover both without Turborepo needing to understand Python.
- **TypeScript**: `strict: true` plus `exactOptionalPropertyTypes`, shared via `tsconfig.base.json`; each package runs `tsc --noEmit`.
- **Lint/format/hooks**: see [linting-and-hooks.md](./linting-and-hooks.md) for the full Biome/ESLint/ruff/Husky setup, this doc only covers directory layout.
- **Testing**: `bun test` for packages/apps; a contract suite that replays `openapi.yaml` against the running API, catching drift between the generated spec and `@opentrade/types`.

## Directory structure

```text
opentrade/
├── apps/
│   ├── api/                      # NestJS HTTP + SSE service; the single public, owner-facing API
│   ├── worker/                   # TypeScript job orchestration: claims queued jobs, retry/backoff,
│   │                              # writes status to Postgres; delegates actual quant work to the
│   │                              # Python apps below via Temporal (see ../data/etl-pipeline-design.md)
│   ├── web/                      # Vite + React web app (research UI, strategy catalogue, live monitoring)
│   ├── mobile/                   # React Native app (monitoring + control, not full research UI)
│   ├── etl/                      # Python, FastAPI + Temporal workers: data pipelines (see
│   │                              # ../data/etl-pipeline-design.md, fastapi-service-structure.md)
│   ├── research/                 # Python, FastAPI: notebook-adjacent research API (data queries,
│   │                              # dataset/enrichment job definitions)
│   ├── backtesting/              # Python, FastAPI + Temporal workers: backtest run execution
│   └── strategies/                # Python: strategy definitions + the live/sandbox execution engine
│                                    # (no HTTP surface of its own; imported by backtesting/worker)
├── packages/
│   ├── types/                    # @opentrade/types: API resource/event types, zero runtime deps
│   ├── api-client/                # @opentrade/api-client: shared HTTP client, used by web + mobile
│   ├── ui/                         # @opentrade/ui: shared design-system components (web + mobile via
│   │                                # React Native Web, or a thin per-platform wrapper where it can't share)
│   ├── auth/                        # @opentrade/auth: Better Auth client/server wiring shared across apps
│   ├── db/                            # @opentrade/db: Postgres pool, typed query functions, migrations
│   ├── config/                         # @opentrade/config: env var parsing/validation (zod), shared across apps
│   ├── eslint-config/                   # shared ESLint parser config for the opentrade-rules packages
│   ├── eslint-plugin-api/                # API rules (require-permission, no-bare-error-throw, no-float-money)
│   ├── eslint-plugin-ui/                  # UI rules (no-hardcoded-colors, etc.)
│   └── py-shared/                           # opentrade_shared: Pydantic models generated from openapi.yaml,
│                                              # shared across every Python app (see below); not Turborepo-
│                                              # managed, but lives in packages/ since it's a shared library,
│                                              # not a deployable service
├── infra/                          # Pulumi TypeScript program, see ../infra/pulumi-layout.md
├── plan/                            # this specification
├── docker-compose.yml                # Postgres + Redis + MinIO + ArcticDB + Temporal for local dev
├── Makefile                           # `make dev`, `make migrate`, `make data-up`, …
├── turbo.json
└── tsconfig.base.json
```

Why `apps/`, not a separate top-level `python/` or `services/`: every one of `etl`, `research`, `backtesting`, and `strategies` is conceptually a deployable service with its own lifecycle and (for three of the four) its own FastAPI surface, exactly the same category of thing `api`, `worker`, `web`, and `mobile` are. Splitting by language (`apps/` for TS, `python/` for Python) or by a vague "backend-ness" (`services/` vs `apps/`) would both be organizing by an implementation detail rather than by what the thing actually is; `apps/` organized by service, each with its own language-appropriate internals, keeps one mental model for "what deployable things exist in this system."

## Types and the OpenAPI contract

The contract is **code-first**: `openapi.yaml` is generated from `api`'s `@nestjs/swagger` decorators and never hand-edited. `@opentrade/types` is hand-written TypeScript that the API's DTOs implement and that `apps/web`/`apps/mobile` import, so a shape change is a type error on both sides.

### The TypeScript/Python boundary

This is the one place OpenTrade's polyglot nature creates real risk that Wire (TS-only) didn't have: a `Strategy` or `Order` concept is defined once in `@opentrade/types` (TypeScript) but also needs a Python-side representation for `apps/research`, `apps/backtesting`, and `apps/strategies`. Rather than hand-maintaining two definitions that will eventually drift:

- Treat `openapi.yaml` as the cross-language source of truth, same as the TS side.
- Generate `packages/py-shared/src/opentrade_shared/models.py` from `openapi.yaml` (e.g. via `datamodel-code-generator` producing Pydantic models) as a build step, the same way `@opentrade/types` is kept honest by the generated spec.
- Strategy-internal types (indicators, signal objects that never cross the API boundary) are plain Python dataclasses/Pydantic models and don't need this treatment; only types that cross the Python↔TypeScript boundary (strategy config, order requests, backtest results returned to the UI) go through the generated layer.

## Database access

`@opentrade/db` exposes a `Database` class (primary pool, `tx()` helper that retries serialization failures) and hand-written, typed query functions per aggregate under `packages/db/src/repositories/`, used by `apps/api` and `apps/worker`. Each Python app uses SQLAlchemy directly against the same Postgres instance (see [fastapi-service-structure.md](./fastapi-service-structure.md)); a lightweight, plain-SQL migration runner (applied with `make migrate`) is the single source of schema truth both sides read, no ORM-specific migration DSL owning the schema.

## Internal package versioning

Internal `@opentrade/*` and `opentrade_*` packages are version-locked to the monorepo (`workspace:*` protocol for TS, a local path/workspace reference for `uv`): no independent semver inside the monorepo.
