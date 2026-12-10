import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "@/app/page";

test("홈 화면은 홈 트레이닝 카운터 설정 화면과 시작 버튼을 보여준다", () => {
  render(<Home />);

  expect(screen.getByRole("heading", { level: 1, name: "홈 트레이닝 카운터" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "시작" })).toBeInTheDocument();
});
