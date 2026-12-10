import { expect, test } from "./fixtures";
import { pickFromMenu, SEED_IDS, signInAs } from "./helpers";

test("S0-02: the top bar shows organization / workspace / project, and the switchers navigate", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await expect(page.getByTestId("switcher-organization")).toHaveText("InfoMate");
  await expect(page.getByTestId("switcher-workspace")).toHaveText("Retail Co – DWH");
  // slice 49 (B8): on the workspace home the path ends at the workspace, without the project switcher
  await expect(page.getByTestId("switcher-project")).toHaveCount(0);

  // switching to the Retail Co organization opens Sales analytics
  await pickFromMenu(page, "switcher-organization", "Retail Co guest");
  await expect(page).toHaveURL(new RegExp(`/w/${SEED_IDS.wsSales}$`));
  await expect(page.getByTestId("switcher-organization")).toHaveText("Retail Co");
  await expect(page.getByTestId("switcher-workspace")).toHaveText("Sales analytics");

  // switching workspace opens its home
  await pickFromMenu(page, "switcher-organization", "InfoMate 2 workspaces");
  await expect(page).toHaveURL(new RegExp(`/w/${SEED_IDS.wsRetailDwh}$`));
  await pickFromMenu(page, "switcher-workspace", "Bank X – Risk DWH archived");
  await expect(page).toHaveURL(new RegExp(`/w/${SEED_IDS.wsBankX}$`));
  await expect(page.getByTestId("page-workspace-home")).toContainText("Bank X – Risk DWH");

  // a project opens from its tile on the workspace home; on its pages the path ends at the project, whose switcher
  // opens another project's home
  await pickFromMenu(page, "switcher-workspace", "Retail Co – DWH Owner");
  await expect(page).toHaveURL(new RegExp(`/w/${SEED_IDS.wsRetailDwh}$`));
  await page.getByTestId("tile-project").filter({ hasText: "Customer 360" }).click();
  await expect(page).toHaveURL(new RegExp(`/w/${SEED_IDS.wsRetailDwh}/p/${SEED_IDS.projCustomer360}$`));
  await expect(page.getByTestId("switcher-project")).toHaveText("Customer 360");
  await pickFromMenu(page, "switcher-project", "Order management 2 canvases");
  await expect(page).toHaveURL(new RegExp(`/w/${SEED_IDS.wsRetailDwh}/p/${SEED_IDS.projOrderManagement}$`));
  // since slice 9 the name is a field for editors (D-59)
  await expect(page.getByTestId("page-project-home").getByTestId("field-project-name")).toHaveValue("Order management");

  // slice 49 (B8): back on the workspace home the path ends at the workspace again (no last used project in the bar)
  await pickFromMenu(page, "switcher-workspace", "Workspace home");
  await expect(page).toHaveURL(new RegExp(`/w/${SEED_IDS.wsRetailDwh}$`));
  await expect(page.getByTestId("switcher-project")).toHaveCount(0);
});
