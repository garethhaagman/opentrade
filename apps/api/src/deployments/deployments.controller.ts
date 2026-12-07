import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from "@nestjs/swagger";
import type { DeploymentId } from "@opentrade/types";
import { RequirePermission } from "../common/decorators/require-permission.decorator.js";
import { DeploymentsService } from "./deployments.service.js";
import {
  DeploymentDto,
  type PauseDeploymentRequestDto,
  type PromoteToLiveRequestDto,
} from "./dto/deployment.dto.js";

@ApiTags("deployments")
@Controller("v1/deployments")
export class DeploymentsController {
  constructor(private readonly deploymentsService: DeploymentsService) {}

  @Get()
  @RequirePermission("read", "Deployment")
  @ApiOperation({ summary: "List deployments" })
  @ApiQuery({ name: "filter[environment]", required: false, example: "sandbox" })
  @ApiOkResponse({ type: [DeploymentDto] })
  async list(
    @Query("filter[environment]") environment?: "sandbox" | "live"
  ): Promise<DeploymentDto[]> {
    return this.deploymentsService.list(environment);
  }

  @Get(":id")
  @RequirePermission("read", "Deployment")
  @ApiOperation({ summary: "Get a deployment by id" })
  @ApiParam({ name: "id", example: "dep_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  @ApiOkResponse({ type: DeploymentDto })
  async getById(@Param("id") id: string): Promise<DeploymentDto> {
    return this.deploymentsService.getById(id as DeploymentId);
  }

  @Post(":id/pause")
  @RequirePermission("update", "Deployment")
  @ApiOperation({ summary: "Pause a deployment" })
  @ApiParam({ name: "id", example: "dep_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  @ApiOkResponse({ type: DeploymentDto })
  async pause(
    @Param("id") id: string,
    @Body() _body: PauseDeploymentRequestDto
  ): Promise<DeploymentDto> {
    return this.deploymentsService.pause(id as DeploymentId);
  }

  @Post(":id/promote-to-live")
  @RequirePermission("update", "Deployment")
  @ApiOperation({ summary: "Promote a sandbox deployment to live trading" })
  @ApiParam({ name: "id", example: "dep_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  @ApiOkResponse({ type: DeploymentDto })
  async promoteToLive(
    @Param("id") id: string,
    @Body() _body: PromoteToLiveRequestDto
  ): Promise<DeploymentDto> {
    return this.deploymentsService.promoteToLive(id as DeploymentId);
  }

  @Post(":id/liquidate")
  @RequirePermission("update", "Deployment")
  @ApiOperation({ summary: "Liquidate and stop a deployment" })
  @ApiParam({ name: "id", example: "dep_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  @ApiOkResponse({ type: DeploymentDto })
  async liquidate(@Param("id") id: string): Promise<DeploymentDto> {
    return this.deploymentsService.liquidate(id as DeploymentId);
  }
}
