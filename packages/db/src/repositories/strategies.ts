import type { Strategy, StrategyId } from "@opentrade/types";
import type { Database } from "../database.js";

interface StrategyRow {
  created_at: Date;
  description: string | null;
  entry_point: string;
  id: string;
  name: string;
  parameters: Record<string, unknown>;
  status: Strategy["status"];
  updated_at: Date;
}

function toStrategy(row: StrategyRow): Strategy {
  return {
    id: row.id as StrategyId,
    name: row.name,
    description: row.description,
    status: row.status,
    entry_point: row.entry_point,
    parameters: row.parameters,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

export function createStrategiesRepository(db: Database) {
  return {
    async list(params: { page: number; perPage: number }): Promise<{
      items: Strategy[];
      total: number;
    }> {
      const offset = (params.page - 1) * params.perPage;
      const items = await db.query<StrategyRow>(
        "SELECT * FROM strategies ORDER BY created_at DESC LIMIT $1 OFFSET $2",
        [params.perPage, offset]
      );
      const countRows = await db.query<{ count: string }>("SELECT count(*) FROM strategies");
      const total = countRows[0] ? Number(countRows[0].count) : 0;
      return { items: items.map(toStrategy), total };
    },

    async findById(id: StrategyId): Promise<Strategy | null> {
      const [row] = await db.query<StrategyRow>("SELECT * FROM strategies WHERE id = $1", [id]);
      return row ? toStrategy(row) : null;
    },

    async create(input: {
      id: StrategyId;
      name: string;
      description: string | null;
      entryPoint: string;
      parameters: Record<string, unknown>;
    }): Promise<Strategy> {
      const [row] = await db.query<StrategyRow>(
        `INSERT INTO strategies (id, name, description, status, entry_point, parameters)
         VALUES ($1, $2, $3, 'draft', $4, $5)
         RETURNING *`,
        [input.id, input.name, input.description, input.entryPoint, input.parameters]
      );
      if (!row) {
        throw new Error("insert returned no row");
      }
      return toStrategy(row);
    },
  };
}

export type StrategiesRepository = ReturnType<typeof createStrategiesRepository>;
