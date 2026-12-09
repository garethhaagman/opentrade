import type { DeploymentId } from "./deployment.js";
import type { FillId } from "./fill.js";
import type { OrderId, OrderSide } from "./order.js";
import type { CursorQuery } from "./pagination.js";
import type { StrategyId } from "./strategy.js";

/** Flattened fill, joined through deployment -> strategy for attribution. */
export interface TradeListItem {
  deployment_id: DeploymentId;
  executed_at: string;
  expected_price: string | null;
  fee: string;
  id: FillId;
  order_id: OrderId;
  price: string;
  quantity: number;
  side: OrderSide;
  slippage_bps: number | null;
  strategy_id: StrategyId;
  strategy_name: string;
  symbol: string;
}

export interface TradeListQuery extends CursorQuery {
  "filter[deployment_id]"?: DeploymentId;
  "filter[end]"?: string;
  "filter[start]"?: string;
  "filter[strategy_id]"?: StrategyId;
  "filter[symbol]"?: string;
}
