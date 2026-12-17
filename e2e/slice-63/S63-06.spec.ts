// S63-06, AC-7 (D-107's rule, a note under D-106): the model export dialog's refusal is drawn inside the dialog, never
// only as a toast under it; the next choice clears it. (AC-8's help, example and portfolio come in step 4.)

import { openExport } from "../slice-61/helpers";
import { expect, test } from "./fixtures";
import { signInAs } from "./helpers";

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
