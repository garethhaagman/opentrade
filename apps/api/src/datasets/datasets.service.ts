import { Inject, Injectable } from "@nestjs/common";
import type { DatasetsRepository } from "@opentrade/db";
import type { Dataset, DatasetId, EnrichmentJob, EnrichmentJobId } from "@opentrade/types";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";
import { DATASETS_REPOSITORY } from "./datasets.tokens.js";

/**
 * Real implementation persists to `datasets`/`enrichment_jobs`; actually
 * running an enrichment job's LLM structured-output calls is delegated to
 * apps/quant's Temporal workflows (see
 * plan/data/custom-datasets-and-enrichment.md), not this service.
 */
@Injectable()
export class DatasetsService {
  constructor(@Inject(DATASETS_REPOSITORY) private readonly repository: DatasetsRepository) {}

  async list(): Promise<Dataset[]> {
    return this.repository.list();
  }

  async create(input: {
    name: string;
    source: string;
    schema: Record<string, string>;
  }): Promise<Dataset> {
    const id = `ds_${crypto.randomUUID().replace(/-/gu, "")}` as DatasetId;
    return this.repository.create({ id, ...input });
  }

  async createEnrichmentJob(input: {
    datasetId: DatasetId;
    promptTemplate: string;
  }): Promise<EnrichmentJob> {
    const dataset = await this.repository.findById(input.datasetId);
    if (!dataset) {
      throw new ResourceNotFoundException(`No dataset found with id ${input.datasetId}.`);
    }
    const id = `enr_${crypto.randomUUID().replace(/-/gu, "")}` as EnrichmentJobId;
    return this.repository.createEnrichmentJob({
      id,
      datasetId: input.datasetId,
      promptTemplate: input.promptTemplate,
    });
  }
}
