import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import type {
  ExecutionQualityMetrics,
  ExposureMetrics,
  MetricsBucket,
  MetricsSummary,
  PnlTimeseriesPoint,
  RiskMetrics,
  StrategyCorrelation,
} from "@opentrade/types";
import { IsDateString, IsIn, IsOptional, IsString } from "class-validator";

const VALID_BUCKETS: MetricsBucket[] = ["hour", "day", "week"];

export class PnlTimeseriesQueryDto {
  @ApiPropertyOptional({ name: "strategy_ids[]", example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  @IsOptional()
  @IsString()
  "strategy_ids[]"?: string;

  @ApiProperty({ example: "2026-01-01T00:00:00.000Z" })
  @IsDateString()
  start!: string;

  @ApiProperty({ example: "2026-01-31T00:00:00.000Z" })
  @IsDateString()
  end!: string;

  @ApiProperty({ enum: VALID_BUCKETS })
  @IsIn(VALID_BUCKETS)
  bucket!: MetricsBucket;
}

export class MetricsSummaryQueryDto {
  @ApiPropertyOptional({ name: "strategy_ids[]", example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  @IsOptional()
  @IsString()
  "strategy_ids[]"?: string;

  @ApiProperty({ example: "2026-01-01T00:00:00.000Z" })
  @IsDateString()
  start!: string;

  @ApiProperty({ example: "2026-01-31T00:00:00.000Z" })
  @IsDateString()
  end!: string;
}

export class PnlTimeseriesPointDto implements PnlTimeseriesPoint {
  @ApiProperty({ example: "2026-01-15T00:00:00.000Z" })
  bucket_start!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y",
  })
  strategy_id!: PnlTimeseriesPoint["strategy_id"];

  @ApiProperty({ example: "101420.55" })
  equity!: string;

  @ApiProperty({ example: "1420.55" })
  pnl!: string;
}

export class RiskMetricsDto implements RiskMetrics {
  @ApiPropertyOptional({ nullable: true, example: 1.42 })
  rolling_sharpe!: number | null;

  @ApiPropertyOptional({ nullable: true, example: 1.88 })
  rolling_sortino!: number | null;

  @ApiProperty({ example: 8.2 })
  max_drawdown_pct!: number;

  @ApiProperty({ example: 2.1 })
  current_drawdown_pct!: number;

  @ApiProperty({ example: 0.56 })
  win_rate!: number;

  @ApiProperty({ example: "125.40" })
  avg_win!: string;

  @ApiProperty({ example: "-80.10" })
  avg_loss!: string;

  @ApiPropertyOptional({ nullable: true, example: 1.6 })
  profit_factor!: number | null;
}

export class StrategyCorrelationDto implements StrategyCorrelation {
  @ApiProperty({ example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  strategy_id_a!: StrategyCorrelation["strategy_id_a"];

  @ApiProperty({ example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1z" })
  strategy_id_b!: StrategyCorrelation["strategy_id_b"];

  @ApiProperty({ example: 0.32 })
  correlation!: number;
}

export class ExposureMetricsDto implements ExposureMetrics {
  @ApiProperty({ example: "50000.00" })
  gross_exposure!: string;

  @ApiProperty({ example: "12000.00" })
  net_exposure!: string;

  @ApiProperty({ example: { AAPL: "20000.00" } })
  exposure_by_symbol!: Record<string, string>;

  @ApiProperty({ example: { strat_01jd5x0k8f3v8q2m7n4r6t9w1y: "20000.00" } })
  exposure_by_strategy!: Record<string, string>;

  @ApiProperty({ example: { strat_01jd5x0k8f3v8q2m7n4r6t9w1y: 15.2 } })
  pct_capital_allocated_by_strategy!: Record<string, number>;

  @ApiProperty({ type: [StrategyCorrelationDto] })
  strategy_correlations!: StrategyCorrelation[];
}

export class ExecutionQualityMetricsDto implements ExecutionQualityMetrics {
  @ApiPropertyOptional({ nullable: true, example: 4.2 })
  avg_slippage_bps!: number | null;

  @ApiPropertyOptional({ nullable: true, example: 120 })
  avg_fill_latency_ms!: number | null;

  @ApiProperty({ example: 0.02 })
  rejected_order_rate!: number;

  @ApiProperty({ example: 0.01 })
  cancelled_order_rate!: number;
}

export class MetricsSummaryDto implements MetricsSummary {
  @ApiProperty({ example: "aggregate" })
  strategy_id!: MetricsSummary["strategy_id"];

  @ApiProperty({ type: RiskMetricsDto })
  risk!: RiskMetrics;

  @ApiProperty({ type: ExposureMetricsDto })
  exposure!: ExposureMetrics;

  @ApiProperty({ type: ExecutionQualityMetricsDto })
  execution!: ExecutionQualityMetrics;
}
