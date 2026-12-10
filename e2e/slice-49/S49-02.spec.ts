// S49-02 (slice 49, the details panels; Łukasz's decisions of 10 December 2026): the entity's kind line names its stored
// stereotype ("Entity · Object") and follows a change once saved; the entity's title is its name; the open Concept list
// draws each concept's colour square (a square with no size drew nothing until step 4).
import { test, expect } from "./fixtures";
import { signInAs } from "../slice-00/helpers";
import { openCanvas } from "../slice-01a/helpers";
import { openEntityFromTree } from "../slice-04a/helpers";
import { chooseOption, selectList } from "../choose";

test("S49-02: the kind line names the stereotype, the title the entity; the Concept list's squares", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page);
  await openEntityFromTree(page, "Customer");
  const panel = page.getByTestId("panel-entity");
  await expect(panel.getByTestId("panel-title")).toHaveText("Customer");
  await expect(panel.locator("[data-kind-line]")).toHaveText("Entity · Object");

  // a change of the stereotype shows once it is saved
  await chooseOption(panel.getByTestId("select-entity-stereotype"), "link");
  await expect(panel.locator("[data-kind-line]")).toHaveText("Entity · Link");

  // every concept in the open list has its colour square, drawn with a size
  const concept = panel.getByTestId("select-entity-concept");
  await concept.click();
  const list = selectList(concept);
  await expect(list).toBeVisible();
  const options = list.locator('[role="option"]');
  const n = await options.count();
  expect(n).toBeGreaterThan(1);
  const sizes = await options.evaluateAll((els) =>
    els.map((o) => {
      const dot = o.querySelector<HTMLElement>('[data-testid="select-dot"]');
      const r = dot?.getBoundingClientRect();
      return r ? [Math.round(r.width), Math.round(r.height)] : null;
    }),
  );
  expect(sizes).toEqual(Array.from({ length: n }, () => [8, 8]));
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
});
