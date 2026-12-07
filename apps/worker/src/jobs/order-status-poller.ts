import type { BrokerAdapter } from "@opentrade/brokers";
import { createEventsRepository, createOrdersRepository, type Database } from "@opentrade/db";
import type { ApiEventType, Order } from "@opentrade/types";

const TERMINAL_STATUS_EVENTS: Partial<Record<Order["status"], ApiEventType>> = {
  filled: "order.filled",
  rejected: "order.rejected",
  cancelled: "order.cancelled",
};

/**
 * Lighter-weight jobs not modeled as Temporal workflows claim rows from a
 * Postgres `SKIP LOCKED` queue table, per plan/system_architecture/overview.md
 * and plan/trading/order-lifecycle.md. This one polls non-terminal orders by
 * their broker client order id (never re-submits, only reads status) and
 * writes the matching `order.*` outbox event in the same update as the
 * status change, so an event exists if and only if the status actually
 * changed.
 */
export async function runOrderStatusPoller(db: Database, broker: BrokerAdapter): Promise<void> {
  const orders = createOrdersRepository(db);
  const events = createEventsRepository(db);

  const pending = await orders.listByStatus(["pending", "submitted", "partially_filled"]);
  await Promise.all(pending.map((order) => reconcileOrder(order, broker, orders, events)));
}

async function reconcileOrder(
  order: Order,
  broker: BrokerAdapter,
  orders: ReturnType<typeof createOrdersRepository>,
  events: ReturnType<typeof createEventsRepository>
): Promise<void> {
  const state = await broker.getOrderStatus(order.client_order_id);
  if (state.status === order.status) {
    return;
  }

  const updated = await orders.updateStatus(order.id, {
    status: state.status,
    filledQuantity: state.filledQuantity,
    averageFillPrice: state.averageFillPrice,
  });
  if (!updated) {
    return;
  }

  const eventType = TERMINAL_STATUS_EVENTS[updated.status];
  if (eventType) {
    await events.record({
      id: `evt_${crypto.randomUUID().replace(/-/gu, "")}`,
      type: eventType,
      data: updated,
    });
  }
}
