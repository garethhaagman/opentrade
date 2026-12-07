import type { BrokerName, OrderStatus } from "@opentrade/types";
import {
  type BrokerAccountBalance,
  type BrokerAdapter,
  type BrokerOrderRequest,
  type BrokerOrderState,
  type BrokerPosition,
  BrokerRejectedError,
} from "./broker-adapter.interface.js";

const STARTING_CASH_BALANCE = "100000.00";

interface SandboxOrderRecord {
  averageFillPrice: string | null;
  clientOrderId: string;
  filledQuantity: number;
  limitPrice: string | null;
  quantity: number;
  status: OrderStatus;
  symbol: string;
}

function toState(brokerOrderId: string, record: SandboxOrderRecord): BrokerOrderState {
  return {
    averageFillPrice: record.averageFillPrice,
    brokerOrderId,
    clientOrderId: record.clientOrderId,
    filledQuantity: record.filledQuantity,
    status: record.status,
  };
}

/**
 * The only broker currently wired up (per plan/trading/broker-selection.md,
 * no real vendor is chosen yet pending plan/compliance/broker-and-data-api-terms.md).
 * Simulates immediate fills at the limit price (or a flat mid price for market
 * orders) so the rest of the order lifecycle, persistence, and polling can be
 * exercised end to end. A real broker adapter replaces only this file, never
 * the BrokerAdapter interface its callers depend on. Methods return
 * Promise.resolve(...) rather than being declared async, since this
 * implementation has no actual I/O to await; a real adapter's methods would
 * be async for real.
 */
export class SandboxBrokerAdapter implements BrokerAdapter {
  readonly broker: BrokerName = "sandbox_broker";

  private readonly orders = new Map<string, SandboxOrderRecord>();
  private cashBalanceCents = Math.round(Number(STARTING_CASH_BALANCE) * 100);

  submitOrder = (request: BrokerOrderRequest): Promise<BrokerOrderState> => {
    if (request.quantity <= 0) {
      throw new BrokerRejectedError("Sandbox broker rejected order: quantity must be positive.");
    }

    const fillPrice = request.limitPrice ?? "100.00";
    const costCents = Math.round(Number(fillPrice) * request.quantity * 100);
    const signedCostCents = request.side === "buy" ? costCents : -costCents;
    if (request.side === "buy" && signedCostCents > this.cashBalanceCents) {
      throw new BrokerRejectedError("Sandbox broker rejected order: insufficient buying power.");
    }
    this.cashBalanceCents -= signedCostCents;

    const record: SandboxOrderRecord = {
      averageFillPrice: fillPrice,
      clientOrderId: request.clientOrderId,
      filledQuantity: request.quantity,
      limitPrice: request.limitPrice,
      quantity: request.quantity,
      status: "filled",
      symbol: request.symbol,
    };
    this.orders.set(request.clientOrderId, record);

    return Promise.resolve(toState(request.clientOrderId, record));
  };

  cancelOrder = (brokerOrderId: string): Promise<BrokerOrderState> => {
    const record = this.requireOrder(brokerOrderId);
    if (record.status === "filled") {
      throw new BrokerRejectedError(
        `Sandbox broker rejected cancel: order ${brokerOrderId} is already filled.`
      );
    }
    const updated: SandboxOrderRecord = { ...record, status: "cancelled" };
    this.orders.set(brokerOrderId, updated);
    return Promise.resolve(toState(brokerOrderId, updated));
  };

  getOrderStatus = (brokerOrderId: string): Promise<BrokerOrderState> => {
    const record = this.requireOrder(brokerOrderId);
    return Promise.resolve(toState(brokerOrderId, record));
  };

  getPositions = (): Promise<BrokerPosition[]> => {
    const bySymbol = new Map<string, BrokerPosition>();
    for (const record of this.orders.values()) {
      if (record.status !== "filled") {
        continue;
      }
      const existing = bySymbol.get(record.symbol);
      const quantity = (existing?.quantity ?? 0) + record.filledQuantity;
      bySymbol.set(record.symbol, {
        averagePrice: record.averageFillPrice ?? "0.00",
        quantity,
        symbol: record.symbol,
      });
    }
    return Promise.resolve([...bySymbol.values()]);
  };

  getAccountBalance = (): Promise<BrokerAccountBalance> => {
    const balance = (this.cashBalanceCents / 100).toFixed(2);
    return Promise.resolve({ buyingPower: balance, cashBalance: balance });
  };

  private requireOrder(brokerOrderId: string): SandboxOrderRecord {
    const record = this.orders.get(brokerOrderId);
    if (!record) {
      throw new BrokerRejectedError(`Sandbox broker has no order with id ${brokerOrderId}.`);
    }
    return record;
  }
}
