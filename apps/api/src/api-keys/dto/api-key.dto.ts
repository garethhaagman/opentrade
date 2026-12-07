import { ApiProperty } from "@nestjs/swagger";
import type { ApiKey, ApiKeyScope, CreateApiKeyRequest, CreatedApiKey } from "@opentrade/types";
import { ArrayMinSize, IsArray, IsIn, IsString } from "class-validator";

const API_KEY_SCOPES: ApiKeyScope[] = [
  "market_data:read",
  "strategies:read",
  "strategies:write",
  "backtests:read",
  "backtests:write",
  "deployments:read",
  "deployments:write",
  "orders:read",
  "orders:write",
  "orders:write:sandbox",
  "account:read",
  "account:write",
  "datasets:read",
  "datasets:write",
  "admin",
];

export class ApiKeyDto implements ApiKey {
  @ApiProperty({ type: String, example: "key_01jd5x7v5m0c5x9t4y1a3b6d8f" })
  id!: ApiKey["id"];

  @ApiProperty({ example: "research-stack-readonly" })
  name!: string;

  @ApiProperty({
    enum: API_KEY_SCOPES,
    isArray: true,
    example: ["strategies:read", "orders:write:sandbox"],
  })
  scopes!: ApiKeyScope[];

  @ApiProperty({ nullable: true, type: String, example: "2026-01-14T18:00:00.000Z" })
  last_used_at!: string | null;

  @ApiProperty({ example: "2026-01-01T09:00:00.000Z" })
  created_at!: string;

  @ApiProperty({ nullable: true, type: String, example: null })
  revoked_at!: string | null;
}

export class CreatedApiKeyDto extends ApiKeyDto implements CreatedApiKey {
  @ApiProperty({
    example: "ot_sk_scoped_live_a1b2c3d4e5f6...",
    description: "Shown once. Not retrievable again; store it now.",
  })
  secret!: string;
}

export class CreateApiKeyRequestDto implements CreateApiKeyRequest {
  @ApiProperty({ example: "research-stack-readonly" })
  @IsString()
  name!: string;

  @ApiProperty({
    enum: API_KEY_SCOPES,
    isArray: true,
    example: ["strategies:read", "orders:write:sandbox"],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsIn(API_KEY_SCOPES, { each: true })
  scopes!: ApiKeyScope[];
}
