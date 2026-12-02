// Slice 40, after the merge (S40-05, AD-42): InfoCatalog's filtered search and the drawer with Lineage and Impact on
// Postgres, with the demo accounts only (never Łukasz's own model or account). Runs only with MEASURE=1, against `dev`'s
// preview through the Protection Bypass for Automation (`playwright.pg.config.ts`), or `npm run dev:pg`:
//   MEASURE=1 PG_BASE_URL=<dev's preview> npx playwright test --config playwright.pg.config.ts e2e/slice-29/S40-measure.spec.ts
// As the demo's Łukasz and Anna: a plain search ("customer", "a"); "a" with the Filters open; "a" with one facet ticked
// (Classification: Personal data); "a" with two conditions (has personal data, has no requirement(kind = Data quality
// rule)); as Łukasz the drawer with Lineage and Impact for Customer and for Performance test's entity with the most
// attributes. Each WARMUP times discarded, then TRIES counted, timed as S39-measure: from the last keystroke or the
// click until the answer is on the screen, with the server action's request time. Writes nothing and changes no switch:
// the filters and conditions are the page's address, never stored. Numbers go to MEASURE_OUT (default
// .data/measure/s40/) and are printed as a table.
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type Response } from "@playwright/test";
import { fillSignIn, PEOPLE, query } from "./helpers";

const MEASURE = !!process.env.MEASURE;
const TRIES = Number(process.env.TRIES ?? 7);
const WARMUP = Number(process.env.WARMUP ?? 2);
const OUT = process.env.MEASURE_OUT ?? ".data/measure/s40";
const FACET = "class:PII";
const CONDITIONS = ["has.pii", "no.requirement.kind:dq_rule"];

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

const requestMs = (res: Response) => {
  const t = res.request().timing();
  return Math.round(t.responseEnd > 0 ? t.responseEnd - t.requestStart : t.responseStart - t.requestStart);
};
const actionAnswer = (page: Page) =>
  page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"] && new URL(r.url()).pathname === "/catalog", { timeout: 60_000 });

const catalog = (page: Page) => page.getByTestId("page-catalog");

/** The catalog's page in a state (filters and conditions in the address), its first answer shown. */
async function open(page: Page, org: string, extra: { f?: string[]; c?: string[] } = {}) {
  const p = new URLSearchParams({ org });
  for (const f of extra.f ?? []) p.append("f", f);
  for (const c of extra.c ?? []) p.append("c", c);
  await page.goto(`/catalog?${p}`);
  await expect(catalog(page)).toHaveAttribute("data-filters", (extra.f ?? []).join("|"), { timeout: 60_000 });
  await expect(catalog(page)).toHaveAttribute("data-conditions", (extra.c ?? []).join(";"));
}

/** A search as typed, until the answer of these words is on the screen (and, with the Filters open, their chips). */
async function typed(page: Page, words: string, r: Row | null, panel = false) {
  const field = page.getByTestId("input-catalog-search");
  await field.fill("");
  await expect(catalog(page)).toHaveAttribute("data-query", "");
  const answer = actionAnswer(page);
  const start = Date.now();
  await field.fill(words);
  await expect(catalog(page)).toHaveAttribute("data-query", words, { timeout: 60_000 });
  await expect(page.getByTestId("row-catalog-result").first().or(page.getByTestId("box-catalog-nothing"))).toBeVisible();
  if (panel) await expect(page.getByTestId("button-catalog-facet").first()).toBeVisible();
  const shown = Date.now() - start;
  const res = await answer;
  if (r) {
    r.shownMs.push(shown);
    r.requestMs.push(requestMs(res));
  }
}

/** The drawer: a click on the result row, until its item and its Lineage are on the screen. */
async function drawer(page: Page, ref: string, r: Row | null) {
  if (await page.getByTestId("drawer-catalog").count()) await page.getByTestId("button-drawer-close").click();
  await expect(page.getByTestId("drawer-catalog")).toHaveCount(0);
  const answer = actionAnswer(page);
  const start = Date.now();
  await page.locator(`[data-testid="row-catalog-result"][data-ref="${ref}"]`).click();
  await expect(page.getByTestId("details-catalog-item")).toHaveAttribute("data-item", ref, { timeout: 60_000 });
  await expect(page.getByTestId("details-catalog-item")).not.toHaveAttribute("aria-busy", "true");
  await expect(page.getByTestId("section-drawer-lineage")).toBeVisible();
  await expect(page.getByTestId("section-drawer-impact")).toBeVisible();
  const shown = Date.now() - start;
  const res = await answer;
  if (r) {
    r.shownMs.push(shown);
    r.requestMs.push(requestMs(res));
  }
}

async function measureAs(page: Page, who: "lukasz" | "anna", org: string, items: { name: string; ref: string; label: string }[]) {
  await fillSignIn(page, PEOPLE[who]);
  await expect(page.getByTestId("page-landing")).toBeVisible({ timeout: 60_000 });
  const name = who === "lukasz" ? "Łukasz" : "Anna";
  await open(page, org);
  for (const words of ["customer", "a"]) await tries(`${name}: search "${words}", plain`, (r) => typed(page, words, r));
  await page.getByTestId("button-catalog-filters").click();
  await expect(page.getByTestId("button-catalog-facet").first()).toBeVisible({ timeout: 60_000 });
  await tries(`${name}: search "a", the Filters open`, (r) => typed(page, "a", r, true));
  await open(page, org, { f: [FACET] });
  await tries(`${name}: search "a", one facet (Personal data)`, (r) => typed(page, "a", r));
  await open(page, org, { c: CONDITIONS });
  await tries(`${name}: search "a", two conditions`, (r) => typed(page, "a", r));
  if (who !== "lukasz") return;
  for (const item of items) {
    await open(page, org);
    await typed(page, item.name, null);
    await tries(`${name}: the drawer, ${item.label}`, (r) => drawer(page, item.ref, r));
  }
}

test("S40 after the merge: InfoCatalog's filtered search and the drawer, the demo accounts", async ({ browser }) => {
  const [org] = await query<{ id: string }>("select id from organization where name = 'InfoMate' and deleted_at is null");
  const [customer] = await query<{ id: string; workspace_id: string }>(
    `select e.id, e.workspace_id from entity e join workspace w on w.id = e.workspace_id and w.deleted_at is null
      where w.name = 'Retail Co – DWH' and e.name = 'Customer' and e.model_level = 'logical' and e.deleted_at is null`,
  );
  const [big] = await query<{ id: string; workspace_id: string; name: string; n: number }>(
    `select e.id, e.workspace_id, e.name, count(a.id)::int as n from entity e
       join workspace w on w.id = e.workspace_id and w.deleted_at is null and w.name = 'Performance test'
       join attribute a on a.entity_id = e.id and a.deleted_at is null
      where e.deleted_at is null and e.model_level = 'logical'
      group by e.id, e.workspace_id, e.name order by n desc, e.name limit 1`,
  );
  expect(org && customer && big, "the demo's InfoMate, its Customer and Performance test's biggest entity").toBeTruthy();
  const items = [
    { name: "Customer", ref: `entity:${customer!.workspace_id}:${customer!.id}`, label: "Customer" },
    { name: big!.name, ref: `entity:${big!.workspace_id}:${big!.id}`, label: `Performance test's ${big!.name} (${big!.n} attributes)` },
  ];
  for (const who of ["lukasz", "anna"] as const) {
    const context = await browser.newContext();
    await measureAs(await context.newPage(), who, org!.id, items);
    await context.close();
  }

  const lines = rows.map((r) => `| ${r.label} | ${median(r.shownMs).toFixed(0)} ms (${Math.min(...r.shownMs)}–${Math.max(...r.shownMs)}) | ${median(r.requestMs).toFixed(0)} ms | ${r.shownMs.filter((x) => x > 1000).length} of ${r.shownMs.length} |`);
  const table = ["| What | Shown, median (fastest–slowest) | The action's request, median | Over 1 s |", "| --- | --- | --- | --- |", ...lines].join("\n");
  console.log(`\n${TRIES} tries each after ${WARMUP} discarded\n${table}\n`);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `s40-timing-${Date.now()}.json`), JSON.stringify({ tries: TRIES, warmup: WARMUP, rows }, null, 2));
});
