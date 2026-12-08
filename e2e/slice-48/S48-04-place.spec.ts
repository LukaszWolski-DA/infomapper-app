// S48-04 (step 2b's part) and S48-05 (InfoCube for everyone): the help's example has a place of its own, the same for
// everyone signed in, read-only. Reached by its address only (the window comes in step 2c). As three people of the seed:
// Łukasz (an owner in InfoMate), Kasia Zielińska (a guest in InfoMate) and Marek Lis (Retail Co, no licence at all).

import type { SeedUserName } from "../slice-00/helpers";
import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE, exampleCanvasUrl, fileHash, sendAction } from "./helpers";

const PEOPLE: SeedUserName[] = ["Łukasz", "Kasia Zielińska", "Marek Lis"];

for (const person of PEOPLE) {
  test.describe(`as ${person}`, () => {
    test("opens the example by its address, read-only, with InfoCube on", async ({ page }) => {
      await signInAs(page, person);
      await page.goto(exampleCanvasUrl("Learn: A Getting started", "Overview: logical model", `?entity=${EXAMPLE.entity("Customer")}`));
      await expect(page.getByTestId("switcher-organization")).toContainText("Example");
      await expect(page.getByTestId("switcher-workspace")).toContainText("Example – Bike rental");
      await expect(page.getByTestId("indicator-user-role")).toHaveText("Reader");
      const name = page.getByTestId("input-entity-name");
      await expect(name).toHaveValue("Customer");
      await expect(name).toHaveAttribute("readonly", "");
      // InfoCube on for everyone (H5.6): its tab, and the star's canvas with Fact Rental's card
      await expect(page.getByRole("tab", { name: "Cube" })).toBeVisible();
      await page.goto(exampleCanvasUrl("Learn: G InfoCube", "Topic: Role-playing dimensions"));
      await expect(page.locator(".react-flow__node").filter({ hasText: "Fact Rental" })).toBeVisible();
      // the workspace home says what the reader may do
      await page.goto(`/w/${EXAMPLE.workspace}`);
      await expect(page.getByTestId("banner-role")).toHaveText("You are a reader here: read-only.");
    });

    test("finds the example on no list", async ({ page }) => {
      await signInAs(page, person);
      await page.goto(`/w/${EXAMPLE.workspace}`);
      await page.getByTestId("switcher-organization").click();
      const organizations = page.getByTestId("menu-item-organization");
      await expect(organizations.first()).toBeVisible();
      await expect(organizations.filter({ hasText: "Example" })).toHaveCount(0);
      await page.keyboard.press("Escape");
      await page.getByTestId("switcher-workspace").click();
      await expect(page.getByTestId("menu-item-workspace")).toHaveCount(0);
      await page.keyboard.press("Escape");
      // from the person's own work: the example is in no menu of theirs
      await page.goto("/");
      await expect(page).not.toHaveURL(new RegExp(EXAMPLE.workspace));
      await page.getByTestId("switcher-organization").click();
      await expect(page.getByTestId("menu-item-organization").filter({ hasText: "Example" })).toHaveCount(0);
      await page.keyboard.press("Escape");
      await page.getByTestId("switcher-workspace").click();
      await expect(page.getByTestId("menu-item-workspace").filter({ hasText: "Example – Bike rental" })).toHaveCount(0);
    });

    test("refuses an edit sent to the server with the reader's own words, and stores nothing", async ({ page }) => {
      await signInAs(page, person);
      const before = fileHash();
      await page.goto(exampleCanvasUrl("Learn: A Getting started", "Overview: logical model"));
      await expect(page.locator(".react-flow__node").filter({ hasText: "Customer" }).first()).toBeVisible();
      // the panels send nothing while read-only, so the actions are sent by hand, as a crafted request would
      const rename = await sendAction(page, "updateEntityAction", [EXAMPLE.workspace, { entityId: EXAMPLE.entity("Customer"), expectedVersion: 1, name: "Client" }]);
      expect(rename).toEqual({ ok: false, code: "forbidden", message: "As a reader you cannot edit the model." });
      const phone = EXAMPLE.mapping("Customer", "phone");
      const status = await sendAction(page, "setMappingStatusAction", [EXAMPLE.workspace, { mappingId: phone.id, expectedVersion: phone.version, status: "approved" }]);
      expect(status).toEqual({ ok: false, code: "forbidden", message: "As a reader you cannot change the status of a mapping." });
      expect(fileHash()).toBe(before);
      await page.reload();
      await expect(page.locator(".react-flow__node").filter({ hasText: "Client" })).toHaveCount(0);
    });
  });
}
