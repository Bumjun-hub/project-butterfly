import { expect, test, type Page } from "@playwright/test";

const errors = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const log: string[] = [];
  errors.set(page, log);
  page.on("pageerror", (error) => log.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") log.push(message.text());
  });
});
test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

async function openGame(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "첫 정착지" })).toBeVisible();
}

async function newWorld(page: Page) {
  await openGame(page);
  await page.getByRole("button", { name: "게임 메뉴" }).click();
  await page.getByRole("button", { name: "새 세계" }).click();
  await page.getByLabel("세계 이름", { exact: true }).fill("나래");
  const seed = page.getByLabel("세계 시드");
  await seed.fill("4294967296");
  await page.getByRole("button", { name: "세계 생성" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("정수");
  await seed.fill("0");
  await page.getByRole("button", { name: "세계 생성" }).click();
  await expect(page.getByRole("heading", { name: "나래" })).toBeVisible();
}

test("shows a responsive island, progresses one year, and exposes annual accounts", async ({
  page,
}, testInfo) => {
  await openGame(page);
  await expect(page.getByRole("img", { name: /섬 지도 · 인구 100명/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "자동 진행" })).toBeVisible();
  await expect(page.locator(".indicator")).toHaveCount(0);
  const labels = page.locator(".stock-count > span");
  await expect(labels).toHaveText(["인구", "식량", "국가 재정", "영토"]);
  for (const item of await labels.all()) await expect(item).toBeVisible();
  await expect(page.locator(".month-step > button span")).toBeVisible();
  await expect(page.locator(".tools span")).toHaveText(["연대기", "평행세계", "저장", "메뉴"]);
  await expect(page.locator(".tools span").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await expect(page.locator("canvas")).toHaveAttribute("data-view", "3d", { timeout: 15000 });
  await page.screenshot({ path: testInfo.outputPath("play.png"), fullPage: true });
  await page.getByLabel("지도 조작").click();
  await page.getByRole("button", { name: "지도 확대" }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-zoom", "1.25");
  await page.getByRole("button", { name: "지도 원래 크기" }).click();
  await page.getByLabel("추가 진행 옵션").click();
  await page.getByRole("button", { name: "1년 진행" }).click();
  await expect(page.getByText("1년", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: /102명/ })).toBeVisible();
  await page.getByRole("button", { name: "게임 메뉴" }).click();
  await expect(page.locator(".indicator")).toHaveCount(6);
  await page.getByRole("button", { name: "연간 결산" }).click();
  await expect(page.getByRole("dialog")).toContainText("소비100");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "세계 이름 변경" }).click();
  await page.getByLabel("세계 이름", { exact: true }).fill("별빛 섬");
  await page.getByRole("button", { name: "이름 변경", exact: true }).click();
  await expect(page.getByRole("heading", { name: "별빛 섬" })).toBeVisible();
  await expect(page.getByText("1년", { exact: true })).toBeVisible();
});

test("keyboard choice shows actual costs once without delaying playback", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await newWorld(page);
  await page.getByRole("button", { name: "다음 사건" }).click();
  const study = page.getByRole("button", { name: /곡식을 팔아 새 농법 연구하기/ });
  await study.focus();
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T01:00:00Z"));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "일시정지" })).toBeVisible();
  const arrivals = page.locator(".portrait[data-arrival]");
  await expect(arrivals).toHaveCount(1);
  await expect(arrivals).toHaveCSS("animation-name", "welcome-resident");
  await expect(arrivals.locator("img")).toHaveAttribute("src", "/hud/job-school.webp");
  const costs = page.locator(".stock-delta");
  await expect(costs).toHaveText(["−30", "−8"]);
  await expect(costs.first()).toHaveCSS("animation-name", "float-change");
  await expect(page.locator(".decision-mark svg")).toHaveCSS("animation-name", "wing-beat");
  const flight = page.locator(".choice-flight");
  await page.clock.runFor(320);
  await expect(flight).toHaveAttribute("data-landmark", "school");
  await expect(flight.locator("img")).toHaveAttribute("src", /harvest-study.webp$/);
  await expect(page.locator("canvas")).toHaveAttribute("data-activity", "building");
  const start = await flight.evaluate((node) => node.style.transform);
  await page.clock.runFor(480);
  expect(await flight.evaluate((node) => node.style.transform)).not.toBe(start);
  await expect(flight.locator(".landing-ring")).toBeVisible();
  await page.clock.runFor(200);
  await expect(page.locator(".calendar b")).toHaveText("2월");
  await page.clock.runFor(500);
  await expect(flight).toHaveCount(0);
  await expect(costs).toHaveCount(0);
  await page.getByRole("button", { name: "일시정지" }).click();
  await page.getByRole("button", { name: "자동 진행" }).click();
  await expect(costs).toHaveCount(0);
  await expect(arrivals).toHaveCount(0);
  await page.getByRole("button", { name: "일시정지" }).click();
  await page.getByRole("button", { name: "다음 사건" }).click();
  await page.getByRole("button", { name: /농업 연구소/ }).click();
  await page.clock.runFor(160);
  await expect(page.locator('.choice-flight[data-landmark="lab"]')).toHaveCount(1);
  await expect(page.locator('.choice-flight[data-landmark="forest"]')).toHaveCount(1);
  await expect(arrivals).toHaveCount(2);
  await expect(arrivals.first()).toHaveCSS("animation-delay", "0s");
  await expect(arrivals.last()).toHaveCSS("animation-delay", "0.17s");
  await page.clock.runFor(688);
  const sites = await flight.evaluateAll((nodes) =>
    nodes.map((node) => {
      const { x, y } = node.getBoundingClientRect();
      return x > 0 && x < innerWidth && y > 0 && y < innerHeight;
    }),
  );
  expect(sites).toEqual([true, true]);
  await expect(page.locator(".portrait[data-arrival] img[src$='job-school.webp']")).toHaveCount(0);
});

test("stops at harvest, applies a decision once and unlocks the academy", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await newWorld(page);
  await page.getByRole("button", { name: "움직임 끄기" }).click();
  await page.clock.pauseAt(new Date("2026-01-01T01:00:00Z"));
  await page.getByRole("button", { name: "5배속" }).click();
  await page.getByRole("button", { name: "자동 진행" }).click();
  await page.clock.runFor(24 * 200);
  const modal = page.getByRole("dialog");
  await expect(modal).toHaveAccessibleName("창고를 채운 곡식");
  await expect(modal).toContainText("식량 −30");
  const study = modal.getByRole("button", { name: /곡식을 팔아 새 농법 연구하기/ });
  const art = study.locator(".choice-art");
  await expect(art).toHaveAttribute("src", "/choices/harvest-study.webp");
  await expect(art).toHaveAttribute("alt", "");
  await expect(art).toHaveJSProperty("naturalWidth", 144);
  await expect(study.locator(".choice-summary")).toContainText("국가 재정 −8");
  await expect(study.locator(".risk")).toContainText("주의");
  expect(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(study).toContainText("기술 증가");
  await expect(study).toContainText("부족한 연구비는 국가 재정에서 내요");
  await page.screenshot({ path: testInfo.outputPath("choice.png") });
  await page.keyboard.press("Escape");
  await expect(page.getByText("2년", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "2배속" }).click();
  await page.getByRole("button", { name: /선택하기/ }).click();
  await expect(modal).toContainText("2배속으로 시간이 바로 흘러요");
  await page.getByRole("button", { name: /곡식을 팔아 새 농법 연구하기/ }).click();
  await expect(modal).toHaveCount(0);
  await expect(page.getByRole("button", { name: "일시정지" })).toBeVisible();
  const recap = page.getByRole("button", { name: /결과 보기/ });
  await expect(recap).toContainText("기술 +3");
  await expect(page.locator(".stock-delta")).toHaveCount(0);
  await expect(page.locator(".portrait[data-arrival]")).toHaveCount(0);
  await expect(recap.locator(".decision-mark svg")).toHaveCSS("animation-name", "none");
  await expect(recap).toContainText("국가 재정 -8");
  await page.clock.runFor(500);
  await expect(page.locator(".choice-flight")).toHaveCount(0);
  await expect(page.locator(".calendar b")).toHaveText("2월");
  await page.screenshot({ path: testInfo.outputPath("choice-recap.png") });
  await recap.click();
  await expect(modal).toHaveAccessibleName("선택 결과");
  await expect(modal).toContainText("기술 +3");
  await expect(modal).toContainText("국가 재정 -8");
  await page.getByRole("button", { name: "세계로 돌아가기" }).click();
  await expect(page.getByRole("button", { name: "자동 진행" })).toBeVisible();
  await expect(page.locator(".stock-item.treasury strong")).toHaveText("45");
  await page.getByRole("button", { name: "게임 메뉴" }).click();
  await page.getByRole("button", { name: /특성과 효과/ }).click();
  await expect(modal).toContainText("5년 남음");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "다음 사건" }).click();
  await page.getByRole("button", { name: /농업 연구소/ }).click();
  await expect(recap).toContainText("자연과의 공존 획득");
  const roster = page.getByRole("group", { name: "주민 따라가기" });
  await expect(roster.getByRole("button")).toHaveText([
    "농부",
    "어부",
    "짐꾼",
    "물지게꾼",
    "교사",
    "연구원",
    "숲지기",
  ]);
  await expect(roster.getByRole("button", { name: "숲지기" })).toBeInViewport({ ratio: 0.95 });
  await page.getByRole("button", { name: "일시정지" }).click();
  await expect(page.getByText("5년", { exact: true })).toBeVisible();
  const teacher = roster.getByRole("button", { name: "교사" });
  await teacher.click();
  await expect(teacher).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".watch-panel")).toContainText("교사");
  await teacher.click();
  await expect(teacher).toHaveAttribute("aria-pressed", "false");
});

test("pauses, changes speed, skips an event and supports uninterrupted play", async ({ page }) => {
  // Drive the actual monthly timers independently of WebGL frame throughput on CI.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await newWorld(page);
  await page.getByRole("button", { name: "움직임 끄기" }).click();
  const year = page.locator(".calendar strong");
  const month = page.locator(".calendar b");
  await page.getByRole("button", { name: "다음 사건" }).click();
  await page.getByRole("button", { name: /개입하지 않고/ }).click();
  await expect(year).toHaveText("2년");
  await expect(month).toHaveText("2월");
  await page.getByRole("button", { name: "1개월 진행" }).click();
  await expect(month).toHaveText("3월");
  await page.getByRole("button", { name: "게임 메뉴" }).click();
  await page.getByRole("button", { name: "플레이 도움말" }).click();
  await page.getByRole("checkbox").uncheck();
  await page.keyboard.press("Escape");
  await page.clock.pauseAt(new Date("2026-01-01T01:00:00Z"));
  await page.getByRole("button", { name: "2배속" }).click();
  await page.getByRole("button", { name: "자동 진행" }).click();
  await page.clock.runFor(499);
  await expect(month).toHaveText("3월");
  await page.clock.runFor(1);
  await expect(month).toHaveText("4월");
  await page.getByRole("button", { name: "5배속" }).click();
  await page.clock.runFor(199);
  await expect(month).toHaveText("4월");
  await page.clock.runFor(1);
  await expect(month).toHaveText("5월");

  // Reach the market event in year 5, then keep playing through the year.
  await page.clock.runFor(32 * 200);
  await expect(year).toHaveText("5년");
  await expect(month).toHaveText("1월");
  const market = page.getByRole("button", { name: /새 장터의 청원/ });
  await expect(market).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.clock.runFor(12 * 200);
  await expect(year).toHaveText("6년");
  await expect(month).toHaveText("1월");
  await expect(market).toHaveCount(0);
  await page.getByRole("button", { name: "일시정지" }).click();
  await page.clock.runFor(1000);
  await expect(year).toHaveText("6년");
  await expect(month).toHaveText("1월");
  await expect(page.getByRole("button", { name: "자동 진행" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("water rationing sends droplets to the well with the actual environment change", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await newWorld(page);
  await expect(page.locator("canvas")).toHaveAttribute("data-view", "3d");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("다음 사건");
  for (let i = 0; i < 3; i++) {
    await click("개입하지 않고 1개월 진행");
    await click("다음 사건");
  }
  await expect(page.getByRole("dialog")).toHaveAccessibleName("갈라지는 논바닥");
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T01:00:00Z"));
  await page.getByRole("button", { name: /물 사용량을 줄이기/ }).click();
  await page.clock.runFor(1100);
  const burst = page.locator('.choice-flight[data-effect="water"]');
  await expect(burst.locator(".impact-value")).toHaveText("환경 +10");
  await expect(burst.locator(".impact-value")).toBeVisible();
  await expect(burst.locator(".impact-particle").first()).toBeVisible();
  await expect(page.locator(".portrait[data-arrival]")).toHaveCount(0);
  await expect(page.locator(".calendar b")).toHaveText("2월");
  await page.clock.runFor(800);
  await expect(page.locator(".choice-flight")).toHaveCount(0);
});
