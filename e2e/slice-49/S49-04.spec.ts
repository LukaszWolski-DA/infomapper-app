// S49-04 (slice 49, AC-4, D-102, B7, B8, B10, T5, T6): the homes. One path (on the workspace home without a project);
// headings 13 px semibold ink; Settings in one column in the agreed order; the invite's e-mail about 360 px; a
// convention's definition one line that grows; the project home with Canvases first and small add buttons, the checks as
// a compact list (High open, the others by a click, kept for the tab), the canvas tabs' counts as chips.
import { test, expect, type Page } from "./fixtures";
import { signInAs } from "../slice-00/helpers";
import { OM_HOME } from "../slice-20/helpers";
import { RETAIL } from "../slice-01a/helpers";

test.use({ seed: "full" });

const WS = `/w/${RETAIL}`;
const box = async (page: Page, id: string) => (await page.getByTestId(id).first().boundingBox())!;

test("S49-04: the workspace home: the path, headings, Settings, People, Metadata conventions", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(WS);
  // the path ends at the workspace
  await expect(page.getByTestId("switcher-workspace")).toBeVisible();
  await expect(page.getByTestId("switcher-project")).toHaveCount(0);
  // a section heading: 13 px, semibold, ink
  const heading = page.getByTestId("page-workspace-home").getByRole("heading", { name: "Projects" });
  const look = await heading.evaluate((e) => {
    const s = getComputedStyle(e);
    return [s.fontSize, s.fontWeight];
  });
  expect(look).toEqual(["13px", "600"]);

  // Settings: one column up to 760 px, General, Modules, Methodology, Process, Model conventions
  await page.goto(`${WS}?tab=settings`);
  const modules = await box(page, "box-modules");
  const process = await box(page, "box-process");
  const conventions = await box(page, "box-model-conventions");
  expect(modules.width).toBeLessThanOrEqual(760);
  expect(process.y).toBeGreaterThan(modules.y);
  expect(conventions.y).toBeGreaterThan(process.y);
  // the modules side by side where they fit
  const [cube, doc] = await Promise.all([box(page, "box-infocube"), box(page, "box-infodoc")]);
  expect(Math.abs(cube.y - doc.y)).toBeLessThan(1);
  await expect(page.getByTestId("box-process").getByTestId("checkbox-four-eyes")).toBeVisible();

  // People: the invite's e-mail about 360 px
  await page.goto(`${WS}?tab=people`);
  const email = page.getByTestId("input-invite-email");
  await expect(email).toBeVisible();
  expect(Math.abs((await email.boundingBox())!.width - 360)).toBeLessThanOrEqual(24);

  // Metadata conventions: a definition is one line until it holds more
  await page.goto(`${WS}?tab=conventions`);
  const definition = page.getByTestId("input-classification-definition").first();
  await expect(definition).toBeVisible();
  expect(await definition.getAttribute("rows")).toBe("1");
});

test("S49-04: the project home: Canvases first, small add buttons, the checks' compact groups kept for the tab", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  const [canvases, consistency, checks] = await Promise.all([box(page, "tiles-canvases"), box(page, "section-consistency"), box(page, "section-checks")]);
  expect(canvases.y).toBeLessThan(consistency.y);
  expect(consistency.y).toBeLessThan(checks.y);
  // "+ New canvas" is a small button beside the heading, not a tile ("Add from another project" beside it shows only when
  // another project has a canvas this one lacks; Order management has them all)
  const add = page.getByTestId("tile-new-canvas");
  await expect(add).toHaveText("+ New canvas");
  expect(Math.round((await add.boundingBox())!.height)).toBe(28);

  // a High group open, a Normal group one line until clicked; kept after a reload
  const groups = page.getByTestId("section-checks").getByTestId("check-group");
  await expect(groups.and(page.locator('[data-severity="high"]')).first()).toHaveAttribute("data-open", "true");
  const normal = groups.and(page.locator('[data-severity="normal"]')).first();
  await expect(normal).toHaveAttribute("data-open", "false");
  await expect(normal.getByTestId("check-line").first()).toBeHidden();
  await expect(async () => {
    if ((await normal.getAttribute("data-open")) !== "true") await normal.getByTestId("check-fold").click();
    await expect(normal).toHaveAttribute("data-open", "true", { timeout: 2_000 });
  }).toPass();
  await expect(normal.getByTestId("check-line").first()).toBeVisible();
  await page.reload();
  await expect(normal).toHaveAttribute("data-open", "true");

  // the canvas tabs' counts are chips
  await page.getByTestId("tile-canvas").first().click();
  await expect(page.getByTestId("tab-canvas-count").first()).toHaveAttribute("data-slot", "chip");
});
