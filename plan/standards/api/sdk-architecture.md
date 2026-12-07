# Client architecture: one universal handler

A client should never need to understand individual endpoints' response structures: every endpoint follows the same envelope (see [responses.md](./responses.md)), so one generic handler covers all of them. This applies identically to the web app's API client, the React Native app's API client (sharing the same code via `packages/api-client`), and the Python research stack's lightweight HTTP client for calling back into the platform (e.g. to register a new strategy from a notebook).

## Reference client shape

A single generic `request<T>(method, path, body?)` function is the entire transport layer: it calls `fetch` against the API's base URL with the bearer token and JSON content-type headers set, parses the envelope, throws a typed exception if `success` is `false`, and otherwise returns `data` typed as `T`. `packages/api-client` is exactly this pattern, shared by `apps/web` and `apps/mobile`. In production this handler should additionally: handle non-JSON and empty responses, handle network failures and timeouts, respect `Retry-After`, implement bounded retries, capture request IDs for debugging, and support API version selection.

## Endpoint methods are thin wrappers

Each resource (strategies, orders, deployments, and so on) exposes a small object of named methods, each a one-line call into the generic `request` function with the right verb, path, and type parameter, e.g. a `strategies` object with `list`, `get`, `create`, and `deploy` methods. None of these methods contain any logic beyond assembling the path and delegating to `request`.

## The architectural principle behind all of this

Build these conventions into the framework rather than relying on every handler to remember them: a global response envelope interceptor, exception filter, validation pipe, request-id middleware, rate-limit middleware, deprecation-headers interceptor, idempotency interceptor, pagination helpers. A new resource controller only describes _what_ it does; shared infrastructure decides _how_ requests are authenticated, validated, versioned, rate-limited, formatted, and returned.
