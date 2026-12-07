import type { DeploymentId, Order, OrderId } from "@opentrade/types";
import type { Database } from "../database.js";

interface OrderRow {
  average_fill_price: string | null;
  client_order_id: string;
  created_at: Date;
  deployment_id: string;
  filled_quantity: number;
  id: string;
  limit_price: string | null;
  quantity: number;
  side: Order["side"];
  status: Order["status"];
  symbol: string;
  type: Order["type"];
  updated_at: Date;
}

function toOrder(row: OrderRow): Order {
  return {
    id: row.id as OrderId,
    deployment_id: row.deployment_id as DeploymentId,
    symbol: row.symbol,
    side: row.side,
    type: row.type,
    quantity: row.quantity,
    limit_price: row.limit_price,
    filled_quantity: row.filled_quantity,
    average_fill_price: row.average_fill_price,
    status: row.status,
    client_order_id: row.client_order_id,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

export function createOrdersRepository(db: Database) {
  return {
    async listForDeployment(deploymentId: DeploymentId): Promise<Order[]> {
      const rows = await db.query<OrderRow>(
        "SELECT * FROM orders WHERE deployment_id = $1 ORDER BY created_at DESC",
        [deploymentId]
      );
      return rows.map(toOrder);
    },

    async listByStatus(statuses: Order["status"][]): Promise<Order[]> {
      const rows = await db.query<OrderRow>("SELECT * FROM orders WHERE status = ANY($1)", [
        statuses,
      ]);
      return rows.map(toOrder);
    },

    async findById(id: OrderId): Promise<Order | null> {
      const [row] = await db.query<OrderRow>("SELECT * FROM orders WHERE id = $1", [id]);
      return row ? toOrder(row) : null;
    },

    async findByClientOrderId(clientOrderId: string): Promise<Order | null> {
      const [row] = await db.query<OrderRow>("SELECT * FROM orders WHERE client_order_id = $1", [
        clientOrderId,
      ]);
      return row ? toOrder(row) : null;
    },

    async create(input: {
      id: OrderId;
      deploymentId: DeploymentId;
      symbol: string;
      side: Order["side"];
      type: Order["type"];
      quantity: number;
      limitPrice: string | null;
      clientOrderId: string;
    }): Promise<Order> {
      const [row] = await db.query<OrderRow>(
        `INSERT INTO orders (id, deployment_id, symbol, side, type, quantity, limit_price, status, client_order_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', $8)
         RETURNING *`,
        [
          input.id,
          input.deploymentId,
          input.symbol,
          input.side,
          input.type,
          input.quantity,
          input.limitPrice,
          input.clientOrderId,
        ]
      );
      if (!row) {
        throw new Error("insert returned no row");
      }
      return toOrder(row);
    },

    async updateStatus(
      id: OrderId,
      input: {
        status: Order["status"];
        filledQuantity?: number;
        averageFillPrice?: string | null;
      }
    ): Promise<Order | null> {
      const [row] = await db.query<OrderRow>(
        `UPDATE orders
         SET status = $2,
             filled_quantity = COALESCE($3, filled_quantity),
             average_fill_price = COALESCE($4, average_fill_price),
             updated_at = now()
         WHERE id = $1
         RETURNING *`,
        [id, input.status, input.filledQuantity ?? null, input.averageFillPrice ?? null]
      );
      return row ? toOrder(row) : null;
    },
  };
}

export type OrdersRepository = ReturnType<typeof createOrdersRepository>;
