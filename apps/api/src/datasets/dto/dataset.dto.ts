import { ApiProperty } from "@nestjs/swagger";
import type {
  CreateDatasetRequest,
  CreateEnrichmentJobRequest,
  Dataset,
  EnrichmentJob,
} from "@opentrade/types";
import { IsObject, IsString } from "class-validator";

const ENRICHMENT_JOB_STATUSES = ["queued", "running", "completed", "failed"] as const;

export class DatasetDto implements Dataset {
  @ApiProperty({ type: String, example: "ds_01jd5x5r3k8a3v7r2w9y1z4b6d" })
  id!: Dataset["id"];

  @ApiProperty({ example: "satellite-retail-footfall-uk" })
  name!: string;

  @ApiProperty({ example: "s3://opentrade/raw/satellite/retail-footfall/" })
  source!: string;

  @ApiProperty({
    type: "object",
    additionalProperties: { type: "string" },
    example: { store_id: "string", footfall_estimate: "float", captured_at: "datetime" },
  })
  schema!: Record<string, string>;

  @ApiProperty({ example: "2026-01-05T12:00:00.000Z" })
  created_at!: string;
}

export class CreateDatasetRequestDto implements CreateDatasetRequest {
  @ApiProperty({ example: "satellite-retail-footfall-uk" })
  @IsString()
  name!: string;

  @ApiProperty({ example: "s3://opentrade/raw/satellite/retail-footfall/" })
  @IsString()
  source!: string;

  @ApiProperty({
    type: "object",
    additionalProperties: { type: "string" },
    example: { store_id: "string", footfall_estimate: "float" },
  })
  @IsObject()
  schema!: Record<string, string>;
}

export class EnrichmentJobDto implements EnrichmentJob {
  @ApiProperty({ type: String, example: "enr_01jd5x6t4l9b4w8s3x0z2a5c7e" })
  id!: EnrichmentJob["id"];

  @ApiProperty({ type: String, example: "ds_01jd5x5r3k8a3v7r2w9y1z4b6d" })
  dataset_id!: EnrichmentJob["dataset_id"];

  @ApiProperty({ enum: ENRICHMENT_JOB_STATUSES })
  status!: EnrichmentJob["status"];

  @ApiProperty({
    example: "Classify footfall trend as rising/flat/falling given the last 4 weeks: {rows}",
  })
  prompt_template!: string;

  @ApiProperty({ example: "2026-01-05T12:05:00.000Z" })
  created_at!: string;

  @ApiProperty({ nullable: true, type: String, example: "2026-01-05T12:20:00.000Z" })
  completed_at!: string | null;
}

export class CreateEnrichmentJobRequestDto implements CreateEnrichmentJobRequest {
  @ApiProperty({ type: String, example: "ds_01jd5x5r3k8a3v7r2w9y1z4b6d" })
  @IsString()
  dataset_id!: EnrichmentJob["dataset_id"];

  @ApiProperty({
    example: "Classify footfall trend as rising/flat/falling given the last 4 weeks: {rows}",
  })
  @IsString()
  prompt_template!: string;
}
