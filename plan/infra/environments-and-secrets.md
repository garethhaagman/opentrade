# Environments and secrets

## Environments

See [../system_architecture/deployment-topology.md](../system_architecture/deployment-topology.md) for the full `local`/`staging`/`production` breakdown. The infra-specific detail: each environment is a distinct Pulumi stack (`Pulumi.dev.yaml`, `.staging.yaml`, `.production.yaml`), with its own Postgres instance, MinIO bucket set, and, critically, its own broker API credentials, sandbox for `local`/`staging`, a mix of sandbox and live for `production` (see [../trading/sandbox-environment.md](../trading/sandbox-environment.md)).

## Secrets inventory

| Secret | Sensitivity | Notes |
| --- | --- | --- |
| Broker API credentials (live) | Highest | Scoped to `production` stack only; never present in `staging`/`local` config at all, not even as a disabled/commented value, to eliminate the risk of accidental use against a live account from a lower environment |
| Broker API credentials (sandbox) | Moderate | Can be shared across `local`/`staging`/`production` sandbox deployments if the broker's sandbox credentials aren't account-specific |
| Market/alt-data API keys | Moderate | Per [../data/market-data-sources.md](../data/market-data-sources.md); rate-limit exhaustion from a leaked key is the main risk, not financial loss |
| LLM provider API keys | Moderate | Cost-exposure risk (see [../ai/llm-enrichment-architecture.md](../ai/llm-enrichment-architecture.md)'s cost controls) more than a security risk per se |
| Postgres credentials | High | Root of the system of record |
| Better Auth session secret | High | Compromise means session forgery |
| Pulumi state encryption key | High | Compromise exposes every other secret above |

## Handling

All of the above go through Pulumi's native secret encryption (`age`-backed or a self-hosted Vault instance as the `secretsProvider`, see [pulumi-layout.md](./pulumi-layout.md)), injected into containers as environment variables at deploy time, never committed to the repo, never baked into an image layer. `.env.example` files in each app document which variables are expected, with placeholder (non-functional) values only.

## The one rule that matters most here

**Live broker credentials physically cannot be present in any environment except `production`, and within `production`, are scoped to only the services that need them (the execution engine inside `worker`; never `api` directly needs to hold them if orders are only ever submitted through `worker`'s execution path, and never the AI background search job's credential set, see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)).** This is enforced structurally (separate secret, separate stack config, separate scoped credential) rather than relying on code review to catch a misuse every time.
