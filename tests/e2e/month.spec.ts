import { test, expect } from "@playwright/test";

test("each monthly click changes the date by one month at every speed", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const clock = page.getByRole("region", { name: "시간 조작" });
  const step = clock.getByRole("button", { name: "1개월 진행", exact: true });
  const population = page.locator(".stock-item.population strong");
  await expect(clock.getByRole("button", { name: "1년 진행" })).toHaveCount(0);
  for (let i = 0; i <= 13; i++) {
    if (i === 4 || i === 8)
      await clock.getByRole("button", { name: i === 4 ? "2배속" : "5배속" }).click();
    if (i) await step.click();
    await expect(clock.locator(".calendar strong")).toHaveText(`${Math.floor(i / 12)}년`);
    await expect(clock.locator(".calendar b")).toHaveText(`${(i % 12) + 1}월`);
    await expect(clock.locator('.year-ring [data-lit="true"]')).toHaveCount((i % 12) + 1);
    await expect(population).toHaveText(i < 12 ? "100" : "102");
  }
  await clock.getByLabel("추가 진행 옵션").click();
  await page.screenshot({ path: info.outputPath("step-options.png") });
  await clock.getByRole("button", { name: "1년 진행" }).click();
  await expect(clock.locator(".calendar strong")).toHaveText("2년");
  await expect(clock.getByRole("button", { name: "1년 진행" })).toHaveCount(0);
  await step.click();
  await expect(clock.locator(".calendar b")).toHaveText("3월");
  await expect(clock.locator(".calendar strong")).toHaveText("2년");
});

test("advances one month and follows residents without changing the calendar", async ({
  page,
}, info) => {
  // Select the farmer before starting the walk so the same February task is visible on slow GPUs.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "움직임 끄기", exact: true }).click();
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
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("canvas")).toHaveAttribute("data-activity", "walking");
  await page.screenshot({ path: info.outputPath("farmer.png") });
  await button("어부").click();
  await expect(tasks).toHaveText(/부두로 가는 중|부두에서 낚시|마을로 운반 중|어획물 정리/);
  await expect(month).toHaveText("2월");
  // This button travels with the resident. Verify keyboard dismissal during the walk.
  await button("전체").press("Enter");
  await expect(page.locator(".watch-panel")).toHaveCount(0);
  await button("관찰 종료").click();
  await expect(month).toHaveText("2월");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
