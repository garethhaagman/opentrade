import { Controller, Get, Query } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { StrategyId } from "@opentrade/types";
import { RequirePermission } from "../common/decorators/require-permission.decorator.js";
import {
  MetricsSummaryDto,
  MetricsSummaryQueryDto,
  PnlTimeseriesPointDto,
  PnlTimeseriesQueryDto,
} from "./dto/metrics.dto.js";
import { MetricsService } from "./metrics.service.js";

function parseStrategyIds(raw?: string): StrategyId[] | undefined {
  if (!raw) {
    return undefined;
  }
  return raw.split(",").filter(Boolean) as StrategyId[];
}

@ApiTags("metrics")
@Controller("v1/metrics")
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get("pnl-timeseries")
  @RequirePermission("read", "Metrics")
  @ApiOperation({ summary: "P&L time series, broken down by strategy over a custom date range" })
  @ApiOkResponse({ type: [PnlTimeseriesPointDto] })
  async pnlTimeseries(@Query() query: PnlTimeseriesQueryDto): Promise<PnlTimeseriesPointDto[]> {
    const parsedStrategyIds = parseStrategyIds(query["strategy_ids[]"]);
    return this.metricsService.pnlTimeseries({
      ...(parsedStrategyIds ? { strategyIds: parsedStrategyIds } : {}),
      start: query.start,
      end: query.end,
      bucket: query.bucket,
    });
  }

  @Get("summary")
  @RequirePermission("read", "Metrics")
  @ApiOperation({
    summary: "Risk-adjusted, exposure/concentration, and execution-quality metrics",
  })
  @ApiOkResponse({ type: MetricsSummaryDto })
  async summary(@Query() query: MetricsSummaryQueryDto): Promise<MetricsSummaryDto> {
    const parsedStrategyIds = parseStrategyIds(query["strategy_ids[]"]);
    return this.metricsService.summary({
      ...(parsedStrategyIds ? { strategyIds: parsedStrategyIds } : {}),
      start: query.start,
      end: query.end,
    });
  }
}
