CREATE TABLE fills (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders (id),
  deployment_id TEXT NOT NULL REFERENCES deployments (id),
  symbol TEXT NOT NULL,
  side TEXT NOT NULL CHECK (side IN ('buy', 'sell')),
  quantity INTEGER NOT NULL,
  price NUMERIC(18, 4) NOT NULL,
  fee NUMERIC(18, 4) NOT NULL DEFAULT 0,
  expected_price NUMERIC(18, 4),
  executed_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX fills_deployment_id_executed_at_idx ON fills (deployment_id, executed_at DESC);
CREATE INDEX fills_order_id_idx ON fills (order_id);
CREATE INDEX fills_symbol_idx ON fills (symbol);

ALTER TABLE fills REPLICA IDENTITY DEFAULT;

CREATE TABLE equity_snapshots (
  id TEXT PRIMARY KEY,
  deployment_id TEXT NOT NULL REFERENCES deployments (id),
  equity NUMERIC(18, 2) NOT NULL,
  unrealized_pnl NUMERIC(18, 2) NOT NULL DEFAULT 0,
  realized_pnl NUMERIC(18, 2) NOT NULL DEFAULT 0,
  ts TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX equity_snapshots_deployment_id_ts_idx ON equity_snapshots (deployment_id, ts DESC);

ALTER TABLE equity_snapshots REPLICA IDENTITY DEFAULT;
