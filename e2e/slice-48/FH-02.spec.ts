// FH-02 (fix/help-1-content, step 4): every topic opens its own place in the example; one of each kind is opened here by
// its address, as a person whose own organization holds no licence (Marek Lis): the workspace home on a tab, a project's
// home, a canvas with nothing selected, a source table selected (`?card=source:`) and the example's catalog with an item
// open. The unit test (`tests/help-topics.test.ts`) checks all 22 places against the seed and that no two are the same.

import { signInAs } from "../slice-00/helpers";
import { helpPlaces } from "../../src/data/example/places";
import { test, expect } from "./fixtures";

const places = helpPlaces();

test("FH-02: the example's workspace home on its Overview, Documentation and Baselines tabs", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto(places.a_orgs!.href);
  await expect(page.getByTestId("banner-role")).toHaveText("You are a reader here: read-only.");
  await page.goto(places.m_infodoc!.href);
  await expect(page.getByTestId("list-shared-documents")).toContainText("Data dictionary for the business");
  await page.goto(places.m_baselines!.href);
  await expect(page.getByText("Stage 1 sign-off", { exact: true })).toBeVisible();
});

test("FH-02: a project's home, and a canvas with nothing selected", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto(places.m_infocube!.href);
  await expect(page.getByTestId("page-project-home")).toContainText("Topic: Fact and grain");
  await page.goto(places.a_show!.href);
  await expect(page.getByTestId("panel-inspector")).toContainText("Nothing selected");
  await expect(page.getByTestId("panel-inspector")).toContainText("input not covered");
});

test("FH-02: a source table selected, with its Data Vault reading", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto(places.m_dv2!.href);
  await expect(page.getByTestId("section-dv-reading")).toContainText("Hub on CUST_NO");
});

test("FH-02: the example's catalog with Customer open, read-only, without a licence", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto(places.m_infocatalog!.href);
  await expect(page.getByTestId("mark-example")).toBeVisible();
  await expect(page.getByTestId("drawer-catalog")).toContainText("Customer");
  await expect(page.getByTestId("drawer-catalog")).toContainText("Operations team");
  await expect(page.getByTestId("drawer-catalog").getByText("Edit catalog entry")).toHaveCount(0);
});
