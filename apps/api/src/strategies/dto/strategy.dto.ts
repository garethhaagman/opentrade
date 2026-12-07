import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import type { CreateStrategyRequest, Strategy, UpdateStrategyRequest } from "@opentrade/types";
import { IsIn, IsObject, IsOptional, IsString, Length } from "class-validator";

const STRATEGY_STATUSES = ["draft", "backtesting", "ready", "archived"] as const;

export class StrategyDto implements Strategy {
  @ApiProperty({ type: String, example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  id!: Strategy["id"];

  @ApiProperty({ example: "GBP pairs mean-reversion" })
  name!: string;

  @ApiProperty({
    nullable: true,
    type: String,
    example: "Mean-reversion on cointegrated GBP pairs",
  })
  description!: string | null;

  @ApiProperty({ enum: STRATEGY_STATUSES })
  status!: Strategy["status"];

  @ApiProperty({ example: "opentrade_strategies.pairs:MeanReversionStrategy" })
  entry_point!: string;

  @ApiProperty({
    type: "object",
    additionalProperties: true,
    example: { lookback_days: 20, entry_zscore: 2.0 },
  })
  parameters!: Record<string, unknown>;

  @ApiProperty({ example: "2026-01-15T09:30:00.000Z" })
  created_at!: string;

  @ApiProperty({ example: "2026-01-16T10:00:00.000Z" })
  updated_at!: string;
}

export class CreateStrategyRequestDto implements CreateStrategyRequest {
  @ApiProperty({ example: "GBP pairs mean-reversion" })
  @IsString()
  @Length(1, 200)
  name!: string;

  @ApiPropertyOptional({ example: "Mean-reversion on cointegrated GBP pairs" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: "opentrade_strategies.pairs:MeanReversionStrategy" })
  @IsString()
  entry_point!: string;

  @ApiPropertyOptional({
    type: "object",
    additionalProperties: true,
    example: { lookback_days: 20, entry_zscore: 2.0 },
  })
  @IsOptional()
  @IsObject()
  parameters?: Record<string, unknown>;
}

export class UpdateStrategyRequestDto implements UpdateStrategyRequest {
  @ApiPropertyOptional({ example: "GBP pairs mean-reversion v2" })
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @ApiPropertyOptional({ example: "Updated description" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    type: "object",
    additionalProperties: true,
    example: { lookback_days: 30 },
  })
  @IsOptional()
  @IsObject()
  parameters?: Record<string, unknown>;
}

export class StrategyStatusFilterDto {
  @ApiPropertyOptional({ enum: STRATEGY_STATUSES })
  @IsOptional()
  @IsIn(STRATEGY_STATUSES)
  status?: Strategy["status"];
}
