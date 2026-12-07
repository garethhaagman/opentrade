# Signal-finding approaches

"Use AI to help find signals" can mean several concretely different things, roughly ordered from safest/simplest to most ambitious. OpenTrade should build these roughly in this order, since each is a prerequisite for the next being trustworthy.

## 1. AI as a research assistant (human-in-the-loop, lowest risk)

The owner asks, in the research UI or a notebook helper, things like "what features correlate with forward returns for this symbol universe" or "summarize what's unusual about this instrument's recent price action," and an LLM call (with access to the relevant ArcticDB query tools, read-only) answers using real computed statistics, not by hallucinating plausible-sounding numbers. This is the lowest-risk, highest-near-term-value use: it accelerates the manual research loop in [../research/notebook-workflow.md](../research/notebook-workflow.md) without autonomously making any trading-relevant decision.

## 2. AI as a parameter/variant suggester

Given an existing strategy template (see [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md)), an LLM proposes plausible parameter ranges or small structural variants to try (e.g. "try these three lookback windows and this alternative entry threshold logic"), which are then backtested through the normal engine. The AI's output here is a *suggestion feeding a deterministic backtest*, not a decision; every suggestion is still evaluated by the same unbiased engine and metrics/disclosure rules as a manually-authored strategy (see [../backtesting/metrics-and-reporting.md](../backtesting/metrics-and-reporting.md)).

## 3. AI-driven feature/dataset discovery

The LLM-enrichment pipeline (see [llm-enrichment-architecture.md](./llm-enrichment-architecture.md)) is itself a signal-finding tool when pointed at a hypothesis: "does sentiment extracted from company filings predict next-week returns" becomes a custom dataset (see [../data/custom-datasets-and-enrichment.md](../data/custom-datasets-and-enrichment.md)) plus a research-stack correlation check (#1 above), closing the loop from "AI reads unstructured data" to "AI-derived feature available to strategies."

## 4. Autonomous background search

The most ambitious: a scheduled/continuous loop that generates candidate strategies (combining templates, parameter ranges, and available features/datasets), backtests many of them automatically, and surfaces only the ones clearing a quality bar for owner review. This is powerful and also the approach with the most ways to go wrong (overfitting via multiple testing being the big one, see [../backtesting/metrics-and-reporting.md](../backtesting/metrics-and-reporting.md)'s disclosure requirements), which is why it has its own dedicated doc with explicit guardrails: [background-strategy-search.md](./background-strategy-search.md).

## What ties all four together

Every tier above produces output that lands in the same strategy catalogue (see [../backtesting/strategy-catalogue.md](../backtesting/strategy-catalogue.md)) and goes through the same backtest engine, promotion gates, and disclosure rules as a manually-conceived idea. AI involvement changes *where ideas come from*; it must never change *how rigorously they're evaluated* before being trusted with money.
