import type { DeploymentId, Fill, FillId, OrderId, StrategyId } from "@opentrade/types";
import type { Database } from "../database.js";

interface FillRow {
  created_at: Date;
  deployment_id: string;
  executed_at: Date;
  expected_price: string | null;
  fee: string;
  id: string;
  order_id: string;
  price: string;
  quantity: number;
  side: Fill["side"];
  symbol: string;
}

function toFill(row: FillRow): Fill {
  return {
    id: row.id as FillId,
    order_id: row.order_id as OrderId,
    deployment_id: row.deployment_id as DeploymentId,
    symbol: row.symbol,
    side: row.side,
    quantity: row.quantity,
    price: row.price,
    fee: row.fee,
    expected_price: row.expected_price,
    executed_at: row.executed_at.toISOString(),
    created_at: row.created_at.toISOString(),
  };
}

export interface TradeRow extends FillRow {
  strategy_id: string;
  strategy_name: string;
}

export function createFillsRepository(db: Database) {
  return {
    async listForDeployment(deploymentId: DeploymentId): Promise<Fill[]> {
      const rows = await db.query<FillRow>(
        "SELECT * FROM fills WHERE deployment_id = $1 ORDER BY executed_at DESC",
        [deploymentId]
      );
      return rows.map(toFill);
    },

    async create(input: {
      id: FillId;
      orderId: OrderId;
      deploymentId: DeploymentId;
      symbol: string;
      side: Fill["side"];
      quantity: number;
      price: string;
      fee: string;
      expectedPrice: string | null;
      executedAt: string;
    }): Promise<Fill> {
      const [row] = await db.query<FillRow>(
        `INSERT INTO fills (id, order_id, deployment_id, symbol, side, quantity, price, fee, expected_price, executed_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          input.id,
          input.orderId,
          input.deploymentId,
          input.symbol,
          input.side,
          input.quantity,
          input.price,
          input.fee,
          input.expectedPrice,
          input.executedAt,
        ]
      );
      if (!row) {
        throw new Error("insert returned no row");
      }
      return toFill(row);
    },

    /**
     * Joins through deployment -> strategy for attribution (fills never store
     * strategy_id directly, per the dashboard's trade-attribution decision).
     */
    listTrades(filter: {
      strategyId?: StrategyId;
      deploymentId?: DeploymentId;
      symbol?: string;
      start?: string;
      end?: string;
      cursor?: string;
      perPage: number;
    }): Promise<TradeRow[]> {
      const conditions: string[] = [];
      const params: unknown[] = [];

      if (filter.strategyId) {
        params.push(filter.strategyId);
        conditions.push(`d.strategy_id = $${params.length}`);
      }
      if (filter.deploymentId) {
        params.push(filter.deploymentId);
        conditions.push(`f.deployment_id = $${params.length}`);
      }
      if (filter.symbol) {
        params.push(filter.symbol);
        conditions.push(`f.symbol = $${params.length}`);
      }
      if (filter.start) {
        params.push(filter.start);
        conditions.push(`f.executed_at >= $${params.length}`);
      }
      if (filter.end) {
        params.push(filter.end);
        conditions.push(`f.executed_at <= $${params.length}`);
      }
      if (filter.cursor) {
        params.push(filter.cursor);
        conditions.push(`f.id < $${params.length}`);
      }

      params.push(filter.perPage);
      const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      return db.query<TradeRow>(
        `SELECT f.*, d.strategy_id, s.name AS strategy_name
         FROM fills f
         JOIN deployments d ON f.deployment_id = d.id
         JOIN strategies s ON d.strategy_id = s.id
         ${where}
         ORDER BY f.executed_at DESC, f.id DESC
         LIMIT $${params.length}`,
        params
      );
    },
  };
}

export type FillsRepository = ReturnType<typeof createFillsRepository>;
