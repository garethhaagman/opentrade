import type { Strategy, StrategyId } from "@opentrade/types";
import * as React from "react";
import { Button } from "@/components/ui/button";
import type { DatePreset, DateRange } from "@/hooks/use-dashboard-filters";
import { cn } from "@/lib/utils";

const PRESET_OPTIONS: { label: string; value: DatePreset }[] = [
  { label: "7d", value: "7d" },
  { label: "30d", value: "30d" },
  { label: "90d", value: "90d" },
  { label: "Custom", value: "custom" },
];

interface FilterBarProps {
  dateRange: DateRange;
  onCustomRangeChange: (range: DateRange) => void;
  onPresetChange: (preset: DatePreset) => void;
  onStrategyIdsChange: (ids: StrategyId[]) => void;
  onSymbolChange: (symbol: string) => void;
  preset: DatePreset;
  selectedStrategyIds: StrategyId[];
  strategies: Strategy[];
  symbol: string;
}

function StrategyChip({
  strategy,
  selected,
  onToggle,
}: {
  strategy: Strategy;
  selected: boolean;
  onToggle: (id: StrategyId) => void;
}) {
  const handleClick = React.useCallback(() => onToggle(strategy.id), [onToggle, strategy.id]);
  return (
    <button
      className={cn(
        "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
        selected
          ? "border-transparent bg-[var(--chart-1)] text-white"
          : "border-border hover:bg-muted text-foreground"
      )}
      onClick={handleClick}
      type="button"
    >
      {strategy.name}
    </button>
  );
}

function PresetButton({
  option,
  active,
  onSelect,
}: {
  option: { label: string; value: DatePreset };
  active: boolean;
  onSelect: (preset: DatePreset) => void;
}) {
  const handleClick = React.useCallback(() => onSelect(option.value), [onSelect, option.value]);
  return (
    <Button onClick={handleClick} size="sm" variant={active ? "default" : "outline"}>
      {option.label}
    </Button>
  );
}

function CustomRangeInputs({
  dateRange,
  onCustomRangeChange,
}: {
  dateRange: DateRange;
  onCustomRangeChange: (range: DateRange) => void;
}) {
  const handleStartChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onCustomRangeChange({ ...dateRange, start: new Date(e.target.value).toISOString() });
    },
    [dateRange, onCustomRangeChange]
  );
  const handleEndChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onCustomRangeChange({ ...dateRange, end: new Date(e.target.value).toISOString() });
    },
    [dateRange, onCustomRangeChange]
  );

  return (
    <div className="flex items-center gap-1.5">
      <input
        className="border-border h-8 rounded-md border bg-transparent px-2 text-xs"
        onChange={handleStartChange}
        type="date"
        value={dateRange.start.slice(0, 10)}
      />
      <span className="text-muted-foreground text-xs">to</span>
      <input
        className="border-border h-8 rounded-md border bg-transparent px-2 text-xs"
        onChange={handleEndChange}
        type="date"
        value={dateRange.end.slice(0, 10)}
      />
    </div>
  );
}

/** One row, above the charts; scopes every chart/stat/table below it. See dataviz skill's interaction.md. */
export function FilterBar({
  strategies,
  selectedStrategyIds,
  onStrategyIdsChange,
  symbol,
  onSymbolChange,
  preset,
  onPresetChange,
  dateRange,
  onCustomRangeChange,
}: FilterBarProps) {
  const toggleStrategy = React.useCallback(
    (id: StrategyId) => {
      onStrategyIdsChange(
        selectedStrategyIds.includes(id)
          ? selectedStrategyIds.filter((s) => s !== id)
          : [...selectedStrategyIds, id]
      );
    },
    [onStrategyIdsChange, selectedStrategyIds]
  );

  const handleSymbolChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => onSymbolChange(e.target.value.toUpperCase()),
    [onSymbolChange]
  );

  return (
    <div className="flex flex-wrap items-center gap-3 border-b py-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {strategies.map((strategy) => (
          <StrategyChip
            key={strategy.id}
            onToggle={toggleStrategy}
            selected={selectedStrategyIds.includes(strategy.id)}
            strategy={strategy}
          />
        ))}
      </div>

      <input
        className="border-border placeholder:text-muted-foreground h-8 w-28 rounded-md border bg-transparent px-2 text-xs"
        onChange={handleSymbolChange}
        placeholder="Symbol"
        value={symbol}
      />

      <div className="ml-auto flex items-center gap-1.5">
        {PRESET_OPTIONS.map((opt) => (
          <PresetButton
            active={preset === opt.value}
            key={opt.value}
            onSelect={onPresetChange}
            option={opt}
          />
        ))}
        {preset === "custom" ? (
          <CustomRangeInputs dateRange={dateRange} onCustomRangeChange={onCustomRangeChange} />
        ) : null}
      </div>
    </div>
  );
}
