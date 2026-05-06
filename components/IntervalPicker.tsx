"use client";

import { useBacktestStore } from "@/lib/store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

/** Pro Týden 1 podporujeme tři intervaly — pokrývají krátko/středně/dlouhodobou perspektivu. */
const INTERVALS = [
  { value: "1h", label: "1 hodina" },
  { value: "4h", label: "4 hodiny" },
  { value: "1d", label: "1 den" },
];

export function IntervalPicker() {
  const interval = useBacktestStore((s) => s.interval);
  const setInterval = useBacktestStore((s) => s.setInterval);

  return (
    <div className="space-y-2">
      <Label htmlFor="interval-picker">Časový interval</Label>
      <Select value={interval} onValueChange={setInterval}>
        <SelectTrigger id="interval-picker" className="font-mono">
          <SelectValue placeholder="Vyber interval" />
        </SelectTrigger>
        <SelectContent>
          {INTERVALS.map((i) => (
            <SelectItem key={i.value} value={i.value} className="font-mono">
              {i.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
