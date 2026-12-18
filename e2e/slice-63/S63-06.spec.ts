// S63-06, AC-7 (D-107's rule, a note under D-106): the model export dialog's refusal is drawn inside the dialog, never
// only as a toast under it; the next choice clears it. AC-8: the help's guide, its "?" and the portfolio.

import { HELP_TOPICS } from "../../src/domain/help/topics";
import { help, openTopic } from "../slice-50/helpers";
import { openExport } from "../slice-61/helpers";
import { expect, test } from "./fixtures";
import { conventionsUrl, hydrated, rulesBox, signInAs } from "./helpers";

test("S63-06: the export's refusal shows inside the dialog, with no toast", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const d = await openExport(page);
  await page.route("**/model-export?**", (route) => route.fulfill({ status: 500, body: "" }));
  await d.getByTestId("button-model-download").click();
  await expect(d.getByTestId("model-export-refusal")).toHaveText("The export did not work. Try again.");
  await expect(d.getByTestId("model-export-refusal")).toHaveAttribute("role", "alert");
  await expect(page.locator('[data-testid="toast"][data-visible="true"]')).toHaveCount(0);
  // a new try clears it first; still refused, still inside
  await d.getByTestId("button-model-schema").click();
  await expect(d.getByTestId("model-export-refusal")).toHaveText("The export did not work. Try again.");
  await expect(d).toBeVisible();
});

// AC-8 (N10, D-S8): the guide «Naming rules» in chapter C, after «Metadata conventions», its "?" by the box's title; the
// portfolio's line in InfoMapper's Today. The example's preset and its names are `tests/example-seed.test.ts`'s and
// `tests/help-topics.test.ts`'s.
test("S63-06: the guide «Naming rules» from its \"?\", in chapter C; the portfolio's line", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(conventionsUrl());
  await hydrated(page);
  const t = HELP_TOPICS.find((x) => x.id === "c_naming")!;
  await rulesBox(page).getByTestId("button-help-term").click();
  const popover = page.getByTestId("popover-help-term");
  await expect(popover.getByTestId("help-term-topic")).toHaveAttribute("data-topic", "c_naming");
  await expect(popover).toContainText(t.short);
  await popover.getByTestId("button-help-term-see").click();
  await expect(help(page)).toHaveAttribute("data-topic", "c_naming");
  const c = page.locator("[data-testid=help-chapter][data-chapter=C] [data-testid=help-topic]");
  const titles = await c.allTextContents();
  const at = titles.findIndex((x) => x.startsWith("Naming rules"));
  expect(titles[at - 1]).toMatch(/^Metadata conventions/);
  await openTopic(page, "c_naming");
  await expect(page.getByTestId("help-where")).toHaveText("C. The logical model · Naming rules");
  await expect(page.getByTestId("help-walk-step")).toHaveCount(t.walk.length);
  // «The panels and the object browser»: the sentence on Ctrl+click
  await openTopic(page, "a_panels");
  await expect(page.getByTestId("help-article")).toContainText("Shift+click or Ctrl+click (Cmd+click on a Mac)");

  await page.goto("/infolabs");
  await expect(page.getByTestId("column-portfolio-infomapper").getByTestId("list-portfolio-today")).toContainText("Naming rules the app checks, with “Rename to …”");
});
