import { expect, test } from "@playwright/test";

const runtimeErrors = new WeakMap<object, string[]>();

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  runtimeErrors.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
});

test.afterEach(async ({ page }) => {
  expect(runtimeErrors.get(page), "Browser runtime/console errors").toEqual([]);
});

test("serves an honest foundation page with the fixed design vocabulary", async ({
  page,
}, testInfo) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/PROJECT BUTTERFLY/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("하나의 선택,무수한 세계.");
  await expect(page.getByText("현재 개발 중 · 플레이 기능은 준비 중입니다.")).toBeVisible();
  await expect(page.getByText("PHASE 05 · 문명 특성과 상태 효과")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "숫자보다 깊은, 선택의 무게." }).getByRole("article"),
  ).toHaveCount(6);
  await expect(
    page.getByRole("list", { name: "문명 발전 단계" }).getByRole("listitem"),
  ).toHaveCount(3);
  await expect(page.getByRole("img", { name: "갈라지는 역사의 개념도" })).toBeVisible();
  await expect(page.getByRole("button", { name: /세계 생성|게임 시작/ })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("foundation.png"), fullPage: true });
});

test("navigates real sections with keyboard and menu links", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "본문으로 건너뛰기" });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  await page
    .getByRole("navigation", { name: "주요 메뉴" })
    .getByRole("link", { name: "세계의 규칙", exact: true })
    .click();
  await expect(page).toHaveURL(/#vision$/);
  await expect(page.getByRole("heading", { name: "숫자보다 깊은, 선택의 무게." })).toBeInViewport();
  await page.getByRole("link", { name: "개발 현황" }).click();
  await expect(page).toHaveURL(/#development$/);
  await expect(
    page.getByRole("heading", { name: "아직 쓰이지 않은 역사를 위해." }),
  ).toBeInViewport();
  await expect(
    page.getByText("아직 이 화면에서 플레이할 수는 없습니다.", { exact: false }),
  ).toBeVisible();
});

test("fits the viewport without horizontal scrolling", async ({ page }) => {
  await page.goto("/");
  const dimensions = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});
