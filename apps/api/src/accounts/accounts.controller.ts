import { Body, Controller, Delete, Get, Param, Post } from "@nestjs/common";
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";
import type { AccountId } from "@opentrade/types";
import { RequirePermission } from "../common/decorators/require-permission.decorator.js";
import { AccountsService } from "./accounts.service.js";
import { AccountDto, type LinkAccountRequestDto } from "./dto/account.dto.js";

@ApiTags("accounts")
@Controller("v1/accounts")
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  @RequirePermission("read", "Account")
  @ApiOperation({ summary: "List linked broker accounts" })
  @ApiOkResponse({ type: [AccountDto] })
  async list(): Promise<AccountDto[]> {
    return this.accountsService.list();
  }

  @Post()
  @RequirePermission("create", "Account")
  @ApiOperation({ summary: "Link a broker account" })
  @ApiCreatedResponse({ type: AccountDto })
  async link(@Body() body: LinkAccountRequestDto): Promise<AccountDto> {
    return this.accountsService.link({
      broker: body.broker,
      environment: body.environment,
      credentials: body.credentials,
    });
  }

  @Delete(":id")
  @RequirePermission("delete", "Account")
  @ApiOperation({ summary: "Unlink a broker account" })
  @ApiParam({ name: "id", example: "acct_01jd5x3p1i6y1t5p0u7w9x2z4b" })
  @ApiOkResponse({ schema: { example: { success: true, data: null, error: null, meta: {} } } })
  async unlink(@Param("id") id: string): Promise<null> {
    await this.accountsService.unlink(id as AccountId);
    return null;
  }
}
