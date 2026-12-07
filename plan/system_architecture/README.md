# System architecture

| Doc | Contents |
| --- | --- |
| [overview.md](./overview.md) | Service boundaries, request flow, why self-hosted-first |
| [data-flow.md](./data-flow.md) | How a piece of market data moves from source API to a live strategy decision |
| [deployment-topology.md](./deployment-topology.md) | What runs where: Docker Compose default, Kubernetes path for later |
| [strategy-execution-model.md](./strategy-execution-model.md) | How the same strategy code runs in backtest, sandbox, and live, and what differs |

See also [../infra/](../infra/) for the Pulumi/infra-provisioning side of this, and [../standards/monorepo.md](../standards/monorepo.md) for the code layout.
