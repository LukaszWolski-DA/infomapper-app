// S46-02 (slice 46, B4): a delete's second click can be read. In the details panel at its narrowest width (280 px), the
// armed delete of an attribute with mappings, a dimensional mapping and a fact's feed (Sales Order.total_amount on the
// demo with the star) is no
// wider than the panel's content and shows its whole text, wrapping; so does the relationship panel's (a lookup through it).

import { DEFAULT_SIDE_PANELS, formatSidePanelsCookie, PANEL_LIMITS, sidePanelsCookieName } from "../../src/ui/side-panels-cookie";
import { canvasUrl, loadModel, SEED_IDS } from "../slice-01a/helpers";
import { signInAs } from "../slice-00/helpers";
import { RETAIL } from "./helpers";
import { seedId } from "../../src/data/local/seed-model";
import { clickLine } from "../slice-10a/helpers";
import { hydrated, openStar } from "../slice-18/helpers";
import { expect, test, type Page } from "./fixtures";

test.use({ seed: "full" });

async function narrowest(page: Page) {
  const origin = new URL(page.url() === "about:blank" ? "http://127.0.0.1" : page.url()).origin;
  await page.context().addCookies([
    { name: sidePanelsCookieName(SEED_IDS.userLukasz), value: formatSidePanelsCookie({ ...DEFAULT_SIDE_PANELS, rightWidth: PANEL_LIMITS.right.min }), url: `${origin}/` },
  ]);
}

/** The armed button's box against the panel body's content box, and whether its text overflows. */
const fit = (page: Page) =>
  page.locator('[data-testid="panel-inspector"] button[data-armed="true"]').evaluate((b) => {
    const body = b.closest('[data-testid="inspector-body"]')!;
    const style = getComputedStyle(body);
    const inner = body.getBoundingClientRect();
    const left = inner.left + parseFloat(style.paddingLeft), right = inner.right - parseFloat(style.paddingRight);
    const r = b.getBoundingClientRect();
    return { inside: r.left >= left - 0.5 && r.right <= right + 0.5, overflow: b.scrollWidth > b.clientWidth + 1, lines: Math.round(r.height / parseFloat(getComputedStyle(b).lineHeight)), text: b.textContent ?? "" };
  });

async function armDeleteOf(page: Page, entity: string, attribute: string) {
  const model = await loadModel(RETAIL);
  const e = model.entities.find((x) => x.name === entity)!;
  const a = model.attributes.find((x) => x.entity_id === e.id && x.name === attribute)!;
  await page.goto(`${canvasUrl()}?row=${a.id}`);
  await expect(page.getByTestId("panel-attribute")).toBeVisible();
  await expect(page.getByTestId("panel-inspector")).toHaveJSProperty("offsetWidth", PANEL_LIMITS.right.min);
  const del = page.getByTestId("panel-attribute").getByRole("button", { name: /^Delete/ });
  await del.click();
  await expect(page.locator('[data-testid="panel-inspector"] button[data-armed="true"]')).toBeVisible();
}

test("S46-02: the armed delete of an attribute with mappings and a fact's feed fits the narrowest panel, its whole text wrapping", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await narrowest(page);
  await armDeleteOf(page, "Sales Order", "total_amount");
  const f = await fit(page);
  expect(f.text).toBe("Click again to delete, with 1 mapping and 1 dimensional mapping; Fact Orders loses its feed from the logical model");
  expect(f).toMatchObject({ inside: true, overflow: false });
  expect(f.lines).toBeGreaterThan(2);
});

test("S46-02: the relationship panel's armed delete (a lookup through it) fits the narrowest panel too", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await narrowest(page);
  await openStar(page);
  await hydrated(page);
  await clickLine(page, seedId(RETAIL, "relationship:country>address"));
  const del = page.getByTestId("panel-relationship").getByTestId("button-delete-relationship");
  await del.click();
  await expect(del).toHaveAttribute("data-armed", "true");
  const f = await fit(page);
  expect(f.text).toBe("Click again to delete; the lookup of Dim Customer.country_name loses its relationship");
  expect(f).toMatchObject({ inside: true, overflow: false });
});
