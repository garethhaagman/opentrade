# Vision

OpenTrade is a single-owner, cloud-deployed, open-source quantitative trading system that lets a UK-based individual research, backtest, and run systematic trading strategies against publicly available market data and broker APIs, with AI assistance woven into the signal-finding process rather than bolted on as a chatbot feature.

## The loop this system exists to close

```text
data in  →  research  →  backtest  →  sandbox  →  live  →  monitor  →  adjust  →  (back to research)
```

Every part of this plan serves one of these stages, and the thing that makes the system worth building (rather than just using a spreadsheet and a broker's own app) is that the loop is fast, trustworthy, and partly automatable: data refreshes itself, AI can propose and pre-test candidates in the background, and promoting a validated idea from research to live trading is a few clicks, not a rewrite.

## What "good" looks like, concretely

- The owner can ask "what's been happening with this symbol" in the research UI and get a real answer grounded in actual stored data within seconds, not minutes of manual notebook work.
- A new strategy idea can go from "thought of it" to "backtested with a trustworthy report" in one sitting.
- The AI background search surfaces a small number of genuinely interesting, honestly-disclosed candidates per week, not a flood of overfit noise (see [../backtesting/metrics-and-reporting.md](../backtesting/metrics-and-reporting.md)'s disclosure rules, which exist specifically to keep this true).
- A live deployment's health (P&L, data freshness, broker connectivity) is visible and alerted on well enough that the owner finds out about a problem from OpenTrade, not from checking a broker statement days later.
- The whole system runs identically whether it's on a cloud VM or a laptop, because nothing is tied to a specific vendor's managed product (see [../infra/philosophy.md](../infra/philosophy.md)).

## What this is deliberately not

Not a multi-tenant SaaS, not a signal-selling service, not an HFT system, not an options/derivatives platform (yet). See [../trading/strategy-scope.md](../trading/strategy-scope.md) and [../compliance/uk-retail-trading-rules.md](../compliance/uk-retail-trading-rules.md) for why those boundaries are drawn where they are.
