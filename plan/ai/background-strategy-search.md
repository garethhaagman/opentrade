# Background strategy search

The autonomous loop: continuously generate and test strategy candidates, alert the owner when something good is found, with the option to deploy it, to sandbox only, ever, from this loop.

## Loop design

```text
┌──────────────┐    ┌───────────────┐    ┌────────────────┐    ┌───────────────┐
│  candidate     │───▶│  backtest       │───▶│  quality gate    │───▶│  alert owner    │
│  generator      │    │  (full engine,   │    │  (metrics +       │    │  (candidate in   │
│  (templates x     │    │   real fill sim)  │    │   disclosure       │    │   catalogue,      │
│   params x         │    │                    │    │   rules applied)    │    │   notified)         │
│   features)          │    └───────────────┘    └────────────────┘    └───────────────┘
└──────────────┘
       ▲                                                                        │
       │                                                                        ▼
       └──────────────────── feedback: avoid re-suggesting retired/rejected ────┘
                              near-variants (reads ../backtesting/strategy-catalogue.md)
```

## Candidate generation

Draws from: existing strategy templates (see [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md)) with systematically or AI-suggested parameter variations (see [signal-finding-approaches.md](./signal-finding-approaches.md) tier 2), combined with available features/custom datasets (tier 3), and, longer-term, genuinely novel structural ideas suggested by an LLM given the catalogue's history of what's worked and what hasn't. Explicitly checks the strategy catalogue (see [../backtesting/strategy-catalogue.md](../backtesting/strategy-catalogue.md)) before generating, to avoid re-proposing a near-duplicate of something already tried and retired, both to save compute and to avoid the appearance of "finding" something that was already rejected.

## Running at scale without fooling yourself

This is where [../backtesting/metrics-and-reporting.md](../backtesting/metrics-and-reporting.md)'s multiple-testing disclosure requirement is load-bearing, not decorative: if this loop tests 10,000 variants a week, some will look great by pure chance. Concretely:

- Every candidate's backtest report records which search run and how many sibling variants were tried in that batch (see [../backtesting/metrics-and-reporting.md](../backtesting/metrics-and-reporting.md)).
- The quality gate that decides "alert the owner" should be based on out-of-sample/walk-forward performance (see [../backtesting/metrics-and-reporting.md](../backtesting/metrics-and-reporting.md)), never in-sample performance from the same window the search optimized against.
- Prefer a deflated/adjusted Sharpe ratio (accounting for the number of trials) over the raw figure when deciding what clears the bar, per the same Bailey & López de Prado reasoning referenced in the metrics doc.
- Rate-limit how many candidates per week get promoted even to *sandbox* automatically (see below): finding 50 "great" backtests a day from a search over thousands of variants is a strong signal of overfitting, not of having found 50 good strategies.

## What the loop is allowed to do autonomously

| Action | Autonomous? |
| --- | --- |
| Generate candidates | Yes |
| Run backtests | Yes |
| Write results to the strategy catalogue | Yes |
| Deploy a strong candidate to **sandbox** | Yes, but rate-limited (see above), using a scoped `orders:write:sandbox`-only credential (see [../standards/api/permissions.md](../standards/api/permissions.md)) |
| Notify the owner of a candidate clearing the quality bar | Yes, this is the whole point (`signal_search.candidate_found`, see [../standards/api/events-and-streaming.md](../standards/api/events-and-streaming.md)) |
| Promote anything to **live** | **Never.** No credential this loop holds can reach a live-order endpoint. This is enforced at the permission/scope layer, not merely by the loop's own code choosing not to. |
| Change risk limits, position sizing defaults, or broker credentials | **Never.** |

## Compute cost

Running thousands of backtests is not free (CPU time, and LLM calls if candidate generation uses tier-2/3 AI assistance, see [llm-enrichment-architecture.md](./llm-enrichment-architecture.md)'s cost-control pattern, which this loop should reuse directly rather than inventing a second cost-tracking mechanism). Cap the loop's compute/spend budget explicitly (e.g. a configurable max backtests-per-day, max LLM-assisted-generation spend per week), surfaced in the same place enrichment job costs are surfaced.

## Where this lives

A Temporal workflow (`SignalSearchWorkflow`), defined in `apps/backtesting/src/opentrade_backtesting/signal_search/` (not a separate app initially; promote to its own `apps/ai-search` only if it grows enough to warrant independent scaling/deployment), triggered on a recurring Temporal Schedule the same way an ETL pipeline is (see [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)), each candidate's backtest run itself a child workflow so a crash mid-sweep resumes rather than restarts the whole batch. Emits into the strategy catalogue and the event stream described above.
