// S43-01 (slice 43): writing a concept's definition. The concept's ⋯ menu in the Model tab has "Write a definition…" or
// "Edit definition…" between Rename and Delete concept for the workspace's Owners, Admins and Modelers; it opens the
// shared rich text dialog ("Concept definition", the concept's name, "Ctrl + Enter saves, Esc cancels", Cancel, Save). A
// save is one Undo step ("Change definition of {concept}") with its change event; an empty save clears it; a save after
// someone else's is refused and keeps the text with "Use this" and "Keep mine" (D-66). Reviewers, Readers and an archived
// workspace have no menu at all.

import { expect, test } from "./fixtures";
import {
  bankCanvasUrl,
  bankConcept,
  conceptHead,
  conceptMenuButton,
  conflictLine,
  expectToast,
  groupsOf,
  keepMine,
  newSession,
  openCanvas,
  openConceptMenu,
  openDefinition,
  otherValue,
  recordToasts,
  redoButton,
  rteDialog,
  rteEditor,
  rteSave,
  signInAs,
  STALE,
  storedConcept,
  undoButton,
  withFold,
} from "./helpers";

const NONE = (name: string) => `${name}: no definition yet. Write one from its ⋯ menu.`;

test("S43-01: an owner writes a definition from the menu: the dialog, one Undo step, Undo and Redo, an empty save clears it", async ({ page }) => {
  await recordToasts(page);
  await signInAs(page, "Łukasz");
  await openCanvas(page);
  const sales = await storedConcept("Sales");

  // the menu: the new item between Rename and Delete concept
  expect(await openConceptMenu(page, sales.id)).toEqual(["New entity in Sales", "Rename", "Write a definition…", "Delete concept…"]);
  await page.getByRole("menuitem", { name: "Write a definition…" }).click();
  const dialog = rteDialog(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId("text-rte-subtitle")).toHaveText("Concept definition");
  await expect(dialog.getByRole("heading", { name: "Sales" })).toBeVisible();
  await expect(dialog.getByTestId("text-rte-message")).toHaveText("Ctrl + Enter saves, Esc cancels");
  await expect(dialog.getByTestId("button-rte-cancel")).toBeVisible();

  // two paragraphs, one part bold, Polish letters
  const editor = rteEditor(dialog);
  await editor.click();
  await page.keyboard.type("Orders and their lines: ");
  await page.keyboard.press("Control+b");
  await page.keyboard.type("what we sold");
  await page.keyboard.press("Control+b");
  await page.keyboard.type(", when and to whom.");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Zwroty są częścią sprzedaży.");
  await rteSave(dialog).click();
  await expect(dialog).toHaveCount(0);
  await expectToast(page, "Saved.");
  await expect.poll(async () => (await storedConcept("Sales")).description_text).toBe("Orders and their lines: what we sold, when and to whom.\n\nZwroty są częścią sprzedaży.");
  const written = await storedConcept("Sales");
  expect(written.description_html).toBe("<p>Orders and their lines: <strong>what we sold</strong>, when and to whom.</p><p>Zwroty są częścią sprzedaży.</p>");
  expect(written.version).toBe(sales.version + 1);
  // one change group wrote it
  expect((await groupsOf(sales.id)).filter((g) => g.after?.description_html === written.description_html)).toHaveLength(1);
  await expect(conceptHead(page, sales.id)).toHaveAttribute("title", withFold("Sales: Orders and their lines: what we sold, when and to whom. Zwroty są częścią sprzedaży."));

  // Undo and Redo, named after the concept; the menu's item follows
  await undoButton(page).click();
  await expectToast(page, "Undone: Change definition of Sales");
  await expect.poll(async () => (await storedConcept("Sales")).description_html).toBeNull();
  await expect(conceptHead(page, sales.id)).toHaveAttribute("title", withFold(NONE("Sales")));
  expect(await openConceptMenu(page, sales.id)).toContain("Write a definition…");
  await page.keyboard.press("Escape");
  await redoButton(page).click();
  await expectToast(page, "Redone: Change definition of Sales");
  await expect.poll(async () => (await storedConcept("Sales")).description_html).toBe(written.description_html);

  // an empty save clears it
  await openDefinition(page, sales.id, "Edit definition…");
  await expect(rteEditor(dialog)).toContainText("what we sold");
  await rteEditor(dialog).click();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Delete");
  await rteSave(dialog).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await storedConcept("Sales")).description_text).toBeNull();
  expect((await storedConcept("Sales")).description_html).toBeNull();
  await expect(conceptHead(page, sales.id)).toHaveAttribute("title", withFold(NONE("Sales")));
});

test("S43-01: a modeler writes one; a reviewer, a reader and an archived workspace have no menu", async ({ page, browser }) => {
  // Anna (Modeler), saving with Ctrl + Enter
  await signInAs(page, "Anna Nowak");
  await openCanvas(page);
  const customer = await storedConcept("Customer");
  await openDefinition(page, customer.id, "Write a definition…");
  await rteEditor(rteDialog(page)).click();
  await page.keyboard.type("Everyone we sell to.");
  await page.keyboard.press("Control+Enter");
  await expect(rteDialog(page)).toHaveCount(0);
  await expect.poll(async () => (await storedConcept("Customer")).description_text).toBe("Everyone we sell to.");

  // Piotr (Reviewer) and Kasia (Reader): the name and its tooltip, no ⋯ menu
  for (const name of ["Piotr Wiśniewski", "Kasia Zielińska"] as const) {
    const other = await newSession(browser, name);
    await openCanvas(other.page);
    await expect(conceptHead(other.page, customer.id)).toHaveAttribute("title", withFold("Customer: Everyone we sell to."));
    await expect(other.page.getByTestId("button-concept-menu")).toHaveCount(0);
    await other.context.close();
  }

  // an archived workspace: no menu, even for its owner; the tooltip without the hint
  const exposure = await bankConcept();
  const owner = await newSession(browser, "Łukasz");
  await openCanvas(owner.page, bankCanvasUrl());
  await expect(conceptHead(owner.page, exposure)).toHaveAttribute("title", withFold("Exposure: What the bank may lose on a counterparty."));
  await expect(conceptMenuButton(owner.page, exposure)).toHaveCount(0);
  await owner.context.close();
});

test("S43-01: a save after someone else's is refused and keeps the text; Keep mine saves it on the newest version", async ({ page, browser }) => {
  await recordToasts(page);
  await signInAs(page, "Łukasz");
  await openCanvas(page);
  const product = await storedConcept("Product");
  await openDefinition(page, product.id, "Write a definition…");
  const dialog = rteDialog(page);
  await rteEditor(dialog).click();
  await page.keyboard.type("What we sell, in Łukasz's words.");

  // meanwhile Anna writes one on a second page
  const anna = await newSession(browser, "Anna Nowak");
  await openCanvas(anna.page);
  await openDefinition(anna.page, product.id, "Write a definition…");
  await rteEditor(rteDialog(anna.page)).click();
  await anna.page.keyboard.type("Anna's definition of a product.");
  await rteSave(rteDialog(anna.page)).click();
  await expect(rteDialog(anna.page)).toHaveCount(0);
  await expect.poll(async () => (await storedConcept("Product")).description_text).toBe("Anna's definition of a product.");
  await anna.context.close();

  // Łukasz's save: refused, his text kept, the other text shown, Save off while the line shows
  await rteSave(dialog).click();
  await expectToast(page, STALE);
  await expect(dialog).toBeVisible();
  await expect(rteEditor(dialog)).toContainText("What we sell, in Łukasz's words.");
  await expect(conflictLine(dialog)).toContainText("Changed meanwhile to:");
  await expect(otherValue(dialog)).toContainText("Anna's definition of a product.");
  await expect(rteSave(dialog)).toBeDisabled();
  expect((await storedConcept("Product")).description_text).toBe("Anna's definition of a product.");

  await keepMine(dialog).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await storedConcept("Product")).description_text).toBe("What we sell, in Łukasz's words.");
});
