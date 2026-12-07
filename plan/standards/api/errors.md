# Error codes

Clients must never parse human-readable error messages to decide behavior. `error.code` is stable and machine-readable; `error.message` may change freely.

## Codes

| Code | Meaning | Typical status |
| --- | --- | --- |
| `VALIDATION_ERROR` | Invalid request fields | 400 / 422 |
| `AUTHENTICATION_ERROR` | Authentication failed | 401 |
| `PERMISSION_DENIED` | Insufficient permissions | 403 |
| `RESOURCE_NOT_FOUND` | Resource doesn't exist | 404 |
| `RESOURCE_CONFLICT` | Conflicting operation | 409 |
| `RATE_LIMIT_EXCEEDED` | Rate limit reached | 429 |
| `BROKER_REJECTED` | Broker API rejected an order/request | 422 |
| `BROKER_UNAVAILABLE` | Broker API unreachable or erroring | 503 |
| `MARKET_CLOSED` | Order attempted outside trading hours and strategy doesn't support queuing | 422 |
| `INSUFFICIENT_FUNDS` | Order would exceed available buying power | 422 |
| `BACKTEST_FAILED` | Backtest run errored (strategy bug, missing data) | 500 |
| `INTERNAL_ERROR` | Unexpected server error | 500 |
| `SERVICE_UNAVAILABLE` | Service unavailable | 503 |

Defined as `ApiErrorCode` in `@opentrade/types`; adding a new code is a type change, and should be reviewed as deliberate, not incidental. Trading-specific codes (`BROKER_REJECTED`, `MARKET_CLOSED`, `INSUFFICIENT_FUNDS`) are the main addition relative to a generic CRUD API; see [../../trading/order-lifecycle.md](../../trading/order-lifecycle.md) for when each fires.

## How a thrown error becomes a code

A single exception filter is the one place that maps a thrown exception to `{code, message, details}`:

1. **Explicit `ApiException` subclasses** carry an explicit `ApiErrorCode`: use these when the default status-based mapping isn't precise enough, or when field-level `details` are needed (e.g. `ValidationException`).
2. **Nest's built-in `HttpException`s** are mapped by HTTP status. Prefer these when the status-based mapping is already correct.
3. **Anything else** (a bare `Error`, an unexpected exception) becomes `INTERNAL_ERROR` with status 500. Never `throw new Error(...)` in API handler code for exactly this reason: it's almost never the status/code actually wanted, and for anything in the order-submission path it hides what actually went wrong.

## Never return raw error messages

Internal error text (exception messages and stacks, database/broker API error bodies, SQL, file paths) is logged server-side and never sent to the client. This matters more than usual here: broker API error responses can contain account-identifying details that shouldn't round-trip to a browser console.

## Validation errors

Request validation failures are converted to a `ValidationException` with per-field `details`. Each detail entry is `{ field, code, message }`.
