import { expect, test, type Page } from "@playwright/test";

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await button(page, "새 세계").click();
  await page.getByLabel("세계 이름", { exact: true }).fill("나래");
  await page.getByLabel("세계 시드").fill("0");
  await button(page, "세계 생성").click();
  await button(page, "다음 사건").click();
  await page.getByRole("button", { name: /판매 대금/ }).click();
  await page.keyboard.press("Escape");
  await button(page, "다음 사건").click();
  await expect(page.getByRole("dialog")).toHaveAccessibleName("새 장터의 청원");
});

test("rewinds a decision after confirmation and replaces only the active future", async ({
  page,
}, testInfo) => {
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: /농업 연구소/ }).click();
  await page.keyboard.press("Escape");
  await button(page, "연대기").click();
  const harvest = dialog.getByRole("listitem").filter({ hasText: "창고를 채운 곡식" });
  await expect(harvest).toContainText("기술 +3");
  await expect(dialog).toContainText("자연과의 공존 획득");
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("history.png") });
  const back = harvest.getByRole("button", { name: "사건으로 돌아가기" });
  await back.click();
  await button(page, "취소").click();
  await back.click();
  await button(page, "이 시점 복원").click();
  await expect(dialog).toHaveAccessibleName("창고를 채운 곡식");
  await page.getByRole("button", { name: /주민에게 곡식을/ }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".date strong")).toHaveText("2년");
  await button(page, "연대기").click();
  await expect(harvest).toContainText("주민에게 곡식을 나눈다");
  await expect(dialog).not.toContainText("새 장터의 청원");
});

test("persists a pending event across reload, export and file import, rejecting corrupt JSON", async ({
  page,
}, testInfo) => {
  const dialog = page.getByRole("dialog");
  const storage = button(page, "저장 및 불러오기");
  await page.keyboard.press("Escape");
  await storage.click();
  await button(page, "1번 슬롯 저장").click();
  await expect(dialog.getByRole("status")).toContainText("저장했어요");
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("storage.png") });
  const downloading = page.waitForEvent("download");
  await button(page, "파일로 저장").click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("butterfly-0-5.json");
  const file = testInfo.outputPath("world.json");
  await download.saveAs(file);
  await page.reload();
  await storage.click();
  await button(page, "1번 슬롯 저장").click();
  await button(page, "취소").click();
  await button(page, "1번 슬롯 불러오기").click();
  await expect(dialog).toContainText("나래 · 5년");
  const load = button(page, "이 세계 불러오기");
  await load.click();
  await expect(dialog).toHaveAccessibleName("새 장터의 청원");
  await page.getByRole("button", { name: /농업 연구소/ }).click();
  await expect(dialog).toContainText("자연과의 공존 획득");
  await page.keyboard.press("Escape");
  await storage.click();
  const input = page.getByLabel("파일 불러오기");
  await input.setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{"),
  });
  await load.click();
  await expect(dialog.getByRole("alert")).toContainText("JSON");
  await expect(dialog).toContainText("현재 세계 · 나래");
  await input.setInputFiles(file);
  await load.click();
  await expect(dialog).toHaveAccessibleName("새 장터의 청원");
  await expect(page.getByRole("button", { name: /농업 연구소/ })).toBeEnabled();
});

test("protects saves changed in another tab and keeps file export available if storage is blocked", async ({
  page,
  context,
}) => {
  await page.keyboard.press("Escape");
  await button(page, "저장 및 불러오기").click();
  const other = await context.newPage();
  await other.goto("/");
  await button(other, "저장 및 불러오기").click();
  await button(other, "1번 슬롯 저장").click();
  await expect(other.getByRole("dialog").getByRole("status")).toContainText("저장했어요");
  await other.close();
  await button(page, "1번 슬롯 저장").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("alert")).toContainText("다른 창");
  await expect(dialog).toContainText("첫 정착지 · 0년");
  await button(page, "1번 슬롯 저장").click();
  await button(page, "덮어쓰기").click();
  await expect(dialog).toContainText("나래 · 5년");
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  await button(page, "저장 및 불러오기").click();
  await expect(button(page, "1번 슬롯 저장")).toBeDisabled();
  await expect(dialog.getByRole("alert")).toContainText("JSON 파일");
  const downloading = page.waitForEvent("download");
  await button(page, "파일로 저장").click();
  expect((await downloading).suggestedFilename()).toBe("butterfly-0-5.json");
});
