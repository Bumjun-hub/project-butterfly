import { expect, test, type Page } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("keeps the original decision, compares outcomes and switches after reloading the family", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(button(page, "평행세계")).toHaveCount(0);
  await button(page, "게임 메뉴").click();
  await page.getByText("고급 메뉴", { exact: true }).click();
  await button(page, "평행세계 관리").click();
  await button(page, "연대기 열기").click();
  await expect(page.getByRole("dialog")).toContainText("첫 정착지 건설");
  await page.keyboard.press("Escape");
  await button(page, "게임 메뉴").click();
  await button(page, "새 세계").click();
  await page.getByLabel("세계 이름", { exact: true }).fill("나래");
  await page.getByLabel("세계 시드").fill("0");
  await button(page, "세계 생성").click();
  await button(page, "다음 사건").click();
  await page.getByRole("button", { name: /곡식을 팔아 새 농법 연구하기/ }).click();
  await button(page, "일시정지").click();
  const original = await page.locator(".treasury strong").innerText();
  await page.getByRole("button", { name: /결과 보기/ }).click();
  await page.screenshot({ path: info.outputPath("fork.png") });
  await button(page, "만약 다른 선택을 했다면?").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("창고를 채운 곡식");
  await expect(dialog.getByRole("button", { name: /곡식을 팔아 새 농법 연구하기/ })).toContainText(
    "이전 선택",
  );
  await expect(button(page, "원래 세계로 돌아가기")).toBeVisible();
  await page.getByRole("button", { name: /주민에게 곡식 나눠 주기/ }).click();
  await button(page, "일시정지").click();
  await expect(page.locator(".treasury strong")).not.toHaveText(original);
  await button(page, "세계 이름 변경").click();
  await page.getByLabel("세계 이름", { exact: true }).fill("새벽 섬");
  await button(page, "이름 변경").click();
  await page.getByRole("button", { name: /결과 보기/ }).click();
  await button(page, "두 마을 비교").click();
  await expect(dialog.locator(".village-view canvas")).toHaveCount(2);
  await expect(dialog.locator(".village-view img")).toHaveCount(2);
  await expect(dialog.locator(".village-deltas")).toContainText("기술 -3");
  await expect(dialog).toContainText("2년 · 첫 차이");
  await expect(dialog).toContainText("주민에게 곡식을 나눈다");
  await expect(dialog).toContainText("판매 대금으로 새 농법을 연구한다");
  await expect(dialog).toContainText("학문을 사랑하는 민족");
  await expect(dialog.getByRole("row", { name: /기술/ })).toContainText("-3");
  await expect(dialog.getByRole("row")).toHaveCount(11);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("parallel.png") });
  await dialog.getByRole("table").scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("diff.png") });
  await page.keyboard.press("Escape");
  await button(page, "저장 및 불러오기").click();
  await button(page, "1번 슬롯 저장").click();
  await expect(dialog.getByRole("status")).toContainText("저장했어요");
  await page.reload();
  await button(page, "저장 및 불러오기").click();
  await expect(dialog).toContainText("세계 2개");
  await button(page, "1번 슬롯 불러오기").click();
  await button(page, "이 세계 불러오기").click();
  await expect(page.getByRole("heading", { name: "새벽 섬" })).toBeVisible();
  await button(page, "게임 메뉴").click();
  await button(page, "원래 세계로 돌아가기").click();
  await expect(page.getByRole("heading", { name: "나래" })).toBeVisible();
  await expect(page.locator(".treasury strong")).toHaveText(original);
  await button(page, "다음 사건").click();
  await expect(page.getByRole("button", { name: /농업 연구소/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await button(page, "게임 메뉴").click();
  await button(page, "두 마을 비교").click();
  await expect(dialog).toContainText("진행 시점이 달라요");
  await button(page, "분기 1 전환").click();
  await expect(page.locator(".date strong")).toHaveText("2년");
  await expect(page.getByRole("heading", { name: "새벽 섬" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("exports a family, preserves its fork points and lets the player pick a sibling", async ({
  page,
}, info) => {
  await page.goto("/");
  await button(page, "게임 메뉴").click();
  await button(page, "새 세계").click();
  await page.getByLabel("세계 시드").fill("0");
  await button(page, "세계 생성").click();
  await button(page, "다음 사건").click();
  await page.getByRole("button", { name: /곡식을 팔아 새 농법 연구하기/ }).click();
  await button(page, "일시정지").click();
  await button(page, "다음 사건").click();
  await page.keyboard.press("Escape");
  await button(page, "연대기").click();
  const dialog = page.getByRole("dialog");
  const event = (title: string) => dialog.getByRole("listitem").filter({ hasText: title });
  await event("새 장터의 청원").getByRole("button", { name: "다른 선택 해보기" }).click();
  await expect(dialog).toHaveAccessibleName("새 장터의 청원");
  await page.keyboard.press("Escape");
  await button(page, "연대기").click();
  await expect(event("창고를 채운 곡식")).toContainText("분기점 보존");
  await event("창고를 채운 곡식").getByRole("button", { name: "다른 선택 해보기" }).click();
  await page.getByRole("button", { name: /주민에게 곡식 나눠 주기/ }).click();
  await button(page, "일시정지").click();
  await button(page, "저장 및 불러오기").click();
  const downloading = page.waitForEvent("download");
  await button(page, "파일로 저장").click();
  const path = info.outputPath("family.json");
  await (await downloading).saveAs(path);
  await page.reload();
  await button(page, "저장 및 불러오기").click();
  await page.getByLabel("파일 불러오기").setInputFiles(path);
  await expect(dialog).toContainText("세계 3개");
  await button(page, "이 세계 불러오기").click();
  await button(page, "게임 메뉴").click();
  await button(page, "두 마을 비교").click();
  const list = dialog.getByRole("navigation");
  await expect(list.getByRole("button", { name: /분기 2 현재/ })).toBeDisabled();
  await list.getByRole("button", { name: /분기 1/ }).click();
  await button(page, "분기 1 전환").click();
  await expect(dialog).toHaveAccessibleName("새 장터의 청원");
  await expect(page.getByRole("button", { name: /농업 연구소/ })).toBeEnabled();
});
