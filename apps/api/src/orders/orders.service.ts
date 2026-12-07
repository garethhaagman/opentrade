import { Injectable } from "@nestjs/common";
import type { DeploymentId, Order, OrderId } from "@opentrade/types";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";

/**
 * Mocked in-memory store. Real implementation writes the Order row and submits
 * to the (sandbox or live) broker API via the same code path backtest fill
 * simulation uses, see plan/trading/order-lifecycle.md and
 * plan/backtesting/fill-simulation.md.
 */
@Injectable()
export class OrdersService {
  private readonly orders = new Map<string, Order>();

  async listForDeployment(deploymentId: DeploymentId): Promise<Order[]> {
    return [...this.orders.values()]
      .filter((o) => o.deployment_id === deploymentId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async create(
    deploymentId: DeploymentId,
    input: {
      symbol: string;
      side: Order["side"];
      type: Order["type"];
      quantity: number;
      limitPrice: string | null;
      clientOrderId: string;
    }
  ): Promise<Order> {
    const id = `ord_${crypto.randomUUID().replace(/-/gu, "")}` as OrderId;
    const now = new Date().toISOString();
    const order: Order = {
      id,
      deployment_id: deploymentId,
      symbol: input.symbol,
      side: input.side,
      type: input.type,
      quantity: input.quantity,
      limit_price: input.limitPrice,
      filled_quantity: 0,
      average_fill_price: null,
      status: "pending",
      client_order_id: input.clientOrderId,
      created_at: now,
      updated_at: now,
    };
    this.orders.set(id, order);
    return order;
  }

  async getById(id: OrderId): Promise<Order> {
    const order = this.orders.get(id);
    if (!order) {
      throw new ResourceNotFoundException(`No order found with id ${id}.`);
    }
    return order;
  }

  async cancel(id: OrderId): Promise<Order> {
    const order = await this.getById(id);
    const updated: Order = { ...order, status: "cancelled", updated_at: new Date().toISOString() };
    this.orders.set(id, updated);
    return updated;
  }
}
