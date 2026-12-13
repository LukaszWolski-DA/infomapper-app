// S57-03: the example shows three shared documents read-only (D-V3): the dictionary (Stage 1 sign-off, English), the
// specification (the live model, «DRAFT · live model», drafts marked, a turned figure) and the sign-off package
// (Hand-over to developers, Polish, its changes since Stage 1 sign-off: three added and six changed); the three new "?" open
// their topics (D-T5); nothing is written (S57-05).

import { signInAs } from "../slice-00/helpers";
import { laidOut, marginContent } from "../slice-25/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE, fileHash } from "../slice-48/helpers";
import { DOCUMENTS, editorUrl, pagesUrl } from "./helpers";

test("S57-03: the Documentation tab's three documents, each row with its own language", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const before = fileHash();
  await page.goto(`/w/${EXAMPLE.workspace}?tab=docs`);
  const rows = page.getByTestId("list-shared-documents").getByTestId("row-document");
  await expect(rows).toHaveCount(3);
  await expect(rows.getByTestId("link-document-name")).toHaveText([DOCUMENTS.dictionary, DOCUMENTS.signoff, DOCUMENTS.s2t]);
  const meta = (name: string) => rows.filter({ hasText: name }).getByTestId("text-document-meta");
  await expect(meta(DOCUMENTS.dictionary)).toContainText("Business · from baseline “Stage 1 sign-off” · 8 sections · English · A4 portrait · by Alex Modeller");
  await expect(meta(DOCUMENTS.signoff)).toContainText("Client · from baseline “Hand-over to developers” · 13 sections · Polski · A4 portrait · by Alex Modeller");
  await expect(meta(DOCUMENTS.s2t)).toContainText("ETL developers · live model · 6 sections · English · A4 portrait · by Alex Modeller");
  await expect(page.getByTestId("button-new-document")).toHaveCount(0);
  expect(fileHash()).toBe(before);
});

test("S57-03: the specification's pages: DRAFT · live model, the Drafts marked; the sign-off package in Polish with its nine changes", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const before = fileHash();
  await page.goto(pagesUrl(DOCUMENTS.s2t));
  await laidOut(page);
  await expect.poll(() => marginContent(page, 1, "top-center")).toContain("DRAFT · live model");
  const host = page.getByTestId("document-host");
  await expect(host).toContainText("STATION_STATUS");
  await expect(host).toContainText("Draft");

  await page.goto(pagesUrl(DOCUMENTS.signoff));
  await laidOut(page);
  await expect(host).toContainText("Spis treści");
  await expect(host).toContainText("Baseline „Hand-over to developers” z dnia");
  await expect(host).toContainText("Słownik danych");
  await expect(host).toContainText("Zmiany od “Stage 1 sign-off”");
  await expect(host).toContainText("Dodane (3)");
  await expect(host).toContainText("Zmienione (6)");
  await expect(host).toContainText("A person with an account in the booking app.");
  expect(fileHash()).toBe(before);
});

test("S57-03: the three new \"?\" in the editor open their topics", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const before = fileHash();
  const term = (key: string) => page.locator(`[data-testid="button-help-term"][data-term="${key}"]`);
  const seeTopic = async (key: string, topic: string) => {
    await term(key).click();
    await page.getByTestId("popover-help-term").getByTestId("button-help-term-see").click();
    await expect(page.getByTestId("help-page")).toHaveAttribute("data-topic", topic);
    await page.getByTestId("button-help-close").click();
  };
  await page.goto(editorUrl(DOCUMENTS.signoff));
  await expect(page.getByTestId("badge-read-only")).toBeVisible();
  await seeTopic("modelState", "h_baseline_docs");
  await seeTopic("mappingsIncluded", "h_documents");
  await seeTopic("docLanguage", "h_language");
  expect(fileHash()).toBe(before);
});
