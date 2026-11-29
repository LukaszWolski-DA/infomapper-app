// Slice 41's helpers: the "Lineage table" tab (S41-01, S41-02). Slice 39's and 40's helpers sign in, grant the licence,
// open the drawer and read Lineage; these open the tab, read the table and its settings, and wait for an answer by the
// page's `<main>` (`data-tab`, `data-table`: the table's settings as the address writes them), never by the address,
// which changes before the answer arrives.

import { expect, type Page } from "@playwright/test";
import { catalogUrl } from "../slice-39/helpers";

export * from "../slice-40/helpers";

export const viewTab = (page: Page, view: "search" | "lineage") => page.locator(`[data-testid="tab-catalog-view"][data-view="${view}"]`);
export const tableView = (page: Page) => page.getByTestId("view-lineage-table");
export const startSelect = (page: Page) => page.getByTestId("select-table-start");
export const tableScope = (page: Page) => page.getByTestId("select-table-scope");
export const relatedButton = (page: Page) => page.getByTestId("button-table-related");
export const pickButton = (page: Page, label: string) => page.locator(`[data-testid="button-table-pick"][data-pick="${label}"]`);
export const columnsButton = (page: Page) => page.getByTestId("button-table-columns");
export const columnCheck = (page: Page, key: string) => page.locator(`[data-testid="check-table-column"][data-column="${key}"]`);
export const showButton = (page: Page) => page.getByTestId("button-table-show");
export const showCheck = (page: Page, key: string) => page.locator(`[data-testid="check-table-show"][data-show="${key}"]`);
export const rowFilter = (page: Page) => page.getByTestId("input-table-filter");
export const summary = (page: Page) => page.getByTestId("text-table-summary");
export const tableRows = (page: Page) => page.getByTestId("row-lineage");
export const sortButton = (page: Page, column: string) => page.locator(`[data-testid="button-table-sort"][data-column="${column}"]`);
export const headers = (page: Page) => page.getByTestId("button-table-sort").evaluateAll((xs) => xs.map((x) => x.childNodes[0]!.textContent));
export const emptyBox = (page: Page) => page.getByTestId("box-table-empty");
/** The cells of one column, in the rows' order. */
export const cellsOf = (page: Page, column: string) => page.locator(`[data-testid="cell-lineage"][data-column="${column}"]`);
export const cellTexts = (page: Page, column: string) => cellsOf(page, column).evaluateAll((xs) => xs.map((x) => (x.getAttribute("data-repeat") ? x.getAttribute("title") : (x.querySelector("[data-testid=\"text-lineage-cell\"]") ?? x).textContent) ?? ""));

/** Waits until the page shows the table answering these settings (`data-table`, the address's form of them). */
export async function expectTable(page: Page, key: string) {
  await expect(page.getByTestId("page-catalog")).toHaveAttribute("data-tab", "lineage");
  await expect(page.getByTestId("page-catalog")).toHaveAttribute("data-table", key);
  await expect(tableView(page)).not.toHaveAttribute("aria-busy", "true");
}

/** The table's settings as the address writes them, for `expectTable` (only what differs from the defaults). */
export const tableKey = (params: Record<string, string> = {}) => new URLSearchParams({ tab: "lineage", ...params }).toString();

/** Opens the catalog on the "Lineage table" tab and waits for its first answer. */
export async function openTable(page: Page, params: Record<string, string> = {}) {
  await page.goto(catalogUrl({ tab: "lineage", ...params }));
  await expectTable(page, tableKey(Object.fromEntries(Object.entries(params).filter(([k]) => !["q", "scope", "kind", "item", "f", "c"].includes(k)))));
}

/** The summary's row count ("{n} rows · …"). */
export const rowCount = async (page: Page) => Number((await summary(page).textContent())!.match(/^([\d,]+) row/)![1]!.replace(/,/g, ""));

/** No sideways scroll on the page (the table scrolls inside its frame). */
export async function expectPageNotWider(page: Page, what: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), what).toBeLessThanOrEqual(0);
}
