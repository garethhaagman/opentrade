# Infrastructure: Pulumi (TypeScript)

## Why Pulumi over Terraform/CloudFormation

Infrastructure is defined in the same language and monorepo as the application (`infra/` is a TypeScript package, type-checked by the same `tsc -b` graph as everything else, and can import `@opentrade/config` for shared env schemas). No HCL, no separate team mental model for infra vs. app code. Pulumi state itself is self-hosted (see below), consistent with the no-managed-services stance in [philosophy.md](./philosophy.md).

## Project layout

```text
infra/
├── Pulumi.yaml
├── Pulumi.dev.yaml
├── Pulumi.staging.yaml
├── Pulumi.production.yaml
├── index.ts                  # stack entrypoint, composes components below
├── components/
│   ├── network.ts             # VPC/subnets, firewall rules
│   ├── postgres.ts             # Postgres instance + backup sidecar
│   ├── redis.ts                  # cache + pub/sub, no persistent volume
│   ├── objectStore.ts              # self-hosted MinIO
│   ├── arcticdbService.ts            # ArcticDB server, backed by objectStore
│   ├── temporalService.ts              # self-hosted Temporal server, Postgres-backed persistence
│   ├── apiService.ts                     # container + reverse proxy + TLS termination
│   ├── workerService.ts                    # TS job-orchestration container(s), horizontally scalable
│   ├── pythonAppService.ts                   # parameterized component for etl/research/backtesting/
│   │                                           # strategies: FastAPI + (where applicable) Temporal worker
│   ├── webService.ts                           # web app container
│   └── observabilityStack.ts                 # self-hosted Grafana/Loki/Tempo, see
│                                               # ../standards/observability.md
└── package.json
```

## State backend

Pulumi state stored in the self-hosted Postgres instance (`pulumi login postgres://...`) or a self-hosted object-store backend pointed at the self-hosted MinIO endpoint, never Pulumi Cloud's managed state, so the "no managed services" commitment extends to the infra tooling itself.

## Deployment target

Default target is **Docker Compose on a single cloud VM** (see [docker-topology.md](./docker-topology.md) and [../system_architecture/deployment-topology.md](../system_architecture/deployment-topology.md)), with a Pulumi Kubernetes provider path available for later scale, both consuming the same container images. `components/*Service.ts` take a `runtime: "compose" | "kubernetes"` stack config and branch internally rather than being two separate implementations.

## Environments

`Pulumi.dev.yaml` (local, mostly unused since Compose alone covers local dev) / `.staging.yaml` / `.production.yaml` hold stack-specific config (VM sizing, domain names, which broker/data API tier is active). Secrets (DB passwords, broker API keys, LLM provider API keys) go through Pulumi's native secret encryption, backed by `age` or a self-hosted Vault instance, referenced via each stack's `secretsProvider`, never a cloud KMS. See [environments-and-secrets.md](./environments-and-secrets.md).

## CI/CD

`pulumi preview` on every change touching `infra/`, reviewed before `pulumi up`. Given this is a single-operator project, a lighter-weight gate than a multi-approver enterprise flow is reasonable, but `pulumi preview`'s diff should still always be read before `up` against `production`, specifically because this stack provisions the path to live broker credentials; an unreviewed infra change landing in production is a different risk category here than in a typical web app.

## Not yet built

This is a target layout, not a built one: nothing in `infra/` exists yet. Build `network.ts` and `postgres.ts` first (nothing else works without them), then `objectStore.ts`/`arcticdbService.ts`/`temporalService.ts` (data and durable-execution layer, see [../data/README.md](../data/README.md) and [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)), then the service components, in roughly the dependency order [../product/roadmap.md](../product/roadmap.md) lays out.
