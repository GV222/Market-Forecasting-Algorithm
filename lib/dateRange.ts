/**
 * Pomocné funkce a typy pro výběr časového rozsahu backtestu.
 *
 * Časy jsou všude v unix milisekundách, aby šly přímo posílat do Binance API.
 * `Candle.time` je naopak v sekundách (Lightweight Charts konvence) — konverze
 * se děje až ve vrstvě API route / klientského fetcheru.
 */

/** Předdefinované rozsahy v sidebaru. */
export type Preset = "7d" | "30d" | "90d" | "6m" | "1y" | "2y" | "max";

/** Režim picker — buď preset nebo vlastní rozsah. */
export type RangeMode = "preset" | "custom";

export interface DateRange {
  mode: RangeMode;
  preset: Preset;
  customFrom?: Date;
  customTo?: Date;
}

/** Lidsky čitelné popisky pro dropdown. */
export const PRESET_LABELS: Record<Preset, string> = {
  "7d": "Posledních 7 dní",
  "30d": "Posledních 30 dní",
  "90d": "Posledních 90 dní",
  "6m": "Posledních 6 měsíců",
  "1y": "Poslední rok",
  "2y": "Poslední 2 roky",
  max: "Maximum (~5 let)",
};

/** Pořadí presetů v UI dropdownu. */
export const PRESET_ORDER: Preset[] = ["7d", "30d", "90d", "6m", "1y", "2y", "max"];

/** Maximální povolený rozsah backtestu — chrání před runaway paginací. */
export const MAX_RANGE_MS = 5 * 365 * 24 * 60 * 60 * 1000; // ~5 let

/** Mapování intervalu na milisekundy (potřeba pro odhad počtu svíček). */
export function intervalToMs(interval: string): number {
  const map: Record<string, number> = {
    "1m": 60_000,
    "3m": 180_000,
    "5m": 300_000,
    "15m": 900_000,
    "30m": 1_800_000,
    "1h": 3_600_000,
    "2h": 7_200_000,
    "4h": 14_400_000,
    "6h": 21_600_000,
    "8h": 28_800_000,
    "12h": 43_200_000,
    "1d": 86_400_000,
    "3d": 259_200_000,
    "1w": 604_800_000,
    "1M": 2_592_000_000, // ~30 dní
  };
  return map[interval] ?? 86_400_000;
}

/** Spočítá startTime/endTime (v ms) pro vybraný preset. */
export function presetToRange(
  preset: Preset,
  now: Date = new Date(),
): { startTime: number; endTime: number } {
  const endTime = now.getTime();
  const days: Record<Preset, number> = {
    "7d": 7,
    "30d": 30,
    "90d": 90,
    "6m": 180,
    "1y": 365,
    "2y": 730,
    max: 5 * 365,
  };
  const startTime = endTime - days[preset] * 86_400_000;
  return { startTime, endTime };
}

/** Převede `DateRange` na konkrétní startTime/endTime. */
export function rangeToTimestamps(range: DateRange): { startTime: number; endTime: number } {
  if (range.mode === "preset") return presetToRange(range.preset);
  if (!range.customFrom || !range.customTo) return presetToRange(range.preset);
  return {
    startTime: range.customFrom.getTime(),
    endTime: range.customTo.getTime(),
  };
}

/** Odhadne kolik svíček rozsah pokryje (před voláním API). */
export function expectedCandleCount(start: number, end: number, interval: string): number {
  return Math.max(0, Math.ceil((end - start) / intervalToMs(interval)));
}

/** Odhadne počet dávek (1000 svíček/dávka) pro progress UI. */
export function expectedBatches(
  start: number,
  end: number,
  interval: string,
  batchSize = 1000,
): number {
  return Math.max(1, Math.ceil(expectedCandleCount(start, end, interval) / batchSize));
}

/** Validace vlastního rozsahu — vrátí chybovou hlášku nebo null. */
export function validateCustomRange(from?: Date, to?: Date): string | null {
  if (!from || !to) return 'Zadejte „Od" i „Do" datum.';
  if (from.getTime() >= to.getTime()) return '„Od" musí být před „Do".';
  if (to.getTime() > Date.now() + 86_400_000) return '„Do" nesmí být v budoucnosti.';
  if (to.getTime() - from.getTime() > MAX_RANGE_MS) return "Maximální rozsah je 5 let.";
  return null;
}

/** Lokalizovaný popisek rozsahu nad cenovým grafem. */
export function formatRangeLabel(start: number, end: number, candleCount?: number): string {
  const fmt = (ms: number) =>
    new Date(ms).toLocaleDateString("cs-CZ", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const days = Math.max(0, Math.round((end - start) / 86_400_000));
  const base = `${fmt(start)} — ${fmt(end)}`;
  const dayLabel = `${days} ${plural(days, "den", "dny", "dní")}`;
  if (candleCount !== undefined) {
    return `${base} · ${dayLabel} · ${candleCount.toLocaleString("cs-CZ")} svíček`;
  }
  return `${base} · ${dayLabel}`;
}

/** Český plural (pro 1 / 2-4 / 5+). */
function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}
