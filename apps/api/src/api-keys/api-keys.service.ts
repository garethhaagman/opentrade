import { createHash, randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { ApiKeysRepository } from "@opentrade/db";
import type { ApiKey, ApiKeyId, ApiKeyScope, CreatedApiKey } from "@opentrade/types";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";
import { API_KEYS_REPOSITORY } from "./api-keys.tokens.js";

function hashSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

/** Only a SHA-256 hash of the secret is ever persisted; the plaintext secret is returned once, at creation. */
@Injectable()
export class ApiKeysService {
  constructor(@Inject(API_KEYS_REPOSITORY) private readonly repository: ApiKeysRepository) {}

  async list(): Promise<ApiKey[]> {
    return this.repository.list();
  }

  async create(input: { name: string; scopes: ApiKeyScope[] }): Promise<CreatedApiKey> {
    const id = `key_${crypto.randomUUID().replace(/-/gu, "")}` as ApiKeyId;
    const secret = `ot_sk_${randomBytes(32).toString("hex")}`;
    const key = await this.repository.create({
      id,
      name: input.name,
      scopes: input.scopes,
      secretHash: hashSecret(secret),
    });
    return { ...key, secret };
  }

  async revoke(id: ApiKeyId): Promise<ApiKey> {
    const revoked = await this.repository.revoke(id);
    if (!revoked) {
      throw new ResourceNotFoundException(`No API key found with id ${id}.`);
    }
    return revoked;
  }
}
