import { ApiProperty } from "@nestjs/swagger";
import type { Account, LinkAccountRequest } from "@opentrade/types";
import { IsIn, IsObject } from "class-validator";

const BROKER_NAMES = ["sandbox_broker"] as const;
const ENVIRONMENTS = ["sandbox", "live"] as const;

export class AccountDto implements Account {
  @ApiProperty({ type: String, example: "acct_01jd5x3p1i6y1t5p0u7w9x2z4b" })
  id!: Account["id"];

  @ApiProperty({ enum: BROKER_NAMES })
  broker!: Account["broker"];

  @ApiProperty({ enum: ENVIRONMENTS })
  environment!: Account["environment"];

  @ApiProperty({ example: "Sandbox trading account" })
  display_name!: string;

  @ApiProperty({ example: "100000.00" })
  cash_balance!: string;

  @ApiProperty({ example: "100000.00" })
  buying_power!: string;

  @ApiProperty({ example: "2026-01-10T08:00:00.000Z" })
  linked_at!: string;
}

export class LinkAccountRequestDto implements LinkAccountRequest {
  @ApiProperty({ enum: BROKER_NAMES })
  @IsIn(BROKER_NAMES)
  broker!: Account["broker"];

  @ApiProperty({ enum: ENVIRONMENTS })
  @IsIn(ENVIRONMENTS)
  environment!: Account["environment"];

  @ApiProperty({
    type: "object",
    additionalProperties: { type: "string" },
    example: { api_key: "sandbox_mock_key" },
    description: "Broker-specific credential fields; never echoed back in any response.",
  })
  @IsObject()
  credentials!: Record<string, string>;
}
