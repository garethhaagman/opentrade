export type DatasetId = `ds_${string}`;

export type EnrichmentJobId = `enr_${string}`;

export type EnrichmentJobStatus = "queued" | "running" | "completed" | "failed";

export interface Dataset {
  created_at: string;
  id: DatasetId;
  name: string;
  schema: Record<string, string>;
  source: string;
}

export interface CreateDatasetRequest {
  name: string;
  schema: Record<string, string>;
  source: string;
}

export interface EnrichmentJob {
  completed_at: string | null;
  created_at: string;
  dataset_id: DatasetId;
  id: EnrichmentJobId;
  prompt_template: string;
  status: EnrichmentJobStatus;
}

export interface CreateEnrichmentJobRequest {
  dataset_id: DatasetId;
  prompt_template: string;
}
