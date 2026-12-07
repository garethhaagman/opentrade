import type { Deployment, DeploymentId, StrategyId } from "@opentrade/types";
import type { Database } from "../database.js";

interface DeploymentRow {
  broker_account_id: string;
  created_at: Date;
  current_equity: string;
  environment: Deployment["environment"];
  id: string;
  status: Deployment["status"];
  strategy_id: string;
  unrealized_pnl: string;
  updated_at: Date;
}

function toDeployment(row: DeploymentRow): Deployment {
  return {
    id: row.id as DeploymentId,
    strategy_id: row.strategy_id as StrategyId,
    environment: row.environment,
    status: row.status,
    broker_account_id: row.broker_account_id,
    current_equity: row.current_equity,
    unrealized_pnl: row.unrealized_pnl,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

export function createDeploymentsRepository(db: Database) {
  return {
    async list(environment?: Deployment["environment"]): Promise<Deployment[]> {
      const rows = environment
        ? await db.query<DeploymentRow>(
            "SELECT * FROM deployments WHERE environment = $1 ORDER BY created_at DESC",
            [environment]
          )
        : await db.query<DeploymentRow>("SELECT * FROM deployments ORDER BY created_at DESC");
      return rows.map(toDeployment);
    },

    async findById(id: DeploymentId): Promise<Deployment | null> {
      const [row] = await db.query<DeploymentRow>("SELECT * FROM deployments WHERE id = $1", [id]);
      return row ? toDeployment(row) : null;
    },

    async create(input: {
      id: DeploymentId;
      strategyId: StrategyId;
      environment: Deployment["environment"];
      brokerAccountId: string;
      currentEquity: string;
    }): Promise<Deployment> {
      const [row] = await db.query<DeploymentRow>(
        `INSERT INTO deployments (id, strategy_id, environment, status, broker_account_id, current_equity, unrealized_pnl)
         VALUES ($1, $2, $3, 'active', $4, $5, 0)
         RETURNING *`,
        [input.id, input.strategyId, input.environment, input.brokerAccountId, input.currentEquity]
      );
      if (!row) {
        throw new Error("insert returned no row");
      }
      return toDeployment(row);
    },

    async updateStatus(id: DeploymentId, status: Deployment["status"]): Promise<Deployment | null> {
      const [row] = await db.query<DeploymentRow>(
        "UPDATE deployments SET status = $2, updated_at = now() WHERE id = $1 RETURNING *",
        [id, status]
      );
      return row ? toDeployment(row) : null;
    },

    async updateEnvironment(
      id: DeploymentId,
      environment: Deployment["environment"]
    ): Promise<Deployment | null> {
      const [row] = await db.query<DeploymentRow>(
        "UPDATE deployments SET environment = $2, updated_at = now() WHERE id = $1 RETURNING *",
        [id, environment]
      );
      return row ? toDeployment(row) : null;
    },
  };
}

export type DeploymentsRepository = ReturnType<typeof createDeploymentsRepository>;
