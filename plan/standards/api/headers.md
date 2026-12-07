# Headers

## General headers

| Header | Direction | Purpose |
| --- | --- | --- |
| `Content-Type` | Both | `application/json` |
| `Authorization` | Request | Bearer token |
| `X-Request-ID` | Both | Request tracing: client may supply one, server mints one if absent, always echoed |
| `X-API-Version` | Response | The major API version that served the request (`v1`) |
| `Idempotency-Key` | Request | Duplicate-execution protection on mutating endpoints, mandatory on order placement/cancellation endpoints |

## Deprecation headers

When a route is marked deprecated, every response from it carries:

```http
Deprecation: @1798761600
Sunset: Tue, 30 Jun 2027 23:59:59 GMT
Link: <https://docs.opentrade.app/migrations/v1-strategies>; rel="deprecation"
```

See [versioning.md](./versioning.md) for the full lifecycle.

## Rate limiting and retry headers

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 30
RateLimit-Limit: 1000
RateLimit-Remaining: 0
RateLimit-Reset: 30
```

`RateLimit-*` headers are set on **every** response, not just 429s. Rate limiting on OpenTrade's own API matters less for abuse prevention (single user) than for protecting the system from a runaway script or a buggy background job hammering the order-placement endpoint; set limits with that failure mode in mind, not with multi-tenant abuse in mind.

### Client retry behavior

- Automatically respect `Retry-After`.
- Never retry indefinitely: apply a maximum retry count.
- Use exponential backoff with jitter for retries not driven by `Retry-After`.
- Retry only requests that are safe to retry (idempotent, or carrying an `Idempotency-Key`). **Never auto-retry an unacknowledged order placement without an idempotency key**: a network timeout on `POST /v1/orders` must not become two live orders.

## Idempotency

```http
POST /v1/orders
Idempotency-Key: a-client-generated-uuid
```

A repeated request with the same key and route returns the original response instead of executing again. Stored in the database (not just cache, given the consequence of losing this on a cache flush is a duplicate order), scoped per route, with a TTL long enough to cover realistic retry windows (24h). A request is first claimed with an atomic in-flight marker so two concurrent requests with the same key can't both execute: the second gets `409` until the first finishes, then replays its response.

This is the single most safety-critical piece of the entire API surface: see [../../trading/order-lifecycle.md](../../trading/order-lifecycle.md) for how it composes with broker-side idempotency (most broker APIs also accept a client order ID).
