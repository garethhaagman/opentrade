CREATE TABLE IF NOT EXISTS pnl_by_strategy_daily
(
    strategy_id String,
    bucket_start Date,
    equity AggregateFunction(argMax, Float64, DateTime64(3)),
    realized_pnl AggregateFunction(sum, Float64),
    unrealized_pnl AggregateFunction(argMax, Float64, DateTime64(3))
)
ENGINE = AggregatingMergeTree
ORDER BY (strategy_id, bucket_start);

CREATE MATERIALIZED VIEW IF NOT EXISTS pnl_by_strategy_daily_mv
TO pnl_by_strategy_daily
AS
SELECT
    strategy_id,
    toDate(ts) AS bucket_start,
    argMaxState(equity, ts) AS equity,
    sumState(realized_pnl) AS realized_pnl,
    argMaxState(unrealized_pnl, ts) AS unrealized_pnl
FROM equity_snapshots
GROUP BY strategy_id, bucket_start;
