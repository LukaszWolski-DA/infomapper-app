import { expect, test } from "../slice-25/fixtures";
import { DEMO_DOCUMENT_NAMES, docRow, docsUrl, RETAIL, SEED_IDS, setWorkspace, signInAs, updateDocumentAs } from "../slice-25/helpers";

// fix/documentation-row-settings (slice 57, F1): each row of the Documentation tab names the document's own language
// (its style's, else the workspace's) and its paper and orientation, as the prototype's row does; until the fix every row
// said the workspace's language and a literal "A4".

const meta = (page: import("@playwright/test").Page, name: string) => docRow(page, name).getByTestId("text-document-meta");

test("the Documentation tab's rows: each document's own language, paper and orientation, the workspace's language only where the document has none", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(docsUrl());
  // the demo's documents follow the workspace's language (English) in the style's defaults
  for (const name of [DEMO_DOCUMENT_NAMES.shared, DEMO_DOCUMENT_NAMES.s2t]) await expect(meta(page, name)).toContainText("· English · A4 portrait ·");

  // one document set to Polish on A3 landscape, as its Style does
  await updateDocumentAs(SEED_IDS.userLukasz, DEMO_DOCUMENT_NAMES.shared, { style: { language: "pl", paper: "A3", orientation: "landscape" } });
  // the workspace's documentation language changed to German
  await setWorkspace(RETAIL, { doc_language: "de" });
  await page.goto(docsUrl());
  await expect(meta(page, DEMO_DOCUMENT_NAMES.shared)).toContainText("· Polski · A3 landscape ·");
  await expect(meta(page, DEMO_DOCUMENT_NAMES.shared)).not.toContainText("Deutsch");
  // a document without its own language follows the workspace's
  await expect(meta(page, DEMO_DOCUMENT_NAMES.s2t)).toContainText("· Deutsch · A4 portrait ·");
});
