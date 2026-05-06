"use client";

import { Activity, Github } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Hlavička aplikace — branding + GitHub odkaz. */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="container flex h-14 items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/15 text-primary">
            <Activity className="h-4 w-4" strokeWidth={2.5} />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold tracking-tight">Crypto Trading Bot</span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Backtester · v0.1
            </span>
          </div>
        </div>

        <Button variant="ghost" size="sm" asChild>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="gap-2"
            aria-label="GitHub repozitář"
          >
            <Github className="h-4 w-4" />
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </Button>
      </div>
    </header>
  );
}
