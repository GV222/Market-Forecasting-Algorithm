import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Sloučení Tailwind tříd s deduplikací — používáno všemi shadcn komponentami. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formátování ceny / hodnoty na lokalizovaný string s pevným počtem desetinných míst. */
export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("cs-CZ", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Formátování procent (vstup je už hodnota v procentech, např. 12.34 → "12,34 %"). */
export function formatPercent(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  return `${value >= 0 ? "+" : ""}${value.toFixed(decimals).replace(".", ",")} %`;
}

/** Formátování unix timestampu (sekundy nebo ms) na lokalizované datum a čas. */
export function formatTime(timestamp: number): string {
  // Pokud je číslo malé, je v sekundách — převedeme na ms
  const ms = timestamp < 1e12 ? timestamp * 1000 : timestamp;
  return new Date(ms).toLocaleString("cs-CZ", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
