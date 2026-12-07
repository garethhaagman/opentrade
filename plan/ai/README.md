# AI in OpenTrade

AI shows up in two distinct places in this system, and they should not be conflated:

1. **LLM data enrichment**: turning unstructured data (news, filings, scraped text) into structured, strategy-usable features via constrained/structured LLM output. This is a data-pipeline concern; see [llm-enrichment-architecture.md](./llm-enrichment-architecture.md), which extends [../data/custom-datasets-and-enrichment.md](../data/custom-datasets-and-enrichment.md).
2. **AI-assisted signal/strategy finding**: using AI to suggest, parameterize, and automatically backtest candidate strategies in the background, surfacing promising ones for owner review. This is the "find me a good trade" ambition; see [background-strategy-search.md](./background-strategy-search.md) and [signal-finding-approaches.md](./signal-finding-approaches.md).

| Doc | Contents |
| --- | --- |
| [llm-enrichment-architecture.md](./llm-enrichment-architecture.md) | Structured-output LLM extraction pipeline: schema enforcement, cost control, validation |
| [signal-finding-approaches.md](./signal-finding-approaches.md) | What "AI finds signals" can concretely mean; a menu of approaches from simple to ambitious |
| [background-strategy-search.md](./background-strategy-search.md) | The autonomous search loop: generate candidates, backtest in the background, alert on a good find, with strict guardrails |

## The guardrail that governs this entire directory

AI-suggested or AI-run anything stops at the sandbox boundary. No code path described in this directory is permitted to place a live order or promote a deployment to live; see [../trading/sandbox-environment.md](../trading/sandbox-environment.md) and [../standards/api/permissions.md](../standards/api/permissions.md)'s scope separation between `orders:write:sandbox` and `orders:write`. Every doc in this directory should be read with that boundary as a fixed constraint, not a suggestion to revisit per-feature.
