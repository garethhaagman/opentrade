import type { TradeListItem } from "@opentrade/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const HEADERS = ["Time", "Strategy", "Symbol", "Side", "Qty", "Price", "Fee", "Slippage"];

export function TradesTable({ trades }: { trades: TradeListItem[] }) {
  if (trades.length === 0) {
    return (
      <Card>
        <p className="text-muted-foreground p-6 text-center text-sm">No trades for this range.</p>
      </Card>
    );
  }

  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-border border-b text-left">
            {HEADERS.map((header) => (
              <th className="text-muted-foreground px-3 py-2 text-xs font-medium" key={header}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trades.map((trade) => (
            <tr className="border-border/50 border-b last:border-0" key={trade.id}>
              <td className="text-muted-foreground px-3 py-2 tabular-nums">
                {formatTime(trade.executed_at)}
              </td>
              <td className="px-3 py-2">
                <Badge variant="outline">{trade.strategy_name}</Badge>
              </td>
              <td className="px-3 py-2 font-medium">{trade.symbol}</td>
              <td className="px-3 py-2 capitalize">{trade.side}</td>
              <td className="px-3 py-2 tabular-nums">{trade.quantity}</td>
              <td className="px-3 py-2 tabular-nums">{trade.price}</td>
              <td className="text-muted-foreground px-3 py-2 tabular-nums">{trade.fee}</td>
              <td className="px-3 py-2 tabular-nums">
                {trade.slippage_bps === null ? (
                  <span className="text-muted-foreground">&mdash;</span>
                ) : (
                  `${trade.slippage_bps.toFixed(1)} bps`
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
