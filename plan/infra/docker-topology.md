# Docker topology

Docker is the only deployment unit (see [../system_architecture/overview.md](../system_architecture/overview.md)): every service ships as an image, run via Compose by default, orchestrated by Pulumi-provisioned infrastructure either way (see [pulumi-layout.md](./pulumi-layout.md)).

## Local dev (`docker-compose.yml`, repo root)

One Compose file at the repo root defines every service: `postgres` (persistent volume, internal network only), `redis` (no persistent volume), `minio` (persistent volume, internal network only), `arcticdb` (backed by `minio`, same network), `temporal` (self-hosted, Postgres-backed persistence, see [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)), `api` and `worker` (hot-reload mounts for dev, `worker` orchestrates jobs and starts the Temporal workflows that run in `etl`/`backtesting`), `etl` and `backtesting` (each a FastAPI process plus a Temporal worker process), `research` (FastAPI only), and `web` (Vite dev server).

`make dev` brings up the full stack; `make data-up` brings up only `postgres`/`redis`/`minio`/`arcticdb` for working on ETL pipelines or research notebooks without the full API/web stack running.

## Production (same images, Pulumi-provisioned)

Identical image references to local dev, built once in CI and pushed to a registry, deployed by `pulumi up` per [pulumi-layout.md](./pulumi-layout.md). The only things that differ between local and production are environment variables/secrets (broker API base URL and credentials: sandbox vs. live, see [environments-and-secrets.md](./environments-and-secrets.md)) and resource sizing, never the image contents.

## Image boundaries

- `apps/api`: Node/Bun runtime, NestJS.
- `apps/worker`: Node/Bun runtime for job orchestration not already owned by Temporal (claiming lighter-weight Postgres-backed jobs like the order-status poller, see [../trading/order-lifecycle.md](../trading/order-lifecycle.md)) and for starting/signalling Temporal workflows that `apps/etl`/`apps/backtesting` execute.
- `apps/etl`, `apps/research`, `apps/backtesting`, `apps/strategies`: each its own Python image (`uv`-built), per [../standards/python-standards.md](../standards/python-standards.md). `apps/etl` and `apps/backtesting` each run both a FastAPI process and a Temporal worker process (two containers from one image, different entrypoint command, or two processes in one container via a process supervisor; decide based on how independently they need to scale). `apps/strategies` has no container of its own, it's a dependency installed into `apps/backtesting`'s and `apps/worker`'s images.
- `apps/web`: static build served via a lightweight web server, behind the same reverse proxy as `api`.
- `postgres`/`redis`/`minio`: stock upstream images, configuration-only customization (no custom Dockerfile needed).
- `arcticdb`: whatever ArcticDB's own recommended server/deployment image is, pointed at `minio` via its S3-compatible config.
- `temporal`: Temporal's own self-hosted server image, configured with Postgres as its persistence store (reusing the same Postgres instance as a separate database/schema, not a second Postgres deployment).

## Health checks and startup ordering

`postgres`/`redis`/`minio`/`temporal` have healthchecks; `api`, `worker`, and the Temporal worker processes in `etl`/`backtesting` wait on them and on migrations completing before accepting traffic/claiming jobs, same pattern as Wire's "api starts only after migrations exit" approach. This matters more here than in a typical CRUD app: a Temporal worker claiming a backtest or order-management job before migrations have run is a correctness risk, not just a startup-order inconvenience.

## Network boundary

Only `api`'s (and, in production, `web`'s) reverse-proxy port is exposed publicly; `postgres`, `redis`, `minio`, `arcticdb`, `temporal`, and the internal FastAPI services (`etl`, `research`, `backtesting`) bind to the Docker-internal network only, enforced at the Pulumi network component level (security group / firewall rules), not just by Compose's default network isolation, so production infra fails closed even if a Compose-level assumption is ever violated.
