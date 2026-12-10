import { expect, test } from "@playwright/test";

test("홈 화면이 열리고 카운터 설정 화면이 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("홈 트레이닝 카운터");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("홈 트레이닝 카운터");
  await expect(page.getByRole("button", { name: "시작" })).toBeVisible();
});
