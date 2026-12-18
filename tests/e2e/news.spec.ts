import { expect, test } from "@playwright/test";
test("마을 소식은 직업과 완공을 순서대로 알리고 새 세계에서 초기화된다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "움직임 끄기", exact: true }).click();
  const click = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).click();
  const create = async () => {
    await click("게임 메뉴");
    await click("새 세계");
    await page.getByLabel("세계 시드").fill("0");
    await click("세계 생성");
  };
  await create();
  await click("다음 사건");
  await click(/곡식을 팔아 새 농법 연구하기/);
  await click("일시정지");
  const toast = page.locator(".news-toast");
  await expect(toast).toContainText("교사");
  await click("알림 닫기");
  await expect(toast).toContainText("농업 학당");
  await page.locator(".read-news").click();
  const dialog = page.getByRole("dialog", { name: "마을 소식" });
  await expect(dialog.getByRole("listitem")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(toast).toHaveCount(0);
  await click("게임 메뉴");
  await click("마을 소식");
  await expect(dialog.getByRole("listitem")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await create();
  await click("게임 메뉴");
  await click("마을 소식");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("listitem")).toHaveCount(0);
});
