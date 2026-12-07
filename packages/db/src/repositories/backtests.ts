import type { Backtest, BacktestId, StrategyId } from "@opentrade/types";
import type { Database } from "../database.js";

interface BacktestRow {
  completed_at: Date | null;
  created_at: Date;
  deflated_sharpe_ratio: number | null;
  end_date: Date;
  final_equity: string | null;
  id: string;
  initial_capital: string;
  max_drawdown_pct: number | null;
  sharpe_ratio: number | null;
  start_date: Date;
  status: Backtest["status"];
  strategy_id: string;
  variants_tried: number;
}

function toBacktest(row: BacktestRow): Backtest {
  return {
    id: row.id as BacktestId,
    strategy_id: row.strategy_id as StrategyId,
    status: row.status,
    start_date: row.start_date.toISOString().slice(0, 10),
    end_date: row.end_date.toISOString().slice(0, 10),
    initial_capital: row.initial_capital,
    final_equity: row.final_equity,
    sharpe_ratio: row.sharpe_ratio,
    deflated_sharpe_ratio: row.deflated_sharpe_ratio,
    max_drawdown_pct: row.max_drawdown_pct,
    variants_tried: row.variants_tried,
    created_at: row.created_at.toISOString(),
    completed_at: row.completed_at ? row.completed_at.toISOString() : null,
  };
}

export function createBacktestsRepository(db: Database) {
  return {
    async listForStrategy(strategyId: StrategyId): Promise<Backtest[]> {
      const rows = await db.query<BacktestRow>(
        "SELECT * FROM backtests WHERE strategy_id = $1 ORDER BY created_at DESC",
        [strategyId]
      );
      return rows.map(toBacktest);
    },

    async findById(id: BacktestId): Promise<Backtest | null> {
      const [row] = await db.query<BacktestRow>("SELECT * FROM backtests WHERE id = $1", [id]);
      return row ? toBacktest(row) : null;
    },

    async create(input: {
      id: BacktestId;
      strategyId: StrategyId;
      startDate: string;
      endDate: string;
      initialCapital: string;
    }): Promise<Backtest> {
      const [row] = await db.query<BacktestRow>(
        `INSERT INTO backtests (id, strategy_id, status, start_date, end_date, initial_capital)
         VALUES ($1, $2, 'queued', $3, $4, $5)
         RETURNING *`,
        [input.id, input.strategyId, input.startDate, input.endDate, input.initialCapital]
      );
      if (!row) {
        throw new Error("insert returned no row");
      }
      return toBacktest(row);
    },
  };
}

export type BacktestsRepository = ReturnType<typeof createBacktestsRepository>;
