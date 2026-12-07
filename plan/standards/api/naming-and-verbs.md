# Resource naming and HTTP verbs

## Resource naming

RESTful, resource-based naming:

- Nouns, not verbs.
- Plural resource names.
- Lowercase, kebab-case for multi-word resources.
- Consistent nesting that mirrors the data model's ownership (e.g. orders nest under strategies, backtest runs nest under strategies).
- Avoid deeply nested URLs: two levels of nesting is the practical ceiling (`/v1/strategies/{strategyId}/backtests`, not `/v1/strategies/{id}/backtests/{id}/trades/{id}/fills`).

| Good | Avoid |
| --- | --- |
| `GET /v1/strategies` | `GET /v1/getStrategies` |
| `GET /v1/strategies/{id}` | `GET /v1/getStrategyById` |
| `POST /v1/strategies` | `POST /v1/createStrategy` |
| `PATCH /v1/strategies/{id}` | `POST /v1/updateStrategy` |
| `DELETE /v1/strategies/{id}` | `POST /v1/deleteStrategy` |

For operations that aren't CRUD, use action subresources:

```http
POST /v1/strategies/{id}/backtests
POST /v1/strategies/{id}/deploy
POST /v1/strategies/{id}/pause
POST /v1/deployments/{id}/liquidate
POST /v1/backtests/{id}/promote
```

`promote` is how a backtest result becomes a sandbox deployment: see [../../backtesting/research-to-live.md](../../backtesting/research-to-live.md).

## HTTP verbs

| Verb | Purpose | Example |
| --- | --- | --- |
| `GET` | Retrieve | `GET /v1/strategies` |
| `POST` | Create or execute an action | `POST /v1/strategies` |
| `PUT` | Full replacement | `PUT /v1/strategies/{id}` |
| `PATCH` | Partial update | `PATCH /v1/strategies/{id}` |
| `DELETE` | Delete | `DELETE /v1/strategies/{id}` |

Rules:

- `GET` must never modify state.
- `PUT` and `DELETE` should be idempotent.
- `POST` is generally non-idempotent: support `Idempotency-Key` for POSTs where duplicate execution matters, most importantly anything that places or cancels an order (see [headers.md](./headers.md)). An accidental duplicate order submission is a much more serious bug class here than in a typical CRUD API.

## Controller handler naming (enforced by lint, once the plugin exists)

| Decorator | Expected method name pattern |
| --- | --- |
| `@Get()` | `list`, `get`, `getById`, `find...` |
| `@Post()` | `create`, `execute`, `run...`, `deploy`, `promote` |
| `@Put()` | `replace`, `set...` |
| `@Patch()` | `update`, `patch...` |
| `@Delete()` | `remove`, `delete...` |

Mirror this in `@opentrade/eslint-plugin-api`'s `controller-verb-naming` rule once that package exists (see [../README.md](../README.md)).
