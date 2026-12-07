# FastAPI service structure

Applies to every Python app with an HTTP surface: `apps/etl`, `apps/research`, `apps/backtesting`. (`apps/strategies` has no HTTP surface of its own, see [monorepo.md](./monorepo.md).) The goal is that any of these services can be opened cold and understood the same way: a directory per domain concept, a fixed file name per concern inside it, nothing scattered.

## Why FastAPI here and NestJS there

`apps/api` (NestJS) is the single public, owner-facing contract: auth, strategies, orders, permissions, the thing `web`/`mobile` talk to (see [api/README.md](./api/README.md)). Each Python app's FastAPI surface is **internal, service-to-service**: `apps/worker` (and occasionally `apps/api`, for read-heavy proxied calls like chart data) calls into `apps/etl`/`apps/research`/`apps/backtesting` directly. These internal APIs don't need NestJS's DI/decorator ceremony or to go through the generated `openapi.yaml` contract; they're consumed only by other services this repo owns, so a lighter, Python-native framework is the right tool, not a second implementation of the owner-facing contract.

## Directory-per-domain, fixed file names

Every domain concept (a "resource" in `api/naming-and-verbs.md` terms, e.g. `pipelines`, `backtests`, `datasets`) is a directory with the same five file names, every time:

```text
apps/backtesting/
├── pyproject.toml
├── src/
│   └── opentrade_backtesting/
│       ├── main.py                 # FastAPI() app instance, router registration, startup/shutdown
│       ├── db.py                     # SQLAlchemy engine/session factory, shared across domains
│       ├── deps.py                     # shared FastAPI dependencies (get_db, get_current_service_token)
│       └── backtests/                   # one directory per domain concept
│           ├── routes.py                 # APIRouter, one function per endpoint, thin: validate → call
│           │                              # service.py → return. No business logic here.
│           ├── models.py                   # Pydantic request/response models for this domain's endpoints
│           ├── db_models.py                  # SQLAlchemy ORM models (tables) for this domain
│           ├── service.py                     # the actual business logic: functions routes.py calls,
│           │                                    # independent of FastAPI/HTTP (testable without a client)
│           └── repository.py                    # SQLAlchemy queries for this domain's tables, the only
│                                                   # place raw Session.query/select calls happen
└── tests/
    └── backtests/
        ├── test_routes.py
        ├── test_service.py
        └── test_repository.py
```

Every domain directory has exactly these five files, named exactly this way, every time, so finding "where's the validation for creating a backtest" is always `backtests/models.py`, never a guess. A domain that genuinely has no database-backed state (rare, but possible for something purely computational) omits `db_models.py`/`repository.py` rather than leaving them empty; it never renames the remaining files.

## What goes in each file

| File | Contains | Must not contain |
| --- | --- | --- |
| `routes.py` | `APIRouter`, one `async def` per endpoint, request/response model type hints, calls to `service.py` | Business logic, direct DB session use, validation beyond what Pydantic models already express |
| `models.py` | Pydantic `BaseModel` subclasses: one per request body, one per response shape, per [numeric-and-money-data.md](./numeric-and-money-data.md)'s rules applied in Python terms (`Decimal` for money/quantities) | SQLAlchemy models, business logic |
| `db_models.py` | SQLAlchemy `DeclarativeBase` subclasses: one per table this domain owns | Pydantic models, query logic |
| `service.py` | Plain functions taking/returning Pydantic models (or dataclasses), calling `repository.py` for persistence; this is where business rules, validation beyond shape, and orchestration across repositories live | FastAPI imports (`Request`, `Depends`, etc.), raw SQL/ORM session calls |
| `repository.py` | Functions wrapping SQLAlchemy queries against this domain's `db_models.py` tables, taking a `Session` explicitly as an argument | Business logic, HTTP concerns |

## Example: a single endpoint, routes → service → repository

For a `POST /backtests` endpoint that starts a new backtest run: `routes.py` declares the `APIRouter` for the `backtests` prefix and an `async` handler that takes the validated `CreateBacktestRequest` body plus a `Session` dependency, calls `service.start_backtest(db, body)`, and returns the result validated into a `BacktestResponse`, nothing more. `service.py`'s `start_backtest` function holds the actual business rule (reject if the requested end date isn't after the start date, raising a domain-specific error), then calls `repository.create_backtest` to persist the new record and starts the corresponding Temporal workflow (see [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)) before returning the record. `repository.py`'s `create_backtest` function is the only place that constructs the SQLAlchemy row, adds it to the session, commits, and converts the committed row back into a Pydantic record for the service layer to return. Each layer calls only the layer below it; `routes.py` never touches a `Session` or constructs a SQLAlchemy row directly, and `service.py` never imports anything FastAPI-specific.

## No abstract classes

No `ABC`/`abstractmethod` anywhere in this layer (or elsewhere in the Python codebase, see [python-standards.md](./python-standards.md)). Where a shared contract across implementations is genuinely needed (e.g. several pipeline sources, several broker adapters), use `typing.Protocol` for structural typing, or plain functions passed as values, never inheritance from a base class whose only job is declaring abstract methods. See [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md) for the concrete case this applies to most.

## SQLAlchemy + Pydantic, not one library doing both

SQLAlchemy models (`db_models.py`) describe tables; Pydantic models (`models.py`) describe API shapes. They are deliberately separate classes, converted explicitly at the boundary (`BacktestResponse.model_validate(row)`, using Pydantic's `from_attributes = True` config), never one class wearing both hats via a combined ORM/validation library. This keeps a schema migration and an API contract change as two distinctly reviewable things, consistent with [versioning.md](./api/versioning.md)'s "what counts as a breaking change" discipline.

## Routers are composed once, in `main.py`

`main.py` constructs the single `FastAPI` app instance and registers every domain's router on it (`backtests`, `strategies`, and so on, each included once). No domain router is mounted anywhere except `main.py`; a domain directory never reaches into another domain's `routes.py` to mount a sub-route. Cross-domain calls go through the other domain's `service.py` functions (imported directly, since these are all one Python process), not through an internal HTTP call to itself.

## Shared infrastructure (`db.py`, `deps.py`)

`db.py` owns the single SQLAlchemy engine/sessionmaker for the service, imported by every domain's `repository.py`; no domain creates its own engine. `deps.py` owns FastAPI `Depends()` providers used across domains (`get_db` yielding a `Session`, `get_current_service_token` validating the internal service-to-service auth token, see [api/permissions.md](./api/permissions.md)'s scoped-key pattern applied to internal calls too).

## Testing

`service.py` functions are the primary unit-test target (plain functions, no FastAPI/HTTP needed to call them). `routes.py` gets a thinner set of integration tests via `TestClient`, mainly checking status codes, response shapes, and auth/validation wiring, since the logic itself is already covered at the service layer.
