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

/** Předdefinované páry pro Týden 1 — jen ty likvidní na Binance. */
const SYMBOLS = [
  { value: "BTCUSDT", label: "BTC / USDT", note: "Bitcoin" },
  { value: "ETHUSDT", label: "ETH / USDT", note: "Ethereum" },
  { value: "SOLUSDT", label: "SOL / USDT", note: "Solana" },
  { value: "BNBUSDT", label: "BNB / USDT", note: "BNB" },
];

export function SymbolPicker() {
  const symbol = useBacktestStore((s) => s.symbol);
  const setSymbol = useBacktestStore((s) => s.setSymbol);

  return (
    <div className="space-y-2">
      <Label htmlFor="symbol-picker">Obchodní pár</Label>
      <Select value={symbol} onValueChange={setSymbol}>
        <SelectTrigger id="symbol-picker" className="font-mono">
          <SelectValue placeholder="Vyber pár" />
        </SelectTrigger>
        <SelectContent>
          {SYMBOLS.map((s) => (
            <SelectItem key={s.value} value={s.value} className="font-mono">
              <div className="flex items-baseline gap-2">
                <span>{s.label}</span>
                <span className="text-xs text-muted-foreground font-sans">{s.note}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
