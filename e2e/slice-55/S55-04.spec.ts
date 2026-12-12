// S55-04: Help 1's to 3's topics still hold as changed: Compare Stage 1 sign-off with Now shows nine changes; six Learn
// projects, Learn: D's eight canvases; the portfolio's Help line reads chapters A to E, G and I.

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE, EXAMPLE_OVERVIEW } from "../slice-48/helpers";
import { exampleId } from "../../src/data/example/ids";
import { baselinesTab } from "./helpers";

test("S55-04: nine changes still; seven projects (slice 56) and Learn: D's eight canvases; the portfolio's Help lines", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(baselinesTab());
  await expect(page.getByRole("tab", { name: "Baselines (2)" })).toBeVisible();
  await page.getByTestId("baseline-row").filter({ hasText: "Stage 1 sign-off" }).getByTestId("button-baseline-compare").click();
  const dialog = page.getByTestId("dialog-compare-baseline");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await expect(dialog).toContainText("Added (3)");
  await expect(dialog).toContainText("Changed (6)");
  await expect(dialog).not.toContainText("BR-4");

  // Projects and canvases: seven projects in the path's menu (slice 56: Learn: F Canvas); Learn: D's project home has eight canvases
  await page.goto(EXAMPLE_OVERVIEW());
  await page.getByTestId("switcher-project").click();
  await expect(page.getByTestId("menu-item-project")).toHaveCount(7);
  await page.goto(`/w/${EXAMPLE.workspace}/p/${exampleId("project:d")}`);
  await expect(page.getByTestId("tile-canvas")).toHaveCount(8);

  // the start page's portfolio
  await page.goto("/infolabs");
  const platform = page.getByTestId("column-portfolio-platform");
  await expect(platform).toContainText("Help, chapters A to E, G and I, with a live example");
  await expect(platform).toContainText("Help for the canvas, documents, InfoCatalog, people and Data Vault (chapters F, H, J, K and L)");
});
