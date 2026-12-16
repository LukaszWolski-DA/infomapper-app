// S58-03: the example's catalog shows the additions read-only: FLEET's owner and steward inherited by BIKE, Customer.email's
// entry, the concepts' definitions (slice 51's, D-S1), Bike's missing completeness; no «Catalog editors» (D-S2); the three
// new "?" (Lineage, Responsibility, Completeness) open their topics, and Esc closes the help before the drawer (D-T3).

import { signInAs } from "../slice-00/helpers";
import { helpPlaces } from "../../src/data/example/places";
import { exampleId } from "../../src/data/example/ids";
import { test, expect } from "./fixtures";
import { help } from "../slice-50/helpers";
import { drawer, role, section } from "./helpers";

const places = helpPlaces();

test("S58-03: FLEET's people inherited by BIKE, Customer.email's entry, a concept's definition, Bike's completeness", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto(places.j_people!.href);
  await expect(role(page, "owner")).toContainText("Fleet maintenance team");
  await expect(role(page, "owner")).toHaveAttribute("data-from", "parent");
  await expect(role(page, "steward")).toContainText("Alex Modeller");
  await expect(role(page, "owner")).toContainText("inherited from");
  await expect(section(page, "completeness")).toContainText("3 of 4");
  await expect(page.getByTestId("button-responsibility-edit")).toHaveCount(0);
  await section(page, "responsibility").getByTestId("button-responsibility-source").first().click();
  await expect(drawer(page).getByTestId("text-drawer-name")).toHaveText("FLEET");
  await expect(role(page, "owner")).toHaveAttribute("data-from", "here");

  await page.goto(places.j_entry!.href);
  await drawer(page).locator(`[data-testid=button-drawer-link][data-kind=attribute][data-id="${exampleId("attribute:customer.email")}"]`).click();
  await expect(drawer(page).getByTestId("text-drawer-name")).toHaveText("email");
  await expect(section(page, "catalog")).toContainText("The address the rider signed up with; also where receipts go.");
  await expect(section(page, "catalog")).toContainText("#personal-data");
  await expect(section(page, "catalog").getByTestId("button-catalog-show-examples")).toHaveCount(0);
  await expect(section(page, "completeness")).toContainText("5 of 5");

  await page.goto(places.j_concept!.href);
  await expect(drawer(page)).toContainText("People who hold an account and rent bikes: their account, contact data and who referred them.");

  await page.goto(places.j_completeness!.href);
  await expect(section(page, "completeness")).toContainText("2 of 4");
  await expect(section(page, "completeness").locator("[data-testid=row-completeness-check][data-met=false]")).toHaveText([/Owner/, /Data steward/]);
  await expect(page.getByTestId("button-catalog-editors")).toHaveCount(0);
});

test("S58-03: the drawer's three \"?\" open their topics; Esc closes the help, then the drawer", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto(places.j_people!.href);
  for (const [term, topic] of [["lineage", "j_lineage"], ["responsibility", "j_people"], ["completeness", "j_completeness"]] as const) {
    await drawer(page).locator(`[data-testid=button-help-term][data-term=${term}]`).click();
    await expect(page.getByTestId("popover-help-term").getByTestId("help-term-topic")).toHaveAttribute("data-topic", topic);
    await page.getByTestId("popover-help-term").getByTestId("button-help-term-see").click();
    await expect(help(page)).toHaveAttribute("data-topic", topic);
    await page.keyboard.press("Escape");
    await expect(help(page)).toHaveCount(0);
    await expect(drawer(page)).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toHaveCount(0);
});
