# Deployment topology

## Default target: single-node Docker Compose

For a single-owner system at this scale, one reasonably sized cloud VM (e.g. 4-8 vCPU, 16-32GB RAM to start, resized as backtest workloads grow) running Docker Compose is the right default, mirroring Wire's "start every deployment on Compose unless there's a specific reason not to" stance. Services:

```text
VM
├── api            (container)
├── worker         (container, or several replicas once backtest/AI-search load justifies it)
├── web            (container, served behind a reverse proxy)
├── postgres        (container, persistent volume)
├── redis            (container, no persistent volume needed)
├── minio             (container, persistent volume)
├── arcticdb server    (container, backed by minio, or arcticdb's embedded/direct-S3 mode pointed at minio)
└── caddy or similar     (reverse proxy, TLS termination via Let's Encrypt)
```

Mobile app is a separate build artifact (App Store/Play Store or sideloaded), not a container; it talks to `api` over the public internet like any client.

## Scaling path

Scale the `worker` service horizontally first, since backtesting and AI background strategy search are the workloads most likely to want more throughput than a single node provides (e.g. running many backtest variants in parallel), well before `api` or the data stores become a bottleneck for a single user's request volume. A Kubernetes path (Pulumi's Kubernetes provider, same container images) exists for when that's needed, but is not the starting point: don't operate a control plane to run eight containers. See [../infra/pulumi-layout.md](../infra/pulumi-layout.md).

## Environments

| Environment | Purpose | Broker/data API mode |
| --- | --- | --- |
| `local` | Development on a laptop, Docker Compose | Sandbox/paper broker APIs, free-tier data APIs, small synthetic or cached datasets |
| `staging` | Pre-production smoke test of infra changes, new strategy types | Sandbox broker APIs, full data pipelines against real (but non-trading) API keys |
| `production` | Real deployment: live trading plus sandbox deployments running side by side | Live broker APIs for `environment: live` deployments, sandbox broker APIs for `environment: sandbox` deployments, same data pipelines as staging |

Sandbox and live deployments coexist in the same `production` environment and database (a sandbox deployment is a row with `environment: sandbox`), rather than being entirely separate stacks: this is what makes "test it in sandbox, then promote the exact same deployment to live" a one-click action instead of a redeploy. See [../trading/sandbox-environment.md](../trading/sandbox-environment.md).

## Network boundary

`postgres`, `redis`, `minio`, and the `arcticdb` server bind only to the Docker internal network; only `api`/`web`'s reverse proxy port is exposed publicly. Broker API credentials (especially live-trading ones) are injected as container secrets (via Pulumi's encrypted config, see [../infra/pulumi-layout.md](../infra/pulumi-layout.md)), never baked into images or committed to the repo.
