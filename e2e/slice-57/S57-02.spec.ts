// S57-02: each of chapter H's topics opens its own place in the example's window (D-S6): the Documentation tab, a
// document's pages, its editor, or its editor with a section selected by `?section=` (D-T3), which the editor takes out of
// the address, so a reload does not select it again.

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { helpPlace } from "../../src/data/example/places";
import { helpTopic } from "../../src/domain/help/topics";
import { test, expect, type Page } from "./fixtures";
import { help, openInExample } from "../slice-50/helpers";
import { DOCUMENTS, re, selectedSection, topicIn } from "./helpers";

/** What each topic's place shows: its page and, in an editor, the section selected (null: Document). */
const SHOWN: Record<string, { page: "tab" | "pages" | "editor"; doc?: string; section?: string | null }> = {
  h_documents: { page: "tab" },
  h_sections: { page: "editor", doc: DOCUMENTS.s2t, section: "s2t" },
  h_figures: { page: "editor", doc: DOCUMENTS.s2t, section: "diagrams" },
  h_language: { page: "pages", doc: DOCUMENTS.signoff },
  h_print: { page: "pages", doc: DOCUMENTS.s2t },
  h_markdown: { page: "editor", doc: DOCUMENTS.dictionary, section: null },
  h_baseline_docs: { page: "editor", doc: DOCUMENTS.signoff, section: "changes" },
};

test("S57-02: Open in example goes to each H topic's own place; a section selected once", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  let popup: Page | null = null;
  for (const [id, shown] of Object.entries(SHOWN)) {
    await topicIn(page, "H", id).click();
    await expect(help(page)).toHaveAttribute("data-topic", id);
    await expect(page.getByTestId("help-open-note")).toHaveText(new RegExp(re(helpPlace(helpTopic(id)).where)));
    popup = await openInExample(page, popup);
    if (shown.page === "tab") {
      await expect(popup.getByTestId("tab-body-docs"), id).toBeVisible();
      continue;
    }
    if (shown.page === "pages") {
      await expect(popup.getByTestId("page-document-view"), id).toBeVisible();
      await expect(popup.getByTestId("text-document-name"), id).toHaveText(shown.doc!);
      continue;
    }
    await expect(popup.getByTestId("page-document-editor"), id).toBeVisible();
    await expect(popup.getByTestId("input-document-name"), id).toHaveValue(shown.doc!);
    if (shown.section) {
      await expect(selectedSection(popup), id).toHaveAttribute("data-section", shown.section);
      // the parameter is taken out of the address once read
      await expect(popup, id).not.toHaveURL(/section=/);
    } else await expect(selectedSection(popup), id).toHaveCount(0);
  }

  // a reload of the editor opened by H7's place selects nothing again (the address no longer asks for it)
  await popup!.reload();
  await expect(popup!.getByTestId("page-document-editor")).toBeVisible();
  await expect(popup!.getByTestId("editor-section").first()).toBeVisible();
  await expect(selectedSection(popup!)).toHaveCount(0);
});
