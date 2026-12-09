import type { DeploymentId } from "./deployment.js";
import type { OrderId, OrderSide } from "./order.js";

export type FillId = `fil_${string}`;

export interface Fill {
  created_at: string;
  deployment_id: DeploymentId;
  executed_at: string;
  expected_price: string | null;
  fee: string;
  id: FillId;
  order_id: OrderId;
  price: string;
  quantity: number;
  side: OrderSide;
  symbol: string;
}
