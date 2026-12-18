import { test, expect } from "@playwright/test";

test("shows the seasons and lets players choose lighting without advancing time", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "움직임 끄기", exact: true }).click();
  const map = page.locator("canvas");
  await expect(map).toHaveAttribute("data-view", "3d", { timeout: 15000 });
  const light = page.getByRole("button", { name: /시간대 변경/ });
  const step = page.getByRole("button", { name: "1개월 진행", exact: true });
  async function capture(name: string, label: string) {
    await expect(light).toContainText(label);
    await page.screenshot({ path: info.outputPath(`${name}.png`) });
  }
  await capture("winter", "겨울 · 낮");
  await step.click();
  await step.click();
  await capture("spring", "봄 · 낮");
  for (let i = 0; i < 3; i++) await step.click();
  await capture("summer", "여름 · 낮");
  await light.click();
  await capture("sunset", "여름 · 노을");
  for (let i = 0; i < 3; i++) await step.click();
  await capture("autumn", "가을 · 노을");
  await light.click();
  await capture("night", "가을 · 밤");
  await page.getByRole("button", { name: "마을 관찰" }).click();
  await expect(page.getByRole("button", { name: "움직임 켜기" })).toBeVisible();
  await expect(map).toHaveAttribute("data-activity", "still");
  await page.getByRole("button", { name: "관찰 종료" }).click();
  await light.click();
  await capture("dawn", "가을 · 새벽");
  await light.click();
  await capture("harvest", "가을 · 낮");
  await light.click();
  await expect(light).toContainText("자동");
  await expect(page.locator(".calendar b")).toHaveText("9월");
  for (let i = 0; i < 3; i++) await step.click();
  await expect(light).toContainText("겨울 · 낮");
  await light.click();
  await light.click();
  await capture("winter-night", "겨울 · 밤");
  await expect(map).toHaveAttribute("data-activity", "still");
});
