import { expect, test } from "./fixtures";
import { SEED_IDS, signInAs } from "./helpers";

// Slice 49 (S49-04, LF-17, B7, B8): one path, the top bar's: it ends where the person is. The second row keeps Back and
// Forward (and on a canvas the view chips); it has no crumbs.
test("S0-11: the top bar's path shows where you are on every page, and each part navigates", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const ws = SEED_IDS.wsRetailDwh;
  const projectUrl = `/w/${ws}/p/${SEED_IDS.projOrderManagement}`;
  const canvasUrl = `${projectUrl}/c/${SEED_IDS.canvasOrderLines}`;
  const org = page.getByTestId("switcher-organization");
  const workspace = page.getByTestId("switcher-workspace");
  const project = page.getByTestId("switcher-project");

  // the workspace home: organization / workspace, no project
  await expect(org).toHaveText("InfoMate");
  await expect(workspace).toHaveText("Retail Co – DWH");
  await expect(project).toHaveCount(0);
  await expect(page.getByTestId("nav-breadcrumbs").getByTestId("breadcrumb")).toHaveCount(0);

  // a project's home and a canvas: … / the project
  await page.goto(projectUrl);
  await expect(project).toHaveText("Order management");
  await page.goto(canvasUrl);
  await expect(project).toHaveText("Order management");
  await expect(page.getByTestId("tab-canvas").filter({ hasText: "Order lines & products" })).toHaveAttribute("aria-selected", "true");

  // each part navigates: the workspace's home and the project's home from their menus
  await page.goto(canvasUrl);
  await workspace.click();
  await page.getByRole("menuitem", { name: "Workspace home" }).click();
  await expect(page).toHaveURL(new RegExp(`/w/${ws}$`));
  await page.goto(canvasUrl);
  await project.click();
  await page.getByRole("menuitem", { name: "Project home" }).click();
  await expect(page).toHaveURL(new RegExp(`${projectUrl}$`));
});

test("S0-11: pages of a workspace you are not a member of do not exist", async ({ page }) => {
  await signInAs(page, "Piotr Wiśniewski");
  const res = await page.goto(`/w/${SEED_IDS.wsSales}`);
  expect(res?.status()).toBe(404);
});
