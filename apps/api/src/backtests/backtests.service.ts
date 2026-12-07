import { Inject, Injectable } from "@nestjs/common";
import type { BacktestsRepository } from "@opentrade/db";
import type { Backtest, BacktestId, Deployment, StrategyId } from "@opentrade/types";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";
import { DeploymentsService } from "../deployments/deployments.service.js";
import { BACKTESTS_REPOSITORY } from "./backtests.tokens.js";

/**
 * Real implementation persists to `backtests`; starting the Temporal workflow
 * that actually runs the backtest in apps/quant (see
 * plan/data/etl-pipeline-design.md, plan/backtesting/fill-simulation.md) is
 * out of scope here: the workflow owns writing `status`/`final_equity` etc.
 * back via apps/quant's repository, not this service.
 */
@Injectable()
export class BacktestsService {
  constructor(
    @Inject(BACKTESTS_REPOSITORY) private readonly repository: BacktestsRepository,
    private readonly deploymentsService: DeploymentsService
  ) {}

  async listForStrategy(strategyId: StrategyId): Promise<Backtest[]> {
    return this.repository.listForStrategy(strategyId);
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
    return this.repository.create({ id, strategyId, ...input });
  }

  async getById(id: BacktestId): Promise<Backtest> {
    const backtest = await this.repository.findById(id);
    if (!backtest) {
      throw new ResourceNotFoundException(`No backtest found with id ${id}.`);
    }
    return backtest;
  }

  /** Promotes a completed backtest's strategy into a sandbox Deployment. See backtesting/research-to-live.md. */
  async promote(id: BacktestId): Promise<Deployment> {
    const backtest = await this.getById(id);
    return this.deploymentsService.create({
      strategyId: backtest.strategy_id,
      environment: "sandbox",
      brokerAccountId: "acct_sandbox_mock",
      currentEquity: backtest.initial_capital,
    });
  }
}
