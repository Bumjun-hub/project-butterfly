import { expect, test, type Page } from "@playwright/test";
import { encodeSave } from "../../src/engine";
import { createSession } from "../../src/features/world/session";

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
async function load(page: Page, text: string) {
  await click(page, "저장 및 불러오기");
  await page
    .getByLabel("파일 불러오기")
    .setInputFiles({ name: "map.json", mimeType: "application/json", buffer: Buffer.from(text) });
  await click(page, "이 세계 불러오기");
  await page.keyboard.press("Escape");
}

test("inspects a school from the map, pauses time and follows the teacher", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const narrow = info.project.name === "chromium-narrow";
  if (!narrow) await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-view", "3d", { timeout: 15000 });
  await click(page, "움직임 끄기");
  const dialog = page.getByRole("dialog");
  if (!narrow) {
    await page.mouse.move(680, 270);
    await expect(canvas).toHaveAttribute("data-building", "마을 회관");
    await page.mouse.down();
    await page.mouse.move(680, 310);
    await page.mouse.up();
    await expect(dialog).toHaveCount(0);
  }
  await click(page, "게임 메뉴");
  await click(page, "새 세계");
  await page.getByLabel("세계 시드").fill("0");
  await click(page, "세계 생성");
  await click(page, "다음 사건");
  await page.getByRole("button", { name: /곡식을 팔아 새 농법 연구하기/ }).click();
  if (narrow) {
    await page.getByLabel("지도 조작").click();
    await click(page, "건물 둘러보기");
    await expect(dialog).toHaveAccessibleName("마을 회관");
    await dialog.getByLabel("건물 둘러보기").selectOption({ label: "농업 학당" });
  } else {
    await page.mouse.move(325, 275);
    await expect(canvas).toHaveAttribute("data-building", "농업 학당");
    await page.mouse.click(325, 275);
  }
  await expect(dialog).toHaveAccessibleName("농업 학당");
  await expect(dialog).toContainText("판매 대금으로 새 농법을 연구한다");
  await expect(dialog).toContainText("기술 연구 한도 +3");
  await expect(dialog).toContainText("집계 전");
  await click(page, "교사 따라가기");
  await expect(page.locator(".watch-panel")).toContainText("교사");
  await click(page, "교사 주민 정보");
  await expect(dialog).toHaveAccessibleName("가람 교사");
  await expect(dialog).toContainText("농업 학당");
  await expect(dialog).toContainText("집계 전");
  await click(page, "일터 살펴보기");
  await expect(dialog).toHaveAccessibleName("농업 학당");
  await expect(dialog).toContainText("교사 · 가람");
  await page.keyboard.press("Escape");
  await expect(page.locator(".watch-panel")).toContainText("교사");
  await expect(page.getByRole("button", { name: "자동 진행" })).toBeVisible();
});

test("renders a live city, rotates the orthographic view, zooms and resets", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await click(page, "움직임 끄기");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-view", "3d", { timeout: 15000 });
  const initial = await canvas.screenshot();
  await page.getByLabel("지도 조작").click();
  await click(page, "지도 오른쪽 회전");
  await expect(canvas).toHaveAttribute("data-angle", "41");
  const turned = await canvas.screenshot();
  expect(initial.equals(turned)).toBe(false);
  const rect = await canvas.boundingBox();
  if (!rect) throw Error("Missing map");
  const x = rect.x + rect.width * 0.5,
    y = rect.y + rect.height * 0.5;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 100, y, { steps: 4 });
  await page.mouse.up();
  await expect(canvas).toHaveAttribute("data-angle", "1");
  await click(page, "지도 확대");
  await expect(canvas).toHaveAttribute("data-zoom", "1.25");
  await click(page, "지도 원래 크기");
  await expect(canvas).toHaveAttribute("data-angle", "-4");
  await expect(canvas).toHaveAttribute("data-zoom", "1");
  const { getState } = createSession();
  const game = getState();
  game.configure("해오름", "42");
  game.setStop(false);
  game.toggle();
  for (let i = 0; i < 1200; i++) game.tick(getState().world, getState().month);
  expect(getState().world.age).toBe("urban");
  await load(page, encodeSave(getState()));
  await expect(page.locator(".world-title")).toContainText("도시 시대");
  await expect(canvas).toHaveAttribute("data-view", "3d");
  const city = await canvas.screenshot();
  expect(city.equals(initial)).toBe(false);
  await page.screenshot({ path: info.outputPath("city.png"), fullPage: true });
  await canvas.evaluate((node: HTMLCanvasElement) => {
    const ext = node.getContext("webgl2")?.getExtension("WEBGL_lose_context");
    if (!ext) throw Error("Context loss simulation unavailable");
    ext.loseContext();
  });
  await expect(canvas).toHaveAttribute("data-view", "2d");
  await expect(page.locator(".world-title")).toContainText("도시 시대");
  await expect(canvas).toHaveAccessibleName(/해오름 섬 지도 · 인구 450명 · 2D/);
});

test("redraws the same seed on checkout and draws no idle frames", async ({ page }) => {
  await page.addInitScript(() => {
    const prototype = WebGL2RenderingContext.prototype;
    const original = prototype.drawArrays;
    prototype.drawArrays = function (...args) {
      const el = this.canvas;
      if (el instanceof HTMLCanvasElement)
        el.dataset.draws = String(Number(el.dataset.draws ?? 0) + 1);
      return original.apply(this, args);
    };
  });
  const { getState } = createSession(),
    game = getState();
  game.configure("별", "0");
  game.advance("next");
  game.choose(getState().world, "0-2-harvest", "study");
  game.fork("0-2-harvest");
  game.choose(getState().world, "0-2-harvest", "share");
  await page.goto("/");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-view", "3d", { timeout: 15000 });
  const draws = async () => Number(await canvas.getAttribute("data-draws"));
  const before = await draws();
  expect(before).toBeGreaterThan(0);
  await load(page, encodeSave(getState()));
  await expect.poll(draws).toBeGreaterThan(before);
  // Compare only the island, excluding overlaid controls and dialog focus outlines.
  const picture = async () => {
    const box = await canvas.boundingBox();
    if (!box) throw Error("Missing island");
    return page.screenshot({
      clip: {
        x: box.x + box.width * 0.18,
        y: box.y + box.height * 0.2,
        width: box.width * 0.64,
        height: box.height * 0.6,
      },
    });
  };
  const branch = await picture();
  const idle = await draws();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 8;
        function next() {
          if (--frames > 0) requestAnimationFrame(next);
          else resolve();
        }
        requestAnimationFrame(next);
      }),
  );
  expect(await draws()).toBe(idle);
  await click(page, "게임 메뉴");
  await click(page, "두 마을 비교");
  await click(page, "원래 세계로 돌아가기");
  await expect.poll(draws).toBeGreaterThan(idle);
  const original = await picture();
  expect(original.equals(branch)).toBe(false);
  await click(page, "게임 메뉴");
  await click(page, "두 마을 비교");
  await click(page, "분기 1 전환");
  await expect.poll(async () => branch.equals(await picture())).toBe(true);
});

test("retains a playable 2D map if WebGL is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        return type === "webgl2" ? null : Reflect.apply(get, this, [type, ...args]);
      },
    });
  });
  await page.goto("/");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-view", "2d", { timeout: 15000 });
  await page.getByLabel("지도 조작").click();
  await expect(page.getByRole("button", { name: "지도 오른쪽 회전" })).toHaveCount(0);
  await click(page, "지도 확대");
  await expect(canvas).toHaveAttribute("style", /1.25/);
  await page.getByLabel("추가 진행 옵션").click();
  await click(page, "1년 진행");
  await expect(canvas).toHaveAccessibleName(/102명 · 2D/);
});

test("시대 발전은 연도 전환 때만 알리고 같은 세계를 다시 불러오면 비운다", async ({ page }) => {
  const { getState } = createSession();
  const game = getState();
  game.configure("해오름", "42");
  game.setStop(false);
  game.toggle();
  let before = getState();
  for (let i = 0; i < 1200 && getState().world.age === "settlement"; i++) {
    before = getState();
    game.tick(before.world, before.month);
  }
  expect(getState().world.age).toBe("agricultural");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await load(page, encodeSave(before));
  const toast = page.locator(".news-toast");
  await expect(toast).toHaveCount(0);
  await click(page, "1개월 진행");
  if (before.world.pendingEvent) {
    await click(page, "개입하지 않고 1개월 진행");
  }
  if (getState().world.pendingEvent) {
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(toast).toHaveCount(0);
    await page.keyboard.press("Escape");
  }
  await expect(toast).toContainText("농경 시대");
  await load(page, encodeSave(getState()));
  await expect(toast).toHaveCount(0);
  await click(page, "게임 메뉴");
  await click(page, "마을 소식");
  await expect(page.locator(".news-log")).toHaveCount(0);
});
