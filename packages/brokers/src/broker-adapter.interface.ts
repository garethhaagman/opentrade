import type { Account, BrokerName, OrderSide, OrderStatus, OrderType } from "@opentrade/types";

/** Thrown by any BrokerAdapter for a broker-side rejection: bad quantity, insufficient funds, unknown order id. */
export class BrokerRejectedError extends Error {}

/**
 * One adapter per broker, used identically for sandbox and live (same shape,
 * different base URL/credentials). Strategy code and NestJS services never
 * call a broker SDK directly, only this interface. See
 * plan/trading/broker-selection.md's "Broker adapter architecture".
 */
export interface BrokerOrderRequest {
  clientOrderId: string;
  limitPrice: string | null;
  quantity: number;
  side: OrderSide;
  symbol: string;
  type: OrderType;
}

export interface BrokerOrderState {
  averageFillPrice: string | null;
  brokerOrderId: string;
  clientOrderId: string;
  filledQuantity: number;
  status: OrderStatus;
}

export interface BrokerPosition {
  averagePrice: string;
  quantity: number;
  symbol: string;
}

export interface BrokerAccountBalance {
  buyingPower: string;
  cashBalance: string;
}

export interface BrokerAdapter {
  readonly broker: BrokerName;

  cancelOrder: (brokerOrderId: string) => Promise<BrokerOrderState>;

  getAccountBalance: () => Promise<BrokerAccountBalance>;

  getOrderStatus: (brokerOrderId: string) => Promise<BrokerOrderState>;

  getPositions: () => Promise<BrokerPosition[]>;

  submitOrder: (request: BrokerOrderRequest) => Promise<BrokerOrderState>;
}

/** Maps a just-linked Account to the adapter that should handle its order flow. */
export type BrokerAdapterFactory = (
  account: Pick<Account, "broker" | "environment">
) => BrokerAdapter;
