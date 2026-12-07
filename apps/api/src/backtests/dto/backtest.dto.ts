import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import type { Backtest, CreateBacktestRequest, PromoteBacktestRequest } from "@opentrade/types";
import { IsDateString, IsIn, IsNumberString } from "class-validator";

const BACKTEST_STATUSES = ["queued", "running", "completed", "failed"] as const;

export class BacktestDto implements Backtest {
  @ApiProperty({ type: String, example: "bt_01jd5x1m9g4w9r3n8s5u7v0x2z" })
  id!: Backtest["id"];

  @ApiProperty({ type: String, example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  strategy_id!: Backtest["strategy_id"];

  @ApiProperty({ enum: BACKTEST_STATUSES })
  status!: Backtest["status"];

  @ApiProperty({ example: "2024-01-01" })
  start_date!: string;

  @ApiProperty({ example: "2025-12-31" })
  end_date!: string;

  @ApiProperty({ example: "100000.00" })
  initial_capital!: string;

  @ApiProperty({ nullable: true, type: String, example: "118420.55" })
  final_equity!: string | null;

  @ApiProperty({ nullable: true, type: Number, example: 1.84 })
  sharpe_ratio!: number | null;

  @ApiProperty({
    nullable: true,
    type: Number,
    example: 1.42,
    description:
      "Sharpe ratio adjusted for the number of variants tried; see plan/backtesting/metrics-and-reporting.md.",
  })
  deflated_sharpe_ratio!: number | null;

  @ApiProperty({ nullable: true, type: Number, example: 12.3 })
  max_drawdown_pct!: number | null;

  @ApiProperty({
    example: 24,
    description:
      "How many parameter/variant combinations were tried en route to this result, for overfitting disclosure.",
  })
  variants_tried!: number;

  @ApiProperty({ example: "2026-01-15T09:30:00.000Z" })
  created_at!: string;

  @ApiProperty({ nullable: true, type: String, example: "2026-01-15T09:45:00.000Z" })
  completed_at!: string | null;
}

export class CreateBacktestRequestDto implements CreateBacktestRequest {
  @ApiProperty({ example: "2024-01-01" })
  @IsDateString()
  start_date!: string;

  @ApiProperty({ example: "2025-12-31" })
  @IsDateString()
  end_date!: string;

  @ApiProperty({ example: "100000.00" })
  @IsNumberString()
  initial_capital!: string;
}

export class PromoteBacktestRequestDto implements PromoteBacktestRequest {
  @ApiPropertyOptional({ enum: ["sandbox"], default: "sandbox" })
  @IsIn(["sandbox"])
  target!: "sandbox";
}
