import { Controller, Get, Query } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { DeploymentId, StrategyId } from "@opentrade/types";
import { RequirePermission } from "../common/decorators/require-permission.decorator.js";
import { TradeListItemDto, TradeListQueryDto } from "./dto/trade.dto.js";
import { TradesService } from "./trades.service.js";

@ApiTags("trades")
@Controller("v1/trades")
export class TradesController {
  constructor(private readonly tradesService: TradesService) {}

  @Get()
  @RequirePermission("read", "Trade")
  @ApiOperation({ summary: "List trades, attributed to their owning strategy" })
  @ApiOkResponse({ type: [TradeListItemDto] })
  async list(@Query() query: TradeListQueryDto): Promise<TradeListItemDto[]> {
    const strategyId = query["filter[strategy_id]"];
    const deploymentId = query["filter[deployment_id]"];
    const symbol = query["filter[symbol]"];
    const start = query["filter[start]"];
    const end = query["filter[end]"];

    return this.tradesService.list({
      ...(strategyId ? { strategyId: strategyId as StrategyId } : {}),
      ...(deploymentId ? { deploymentId: deploymentId as DeploymentId } : {}),
      ...(symbol ? { symbol } : {}),
      ...(start ? { start } : {}),
      ...(end ? { end } : {}),
      ...(query.cursor ? { cursor: query.cursor } : {}),
      perPage: query.per_page ?? 50,
    });
  }
}
