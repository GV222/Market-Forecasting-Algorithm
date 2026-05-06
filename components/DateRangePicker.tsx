"use client";

import { format } from "date-fns";
import { cs } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";

import { useBacktestStore } from "@/lib/store";
import {
  PRESET_LABELS,
  PRESET_ORDER,
  validateCustomRange,
  type Preset,
  type RangeMode,
} from "@/lib/dateRange";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

/**
 * DateRangePicker — výběr období backtestu.
 * Dva režimy: rychlé presety (dropdown) nebo vlastní rozsah (dvě data).
 */
export function DateRangePicker() {
  const dateRange = useBacktestStore((s) => s.dateRange);
  const setDateRange = useBacktestStore((s) => s.setDateRange);

  const validationError =
    dateRange.mode === "custom"
      ? validateCustomRange(dateRange.customFrom, dateRange.customTo)
      : null;

  return (
    <div className="space-y-2">
      <Label>Časový rozsah</Label>

      <Tabs
        value={dateRange.mode}
        onValueChange={(v) => setDateRange({ mode: v as RangeMode })}
        className="w-full"
      >
        <TabsList>
          <TabsTrigger value="preset">Rychlý výběr</TabsTrigger>
          <TabsTrigger value="custom">Vlastní</TabsTrigger>
        </TabsList>

        <TabsContent value="preset">
          <Select
            value={dateRange.preset}
            onValueChange={(v) => setDateRange({ preset: v as Preset })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRESET_ORDER.map((p) => (
                <SelectItem key={p} value={p}>
                  {PRESET_LABELS[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </TabsContent>

        <TabsContent value="custom" className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <DateButton
              label="Od"
              date={dateRange.customFrom}
              onChange={(d) => setDateRange({ customFrom: d })}
              disabled={(d) =>
                d > new Date() ||
                (!!dateRange.customTo && d >= dateRange.customTo)
              }
            />
            <DateButton
              label="Do"
              date={dateRange.customTo}
              onChange={(d) => setDateRange({ customTo: d })}
              disabled={(d) =>
                d > new Date() ||
                (!!dateRange.customFrom && d <= dateRange.customFrom)
              }
            />
          </div>

          {validationError && (
            <p className="text-[11px] text-rose-400">{validationError}</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface DateButtonProps {
  label: string;
  date?: Date;
  onChange: (date: Date | undefined) => void;
  disabled?: (date: Date) => boolean;
}

function DateButton({ label, date, onChange, disabled }: DateButtonProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "w-full justify-start gap-2 font-mono text-xs font-normal",
            !date && "text-muted-foreground",
          )}
        >
          <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
          {date ? format(date, "d. MMM yyyy", { locale: cs }) : label}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={onChange}
          disabled={disabled}
          locale={cs}
          defaultMonth={date}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
