// S48-01 (step 4a; AC-1): the "?" next to a term. In every panel that shows a registered label (logical and InfoCube),
// for every role, in the example too: a click shows each linked topic's title, its one-sentence definition and "See
// example →", which opens that topic's help page; Esc or a click elsewhere closes it, Esc reaches nothing else; it writes
// nothing (the selection and Undo stay as they were).

import { readFileSync } from "node:fs";
import { canvasUrl, RETAIL } from "../slice-01a/helpers";
import { signInAs } from "../slice-00/helpers";
import { seedId } from "../../src/data/local/seed-model";
import { helpPlace } from "../../src/data/example/places";
import { HELP_TERMS, type HelpTermKey } from "../../src/domain/help/terms";
import { helpTopic } from "../../src/domain/help/topics";
import { E2E_DB } from "../config";
import { test, expect, type Page } from "./fixtures";
import { fileHash } from "./helpers";

const term = (page: Page, key: HelpTermKey) => page.getByTestId("panel-inspector").locator(`[data-testid="button-help-term"][data-term="${key}"]`);
const popover = (page: Page) => page.getByTestId("popover-help-term");
const shownTerms = (page: Page) =>
  page.getByTestId("panel-inspector").locator('[data-testid="button-help-term"]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.term));

/** Each term topic's place in the example and the "?" its panel shows there. */
const PLACES: readonly [topic: string, terms: readonly HelpTermKey[]][] = [
  ["direct", ["carried"]],
  ["transform", ["carried"]],
  // slice 53 (D-H10): InfoCube's panel draws its own key
  ["inputs", ["readsFrom", "cubeCarried"]],
  ["calc", ["flags", "calculatedFrom"]],
  ["keys", ["copiedFrom", "flags"]],
  // slice 53 (D-H10): InfoCube's dimensional mapping panel's own "How the value is carried", in D-G1's order
  ["g_lookups", ["readsFrom", "cubeCarried"]],
  // slice 53 (D-G7): a fact's Factless fact and Aggregate of
  ["fact", ["factType", "factless", "aggregateOf", "grain"]],
  ["measures", ["flags", "measure", "additivity"]],
  // slice 53 (D-G7): a dimension's Kind
  ["scd", ["dimKind", "history", "unknownMember"]],
  ["roles", ["roleOf", "roleOf"]],
  // slice 51 (D-C6): a relationship to itself's ends
  ["c_self", ["roleAtEnd", "roleAtEnd"]],
  // slice 52 (D-D3): the logical mapping panel's Inputs and Status
  ["d_statuses", ["mappingInputs", "carried", "mappingStatus"]],
  ["unknown", ["history", "unknownMember"]],
  // slice 55 (D-R5): a requirement's Kind, Part of and Coverage; an element's Requirements section
  ["e_kinds", ["requirementKind", "partOf", "coverage"]],
  ["e_linking", ["flags", "requirements"]],
  // slice 56 (D-F5): a frame's Stands for, a note's Attached to, an element's Labels
  ["f_frames", ["standsFor"]],
  ["f_notes", ["attachedTo"]],
  ["f_labels", ["flags", "labels"]],
];

const CUSTOMER = seedId(RETAIL, "entity:customer");
const storedAlias = () => (JSON.parse(readFileSync(E2E_DB, "utf8")) as { entity: { id: string; alias: string | null }[] }).entity.find((e) => e.id === CUSTOMER)!.alias;

for (const person of ["Łukasz", "Kasia Zielińska", "Marek Lis"] as const) {
  test(`S48-01: the "?" next to every registered label of the example's panels, as ${person}`, async ({ page }) => {
    await signInAs(page, person);
    const before = fileHash();
    for (const [topic, terms] of PLACES) {
      await page.goto(helpPlace(helpTopic(topic)).href);
      await expect(term(page, terms[0]!).first()).toBeVisible();
      const shown = await shownTerms(page);
      for (const t of terms) expect(shown, topic).toContain(t);
      expect(shown.filter((t) => t === "roleOf").length, topic).toBe(terms.filter((t) => t === "roleOf").length);
    }
    // Unknown member's place, found by its topic (slice 53: the places' order does not matter): its "?" opens its topic's
    // title, definition and See example →
    await page.goto(helpPlace(helpTopic("unknown")).href);
    await term(page, "unknownMember").click();
    const topics = popover(page).getByTestId("help-term-topic");
    await expect(topics).toHaveCount(1);
    await expect(topics).toContainText("Unknown member");
    await expect(topics).toContainText(helpTopic("unknown").short);
    await popover(page).getByTestId("button-help-term-see").click();
    await expect(popover(page)).toHaveCount(0);
    await expect(page.getByTestId("help-page")).toHaveAttribute("data-topic", "unknown");
    expect(fileHash()).toBe(before);
  });
}

test('S48-01: a mapping\'s "?" lists both its topics; Esc closes it and nothing else; Ctrl+Z still undoes the change before', async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(`${canvasUrl()}?entity=${CUSTOMER}`);
  const alias = page.getByTestId("input-entity-alias");
  await alias.fill("Klient");
  await alias.press("Tab");
  await expect.poll(storedAlias).toBe("Klient");

  // a mapping of the plain seed, selected through the Sources' arrival
  const db = JSON.parse(readFileSync(E2E_DB, "utf8")) as { mapping: { id: string; workspace_id: string; deleted_at: string | null }[] };
  const mapping = db.mapping.find((m) => m.workspace_id === RETAIL && !m.deleted_at)!;
  await page.goto(`${canvasUrl()}?map=${mapping.id}`);
  await expect(page.getByTestId("panel-inspector")).toContainText("How the value is carried");
  const before = fileHash();
  await term(page, "carried").click();
  await expect(popover(page).getByTestId("help-term-topic")).toHaveText([
    `Direct copy${helpTopic("direct").short}${"See example →"}`,
    `Transformation${helpTopic("transform").short}${"See example →"}`,
  ]);
  await expect(term(page, "carried")).toHaveAttribute("title", "What is Direct copy / Transformation? Example and help page");
  await page.keyboard.press("Escape");
  await expect(popover(page)).toHaveCount(0);
  // Esc reached nothing else: the mapping is still selected, the help is not open
  await expect(page.getByTestId("panel-inspector")).toContainText("How the value is carried");
  await expect(page.getByTestId("help-page")).toHaveCount(0);

  // a click elsewhere closes it too
  await term(page, "carried").click();
  await expect(popover(page)).toBeVisible();
  await page.getByTestId("panel-inspector").getByText("How the value is carried").click();
  await expect(popover(page)).toHaveCount(0);
  expect(fileHash()).toBe(before);

  // Undo takes back the alias written before the "?" was opened
  await page.keyboard.press("Control+z");
  await expect.poll(storedAlias).toBeNull();
});

test('S48-01: "Copied from" on a foreign key\'s copy and the Unknown member toggle\'s "?" open their topics', async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto(helpPlace(helpTopic("keys")).href);
  const note = page.getByTestId("note-copied-from");
  await expect(note).toContainText("Copied from Bike Model.model_code");
  await note.locator('[data-term="copiedFrom"]').click();
  await expect(popover(page).getByTestId("help-term-topic")).toHaveAttribute("data-topic", "keys");
  await popover(page).getByTestId("button-help-term-see").click();
  await expect(page.getByTestId("help-page")).toHaveAttribute("data-topic", "keys");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("help-page")).toHaveCount(0);

  await page.goto(helpPlace(helpTopic("scd")).href);
  const toggle = page.getByTestId("flag-cube-unknown");
  await expect(term(page, "unknownMember")).toBeVisible();
  // right after the toggle: the toggle's group, then the "?", on one line
  const next = await toggle.evaluate((el) => (el.nextElementSibling as HTMLElement | null)?.dataset.term);
  expect(next).toBe("unknownMember");
  const [a, b] = await Promise.all([toggle.getByRole("button").boundingBox(), term(page, "unknownMember").boundingBox()]);
  expect(Math.abs(a!.y + a!.height / 2 - (b!.y + b!.height / 2))).toBeLessThan(2);
  expect(b!.x).toBeGreaterThan(a!.x + a!.width);
});

test("S48-01: the registry's labels as the panels draw them", async () => {
  // a sanity check of the spec's places against the registry: every key is shown at some place
  // slice 57 (D-T5): InfoDocumenter's editor's three are shown by S57-03, in the editor, not in the canvas's details panel
  // slice 58 (D-T3): InfoCatalog's drawer's three are shown by S58-03, in the catalog
  // slice 59 (D-T3): the People table's and Settings' two are shown by S59-03, on the workspace home
  // slice 61 (D-S9): the model export dialog's title is shown by S61-05, in the dialog
  // slice 62 (AC-7): the model import dialog's title is shown by S62-05, in the dialog
  // slice 63 (N10): the conventions tab's box «Naming rules» is shown by S63-06, on the workspace home
  // slice 64 (D-T12): «Add context…»'s dialog title is shown by S64-06, in the dialog
  const EDITOR_TERMS: readonly HelpTermKey[] = ["modelState", "mappingsIncluded", "docLanguage", "lineage", "responsibility", "completeness", "personRole", "workspaceLanguage", "modelExport", "modelImport", "namingRules", "addContext", "accessTokens", "agentAccess", "unfinished", "askAgent", "providerKey"]; // slice 65: two in S65-04; slice 66: one in S66-04; slice 70: the last two in S70-08, in the chat's window
  const keys = new Set([...PLACES.flatMap(([, t]) => t), ...EDITOR_TERMS]);
  expect([...keys].sort()).toEqual((Object.keys(HELP_TERMS) as HelpTermKey[]).sort());
});
