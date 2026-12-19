// S64-06 (AC-9, D-T12): the guide «Add context to a canvas» from the "?" by the dialog's title, last in chapter F; the
// sentence on hiding canvases in «Projects and canvases» and on a hidden canvas in «Show on canvas and model checks»; the
// portfolio's line in InfoMapper's Today. The topics' texts and places are `tests/help-topics.test.ts`'s.

import { HELP_TOPICS } from "../../src/domain/help/topics";
import { help, openTopic } from "../slice-50/helpers";
import { expect, test } from "./fixtures";
import { openCanvas, signInAs } from "../slice-01a/helpers";
import { hydrated } from "../slice-09/helpers";
import { cardMenu, CO_ID, contextDialog, inOm } from "./helpers";

test.use({ seed: "full" });

test("S64-06: the guide from the dialog's \"?\", last in chapter F; the two sentences; the portfolio's line", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, inOm(CO_ID), { x: 20, y: 20, zoom: 0.5 });
  await hydrated(page);
  await (await cardMenu(page, "Customer")).getByTestId("toolbox-add-context").click();
  const t = HELP_TOPICS.find((x) => x.id === "f_context")!;
  await contextDialog(page).getByTestId("button-help-term").click();
  const popover = page.getByTestId("popover-help-term");
  await expect(popover.getByTestId("help-term-topic")).toHaveAttribute("data-topic", "f_context");
  await expect(popover).toContainText(t.short);
  await popover.getByTestId("button-help-term-see").click();
  await expect(help(page)).toHaveAttribute("data-topic", "f_context");
  // the dialog closed when the help opened (a modal dialog would keep the help from being clicked)
  await expect(contextDialog(page)).toHaveCount(0);
  const f = await page.locator("[data-testid=help-chapter][data-chapter=F] [data-testid=help-topic]").allTextContents();
  expect(f.at(-1)).toMatch(/^Add context to a canvas/);
  await openTopic(page, "f_context");
  await expect(page.getByTestId("help-where")).toHaveText("F. The canvas and the working layer · Add context to a canvas");
  await expect(page.getByTestId("help-walk-step")).toHaveCount(t.walk.length);
  await openTopic(page, "a_projects");
  await expect(page.getByTestId("help-article")).toContainText("keeps a canvas out of your own tabs in this project");
  await openTopic(page, "a_show");
  await expect(page.getByTestId("help-article")).toContainText("A canvas you hid from your tabs is chosen last");

  await page.goto("/infolabs");
  await expect(page.getByTestId("column-portfolio-infomapper").getByTestId("list-portfolio-today")).toContainText(
    "Add context to a canvas: an object's sources, targets and requirements in one step; hide canvases from your tabs",
  );
});
