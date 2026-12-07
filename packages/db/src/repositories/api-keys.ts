import type { ApiKey, ApiKeyId, ApiKeyScope } from "@opentrade/types";
import type { Database } from "../database.js";

interface ApiKeyRow {
  created_at: Date;
  id: string;
  last_used_at: Date | null;
  name: string;
  revoked_at: Date | null;
  scopes: ApiKeyScope[];
  secret_hash: string;
}

function toApiKey(row: ApiKeyRow): ApiKey {
  return {
    id: row.id as ApiKeyId,
    name: row.name,
    scopes: row.scopes,
    last_used_at: row.last_used_at ? row.last_used_at.toISOString() : null,
    created_at: row.created_at.toISOString(),
    revoked_at: row.revoked_at ? row.revoked_at.toISOString() : null,
  };
}

export function createApiKeysRepository(db: Database) {
  return {
    async list(): Promise<ApiKey[]> {
      const rows = await db.query<ApiKeyRow>("SELECT * FROM api_keys ORDER BY created_at DESC");
      return rows.map(toApiKey);
    },

    async findById(id: ApiKeyId): Promise<ApiKey | null> {
      const [row] = await db.query<ApiKeyRow>("SELECT * FROM api_keys WHERE id = $1", [id]);
      return row ? toApiKey(row) : null;
    },

    async findBySecretHash(secretHash: string): Promise<ApiKey | null> {
      const [row] = await db.query<ApiKeyRow>("SELECT * FROM api_keys WHERE secret_hash = $1", [
        secretHash,
      ]);
      return row ? toApiKey(row) : null;
    },

    async create(input: {
      id: ApiKeyId;
      name: string;
      scopes: ApiKeyScope[];
      secretHash: string;
    }): Promise<ApiKey> {
      const [row] = await db.query<ApiKeyRow>(
        `INSERT INTO api_keys (id, name, secret_hash, scopes)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [input.id, input.name, input.secretHash, input.scopes]
      );
      if (!row) {
        throw new Error("insert returned no row");
      }
      return toApiKey(row);
    },

    async revoke(id: ApiKeyId): Promise<ApiKey | null> {
      const [row] = await db.query<ApiKeyRow>(
        "UPDATE api_keys SET revoked_at = now() WHERE id = $1 RETURNING *",
        [id]
      );
      return row ? toApiKey(row) : null;
    },
  };
}

export type ApiKeysRepository = ReturnType<typeof createApiKeysRepository>;
