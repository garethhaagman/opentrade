# Security threat model

## Why this is its own doc

OpenTrade's threat model centers on one thing a typical app doesn't have: live, usable credentials that can move real money, plus an autonomous background process (the AI search loop, see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)) that runs without the owner watching every action. Most of Wire's agent/multi-tenant threat surface (prompt injection via other users' content, MCP host over-scoping, cross-tenant isolation) doesn't apply here; a narrower, trading-specific threat model replaces it.

## Actors and trust boundaries

```text
Owner (human, Better Auth session) ──▶ api ──▶ postgres / object storage / arcticdb
                                                  (self-hosted, owner-trusted)
Scoped API keys:
  - research stack            ──▶ api (read-heavy scopes)
  - AI background search       ──▶ api (orders:write:sandbox only, never live)
  - data ETL / enrichment jobs   ──▶ api (data-write scopes only)

Broker API (external, untrusted network path) ◀── worker's execution engine
Data/LLM provider APIs (external) ◀── worker's ETL/enrichment pipelines
```

The two external edges (broker API, data/LLM provider APIs) are the system's actual attack surface boundary with the outside world; everything internal is one owner's own infrastructure.

## Threats specific to this system

| Threat | Mitigation | Residual risk |
| --- | --- | --- |
| **Leaked API key (research/AI-search scope) used to place a live order** | Scope separation at the permission layer: these keys structurally cannot hold `orders:write` (live), only `orders:write:sandbox` at most (see [../standards/api/permissions.md](../standards/api/permissions.md), [../ai/background-strategy-search.md](../ai/background-strategy-search.md)) | A leaked key could still run up LLM/compute costs or churn sandbox orders; bounded financial impact, not zero |
| **Compromised broker credential (live) used to drain/misuse the account** | Credentials scoped to `production` only, never present in lower environments (see [../infra/environments-and-secrets.md](../infra/environments-and-secrets.md)); stored via Pulumi-encrypted secrets, never in the repo or an image layer; broker-side protections (2FA on the broker account itself, withdrawal restrictions where the broker supports them) | This is the single highest-impact compromise in the whole system; worth broker-side hardening (withdrawal allowlists, broker 2FA) beyond what OpenTrade's own code can enforce |
| **A bug in strategy/execution code causes runaway order submission** | Risk limits enforced at the execution engine, not trusted to strategy code (max order rate, max position, max daily loss auto-pause, see [../trading/order-lifecycle.md](../trading/order-lifecycle.md)); idempotency keys prevent duplicate submission on retry (see [../standards/api/headers.md](../standards/api/headers.md)) | A bug in the risk-limit enforcement itself is the remaining failure mode; this code path deserves disproportionate test coverage relative to its size |
| **AI background search silently promotes an overfit strategy that then loses money in sandbox/live** | Multiple-testing disclosure and quality-gate design (see [../backtesting/metrics-and-reporting.md](../backtesting/metrics-and-reporting.md), [../ai/background-strategy-search.md](../ai/background-strategy-search.md)); live promotion always requires an explicit owner action, never automatic | Financial risk is bounded to whatever position size the owner approves at promotion time, since the gate is human, not automated |
| **Owner's own account (Better Auth session) compromised** (phished password, stolen device) | Mandatory 2FA (see [../standards/auth.md](../standards/auth.md)); session tokens in platform secure storage on mobile | The single point of failure for controlling the whole system; worth the friction of mandatory 2FA given what a session can do |
| **SSRF via a feature that fetches a URL on the owner's behalf** (e.g. a future "fetch this filing URL" custom-dataset source) | Any outbound fetch initiated from user-supplied input must block RFC1918/loopback/link-local targets by default, same pattern as Wire's documented SSRF gap for its `http.request` automation action; build this in from the start here rather than retrofitting | Low likelihood given the self-hosted network is simple, but cheap to close now and expensive to discover later |
| **Operator misconfiguration** (exposed Postgres port, missing TLS, default credentials) | Hardened default Pulumi config that fails closed: no default passwords, TLS required, stateful services bound to the internal network only (see [../infra/docker-topology.md](../infra/docker-topology.md)) | Most likely real-world incident class for a single-operator deployment; mitigated by defaults, not by operator discipline alone |

## Data classification

| Class | Examples | Handling |
| --- | --- | --- |
| **Secrets** | Live/sandbox broker credentials, data/LLM API keys, Better Auth session secret | Never returned in any API response; Pulumi-encrypted at rest, injected as runtime env vars only (see [../infra/environments-and-secrets.md](../infra/environments-and-secrets.md)) |
| **Financial records** | Orders, fills, account balances, P&L | Postgres system of record; included in backup/restore scope, encrypted backups (see [../infra/self-hosting-tradeoffs.md](../infra/self-hosting-tradeoffs.md)) |
| **Personal data** | The owner's own identity/account-linkage info | See [data-protection.md](./data-protection.md) |
| **Strategy IP** | Strategy code, parameters, backtest results | Not sensitive in a security sense (no third party to protect), but worth normal repo access hygiene if this is ever a public open-source repo: don't commit live account identifiers or real P&L figures into example/doc content that ends up public |

## What to do next

Close the SSRF gap proactively in whatever feature first fetches a user-supplied URL, before it ships, following the row above, rather than discovering the gap after the fact the way Wire's own threat model flagged it as a late-found issue.
