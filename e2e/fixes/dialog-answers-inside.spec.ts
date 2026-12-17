// fix/dialog-answers-inside (Łukasz, 17 December 2026; slice 62's D-107 rule): while a modal dialog is open, its answers
// are drawn inside it, never only by a toast, which lies under the modal and is hidden from screen readers. The source
// import's refusal shows above the wizard's buttons; Copy's answer in an export dialog (InfoDocumenter's Markdown and
// InfoCatalog's exports share `ExportDialog`) shows beside its buttons, the copied line or the refusal.

import { expect, test } from "../slice-07a/fixtures";
import { openWizard, reviewFile, sample } from "../slice-07a/helpers";

const shownToast = (page: import("@playwright/test").Page) => page.locator('[data-testid="toast"][data-visible="true"]');

test("the source import's refusal is drawn inside the wizard, which stays open on the review", async ({ page }) => {
  await openWizard(page);
  await reviewFile(page, { existing: "CRM" }, "crm.csv", sample("crm_snapshot_2026-10-20.csv"));
  // the server refuses (any refusal but P8's stale review): the answer stays in the wizard
  await page.route("**/import", (route) =>
    route.request().method() === "POST" ? route.fulfill({ json: { ok: false, code: "forbidden", message: "Your role cannot import sources here." } }) : route.continue(),
  );
  await page.getByTestId("button-wizard-import").click();
  await expect(page.getByTestId("import-refusal")).toHaveText("Not imported. Your role cannot import sources here.");
  await expect(page.getByTestId("import-refusal")).toHaveAttribute("role", "alert");
  await expect(page.getByTestId("dialog-import")).toBeVisible();
  await expect(page.getByTestId("button-wizard-import")).toBeEnabled();
  await expect(shownToast(page)).toHaveCount(0);

  // a second try that goes through closes the wizard and toasts on the page
  await page.unroute("**/import");
  await page.getByTestId("button-wizard-import").click();
  await expect(page.getByTestId("dialog-import")).toHaveCount(0);
  await expect(shownToast(page)).toContainText("Imported into CRM: ");
});
