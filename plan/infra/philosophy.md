# Infrastructure philosophy

See [../system_architecture/overview.md](../system_architecture/overview.md) for the architectural statement; this doc is the infra-specific elaboration.

## The stance

Cloud compute, self-run containers for state. The cloud provider supplies: VMs (or later, managed Kubernetes if the scaling path in [../system_architecture/deployment-topology.md](../system_architecture/deployment-topology.md) is ever needed), block/object storage volumes, networking, and DNS. Everything stateful that runs *on* that compute (Postgres, Redis, MinIO, ArcticDB) is a container OpenTrade operates, not a managed database/cache/storage product from that same provider.

| Concern | Managed-service default (rejected) | OpenTrade's self-hosted substitute |
| --- | --- | --- |
| Relational DB | RDS/Cloud SQL | Self-hosted **Postgres** container |
| Time-series market data | A managed time-series/analytics service | **ArcticDB**, backed by self-hosted object storage |
| Object storage | S3/GCS direct | **MinIO** (S3-compatible), self-hosted |
| Queue | SQS/managed Kafka/Cloud Tasks | Postgres-backed job tables (`SKIP LOCKED`) |
| Cache / pub/sub | ElastiCache/Memorystore | Self-hosted **Redis**, reconstructible state only |
| TLS/certs | Cloud load balancer-managed certs | **Caddy** or cert-manager + Let's Encrypt |
| Secrets | Cloud KMS/Secrets Manager | Pulumi's native secret encryption (age-backed or self-hosted Vault) |
| Observability | Cloud-native APM/Datadog | Self-hosted **Grafana + Loki + Tempo** |

## Why this still makes sense for a single-user system

A multi-tenant SaaS self-hosts to satisfy *customers'* compliance/data-residency demands; OpenTrade has no customers. The reasons that matter here instead: cost (managed equivalents cost meaningfully more at this scale, with no revenue funding the project), portability (the same Compose stack should run on a cloud VM, a home server, or a laptop, which matters for a project that might move hosts, get paused, or get rebuilt from scratch more than once over its life), and avoiding a forced migration if a cloud vendor changes pricing or deprecates a managed product this system depended on for something as central as its market data store.

## What this does not mean

It does not mean avoiding the cloud provider's compute, networking, or object-storage-as-raw-disk primitives; Pulumi provisions those directly (see [pulumi-layout.md](./pulumi-layout.md)). The "no managed services" line is drawn at the data/state layer and above, not at "no cloud provider at all." It also doesn't mean refusing a managed service forever on principle if a specific, well-reasoned exception arises (e.g. relying on a cloud provider's object storage directly instead of self-hosted MinIO, if MinIO operations become a real burden); if that trade is ever made, it should be made explicitly and recorded here, not silently drifted into.
