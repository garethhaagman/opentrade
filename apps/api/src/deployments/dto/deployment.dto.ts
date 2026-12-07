import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import type { Deployment, PauseDeploymentRequest, PromoteToLiveRequest } from "@opentrade/types";
import { Equals, IsOptional, IsString } from "class-validator";

const DEPLOYMENT_ENVIRONMENTS = ["sandbox", "live"] as const;
const DEPLOYMENT_STATUSES = ["active", "paused", "stopped"] as const;

export class DeploymentDto implements Deployment {
  @ApiProperty({ type: String, example: "dep_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  id!: Deployment["id"];

  @ApiProperty({ type: String, example: "strat_01jd5x0k8f3v8q2m7n4r6t9w1y" })
  strategy_id!: Deployment["strategy_id"];

  @ApiProperty({ enum: DEPLOYMENT_ENVIRONMENTS })
  environment!: Deployment["environment"];

  @ApiProperty({ enum: DEPLOYMENT_STATUSES })
  status!: Deployment["status"];

  @ApiProperty({ type: String, example: "acct_01jd5x3p1i6y1t5p0u7w9x2z4b" })
  broker_account_id!: string;

  @ApiProperty({ example: "101420.55" })
  current_equity!: string;

  @ApiProperty({ example: "1420.55" })
  unrealized_pnl!: string;

  @ApiProperty({ example: "2026-01-15T09:45:00.000Z" })
  created_at!: string;

  @ApiProperty({ example: "2026-01-15T10:00:00.000Z" })
  updated_at!: string;
}

export class PauseDeploymentRequestDto implements PauseDeploymentRequest {
  @ApiPropertyOptional({ example: "Owner-initiated pause for parameter review" })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class PromoteToLiveRequestDto implements PromoteToLiveRequest {
  @ApiProperty({
    example: true,
    description:
      "Must be true: explicit owner acknowledgment that this switches to real-money trading.",
  })
  @Equals(true)
  acknowledged_risk!: true;
}
