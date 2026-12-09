CREATE TABLE IF NOT EXISTS pnl_by_strategy_hourly
(
    strategy_id String,
    bucket_start DateTime,
    equity AggregateFunction(argMax, Float64, DateTime64(3)),
    realized_pnl AggregateFunction(sum, Float64),
    unrealized_pnl AggregateFunction(argMax, Float64, DateTime64(3))
)
ENGINE = AggregatingMergeTree
ORDER BY (strategy_id, bucket_start);

CREATE MATERIALIZED VIEW IF NOT EXISTS pnl_by_strategy_hourly_mv
TO pnl_by_strategy_hourly
AS
SELECT
    strategy_id,
    toStartOfHour(ts) AS bucket_start,
    argMaxState(equity, ts) AS equity,
    sumState(realized_pnl) AS realized_pnl,
    argMaxState(unrealized_pnl, ts) AS unrealized_pnl
FROM equity_snapshots
GROUP BY strategy_id, bucket_start;
