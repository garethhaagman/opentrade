import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import type { TradeListItem } from "@opentrade/types";
import { Type } from "class-transformer";
import { IsDateString, IsInt, IsOptional, IsString, Max, Min } from "class-validator";

const TRADE_SIDES = ["buy", "sell"] as const;

export class TradeListQueryDto {
  @ApiPropertyOptional({ name: "filter[strategy_id]", example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  @IsOptional()
  @IsString()
  "filter[strategy_id]"?: string;

  @ApiPropertyOptional({ name: "filter[deployment_id]", example: "dep_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  @IsOptional()
  @IsString()
  "filter[deployment_id]"?: string;

  @ApiPropertyOptional({ name: "filter[symbol]", example: "AAPL" })
  @IsOptional()
  @IsString()
  "filter[symbol]"?: string;

  @ApiPropertyOptional({ name: "filter[start]", example: "2026-01-01T00:00:00.000Z" })
  @IsOptional()
  @IsDateString()
  "filter[start]"?: string;

  @ApiPropertyOptional({ name: "filter[end]", example: "2026-01-31T00:00:00.000Z" })
  @IsOptional()
  @IsDateString()
  "filter[end]"?: string;

  @ApiPropertyOptional({ example: "fil_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({ example: 50, default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  per_page?: number = 50;
}

export class TradeListItemDto implements TradeListItem {
  @ApiProperty({ type: String, example: "fil_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  id!: TradeListItem["id"];

  @ApiProperty({ type: String, example: "ord_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  order_id!: TradeListItem["order_id"];

  @ApiProperty({ type: String, example: "dep_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  deployment_id!: TradeListItem["deployment_id"];

  @ApiProperty({ type: String, example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  strategy_id!: TradeListItem["strategy_id"];

  @ApiProperty({ example: "Mean Reversion v1" })
  strategy_name!: string;

  @ApiProperty({ example: "AAPL" })
  symbol!: string;

  @ApiProperty({ enum: TRADE_SIDES })
  side!: TradeListItem["side"];

  @ApiProperty({ example: 10 })
  quantity!: number;

  @ApiProperty({ example: "150.25" })
  price!: string;

  @ApiProperty({ example: "0.50" })
  fee!: string;

  @ApiPropertyOptional({ example: "150.00", nullable: true })
  expected_price!: string | null;

  @ApiPropertyOptional({ example: 16.6, nullable: true })
  slippage_bps!: number | null;

  @ApiProperty({ example: "2026-01-15T09:45:00.000Z" })
  executed_at!: string;
}
