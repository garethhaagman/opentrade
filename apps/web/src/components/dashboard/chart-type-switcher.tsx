import * as React from "react";
import { Button } from "@/components/ui/button";
import type { ChartType } from "@/hooks/use-dashboard-filters";

const OPTIONS: { label: string; value: ChartType }[] = [
  { label: "Line", value: "line" },
  { label: "Area", value: "area" },
  { label: "Bar", value: "bar" },
];

function ChartTypeButton({
  option,
  active,
  onSelect,
}: {
  option: { label: string; value: ChartType };
  active: boolean;
  onSelect: (type: ChartType) => void;
}) {
  const handleClick = React.useCallback(() => onSelect(option.value), [onSelect, option.value]);
  return (
    <Button onClick={handleClick} size="sm" variant={active ? "default" : "outline"}>
      {option.label}
    </Button>
  );
}

export function ChartTypeSwitcher({
  value,
  onChange,
}: {
  value: ChartType;
  onChange: (type: ChartType) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {OPTIONS.map((opt) => (
        <ChartTypeButton
          active={value === opt.value}
          key={opt.value}
          onSelect={onChange}
          option={opt}
        />
      ))}
    </div>
  );
}
