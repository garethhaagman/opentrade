import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { type ClickHouseClient, createClickHouseClient } from "./client.js";

/**
 * Plain-SQL DDL runner for ClickHouse, mirroring packages/db/src/migrate.ts's
 * shape. Kept separate from that runner: ClickHouse is a different SQL
 * dialect (MergeTree engines, no transactions) and an internal analytical
 * sink only apps/api and apps/worker touch, not the cross-language Postgres
 * schema contract packages/db's runner serves.
 */
const DDL_DIR = path.join(import.meta.dirname, "..", "ddl");

/**
 * Statements within one DDL file, and files across the migration run, must
 * apply in order (a materialized view's target table must exist first; a
 * later migration may depend on an earlier one). Sequential awaits here are
 * a correctness requirement, not an oversight.
 */
async function applyFile(client: ClickHouseClient, file: string): Promise<void> {
  const sql = await readFile(path.join(DDL_DIR, file), "utf-8");
  console.log(`applying ${file}`);
  const statements = sql
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  await statements.reduce<Promise<void>>(
    (prev, statement) =>
      prev.then(async () => {
        await client.command({ query: statement });
      }),
    Promise.resolve()
  );

  await client.command({
    query: "INSERT INTO schema_migrations (filename) VALUES ({filename:String})",
    query_params: { filename: file },
  });
}

async function main(): Promise<void> {
  const url = process.env.CLICKHOUSE_URL;
  if (!url) {
    throw new Error("CLICKHOUSE_URL is required");
  }

  const client = createClickHouseClient(url);
  await client.command({
    query: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename String,
        applied_at DateTime DEFAULT now()
      ) ENGINE = MergeTree ORDER BY filename
    `,
  });

  const files = (await readdir(DDL_DIR)).filter((f) => f.endsWith(".sql")).sort();
  const appliedResult = await client.query({
    query: "SELECT filename FROM schema_migrations",
    format: "JSONEachRow",
  });
  const applied = await appliedResult.json<{ filename: string }>();
  const appliedSet = new Set(applied.map((r) => r.filename));
  const pending = files.filter((file) => !appliedSet.has(file));

  await pending.reduce((prev, file) => prev.then(() => applyFile(client, file)), Promise.resolve());

  await client.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
