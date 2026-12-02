// Slice 42, after the merge (S42-05's three 1 s bars): InfoCatalog's search with catalog entries, the drawer of an item
// with an entry and an entry's save, on Postgres, with the demo accounts and the demo organization InfoMate only (never
// Łukasz's own model or account). Runs only with MEASURE=1, against `dev`'s preview through the Protection Bypass for
// Automation (`playwright.pg.config.ts`), or `npm run dev:pg`:
//   MEASURE=1 PG_BASE_URL=<dev's preview> npx playwright test --config playwright.pg.config.ts e2e/slice-29/S42-measure.spec.ts
// As the demo's Łukasz (owner of "Retail Co – DWH") and Anna (modeler), the whole InfoMate organization in scope:
// - searches as typed, from the last keystroke until the answer is on the screen: "customer", "#Core" (tags only) and
//   DESCRIPTION_WORD, a word only in an entry's description (the last tier); for comparison slice 40's plain "a" and "a"
//   with the facet Personal data;
// - the drawer, a click on a result row until its Catalog box is drawn: Customer (with an entry: its description shown)
//   and Customer Address (without one: "No catalog entry yet.");
// - an entry's save (Łukasz only), Save until the toast "Catalog entry saved.": a short description on SAVE_ITEM, a source
//   column no spec and no acceptance uses, removed again after every try with an empty save ("Catalog entry removed.",
//   not counted), so the demo ends as it began (each try leaves a soft-deleted row and its change events, as every write
//   does). The spec refuses to start if SAVE_ITEM already has a live entry.
// Each WARMUP times discarded, then TRIES counted, with the server action's own request time. Numbers go to MEASURE_OUT
// (default .data/measure/s42/) and are printed as a table; every bar is 1 s.
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type Response } from "@playwright/test";
import { fillSignIn, PEOPLE, query } from "./helpers";

const MEASURE = !!process.env.MEASURE;
const TRIES = Number(process.env.TRIES ?? 7);
const WARMUP = Number(process.env.WARMUP ?? 2);
const OUT = process.env.MEASURE_OUT ?? ".data/measure/s42";
/** A word in an entry's description only (the demo's Customer entry on `infomapper-dev`, written in step 7). */
const DESCRIPTION_WORD = process.env.DESCRIPTION_WORD ?? "hurtowy";
/** The save's item: a source column of the demo's table `items` that no spec or acceptance step uses. */
const SAVE_ITEM = { table: "items", column: "cat_code" };
const FACET = "class:PII";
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
const box = (page: Page) => page.getByTestId("section-drawer-catalog");
const dialog = (page: Page) => page.getByTestId("dialog-catalog-entry");
const toast = (page: Page, text: string) => page.getByTestId("toast").filter({ hasText: text });
const hydrated = (page: Page, testId: string) =>
  expect.poll(() => page.getByTestId(testId).first().evaluate((e) => Object.keys(e).some((k) => k.startsWith("__reactProps$"))), { timeout: 60_000 }).toBe(true);

/** The catalog's page in a state (a facet in the address), its first answer shown. */
async function open(page: Page, org: string, f: string[] = []) {
  const p = new URLSearchParams({ org });
  for (const x of f) p.append("f", x);
  await page.goto(`/catalog?${p}`);
  await expect(catalog(page)).toHaveAttribute("data-filters", f.join("|"), { timeout: 60_000 });
  await hydrated(page, "input-catalog-search");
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

/** The drawer: a click on the result row, until its item and its Catalog box (with or without an entry) are drawn. */
async function drawer(page: Page, ref: string, withEntry: boolean, r: Row | null) {
  if (await page.getByTestId("drawer-catalog").count()) await page.getByTestId("button-drawer-close").click();
  await expect(page.getByTestId("drawer-catalog")).toHaveCount(0);
  const answer = actionAnswer(page);
  const start = Date.now();
  await page.locator(`[data-testid="row-catalog-result"][data-ref="${ref}"]`).click();
  await expect(page.getByTestId("details-catalog-item")).toHaveAttribute("data-item", ref, { timeout: 60_000 });
  await expect(page.getByTestId("details-catalog-item")).not.toHaveAttribute("aria-busy", "true");
  await expect(withEntry ? box(page).getByTestId("text-catalog-description") : box(page).getByTestId("text-catalog-empty")).toBeVisible();
  const shown = Date.now() - start;
  record(r, shown, await answer);
}

/** The entry dialog opened from the drawer's button, once the organization's tags are in. */
async function openDialog(page: Page) {
  await hydrated(page, "button-catalog-edit");
  await page.getByTestId("button-catalog-edit").click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByTestId("list-catalog-org-tags")).toHaveAttribute("data-loaded", "true", { timeout: 60_000 });
}

/** An entry's save: a short description, Save until "Catalog entry saved."; then removed again by an empty save. */
async function save(page: Page, org: string, ref: string, n: number, r: Row | null) {
  await page.goto(`/catalog?${new URLSearchParams({ org, item: ref })}`);
  await expect(page.getByTestId("details-catalog-item")).toHaveAttribute("data-item", ref, { timeout: 60_000 });
  await expect(box(page).getByTestId("text-catalog-empty")).toBeVisible();
  await openDialog(page);
  await dialog(page).getByTestId("input-catalog-description").fill(`Preview measurement ${n}.`);
  const answer = actionAnswer(page);
  const start = Date.now();
  await dialog(page).getByTestId("button-catalog-entry-save").click();
  await expect(toast(page, "Catalog entry saved.")).toBeVisible({ timeout: 60_000 });
  const shown = Date.now() - start;
  record(r, shown, await answer);
  // removed again (not counted): the drawer shows the entry, then an empty save
  await expect(dialog(page)).toHaveCount(0);
  await expect(box(page).getByTestId("text-catalog-description")).toHaveText(`Preview measurement ${n}.`, { timeout: 60_000 });
  await openDialog(page);
  await dialog(page).getByTestId("input-catalog-description").fill("");
  await dialog(page).getByTestId("button-catalog-entry-save").click();
  await expect(toast(page, "Catalog entry removed.")).toBeVisible({ timeout: 60_000 });
  await expect(box(page).getByTestId("text-catalog-empty")).toBeVisible({ timeout: 60_000 });
}

test("S42 after the merge: search with catalog entries, the drawer's Catalog box and an entry's save, the demo accounts", async ({ browser }) => {
  const [org] = await query<{ id: string }>("select id from organization where name = 'InfoMate' and deleted_at is null");
  const entities = await query<{ id: string; workspace_id: string; name: string }>(
    `select e.id, e.workspace_id, e.name from entity e join workspace w on w.id = e.workspace_id and w.deleted_at is null
      where w.name = 'Retail Co – DWH' and e.name in ('Customer', 'Customer Address') and e.model_level = 'logical' and e.deleted_at is null`,
  );
  const [column] = await query<{ id: string; workspace_id: string }>(
    `select c.id, c.workspace_id from source_column c join source_table t on t.id = c.source_table_id and t.deleted_at is null
       join workspace w on w.id = c.workspace_id and w.deleted_at is null
      where w.name = 'Retail Co – DWH' and t.name = $1 and c.name = $2 and c.deleted_at is null`,
    [SAVE_ITEM.table, SAVE_ITEM.column],
  );
  const customer = entities.find((e) => e.name === "Customer");
  const address = entities.find((e) => e.name === "Customer Address");
  expect(org && customer && address && column, "the demo's InfoMate, Customer, Customer Address and items.cat_code").toBeTruthy();
  const [entry] = await query<{ n: number }>("select count(*)::int as n from catalog_entry where entity_id = $1 and deleted_at is null", [customer!.id]);
  expect(entry!.n, "Customer has its catalog entry (the drawer with an entry)").toBe(1);
  const [taken] = await query<{ n: number }>("select count(*)::int as n from catalog_entry where source_column_id = $1 and deleted_at is null", [column!.id]);
  expect(taken!.n, `${SAVE_ITEM.table}.${SAVE_ITEM.column} has no live entry before the save's tries`).toBe(0);
  const ref = (kind: string, x: { id: string; workspace_id: string }) => `${kind}:${x.workspace_id}:${x.id}`;

  for (const who of ["lukasz", "anna"] as const) {
    const name = who === "lukasz" ? "Łukasz" : "Anna";
    const context = await browser.newContext();
    const page = await context.newPage();
    await fillSignIn(page, PEOPLE[who]);
    await expect(page.getByTestId("page-landing")).toBeVisible({ timeout: 60_000 });
    await open(page, org!.id);
    for (const words of ["customer", "#Core", DESCRIPTION_WORD]) await tries(`${name}: search "${words}" (with entries)`, (r) => typed(page, words, r));
    // for comparison: slice 40's plain search and a filtered one
    await tries(`${name}: search "a", plain`, (r) => typed(page, "a", r));
    await open(page, org!.id, [FACET]);
    await tries(`${name}: search "a", one facet (Personal data)`, (r) => typed(page, "a", r));
    if (who === "lukasz") {
      await open(page, org!.id);
      await typed(page, "customer", null);
      await tries(`${name}: the drawer, Customer (with an entry)`, (r) => drawer(page, ref("entity", customer!), true, r));
      await tries(`${name}: the drawer, Customer Address (no entry)`, (r) => drawer(page, ref("entity", address!), false, r));
      let n = 0;
      await tries(`${name}: an entry's save (${SAVE_ITEM.table}.${SAVE_ITEM.column}, Save to "Catalog entry saved.")`, (r) => save(page, org!.id, ref("source_column", column!), ++n, r));
    }
    await context.close();
  }

  const [left] = await query<{ n: number }>("select count(*)::int as n from catalog_entry where source_column_id = $1 and deleted_at is null", [column!.id]);
  expect(left!.n, "the save's item ends without a live entry").toBe(0);

  const lines = rows.map((r) => `| ${r.label} | ${median(r.shownMs).toFixed(0)} ms (${Math.min(...r.shownMs)}–${Math.max(...r.shownMs)}) | ${median(r.requestMs).toFixed(0)} ms | ${r.shownMs.filter((x) => x > BAR).length} of ${r.shownMs.length} |`);
  const out = ["| What | Shown, median (fastest–slowest) | The action's request, median | Over 1 s |", "| --- | --- | --- | --- |", ...lines].join("\n");
  console.log(`\n${TRIES} tries each after ${WARMUP} discarded\n${out}\n`);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `s42-timing-${Date.now()}.json`), JSON.stringify({ tries: TRIES, warmup: WARMUP, rows }, null, 2));
});
