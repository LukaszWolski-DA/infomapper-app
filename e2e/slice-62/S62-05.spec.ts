// S62-05 (slice 62, AC-7 and AC-8): the guide «Import a model from a file» last in chapter C, its "?" by the dialog's
// title with «See example →», which closes the dialog and opens the guide; the portfolio's line in InfoMapper's Today and
// the "What comes next" card «Re-import a changed file» (D-S15); the example's window has no «Import model…». AC-8's bench
// is `scripts/bench-model-import.ts` (the laptop); the full run is the closing's.

import { HELP_TOPICS } from "../../src/domain/help/topics";
import { help, openTopic } from "../slice-50/helpers";
import { learnC } from "../slice-51/helpers";
import { expect, test } from "./fixtures";
import { dialog, importButton, openModelImport, signInAs } from "./helpers";

test("S62-05: the guide, its \"?\" by the dialog's title, the portfolio, the example without the button", async ({ page }) => {
  const d = await openModelImport(page);

  // the "?" by the title: the guide's sentence; See example → closes the dialog and opens the guide
  const t = HELP_TOPICS.find((x) => x.id === "c_import_model")!;
  await d.getByTestId("button-help-term").click();
  const popover = page.getByTestId("popover-help-term");
  await expect(popover.getByTestId("help-term-topic")).toHaveAttribute("data-topic", "c_import_model");
  await expect(popover).toContainText(t.short);
  await popover.getByTestId("button-help-term-see").click();
  await expect(help(page)).toHaveAttribute("data-topic", "c_import_model");
  await expect(dialog(page)).toHaveCount(0);

  // the guide: chapter C's last
  const c = page.locator("[data-testid=help-chapter][data-chapter=C] [data-testid=help-topic]");
  await expect(c.last()).toHaveText(/^Import a model from a file/);
  await openTopic(page, "c_import_model");
  await expect(page.getByTestId("help-where")).toHaveText("C. The logical model · Import a model from a file");
  await expect(page.getByTestId("help-walk-step")).toHaveCount(3);

  // the portfolio: live in InfoMapper's Today, gone from its Next; the card that took its place
  await page.goto("/infolabs");
  const infomapper = page.getByTestId("column-portfolio-infomapper");
  await expect(infomapper.getByTestId("list-portfolio-today")).toContainText("Import a logical model from YAML or JSON");
  await expect(infomapper.getByTestId("list-portfolio-next")).not.toContainText("Import a model");

  // the example is read-only: its Model tab has no «Import model…»
  await signInAs(page, "Łukasz");
  await page.goto(learnC("Concepts"));
  await page.getByTestId("tab-model").click();
  await expect(page.getByTestId("tree-concept").first()).toBeVisible();
  await expect(importButton(page)).toHaveCount(0);
});
