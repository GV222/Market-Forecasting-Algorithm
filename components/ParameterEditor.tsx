"use client";

import { useBacktestStore } from "@/lib/store";
import { getStrategyById } from "@/lib/strategies";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * Dynamicky vykreslí inputy pro parametry vybrané strategie podle
 * `strategy.parameters` schématu. UI tak nemusí o jednotlivých strategiích vědět.
 */
export function ParameterEditor() {
  const strategyId = useBacktestStore((s) => s.strategyId);
  const parameters = useBacktestStore((s) => s.parameters);
  const setParameter = useBacktestStore((s) => s.setParameter);

  const strategy = getStrategyById(strategyId);
  if (!strategy || strategy.parameters.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Tato strategie nemá konfigurovatelné parametry.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {strategy.parameters.map((param) => {
        const inputId = `param-${param.name}`;
        const value = parameters[param.name] ?? param.default;

        if (param.type === "select" && param.options) {
          return (
            <div key={param.name} className="space-y-1.5">
              <Label htmlFor={inputId} className="text-xs">
                {param.label}
              </Label>
              <Select
                value={String(value)}
                onValueChange={(v) => setParameter(param.name, v)}
              >
                <SelectTrigger id={inputId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {param.options.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {param.description && (
                <p className="text-[11px] text-muted-foreground">{param.description}</p>
              )}
            </div>
          );
        }

        // Numeric input
        return (
          <div key={param.name} className="space-y-1.5">
            <Label htmlFor={inputId} className="text-xs">
              {param.label}
            </Label>
            <Input
              id={inputId}
              type="number"
              className="font-mono"
              value={value}
              min={param.min}
              max={param.max}
              step={param.step ?? 1}
              onChange={(e) => {
                const num = e.target.valueAsNumber;
                setParameter(param.name, Number.isFinite(num) ? num : param.default);
              }}
              disabled={!strategy.implemented}
            />
            {param.description && (
              <p className="text-[11px] text-muted-foreground">{param.description}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
