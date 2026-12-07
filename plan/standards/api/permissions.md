# Permissions

OpenTrade is single-owner: there is no multi-tenant RBAC problem to solve. The permission model exists for a narrower reason: distinguishing what the **owner** (via the web/mobile app, authenticated with Better Auth) can do versus what a **machine credential** (an API key used by the research stack, the AI background strategy-search job, or a personal script) can do, and scoping machine credentials down so a leaked key doing data analysis can't place live orders.

## Principals

| Principal | Authenticated via | Typical use |
| --- | --- | --- |
| Owner (human) | Better Auth session cookie | Web app, mobile app |
| Platform API key (`ot_sk_live_...`) | Bearer token | Scripts, CI, anything that should be able to do everything the owner can |
| Scoped API key (`ot_sk_scoped_...`) | Bearer token + declared scopes | Research stack, AI signal-search job, notebooks: read-heavy, write-restricted |
| Broker webhook/callback | Signed payload (broker's signature scheme) | Order status/fill notifications inbound from the broker |

Never return full API keys after creation: show once, store only a hash.

## Scopes

```
market_data:read
strategies:read
strategies:write
backtests:read
backtests:write
deployments:read
deployments:write
orders:read
orders:write          # placing/cancelling live or sandbox orders
orders:write:sandbox   # placing/cancelling sandbox-only orders
account:read
account:write          # broker account linking/unlinking
datasets:read
datasets:write          # custom dataset / enrichment job definitions
admin                    # key management, system settings
```

`orders:write` (live) and `orders:write:sandbox` are deliberately separate scopes. The AI background strategy-search job (see [../../ai/background-strategy-search.md](../../ai/background-strategy-search.md)) should hold `orders:write:sandbox` and nothing resembling `orders:write`, so a bug in the autonomous search loop cannot place a real-money order under any circumstance; promotion from sandbox to live is a deliberate, human-triggered action gated behind the owner's own session, never behind a scoped key. See [../../trading/sandbox-environment.md](../../trading/sandbox-environment.md).

## Role composition

Since there's one human, there's effectively one role (`owner`, implicitly `can manage all`) plus however many scoped machine keys exist. Model it with the same `(action, subject)` shape Wire-style systems use (e.g. via `@casl/ability`) rather than a flat enum, so a future need (a read-only key for a dashboard, a key scoped to one specific strategy) extends cleanly: actions are `manage | create | read | update | delete`, and subjects are the resource types a permission can apply to (`all`, `Strategy`, `Backtest`, `Deployment`, `Order`, `Account`, `Dataset`, `EnrichmentJob`, `ApiKey`).

## Usage on an endpoint

Every mutating endpoint declares the `(action, subject)` pair it requires via a `RequirePermission` decorator on the controller method, alongside the usual request/response typing; an order-creation endpoint, for instance, declares `("create", "Order")`.

A global guard fails closed: a route with neither `@RequirePermission` nor `@Public()` throws `500 INTERNAL_ERROR` rather than silently allowing the request. Enforce this with a lint rule once `@opentrade/eslint-plugin-api` exists, the same way Wire's `require-permission` rule did.

## The one hard rule

**No code path may escalate a scoped key's effective permissions at runtime.** If the AI search job ever needs to request a live deployment, it does so by writing a `deployment_candidate` row and notifying the owner (see [../../ai/background-strategy-search.md](../../ai/background-strategy-search.md)); it never calls the deploy endpoint itself.
