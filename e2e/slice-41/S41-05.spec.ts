// S41-05 (slice 41, step 5): the details window for a second screen. The drawer's icon button opens the item's details in
// a window of their own ("InfoCatalog · details window", "Follows the selection in the main window" with "Pin this item";
// pinned: "Pinned to this item" with "Follow again"). While it is open the main page's drawer stays closed; a result's
// click, ↑ ↓ and a lineage table's cell move the window unless pinned; closing it brings the drawer back. In the window a
// chip opens its item there with "← Back"; "Open in InfoMapper" acts in the main page. A blocked window: a message, the
// drawer stays. A reload of the main page finds its window. The theme follows. A reader without a role.

import { expect, test, type Page } from "./fixtures";
import {
  addPerformanceTest,
  annaWithoutRole,
  catalogUrl,
  demoId,
  drawer,
  expectDrawerAt,
  grantCatalogLicence,
  itemRef,
  openItem,
  RETAIL,
  resultRows,
  rowNamed,
  signInTo,
  viewTab,
} from "./helpers";
import { readDb } from "../../src/data/local/file";
import { LARGE_IDS } from "../../src/data/local/seed-large";
import { E2E_DB } from "../config";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

const OPENED = "The details have their own window now: drag it to your second screen. It follows what you pick here.";
const BLOCKED = "The browser blocked the new window. Allow pop-ups for this page; until then the details stay in the side panel.";
const windowOf = (page: Page) => page.getByTestId("page-catalog-window");
const main = (page: Page) => page.getByTestId("page-catalog");
const toast = (page: Page, text: string) => page.getByTestId("toast").filter({ hasText: text });

/**
 * Waits until the details window has hydrated: before that its server-rendered buttons have no handler and a click is
 * lost (step 8: a click on its "Open as a table" 0.7 s after its document was asked for sent nothing). React's props on
 * the pin button are set by hydration, as slice 9's `hydrated` reads Back's.
 */
const windowHydrated = (popup: Page) =>
  expect.poll(() => popup.getByTestId("button-window-pin").evaluate((e) => Object.keys(e).some((k) => k.startsWith("__reactProps$")))).toBe(true);

/** Opens the item's drawer, then its details window; waits until the main page knows it is open. */
async function popOut(page: Page, kind: string, name: string, scope: string | null = RETAIL) {
  await page.goto(catalogUrl(scope ? { q: name, scope } : { q: name }));
  await expect(resultRows(page).first()).toBeVisible();
  const ref = await (async () => {
    const row = rowNamed(page, kind, name);
    const r = itemRef(kind, (await row.getAttribute("data-id"))!);
    await row.click();
    await expectDrawerAt(page, r);
    return r;
  })();
  const [popup] = await Promise.all([page.waitForEvent("popup"), drawer(page).getByTestId("button-drawer-window").click()]);
  await expect(windowOf(popup)).toHaveAttribute("data-item", ref);
  await expect(main(page)).toHaveAttribute("data-window", "open");
  await windowHydrated(popup);
  return { popup, ref };
}

test("S41-05: the window opens with the item; the drawer closes; a pick follows, pinned it stays; closing brings the drawer back", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const { popup, ref } = await popOut(page, "entity", "Customer");
  await expect(toast(page, OPENED)).toBeVisible();
  await expect(drawer(page)).toHaveCount(0);
  await expect(popup.getByTestId("bar-window")).toContainText("InfoCatalog");
  await expect(popup.getByTestId("bar-window")).toContainText("details window");
  await expect(popup.getByTestId("text-window-follow")).toHaveText("Follows the selection in the main window");
  await expect(popup.getByTestId("button-window-pin")).toHaveText("Pin this item");
  await expect(popup.getByTestId("text-drawer-name")).toHaveText("Customer");
  // a click on another result moves the window
  const address = rowNamed(page, "entity", "Customer Address");
  const addressRef = itemRef("entity", (await address.getAttribute("data-id"))!);
  await address.click();
  await expect(windowOf(popup)).toHaveAttribute("data-item", addressRef);
  await expect(popup.getByTestId("text-drawer-name")).toHaveText("Customer Address");
  await expect(drawer(page)).toHaveCount(0);
  // ↑ moves it to the row above
  const refs = await resultRows(page).evaluateAll((xs) => xs.map((x) => x.getAttribute("data-ref")));
  const above = refs[refs.indexOf(addressRef) - 1]!;
  await page.keyboard.press("ArrowUp");
  await expect(windowOf(popup)).toHaveAttribute("data-item", above);
  // pinned: a pick does not move it
  await popup.getByTestId("button-window-pin").click();
  await expect(popup.getByTestId("text-window-follow")).toHaveText("Pinned to this item");
  await expect(popup.getByTestId("button-window-pin")).toHaveText("Follow again");
  await expect(main(page)).toHaveAttribute("data-window", "pinned");
  await address.click();
  await expect(main(page)).toHaveAttribute("data-item", addressRef);
  await expect(windowOf(popup)).toHaveAttribute("data-item", above);
  // followed again: the next pick moves it
  await popup.getByTestId("button-window-pin").click();
  await expect(popup.getByTestId("text-window-follow")).toHaveText("Follows the selection in the main window");
  await rowNamed(page, "entity", "Customer").click();
  await expect(windowOf(popup)).toHaveAttribute("data-item", ref);
  await page.keyboard.press("ArrowDown");
  await expect(windowOf(popup)).toHaveAttribute("data-item", refs[refs.indexOf(ref) + 1]!);
  await address.click();
  await expect(windowOf(popup)).toHaveAttribute("data-item", addressRef);
  // closing the window brings the drawer back with the current item
  await popup.close({ runBeforeUnload: true });
  await expect(main(page)).not.toHaveAttribute("data-window", /.+/);
  await expectDrawerAt(page, addressRef, "Customer Address");
});

test("S41-05: a lineage table's cell steers the window; a chip opens there with ← Back; Open in InfoMapper acts in the main page", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const { popup } = await popOut(page, "entity", "Customer");
  // the lineage table (step 7, note 2: it starts from the window's item, Customer): a cell's item goes to the window
  await viewTab(page, "lineage").click();
  await expect(main(page)).toHaveAttribute("data-tab", "lineage");
  await expect(page.getByTestId("button-table-start-item")).toHaveText("entity Customer");
  const refs = await page.locator('[data-testid="cell-lineage"][data-column="attr"]').evaluateAll((xs) => xs.map((x) => x.getAttribute("data-ref")));
  const at = refs.findIndex(Boolean);
  const picked = refs[at]!;
  await page.locator('[data-testid="cell-lineage"][data-column="attr"]').nth(at).getByTestId("button-lineage-cell").click();
  await expect(windowOf(popup)).toHaveAttribute("data-item", picked);
  await expect(drawer(page)).toHaveCount(0);
  // step 7 (note 3): ↓ in the table moves the window to the column's next item
  const next = refs.find((r, j) => j > at && r && r !== picked)!;
  await page.keyboard.press("ArrowDown");
  await expect(windowOf(popup)).toHaveAttribute("data-item", next);
  await expect(main(page)).toHaveAttribute("data-item", next);
  // a chip opens its item in the window, with ← Back; the main page is unchanged
  const chip = popup.getByTestId("button-drawer-link").first();
  const chipRef = `${await chip.getAttribute("data-kind")}:${RETAIL}:${await chip.getAttribute("data-id")}`;
  await chip.click();
  await expect(windowOf(popup)).toHaveAttribute("data-item", chipRef);
  await expect(main(page)).toHaveAttribute("data-item", next);
  await popup.getByTestId("button-drawer-back").click();
  await expect(windowOf(popup)).toHaveAttribute("data-item", next);
  // Open in InfoMapper: the main page opens the canvas, the window says so
  await popup.getByTestId("button-open-in-infomapper").click();
  await expect(toast(popup, "Opened in the main window.")).toBeVisible();
  await expect(page).toHaveURL(/\/w\/[^/]+\/p\/[^/]+\/c\/[^/?]+/);
  await expect(windowOf(popup)).toBeVisible();
});

test("S41-05: a reload of the main page finds its window; the theme follows the main page's choice", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const { popup, ref } = await popOut(page, "entity", "Customer");
  await page.reload();
  await expect(main(page)).toHaveAttribute("data-window", "open");
  await expect(drawer(page)).toHaveCount(0);
  // a pick after the reload still moves the window
  const address = rowNamed(page, "entity", "Customer Address");
  await address.click();
  await expect(windowOf(popup)).not.toHaveAttribute("data-item", ref);
  // C6: the theme chosen in the main page shows in the window, which stays visible
  await page.getByTestId("indicator-account").click();
  await page.getByTestId("theme-dark").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(popup.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("S41-05: a blocked window: the message, and the details stay in the drawer", async ({ page }) => {
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await signInTo(page, "Łukasz");
  const customer = await demoId("entity", "Customer");
  const ref = await openItem(page, "entity", customer);
  await drawer(page).getByTestId("button-drawer-window").click();
  await expect(toast(page, BLOCKED)).toBeVisible();
  await expectDrawerAt(page, ref, "Customer");
  await expect(main(page)).not.toHaveAttribute("data-window", /.+/);
});

test("S41-05: a reader without a role reads the window, read only", async ({ page }) => {
  await annaWithoutRole();
  await signInTo(page, "Anna Nowak");
  const { popup } = await popOut(page, "entity", "Customer");
  await expect(popup.getByTestId("text-drawer-no-role")).toBeVisible();
  await expect(popup.getByTestId("button-open-in-infomapper")).toHaveCount(0);
  // the window's address is the item's own: a reader may not open one of a workspace it does not read
  await expect(popup).toHaveURL(/\/catalog\/window\?org=.+&item=.+&ch=[a-z0-9-]{8,}/);
});

test("S41-05: Details window ↗ brings the window forward with the current item, and goes when the window closes", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const { popup } = await popOut(page, "entity", "Customer");
  const button = page.getByTestId("button-catalog-window");
  await expect(button).toHaveText("Details window ↗");
  // pinned, a pick does not move the window; the button sends the current item and the window shows it when followed
  const address = rowNamed(page, "entity", "Customer Address");
  const addressRef = itemRef("entity", (await address.getAttribute("data-id"))!);
  await popup.getByTestId("button-window-pin").click();
  await address.click();
  await popup.getByTestId("button-window-pin").click();
  await expect(popup.getByTestId("text-window-follow")).toHaveText("Follows the selection in the main window");
  await button.click();
  await expect(windowOf(popup)).toHaveAttribute("data-item", addressRef);
  // in the table's summary line too
  await viewTab(page, "lineage").click();
  await expect(page.getByTestId("view-lineage-table").getByTestId("button-catalog-window")).toBeVisible();
  await popup.close({ runBeforeUnload: true });
  await expect(page.getByTestId("button-catalog-window")).toHaveCount(0);
});

test("S41-05: the window's Open as a table and +{n} more open the lineage table in the main page; the window keeps its item", async ({ page }) => {
  await addPerformanceTest();
  const db = await readDb(E2E_DB);
  const counts = new Map<string, number>();
  for (const a of db.attribute) if (a.workspace_id === LARGE_IDS.workspace && a.deleted_at === null) counts.set(a.entity_id, (counts.get(a.entity_id) ?? 0) + 1);
  const [entity] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
  const big = itemRef("entity", entity, LARGE_IDS.workspace);
  await signInTo(page, "Łukasz");
  // the whole organization in scope: the big entity is "Performance test"'s
  const { popup, ref } = await popOut(page, "entity", "Customer", null);
  // Open as a table: Customer's table in the main page, the entity's layers
  await popup.getByTestId("section-drawer-lineage").getByTestId("button-lineage-table").click();
  await expect(main(page)).toHaveAttribute("data-tab", "lineage");
  await expect(main(page)).toHaveAttribute("data-table", new URLSearchParams({ tab: "lineage", start: ref, cols: "table,col,map,attr,req" }).toString());
  await expect(toast(popup, "Opened in the main window.")).toBeVisible();
  await expect(windowOf(popup)).toHaveAttribute("data-item", ref);
  // +{n} more of a big entity's Attributes: its table with that layer ticked
  // the window opened on the big entity (its own address, the same channel)
  await page.getByTestId("view-lineage-table").getByTestId("button-lineage-cell").first().waitFor();
  await popup.goto(popup.url().replace(/item=[^&]+/, `item=${encodeURIComponent(big)}`));
  await expect(windowOf(popup)).toHaveAttribute("data-item", big);
  await windowHydrated(popup);
  await popup.locator('[data-testid="row-lineage-layer"][data-layer="attributes"]').getByTestId("text-lineage-more").click();
  await expect(main(page)).toHaveAttribute("data-table", new URLSearchParams({ tab: "lineage", start: big, cols: "table,col,map,attr,req" }).toString());
  await expect(windowOf(popup)).toHaveAttribute("data-item", big);
});
