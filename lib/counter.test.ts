import { describe, expect, it } from "vitest";

import {
  formatDuration,
  getCounterState,
  getSuggestionChars,
  getSuggestionWarnings,
  getTotalDurationMs,
  sanitizeSuggestion,
  type CounterSettings,
} from "@/lib/counter";

const fast: CounterSettings = {
  countsPerSet: 20,
  countLengthSec: 0.5,
  readySec: 5,
  totalSets: 2,
  restSec: 30,
};

describe("getCounterState", () => {
  it("시작 직후에는 준비 단계이고 READY TIME부터 1초씩 줄어든다", () => {
    expect(getCounterState(fast, 0)).toMatchObject({ phase: "ready", set: 1, remainingSec: 5 });
    expect(getCounterState(fast, 1000)).toMatchObject({ phase: "ready", remainingSec: 4 });
    expect(getCounterState(fast, 4999)).toMatchObject({ phase: "ready", remainingSec: 1 });
  });

  it("준비가 끝나면 COUNT가 20에서 시작해 0.5초마다 1씩 줄어 1에서 끝난다", () => {
    expect(getCounterState(fast, 5000)).toMatchObject({ phase: "set", set: 1, count: 20 });
    expect(getCounterState(fast, 5499)).toMatchObject({ count: 20 });
    expect(getCounterState(fast, 5500)).toMatchObject({ count: 19 });
    expect(getCounterState(fast, 5000 + 19 * 500)).toMatchObject({ phase: "set", count: 1 });
  });

  it("세트가 끝나면 휴식하고, 휴식 동안 SET은 다음 세트 번호를 가리킨다", () => {
    expect(getCounterState(fast, 15000)).toMatchObject({ phase: "rest", set: 2, remainingSec: 30 });
    expect(getCounterState(fast, 44999)).toMatchObject({ phase: "rest", remainingSec: 1 });
    expect(getCounterState(fast, 45000)).toMatchObject({ phase: "set", set: 2, count: 20, countIndex: 0 });
  });

  it("마지막 세트의 마지막 카운트가 끝나면 휴식 없이 완료된다", () => {
    expect(getCounterState(fast, 54999)).toMatchObject({ phase: "set", set: 2, count: 1 });
    expect(getCounterState(fast, 55000)).toMatchObject({ phase: "done" });
  });

  it("세트마다 카운트 위치가 0부터 다시 시작한다", () => {
    expect(getCounterState(fast, 5000 + 19 * 500).countIndex).toBe(19);
    expect(getCounterState(fast, 45000 + 3 * 500).countIndex).toBe(3);
  });
});

describe("소요 시간", () => {
  it("준비 5초, 0.5초×20카운트, 2세트, 휴식 30초는 0:55가 걸린다", () => {
    expect(getTotalDurationMs(fast)).toBe(55000);
    expect(formatDuration(55000)).toBe("0:55");
  });

  it("1분이 넘으면 분:초 두 자리로 표시한다", () => {
    expect(formatDuration(125000)).toBe("2:05");
  });
});

describe("자기암시", () => {
  it("한글이 아닌 글자는 지우고 띄어쓰기는 남긴다", () => {
    expect(sanitizeSuggestion("넌 할 수 있어 abc123!?")).toBe("넌 할 수 있어 ");
  });

  it("조합 중인 자모는 지우지 않는다", () => {
    expect(sanitizeSuggestion("넌할ㅅ")).toBe("넌할ㅅ");
  });

  it("띄어쓰기를 빼고 완성된 글자만 앞에서 COUNTS 글자까지 쓴다", () => {
    expect(getSuggestionChars("넌 할 수 있어", 20)).toEqual(["넌", "할", "수", "있", "어"]);
    const long = "오늘도포기하지않고끝까지해내는나는정말멋진사람이다";
    expect(getSuggestionChars(long, 20)).toEqual([..."오늘도포기하지않고끝까지해내는나는정말멋"]);
  });

  it("5글자 문구와 COUNTS 20이면 나누어떨어져 경고가 없다", () => {
    expect(getSuggestionWarnings("넌 할 수 있어", 20)).toEqual({ overLimit: false, mayCut: false });
  });

  it("8글자 문구와 COUNTS 20이면 끊김 경고가 난다", () => {
    expect(getSuggestionWarnings("넌할수있어파이팅", 20)).toEqual({ overLimit: false, mayCut: true });
  });

  it("COUNTS를 넘는 문구는 초과 경고가 나고, 앞 20글자는 20으로 나누어떨어져 끊김 경고는 없다", () => {
    expect(getSuggestionWarnings("오늘도포기하지않고끝까지해내는나는정말멋진사람이다", 20)).toEqual({
      overLimit: true,
      mayCut: false,
    });
  });

  it("빈 문구는 경고가 없다", () => {
    expect(getSuggestionWarnings("  ", 20)).toEqual({ overLimit: false, mayCut: false });
  });
});
