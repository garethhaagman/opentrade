import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import type { CreateOrderRequest, Order } from "@opentrade/types";
import { IsIn, IsInt, IsNumberString, IsOptional, IsString, IsUUID, Min } from "class-validator";

const ORDER_SIDES = ["buy", "sell"] as const;
const ORDER_TYPES = ["market", "limit"] as const;
const ORDER_STATUSES = [
  "pending",
  "submitted",
  "filled",
  "partially_filled",
  "rejected",
  "cancelled",
] as const;

export class OrderDto implements Order {
  @ApiProperty({ type: String, example: "ord_01jd5x4q2j7z2u6q1v8x0y3a5c" })
  id!: Order["id"];

  @ApiProperty({ type: String, example: "dep_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  deployment_id!: Order["deployment_id"];

  @ApiProperty({ example: "VOD.L" })
  symbol!: string;

  @ApiProperty({ enum: ORDER_SIDES })
  side!: Order["side"];

  @ApiProperty({ enum: ORDER_TYPES })
  type!: Order["type"];

  @ApiProperty({ example: 100 })
  quantity!: number;

  @ApiProperty({ nullable: true, type: String, example: "134.52" })
  limit_price!: string | null;

  @ApiProperty({ example: 100 })
  filled_quantity!: number;

  @ApiProperty({ nullable: true, type: String, example: "134.48" })
  average_fill_price!: string | null;

  @ApiProperty({ enum: ORDER_STATUSES })
  status!: Order["status"];

  @ApiProperty({ example: "a3f1c2e4-5b6d-7e8f-9a0b-1c2d3e4f5a6b" })
  client_order_id!: string;

  @ApiProperty({ example: "2026-01-15T10:30:00.000Z" })
  created_at!: string;

  @ApiProperty({ example: "2026-01-15T10:30:01.000Z" })
  updated_at!: string;
}

export class CreateOrderRequestDto implements CreateOrderRequest {
  @ApiProperty({ example: "VOD.L" })
  @IsString()
  symbol!: string;

  @ApiProperty({ enum: ORDER_SIDES })
  @IsIn(ORDER_SIDES)
  side!: Order["side"];

  @ApiProperty({ enum: ORDER_TYPES })
  @IsIn(ORDER_TYPES)
  type!: Order["type"];

  @ApiProperty({ example: 100 })
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiPropertyOptional({ example: "134.52" })
  @IsOptional()
  @IsNumberString()
  limit_price?: string;

  @ApiProperty({
    example: "a3f1c2e4-5b6d-7e8f-9a0b-1c2d3e4f5a6b",
    description:
      "Client-generated idempotency key for broker-side dedup, distinct from the Idempotency-Key header.",
  })
  @IsUUID()
  client_order_id!: string;
}
