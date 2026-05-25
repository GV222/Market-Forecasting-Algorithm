"use client";

import { useMemo } from "react";
import { Sparkles, Check } from "lucide-react";

import { useBacktestStore } from "@/lib/store";
import { getStrategyById } from "@/lib/strategies";
import {
  candleCountForRange,
  paramsMatchSuggestion,
  suggestParams,
} from "@/lib/strategies/suggestParams";
import { rangeToTimestamps } from "@/lib/dateRange";
import { Button } from "@/components/ui/button";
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
 * `strategy.parameters` schématu. Pod inputy nabízí tlačítko pro inteligentní
 * návrh parametrů podle délky vybraného backtestu.
 */
export function ParameterEditor() {
  const strategyId = useBacktestStore((s) => s.strategyId);
  const parameters = useBacktestStore((s) => s.parameters);
  const setParameter = useBacktestStore((s) => s.setParameter);
  const setParameters = useBacktestStore((s) => s.setParameters);
  const dateRange = useBacktestStore((s) => s.dateRange);
  const interval = useBacktestStore((s) => s.interval);

  const strategy = getStrategyById(strategyId);

  // Spočítáme očekávaný počet svíček pro aktuální rozsah + interval.
  const candleCount = useMemo(() => {
    const { startTime, endTime } = rangeToTimestamps(dateRange);
    return candleCountForRange(startTime, endTime, interval);
  }, [dateRange, interval]);

  const suggestion = useMemo(
    () => suggestParams(strategyId, candleCount),
    [strategyId, candleCount],
  );

  const isOptimal = useMemo(
    () => paramsMatchSuggestion(parameters, suggestion),
    [parameters, suggestion],
  );

  if (!strategy || strategy.parameters.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Tato strategie nemá konfigurovatelné parametry.
      </p>
    );
  }

  const hasSuggestion = Object.keys(suggestion).length > 0;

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

      {hasSuggestion && strategy.implemented && (
        <div className="space-y-1.5 border-t border-border pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full gap-2"
            onClick={() => setParameters(suggestion)}
            title="Navrhne parametry vhodné pro délku vybraného backtestu. Krátké období = citlivější parametry, dlouhé = stabilnější."
          >
            <Sparkles className="h-3.5 w-3.5" />
            Navrhnout pro vybrané období
          </Button>
          {isOptimal ? (
            <p className="flex items-center gap-1.5 text-[11px] text-emerald-500">
              <Check className="h-3 w-3" />
              Optimální pro tento rozsah ({candleCount.toLocaleString("cs-CZ")} svíček)
            </p>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              Pro {candleCount.toLocaleString("cs-CZ")} svíček doporučujeme jiné hodnoty.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
