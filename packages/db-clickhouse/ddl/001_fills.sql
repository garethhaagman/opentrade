-- strategy_id is denormalized here by the WAL consumer at write time
-- (apps/worker resolves deployment_id -> strategy_id from an in-memory cache
-- backed by Postgres `deployments`), not via a ClickHouse dictionary, so this
-- stays a pure sink with a single sync mechanism (CDC from Postgres).
CREATE TABLE IF NOT EXISTS fills
(
    id String,
    order_id String,
    deployment_id String,
    strategy_id String,
    symbol String,
    side Enum8('buy' = 1, 'sell' = 2),
    quantity Int32,
    price Float64,
    fee Float64,
    expected_price Nullable(Float64),
    slippage_bps Nullable(Float64),
    executed_at DateTime64(3),
    ts_date Date MATERIALIZED toDate(executed_at)
)
ENGINE = MergeTree
ORDER BY (strategy_id, executed_at);
