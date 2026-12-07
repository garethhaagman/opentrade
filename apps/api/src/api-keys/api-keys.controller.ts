import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";
import type { ApiKeyId } from "@opentrade/types";
import { RequirePermission } from "../common/decorators/require-permission.decorator.js";
import { ApiKeysService } from "./api-keys.service.js";
import { ApiKeyDto, type CreateApiKeyRequestDto, CreatedApiKeyDto } from "./dto/api-key.dto.js";

/** Issued/revoked only via an authenticated owner session. See plan/standards/auth.md. */
@ApiTags("api-keys")
@Controller("v1/api-keys")
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Get()
  @RequirePermission("manage", "ApiKey")
  @ApiOperation({ summary: "List API keys (secrets never included)" })
  @ApiOkResponse({ type: [ApiKeyDto] })
  async list(): Promise<ApiKeyDto[]> {
    return this.apiKeysService.list();
  }

  @Post()
  @RequirePermission("manage", "ApiKey")
  @ApiOperation({ summary: "Create a scoped API key; secret is shown once" })
  @ApiCreatedResponse({ type: CreatedApiKeyDto })
  async create(@Body() body: CreateApiKeyRequestDto): Promise<CreatedApiKeyDto> {
    return this.apiKeysService.create(body);
  }

  @Post(":id/revoke")
  @RequirePermission("manage", "ApiKey")
  @ApiOperation({ summary: "Revoke an API key" })
  @ApiParam({ name: "id", example: "key_01jd5x7v5m0c5x9t4y1a3b6d8f" })
  @ApiOkResponse({ type: ApiKeyDto })
  async revoke(@Param("id") id: string): Promise<ApiKeyDto> {
    return this.apiKeysService.revoke(id as ApiKeyId);
  }
}
