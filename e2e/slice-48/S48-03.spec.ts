// S48-03 (step 3a; its figures are S48-03-figures, step 3b): the help page over the whole app. Help in the top bar and "Help and examples" in the
// workspace menu open it on "Organizations and workspaces"; the 12 chapters with 22 active topics (30 since slice 50) and the others greyed
// with their help slice; each kind's sections; "← Back to work", Esc and the browser's Back close it, with the page behind
// as it was (selection, view, undo); no key reaches the canvas meanwhile. "Open in example" (S48-04's part) opens the
// example window on the topic's place, reused, with its toast; inside the example it loads the place there.

import { readFileSync } from "node:fs";
import { canvasUrl, RETAIL } from "../slice-01a/helpers";
import { seedId } from "../../src/data/local/seed-model";
import { signInAs } from "../slice-00/helpers";
import { hydrated } from "../slice-09/helpers";
import { E2E_DB } from "../config";
import { helpPlace } from "../../src/data/example/places";
import { helpTopic } from "../../src/domain/help/topics";
import { test, expect, type Page } from "./fixtures";
import { exampleCanvasUrl } from "./helpers";

const CUSTOMER = seedId(RETAIL, "entity:customer");
const OPENED = "The example opened in its own window. Your work here stays as it is.";
const help = (page: Page) => page.getByTestId("help-page");
const topic = (page: Page, id: string) => page.getByTestId("help-topic").and(page.locator(`[data-topic="${id}"]`));
const view = (page: Page) => page.locator(".react-flow__viewport").evaluate((el) => (el as HTMLElement).style.transform);
const storedAlias = () => (JSON.parse(readFileSync(E2E_DB, "utf8")) as { entity: { id: string; alias: string | null }[] }).entity.find((e) => e.id === CUSTOMER)!.alias;

/** Łukasz on Customer & orders with Customer selected and a write Undo can take back, the view settled. */
async function atWork(page: Page) {
  await signInAs(page, "Łukasz");
  await page.goto(`${canvasUrl()}?entity=${CUSTOMER}`);
  const alias = page.getByTestId("input-entity-alias");
  await alias.fill("Klient");
  await alias.press("Tab");
  await expect.poll(storedAlias).toBe("Klient");
  await expect(page.getByTestId("button-undo")).toBeEnabled();
  // the arrival's own move has ended: the view holds still
  let last = "";
  await expect.poll(async () => { const v = await view(page); const same = v === last; last = v; return same; }, { intervals: [400] }).toBe(true);
}

test("S48-03: Help in the top bar: the chapters, the active and greyed topics, each kind's sections; a figure for a term only", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toHaveAttribute("data-topic", "a_orgs");
  await expect(page.getByTestId("help-where")).toHaveText("A. Getting started · Organizations and workspaces");
  await expect(page.getByTestId("help-chapter")).toHaveCount(12);
  // slice 50: Help 1's 22 and chapter B's 8; slice 51: chapter C's 11; slice 52: chapter D's 5, and the first greyed
  // topic is chapter E's, "Help 4"; slice 55: chapters E and I, and the first greyed is chapter F's, "Help 4b"; slice 56: chapter F, and the first greyed is chapter H's, "Help 4c"; slice 57: chapter H (81 topics, 82 buttons: Documents
  // from a baseline and changes since it in chapters H and I), and the first greyed is chapter J's, "Help 5"; slice 58:
  // chapter J (88 topics, 89 buttons), the first greyed chapter K's «Roles», "Help 5b"; «Proposals» is no longer promised;
  // slice 59: chapter K (92 topics, 93 buttons), nothing greyed: nothing is still to come; slice 60: 93 topics; slice 61:
  // chapter A's «Export the model» (94 topics, 95 buttons); slice 62: chapter C's «Import a model from a file» (95 topics, 96
  // buttons)
  await expect(page.getByTestId("help-topic")).toHaveCount(101); // slice 70: + chapter K's «Asking the agent»; slice 66: + chapter A's «Not finished yet»; slice 65: + chapter K's «Connecting Claude Desktop (MCP)»; slice 64: + chapter F's «Add context to a canvas»; slice 63: + chapter C's «Naming rules»
  await expect(page.getByTestId("help-soon")).toHaveCount(0);
  const sections = () => page.getByTestId("help-article").locator("h2").allTextContents();
  // fix/help-1-content: a guide's sections in the richer form (no rules)
  expect(await sections()).toEqual(["Why it matters", "How to use it", "In the example", "Good to know", "Related topics"]);
  await expect(page.getByTestId("help-callout")).toContainText("Rule of thumb.");
  await expect(page.getByTestId("help-example-box")).toBeVisible();

  await topic(page, "inputs").click();
  await expect(help(page)).toHaveAttribute("data-topic", "inputs");
  await expect(page.getByTestId("help-kicker")).toHaveText("D. Mappings · InfoCube");
  expect(await sections()).toEqual(["The problem", "How to do it in InfoMapper", "In the example", "Rules the app applies", "Common mistakes", "Related topics"]);
  await expect(page.getByTestId("help-open-note")).toHaveText(
    "Opens Example – Bike rental in a new window on the canvas Topic: Several inputs, with the mapping into Dim Customer.full_name selected. The example is the same for everyone and read-only; your work here stays as it is.",
  );
  await expect(page.getByTestId("help-figure")).toHaveCount(1);

  await topic(page, "m_foureyes").click();
  await expect(page.getByTestId("help-kicker")).toHaveText("D. Mappings · Module or feature");
  expect(await sections()).toEqual(["What it is for", "How to use it", "In the example", "Rules the app applies", "Common mistakes", "Related topics"]);
  await expect(page.getByTestId("help-example")).toContainText("CUSTOMER.PHONE → Customer.phone selected: In review, waiting for Sam's check.");
  // a related topic opens its page; one still to come is greyed with its help slice
  // slice 52: Statuses is a link now; slice 59: Roles too, and nothing is greyed
  await expect(page.getByTestId("help-related-topic").filter({ hasText: "Roles" })).toBeVisible();
  await expect(page.getByTestId("help-related-soon")).toHaveCount(0);
  await page.getByTestId("help-related-topic").filter({ hasText: "Transformation" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "transform");
  await topic(page, "m_foureyes").click();
  await expect(page.getByTestId("help-figure")).toHaveCount(0);
});

test("S48-03: Esc, Back to work and the browser's Back close it; the page behind keeps its selection, view and undo; no key reaches it", async ({ page }) => {
  await atWork(page);
  const before = await view(page);
  const cards = await page.locator(".react-flow__node").count();

  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  await topic(page, "calc").click();
  // the canvas's keys wait while the help shows: Delete removes no card, Ctrl+Z undoes nothing
  await page.keyboard.press("Delete");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Escape");
  await expect(help(page)).toHaveCount(0);
  await expect(page.getByTestId("input-entity-name")).toHaveValue("Customer");
  expect(await view(page)).toBe(before);
  await expect(page.locator(".react-flow__node")).toHaveCount(cards);
  expect(storedAlias()).toBe("Klient");

  // the browser's Back closes it; Forward opens it again on the same topic; Back to work closes it
  await page.getByTestId("button-help").click();
  await topic(page, "keys").click();
  await page.goBack();
  await expect(help(page)).toHaveCount(0);
  await expect(page.getByTestId("input-entity-name")).toHaveValue("Customer");
  expect(await view(page)).toBe(before);
  await page.goForward();
  await expect(help(page)).toHaveAttribute("data-topic", "keys");
  await page.getByTestId("button-help-back").click();
  await expect(help(page)).toHaveCount(0);
  await expect(page.getByTestId("input-entity-name")).toHaveValue("Customer");
  expect(await view(page)).toBe(before);

  // and Undo still undoes the write made before
  await page.getByTestId("button-undo").click();
  await expect.poll(storedAlias).toBeNull();
});

test("S48-03: Help and examples in the workspace menu, also on a home page", async ({ page }) => {
  await signInAs(page, "Kasia Zielińska");
  await page.goto(`/w/${RETAIL}`);
  await page.getByTestId("switcher-workspace").click();
  await page.getByTestId("menu-item-help").click();
  await expect(help(page)).toHaveAttribute("data-topic", "a_orgs");
  await page.getByTestId("button-help-close").click();
  await expect(help(page)).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`/w/${RETAIL}$`));
});

test("S48-04: Open in example opens the topic's place in the example window, reused; the toast; inside the example it loads there", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto("/");
  await page.getByTestId("button-help").click();
  await topic(page, "direct").click();
  const [popup] = await Promise.all([page.waitForEvent("popup"), page.getByTestId("button-help-open-in-example").click()]);
  await expect(page.getByTestId("toast").filter({ hasText: OPENED })).toBeVisible();
  await expect(popup).toHaveURL(new RegExp(`${exampleCanvasUrl("Learn: D Mappings", "Topic: Direct copy")}`));
  await expect(popup.getByTestId("text-approved-by")).toHaveText("Approved by Sam Reviewer · 2026-12-08");
  expect(await popup.evaluate(() => document.querySelector("[data-testid=panel-inspector]")?.textContent ?? "")).toContain("CUSTOMER.EMAIL");
  // the help stays open here; a module's place (fix/help-1-content: InfoCube's is its project's home), in the same window
  await expect(help(page)).toBeVisible();
  await topic(page, "m_infocube").click();
  await page.getByTestId("button-help-open-in-example").click();
  await expect(popup).toHaveURL(new RegExp(`${helpPlace(helpTopic("m_infocube")).href}$`));
  // the model checks' topic: Topic: Unknown member, where Bike.serial_number's feed check shows (slice 53, D-H4)
  await topic(page, "a_show").click();
  await page.getByTestId("button-help-open-in-example").click();
  await expect(popup).toHaveURL(new RegExp(`${exampleCanvasUrl("Learn: G InfoCube", "Topic: Unknown member")}$`));
  await expect(popup.getByTestId("mark-example")).toBeVisible();
  expect(page.context().pages()).toHaveLength(2);

  // inside the example: Help works, its example box is not offered, and Open in example loads the place there. The window
  // has just loaded a page: a click before hydration is lost (fix/help-1-content's closing run), so wait for it, and for
  // the help itself before asking what it does not show
  await hydrated(popup);
  await popup.getByTestId("button-help").click();
  await expect(help(popup)).toBeVisible();
  await expect(popup.getByTestId("help-example-box")).toHaveCount(0);
  await topic(popup, "calc").click();
  await popup.getByTestId("button-help-open-in-example").click();
  await expect(popup).toHaveURL(new RegExp(exampleCanvasUrl("Learn: C The logical model", "Topic: Calculated attribute")));
  await expect(popup.getByTestId("input-attribute-name")).toHaveValue("duration_min");
  await expect(help(popup)).toHaveCount(0);
  expect(page.context().pages()).toHaveLength(2);
});
