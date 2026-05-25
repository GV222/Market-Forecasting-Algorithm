"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import type { Strategy } from "@/lib/strategies/types";
import { DIFFICULTY_EMOJI, DIFFICULTY_LABEL } from "@/lib/strategies/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/**
 * Detailní popis strategie + doporučené použití. Klíč = strategy.id.
 * Texty jsou psané pro laika který nikdy neobchodoval — vysvětlují princip,
 * kdy strategie zabírá a kdy naopak selhává.
 */
const STRATEGY_DETAILS: Record<string, { longDescription: string; recommendedUse: string }> = {
  "sma-crossover": {
    longDescription:
      'SMA Crossover je úplně nejjednodušší trend-following strategie. Sleduje dvě klouzavé průměry — krátkou (rychlou) a dlouhou (pomalou). Když krátká protne dlouhou zdola, znamená to, že nedávný trend zesílil a strategie nakupuje (tzv. "golden cross"). Když protne shora, trend slábne a strategie prodává ("death cross"). Funguje skvěle v jasných trendech, ale na pohyblivých "do strany" trzích generuje hodně falešných signálů.',
    recommendedUse:
      "Nejlépe funguje na dlouhodobých datech (1 rok+) v silných trendech — typicky BTC/ETH na denních svíčkách během býčích nebo medvědích trhů. Vyhněte se choppy bočním trhům, kde generuje whipsaw obchody.",
  },
  rsi: {
    longDescription: `RSI měří rychlost a velikost nedávných cenových změn na škále 0–100. Nad 70 je trh „překoupený" (cena vzrostla příliš rychle), pod 30 „přeprodaný". Strategie obchoduje proti trendu: kupuje, když se RSI vrací z přeprodané zóny (čeká odraz nahoru), prodává při návratu z překoupené. Tomu se říká mean-reversion — sázka na to, že extrémy se vrátí k normálu.`,
    recommendedUse:
      "Funguje dobře na bočních (range-bound) trzích, kde cena oscilduje v kanálu. V silném trendu může RSI zůstat dlouho překoupený nebo přeprodaný — strategie pak sype ztrátové signály proti trendu. Začátečníkům doporučujeme intervaly 1h až 1d.",
  },
  bollinger: {
    longDescription:
      'Bollinger Bands kreslí kolem klouzavého průměru tři čáry: střední pásmo (SMA) a horní/dolní pásmo vzdálené o N standardních odchylek. Šíře pásem se přizpůsobuje volatilitě — v klidných obdobích jsou úzké, v bouřlivých široké. Strategie obchoduje "odraz od pásma": pokud cena protne spodní pásmo a vrací se zpět, kupuje (statisticky byla příliš nízko). Symetricky prodává při návratu z horního pásma.',
    recommendedUse:
      "Optimální na trzích s konstantní volatilitou a bez silného trendu. Na strongly trending trzích cena kráčí po pásmu a strategie generuje špatné signály. Funguje líp na vyšších intervalech (4h, 1d) než na velmi krátkých.",
  },
  macd: {
    longDescription:
      "MACD měří rozdíl mezi rychlou a pomalou EMA. Pokud rozdíl roste (rychlá utíká od pomalé nahoru), momentum sílí směrem nahoru. Signal line je další EMA aplikovaná na MACD line a slouží jako trigger. Když MACD line protne signal line zdola, momentum se právě otočilo nahoru — BUY. Když shora — SELL. Histogram (rozdíl MACD a signalu) ukazuje sílu/slábnutí signálu.",
    recommendedUse:
      "Skvělý na zachycení větších trendových obratů na střednědobých horizontech (týdny až měsíce). Hůř funguje v rychle se měnících bočních trzích, kde generuje hodně whipsaw. Klasické nastavení 12/26/9 je laděné pro denní svíčky akciových trhů — pro krypto bývá vhodné použít rychlejší hodnoty.",
  },
  "mean-reversion": {
    longDescription:
      "Statistická mean-reversion strategie pomocí z-score. Z-score měří, kolik standardních odchylek je aktuální cena od svého klouzavého průměru. Pokud z-score klesne pod −2, cena je extrémně nízko vzhledem k poslední historii — strategie sází na návrat k průměru a kupuje.",
    recommendedUse:
      "Pokročilá strategie pro pochopení statistiky. Vyžaduje stabilní volatilitu. Pro krypto s vysokými režimy volatility může být ošemetná.",
  },
  "ml-predictor": {
    longDescription:
      "Pokročilá experimentální strategie využívající jednoduchý ML model na predikci dalšího pohybu ceny z historických featureů. Není určená pro reálné obchodování — ukazuje jen koncept, jak by se ML dal napojit na backtesting framework.",
    recommendedUse:
      "Pouze edukační. Reálné modely vyžadují cross-validaci, walk-forward testy a velké množství trénovacích dat.",
  },
};

interface StrategyDetailsModalProps {
  strategy: Strategy;
  open: boolean;
  onClose: () => void;
}

export function StrategyDetailsModal({ strategy, open, onClose }: StrategyDetailsModalProps) {
  // Zavření klávesou Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  if (typeof window === "undefined") return null;

  const details = STRATEGY_DETAILS[strategy.id];

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="strategy-modal-title"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border bg-card p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="sm"
          className="absolute right-3 top-3 h-8 w-8 p-0"
          onClick={onClose}
          aria-label="Zavřít"
        >
          <X className="h-4 w-4" />
        </Button>

        <div className="space-y-5">
          <header className="space-y-2 pr-10">
            <h2 id="strategy-modal-title" className="text-xl font-semibold leading-tight">
              {strategy.name}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={strategy.difficulty}>
                {DIFFICULTY_EMOJI[strategy.difficulty]} {DIFFICULTY_LABEL[strategy.difficulty]}
              </Badge>
              {!strategy.implemented && (
                <Badge variant="outline" className="text-muted-foreground">
                  Coming soon
                </Badge>
              )}
            </div>
          </header>

          {details && (
            <section className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Jak funguje
              </h3>
              <p className="text-sm leading-relaxed text-foreground">{details.longDescription}</p>
            </section>
          )}

          {strategy.parameters.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Parametry
              </h3>
              <dl className="space-y-2 text-sm">
                {strategy.parameters.map((p) => (
                  <div
                    key={p.name}
                    className="rounded-md border border-border bg-background/40 p-3"
                  >
                    <dt className="flex items-baseline justify-between gap-2">
                      <span className="font-medium">{p.label}</span>
                      <span className="font-mono text-xs text-muted-foreground">
                        default: {String(p.default)}
                        {p.min !== undefined && p.max !== undefined && (
                          <>
                            {" "}
                            (rozsah {p.min}–{p.max})
                          </>
                        )}
                      </span>
                    </dt>
                    {p.description && (
                      <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {p.description}
                      </dd>
                    )}
                  </div>
                ))}
              </dl>
            </section>
          )}

          {details && (
            <section className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Doporučené použití
              </h3>
              <p className="text-sm leading-relaxed text-foreground">{details.recommendedUse}</p>
            </section>
          )}

          <footer className="flex justify-end pt-2">
            <Button onClick={onClose}>Rozumím</Button>
          </footer>
        </div>
      </div>
    </div>,
    document.body,
  );
}
