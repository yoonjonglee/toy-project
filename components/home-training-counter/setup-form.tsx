"use client";

import { PlayIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { CounterSettings } from "@/lib/counter";
import { cn } from "@/lib/utils";

export const OPTIONS = {
  countsPerSet: [20, 30, 40, 60],
  countLengthSec: [0.5, 1, 1.5, 2],
  readySec: [5, 10, 20, 30, 60],
  restSec: [30, 60, 90, 120],
} as const;

const SET_ITEMS = Array.from({ length: 20 }, (_, i) => ({ value: i + 1, label: `${i + 1}세트` }));

function OptionField({
  label,
  hint,
  options,
  value,
  format,
  onChange,
}: {
  label: string;
  hint: string;
  options: readonly number[];
  value: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <Field>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </div>
      <ToggleGroup
        aria-label={label}
        variant="outline"
        spacing={0}
        className="w-full"
        value={[String(value)]}
        onValueChange={(next) => {
          if (next.length > 0) onChange(Number(next[next.length - 1]));
        }}
      >
        {options.map((option) => (
          <ToggleGroupItem
            key={option}
            value={String(option)}
            className="flex-1 aria-pressed:shadow-[inset_0_-2px_0_var(--color-primary)]"
          >
            {format(option)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );
}

export function SetupForm({
  settings,
  suggestion,
  suggestionLength,
  onSettingsChange,
  onSuggestionChange,
  onClear,
  onStart,
}: {
  settings: CounterSettings;
  suggestion: string;
  suggestionLength: number;
  onSettingsChange: (settings: CounterSettings) => void;
  onSuggestionChange: (value: string) => void;
  onClear: () => void;
  onStart: () => void;
}) {
  const set = <K extends keyof CounterSettings>(key: K, value: CounterSettings[K]) =>
    onSettingsChange({ ...settings, [key]: value });
  const seconds = (v: number) => `${v}초`;
  const overLimit = suggestionLength > settings.countsPerSet;

  return (
    <div className="flex flex-1 flex-col gap-6">
      <FieldGroup>
        <OptionField
          label="COUNTS in 1 SET"
          hint="1세트 카운트 수"
          options={OPTIONS.countsPerSet}
          value={settings.countsPerSet}
          format={(v) => `${v}개`}
          onChange={(v) => set("countsPerSet", v)}
        />
        <OptionField
          label="COUNT LENGTH"
          hint="1카운트 길이"
          options={OPTIONS.countLengthSec}
          value={settings.countLengthSec}
          format={(v) => `${v.toFixed(1)}초`}
          onChange={(v) => set("countLengthSec", v)}
        />
        <OptionField
          label="READY TIME"
          hint="첫 세트 전 대기"
          options={OPTIONS.readySec}
          value={settings.readySec}
          format={seconds}
          onChange={(v) => set("readySec", v)}
        />
        <Field>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium">TOTAL SETS</span>
            <span className="text-xs text-muted-foreground">전체 세트 수</span>
          </div>
          <Select
            items={SET_ITEMS}
            value={settings.totalSets}
            onValueChange={(v) => {
              if (typeof v === "number") set("totalSets", v);
            }}
          >
            <SelectTrigger aria-label="TOTAL SETS" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SET_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <OptionField
          label="REST TIME"
          hint="세트 사이 휴식"
          options={OPTIONS.restSec}
          value={settings.restSec}
          format={seconds}
          onChange={(v) => set("restSec", v)}
        />
        <FieldSeparator />
        <Field data-invalid={overLimit || undefined}>
          <div className="flex items-baseline justify-between gap-2">
            <FieldLabel htmlFor="suggestion">자기암시</FieldLabel>
            <span className={cn("text-xs text-muted-foreground", overLimit && "text-destructive")}>
              {suggestionLength} / {settings.countsPerSet}자
            </span>
          </div>
          <Input
            id="suggestion"
            autoComplete="off"
            placeholder="예: 넌할수있어끝까지가보자"
            value={suggestion}
            aria-invalid={overLimit || undefined}
            onChange={(e) => onSuggestionChange(e.target.value)}
          />
          <FieldDescription>
            한글만 입력할 수 있고, 띄어쓰기는 세지 않습니다. 매 카운트마다 한 글자씩 보여 줍니다.
          </FieldDescription>
        </Field>
      </FieldGroup>
      <div className="sticky bottom-0 mt-auto grid grid-cols-[1fr_2fr] gap-2.5 bg-background py-3">
        <Button variant="outline" size="lg" className="h-11" onClick={onClear}>
          지우기
        </Button>
        <Button size="lg" className="h-11" onClick={onStart}>
          <PlayIcon data-icon="inline-start" />
          시작
        </Button>
      </div>
    </div>
  );
}
