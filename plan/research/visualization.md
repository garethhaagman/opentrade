# Visualization conventions

Applies both to notebook plotting and the web app's charts, so a chart built in research and one rendered in the product look and read consistently.

## Library choices

- **Notebooks**: `plotly` (interactive, zoomable, good for inspecting a specific trade or regime closely) as the default; static `matplotlib` acceptable for quick throwaway plots that don't need interactivity.
- **Web app**: a charting library with good time-series/financial chart support (candlestick/OHLC, volume panes, indicator overlays), rendered via a shared `@opentrade/ui` chart component so the same chart primitive is reused across the data explorer, backtest report, and live dashboard rather than three bespoke implementations.

## Conventions

- Always label axes with units (price in GBP/USD, not bare numbers); never a bare "value" axis label on a financial chart.
- Equity curves always share a consistent y-axis convention (cumulative return % or absolute account value, consistently labeled, never silently switching between the two across different parts of the UI).
- Drawdown is shown alongside, not instead of, the equity curve on any backtest report (see [../backtesting/metrics-and-reporting.md](../backtesting/metrics-and-reporting.md)): a return-only chart hides the risk picture.
- Color conventions: consistent green/red (or colorblind-safe equivalents, don't rely on color alone, pair with a +/- sign or direction indicator) for gains/losses across every screen, not re-decided per chart.

## Charting that shouldn't be built custom

For standard financial charting needs (candlesticks, indicator overlays, zoom/pan), use an existing library rather than hand-rolling canvas/SVG rendering; this is a well-solved problem and custom rendering work here would be effort spent away from the actual quant/product problems this project exists to solve.
