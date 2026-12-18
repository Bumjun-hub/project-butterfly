import { expect, test } from "@playwright/test";

test("opens a resident profile without losing the tracked job or advancing the clock", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "움직임 끄기", exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("농부").click();
  const info = button("농부 주민 정보");
  await info.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName(/.+ 농부/);
  const original = await dialog.getByRole("heading", { level: 2 }).innerText();
  await expect(dialog).toContainText("광장 ↔ 경작지");
  await expect(dialog).toContainText("첫해가 끝나면");
  await page.keyboard.press("Escape");
  await expect(button("농부")).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("추가 진행 옵션").click();
  await button("1년 진행").click();
  await button("자동 진행").click();
  await info.click();
  await expect(dialog.getByRole("heading", { level: 2 })).toHaveText(original);
  await expect(dialog).toContainText("마을 전체 · 최근 결산");
  await expect(dialog).toContainText("식량 수확");
  await button("관찰로 돌아가기").click();
  await expect(button("자동 진행")).toBeVisible();
  await expect(button("농부")).toHaveAttribute("aria-pressed", "true");
});
test("tracks a resident directly from the portrait row on the live map", async ({ page }, info) => {
  if (info.project.name === "chromium-desktop")
    await page.setViewportSize({ width: 1821, height: 864 });
  // Keep both year steps from advancing the farmer along the route before selection.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "움직임 끄기", exact: true }).click();
  const map = page.locator("canvas");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(map).toHaveAttribute("data-view", "3d", { timeout: 20000 });
  for (let i = 0; i < 2; i++) {
    await page.getByLabel("추가 진행 옵션").click();
    await button("1년 진행").click();
  }
  await expect(page.locator(".stock-item.population strong")).toHaveText("104");
  await expect(map).toHaveAttribute("data-activity", "still");
  await button("농부").click();
  await expect(button("농부")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".watch-panel span")).toHaveText("밭고랑 정비", { timeout: 15000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await button("자동 진행").click();
  await expect(map).toHaveAttribute("data-activity", "walking");
  await page.screenshot({ path: info.outputPath("village-hud.png") });
  await button("일시정지").click();
  for (const job of ["어부", "짐꾼", "물지게꾼"]) {
    await button(job).click();
    await expect(page.locator(".watch-panel")).toContainText(job);
    await expect(page.locator(".watch-panel")).toBeInViewport({ ratio: 1 });
  }
  await button("물지게꾼").click();
  await expect(page.locator(".watch-panel")).toHaveCount(0);
  await button("관찰 종료").click();
  await expect(map).toHaveAttribute("data-activity", "still");
});

test("starts the village moving even with reduced UI motion and supports opting out", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const map = page.locator("canvas");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await expect(map).toHaveAttribute("data-view", "3d", { timeout: 15000 });
  await expect(map).toHaveAttribute("data-activity", "walking");
  await expect(page.locator(".calendar b")).toHaveText("1월");
  await click("자동 진행");
  await expect(map).toHaveAttribute("data-activity", "walking");
  await click("움직임 끄기");
  await expect(page.getByText("동작 줄이기 적용 중")).toBeVisible();
  await click("마을 관찰");
  await expect(map).toHaveAttribute("data-activity", "still");
  await expect(page.locator(".calendar strong")).toHaveText("0년");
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
  await expect(page.getByRole("button", { name: "움직임 끄기" })).toBeVisible();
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
  await expect(map).toHaveAttribute("data-activity", "walking");
  await expect(page.locator(".calendar b")).toHaveText("1월");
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
  await expect(map).toHaveAttribute("data-activity", "walking", { timeout: 30000 });
  await expect(page.locator(".date strong")).toHaveText("6년");
  await click("관찰 종료");
  await expect(map).toHaveAttribute("data-activity", "still");
  await expect(map).toHaveAttribute("data-zoom", "1");
  await click("마을 관찰");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(map).toHaveAttribute("data-activity", "still");
  expect(errors).toEqual([]);
});
