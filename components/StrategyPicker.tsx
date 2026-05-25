"use client";

import { useState } from "react";
import { HelpCircle } from "lucide-react";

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
import { Button } from "@/components/ui/button";
import { StrategyDetailsModal } from "@/components/StrategyDetailsModal";

/** Výběr strategie + difficulty badge + tlačítko pro detail v modalu. */
export function StrategyPicker() {
  const strategyId = useBacktestStore((s) => s.strategyId);
  const setStrategyId = useBacktestStore((s) => s.setStrategyId);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const selected = strategies.find((s) => s.id === strategyId);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor="strategy-picker">Strategie</Label>
        {selected && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
            onClick={() => setDetailsOpen(true)}
            title="Detail strategie a parametry"
            aria-label="Detail strategie"
          >
            <HelpCircle className="h-4 w-4" />
          </Button>
        )}
      </div>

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

      {selected && (
        <StrategyDetailsModal
          strategy={selected}
          open={detailsOpen}
          onClose={() => setDetailsOpen(false)}
        />
      )}
    </div>
  );
}
