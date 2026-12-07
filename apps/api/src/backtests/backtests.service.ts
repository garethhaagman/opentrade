import { Injectable } from "@nestjs/common";
import type { Backtest, BacktestId, Deployment, DeploymentId, StrategyId } from "@opentrade/types";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";

/**
 * Mocked in-memory store for scaffold purposes; real implementation persists
 * to the `backtests` table and starts a Temporal workflow in apps/quant
 * (see plan/data/etl-pipeline-design.md, plan/backtesting/fill-simulation.md).
 */
@Injectable()
export class BacktestsService {
  private readonly backtests = new Map<string, Backtest>();

  async listForStrategy(strategyId: StrategyId): Promise<Backtest[]> {
    return [...this.backtests.values()].filter((b) => b.strategy_id === strategyId);
  }

  async create(
    strategyId: StrategyId,
    input: {
      startDate: string;
      endDate: string;
      initialCapital: string;
    }
  ): Promise<Backtest> {
    const id = `bt_${crypto.randomUUID().replace(/-/gu, "")}` as BacktestId;
    const backtest: Backtest = {
      id,
      strategy_id: strategyId,
      status: "queued",
      start_date: input.startDate,
      end_date: input.endDate,
      initial_capital: input.initialCapital,
      final_equity: null,
      sharpe_ratio: null,
      deflated_sharpe_ratio: null,
      max_drawdown_pct: null,
      variants_tried: 1,
      created_at: new Date().toISOString(),
      completed_at: null,
    };
    this.backtests.set(id, backtest);
    return backtest;
  }

  async getById(id: BacktestId): Promise<Backtest> {
    const backtest = this.backtests.get(id);
    if (!backtest) {
      throw new ResourceNotFoundException(`No backtest found with id ${id}.`);
    }
    return backtest;
  }

  /** Promotes a completed backtest's strategy into a sandbox Deployment. See backtesting/research-to-live.md. */
  async promote(id: BacktestId): Promise<Deployment> {
    const backtest = await this.getById(id);
    const depId = `dep_${crypto.randomUUID().replace(/-/gu, "")}` as DeploymentId;
    return {
      id: depId,
      strategy_id: backtest.strategy_id,
      environment: "sandbox",
      status: "active",
      broker_account_id: "acct_sandbox_mock",
      current_equity: backtest.initial_capital,
      unrealized_pnl: "0.00",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }
}
