import { Inject, Injectable } from "@nestjs/common";
import type { FillsRepository, TradeRow } from "@opentrade/db";
import type { DeploymentId, FillId, OrderId, StrategyId, TradeListItem } from "@opentrade/types";
import { FILLS_REPOSITORY } from "./trades.tokens.js";

function toSlippageBps(price: string, expectedPrice: string | null): number | null {
  if (!expectedPrice) {
    return null;
  }
  const expected = Number(expectedPrice);
  if (expected === 0) {
    return null;
  }
  return ((Number(price) - expected) / expected) * 10_000;
}

function toTradeListItem(row: TradeRow): TradeListItem {
  return {
    id: row.id as FillId,
    order_id: row.order_id as OrderId,
    deployment_id: row.deployment_id as DeploymentId,
    strategy_id: row.strategy_id as StrategyId,
    strategy_name: row.strategy_name,
    symbol: row.symbol,
    side: row.side,
    quantity: row.quantity,
    price: row.price,
    fee: row.fee,
    expected_price: row.expected_price,
    slippage_bps: toSlippageBps(row.price, row.expected_price),
    executed_at: row.executed_at.toISOString(),
  };
}

/**
 * Trade list is always a pure Postgres join (fills -> deployments ->
 * strategies), never ClickHouse: this is a filterable, paginated row-level
 * query, not an aggregate, so it never needs the CDC-fed analytical store.
 */
@Injectable()
export class TradesService {
  constructor(@Inject(FILLS_REPOSITORY) private readonly repository: FillsRepository) {}

  async list(filter: {
    strategyId?: StrategyId;
    deploymentId?: DeploymentId;
    symbol?: string;
    start?: string;
    end?: string;
    cursor?: string;
    perPage?: number;
  }): Promise<TradeListItem[]> {
    const rows = await this.repository.listTrades({
      ...(filter.strategyId ? { strategyId: filter.strategyId } : {}),
      ...(filter.deploymentId ? { deploymentId: filter.deploymentId } : {}),
      ...(filter.symbol ? { symbol: filter.symbol } : {}),
      ...(filter.start ? { start: filter.start } : {}),
      ...(filter.end ? { end: filter.end } : {}),
      ...(filter.cursor ? { cursor: filter.cursor } : {}),
      perPage: filter.perPage ?? 50,
    });
    return rows.map(toTradeListItem);
  }
}
