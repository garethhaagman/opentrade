# Custom datasets and LLM enrichment jobs

## The feature

The owner should be able to assemble a **custom dataset** through the web app: define a source query (e.g. "daily news headlines mentioning FTSE 100 constituents"), an LLM enrichment step with a **structured output schema** (e.g. `{sentiment: float, event_type: enum, mentioned_tickers: list[str]}`), and a schedule, then have that dataset refresh automatically and become queryable alongside market data for use in strategy signals. This is the main place AI shows up in the data layer specifically (see [../ai/README.md](../ai/README.md) for AI in signal-finding more broadly).

## Shape of a custom dataset job

```python
class DatasetEnrichmentJob(BaseModel):
    id: str
    name: str
    source: SourceQuery          # e.g. a news API query, a filter over an existing ArcticDB/Postgres table,
                                   # or a reference to a raw object-storage prefix to process
    enrichment_prompt: str        # instructions for the LLM extraction step
    output_schema: type[BaseModel]  # a Pydantic model; the LLM call is constrained to return exactly this
                                      # shape (see ../ai/llm-enrichment-architecture.md for how this is enforced)
    output_target: Literal["postgres_table", "arcticdb_feature"]
    schedule: CronSchedule
```

Defined and edited via the web app (a form-based or code-based editor, not raw SQL), persisted in Postgres, and executed by `worker` on schedule the same way an ETL pipeline is (see [etl-pipeline-design.md](./etl-pipeline-design.md) and [../ai/llm-enrichment-architecture.md](../ai/llm-enrichment-architecture.md) for the enrichment-specific execution details: batching, cost control, structured-output validation, retry-on-malformed-output).

## Why this is a distinct concept from a plain ETL pipeline

A plain ETL pipeline (see [etl-pipeline-design.md](./etl-pipeline-design.md)) has a fixed, code-defined parse step. A custom dataset's "parse" step is an LLM call whose behavior depends on a prompt the owner can iterate on without writing code, and whose output needs validation against a schema rather than against hand-written parsing logic. It also has a cost dimension plain ETL doesn't (LLM API calls are not free), which the job definition and scheduler need to account for (see [../ai/llm-enrichment-architecture.md](../ai/llm-enrichment-architecture.md)'s cost-control section).

## Using enriched data in a strategy

Once a custom dataset's output lands in Postgres or ArcticDB, it's consumable by strategy code exactly like any other feature: a strategy declares which datasets/features it depends on, and the backtesting/live execution engine ensures that data is available and up to date before running (see [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md)). A strategy depending on a custom dataset that hasn't refreshed recently enough should fail closed (refuse to trade on stale enrichment data) rather than silently using an old value, consistent with [../trading/live-monitoring.md](../trading/live-monitoring.md)'s data-staleness alerting.

## Versioning and reproducibility

Because the enrichment prompt can change over time (the owner iterating on wording to improve extraction quality), each dataset's output rows record which prompt version/model produced them, so a backtest result can be tied to a specific enrichment configuration, the same reproducibility concern as ArcticDB's data versioning (see [arcticdb-schema.md](./arcticdb-schema.md)).
