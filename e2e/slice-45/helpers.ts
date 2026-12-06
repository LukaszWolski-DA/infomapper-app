// Slice 45's helpers. Slices 39 to 44's sign in, grant the licence, open the drawer, tick facets, add conditions and read
// the lineage table; these read the drawer's completeness (the header's meter, the section's rows), a result's mark, and
// download an export.

import fs from "node:fs";
import type { Page } from "@playwright/test";
import { drawer } from "../slice-44/helpers";

export * from "../slice-44/helpers";

/** The header's meter, the section and its rows ("✓ Definition" / "○ Owner · the catalog entry"). */
export const meter = (page: Page) => drawer(page).getByTestId("chip-drawer-completeness");
export const compSection = (page: Page) => drawer(page).getByTestId("section-drawer-completeness");
export const checkRows = (page: Page) =>
  compSection(page)
    .getByTestId("row-completeness-check")
    .evaluateAll((xs) =>
      xs.map((x) => {
        const label = x.querySelector('[data-testid="text-completeness-label"]')!.childNodes;
        const text = [...label].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
        const fix = x.querySelector('[data-testid="text-completeness-fix"]')?.textContent;
        return `${x.getAttribute("data-met") === "true" ? "✓" : "○"} ${text}${fix ? ` · ${fix}` : ""}`;
      }),
    );

/** The drawer's sections in their order (their test ids). */
export const sectionOrder = (page: Page) => drawer(page).locator("section[data-testid]").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-testid")));

/** An export's button: what ("item", "results", "table") and format ("md", "csv"). */
export const exportButton = (page: Page, what: string, format: string) => page.locator(`[data-testid="button-export"][data-what="${what}"][data-format="${format}"]`);

/** The file the export dialog downloads: its name and text (without a CSV's byte order mark). */
export async function download(page: Page) {
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByTestId("button-export-download").click()]);
  const text = fs.readFileSync((await file.path())!, "utf8");
  return { name: file.suggestedFilename(), text: text.charCodeAt(0) === 0xfeff ? text.slice(1) : text };
}

/** The text the export dialog shows (an item's Markdown). */
export const exportText = async (page: Page) => (await page.getByTestId("text-export").textContent())!;


/**
 * What the domain says of the e2e file's "Retail Co – DWH" (the counts a spec compares with the page's): every item with
 * completeness by its band, and the items of each tag.
 */
export async function retailCompleteness() {
  const { readDb } = await import("../../src/data/local/file");
  const { E2E_DB } = await import("../config");
  const { CATALOG_TABLES, catalogLineage, workspaceCatalogItems } = await import("../../src/compose/catalog");
  const { workspaceSnapshotOf } = await import("../../src/domain/model/workspace-model");
  const { bandOf, completenessIndex } = await import("../../src/modules/infocatalog/domain/completeness");
  const { RETAIL } = await import("../slice-39/helpers");
  const db = await readDb(E2E_DB);
  const rows = db as unknown as Record<string, unknown[]>;
  const snapshot = workspaceSnapshotOf(db as never, RETAIL, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
  const items = workspaceCatalogItems(snapshot as never);
  const l = catalogLineage(snapshot as never);
  const of = completenessIndex(snapshot as never, { index: l.index, lookup: l.requirements.lookup }, (rows.catalog_entry ?? []) as never);
  const bands = { complete: 0, missing1: 0, missing2: 0 };
  const byKind = new Map<string, number>();
  for (const i of items) {
    const c = of(i);
    if (!c) continue;
    bands[bandOf(c)]++;
    if (bandOf(c) === "complete") byKind.set(i.kind, (byKind.get(i.kind) ?? 0) + 1);
  }
  const tagged = (tag: string) => items.filter((i) => i.tags?.some((t) => t.toLowerCase() === tag.toLowerCase())).length;
  const entries = items.filter((i) => i.marks.some((m) => m.t === "catalog")).length;
  return { bands, completeByKind: byKind, tagged, entries };
}
