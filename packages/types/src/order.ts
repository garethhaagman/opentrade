import type { DeploymentId } from "./deployment.js";

export type OrderId = `ord_${string}`;

export type OrderSide = "buy" | "sell";

export type OrderType = "market" | "limit";

export type OrderStatus =
  | "pending"
  | "submitted"
  | "filled"
  | "partially_filled"
  | "rejected"
  | "cancelled";

export interface Order {
  average_fill_price: string | null;
  client_order_id: string;
  created_at: string;
  deployment_id: DeploymentId;
  filled_quantity: number;
  id: OrderId;
  limit_price: string | null;
  quantity: number;
  side: OrderSide;
  status: OrderStatus;
  symbol: string;
  type: OrderType;
  updated_at: string;
}

export interface CreateOrderRequest {
  client_order_id: string;
  limit_price?: string;
  quantity: number;
  side: OrderSide;
  symbol: string;
  type: OrderType;
}
