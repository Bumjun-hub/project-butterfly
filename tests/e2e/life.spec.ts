import { expect, test } from "@playwright/test";

test("lets players enable village motion when the system reduces it", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const map = page.locator("canvas");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await expect(map).toHaveAttribute("data-view", "3d", { timeout: 15000 });
  for (let i = 0; i < 2; i++) {
    await page.getByLabel("추가 진행 옵션").click();
    await click("1년 진행");
  }
  await click("자동 진행");
  await expect(page.getByText("동작 줄이기 적용 중")).toBeVisible();
  await click("마을 관찰");
  await expect(map).toHaveAttribute("data-activity", "still");
  await expect(page.locator(".calendar strong")).toHaveText("2년");
  await page.screenshot({ path: info.outputPath("reduced.png") });
  await click("움직임 켜기");
  await expect(map).toHaveAttribute("data-activity", "walking");
  await click("일시정지");
  const date = await page.locator(".calendar").innerText();
  await click("농부");
  const task = page.locator(".watch-panel span");
  await expect(task).toHaveText(/.+/);
  await expect(task).not.toHaveText(await task.innerText(), { timeout: 15000 });
  expect(await page.locator(".calendar").innerText()).toBe(date);
  await click("움직임 끄기");
  await expect(map).toHaveAttribute("data-activity", "still");
  await click("움직임 켜기");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator(".village-motion")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(map).toHaveAttribute("data-activity", "still");
  await expect(page.getByRole("button", { name: "움직임 켜기" })).toBeVisible();
});

test("watches the village without spending years and builds a new house after growth", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const map = page.locator("canvas");
  await expect(map).toHaveAttribute("data-view", "3d", { timeout: 15000 });
  await click("마을 관찰");
  await expect(map).toHaveAttribute("data-activity", "walking");
  await expect(page.getByRole("button", { name: "관찰 종료" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator(".date strong")).toHaveText("0년");
  await click("다음 사건");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(map).toHaveAttribute("data-activity", "still");
  await page.keyboard.press("Escape");
  await expect(map).toHaveAttribute("data-activity", "building");
  await page.screenshot({ path: info.outputPath("building.png") });
  await expect(map).toHaveAttribute("data-activity", "walking", { timeout: 10000 });
  await expect(page.locator(".date strong")).toHaveText("6년");
  await click("관찰 종료");
  await expect(map).toHaveAttribute("data-activity", "still");
  await expect(map).toHaveAttribute("data-zoom", "1");
  await click("마을 관찰");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(map).toHaveAttribute("data-activity", "still");
  expect(errors).toEqual([]);
});
