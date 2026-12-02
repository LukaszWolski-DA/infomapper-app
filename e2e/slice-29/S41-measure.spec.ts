// Slice 41, after the merge (S41-06): InfoCatalog's lineage table, the details window and the exports on Postgres, with
// the demo accounts only (never Łukasz's own model or account). Runs only with MEASURE=1, against `dev`'s preview
// through the Protection Bypass for Automation (`playwright.pg.config.ts`), or `npm run dev:pg`:
//   MEASURE=1 PG_BASE_URL=<dev's preview> npx playwright test --config playwright.pg.config.ts e2e/slice-29/S41-measure.spec.ts
// As the demo's Łukasz and Anna (slice 41's preview measurement), the whole InfoMate organization in scope: the lineage table opened by its tab (everything in the scope, Model → requirements) and a
// column change (Full path); the details window's next item (a pick in the main page until the window shows it); an
// export (the table's Markdown, Full path, through `GET /catalog/export`, until the dialog shows it). Each WARMUP times
// discarded, then TRIES counted, from the click until the answer is on the screen, with the request's own time. Writes
// nothing: the table's settings are the page's address, the window reads only. Numbers go to MEASURE_OUT (default
// .data/measure/s41/) and are printed as a table; the bars are 1 s (the table, the window) and 2 s (an export).
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type Response } from "@playwright/test";
import { fillSignIn, PEOPLE, query } from "./helpers";

const MEASURE = !!process.env.MEASURE;
const TRIES = Number(process.env.TRIES ?? 7);
const WARMUP = Number(process.env.WARMUP ?? 2);
const OUT = process.env.MEASURE_OUT ?? ".data/measure/s41";
const FULL_PATH = "table,col,map,entity,attr,req";

test.skip(!MEASURE, "MEASURE=1 only");
test.setTimeout(30 * 60_000);

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2) : NaN;
};

type Row = { label: string; bar: number; shownMs: number[]; requestMs: number[] };
const rows: Row[] = [];
const row = (label: string, bar: number): Row => {
  const found = rows.find((r) => r.label === label);
  if (found) return found;
  const r = { label, bar, shownMs: [], requestMs: [] };
  rows.push(r);
  return r;
};
async function tries(label: string, bar: number, once: (r: Row | null) => Promise<void>) {
  for (let i = 0; i < WARMUP + TRIES; i++) await once(i < WARMUP ? null : row(label, bar));
}

const requestMs = (res: Response) => {
  const t = res.request().timing();
  return Math.round(t.responseEnd > 0 ? t.responseEnd - t.requestStart : t.responseStart - t.requestStart);
};
const actionAnswer = (page: Page) =>
  page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"] && new URL(r.url()).pathname === "/catalog", { timeout: 60_000 });
const catalog = (page: Page) => page.getByTestId("page-catalog");
const table = (page: Page) => page.getByTestId("view-lineage-table");
const tableKey = (params: Record<string, string>) => new URLSearchParams({ tab: "lineage", ...params }).toString();

/** Done: the page shows the table of these settings, not busy, its rows or its empty box. */
async function tableShown(page: Page, key: string) {
  await expect(catalog(page)).toHaveAttribute("data-table", key, { timeout: 60_000 });
  await expect(table(page)).not.toHaveAttribute("aria-busy", "true", { timeout: 60_000 });
  await expect(page.getByTestId("row-lineage").first().or(page.getByTestId("box-table-empty"))).toBeVisible();
}

/** The table opened by its tab from the search (everything in the scope, the default pick). */
async function openByTab(page: Page, org: string, r: Row | null) {
  await page.goto(`/catalog?${new URLSearchParams({ org })}`);
  await expect(catalog(page)).toHaveAttribute("data-tab", "search", { timeout: 60_000 });
  const answer = actionAnswer(page);
  const start = Date.now();
  await page.locator('[data-testid="tab-catalog-view"][data-view="lineage"]').click();
  await tableShown(page, tableKey({}));
  const shown = Date.now() - start;
  const res = await answer;
  if (r) {
    r.shownMs.push(shown);
    r.requestMs.push(requestMs(res));
  }
}

/** A column change: the quick pick Full path, then back to the default for the next try. */
async function fullPath(page: Page, r: Row | null) {
  const answer = actionAnswer(page);
  const start = Date.now();
  await page.locator('[data-testid="button-table-pick"][data-pick="Full path"]').click();
  await tableShown(page, tableKey({ cols: FULL_PATH }));
  const shown = Date.now() - start;
  const res = await answer;
  if (r) {
    r.shownMs.push(shown);
    r.requestMs.push(requestMs(res));
  }
  await page.locator('[data-testid="button-table-pick"][data-pick="Model → requirements"]').click();
  await tableShown(page, tableKey({}));
}

/** The window's next item: a click on a result row until the window shows that item. */
async function nextInWindow(page: Page, popup: Page, ref: string, r: Row | null) {
  const answer = popup.waitForResponse((res) => res.request().method() === "POST" && !!res.request().headers()["next-action"], { timeout: 60_000 });
  const start = Date.now();
  await page.locator(`[data-testid="row-catalog-result"][data-ref="${ref}"]`).click();
  await expect(popup.getByTestId("page-catalog-window")).toHaveAttribute("data-item", ref, { timeout: 60_000 });
  await expect(popup.getByTestId("details-catalog-item")).not.toHaveAttribute("aria-busy", "true");
  await expect(popup.getByTestId("section-drawer-lineage")).toBeVisible();
  const shown = Date.now() - start;
  const res = await answer;
  if (r) {
    r.shownMs.push(shown);
    r.requestMs.push(requestMs(res));
  }
}

/** An export: the table's Markdown through the route, until the dialog shows it; the dialog closed again. */
async function exportTable(page: Page, r: Row | null) {
  const answer = page.waitForResponse((res) => new URL(res.url()).pathname === "/catalog/export", { timeout: 120_000 });
  const start = Date.now();
  await page.locator('[data-testid="button-export"][data-what="table"][data-format="md"]').click();
  await expect(page.getByTestId("dialog-export")).toBeVisible({ timeout: 120_000 });
  await expect(page.getByTestId("text-export-line")).toBeVisible();
  const shown = Date.now() - start;
  const res = await answer;
  if (r) {
    r.shownMs.push(shown);
    r.requestMs.push(requestMs(res));
  }
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("dialog-export")).toHaveCount(0);
}

test("S41 after the merge: the lineage table, the details window's next item and an export, the demo accounts", async ({ browser }) => {
  const [org] = await query<{ id: string }>("select id from organization where name = 'InfoMate' and deleted_at is null");
  const found = await query<{ id: string; workspace_id: string; name: string }>(
    `select e.id, e.workspace_id, e.name from entity e join workspace w on w.id = e.workspace_id and w.deleted_at is null
      where w.name = 'Retail Co – DWH' and e.name in ('Customer', 'Customer Address') and e.model_level = 'logical' and e.deleted_at is null`,
  );
  const customer = found.find((e) => e.name === "Customer");
  const address = found.find((e) => e.name === "Customer Address");
  expect(org && customer && address, "the demo's InfoMate, its Customer and Customer Address").toBeTruthy();
  const ref = (e: { id: string; workspace_id: string }) => `entity:${e.workspace_id}:${e.id}`;

  for (const who of ["lukasz", "anna"] as const) {
    const name = who === "lukasz" ? "Łukasz" : "Anna";
    const context = await browser.newContext();
    const page = await context.newPage();
    await fillSignIn(page, PEOPLE[who]);
    await expect(page.getByTestId("page-landing")).toBeVisible({ timeout: 60_000 });
    await tries(`${name}: the lineage table opened by its tab (everything, Model → requirements)`, 1000, (r) => openByTab(page, org!.id, r));
    await tries(`${name}: a column change (Full path)`, 1000, (r) => fullPath(page, r));
    await page.locator('[data-testid="button-table-pick"][data-pick="Full path"]').click();
    await tableShown(page, tableKey({ cols: FULL_PATH }));
    await tries(`${name}: an export (the table's Markdown, everything, Full path, through the route)`, 2000, (r) => exportTable(page, r));

    // the details window, the whole organization in scope: open it on Customer, then pick Customer Address and Customer in turn
    await page.goto(`/catalog?${new URLSearchParams({ org: org!.id, q: "customer", item: ref(customer!) })}`);
    await expect(page.getByTestId("details-catalog-item")).toHaveAttribute("data-item", ref(customer!), { timeout: 60_000 });
    // hydrated (a click on a server-rendered button before it is lost): React's props on the window's button
    await expect.poll(() => page.getByTestId("button-drawer-window").evaluate((e) => Object.keys(e).some((k) => k.startsWith("__reactProps$"))), { timeout: 60_000 }).toBe(true);
    const [popup] = await Promise.all([page.waitForEvent("popup"), page.getByTestId("button-drawer-window").click()]);
    await expect(popup.getByTestId("page-catalog-window")).toHaveAttribute("data-item", ref(customer!), { timeout: 60_000 });
    await expect(catalog(page)).toHaveAttribute("data-window", "open");
    let next = address!;
    await tries(`${name}: the details window's next item (a result's click until the window shows it)`, 1000, async (r) => {
      await nextInWindow(page, popup, ref(next), r);
      next = next === address ? customer! : address!;
    });
    await context.close();
  }

  const lines = rows.map((r) => `| ${r.label} | ${median(r.shownMs).toFixed(0)} ms (${Math.min(...r.shownMs)}–${Math.max(...r.shownMs)}) | ${median(r.requestMs).toFixed(0)} ms | ${r.bar / 1000} s | ${r.shownMs.filter((x) => x > r.bar).length} of ${r.shownMs.length} |`);
  const out = ["| What | Shown, median (fastest–slowest) | The request, median | Bar | Over the bar |", "| --- | --- | --- | --- | --- |", ...lines].join("\n");
  console.log(`\n${TRIES} tries each after ${WARMUP} discarded\n${out}\n`);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `s41-timing-${Date.now()}.json`), JSON.stringify({ tries: TRIES, warmup: WARMUP, rows }, null, 2));
});
