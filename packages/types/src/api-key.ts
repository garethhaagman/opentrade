export type ApiKeyId = `key_${string}`;

export type ApiKeyScope =
  | "market_data:read"
  | "strategies:read"
  | "strategies:write"
  | "backtests:read"
  | "backtests:write"
  | "deployments:read"
  | "deployments:write"
  | "orders:read"
  | "orders:write"
  | "orders:write:sandbox"
  | "account:read"
  | "account:write"
  | "datasets:read"
  | "datasets:write"
  | "admin";

export interface ApiKey {
  created_at: string;
  id: ApiKeyId;
  last_used_at: string | null;
  name: string;
  revoked_at: string | null;
  scopes: ApiKeyScope[];
}

/** Only returned once, at creation time. Never retrievable again. */
export interface CreatedApiKey extends ApiKey {
  secret: string;
}

export interface CreateApiKeyRequest {
  name: string;
  scopes: ApiKeyScope[];
}
