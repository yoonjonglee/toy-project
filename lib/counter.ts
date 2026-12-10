export type CounterSettings = {
  countsPerSet: number;
  countLengthSec: number;
  readySec: number;
  totalSets: number;
  restSec: number;
};

export type CounterPhase = "ready" | "set" | "rest" | "done";

export type CounterState = {
  phase: CounterPhase;
  /** Current set; during rest, the upcoming set. */
  set: number;
  /** Counts left in the current set (N → 1). */
  count: number;
  /** 0-based position of the current count within its set. */
  countIndex: number;
  /** Seconds left in the ready or rest phase. */
  remainingSec: number;
};

export function getCounterState(settings: CounterSettings, elapsedMs: number): CounterState {
  const { countsPerSet, totalSets } = settings;
  const readyMs = settings.readySec * 1000;
  const countMs = settings.countLengthSec * 1000;
  const restMs = settings.restSec * 1000;
  const setMs = countsPerSet * countMs;
  const cycleMs = setMs + restMs;

  if (elapsedMs < readyMs) {
    return {
      phase: "ready",
      set: 1,
      count: countsPerSet,
      countIndex: 0,
      remainingSec: Math.ceil((readyMs - elapsedMs) / 1000),
    };
  }
  if (elapsedMs >= getTotalDurationMs(settings)) {
    return { phase: "done", set: totalSets, count: 0, countIndex: 0, remainingSec: 0 };
  }

  const sinceReady = elapsedMs - readyMs;
  const setIndex = Math.floor(sinceReady / cycleMs);
  const offset = sinceReady - setIndex * cycleMs;

  if (offset < setMs) {
    const countIndex = Math.floor(offset / countMs);
    return {
      phase: "set",
      set: setIndex + 1,
      count: countsPerSet - countIndex,
      countIndex,
      remainingSec: 0,
    };
  }
  return {
    phase: "rest",
    set: setIndex + 2,
    count: countsPerSet,
    countIndex: 0,
    remainingSec: Math.ceil((cycleMs - offset) / 1000),
  };
}

export function getTotalDurationMs(settings: CounterSettings): number {
  const setMs = settings.countsPerSet * settings.countLengthSec * 1000;
  return (
    settings.readySec * 1000 +
    settings.totalSets * setMs +
    (settings.totalSets - 1) * settings.restSec * 1000
  );
}

export function formatDuration(ms: number): string {
  const totalSec = Math.round(ms / 1000);
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, "0")}`;
}

/** Keeps Hangul syllables, in-progress jamo, and spaces. */
export function sanitizeSuggestion(text: string): string {
  return text.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣ\s]/g, "");
}

function syllables(text: string): string[] {
  return text.match(/[가-힣]/g) ?? [];
}

export function getSuggestionChars(text: string, countsPerSet: number): string[] {
  return syllables(text).slice(0, countsPerSet);
}

export function getSuggestionWarnings(
  text: string,
  countsPerSet: number
): { overLimit: boolean; mayCut: boolean } {
  const length = syllables(text).length;
  const used = Math.min(length, countsPerSet);
  return {
    overLimit: length > countsPerSet,
    mayCut: used > 0 && countsPerSet % used !== 0,
  };
}
