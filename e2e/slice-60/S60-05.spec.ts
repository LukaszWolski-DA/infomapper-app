// S60-05 (AC-6; D-S10): the help's guide «A canvas in a new window», last in chapter F, opens the example's overview in
// the example's own window, whose tabs have no menu; the portfolio's line is live. AC-7 (the full run, one window as
// today) is the closing's full run.

import { HELP_TOPICS } from "../../src/domain/help/topics";
import { help, openInExample, openTopic } from "../slice-50/helpers";
import { expect, test } from "./fixtures";
import { canvasUrl, signInAs } from "./helpers";

test("S60-05: the guide, its place in the example's own window, and the portfolio's line", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  const f = page.locator("[data-testid=help-chapter][data-chapter=F] [data-testid=help-topic]");
  // slice 64 (D-T12): «Add context to a canvas» after it, last
  await expect(f.nth(-2)).toHaveText(/^A canvas in a new window/);

  const t = HELP_TOPICS.find((x) => x.id === "f_window")!;
  await openTopic(page, "f_window");
  await expect(page.getByTestId("help-where")).toHaveText("F. The canvas and the working layer · A canvas in a new window");
  await expect(page.getByTestId("help-short")).toHaveText(t.short);
  await expect(page.getByTestId("help-article")).toContainText("Open in a new window");
  await expect(page.getByTestId("help-walk-step")).toHaveCount(2);
  await expect(page.getByTestId("help-article")).toContainText("the example already is a window of its own");
  await expect(page.getByTestId("help-figure")).toHaveCount(0);

  // its place: the example's overview, in the example's window; its tabs have no menu
  const popup = await openInExample(page, null);
  await expect(popup.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expect(popup.getByTestId("tab-canvas").first()).toBeVisible();
  await expect(popup.getByTestId("button-canvas-menu")).toHaveCount(0);
  await expect(popup).toHaveTitle(/ · InfoMapper$/);

  // the portfolio: live in InfoMapper's Today
  await page.goto("/infolabs");
  const infomapper = page.getByTestId("column-portfolio-infomapper");
  await expect(infomapper.getByTestId("list-portfolio-today")).toContainText("A canvas in its own window, for a second screen");
  await expect(infomapper.getByTestId("list-portfolio-next")).not.toContainText("A canvas in its own window");
});
