"use client";

import { useBacktestStore } from "@/lib/store";
import { strategies } from "@/lib/strategies";
import { DIFFICULTY_EMOJI, DIFFICULTY_LABEL } from "@/lib/strategies/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

/** Výběr strategie + dynamické difficulty badge a "Coming soon" placeholder. */
export function StrategyPicker() {
  const strategyId = useBacktestStore((s) => s.strategyId);
  const setStrategyId = useBacktestStore((s) => s.setStrategyId);

  const selected = strategies.find((s) => s.id === strategyId);

  return (
    <div className="space-y-2">
      <Label htmlFor="strategy-picker">Strategie</Label>
      <Select value={strategyId} onValueChange={setStrategyId}>
        <SelectTrigger id="strategy-picker">
          <SelectValue placeholder="Vyber strategii" />
        </SelectTrigger>
        <SelectContent className="max-w-[420px]">
          {strategies.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              <div className="flex items-center gap-2">
                <span aria-hidden>{DIFFICULTY_EMOJI[s.difficulty]}</span>
                <span>{s.name}</span>
                {!s.implemented && (
                  <span className="text-xs text-muted-foreground">(Coming soon)</span>
                )}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {selected && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Badge variant={selected.difficulty}>
            {DIFFICULTY_EMOJI[selected.difficulty]} {DIFFICULTY_LABEL[selected.difficulty]}
          </Badge>
          {!selected.implemented && (
            <Badge variant="outline" className="text-muted-foreground">
              Coming soon
            </Badge>
          )}
          <p className="w-full pt-1 text-xs leading-relaxed text-muted-foreground">
            {selected.description}
          </p>
        </div>
      )}
    </div>
  );
}
