// S46-08 (slice 46, Q8's "the Markdown dialog opens at once"; measurement build only, MEASURE=1 MEASURE_BUILD=production
// after `npm run measure:build`): the click on "Markdown" in the document editor on "Performance test", the two
// largest documents slice 26 measured (the dictionary preset and the source-to-target preset, every mapping shown).
// Per click, in the page: `handlerMs`, the click's handler with React's commit (the "event handler blocked updates"
// Next.js's INP warning names); `firstFrameMs`, from the click to the first animation frame after it (the page's next paint;
// the click's own blocking, which INP counts) and whether the dialog is in it; `dialogMs`, from the click until the dialog is shown and the next frame; `textMs`, until its
// box holds the text and the next frame; `blockedMs`, the longest long task from the click until the text is there (the
// INP's blocking part). CLICKS clicks after one warm-up (default 5). Results in test-results/S46-08-<LABEL>.json.
//
//   MEASURE=1 MEASURE_BUILD=production LABEL=before npx playwright test e2e/slice-46/S46-08-markdown.spec.ts

import fs from "node:fs";
import { STORE_SCHEMA } from "../../src/compose";
import { seedLargeData } from "../../src/data/local/dev-data";
import { LARGE_IDS } from "../../src/data/local/seed-large";
import { E2E_DB, E2E_PRODUCTION } from "../config";
import { MEASURE_USE, saveResults } from "../slice-01b/measure";
import { createDocumentAs, formUrl, SEED_IDS, setWorkspace, signInByName, updateDocumentAs } from "../slice-26/helpers";
import { expect, test, type Page } from "./fixtures";

test.use({ ...MEASURE_USE, seed: "docs" });

const CLICKS = Number(process.env.CLICKS ?? 5);
const LABEL = process.env.LABEL ?? "run";

const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? 0;

const oneClick = (page: Page) =>
  page.evaluate(async () => {
    const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));
    const nextFrame = () => new Promise((res) => requestAnimationFrame(() => setTimeout(res, 0)));
    const longs: number[] = [];
    const obs = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) longs.push(e.duration);
    });
    obs.observe({ type: "longtask", buffered: false });
    // the click's Event Timing entry, when the browser records one (a script's click is not a trusted input: none)
    const events: PerformanceEventTiming[] = [];
    const evObs = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) events.push(e as PerformanceEventTiming);
    });
    evObs.observe({ type: "event", durationThreshold: 16, buffered: false } as PerformanceObserverInit);
    const button = document.querySelector<HTMLElement>('[data-testid="button-markdown"]');
    if (!button) return { error: "no button" };
    const t0 = performance.now();
    button.click();
    // the click's handler, React's commit included (a discrete event): what Next.js's INP warning called "blocked updates"
    const handlerMs = +(performance.now() - t0).toFixed(1);
    // the first frame after the click: the page paints after this callback; with the dialog in it, what the person sees
    const frame = await new Promise<{ at: number; dialog: boolean }>((res) => requestAnimationFrame(() => res({ at: performance.now(), dialog: !!document.querySelector('[data-testid="dialog-markdown"]') })));
    const firstFrameMs = +(frame.at - t0).toFixed(1);
    let dialogMs = 0;
    for (;;) {
      if (performance.now() - t0 > 30_000) return { error: "no text" };
      const dialog = document.querySelector('[data-testid="dialog-markdown"]');
      if (dialog && !dialogMs) {
        await nextFrame();
        dialogMs = performance.now() - t0;
      }
      const text = document.querySelector('[data-testid="text-markdown"]')?.textContent ?? "";
      if (dialog && text.length > 100) break;
      await sleep(0);
    }
    await nextFrame();
    const textMs = performance.now() - t0;
    await sleep(300);
    obs.disconnect();
    evObs.disconnect();
    const click = events.filter((e) => e.name === "click" && e.startTime >= t0 - 1);
    const inpMs = click.length ? Math.max(...click.map((e) => e.duration)) : 0;
    const chars = document.querySelector('[data-testid="text-markdown"]')?.textContent?.length ?? 0;
    return { handlerMs, firstFrameMs, dialogInFirstFrame: frame.dialog, inpMs, dialogMs: +dialogMs.toFixed(1), textMs: +textMs.toFixed(1), blockedMs: +Math.max(0, ...longs).toFixed(1), chars };
  });

async function measure(page: Page, label: string, url: string) {
  // the editor's tree is built (the Markdown is made from it); its pages need not be laid out
  await page.goto(url);
  await expect(page.getByTestId("button-markdown")).toBeEnabled({ timeout: 120_000 });
  await page.waitForTimeout(3000);
  const runs: { handlerMs: number; firstFrameMs: number; dialogInFirstFrame: boolean; inpMs: number; dialogMs: number; textMs: number; blockedMs: number; chars: number }[] = [];
  for (let k = 0; k <= CLICKS; k++) {
    const r = await oneClick(page);
    expect(r, `${label} click ${k}`).not.toHaveProperty("error");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("dialog-markdown")).toHaveCount(0);
    await page.waitForTimeout(800);
    if (k > 0) runs.push(r as (typeof runs)[number]);
  }
  return {
    chars: runs[0]!.chars,
    handlerMs: median(runs.map((r) => r.handlerMs)),
    firstFrameMs: median(runs.map((r) => r.firstFrameMs)),
    dialogInFirstFrame: runs.every((r) => r.dialogInFirstFrame),
    dialogMs: median(runs.map((r) => r.dialogMs)),
    textMs: median(runs.map((r) => r.textMs)),
    blockedMs: median(runs.map((r) => r.blockedMs)),
    runs,
  };
}

test("S46-08: the Markdown button on “Performance test”'s two largest documents", async ({ page, browser }) => {
  expect(E2E_PRODUCTION, "measurement build only (MEASURE_BUILD=production)").toBe(true);
  test.setTimeout(30 * 60_000);
  await seedLargeData(E2E_DB, STORE_SCHEMA);
  await setWorkspace(LARGE_IDS.workspace, { infodoc: true });
  const results: Record<string, unknown> = { browser: browser.version(), clicks: CLICKS };
  await signInByName(page, "Łukasz");
  for (const preset of ["dictionary", "s2t"] as const) {
    const { document } = await createDocumentAs(SEED_IDS.userLukasz, preset, LARGE_IDS.workspace);
    await updateDocumentAs(SEED_IDS.userLukasz, document.name, { scope: { mappings: "all" } }, LARGE_IDS.workspace);
    // the same recipe before and after slice 46: the dictionary preset's options without slice 46's Alias, which the
    // build before it refuses
    const dict = document.sections.find((s) => s.type === "dict");
    if (dict) {
      const o = dict.options as { entity: string[]; columns: string[] };
      const options = { ...o, entity: o.entity.filter((x) => x !== "alias"), columns: o.columns.filter((x) => x !== "alias") };
      await updateDocumentAs(SEED_IDS.userLukasz, document.name, { section: { id: dict.id, options } }, LARGE_IDS.workspace);
    }
    results[preset] = await measure(page, preset, formUrl(document.id, LARGE_IDS.workspace));
    saveResults(`S46-08-${LABEL}`, results);
    fs.mkdirSync(".data/measure/s46", { recursive: true });
    fs.writeFileSync(`.data/measure/s46/S46-08-${LABEL}.json`, JSON.stringify(results, null, 2));
  }
});

