# Backtest metrics and reporting

## Required metrics on every report

| Metric | Why it's required |
| --- | --- |
| Total return, CAGR | Baseline |
| Max drawdown, drawdown duration | The risk figure most likely to matter more than return for a live decision |
| Sharpe ratio, Sortino ratio | Risk-adjusted return; compute on a sentinel-safe basis (see [../standards/numeric-and-money-data.md](../standards/numeric-and-money-data.md)'s `NaN`/`Infinity` rule, a zero-variance window is a real edge case here) |
| Win rate, average win/loss, profit factor | Trade-level quality, independent of position sizing |
| Number of trades, average holding period | Flags whether a result is statistically meaningful at all; a great-looking equity curve from 8 trades is not evidence of anything |
| Turnover, total transaction costs paid | Makes cost drag visible rather than buried inside net return |
| Benchmark comparison (e.g. vs. a relevant index) | A strategy beating 0% is a much lower bar than beating the market it's implicitly competing with |

## Mandatory disclosure flags

A report must explicitly state, not bury in fine print:

- Whether the symbol universe used is survivorship-bias-free (see [../data/reference-data.md](../data/reference-data.md)); if not, say so prominently, since this alone can make a mediocre strategy look good.
- Which data version (ArcticDB version, enrichment job prompt version if a custom dataset was used) the run used, for reproducibility (see [../data/arcticdb-schema.md](../data/arcticdb-schema.md), [../data/custom-datasets-and-enrichment.md](../data/custom-datasets-and-enrichment.md)).
- The fill simulation assumptions in effect (slippage bps, cost model, market-impact-not-modeled caveat; see [fill-simulation.md](./fill-simulation.md)).
- Whether this result came from a single run or the best of a parameter sweep/AI search over many variants, and if the latter, how many variants were tried. **This last one is the single most important disclosure in the whole system.**

## Overfitting and multiple-testing disclosure

If an AI background search (see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)) or a manual parameter sweep tried N variants to find this one, the report must show that N, and ideally a distribution of the other variants' results, not just the winner in isolation. A strategy that looks like the best of 500 random variants is statistically expected to look good by chance alone; presenting it without that context is actively misleading and is the single most dangerous way this system could cause real financial harm through a UI design choice rather than a code bug. Where practical, apply a multiple-testing correction (e.g. report a deflated Sharpe ratio, per Bailey & López de Prado's work on backtest overfitting) rather than the raw single-run Sharpe, when a result came from a search over many candidates.

## Walk-forward / out-of-sample validation

Every backtest report should distinguish in-sample performance (the period parameters were tuned against, if any tuning happened) from out-of-sample performance (a held-out period the strategy never saw during tuning). A strategy that's only ever been evaluated in-sample has not really been validated. The backtest engine should support a walk-forward mode (rolling train/test windows) as a first-class run type, not just a single fixed-date-range backtest.

## Report artifact

Rendered as an HTML report (equity curve, drawdown chart, trade log table, metrics table) stored in object storage (`opentrade-backtests/{backtest_id}/report.html`, see [../data/object-storage-layout.md](../data/object-storage-layout.md)) and viewable in the web app (see [../research/research-api-and-ui.md](../research/research-api-and-ui.md)).
