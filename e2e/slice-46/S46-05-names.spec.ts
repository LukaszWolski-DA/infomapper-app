// S46-05 (slice 46, B1; measurement build only, MEASURE=1 MEASURE_BUILD=production after `npm run measure:build`):
// the names switch on “Performance test” with an alias on every entity and attribute (the e2e data file only), both
// check boxes, without and with card exceptions (every tenth entity card with both exceptions set), in S6A-09's two
// views (30 % around ent:23, 100 % dense). Per switch, in the page and untraced:
// - `shownMs`: from the click until the check box shows the new state, plus the next frame (S11-13's in-page time);
// - `commits`: the canvas's commits from the click until none for SETTLE_MS (`window.__imCanvasCommits`, development
//   only, so 0 in the measurement build: read `longMs` there);
// - `longMs`: the main thread's long tasks (over 50 ms) after the names were shown, until SETTLE_MS without one: the
//   work the server's answer and its fresh page cost (B1's lag);
// - `lastLongMs`: when the last of them ended, from the click.
// ROUNDS rounds (default 3), the switches in a balanced order. Results in test-results/S46-05-<LABEL>.json.
//
//   MEASURE=1 MEASURE_BUILD=production LABEL=before npx playwright test e2e/slice-46/S46-05-names.spec.ts

import fs from "node:fs";
import { buildWriteSet, nextVersion, type Write } from "../../src/domain/changes";
import { uuidv7 } from "../../src/domain/ids";
import { resetDevData, seedLargeData } from "../../src/data/local/dev-data";
import { LARGE_IDS } from "../../src/data/local/seed-large";
import { E2E_DB, E2E_PRODUCTION } from "../config";
import { LARGE_URL, MEASURE_USE, saveResults } from "../slice-01b/measure";
import { loadItems, SEED_IDS, store } from "../slice-01a/helpers";
import { aliasEverything, views, type View } from "../slice-11/measure";
import { expect, test, type Page } from "./fixtures";
import { signInAs } from "../slice-11/helpers";

test.use(MEASURE_USE);

const ROUNDS = Number(process.env.ROUNDS ?? 3);
const SETTLE_MS = 2500;
const LABEL = process.env.LABEL ?? "run";

/** Every tenth entity card of the canvas gets both exceptions ("alias" while the canvas shows names). */
async function setExceptions(): Promise<number> {
  const items = (await loadItems(LARGE_IDS.workspace, LARGE_IDS.canvas)).filter((i) => i.entity_id);
  const ctx = { actorId: SEED_IDS.userLukasz, now: new Date().toISOString(), newId: () => uuidv7() };
  const chosen = items.filter((_, k) => k % 10 === 0);
  const writes: Write[] = chosen.map((i): Write => ({ kind: "update", table: "canvas_item", before: i, row: nextVersion(ctx, i, { entity_names: "alias", attribute_names: "alias" }) }));
  const applied = await store().apply(buildWriteSet(ctx, LARGE_IDS.workspace, writes));
  if (!applied.ok) throw new Error(applied.error.message);
  return chosen.length;
}

async function open(page: Page, view: View) {
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [`infomapper:view:${LARGE_IDS.canvas}`, JSON.stringify(view)] as const);
  await page.goto(LARGE_URL);
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await page.mouse.move(2, 400);
  await page.waitForTimeout(1500);
  await page.getByTestId("button-names").click();
  await expect(page.getByTestId("menu-names")).toBeVisible();
}

/** One switch, timed in the page (see the header). */
const oneSwitch = (page: Page, id: string) =>
  page.evaluate(
    async ([id, settle]) => {
      const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));
      const nextFrame = () => new Promise((res) => requestAnimationFrame(() => setTimeout(res, 0)));
      const box = document.querySelector<HTMLInputElement>(`[data-testid="${id}"]`);
      if (!box) return { error: `no ${id}` };
      const before = box.getAttribute("data-state");
      const w = window as unknown as { __imCanvasCommits?: number };
      const c0 = w.__imCanvasCommits ?? 0;
      const longs: { start: number; end: number }[] = [];
      const obs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) longs.push({ start: e.startTime, end: e.startTime + e.duration });
      });
      obs.observe({ type: "longtask", buffered: false });
      const t0 = performance.now();
      box.click();
      while (box.getAttribute("data-state") === before) {
        if (performance.now() - t0 > 10_000) return { error: `${id}: not switched` };
        await sleep(0);
      }
      await nextFrame();
      const shown = performance.now();
      // settled: no long task and no canvas commit for `settle` ms
      let lastChange = performance.now();
      let seenLongs = 0;
      let seenCommits = c0;
      while (performance.now() - lastChange < settle) {
        await sleep(50);
        const c = w.__imCanvasCommits ?? 0;
        if (longs.length !== seenLongs || c !== seenCommits) {
          seenLongs = longs.length;
          seenCommits = c;
          lastChange = performance.now();
        }
        if (performance.now() - t0 > 30_000) break;
      }
      obs.disconnect();
      const after = longs.filter((l) => l.end > shown);
      return {
        state: box.getAttribute("data-state"),
        shownMs: +(shown - t0).toFixed(1),
        commits: (w.__imCanvasCommits ?? 0) - c0,
        longMs: +after.reduce((s, l) => s + (l.end - Math.max(l.start, shown)), 0).toFixed(1),
        lastLongMs: after.length ? +(Math.max(...after.map((l) => l.end)) - t0).toFixed(1) : 0,
      };
    },
    [id, SETTLE_MS] as const,
  );

const SWITCHES = ["check-entity-aliases", "check-attribute-aliases"] as const;

test("S46-05: the names switch on “Performance test”, both check boxes, without and with exceptions, at 30 % and 100 % dense", async ({ page, browser }) => {
  expect(E2E_PRODUCTION, "measurement build only (MEASURE_BUILD=production)").toBe(true);
  test.setTimeout(120 * 60_000);
  await resetDevData(E2E_DB);
  await seedLargeData(E2E_DB);
  const aliased = await aliasEverything();
  await signInAs(page, "Łukasz");
  await page.goto(LARGE_URL);
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  const pane = await page.locator(".react-flow__pane").evaluate((el) => ({ w: el.clientWidth, h: el.clientHeight }));
  const all = views(pane);
  const runs: Record<string, unknown[]> = {};
  let exceptions = 0;
  for (const withExceptions of [false, true]) {
    if (withExceptions) exceptions = await setExceptions();
    for (let round = 0; round < ROUNDS; round++) {
      const order = round % 2 === 0 ? SWITCHES : ([...SWITCHES].reverse() as unknown as typeof SWITCHES);
      for (const [name, view] of Object.entries(all)) {
        for (const id of order) {
          // on and off: a switch with exceptions clears them, so each round with exceptions sets them again first
          if (withExceptions && round > 0) await setExceptions();
          await open(page, view);
          for (const dir of ["on", "off"]) {
            const r = await oneSwitch(page, id);
            expect(r, `${name} ${id} ${dir} round ${round}`).not.toHaveProperty("error");
            (runs[`${withExceptions ? "exceptions" : "plain"} · ${name} · ${id.replace("check-", "")} · ${dir}`] ??= []).push({ round, ...r });
          }
          saveResults(`S46-05-${LABEL}`, { browser: browser.version(), pane, aliased, exceptions, rounds: ROUNDS, settleMs: SETTLE_MS, runs });
        }
      }
    }
  }
  const results = { browser: browser.version(), pane, aliased, exceptions, rounds: ROUNDS, settleMs: SETTLE_MS, runs };
  saveResults(`S46-05-${LABEL}`, results);
  // kept apart from test-results/, which the next Playwright run empties
  fs.mkdirSync(".data/measure/s46", { recursive: true });
  fs.writeFileSync(`.data/measure/s46/S46-05-${LABEL}.json`, JSON.stringify(results, null, 2));
});
