// S61-05 (slice 61, AC-6; D-S9): the guide «Export the model» in chapter A after «Show on canvas and model checks», its
// "?" by the dialog's title with «See example →», which closes the dialog and opens the guide; the portfolio's line.
// AC-7's bench is `scripts/bench-model-export.ts` (the laptop) and `e2e/slice-29/S61-measure.spec.ts` (dev's preview);
// the full run is the closing's.

import { HELP_TOPICS } from "../../src/domain/help/topics";
import { help, openTopic } from "../slice-50/helpers";
import { expect, test } from "./fixtures";
import { exportDialog, openExport, signInAs } from "./helpers";

test.use({ seed: "full" });

test("S61-05: the guide, its \"?\" by the dialog's title, and the portfolio's line", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const dialog = await openExport(page);

  // the "?" by the title: the guide's sentence; See example → closes the dialog and opens the guide
  const t = HELP_TOPICS.find((x) => x.id === "a_export")!;
  await dialog.getByTestId("button-help-term").click();
  const popover = page.getByTestId("popover-help-term");
  await expect(popover.getByTestId("help-term-topic")).toHaveAttribute("data-topic", "a_export");
  await expect(popover).toContainText(t.short);
  await popover.getByTestId("button-help-term-see").click();
  await expect(help(page)).toHaveAttribute("data-topic", "a_export");
  await expect(exportDialog(page)).toHaveCount(0);

  // the guide: chapter A, after Show on canvas and model checks and, since slice 66, Not finished yet
  const a = page.locator("[data-testid=help-chapter][data-chapter=A] [data-testid=help-topic]");
  await expect(a.nth(6)).toHaveText(/^Export the model/);
  await expect(a.nth(4)).toHaveText(/^Show on canvas and model checks/);
  await openTopic(page, "a_export");
  await expect(page.getByTestId("help-where")).toHaveText("A. Getting started · Export the model");
  await expect(page.getByTestId("help-short")).toHaveText(t.short);
  await expect(page.getByTestId("help-walk-step")).toHaveCount(4);

  // the portfolio: live in InfoMapper's Today, gone from its Next
  await page.goto("/infolabs");
  const infomapper = page.getByTestId("column-portfolio-infomapper");
  await expect(infomapper.getByTestId("list-portfolio-today")).toContainText("The whole model as one YAML or JSON file, for AI agents, git and dbt");
  await expect(infomapper.getByTestId("list-portfolio-next")).not.toContainText("Export as YAML");
});
