import { Pool, type PoolClient } from "pg";

const SERIALIZATION_FAILURE = "40001";
const MAX_TX_RETRIES = 3;

/**
 * Single pool per process. apps/api and apps/worker each construct one Database
 * from DATABASE_URL at startup; repositories receive a client/tx, never the pool
 * directly, so retry logic in tx() stays in one place.
 */
export class Database {
  private readonly pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
  }

  async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    const result = await this.pool.query(sql, params);
    return result.rows as T[];
  }

  /** Runs `fn` in a transaction, retrying on serialization failure (40001) up to MAX_TX_RETRIES. */
  async tx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    for (let attempt = 1; attempt <= MAX_TX_RETRIES; attempt += 1) {
      const client = await this.pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK");
        const isSerializationFailure =
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          err.code === SERIALIZATION_FAILURE;
        if (!isSerializationFailure || attempt === MAX_TX_RETRIES) {
          throw err;
        }
      } finally {
        client.release();
      }
    }
    throw new Error("unreachable: tx retry loop exhausted without returning or throwing");
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
