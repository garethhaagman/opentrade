CREATE TABLE IF NOT EXISTS equity_snapshots
(
    id String,
    deployment_id String,
    strategy_id String,
    equity Float64,
    unrealized_pnl Float64,
    realized_pnl Float64,
    ts DateTime64(3),
    ts_date Date MATERIALIZED toDate(ts)
)
ENGINE = MergeTree
ORDER BY (strategy_id, ts);
