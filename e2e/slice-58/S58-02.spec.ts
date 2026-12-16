// S58-02: each of chapter J's topics opens its own place in the example's catalog (D-S6, D-T2): an item of its kind open,
// «email» searched, or the lineage table from Customer; and a walk-through's steps as written (J2's condition, J3's chain,
// J4's table). The words under each button are checked by the unit test.

import { signInAs } from "../slice-00/helpers";
import { helpPlaces } from "../../src/data/example/places";
import { EXAMPLE_IDS, exampleId } from "../../src/data/example/ids";
import { test, expect } from "./fixtures";
import { drawer, main, section } from "./helpers";

const places = helpPlaces();
const ref = (kind: string, key: string) => `${kind}:${EXAMPLE_IDS.workspace}:${exampleId(key)}`;

test("S58-02: each topic's place opens its item, its query or the lineage table", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  const items: [string, string, string, string][] = [
    ["j_entry", "entity", "entity:customer", "Customer"],
    ["j_lineage", "source_column", "column:rental.PRICE", "PRICE"],
    ["j_people", "source_table", "table:bike", "BIKE"],
    ["j_completeness", "entity", "entity:bike", "Bike"],
    ["j_concept", "concept", "concept:cust", "Customer"],
  ];
  for (const [id, kind, key, name] of items) {
    await page.goto(places[id]!.href);
    await expect(main(page), id).toHaveAttribute("data-item", ref(kind, key));
    await expect(drawer(page).getByTestId("text-drawer-name"), id).toHaveText(name);
  }
  await page.goto(places.j_search!.href);
  await expect(main(page)).toHaveAttribute("data-query", "email");
  await expect(page.getByTestId("row-catalog-result")).toHaveCount(5);
  await page.goto(places.j_table!.href);
  await expect(main(page)).toHaveAttribute("data-tab", "lineage");
  await expect(page.getByTestId("row-lineage")).toHaveCount(10);
});

test("S58-02: J2's condition, J3's chain and J4's Related to, as the walks say", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  // J2: Has → Requirement or rule on «email» keeps the attribute, the column and their mapping
  await page.goto(`${places.j_search!.href}&c=has.requirement`);
  await expect(main(page)).toHaveAttribute("data-conditions", "has.requirement");
  await expect(page.getByTestId("row-catalog-result")).toHaveCount(3);
  // J3: RENTAL.PRICE's lineage reaches BR-2, BR-4 and BR-7
  await page.goto(places.j_lineage!.href);
  for (const r of ["Rental.price", "City Mobility Report.revenue", "Fact Rental.price_per_km", "BR-2", "BR-4", "BR-7"]) await expect(section(page, "lineage")).toContainText(r);
  // J4: from everything in the scope, related to Customer: Customer's and Rental's paths
  await page.goto(`/catalog?org=${EXAMPLE_IDS.organization}&tab=lineage&rel=${ref("entity", "entity:customer")}`);
  await expect(main(page)).toHaveAttribute("data-tab", "lineage");
  await expect(page.getByTestId("row-lineage")).toHaveCount(24);
  await expect(page.getByTestId("row-lineage").filter({ hasText: "Rental" }).first()).toBeVisible();
});
