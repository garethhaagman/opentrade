# Engineering standards

Cross-cutting conventions that apply across the whole monorepo, independent of which vertical (data, research, trading, ai) a piece of code lives in. Adapted from a prior project's internal standards; kept here because the underlying principles (one response envelope, strict typing, generated contracts) are project-agnostic and OpenTrade needs the same discipline, arguably more so given it moves money.

| Doc | Contents |
| --- | --- |
| [api/README.md](./api/README.md) | HTTP API conventions: naming, envelope, errors, pagination, versioning |
| [monorepo.md](./monorepo.md) | Monorepo layout: `apps/` for every service (TS and Python alike), `packages/` for shared libs |
| [python-standards.md](./python-standards.md) | Python tooling (uv, ruff, pyright), package boundaries for the Python apps under `apps/` |
| [fastapi-service-structure.md](./fastapi-service-structure.md) | Directory-per-domain FastAPI structure (routes/models/db_models/service/repository) for the Python apps' internal APIs |
| [linting-and-hooks.md](./linting-and-hooks.md) | Biome/ESLint/ruff/pyright setup and the Husky-managed git hooks enforcing both |
| [auth.md](./auth.md) | Better Auth integration, session model, API credentials, permissions |
| [numeric-and-money-data.md](./numeric-and-money-data.md) | Number vs. string conventions; mandatory for anything involving prices, quantities, P&L |
| [observability.md](./observability.md) | Logging and tracing defaults, applied automatically, not per-handler |

## Why these exist

A one-person team is exactly the team most likely to skip conventions under time pressure, and exactly the team with no one else to catch the resulting inconsistency later. These documents exist so that six months from now, a new endpoint, a new strategy, or a new data source can be added by pattern-matching an existing one rather than re-deriving the shape from scratch. The `wire` source material these were adapted from enforced most of these rules with custom ESLint rules (`@wire/eslint-plugin-*`); OpenTrade should build the equivalent lint plugins (`@opentrade/eslint-plugin-api`) once the API has enough surface area to make hand-written rule violations a recurring real cost, not before. [linting-and-hooks.md](./linting-and-hooks.md) covers the tool setup that enforces the generic (non-architectural) half of these rules automatically from commit time onward.

## No abstract classes, anywhere in the Python codebase

A deliberate, repo-wide rule: no `ABC`/`abstractmethod`. Where a shared contract across interchangeable implementations is genuinely needed, use `typing.Protocol` (structural typing) or plain functions/dataclasses, never inheritance from a base class whose purpose is declaring abstract methods. See [fastapi-service-structure.md](./fastapi-service-structure.md) and [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md) for the two places this matters most concretely.

## What's deliberately not here

Trading-domain conventions (strategy interface, order lifecycle states, broker adapter contracts) live in [../trading/](../trading/) and [../backtesting/](../backtesting/), not here: those are domain modeling decisions, not generic engineering conventions.
