// S43-03 (slice 43, K1 a, K2 a): InfoDocumenter. A concept's definition under its name in the Model overview's concept
// list and under its heading in the data dictionary (grouped by concept), as plain text paragraphs; nothing for a concept
// without one. Model readiness's first check, "Concepts without a definition" (Polish and German too). A recipe saved
// before the check reads it ticked where "Entities without a definition" is, until its options are saved again; unticked,
// it stays unticked. A document from a baseline prints the definitions that baseline holds: the demo's "Stage 1 sign-off"
// was taken before Customer's definition was written, so it holds none. The Markdown carries the same text.

import fs from "node:fs";
import { expect, test } from "./fixtures";
import { signInAs } from "./helpers";
import { formUrl, openEditor, rowOfType, sectionText, setSections, storedDocument } from "../slice-34/helpers";
import { markdownDialog, openMarkdown } from "../slice-34/helpers";
import { changeDocument, DEMO_BASELINE, documentFromBaseline, exactPages, expectVersion } from "../slice-36/helpers";
import { DEMO_DOCUMENT_NAMES } from "../../src/modules/infodocumenter/data/demo";
import { READINESS_CHECKS } from "../../src/modules/infodocumenter/domain/sections";

test.use({ seed: "full" });

const P1 = "Everyone we sell to: people and organisations with an account, their contact data and their addresses.";
const P2 = "A prospect without an order is a Customer too.";
const NAME = DEMO_DOCUMENT_NAMES.shared;
const OLD_CHECKS = READINESS_CHECKS.filter((c) => c !== "conceptDefinitions");

test("S43-03: a live document's Overview and dictionary print Customer's definition; readiness lists the concepts without one; Markdown carries it", async ({ page }) => {
  await setSections(NAME, [{ type: "overview" }, { type: "dict" }, { type: "ready" }]);
  const doc = (await storedDocument(NAME))!;
  await signInAs(page, "Łukasz");
  await openEditor(page, formUrl(doc.id));
  await exactPages(page);

  const overview = await sectionText(page, "Model overview");
  expect(overview).toContain(P1);
  expect(overview).toContain(P2);
  // plain text (K1 a): the bold of "people and organisations" is not printed bold
  const def = page.locator('[data-testid="document-host"] .dcondef');
  await expect(def).toHaveCount(1);
  await expect(def.locator("b, strong")).toHaveCount(0);

  const dictionary = await sectionText(page, "Data dictionary");
  expect(dictionary).toContain(`Customer${P1}${P2}`); // right under the concept's heading
  expect(dictionary.split(P1)).toHaveLength(2); // once, under Customer only

  const readiness = await sectionText(page, "Model readiness");
  // the first row of the checks' table, before the entity check
  expect(readiness).toMatch(/CheckResultConcepts without a definition\d+Entities without a definition/);
  const list = readiness.slice(readiness.indexOf("Concepts without a definition ("));
  expect(list).toMatch(/^Concepts without a definition \(\d+\)SalesProduct/);
  expect(list.split("Entities without a definition")[0]).not.toContain("Customer");

  const markdown = await openMarkdown(page);
  expect(markdown).toContain(`\n\n  ${P1}\n\n  ${P2}`); // the overview's concept item
  expect(markdown).toMatch(new RegExp(`#+ Customer\\n\\n${P1.replace(/[.:]/g, "\\$&")}\\n\\n${P2.replace(/[.]/g, "\\$&")}\\n`));
  expect(markdown).toContain("| Concepts without a definition |");
  const [file] = await Promise.all([page.waitForEvent("download"), markdownDialog(page).getByTestId("button-markdown-download").click()]);
  expect(fs.readFileSync((await file.path())!, "utf8")).toBe(markdown);
});

test("S43-03: a recipe saved before the check reads it ticked; unticked, it stays unticked after reopening", async ({ page }) => {
  await setSections(NAME, [{ type: "ready" }]);
  const doc = (await storedDocument(NAME))!;
  // the readiness options as slice 42 saved them: no new check, no marker
  await changeDocument(doc.id, (d) => {
    d.sections[0]!.options = { checks: [...OLD_CHECKS], list: true, max: 10 };
  });
  await signInAs(page, "Łukasz");
  await openEditor(page, formUrl(doc.id));
  await exactPages(page);
  expect(await sectionText(page, "Model readiness")).toContain("Concepts without a definition");
  // nothing was rewritten by the read
  expect((await storedDocument(NAME))!.sections[0]!.options).not.toHaveProperty("checksVersion");

  await rowOfType(page, "ready").click();
  const box = page.getByTestId("checks-ready-checks-conceptDefinitions");
  await expect(box).toBeChecked();
  await expect(page.getByTestId("checks-ready-checks-entityDefinitions")).toBeChecked();
  const before = (await storedDocument(NAME))!.version;
  await box.uncheck();
  await expect.poll(async () => (await storedDocument(NAME))!.version).toBe(before + 1);
  await expectVersion(page, before + 1);
  const saved = (await storedDocument(NAME))!.sections[0]!.options;
  expect(saved).toMatchObject({ checks: OLD_CHECKS, checksVersion: 2 });

  await openEditor(page, formUrl(doc.id));
  await exactPages(page);
  await rowOfType(page, "ready").click();
  await expect(page.getByTestId("checks-ready-checks-conceptDefinitions")).not.toBeChecked();
  await expect(page.getByTestId("checks-ready-checks-entityDefinitions")).toBeChecked();
  expect(await sectionText(page, "Model readiness")).not.toContain("Concepts without a definition");
});

test("S43-03: the check's label in Polish and German", async ({ page }) => {
  await setSections(NAME, [{ type: "ready" }]);
  const doc = (await storedDocument(NAME))!;
  await signInAs(page, "Łukasz");
  for (const [language, heading, label] of [["pl", "Gotowość modelu", "Koncepty bez definicji"], ["de", "Modellreife", "Konzepte ohne Definition"]] as const) {
    await changeDocument(doc.id, (d) => {
      d.style = { ...d.style, language };
    });
    await openEditor(page, formUrl(doc.id));
    await exactPages(page);
    expect(await sectionText(page, heading)).toContain(label);
  }
});

test("S43-03: a document from the demo baseline prints no concept definition: the baseline was taken before Customer's", async ({ page }) => {
  const id = await documentFromBaseline(DEMO_BASELINE.id);
  await signInAs(page, "Łukasz");
  await openEditor(page, formUrl(id));
  await exactPages(page);
  const overview = await sectionText(page, "Model overview");
  expect(overview).toContain("Customer");
  expect(overview).not.toContain(P1);
  expect(await sectionText(page, "Data dictionary")).not.toContain(P1);
  await expect(page.locator('[data-testid="document-host"] .dcondef')).toHaveCount(0);
  // the baseline's Customer has no definition, so readiness lists it
  const readiness = await sectionText(page, "Model readiness");
  expect(readiness.slice(readiness.indexOf("Concepts without a definition ("))).toMatch(/^Concepts without a definition \(\d+\)Customer/);
});
