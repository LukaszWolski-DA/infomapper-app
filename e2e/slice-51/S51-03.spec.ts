// S51-03: the example shows chapter C's additions read-only: the five stereotypes, definitions, lengths, the custom type,
// aliases on their canvas, Customer refers Customer with its sentences and its "?", Weather, City Mobility Report with its
// mappings and the one in review, the naming conventions; nothing is written.

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE, fileHash } from "../slice-48/helpers";
import { learnC, MODEL } from "./helpers";

test("S51-03: the logical model's additions, read-only", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  const before = fileHash();
  const entity = page.getByTestId("panel-entity");
  const kind = (p = entity) => p.locator("[data-kind-line]");

  // one entity of each stereotype
  for (const [name, stereotype] of [["Customer", "Object"], ["Rental", "Link"], ["Bike Model", "Dictionary"], ["Weather", "Context"], ["City Mobility Report", "Informative"]] as const) {
    await page.goto(learnC("Entities and stereotypes", `?entity=${MODEL.entity(name)}`));
    await expect(kind(), name).toContainText(`Entity · ${stereotype}`);
  }
  await expect(entity.getByTestId("field-entity-definition")).toContainText("The city's monthly report per station");

  // lengths and the custom type
  await page.goto(learnC("Attributes", `?row=${MODEL.attribute("Customer", "email")}`));
  const attribute = page.getByTestId("panel-attribute");
  await expect(attribute.getByTestId("select-attribute-type")).toHaveAttribute("data-value", "string");
  await expect(attribute.getByTestId("input-type-length")).toHaveValue("120");
  await page.goto(learnC("Attributes", `?row=${MODEL.attribute("Station", "geo_point")}`));
  await expect(attribute.getByTestId("select-attribute-type")).toHaveAttribute("data-value", "custom");
  await expect(attribute.getByTestId("input-type-custom")).toHaveValue("geography");

  // aliases on their canvas
  await page.goto(learnC("Aliases", `?entity=${MODEL.entity("Customer")}`));
  await expect(page.locator(".react-flow__node").filter({ hasText: "Rider" })).toHaveCount(1);
  await expect(page.locator(".react-flow__node").filter({ hasText: "Dock" })).toHaveCount(1);

  // Customer refers Customer, and the "?" of a relationship to itself's ends (D-C6)
  await page.goto(learnC("Self relationship", `?rel=${MODEL.relationship("refers")}`));
  const rel = page.getByTestId("panel-relationship");
  await expect(rel.getByTestId("relationship-sentences")).toHaveText("Each Customer refers zero or more Customer as Referred customer.Each Customer belongs to zero or one Customer as Referrer.");
  await rel.getByTestId("button-help-term").first().click();
  await expect(page.getByTestId("help-term-topic")).toHaveAttribute("data-topic", "c_self");
  await page.keyboard.press("Escape");
  // "Role of …" lists Relationship roles first
  await page.goto(learnC("Roles", `?rel=${MODEL.relationship("starts")}`));
  await rel.getByTestId("button-help-term").first().click();
  await expect(page.getByTestId("help-term-topic")).toHaveCount(2);
  await expect(page.getByTestId("help-term-topic").first()).toHaveAttribute("data-topic", "c_roles");
  await page.keyboard.press("Escape");

  // Weather and City Mobility Report with their sources; rainy_days In review
  await page.goto(learnC("Context entity", `?entity=${MODEL.entity("Weather")}`));
  await expect(entity).toContainText("DAILY_WEATHER.WIND_SPEED_KMH");
  await page.goto(learnC("Informative entity", `?map=${EXAMPLE.mapping("City Mobility Report", "rainy_days").id}`));
  const mapping = page.getByTestId("panel-mapping");
  await expect(mapping).toContainText("4 inputs");
  await expect(mapping).toContainText("STATION.DISTRICT");
  await expect(mapping.getByRole("button", { name: "In review" })).toHaveAttribute("aria-pressed", "true");

  // the naming conventions, read-only
  await page.goto(`/w/${EXAMPLE.workspace}?tab=conventions`);
  await expect(page.getByTestId("input-naming-conventions")).toHaveValue(/Title Case \(Bike Model\)/);
  await expect(page.getByTestId("input-naming-conventions")).toHaveAttribute("readonly", "");

  expect(fileHash()).toBe(before);
});
