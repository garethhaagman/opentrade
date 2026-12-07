import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";
import type { BacktestId, StrategyId } from "@opentrade/types";
import { RequirePermission } from "../common/decorators/require-permission.decorator.js";
import { DeploymentDto } from "../deployments/dto/deployment.dto.js";
import { BacktestsService } from "./backtests.service.js";
import {
  BacktestDto,
  type CreateBacktestRequestDto,
  type PromoteBacktestRequestDto,
} from "./dto/backtest.dto.js";

@ApiTags("backtests")
@Controller("v1")
export class BacktestsController {
  constructor(private readonly backtestsService: BacktestsService) {}

  @Get("strategies/:strategyId/backtests")
  @RequirePermission("read", "Backtest")
  @ApiOperation({ summary: "List backtest runs for a strategy" })
  @ApiParam({ name: "strategyId", example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  @ApiOkResponse({ type: [BacktestDto] })
  async list(@Param("strategyId") strategyId: string): Promise<BacktestDto[]> {
    return this.backtestsService.listForStrategy(strategyId as StrategyId);
  }

  @Post("strategies/:strategyId/backtests")
  @RequirePermission("create", "Backtest")
  @ApiOperation({ summary: "Start a backtest run for a strategy" })
  @ApiParam({ name: "strategyId", example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  @ApiCreatedResponse({ type: BacktestDto })
  async create(
    @Param("strategyId") strategyId: string,
    @Body() body: CreateBacktestRequestDto
  ): Promise<BacktestDto> {
    return this.backtestsService.create(strategyId as StrategyId, {
      startDate: body.start_date,
      endDate: body.end_date,
      initialCapital: body.initial_capital,
    });
  }

  @Get("backtests/:id")
  @RequirePermission("read", "Backtest")
  @ApiOperation({ summary: "Get a backtest run by id" })
  @ApiParam({ name: "id", example: "bt_01jd5x1m9g4w9r3n8s5u7v0x2z" })
  @ApiOkResponse({ type: BacktestDto })
  async getById(@Param("id") id: string): Promise<BacktestDto> {
    return this.backtestsService.getById(id as BacktestId);
  }

  @Post("backtests/:id/promote")
  @RequirePermission("create", "Deployment")
  @ApiOperation({ summary: "Promote a backtest result to a sandbox deployment" })
  @ApiParam({ name: "id", example: "bt_01jd5x1m9g4w9r3n8s5u7v0x2z" })
  @ApiCreatedResponse({ type: DeploymentDto })
  async promote(
    @Param("id") id: string,
    @Body() _body: PromoteBacktestRequestDto
  ): Promise<DeploymentDto> {
    return this.backtestsService.promote(id as BacktestId);
  }
}
