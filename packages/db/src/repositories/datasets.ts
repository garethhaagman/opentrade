import type { Dataset, DatasetId, EnrichmentJob, EnrichmentJobId } from "@opentrade/types";
import type { Database } from "../database.js";

interface DatasetRow {
  created_at: Date;
  id: string;
  name: string;
  schema: Record<string, string>;
  source: string;
}

interface EnrichmentJobRow {
  completed_at: Date | null;
  created_at: Date;
  dataset_id: string;
  id: string;
  prompt_template: string;
  status: EnrichmentJob["status"];
}

function toDataset(row: DatasetRow): Dataset {
  return {
    id: row.id as DatasetId,
    name: row.name,
    source: row.source,
    schema: row.schema,
    created_at: row.created_at.toISOString(),
  };
}

function toEnrichmentJob(row: EnrichmentJobRow): EnrichmentJob {
  return {
    id: row.id as EnrichmentJobId,
    dataset_id: row.dataset_id as DatasetId,
    status: row.status,
    prompt_template: row.prompt_template,
    created_at: row.created_at.toISOString(),
    completed_at: row.completed_at ? row.completed_at.toISOString() : null,
  };
}

export function createDatasetsRepository(db: Database) {
  return {
    async list(): Promise<Dataset[]> {
      const rows = await db.query<DatasetRow>("SELECT * FROM datasets ORDER BY created_at DESC");
      return rows.map(toDataset);
    },

    async findById(id: DatasetId): Promise<Dataset | null> {
      const [row] = await db.query<DatasetRow>("SELECT * FROM datasets WHERE id = $1", [id]);
      return row ? toDataset(row) : null;
    },

    async create(input: {
      id: DatasetId;
      name: string;
      source: string;
      schema: Record<string, string>;
    }): Promise<Dataset> {
      const [row] = await db.query<DatasetRow>(
        `INSERT INTO datasets (id, name, source, schema)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [input.id, input.name, input.source, input.schema]
      );
      if (!row) {
        throw new Error("insert returned no row");
      }
      return toDataset(row);
    },

    async createEnrichmentJob(input: {
      id: EnrichmentJobId;
      datasetId: DatasetId;
      promptTemplate: string;
    }): Promise<EnrichmentJob> {
      const [row] = await db.query<EnrichmentJobRow>(
        `INSERT INTO enrichment_jobs (id, dataset_id, status, prompt_template)
         VALUES ($1, $2, 'queued', $3)
         RETURNING *`,
        [input.id, input.datasetId, input.promptTemplate]
      );
      if (!row) {
        throw new Error("insert returned no row");
      }
      return toEnrichmentJob(row);
    },
  };
}

export type DatasetsRepository = ReturnType<typeof createDatasetsRepository>;
