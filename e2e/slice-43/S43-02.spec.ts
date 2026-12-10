// S43-02 (slice 43): a concept's name in the Model tab has the browser's tooltip: "{name}: {the definition as one line,
// its first 240 characters, '…' when cut}", or "{name}: no definition yet." with " Write one from its ⋯ menu." for those
// who may edit. Paragraphs, list items and line breaks become spaces. Everyone with a role sees it. Nothing else in
// InfoMapper changes: no tooltip on the canvas's concept frames.

import { expect, test } from "./fixtures";
import { conceptHead, newSession, openCanvas, openDefinition, rteDialog, rteEditor, rteSave, signInAs, storedConcept, withFold } from "./helpers";

test("S43-02: the tooltip: the definition on one line, cut at 240 with '…', the hint for editors only", async ({ page, browser }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page);
  const customer = await storedConcept("Customer");
  const reference = await storedConcept("Reference data");
  await expect(conceptHead(page, reference.id)).toHaveAttribute("title", withFold("Reference data: no definition yet. Write one from its ⋯ menu."));

  // a long definition with a paragraph, a list and a line break
  await openDefinition(page, customer.id, "Write a definition…");
  const dialog = rteDialog(page);
  await rteEditor(dialog).click();
  const first = "Każdy, komu sprzedajemy: osoby i firmy z kontem, ich dane kontaktowe i adresy, także ci, którzy jeszcze nic nie zamówili.";
  await page.keyboard.type(first);
  await page.keyboard.press("Enter");
  await page.keyboard.type("- ");
  await page.keyboard.type("people");
  await page.keyboard.press("Enter");
  await page.keyboard.type("organisations");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.type("A prospect without an order is a Customer too.");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("Merged duplicates keep the oldest account, and every later order follows it to the account kept.");
  await rteSave(dialog).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await storedConcept("Customer")).description_text).toContain("\npeople\norganisations\n");

  const line = `${first} people organisations A prospect without an order is a Customer too. Merged duplicates keep the oldest account, and every later order follows it to the account kept.`;
  expect(line.length).toBeGreaterThan(240);
  // the file is written before the save's answer reaches the page: wait for the page's tooltip
  const tip = `Customer: ${line.slice(0, 239).trimEnd()}…`;
  await expect(conceptHead(page, customer.id)).toHaveAttribute("title", withFold(tip));
  expect(tip.length).toBe("Customer: ".length + 240);

  // a reader sees it as well, and the "no definition yet" without the hint
  const kasia = await newSession(browser, "Kasia Zielińska");
  await openCanvas(kasia.page);
  await expect(conceptHead(kasia.page, customer.id)).toHaveAttribute("title", withFold(tip));
  await expect(conceptHead(kasia.page, reference.id)).toHaveAttribute("title", withFold("Reference data: no definition yet."));
  await kasia.context.close();

  // nothing on the canvas's concept frames
  const frames = page.locator(".react-flow [title*='no definition yet'], .react-flow [title*='Każdy, komu sprzedajemy']");
  await expect(frames).toHaveCount(0);
});
