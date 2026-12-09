import type { Database } from "@opentrade/db";
import type { DeploymentId, StrategyId } from "@opentrade/types";

const REFRESH_INTERVAL_MS = 30_000;

interface DeploymentStrategyRow {
  id: string;
  strategy_id: string;
}

/**
 * Resolves deployment_id -> strategy_id so the CDC consumer can denormalize
 * strategy_id onto ClickHouse rows at write time, without a ClickHouse
 * dictionary (which would be a second sync mechanism alongside CDC itself).
 */
export class DeploymentStrategyCache {
  private readonly db: Database;
  private map = new Map<DeploymentId, StrategyId>();
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(db: Database) {
    this.db = db;
  }

  async start(): Promise<void> {
    await this.refresh();
    this.timer = setInterval(() => {
      void this.refresh();
    }, REFRESH_INTERVAL_MS);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async refresh(): Promise<void> {
    const rows = await this.db.query<DeploymentStrategyRow>(
      "SELECT id, strategy_id FROM deployments"
    );
    this.map = new Map(rows.map((row) => [row.id as DeploymentId, row.strategy_id as StrategyId]));
  }

  /** Falls back to a direct lookup on cache miss (e.g. a deployment created after the last refresh). */
  async resolve(deploymentId: DeploymentId): Promise<StrategyId | null> {
    const cached = this.map.get(deploymentId);
    if (cached) {
      return cached;
    }

    const [row] = await this.db.query<DeploymentStrategyRow>(
      "SELECT id, strategy_id FROM deployments WHERE id = $1",
      [deploymentId]
    );
    if (!row) {
      return null;
    }
    const strategyId = row.strategy_id as StrategyId;
    this.map.set(deploymentId, strategyId);
    return strategyId;
  }
}
