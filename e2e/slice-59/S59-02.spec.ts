// S59-02: each of chapter K's topics opens its own place in the example (D-S5, D-T2): the People tab, the workspace home,
// the Settings tab, the overview; and the walk-throughs' steps as written, a reader seeing no control (D-S6); the theme
// walk ends on System. The words under each button are checked by the unit test.

import { signInAs } from "../slice-00/helpers";
import { helpPlaces } from "../../src/data/example/places";
import { test, expect } from "./fixtures";
import { chooseTheme, openUserMenu, themeAttr, userMenu } from "../slice-32/helpers";

const places = helpPlaces();

test("S59-02: Roles and Archiving: the People tab and the home, as the example's reader sees them", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto(places.k_roles!.href);
  await expect(page.getByTestId("tab-people")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("tab-people")).toHaveText("People (2)");
  await expect(page.getByTestId("page-workspace-home")).toContainText("Roles apply to this workspace only. Guests come from another organization. Four-eyes is on: nobody approves their own change.");
  const rows = page.getByTestId("row-person");
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: "Alex Modeller" }).getByTestId("text-person-role")).toHaveText("Modeler");
  await expect(rows.filter({ hasText: "Sam Reviewer" }).getByTestId("text-person-role")).toHaveText("Reviewer");
  await expect(page.getByTestId("select-person-role")).toHaveCount(0);
  await expect(page.getByTestId("box-organization-access")).toHaveCount(0);
  // the fixed table (fix/role-texts-owner-modeler): the Modeler approves
  await expect(page.locator("tr", { hasText: "Modeler" }).last()).toHaveText(/Modeler\s*edit\s*yes\s*yes\s*no/);
  await openUserMenu(page);
  await expect(page.getByTestId("menu-user-role")).toContainText("In Example – Bike rental you are Reader.");
  await expect(page.getByTestId("menu-user-role")).toContainText("You can only read this workspace.");
  await page.keyboard.press("Escape");

  await page.goto(places.k_archive!.href);
  await expect(page.getByTestId("banner-role")).toContainText("You are a reader here: read-only.");
  await expect(page.getByTestId("box-archive")).toHaveCount(0);
  await expect(page.getByTestId("badge-archived")).toHaveCount(0);
});

test("S59-02: Settings read-only with the example's values; Theme Dark, then System again", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto(places.k_settings!.href);
  await expect(page.getByTestId("tab-settings")).toHaveAttribute("aria-selected", "true");
  const form = page.getByTestId("form-workspace-settings");
  await expect(form.getByTestId("input-workspace-name")).toHaveValue("Example – Bike rental");
  await expect(form.getByTestId("input-workspace-name")).toBeDisabled();
  await expect(form.getByTestId("seg-workspace-language").getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
  await expect(form.getByTestId("checkbox-dv2")).toBeChecked();
  await expect(form.getByTestId("checkbox-dv2")).toBeDisabled();
  await expect(form.getByTestId("checkbox-four-eyes")).toBeChecked();
  await expect(form.getByTestId("box-modules")).toContainText("Shown in InfoCatalog to everyone in the organization");

  await page.goto(places.k_theme!.href);
  await expect(page.locator(".react-flow")).toBeVisible();
  await chooseTheme(page, "dark");
  expect(await themeAttr(page)).toBe("dark");
  await chooseTheme(page, "system");
  expect(await themeAttr(page)).toBeNull();
  await expect(userMenu(page)).toBeVisible();
});
