import { BrowserRouter, Route, Routes } from "react-router-dom";
import { TradingModeBanner } from "@/components/trading-mode-banner";
import { TradingModeProvider } from "@/hooks/use-trading-mode";
import { DashboardPage } from "@/pages/dashboard-page";
import { StrategiesPage } from "@/pages/strategies-page";

export function App() {
  return (
    <TradingModeProvider>
      <BrowserRouter>
        <TradingModeBanner />
        <Routes>
          <Route element={<StrategiesPage />} path="/" />
          <Route element={<StrategiesPage />} path="/strategies" />
          <Route element={<DashboardPage />} path="/dashboard" />
        </Routes>
      </BrowserRouter>
    </TradingModeProvider>
  );
}
