# TypeScript monorepo layout

## Tooling

- **Runtime / package manager / workspaces**: Bun (`bun.lock`, `workspaces` in the root `package.json`). Apps run TypeScript directly where practical.
- **Build orchestration**: Turborepo (task graph, local cache only; no vendor remote cache needed for a single-developer repo, but not disallowed if it later speeds up CI).
- **TypeScript**: `strict: true` plus `exactOptionalPropertyTypes`, shared via `tsconfig.base.json`; each package runs `tsc --noEmit`.
- **Lint/format**: Biome (via [Ultracite](https://www.ultracite.ai) or directly) at the root for generic lint + format, plus a repo-specific ESLint pass (`@opentrade/eslint-plugin-api`, `@opentrade/eslint-plugin-ui`) for the architectural rules Biome can't express (see [README.md](./README.md)), knip for unused files/exports.
- **Testing**: `bun test` for packages/apps; a contract suite that replays `openapi.yaml` against the running API, catching drift between the generated spec and `@opentrade/types`.

## Directory structure

```text
opentrade/
├── apps/
│   ├── api/                      # NestJS HTTP + SSE service; also runs background workers
│   ├── worker/                   # Durable job execution: backtest runner, order-status poller,
│   │                              # AI signal-search scheduler, data-enrichment job runner
│   ├── web/                      # Vite + React web app (research UI, strategy catalogue, live monitoring)
│   └── mobile/                   # React Native app (monitoring + control, not full research UI)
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
│   └── eslint-plugin-ui/                  # UI rules (no-hardcoded-colors, etc.)
├── python/                        # see python-standards.md; not Turborepo-managed, versioned in the
│                                    # same repo/PRs for coupled changes (e.g. a new strategy param needs
│                                    # both a Python dataclass and a TS DTO)
│   ├── etl/
│   ├── research/
│   ├── backtesting/
│   ├── strategies/
│   └── shared/                       # opentrade-shared: typed interfaces mirrored from @opentrade/types
│                                       # (kept in sync manually or via a codegen step, see below)
├── infra/                          # Pulumi TypeScript program, see ../infra/pulumi-layout.md
├── plan/                            # this specification
├── docker-compose.yml                # Postgres + Redis + MinIO + ArcticDB for local dev
├── Makefile                           # `make dev`, `make migrate`, `make data-up`, …
├── turbo.json
└── tsconfig.base.json
```

## Types and the OpenAPI contract

The contract is **code-first**: `openapi.yaml` is generated from the API's `@nestjs/swagger` decorators and never hand-edited. `@opentrade/types` is hand-written TypeScript that the API's DTOs implement and that `apps/web`/`apps/mobile` import, so a shape change is a type error on both sides.

### The TypeScript/Python boundary

This is the one place OpenTrade's polyglot nature creates real risk that Wire (TS-only) didn't have: a `Strategy` or `Order` concept is defined once in `@opentrade/types` (TypeScript) but also needs a Python-side representation for the research/backtesting/strategy code. Rather than hand-maintaining two definitions that will eventually drift:

- Treat `openapi.yaml` as the cross-language source of truth, same as the TS side.
- Generate `python/shared/opentrade_shared/models.py` from `openapi.yaml` (e.g. via `datamodel-code-generator` producing Pydantic models) as a build step, the same way `@opentrade/types` is kept honest by the generated spec.
- Strategy-internal types (indicators, signal objects that never cross the API boundary) are plain Python dataclasses and don't need this treatment; only types that cross the Python↔TypeScript boundary (strategy config, order requests, backtest results returned to the UI) go through the generated layer.

## Database access: no heavy ORM in the request path

`@opentrade/db` exposes a `Database` class (primary pool, `tx()` helper that retries serialization failures) and hand-written, typed query functions per aggregate under `packages/db/src/repositories/`. An ORM's query builder fights the kind of time-series-adjacent, row-locking queries this system needs (claiming queued backtest jobs with `SKIP LOCKED`, idempotency key checks).

A lightweight migration runner (plain SQL migrations, applied with `make migrate`) is sufficient; no need for a full ORM's migration DSL.

## Internal package versioning

Internal `@opentrade/*` packages are version-locked to the monorepo (`workspace:*` protocol): no independent semver inside the monorepo.
