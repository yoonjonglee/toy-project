"use client";

import { useEffect, useRef, useState } from "react";

import { DoneView } from "@/components/home-training-counter/done-view";
import { RunView } from "@/components/home-training-counter/run-view";
import { SetupForm } from "@/components/home-training-counter/setup-form";
import { ThemeToggle } from "@/components/home-training-counter/theme-toggle";
import { toast } from "@/components/ui/toast";
import {
  getCounterState,
  getSuggestionChars,
  getSuggestionWarnings,
  sanitizeSuggestion,
  type CounterSettings,
} from "@/lib/counter";

const DEFAULT_SETTINGS: CounterSettings = {
  countsPerSet: 20,
  countLengthSec: 1,
  readySec: 10,
  totalSets: 3,
  restSec: 60,
};

const NOTICE_MS = 3000;
const CUT_NOTICE_DELAY_MS = 700;
const TICK_MS = 100;

type Clock = { accumulatedMs: number; runningSince: number | null };

function elapsedMs(clock: Clock, now: number) {
  return clock.accumulatedMs + (clock.runningSince === null ? 0 : now - clock.runningSince);
}

function pauseClock(clock: Clock, now: number): Clock {
  return { accumulatedMs: elapsedMs(clock, now), runningSince: null };
}

function useSuggestionNotices(suggestion: string, countsPerSet: number) {
  const reported = useRef({ overLimit: false, mayCut: false });

  useEffect(() => {
    const { overLimit, mayCut } = getSuggestionWarnings(suggestion, countsPerSet);
    if (overLimit && !reported.current.overLimit) {
      toast.add({ title: `${countsPerSet}의 선택 숫자를 넘어간 문구는 표시 되지 않습니다`, timeout: NOTICE_MS });
    }
    reported.current.overLimit = overLimit;

    // Wait for typing to settle: the remainder flips on almost every keystroke.
    const timer = setTimeout(() => {
      if (mayCut && !reported.current.mayCut) {
        toast.add({ title: "자기암시 문구 표시가 중간에 끊길 수 있습니다", timeout: NOTICE_MS });
      }
      reported.current.mayCut = mayCut;
    }, CUT_NOTICE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [suggestion, countsPerSet]);

  return () => {
    reported.current = { overLimit: false, mayCut: false };
  };
}

function useScreenWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let released = false;
    const acquire = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock
        .request("screen")
        .then((s) => {
          if (released) s.release();
          else sentinel = s;
        })
        .catch(() => {});
    };
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", acquire);
      sentinel?.release();
    };
  }, [active]);
}

export function HomeTrainingCounter() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [suggestion, setSuggestion] = useState("");
  const [screen, setScreen] = useState<"setup" | "run">("setup");
  const [clock, setClock] = useState<Clock>({ accumulatedMs: 0, runningSince: null });
  const [now, setNow] = useState(0);
  const [stopDialog, setStopDialog] = useState<{ open: boolean; wasPaused: boolean }>({
    open: false,
    wasPaused: false,
  });
  const resetNotices = useSuggestionNotices(suggestion, settings.countsPerSet);

  const state = getCounterState(settings, elapsedMs(clock, now));
  const done = screen === "run" && state.phase === "done";
  const running = screen === "run" && clock.runningSince !== null && !done;

  useScreenWakeLock(screen === "run" && !done);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, [running]);

  const start = () => {
    const t = Date.now();
    setNow(t);
    setClock({ accumulatedMs: 0, runningSince: t });
    setScreen("run");
  };

  const togglePause = () => {
    const t = Date.now();
    setNow(t);
    setClock((c) => (c.runningSince === null ? { ...c, runningSince: t } : pauseClock(c, t)));
  };

  const requestStop = () => {
    const t = Date.now();
    setNow(t);
    setStopDialog({ open: true, wasPaused: clock.runningSince === null });
    setClock((c) => (c.runningSince === null ? c : pauseClock(c, t)));
  };

  const cancelStop = () => {
    const t = Date.now();
    setNow(t);
    if (!stopDialog.wasPaused) setClock((c) => ({ ...c, runningSince: t }));
    setStopDialog({ open: false, wasPaused: false });
  };

  const confirmStop = () => {
    setStopDialog({ open: false, wasPaused: false });
    setClock({ accumulatedMs: 0, runningSince: null });
    setScreen("setup");
  };

  const clear = () => {
    resetNotices();
    setSettings(DEFAULT_SETTINGS);
    setSuggestion("");
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-4 pt-4">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold tracking-tight">홈 트레이닝 카운터</h1>
        <ThemeToggle />
      </header>
      {screen === "setup" && (
        <SetupForm
          settings={settings}
          suggestion={suggestion}
          suggestionLength={getSuggestionChars(suggestion, Infinity).length}
          onSettingsChange={setSettings}
          onSuggestionChange={(value) => setSuggestion(sanitizeSuggestion(value))}
          onClear={clear}
          onStart={start}
        />
      )}
      {screen === "run" && !done && (
        <RunView
          settings={settings}
          state={state}
          chars={getSuggestionChars(suggestion, settings.countsPerSet)}
          paused={clock.runningSince === null}
          stopDialogOpen={stopDialog.open}
          onTogglePause={togglePause}
          onStopRequest={requestStop}
          onStopCancel={cancelStop}
          onStopConfirm={confirmStop}
        />
      )}
      {done && <DoneView settings={settings} onBack={confirmStop} />}
    </main>
  );
}
