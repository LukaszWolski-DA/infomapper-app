// S49-01 (slice 49, AC-1, D-102, AD-47): every drop-down opens the design system's list, never the browser's; a
// definition under each option that has one (stereotypes, data types, roles); a search from 10 options that matches the
// options' own names, "No match" without one; the keyboard chooses; a fixed choice of 2–4 is segments.
import { test, expect } from "./fixtures";
import { signInAs } from "../slice-00/helpers";
import { canvasUrl, loadModel, openCanvas } from "../slice-01a/helpers";
import { openEntityFromTree } from "../slice-04a/helpers";
import { chooseOption, expectChosen, optionsOf, selectList } from "../choose";

test("S49-01: the panels' drop-downs: the list, descriptions, the keyboard and the search", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page);
  await openEntityFromTree(page, "Customer");
  // no native select anywhere on the page
  await expect(page.locator("select")).toHaveCount(0);

  // the stereotype: the design system's list with each built-in's definition
  const stereotype = page.getByTestId("select-entity-stereotype");
  await expect(stereotype).toHaveAttribute("role", "combobox");
  const kinds = await optionsOf(stereotype);
  expect(kinds.length).toBeGreaterThanOrEqual(5);
  expect(kinds.every((o) => o.description.length > 0)).toBe(true);
  // chosen by the keyboard, saved as before
  await chooseOption(stereotype, "link");
  await expectChosen(stereotype, "link");
  await expect(page.getByTestId("panel-entity").locator("[data-kind-line]")).toHaveText("Entity · Link");

  // an attribute's data type: B1's one-line texts
  const model = await loadModel();
  const customer = model.entities.find((e) => e.name === "Customer")!;
  const email = model.attributes.find((a) => a.entity_id === customer.id && a.name === "email")!;
  await page.goto(`${canvasUrl()}?row=${email.id}`);
  const type = page.getByTestId("select-attribute-type");
  await expect(type).toBeVisible();
  const types = await optionsOf(type);
  expect(types.find((o) => o.value === "string")?.description).toBe("Text of any length.");
  expect(types.find((o) => o.value === "integer")?.description).toBe("Whole numbers, e.g. a count or a key.");

  // a long list has a search over the options' own names; nothing found says "No match"
  const columns = page.getByTestId("select-add-source-column");
  await columns.click();
  const list = selectList(columns);
  await expect(list).toBeVisible();
  const search = list.getByTestId("select-search");
  await expect(search).toBeFocused();
  await search.fill("zzzz-nothing");
  await expect(list).toContainText("No match");
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
});

test("S49-01: the workspace's language as segments, a person's role with its description", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(`/w/${(await loadModel()).entities[0]!.workspace_id}?tab=settings`);
  const language = page.getByTestId("seg-workspace-language");
  await expect(language.locator("button")).toHaveCount(3);
  await expect(page.locator("select")).toHaveCount(0);

  await page.getByTestId("tab-people").click();
  const role = page.getByTestId("select-person-role").first();
  await expect(role).toBeVisible();
  const roles = await optionsOf(role);
  expect(roles.find((o) => o.value === "reader")?.description).toBe("Reads only.");
  expect(roles.find((o) => o.value === "modeler")?.description).toBe("Edits the model, canvases and notes; cannot approve.");
});
