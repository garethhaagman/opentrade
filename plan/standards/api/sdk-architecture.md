# Client architecture: one universal handler

A client should never need to understand individual endpoints' response structures: every endpoint follows the same envelope (see [responses.md](./responses.md)), so one generic handler covers all of them. This applies identically to the web app's API client, the React Native app's API client (sharing the same code via `packages/api-client`), and the Python research stack's lightweight HTTP client for calling back into the platform (e.g. to register a new strategy from a notebook).

## Reference client shape

```typescript
async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(`${BASE_URL}/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const result: ApiResponse<T> = await res.json();
  if (!result.success) throw new ApiException(result.error);
  return result.data as T;
}
```

`packages/api-client` is exactly this pattern, shared by `apps/web` and `apps/mobile`. In production this handler should additionally: handle non-JSON and empty responses, handle network failures and timeouts, respect `Retry-After`, implement bounded retries, capture request IDs for debugging, and support API version selection.

## Endpoint methods are thin wrappers

```typescript
const strategies = {
  list: () => request<Strategy[]>("GET", "/strategies"),
  get: (id: string) => request<Strategy>("GET", `/strategies/${id}`),
  create: (data: CreateStrategyRequest) =>
    request<Strategy>("POST", "/strategies", data),
  deploy: (id: string, data: DeployStrategyRequest) =>
    request<Deployment>("POST", `/strategies/${id}/deploy`, data),
};
```

## The architectural principle behind all of this

Build these conventions into the framework rather than relying on every handler to remember them: a global response envelope interceptor, exception filter, validation pipe, request-id middleware, rate-limit middleware, deprecation-headers interceptor, idempotency interceptor, pagination helpers. A new resource controller only describes _what_ it does; shared infrastructure decides _how_ requests are authenticated, validated, versioned, rate-limited, formatted, and returned.
