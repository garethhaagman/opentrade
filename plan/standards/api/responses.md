# Response envelope

Every JSON response uses the same outer structure, regardless of endpoint or HTTP status. This is the single most important decision in the API's shape: a client needs exactly one generic handler for every endpoint (see [sdk-architecture.md](./sdk-architecture.md)).

## Shape

Every response is an object with exactly four top-level fields: `success` (boolean), `data` (the resource/collection, or `null` on error), `error` (an `ApiError` object, or `null` on success), and `meta` (request ID, API version, and, for collections, pagination info). Defined in `@opentrade/types` (`packages/types/src/envelope.ts`), the single canonical definition every service and client imports.

## Successful response

```json
{
  "success": true,
  "data": { "id": "strat_abc123", "name": "GBP pairs mean-reversion", "status": "backtesting" },
  "error": null,
  "meta": {
    "request_id": "req_...",
    "api_version": "v1"
  }
}
```

## Collection response

```json
{
  "success": true,
  "data": [{ "id": "strat_abc123", "name": "GBP pairs mean-reversion" }],
  "error": null,
  "meta": {
    "request_id": "req_...",
    "api_version": "v1",
    "pagination": { "page": 1, "per_page": 20, "total": 1, "total_pages": 1 }
  }
}
```

## Error response

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid fields.",
    "details": [
      { "field": "symbol", "code": "ISUPPERCASE", "message": "symbol must be uppercase" }
    ]
  },
  "meta": {
    "request_id": "req_...",
    "api_version": "v1"
  }
}
```

See [errors.md](./errors.md) for the full error code list.

## Standard HTTP status codes

| Code | Meaning | Typical use |
| --- | --- | --- |
| 200 | OK | Successful retrieval/update |
| 201 | Created | Resource created |
| 202 | Accepted | Async operation accepted (e.g. backtest queued) |
| 400 | Bad Request | Malformed request |
| 401 | Unauthenticated | Missing/invalid credentials |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Conflicting operation (e.g. deploying an already-deployed strategy) |
| 422 | Unprocessable Entity | Validation failure |
| 429 | Too Many Requests | Rate limited |
| 500 | Internal Server Error | Unexpected error |
| 503 | Service Unavailable | Temporary outage (e.g. broker API down) |

**204 is never used.** A `204 No Content` cannot carry a body, which would break the universal envelope guarantee: every response, including deletions, returns `200` with `data: null` instead.

## Implementation (never build this by hand in a controller)

Controllers return plain data; the envelope is applied automatically by a global `ResponseEnvelopeInterceptor`. Errors go through a global `ApiExceptionFilter` the same way.

For paginated collections, return a `PaginatedResult` instead of a raw array; the interceptor reads it to populate `meta.pagination`.
