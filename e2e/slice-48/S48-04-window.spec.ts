// S48-04 (step 2c's part): "Open the example" opens the help's example in a window of its own, one named window reused;
// the person's window stays as it was (its page, its selection, its undo, its history); the example is never their last
// workspace and never changes their side panels' layout; a blocked window says so. In the example window the path has no
// menus and the bar says what it is. And "Approved by {person} · {date}" in both mapping panels (Łukasz's answer 4).

import { readFileSync } from "node:fs";
import { canvasUrl, RETAIL, SEED_IDS } from "../slice-01a/helpers";
import { seedId } from "../../src/data/local/seed-model";
import { signInAs } from "../slice-00/helpers";
import { E2E_DB } from "../config";
import { test, expect, type Page } from "./fixtures";
import { cubeMappingInto, EXAMPLE, EXAMPLE_OVERVIEW, exampleCanvasUrl, openExampleFromMenu } from "./helpers";

const CUSTOMER = seedId(RETAIL, "entity:customer");
const APPROVED = seedId(RETAIL, "mapping:customers.cust_id>customer.customer_id");
const DRAFT = seedId(RETAIL, "mapping:webusers.email>customer.email");
const BLOCKED = "The browser blocked the new window. Allow pop-ups for this page, then try again.";

const storedAlias = () => (JSON.parse(readFileSync(E2E_DB, "utf8")) as { entity: { id: string; alias: string | null }[] }).entity.find((e) => e.id === CUSTOMER)!.alias;
const cookie = async (page: Page, name: string) => (await page.context().cookies()).find((c) => c.name === name)?.value;

/** Łukasz on Customer & orders with Customer's panel, after a write that Undo can take back (its alias). */
async function withAWrite(page: Page) {
  await signInAs(page, "Łukasz");
  await page.goto(`${canvasUrl()}?entity=${CUSTOMER}`);
  const alias = page.getByTestId("input-entity-alias");
  await alias.fill("Klient");
  await alias.press("Tab");
  await expect.poll(storedAlias).toBe("Klient");
  await expect(page.getByTestId("button-undo")).toBeEnabled();
}

test("Open the example: a window of its own on the overview, reused; the person's window as it was, Undo still its own", async ({ page }) => {
  await withAWrite(page);
  const url = page.url();
  const length = await page.evaluate(() => history.length);

  const popup = await openExampleFromMenu(page);
  await expect(popup).toHaveURL(new RegExp(`${EXAMPLE_OVERVIEW()}$`));
  await expect(popup.getByTestId("mark-example")).toHaveText("Example · the same for everyone · read-only");
  await expect(popup.getByTestId("path-organization")).toHaveText("Example");
  await expect(popup.getByTestId("switcher-organization")).toHaveCount(0);
  await expect(popup.getByTestId("switcher-workspace")).toHaveCount(0);
  await expect(popup.getByTestId("menu-item-open-example")).toHaveCount(0);

  // the second time: the same window, nothing new
  await popup.goto(exampleCanvasUrl("Learn: D Mappings", "Topic: Direct copy"));
  await page.getByTestId("switcher-workspace").click();
  await page.getByTestId("menu-item-open-example").click();
  await expect(popup).toHaveURL(new RegExp(`${EXAMPLE_OVERVIEW()}$`));
  expect(page.context().pages()).toHaveLength(2);

  // the person's window: the same page and history, Customer still selected, and its Undo undoes its own write
  expect(page.url()).toBe(url);
  expect(await page.evaluate(() => history.length)).toBe(length);
  await expect(page.getByTestId("input-entity-alias")).toHaveValue("Klient");
  await page.getByTestId("button-undo").click();
  await expect.poll(storedAlias).toBeNull();
  await expect(page.getByTestId("input-entity-alias")).toHaveValue("");
});

test("the example is never the last workspace or project, and its window leaves the side panels' layout alone", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await expect(page.getByTestId("panel-left")).toBeVisible();
  const lastWorkspace = await cookie(page, "infomapper_last_workspace");
  expect(lastWorkspace).toBe(RETAIL);
  const userId = SEED_IDS.userLukasz;
  const panelsBefore = await cookie(page, `im-panels.${userId}`);

  const popup = await openExampleFromMenu(page);
  await expect(popup.getByTestId("panel-left")).toBeVisible();
  await popup.getByTestId("button-toggle-left").click();
  await expect(popup.getByTestId("button-toggle-left")).toHaveAttribute("aria-pressed", "false");
  await expect(popup.getByTestId("panel-left")).toHaveAttribute("inert", "");
  await popup.reload();
  await expect(popup.getByTestId("mark-example")).toBeVisible();

  expect(await cookie(page, `im-panels.${userId}`)).toBe(panelsBefore);
  expect(await cookie(page, "infomapper_last_workspace")).toBe(RETAIL);
  expect(decodeURIComponent((await cookie(page, "infomapper_last_projects")) ?? "")).not.toContain(EXAMPLE.workspace);
  await popup.close();
  // the next arrival lands in the person's own work
  await page.goto("/");
  await expect(page).toHaveURL(new RegExp(`/w/${RETAIL}`));
  // and the person's canvas keeps its layout: the left panel the example window hid is still shown here
  await page.goto(canvasUrl());
  await expect(page.getByTestId("panel-left")).toBeVisible();
  await expect(page.getByTestId("button-toggle-left")).toHaveAttribute("aria-pressed", "true");
});

test("a blocked window says so, and nothing opens", async ({ page }) => {
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("switcher-workspace").click();
  await page.getByTestId("menu-item-open-example").click();
  await expect(page.getByTestId("toast").filter({ hasText: BLOCKED })).toBeVisible();
  expect(page.context().pages()).toHaveLength(1);
  expect(page.url()).toContain(`/w/${RETAIL}/`);
});

test("Approved by: the approver and the day in both mapping panels, for every role; nothing while not approved", async ({ page }) => {
  await signInAs(page, "Kasia Zielińska");
  await page.goto(`${canvasUrl()}?map=${APPROVED}`);
  await expect(page.getByTestId("text-approved-by")).toHaveText(/^Approved by Piotr Wiśniewski · \d{4}-\d{2}-\d{2}$/);
  await page.goto(`${canvasUrl()}?map=${DRAFT}`);
  await expect(page.getByTestId("seg-mapping-status")).toBeVisible();
  await expect(page.getByTestId("text-approved-by")).toHaveCount(0);
  // in the example: a mapping and a dimensional mapping, both approved by Sam Reviewer
  await page.goto(exampleCanvasUrl("Learn: D Mappings", "Topic: Direct copy", `?map=${EXAMPLE.mapping("Customer", "email").id}`));
  await expect(page.getByTestId("text-approved-by")).toHaveText("Approved by Sam Reviewer · 2026-12-08");
  await page.goto(exampleCanvasUrl("Learn: D Mappings", "Topic: Several inputs", `?ext=cube_mapping:${cubeMappingInto("Dim Customer", "full_name").id}`));
  await expect(page.getByTestId("seg-cube-status")).toBeVisible();
  await expect(page.getByTestId("text-approved-by")).toHaveText("Approved by Sam Reviewer · 2026-12-08");
});
