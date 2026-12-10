"use client";

import { PauseIcon, PlayIcon, SquareIcon } from "lucide-react";

import { SevenSegment } from "@/components/home-training-counter/seven-segment";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CounterSettings, CounterState } from "@/lib/counter";
import { cn } from "@/lib/utils";

function Cell({
  label,
  note,
  value,
  digits,
  active,
}: {
  label: string;
  note: string;
  value: number;
  digits?: number;
  active: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "flex flex-col gap-1.5 rounded-xl border bg-card px-3 pt-2.5 pb-3 transition-colors",
        active && "border-primary bg-primary/5 text-primary"
      )}
    >
      <div className="flex justify-between text-[11px] font-semibold tracking-widest text-muted-foreground">
        <span className={cn(active && "text-primary")}>{label}</span>
        <span className="tracking-normal">{note}</span>
      </div>
      <SevenSegment value={value} digits={digits} />
    </div>
  );
}

export function RunView({
  settings,
  state,
  chars,
  paused,
  stopDialogOpen,
  onTogglePause,
  onStopRequest,
  onStopCancel,
  onStopConfirm,
}: {
  settings: CounterSettings;
  state: CounterState;
  chars: string[];
  paused: boolean;
  stopDialogOpen: boolean;
  onTogglePause: () => void;
  onStopRequest: () => void;
  onStopCancel: () => void;
  onStopConfirm: () => void;
}) {
  const { phase } = state;
  const charIndex = chars.length > 0 ? state.countIndex % chars.length : -1;
  const phaseText = {
    ready: (
      <>
        <b className="font-semibold text-foreground">준비</b> · 곧 1세트를 시작합니다
      </>
    ),
    set: (
      <>
        <b className="font-semibold text-foreground">{state.set}세트</b> 진행 중
      </>
    ),
    rest: (
      <>
        <b className="font-semibold text-foreground">휴식</b> · 다음은 {state.set}세트
      </>
    ),
    done: null,
  }[phase];

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="grid grid-cols-2 gap-2.5">
        <Cell label="READY" note="초" value={phase === "ready" ? state.remainingSec : 0} active={phase === "ready"} />
        <Cell label="SET" note={`/ ${settings.totalSets}`} value={state.set} active={phase === "set"} />
        <Cell
          label="COUNT"
          note={`/ ${settings.countsPerSet}`}
          value={phase === "set" ? state.count : settings.countsPerSet}
          active={phase === "set"}
        />
        <Cell
          label="REST"
          note="초"
          value={phase === "rest" ? state.remainingSec : settings.restSec}
          digits={3}
          active={phase === "rest"}
        />
      </div>
      <p className="text-center text-sm text-muted-foreground">{phaseText}</p>
      {paused && (
        <Badge variant="secondary" className="self-center">
          일시정지됨
        </Badge>
      )}
      <div className="flex min-h-44 flex-1 flex-col items-center justify-center gap-3.5">
        <output
          aria-label="현재 글자"
          className={cn(
            "leading-none font-bold tracking-tight",
            phase === "set" ? "text-[7rem]" : "text-4xl font-medium text-muted-foreground"
          )}
        >
          {phase === "set" ? (chars[charIndex] ?? "") : phase === "ready" ? "준비하세요" : "숨 고르기"}
        </output>
        {chars.length > 0 && (
          <div className="flex max-w-xs flex-wrap justify-center gap-1" aria-hidden="true">
            {chars.map((char, i) => (
              <span
                key={i}
                className={cn(
                  "grid h-6.5 w-5.5 place-items-center rounded-md text-sm text-muted-foreground",
                  phase === "set" && i === charIndex && "bg-primary font-semibold text-primary-foreground"
                )}
              >
                {char}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="sticky bottom-0 grid grid-cols-2 gap-2.5 bg-background py-3">
        <Button variant="outline" size="lg" className="h-11" onClick={onStopRequest}>
          <SquareIcon data-icon="inline-start" />
          중단
        </Button>
        <Button size="lg" className="h-11" onClick={onTogglePause}>
          {paused ? <PlayIcon data-icon="inline-start" /> : <PauseIcon data-icon="inline-start" />}
          {paused ? "재개" : "일시정지"}
        </Button>
      </div>
      <AlertDialog open={stopDialogOpen} onOpenChange={(open) => !open && onStopCancel()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>운동을 중단할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              진행 상황은 저장되지 않고 설정 화면으로 돌아갑니다. 입력한 설정은 그대로 남습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>계속하기</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onStopConfirm}>
              중단
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
