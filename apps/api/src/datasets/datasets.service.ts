import { Injectable } from "@nestjs/common";
import type { Dataset, DatasetId, EnrichmentJob, EnrichmentJobId } from "@opentrade/types";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";

/**
 * Mocked in-memory store. Real implementation delegates enrichment job
 * execution to apps/quant's Temporal workflows (LLM structured-output
 * calls), see plan/data/custom-datasets-and-enrichment.md.
 */
@Injectable()
export class DatasetsService {
  private readonly datasets = new Map<string, Dataset>();
  private readonly jobs = new Map<string, EnrichmentJob>();

  async list(): Promise<Dataset[]> {
    return [...this.datasets.values()];
  }

  async create(input: {
    name: string;
    source: string;
    schema: Record<string, string>;
  }): Promise<Dataset> {
    const id = `ds_${crypto.randomUUID().replace(/-/gu, "")}` as DatasetId;
    const dataset: Dataset = { id, ...input, created_at: new Date().toISOString() };
    this.datasets.set(id, dataset);
    return dataset;
  }

  async createEnrichmentJob(input: {
    datasetId: DatasetId;
    promptTemplate: string;
  }): Promise<EnrichmentJob> {
    if (!this.datasets.has(input.datasetId)) {
      throw new ResourceNotFoundException(`No dataset found with id ${input.datasetId}.`);
    }
    const id = `enr_${crypto.randomUUID().replace(/-/gu, "")}` as EnrichmentJobId;
    const job: EnrichmentJob = {
      id,
      dataset_id: input.datasetId,
      status: "queued",
      prompt_template: input.promptTemplate,
      created_at: new Date().toISOString(),
      completed_at: null,
    };
    this.jobs.set(id, job);
    return job;
  }
}
