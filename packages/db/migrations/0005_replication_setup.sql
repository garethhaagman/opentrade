-- LSN checkpoint storage for the logical-replication consumer (apps/worker),
-- kept in Postgres since the worker is stateless/containerized. The
-- replication slot itself is NOT created here: slots are server state, not
-- schema, and this migration can replay in CI/fresh environments where
-- "slot already exists" would error. Slot creation happens idempotently at
-- worker bootstrap. See plan/ note on ClickHouse CDC architecture.
CREATE TABLE replication_checkpoints (
  consumer_name TEXT PRIMARY KEY,
  last_lsn TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE PUBLICATION opentrade_ch_sync FOR TABLE fills, equity_snapshots;
