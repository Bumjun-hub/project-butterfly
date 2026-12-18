import { test, expect } from "@playwright/test";

test("shows snow and rain in the same wet year and freezes village effects", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "움직임 끄기", exact: true }).click();
  const map = page.locator("canvas");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await expect(map).toHaveAttribute("data-view", "3d", { timeout: 15000 });
  await click("게임 메뉴");
  await click("새 세계");
  await page.getByLabel("세계 시드").fill("0");
  await click("세계 생성");
  await page.getByLabel("추가 진행 옵션").click();
  await click("1년 진행");
  await expect(map).toHaveAttribute("data-weather", "snow");
  await expect(page.getByRole("img", { name: "눈", exact: true })).toBeVisible();
  const light = page.getByRole("button", { name: /시간대 변경/ });
  await light.click();
  await light.click();
  await expect(light).toContainText("겨울 · 밤");
  await page.screenshot({ path: info.outputPath("snow.png") });
  await click("1개월 진행");
  await click("1개월 진행");
  await expect(map).toHaveAttribute("data-weather", "rain");
  await expect(page.getByRole("img", { name: "비", exact: true })).toBeVisible();
  await light.click();
  await expect(light).toContainText("봄 · 새벽");
  await page.screenshot({ path: info.outputPath("rain.png") });
  await click("마을 관찰");
  await expect(map).toHaveAttribute("data-activity", "still");
  await click("움직임 켜기");
  await expect(map).toHaveAttribute("data-activity", "walking");
  await click("관찰 종료");
  await expect(map).toHaveAttribute("data-activity", "still");
  await expect(page.locator(".calendar b")).toHaveText("3월");
  expect(errors).toEqual([]);
});
