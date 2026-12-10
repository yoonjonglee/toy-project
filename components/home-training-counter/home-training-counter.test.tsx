import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HomeTrainingCounter } from "@/components/home-training-counter/home-training-counter";
import { Toaster } from "@/components/ui/toast";

function setup() {
  render(
    <Toaster>
      <HomeTrainingCounter />
    </Toaster>
  );
}

function choose(group: string, option: string) {
  fireEvent.click(within(screen.getByRole("group", { name: group })).getByRole("button", { name: option }));
}

function typeSuggestion(value: string) {
  fireEvent.change(screen.getByLabelText("자기암시"), { target: { value } });
}

/** Hidden-inclusive: the modal stop dialog hides the board from the accessibility tree. */
function segment(cell: string) {
  return within(screen.getByRole("group", { name: cell, hidden: true })).getByRole("img", { hidden: true }).getAttribute("aria-label");
}

function currentChar() {
  return screen.getByRole("status", { name: "현재 글자" }).textContent;
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function start() {
  fireEvent.click(screen.getByRole("button", { name: "시작" }));
}

/** 준비 5초, 0.5초×20카운트, 휴식 30초. TOTAL SETS는 기본값 3. */
function chooseFastSettings() {
  choose("COUNTS in 1 SET", "20개");
  choose("COUNT LENGTH", "0.5초");
  choose("READY TIME", "5초");
  choose("REST TIME", "30초");
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("설정 화면", () => {
  it("처음에는 기본값 20개·1.0초·10초·3세트·60초가 선택되어 있다", () => {
    setup();
    const pressed = (group: string) =>
      within(screen.getByRole("group", { name: group }))
        .getAllByRole("button")
        .filter((b) => b.getAttribute("aria-pressed") === "true")
        .map((b) => b.textContent);
    expect(pressed("COUNTS in 1 SET")).toEqual(["20개"]);
    expect(pressed("COUNT LENGTH")).toEqual(["1.0초"]);
    expect(pressed("READY TIME")).toEqual(["10초"]);
    expect(pressed("REST TIME")).toEqual(["60초"]);
    expect(screen.getByRole("combobox", { name: "TOTAL SETS" })).toHaveTextContent("3세트");
    expect(screen.getByLabelText("자기암시")).toHaveValue("");
  });

  it("자기암시에서 한글이 아닌 글자는 지우고, 띄어쓰기는 남기되 글자 수에 세지 않는다", () => {
    setup();
    typeSuggestion("넌 할 수 있어 abc!");
    expect(screen.getByLabelText("자기암시")).toHaveValue("넌 할 수 있어 ");
    expect(screen.getByText("5 / 20자")).toBeInTheDocument();
  });

  it("COUNTS를 넘는 문구를 입력하면 초과 알림이 3초 동안 뜬다", () => {
    setup();
    typeSuggestion("오늘도포기하지않고끝까지해내는나는정말멋진사람이다");
    expect(screen.getByText("20의 선택 숫자를 넘어간 문구는 표시 되지 않습니다")).toBeInTheDocument();
    advance(3500);
    expect(screen.queryByText("20의 선택 숫자를 넘어간 문구는 표시 되지 않습니다")).not.toBeInTheDocument();
  });

  it("COUNTS가 글자 수로 나누어떨어지지 않으면 끊김 알림이 뜬다", () => {
    setup();
    typeSuggestion("넌할수있어파이팅");
    advance(1000);
    expect(screen.getByText("자기암시 문구 표시가 중간에 끊길 수 있습니다")).toBeInTheDocument();
  });

  it("나누어떨어지는 문구는 끊김 알림이 뜨지 않는다", () => {
    setup();
    typeSuggestion("넌 할 수 있어");
    advance(1000);
    expect(screen.queryByText("자기암시 문구 표시가 중간에 끊길 수 있습니다")).not.toBeInTheDocument();
  });

  it("지우기를 누르면 모든 선택이 기본값으로 돌아가고 자기암시가 비워진다", () => {
    setup();
    chooseFastSettings();
    typeSuggestion("넌할수있어");
    fireEvent.click(screen.getByRole("button", { name: "지우기" }));
    expect(within(screen.getByRole("group", { name: "COUNT LENGTH" })).getByRole("button", { name: "1.0초" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(within(screen.getByRole("group", { name: "READY TIME" })).getByRole("button", { name: "10초" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByLabelText("자기암시")).toHaveValue("");
  });
});

describe("실행 화면", () => {
  it("시작하면 READY TIME부터 1초씩 줄어든다", () => {
    setup();
    choose("READY TIME", "5초");
    start();
    expect(segment("READY")).toBe("5");
    advance(1000);
    expect(segment("READY")).toBe("4");
  });

  it("세트 중에는 COUNT가 20부터 0.5초마다 줄고, 카운트마다 자기암시 다음 글자를 보여 준다", () => {
    setup();
    chooseFastSettings();
    typeSuggestion("넌 할 수 있어");
    start();
    advance(5000);
    expect(segment("COUNT")).toBe("20");
    expect(currentChar()).toBe("넌");
    advance(500);
    expect(segment("COUNT")).toBe("19");
    expect(currentChar()).toBe("할");
    advance(500 * 4);
    expect(currentChar()).toBe("넌");
  });

  it("세트가 끝나면 휴식하고, 다음 세트는 첫 글자부터 시작한다", () => {
    setup();
    chooseFastSettings();
    typeSuggestion("넌할수있어파이팅");
    start();
    advance(5000 + 19 * 500);
    expect(currentChar()).toBe("있");
    advance(500);
    expect(segment("REST")).toBe("30");
    expect(segment("SET")).toBe("2");
    advance(30000);
    expect(segment("COUNT")).toBe("20");
    expect(currentChar()).toBe("넌");
  });

  it("COUNTS를 넘는 문구는 앞 20글자만 보여 준다", () => {
    setup();
    chooseFastSettings();
    typeSuggestion("오늘도포기하지않고끝까지해내는나는정말멋진사람이다");
    start();
    advance(5000 + 19 * 500);
    expect(currentChar()).toBe("멋");
  });

  it("일시정지하면 카운트가 멈추고, 재개하면 멈춘 카운트의 남은 시간부터 이어진다", () => {
    setup();
    chooseFastSettings();
    start();
    advance(5000 + 3 * 500 + 200);
    expect(segment("COUNT")).toBe("17");
    fireEvent.click(screen.getByRole("button", { name: "일시정지" }));
    expect(screen.getByText("일시정지됨")).toBeInTheDocument();
    advance(10000);
    expect(segment("COUNT")).toBe("17");
    fireEvent.click(screen.getByRole("button", { name: "재개" }));
    advance(250);
    expect(segment("COUNT")).toBe("17");
    advance(100);
    expect(segment("COUNT")).toBe("16");
  });

  it("중단을 누르면 확인 창이 뜨고, 계속하기는 이어 가고 중단은 설정을 유지한 채 설정 화면으로 돌아간다", () => {
    setup();
    chooseFastSettings();
    typeSuggestion("넌할수있어");
    start();
    advance(5000);
    fireEvent.click(screen.getByRole("button", { name: "중단" }));
    const dialog = screen.getByRole("alertdialog", { name: "운동을 중단할까요?" });
    advance(2000);
    expect(segment("COUNT")).toBe("20");
    fireEvent.click(within(dialog).getByRole("button", { name: "계속하기" }));
    advance(500);
    expect(segment("COUNT")).toBe("19");

    fireEvent.click(screen.getByRole("button", { name: "중단" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "중단" }));
    advance(500);
    expect(screen.getByRole("button", { name: "시작" })).toBeInTheDocument();
    expect(within(screen.getByRole("group", { name: "COUNT LENGTH" })).getByRole("button", { name: "0.5초" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByLabelText("자기암시")).toHaveValue("넌할수있어");
  });

  it("마지막 세트가 끝나면 휴식 없이 완료 화면에서 세트 수, 총 카운트, 소요 시간을 보여 준다", () => {
    setup();
    chooseFastSettings();
    fireEvent.click(screen.getByRole("combobox", { name: "TOTAL SETS" }));
    // base-ui ignores a selection made right after the list opens.
    advance(500);
    const option = screen.getByRole("option", { name: "2세트" });
    fireEvent.pointerDown(option);
    fireEvent.pointerUp(option);
    fireEvent.click(option);
    advance(100);
    expect(screen.getByRole("combobox", { name: "TOTAL SETS" })).toHaveTextContent("2세트");
    start();
    advance(54999);
    expect(segment("SET")).toBe("2");
    advance(1);
    expect(screen.getByRole("heading", { name: "수고하셨습니다" })).toBeInTheDocument();
    expect(screen.getByText("2세트, 총 40카운트를 마쳤습니다.")).toBeInTheDocument();
    expect(screen.getByText("0:55")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "설정으로 돌아가기" }));
    expect(screen.getByRole("button", { name: "시작" })).toBeInTheDocument();
  });
});
