import type { MetricsSummary } from "@opentrade/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="text-sm font-semibold tabular-nums">{value}</span>
    </div>
  );
}

function formatPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function formatNumOrDash(value: number | null, suffix = ""): string {
  return value === null ? "—" : `${value.toFixed(2)}${suffix}`;
}

export function MetricsPanel({ summary }: { summary: MetricsSummary }) {
  const { risk, exposure, execution } = summary;

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Risk-adjusted</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3">
          <StatTile label="Sharpe (rolling)" value={formatNumOrDash(risk.rolling_sharpe)} />
          <StatTile label="Sortino (rolling)" value={formatNumOrDash(risk.rolling_sortino)} />
          <StatTile label="Max drawdown" value={`${risk.max_drawdown_pct.toFixed(1)}%`} />
          <StatTile label="Current drawdown" value={`${risk.current_drawdown_pct.toFixed(1)}%`} />
          <StatTile label="Win rate" value={formatPct(risk.win_rate)} />
          <StatTile label="Profit factor" value={formatNumOrDash(risk.profit_factor)} />
          <StatTile label="Avg win" value={risk.avg_win} />
          <StatTile label="Avg loss" value={risk.avg_loss} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Exposure &amp; concentration</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3">
          <StatTile label="Gross exposure" value={exposure.gross_exposure} />
          <StatTile label="Net exposure" value={exposure.net_exposure} />
          <div className="col-span-2 flex flex-col gap-1">
            <span className="text-muted-foreground text-xs">% capital by strategy</span>
            {Object.entries(exposure.pct_capital_allocated_by_strategy).map(([id, pct]) => (
              <div className="flex items-center justify-between text-xs" key={id}>
                <span className="text-muted-foreground">{id}</span>
                <span className="font-medium tabular-nums">{pct.toFixed(1)}%</span>
              </div>
            ))}
          </div>
          {exposure.strategy_correlations.length > 0 ? (
            <div className="col-span-2 flex flex-col gap-1">
              <span className="text-muted-foreground text-xs">Strategy correlation</span>
              {exposure.strategy_correlations.map((c) => (
                <div
                  className="flex items-center justify-between text-xs"
                  key={`${c.strategy_id_a}-${c.strategy_id_b}`}
                >
                  <span className="text-muted-foreground">
                    {c.strategy_id_a} &harr; {c.strategy_id_b}
                  </span>
                  <span className="font-medium tabular-nums">{c.correlation.toFixed(2)}</span>
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Execution quality</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3">
          <StatTile
            label="Avg slippage"
            value={
              execution.avg_slippage_bps === null
                ? "—"
                : `${execution.avg_slippage_bps.toFixed(1)} bps`
            }
          />
          <StatTile
            label="Avg fill latency"
            value={formatNumOrDash(execution.avg_fill_latency_ms, " ms")}
          />
          <StatTile label="Reject rate" value={formatPct(execution.rejected_order_rate)} />
          <StatTile label="Cancel rate" value={formatPct(execution.cancelled_order_rate)} />
        </CardContent>
      </Card>
    </div>
  );
}
