import { Inject, Injectable } from "@nestjs/common";
import type { BrokerAdapter } from "@opentrade/brokers";
import type { OrdersRepository } from "@opentrade/db";
import type { DeploymentId, Order, OrderId } from "@opentrade/types";
import { BROKER_ADAPTER } from "../brokers/brokers.tokens.js";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";
import { ORDERS_REPOSITORY } from "./orders.tokens.js";

/**
 * Persists the Order row the moment an intent is accepted, before the broker
 * call, so a timed-out/retried submit never becomes two live orders (see
 * plan/trading/order-lifecycle.md). The client order id doubles as the
 * broker's own client-order-id and the Idempotency-Key.
 */
@Injectable()
export class OrdersService {
  constructor(
    @Inject(ORDERS_REPOSITORY) private readonly repository: OrdersRepository,
    @Inject(BROKER_ADAPTER) private readonly broker: BrokerAdapter
  ) {}

  async listForDeployment(deploymentId: DeploymentId): Promise<Order[]> {
    return this.repository.listForDeployment(deploymentId);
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
    const existing = await this.repository.findByClientOrderId(input.clientOrderId);
    if (existing) {
      return existing;
    }

    const id = `ord_${crypto.randomUUID().replace(/-/gu, "")}` as OrderId;
    const pending = await this.repository.create({
      id,
      deploymentId,
      symbol: input.symbol,
      side: input.side,
      type: input.type,
      quantity: input.quantity,
      limitPrice: input.limitPrice,
      clientOrderId: input.clientOrderId,
    });

    const brokerState = await this.broker.submitOrder({
      clientOrderId: input.clientOrderId,
      limitPrice: input.limitPrice,
      quantity: input.quantity,
      side: input.side,
      symbol: input.symbol,
      type: input.type,
    });

    const updated = await this.repository.updateStatus(id, {
      status: brokerState.status,
      filledQuantity: brokerState.filledQuantity,
      averageFillPrice: brokerState.averageFillPrice,
    });
    return updated ?? pending;
  }

  async getById(id: OrderId): Promise<Order> {
    const order = await this.repository.findById(id);
    if (!order) {
      throw new ResourceNotFoundException(`No order found with id ${id}.`);
    }
    return order;
  }

  async cancel(id: OrderId): Promise<Order> {
    const order = await this.getById(id);
    const brokerState = await this.broker.cancelOrder(order.client_order_id);
    const updated = await this.repository.updateStatus(id, { status: brokerState.status });
    if (!updated) {
      throw new ResourceNotFoundException(`No order found with id ${id}.`);
    }
    return updated;
  }
}
