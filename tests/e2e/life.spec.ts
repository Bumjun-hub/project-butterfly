import { expect, test } from "@playwright/test";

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
