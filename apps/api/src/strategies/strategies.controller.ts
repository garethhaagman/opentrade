import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";
import type { StrategyId } from "@opentrade/types";
import { RequirePermission } from "../common/decorators/require-permission.decorator.js";
import { buildPaginationMeta, PaginatedResult } from "../common/dto/paginated-result.js";
import type { PaginationQueryDto } from "../common/dto/pagination-query.dto.js";
import { type CreateStrategyRequestDto, StrategyDto } from "./dto/strategy.dto.js";
import { StrategiesService } from "./strategies.service.js";

/**
 * Thin: validate -> call service.ts -> return. No business logic here.
 * Reference shape for every other resource controller in this app, see
 * .claude/skills/api-design/SKILL.md's "Adding a new resource, checklist".
 */
@ApiTags("strategies")
@Controller("v1/strategies")
export class StrategiesController {
  constructor(private readonly strategiesService: StrategiesService) {}

  @Get()
  @RequirePermission("read", "Strategy")
  @ApiOperation({ summary: "List strategies" })
  @ApiOkResponse({ type: [StrategyDto] })
  async list(@Query() query: PaginationQueryDto): Promise<PaginatedResult<StrategyDto>> {
    const page = query.page ?? 1;
    const perPage = query.per_page ?? 20;
    const { items, total } = await this.strategiesService.list(page, perPage);
    return new PaginatedResult(items, buildPaginationMeta(page, perPage, total));
  }

  @Get(":id")
  @RequirePermission("read", "Strategy")
  @ApiOperation({ summary: "Get a strategy by id" })
  @ApiParam({ name: "id", example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  @ApiOkResponse({ type: StrategyDto })
  async getById(@Param("id") id: string): Promise<StrategyDto> {
    return this.strategiesService.getById(id as StrategyId);
  }

  @Post()
  @RequirePermission("create", "Strategy")
  @ApiOperation({ summary: "Create a strategy" })
  @ApiCreatedResponse({ type: StrategyDto })
  async create(@Body() body: CreateStrategyRequestDto): Promise<StrategyDto> {
    return this.strategiesService.create({
      name: body.name,
      description: body.description ?? null,
      entryPoint: body.entry_point,
      parameters: body.parameters ?? {},
    });
  }
}
