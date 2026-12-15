import { test, expect } from "@playwright/test";
test("advances one month and follows residents without changing the calendar", async ({
  page,
}, info) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const month = page.locator(".calendar b");
  await expect(page.locator("canvas")).toHaveAttribute("data-view", "3d", { timeout: 15000 });
  await expect(month).toHaveText("1월");
  await button("1개월 진행").click();
  await expect(month).toHaveText("2월");
  await expect(page.locator(".stock-item.population strong")).toHaveText("100");
  await button("마을 관찰").click();
  const tasks = page.locator(".watch-panel span");
  await button("농부").click();
  await expect(tasks).toHaveText("밭고랑 정비", { timeout: 15000 });
  await page.screenshot({ path: info.outputPath("farmer.png") });
  await button("어부").click();
  await expect(tasks).toHaveText(/부두로 가는 중|부두에서 낚시|마을로 운반 중|어획물 정리/);
  await expect(month).toHaveText("2월");
  await button("전체").click();
  await button("관찰 종료").click();
  await expect(page.locator(".watch-panel")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
