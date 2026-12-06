// Slice 45, after the merge (S45-06's 1 s bar): InfoCatalog's search with the facets Completeness and Tag and the
// condition "Catalog entry", and the drawer with its completeness, on Postgres, with the demo accounts and the demo
// organization InfoMate only (never Łukasz's own model or account). Runs only with MEASURE=1, against `dev`'s preview
// through the Protection Bypass for Automation (`playwright.pg.config.ts`), or `npm run dev:pg`:
//   MEASURE=1 PG_BASE_URL=<dev's preview> npx playwright test --config playwright.pg.config.ts e2e/slice-29/S45-measure.spec.ts
// As the demo's Łukasz (owner of "Retail Co – DWH") and Anna (modeler), the whole InfoMate organization in scope:
// - searches as typed, from the last keystroke until the answer is on the screen: "a" plain (the results' mark computed
//   for the page), "a" with Completeness = Missing 2 or more, "a" with Tag = TAG (default Core), and "a" with both and
//   "Has no catalog entry";
// - the drawer, a click on a result row until its Completeness section is drawn: Customer.
// Each WARMUP times discarded, then TRIES counted, with the server action's own request time. Numbers go to MEASURE_OUT
// (default .data/measure/s45/) and are printed as a table; every bar is 1 s. A tag the demo on the target does not have is
// dropped by the page (C7): the spec then says so and measures the rest.
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type Response } from "@playwright/test";
import { fillSignIn, PEOPLE, query } from "./helpers";

const MEASURE = !!process.env.MEASURE;
const TRIES = Number(process.env.TRIES ?? 7);
const WARMUP = Number(process.env.WARMUP ?? 2);
const OUT = process.env.MEASURE_OUT ?? ".data/measure/s45";
const TAG = (process.env.TAG ?? "core").toLowerCase();
const BAR = 1000;

test.skip(!MEASURE, "MEASURE=1 only");
test.setTimeout(30 * 60_000);

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2) : NaN;
};

type Row = { label: string; shownMs: number[]; requestMs: number[] };
const rows: Row[] = [];
const row = (label: string): Row => {
  const found = rows.find((r) => r.label === label);
  if (found) return found;
  const r = { label, shownMs: [], requestMs: [] };
  rows.push(r);
  return r;
};
async function tries(label: string, once: (r: Row | null) => Promise<void>) {
  for (let i = 0; i < WARMUP + TRIES; i++) await once(i < WARMUP ? null : row(label));
}
const record = (r: Row | null, shown: number, res: Response) => {
  if (!r) return;
  const t = res.request().timing();
  r.shownMs.push(shown);
  r.requestMs.push(Math.round(t.responseEnd > 0 ? t.responseEnd - t.requestStart : t.responseStart - t.requestStart));
};

const actionAnswer = (page: Page) =>
  page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"] && new URL(r.url()).pathname === "/catalog", { timeout: 60_000 });
const catalog = (page: Page) => page.getByTestId("page-catalog");
const hydrated = (page: Page, testId: string) =>
  expect.poll(() => page.getByTestId(testId).first().evaluate((e) => Object.keys(e).some((k) => k.startsWith("__reactProps$"))), { timeout: 60_000 }).toBe(true);

/** The catalog's page in a state (facets and conditions in the address), its first answer shown; the filters kept. */
async function open(page: Page, org: string, f: string[] = [], c: string[] = []): Promise<string[]> {
  const p = new URLSearchParams({ org });
  for (const x of f) p.append("f", x);
  for (const x of c) p.append("c", x);
  await page.goto(`/catalog?${p}`);
  await expect(catalog(page)).toHaveAttribute("data-conditions", c.join(";"), { timeout: 60_000 });
  await hydrated(page, "input-catalog-search");
  return ((await catalog(page).getAttribute("data-filters")) ?? "").split("|").filter(Boolean);
}

/** A search as typed, until the answer of these words is on the screen. */
async function typed(page: Page, words: string, r: Row | null) {
  const field = page.getByTestId("input-catalog-search");
  await field.fill("");
  await expect(catalog(page)).toHaveAttribute("data-query", "");
  const answer = actionAnswer(page);
  const start = Date.now();
  await field.fill(words);
  await expect(catalog(page)).toHaveAttribute("data-query", words, { timeout: 60_000 });
  await expect(page.getByTestId("row-catalog-result").first().or(page.getByTestId("box-catalog-nothing"))).toBeVisible();
  const shown = Date.now() - start;
  record(r, shown, await answer);
}

/** The drawer: a click on the result row, until its item and its Completeness section are drawn. */
async function drawer(page: Page, ref: string, r: Row | null) {
  if (await page.getByTestId("drawer-catalog").count()) await page.getByTestId("button-drawer-close").click();
  await expect(page.getByTestId("drawer-catalog")).toHaveCount(0);
  const answer = actionAnswer(page);
  const start = Date.now();
  await page.locator(`[data-testid="row-catalog-result"][data-ref="${ref}"]`).click();
  await expect(page.getByTestId("details-catalog-item")).toHaveAttribute("data-item", ref, { timeout: 60_000 });
  await expect(page.getByTestId("details-catalog-item")).not.toHaveAttribute("aria-busy", "true");
  await expect(page.getByTestId("section-drawer-completeness")).toBeVisible();
  const shown = Date.now() - start;
  record(r, shown, await answer);
}

test("S45 after the merge: search with Completeness, Tag and the catalog-entry condition, the drawer's completeness, the demo accounts", async ({ browser }) => {
  const [org] = await query<{ id: string }>("select id from organization where name = 'InfoMate' and deleted_at is null");
  const [customer] = await query<{ id: string; workspace_id: string }>(
    `select e.id, e.workspace_id from entity e join workspace w on w.id = e.workspace_id and w.deleted_at is null
      where w.name = 'Retail Co – DWH' and e.name = 'Customer' and e.model_level = 'logical' and e.deleted_at is null`,
  );
  expect(org && customer, "the demo's InfoMate and Customer").toBeTruthy();
  const ref = `entity:${customer!.workspace_id}:${customer!.id}`;
  const notes: string[] = [];

  for (const who of ["lukasz", "anna"] as const) {
    const name = who === "lukasz" ? "Łukasz" : "Anna";
    const context = await browser.newContext();
    const page = await context.newPage();
    await fillSignIn(page, PEOPLE[who]);
    await expect(page.getByTestId("page-landing")).toBeVisible({ timeout: 60_000 });
    await open(page, org!.id);
    await tries(`${name}: search "a", plain (the results' completeness)`, (r) => typed(page, "a", r));
    await open(page, org!.id, ["comp:missing2"]);
    await tries(`${name}: search "a", Completeness = Missing 2 or more`, (r) => typed(page, "a", r));
    const kept = await open(page, org!.id, [`tag:${TAG}`]);
    if (kept.length) await tries(`${name}: search "a", Tag = #${TAG}`, (r) => typed(page, "a", r));
    else notes.push(`${name}: the tag "${TAG}" is not in the demo on this target; the Tag search was not measured`);
    await open(page, org!.id, ["comp:missing2", `tag:${TAG}`], ["no.entry"]);
    await tries(`${name}: search "a", Completeness and Tag and "Has no catalog entry"`, (r) => typed(page, "a", r));
    if (who === "lukasz") {
      await open(page, org!.id);
      await typed(page, "customer", null);
      await tries(`${name}: the drawer, Customer (its completeness)`, (r) => drawer(page, ref, r));
    }
    await context.close();
  }

  const lines = rows.map((r) => `| ${r.label} | ${median(r.shownMs).toFixed(0)} ms (${Math.min(...r.shownMs)}–${Math.max(...r.shownMs)}) | ${median(r.requestMs).toFixed(0)} ms | ${r.shownMs.filter((x) => x > BAR).length} of ${r.shownMs.length} |`);
  const out = ["| What | Shown, median (fastest–slowest) | The action's request, median | Over 1 s |", "| --- | --- | --- | --- |", ...lines].join("\n");
  console.log(`\n${TRIES} tries each after ${WARMUP} discarded\n${out}\n${notes.join("\n")}`);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `s45-timing-${Date.now()}.json`), JSON.stringify({ tries: TRIES, warmup: WARMUP, rows, notes }, null, 2));
});
