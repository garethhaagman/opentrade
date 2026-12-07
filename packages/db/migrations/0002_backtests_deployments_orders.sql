CREATE TABLE backtests (
  id TEXT PRIMARY KEY,
  strategy_id TEXT NOT NULL REFERENCES strategies (id),
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  initial_capital NUMERIC(18, 2) NOT NULL,
  final_equity NUMERIC(18, 2),
  sharpe_ratio DOUBLE PRECISION,
  deflated_sharpe_ratio DOUBLE PRECISION,
  max_drawdown_pct DOUBLE PRECISION,
  variants_tried INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE deployments (
  id TEXT PRIMARY KEY,
  strategy_id TEXT NOT NULL REFERENCES strategies (id),
  environment TEXT NOT NULL CHECK (environment IN ('sandbox', 'live')),
  status TEXT NOT NULL CHECK (status IN ('active', 'paused', 'stopped')),
  broker_account_id TEXT NOT NULL,
  current_equity NUMERIC(18, 2) NOT NULL DEFAULT 0,
  unrealized_pnl NUMERIC(18, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  deployment_id TEXT NOT NULL REFERENCES deployments (id),
  symbol TEXT NOT NULL,
  side TEXT NOT NULL CHECK (side IN ('buy', 'sell')),
  type TEXT NOT NULL CHECK (type IN ('market', 'limit')),
  quantity INTEGER NOT NULL,
  limit_price NUMERIC(18, 4),
  filled_quantity INTEGER NOT NULL DEFAULT 0,
  average_fill_price NUMERIC(18, 4),
  status TEXT NOT NULL CHECK (
    status IN ('pending', 'submitted', 'filled', 'partially_filled', 'rejected', 'cancelled')
  ),
  client_order_id TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE events (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  data JSONB NOT NULL,
  sequence BIGSERIAL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  relayed_at TIMESTAMPTZ
);

CREATE INDEX events_relayed_at_idx ON events (relayed_at) WHERE relayed_at IS NULL;

CREATE TABLE idempotency_keys (
  key TEXT NOT NULL,
  route TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('in_flight', 'completed')),
  response_body JSONB,
  response_status INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (key, route)
);
