# Self-hosting tradeoffs

## What "no managed services" actually commits to

| Concern | Who owns it now |
| --- | --- |
| Postgres backups, restore drills, major-version upgrades | The owner (no vendor to call) |
| Object storage (MinIO) durability, cluster health if ever multi-node | The owner |
| ArcticDB server upgrades, compatibility with its MinIO backend across versions | The owner |
| Redis: acceptable to lose (reconstructible state only, see [../system_architecture/overview.md](../system_architecture/overview.md)) | Low ongoing burden by design |
| TLS certificate renewal | Automated (Let's Encrypt via Caddy/cert-manager), but the automation itself is self-run |
| Incident response | The owner, with no vendor SLA to fall back on |

This is a real operational commitment, same as it is for Wire's self-hosting customers, just concentrated on one person instead of distributed across a platform team. The trade is funding/cost and portability (see [philosophy.md](./philosophy.md)) against owning these operational concerns directly.

## Minimum viable footprint

For the default single-VM Compose target (see [docker-topology.md](./docker-topology.md)):

- One cloud VM running `postgres`, `redis`, `minio`, `arcticdb`, `api`, `worker`, `web`, sized to the backtest/ETL workload (likely the first thing to outgrow a small instance, given parallel backtest runs and the AI background search loop's compute appetite, see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)).
- A persistent volume (cloud block storage) for `postgres` and `minio`'s data directories.
- Scheduled backups (see below) to a separate storage location, not just a volume snapshot of the same disk.

This is deliberately a much smaller footprint than Wire's "three to four hosts" guidance: a single-user system with no high-availability requirement (a few minutes of downtime to restart a crashed container is an acceptable cost here, unlike for a product with other people's uptime expectations) doesn't need the same redundancy, as long as live trading has its own fail-safe (pause-on-uncertainty, see [../trading/live-monitoring.md](../trading/live-monitoring.md)) independent of infra uptime.

## Backup and restore

- Postgres: continuous WAL archiving to object storage plus a daily base backup; periodically (not just once, at setup) actually restore a backup to a throwaway environment and verify it, since an untested backup is not a real backup, and this system's Postgres instance holds the order/trade history and account linkage, not just cache-equivalent data.
- MinIO: versioning enabled on buckets holding anything non-reconstructible (raw landing data before confirmed ingestion, backtest/model artifacts).
- ArcticDB data: backed by MinIO, so MinIO's backup covers it, but confirm explicitly (don't assume) that a MinIO-level restore produces a consistent, queryable ArcticDB state, since ArcticDB's own versioning metadata needs to restore consistently alongside the underlying objects.

## Upgrades

Container images tagged by version; `pulumi up` with a new tag is the upgrade path. Postgres migrations run as a pre-deploy step with a documented rollback script per migration, same discipline as Wire's "no forward-only migrations without a tested down-path" rule, which matters even more for a one-person operation: there's no one else to call if a bad migration needs manual recovery at 2am.

## When to reconsider this stance

If operational burden (not cost, burden) ever becomes the actual blocker to shipping features, specifically swap in the cheapest managed substitute for whichever single piece is causing the most pain (most likely candidate: managed Postgres, since backup/upgrade burden concentrates there), rather than abandoning the whole self-hosted stance at once. Record that decision here if it happens.
