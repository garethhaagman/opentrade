import { Injectable } from "@nestjs/common";
import type { ApiKey, ApiKeyId, ApiKeyScope, CreatedApiKey } from "@opentrade/types";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";

/** Mocked in-memory store; real implementation stores only a hash, never the secret. */
@Injectable()
export class ApiKeysService {
  private readonly keys = new Map<string, ApiKey>();

  async list(): Promise<ApiKey[]> {
    return [...this.keys.values()];
  }

  async create(input: { name: string; scopes: ApiKeyScope[] }): Promise<CreatedApiKey> {
    const id = `key_${crypto.randomUUID().replace(/-/gu, "")}` as ApiKeyId;
    const secret = `ot_sk_scoped_${crypto.randomUUID().replace(/-/gu, "")}`;
    const key: ApiKey = {
      id,
      name: input.name,
      scopes: input.scopes,
      last_used_at: null,
      created_at: new Date().toISOString(),
      revoked_at: null,
    };
    this.keys.set(id, key);
    return { ...key, secret };
  }

  async revoke(id: ApiKeyId): Promise<ApiKey> {
    const key = this.keys.get(id);
    if (!key) {
      throw new ResourceNotFoundException(`No API key found with id ${id}.`);
    }
    const revoked: ApiKey = { ...key, revoked_at: new Date().toISOString() };
    this.keys.set(id, revoked);
    return revoked;
  }
}
