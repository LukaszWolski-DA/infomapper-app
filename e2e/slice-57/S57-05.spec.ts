// S57-05: nothing breaks and nothing is written: the example's documents open in the editor read-only, their Markdown is
// built at the click (the dictionary's front matter names its baseline, one Mermaid block for its one figure, F13), and the
// e2e data file is unchanged.

import { signInAs } from "../slice-00/helpers";
import { markdownText, mermaidBlocks, openMarkdown } from "../slice-34/helpers";
import { test, expect } from "./fixtures";
import { fileHash } from "../slice-48/helpers";
import { DOCUMENTS, editorUrl } from "./helpers";

test("S57-05: the dictionary's Markdown names Stage 1 sign-off and draws one figure; the three editors are read-only; nothing written", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const before = fileHash();
  for (const name of Object.values(DOCUMENTS)) {
    await page.goto(editorUrl(name));
    await expect(page.getByTestId("badge-read-only"), name).toBeVisible();
    await expect(page.getByTestId("banner-document-read-only"), name).toContainText("The help's example is the same for everyone and read-only");
  }
  await page.goto(editorUrl(DOCUMENTS.dictionary));
  await openMarkdown(page);
  await expect(page.getByTestId("text-markdown")).toContainText('baseline: "Stage 1 sign-off"');
  const md = await markdownText(page);
  expect(md).toContain('source: "baseline"');
  expect(md).toContain('baseline: "Stage 1 sign-off"');
  expect(mermaidBlocks(md)).toHaveLength(1);
  expect(fileHash()).toBe(before);
});
