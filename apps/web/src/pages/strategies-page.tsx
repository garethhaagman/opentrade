import type { Strategy } from "@opentrade/types";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listStrategies } from "@/lib/strategies";

export function StrategiesPage() {
  const [strategies, setStrategies] = React.useState<Strategy[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    listStrategies()
      .then(setStrategies)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="mb-4 text-xl font-semibold">Strategies</h1>

      {error === null ? null : (
        <p className="text-live text-sm">Failed to load strategies: {error}</p>
      )}
      {strategies === null && error === null ? (
        <p className="text-muted-foreground text-sm">Loading...</p>
      ) : null}
      {strategies?.length === 0 ? (
        <p className="text-muted-foreground text-sm">No strategies yet.</p>
      ) : null}

      <div className="flex flex-col gap-3">
        {strategies?.map((strategy) => (
          <Card key={strategy.id}>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{strategy.name}</CardTitle>
              <Badge variant="outline">{strategy.status}</Badge>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                {strategy.description ?? "No description."}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
