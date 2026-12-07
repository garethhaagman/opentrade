import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation } from "@nestjs/swagger";
import { Public } from "../common/decorators/public.decorator.js";

@Controller("health")
export class HealthController {
  @Get()
  @Public()
  @ApiOperation({ summary: "Liveness check" })
  @ApiOkResponse({ description: "Service is up.", schema: { example: { status: "ok" } } })
  get(): { status: "ok" } {
    return { status: "ok" };
  }
}
