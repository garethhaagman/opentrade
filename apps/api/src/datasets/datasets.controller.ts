import { Body, Controller, Get, Post } from "@nestjs/common";
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { DatasetId } from "@opentrade/types";
import { RequirePermission } from "../common/decorators/require-permission.decorator.js";
import { DatasetsService } from "./datasets.service.js";
import {
  type CreateDatasetRequestDto,
  type CreateEnrichmentJobRequestDto,
  DatasetDto,
  EnrichmentJobDto,
} from "./dto/dataset.dto.js";

@ApiTags("datasets")
@Controller("v1/datasets")
export class DatasetsController {
  constructor(private readonly datasetsService: DatasetsService) {}

  @Get()
  @RequirePermission("read", "Dataset")
  @ApiOperation({ summary: "List custom datasets" })
  @ApiOkResponse({ type: [DatasetDto] })
  async list(): Promise<DatasetDto[]> {
    return this.datasetsService.list();
  }

  @Post()
  @RequirePermission("create", "Dataset")
  @ApiOperation({ summary: "Register a custom dataset" })
  @ApiCreatedResponse({ type: DatasetDto })
  async create(@Body() body: CreateDatasetRequestDto): Promise<DatasetDto> {
    return this.datasetsService.create(body);
  }

  @Post("enrichment-jobs")
  @RequirePermission("create", "EnrichmentJob")
  @ApiOperation({ summary: "Start an LLM-based dataset enrichment job" })
  @ApiCreatedResponse({ type: EnrichmentJobDto })
  async createEnrichmentJob(
    @Body() body: CreateEnrichmentJobRequestDto
  ): Promise<EnrichmentJobDto> {
    return this.datasetsService.createEnrichmentJob({
      datasetId: body.dataset_id as DatasetId,
      promptTemplate: body.prompt_template,
    });
  }
}
