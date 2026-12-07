# LLM enrichment architecture

Implements the execution side of [../data/custom-datasets-and-enrichment.md](../data/custom-datasets-and-enrichment.md)'s job definitions.

## Structured output enforcement

Every enrichment call is constrained to return exactly the job's declared `output_schema` (a Pydantic model), using the LLM provider's native structured-output/tool-calling mode rather than prompting for JSON and hoping, with the provider's own schema validation as the first line of defense, and a second, local Pydantic validation pass on the response before it's written anywhere, rejecting (and logging, not silently dropping) any response that doesn't validate. A malformed response is retried a bounded number of times with the validation error fed back into the prompt, then quarantined (same pattern as [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)'s row-level validation quarantine) rather than blocking the whole job run.

## Model selection

Use the latest generally-available model appropriate to the task's complexity and cost sensitivity at build time (verify current model names/pricing rather than hardcoding one from this planning doc, which will age). A cheaper/faster model is usually sufficient for narrow structured extraction (sentiment classification, entity extraction from a short headline); reserve a more capable model for enrichment jobs doing genuinely harder reasoning (e.g. synthesizing a view across multiple documents). This is a per-job configuration choice, not a global constant, so cost and capability can be tuned per dataset.

## Cost control

- Batch where the provider supports it (many short extraction calls batched cheaper than one-at-a-time).
- Cache on input hash: re-processing the same document (e.g. a re-run after a schema change) should not re-call the LLM for unchanged inputs if a cached, schema-compatible result already exists.
- Every enrichment job declares an expected cost envelope (estimated calls x estimated cost per call) and the scheduler should warn (and require confirmation) before activating a job whose projected monthly cost crosses a configurable threshold, since this is real, ongoing spend unlike most of the rest of the system's self-hosted, fixed-cost infrastructure.
- Track actual spend per job in Postgres (tokens in/out, estimated cost) so the owner can see which custom datasets are expensive relative to the signal value they've actually produced (feeding back into the strategy catalogue's "was this worth it" story, see [../backtesting/strategy-catalogue.md](../backtesting/strategy-catalogue.md)).

## Prompt versioning

Every enrichment job's prompt is versioned (see [../data/custom-datasets-and-enrichment.md](../data/custom-datasets-and-enrichment.md)'s reproducibility note); changing the prompt text creates a new version, and output rows record which version produced them. This is what makes "the sentiment feature changed behavior" traceable to a specific prompt edit rather than an unexplained drift.

## Where this lives

`apps/etl/src/opentrade_etl/enrichment/` (not a separate app; a sibling module to `pipelines/` within `apps/etl`, since it shares the same Temporal worker process and landing/validation infrastructure). An `EnrichmentJobWorkflow`, structurally the same shape as `DataPipelineWorkflow` (see [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)), with the LLM call, structured-output validation, and cost tracking as the enrichment-specific activities replacing plain-ETL's `parse`/`validate` activities.
