# Pagination, filtering, and sorting

Every collection endpoint uses the same query conventions.

```http
GET /v1/strategies?page=1&per_page=20
GET /v1/strategies?sort=-created_at
GET /v1/strategies?filter[status]=live
GET /v1/strategies?search=pairs
```

| Parameter | Purpose | Default |
| --- | --- | --- |
| `page` | Page number (1-indexed) | `1` |
| `per_page` | Results per page | `20` (max `100`) |
| `sort` | Sort field; prefix with `-` for descending | resource-defined |
| `filter[field]` | Filter by field | none |
| `search` | Free-text search query | none |

Pagination metadata is always in the response envelope's `meta.pagination`, never in the response body itself. See [responses.md](./responses.md).

Page-based pagination is used for bounded, low-write collections: strategies, deployments, backtest runs, broker accounts, data source configs.

## Cursor pagination (orders, fills, ticks, bars, audit/events)

High-write or high-volume streams use keyset pagination on a sequence number or timestamp, so page N costs the same as page 1 and inserts never shift a page:

```
GET /v1/deployments/{id}/orders?per_page=50          newest first
GET /v1/deployments/{id}/orders?cursor=YjoxMjM0       next (older) page
GET /v1/deployments/{id}/orders?after_seq=1234        oldest first from a known position (catch-up)
```

Market data itself (bars, ticks) is **not** served through this paginated HTTP API at volume; it's read directly from ArcticDB by the research/backtesting stack, or served through a narrower time-range query endpoint for charting in the web app. See [../../data/arcticdb-schema.md](../../data/arcticdb-schema.md).

```json
{
  "meta": {
    "request_id": "req_...",
    "cursor": { "per_page": 50, "has_more": true, "next_cursor": "YjoxMTg1" }
  }
}
```

Cursors are opaque: clients pass `next_cursor` back unchanged and never construct one.
