# OpenTrade HTTP API

The API follows a single set of conventions across every endpoint (naming, versioning, requests, responses, errors, headers) so a client (web, mobile, or any future SDK) needs exactly one generic HTTP handler regardless of which endpoint it calls.

**The OpenAPI spec is generated, not hand-written.** It is produced from the NestJS API's `@nestjs/swagger` decorators on the real controllers and is never edited directly. Change the controllers/DTOs, then re-export. A stale spec relative to the controllers is a bug, not a documentation lag: there is no other source of truth to fall out of sync with.

## Base URL

```
https://api.opentrade.app/v1
```

(Self-hosted deployments substitute their own domain; the path structure is fixed.)

## Documentation map

| Doc | Contents |
| --- | --- |
| [versioning.md](./versioning.md) | URL major versions, experimental/beta lifecycle, deprecation and sunset |
| [naming-and-verbs.md](./naming-and-verbs.md) | Resource naming, HTTP verb semantics |
| [responses.md](./responses.md) | The universal response envelope |
| [errors.md](./errors.md) | Stable machine-readable error codes |
| [headers.md](./headers.md) | Request/response headers, rate limiting, deprecation signals |
| [pagination.md](./pagination.md) | Shared pagination, filtering, and sorting contract |
| [numeric-data.md](../numeric-and-money-data.md) | Number vs. string conventions, safe integers, money/quantity fields |
| [sdk-architecture.md](./sdk-architecture.md) | Why one generic handler is enough for every endpoint |
| [permissions.md](./permissions.md) | RBAC for a single-user-plus-API-key system |
| [events-and-streaming.md](./events-and-streaming.md) | Realtime position/order/strategy updates, backtest progress streaming |
| `openapi.yaml` | **Generated OpenAPI 3.1 spec**: the canonical machine-readable contract (produced once `apps/api` exists) |

## Authentication

```http
Authorization: Bearer ot_sk_...
```

See [../auth.md](../auth.md) for the full session/credential model (Better Auth session cookies for the web/mobile apps, `ot_sk_...` API keys for scripts and the research stack calling back into the platform).

## What's different from a typical multi-tenant SaaS API

OpenTrade has exactly one real user (the owner) plus machine callers (the research stack, the strategy scheduler, the AI signal-search background job). There is no organization/workspace hierarchy. [permissions.md](./permissions.md) reflects that: it's a flat scopes model, not RBAC across tenants.
