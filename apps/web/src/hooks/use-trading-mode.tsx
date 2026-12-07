import * as React from "react";

export type TradingMode = "sandbox" | "live";

interface TradingModeContextValue {
  /** True once step-up re-auth has been confirmed in this flow (mocked here). */
  confirmLiveStepUp: () => void;
  enterSandboxMode: () => void;
  mode: TradingMode;
  pendingLiveConfirmation: boolean;
  /** Requires step-up re-auth before actually switching; see plan/trading/live-vs-sandbox-mode.md. */
  requestLiveMode: () => void;
}

const TradingModeContext = React.createContext<TradingModeContextValue | null>(null);

/**
 * Global, session-level mode: not a data filter. Switching to Live always
 * routes through a pending-confirmation step (step-up re-auth in the real
 * implementation); there is deliberately no direct sandbox->live toggle.
 * See plan/trading/live-vs-sandbox-mode.md.
 */
export function TradingModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = React.useState<TradingMode>("sandbox");
  const [pendingLiveConfirmation, setPendingLiveConfirmation] = React.useState(false);

  const value = React.useMemo<TradingModeContextValue>(
    () => ({
      mode,
      requestLiveMode: () => setPendingLiveConfirmation(true),
      enterSandboxMode: () => {
        setMode("sandbox");
        setPendingLiveConfirmation(false);
      },
      confirmLiveStepUp: () => {
        setMode("live");
        setPendingLiveConfirmation(false);
      },
      pendingLiveConfirmation,
    }),
    [mode, pendingLiveConfirmation]
  );

  return <TradingModeContext.Provider value={value}>{children}</TradingModeContext.Provider>;
}

export function useTradingMode(): TradingModeContextValue {
  const ctx = React.useContext(TradingModeContext);
  if (!ctx) {
    throw new Error("useTradingMode must be used within TradingModeProvider");
  }
  return ctx;
}
