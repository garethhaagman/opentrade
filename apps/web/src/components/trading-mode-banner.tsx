import { Button } from "@/components/ui/button";
import { useTradingMode } from "@/hooks/use-trading-mode";
import { cn } from "@/lib/utils";

/**
 * Persistent, high-contrast, text-labeled banner -- never scrolls out of
 * view -- so the owner's spatial memory of "what live mode looks like" is a
 * second line of defense beyond reading labels. See
 * plan/trading/live-vs-sandbox-mode.md "Visual design requirement".
 */
export function TradingModeBanner() {
  const { mode, requestLiveMode, enterSandboxMode, pendingLiveConfirmation, confirmLiveStepUp } =
    useTradingMode();

  return (
    <>
      <div
        className={cn(
          "sticky top-0 z-50 flex items-center justify-between gap-3 border-b px-4 py-2 text-sm font-semibold",
          mode === "live" ? "bg-live text-live-foreground" : "bg-sandbox text-sandbox-foreground"
        )}
      >
        <span>{mode === "live" ? "LIVE — real money" : "SANDBOX — no real money"}</span>
        {mode === "live" ? (
          <Button className="border-current" onClick={enterSandboxMode} size="sm" variant="outline">
            Switch to sandbox
          </Button>
        ) : (
          <Button className="border-current" onClick={requestLiveMode} size="sm" variant="outline">
            Switch to live
          </Button>
        )}
      </div>

      {pendingLiveConfirmation ? (
        <div className="bg-background/80 fixed inset-0 z-[60] flex items-center justify-center">
          <div className="border-live bg-background w-full max-w-sm rounded-lg border p-6 shadow-lg">
            <h2 className="text-live mb-2 text-base font-semibold">Confirm switch to live mode</h2>
            <p className="text-muted-foreground mb-4 text-sm">
              Actions taken in live mode place real orders with real money. Re-authenticate to
              continue (mocked here; real implementation requires password/2FA or biometric step-up,
              see plan/standards/auth.md).
            </p>
            <div className="flex justify-end gap-2">
              <Button onClick={enterSandboxMode} size="sm" variant="ghost">
                Cancel
              </Button>
              <Button onClick={confirmLiveStepUp} size="sm" variant="destructive">
                Confirm and enter live mode
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
