# Docker topology

Docker is the only deployment unit (see [../system_architecture/overview.md](../system_architecture/overview.md)): every service ships as an image, run via Compose by default, orchestrated by Pulumi-provisioned infrastructure either way (see [pulumi-layout.md](./pulumi-layout.md)).

## Local dev (`docker-compose.yml`, repo root)

```yaml
services:
  postgres: ...      # persistent volume, exposed only to the Docker network
  redis: ...          # no persistent volume
  minio: ...           # persistent volume, exposed only to the Docker network
  arcticdb: ...          # backed by minio, same network
  api: ...                # apps/api, hot-reload mount for dev
  worker: ...               # apps/worker, hot-reload mount for dev; also runs python/etl, python/backtesting
                              # via subprocess/RPC per ../system_architecture/overview.md
  web: ...                    # apps/web, Vite dev server
```

`make dev` brings up the full stack; `make data-up` brings up only `postgres`/`redis`/`minio`/`arcticdb` for working on ETL pipelines or research notebooks without the full API/web stack running.

## Production (same images, Pulumi-provisioned)

Identical image references to local dev, built once in CI and pushed to a registry, deployed by `pulumi up` per [pulumi-layout.md](./pulumi-layout.md). The only things that differ between local and production are environment variables/secrets (broker API base URL and credentials: sandbox vs. live, see [environments-and-secrets.md](./environments-and-secrets.md)) and resource sizing, never the image contents.

## Image boundaries

- `apps/api`: Node/Bun runtime, NestJS.
- `apps/worker`: Node/Bun runtime for job orchestration, with a Python runtime layered in (either in the same image via a multi-stage build, or as a sidecar container the TS worker RPCs into) for the actual ETL/backtest/strategy execution logic. Decide the exact split (single image vs. sidecar) based on how heavy the Python dependency footprint gets; start with a single image for simplicity, split only if image size or dependency conflicts (e.g. a native-extension version clash) force it.
- `apps/web`: static build served via a lightweight web server, behind the same reverse proxy as `api`.
- `postgres`/`redis`/`minio`: stock upstream images, configuration-only customization (no custom Dockerfile needed).
- `arcticdb`: whatever ArcticDB's own recommended server/deployment image is, pointed at `minio` via its S3-compatible config.

## Health checks and startup ordering

`postgres`/`redis`/`minio` have healthchecks; `api` and `worker` wait on them and on migrations completing before accepting traffic/claiming jobs, same pattern as Wire's "api starts only after migrations exit" approach. This matters more here than in a typical CRUD app: `worker` claiming a backtest or order-management job before migrations have run is a correctness risk, not just a startup-order inconvenience.

## Network boundary

Only `api`'s (and, in production, `web`'s) reverse-proxy port is exposed publicly; `postgres`, `redis`, `minio`, and `arcticdb` bind to the Docker-internal network only, enforced at the Pulumi network component level (security group / firewall rules), not just by Compose's default network isolation, so production infra fails closed even if a Compose-level assumption is ever violated.
