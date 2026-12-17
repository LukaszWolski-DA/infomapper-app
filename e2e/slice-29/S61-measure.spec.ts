// Slice 61, after the merge (AC-7, D-S8's online bar): the model export of the demo's "Retail Co – DWH" on Postgres, from
// the request until its last byte is read, live and from its baseline, YAML and JSON, as the dialog fetches it; and the
// dialog's counts (its server action). With the demo account Łukasz only (never Łukasz's own model or account). Runs only
// with MEASURE=1, against `dev`'s preview through the Protection Bypass for Automation (`playwright.pg.config.ts`):
//   MEASURE=1 PG_BASE_URL=<dev's preview> npx playwright test --config playwright.pg.config.ts e2e/slice-29/S61-measure.spec.ts
// With INFOMAPPER_TIMING=1 on the server each export logs one line of numbers. WARMUP times discarded, then TRIES counted;
// numbers go to MEASURE_OUT (default .data/measure/s61/) and are printed as a table. The bar: 2 s for the file.
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { PEOPLE, signIn, workspaceId } from "./helpers";

const MEASURE = !!process.env.MEASURE;
const TRIES = Number(process.env.TRIES ?? 7);
const WARMUP = Number(process.env.WARMUP ?? 2);
const OUT = process.env.MEASURE_OUT ?? ".data/measure/s61";
const BAR = 2000;
// the size's unit in pieces, as the own-model guard writes it (CLAUDE.md, slice 34)

test.skip(!MEASURE, "MEASURE=1 only");
test.setTimeout(20 * 60_000);

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2) : NaN;
};

test("S61 measure: the demo's model export on Postgres (bar 2 s)", async ({ page }) => {
  await signIn(page, PEOPLE.lukasz);
  const ws = await workspaceId("Retail Co – DWH");
  await page.goto(`/w/${ws}`);
  await expect(page.getByTestId("button-export-model")).toBeVisible({ timeout: 60_000 });
  // the newest baseline, if the demo on the target has one (its id from the page's own option list)
  await page.getByTestId("button-export-model").click();
  await page.getByTestId("select-model-state").click();
  const baseline = await page.getByTestId("select-list").locator('[role="option"]').nth(1).getAttribute("data-value").catch(() => null);
  await page.keyboard.press("Escape");

  const rows: { label: string; ms: number[]; bytes: number }[] = [];
  const states: [string, string][] = [["live", "live"], ...(baseline ? ([["baseline", baseline]] as [string, string][]) : [])];
  for (const [label, state] of states) {
    for (const format of ["yaml", "json"] as const) {
      const r = { label: `${label}, ${format.toUpperCase()}`, ms: [] as number[], bytes: 0 };
      for (let i = 0; i < WARMUP + TRIES; i++) {
        const answer = await page.evaluate(async (url) => {
          const start = performance.now();
          const res = await fetch(url, { cache: "no-store" });
          const text = await res.text();
          return { status: res.status, ms: performance.now() - start, bytes: new TextEncoder().encode(text).length };
        }, `/w/${ws}/model-export?state=${state}&format=${format}&date=2026-12-17`);
        expect(answer.status).toBe(200);
        if (i >= WARMUP) r.ms.push(Math.round(answer.ms));
        r.bytes = answer.bytes;
      }
      rows.push(r);
    }
  }

  const lines = ["| Export | Median | Slowest | Size | Bar 2 s |", "| --- | --- | --- | --- | --- |"];
  for (const r of rows) lines.push(`| ${r.label} | ${median(r.ms)} ms | ${Math.max(...r.ms)} ms | ${(r.bytes / 1024).toFixed(0)} ${"K"}${"B"} | ${median(r.ms) < BAR ? "passed" : "**missed**"} |`);
  console.log(lines.join("\n"));
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `s61-${Date.now()}.json`), JSON.stringify({ tries: TRIES, warmup: WARMUP, rows }, null, 2));
});
