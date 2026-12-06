import { expect, test, type Page } from "../slice-16/fixtures";
import { canvasUrl, emptySpot, hydrated, openCanvas, signInAs, toolboxAt, WHOLE_CO } from "../slice-16/helpers";
import { loadNotes } from "../slice-03a/helpers";
import { holdUntil } from "../slice-13/helpers";

// fix/note-from-toolbox-lost (S3A-06 failed in the full run 47630625740): every new note's draft has the id
// `DRAFT_NOTE`, and a note's first save cleared "the" draft and selected the saved note when its answer came. A new note
// started meanwhile (the toolbox's "Add a note here", the Note tool, a panel's entry) lost its editor and its text, and
// its Ctrl+Enter saved nothing. The first note's answer is held until the second note is being written (no timing luck).

const FIRST = "First note, its save held";
const SECOND = "Second note, started meanwhile";
const menuItem = (page: Page, name: string) => page.getByTestId("menu-toolbox").getByRole("menuitem", { name });
const stored = async (text: string) => (await loadNotes()).find((n) => n.body_text === text);

async function newNoteFromToolbox(page: Page) {
  await toolboxAt(page, await emptySpot(page));
  await menuItem(page, "Add a note here").click();
  await expect(page.getByTestId("input-note-text")).toBeFocused();
}

test("a new note started while the previous note's first save is on its way keeps its editor, its text and its save", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await hydrated(page);
  const hold = await holdUntil(page, FIRST);

  // the first note: written, its save sent and held
  await newNoteFromToolbox(page);
  await page.keyboard.type(FIRST);
  await page.keyboard.press("Control+Enter");
  await expect.poll(() => hold.held()).toBe(true);
  await expect.poll(async () => !!(await stored(FIRST))).toBe(true);

  // the second note, from the toolbox, while the first one's answer has not come
  await newNoteFromToolbox(page);
  await page.keyboard.type(SECOND.slice(0, 10));
  hold.release();
  await hold.given;
  // the first note's answer is applied (drawn), and the second note is still being written, with its text
  await expect.poll(async () => page.locator(`[data-note="${(await stored(FIRST))!.id}"]`).count()).toBe(1);
  await expect(page.getByTestId("input-note-text")).toBeFocused();
  await expect(page.getByTestId("input-note-text")).toHaveValue(SECOND.slice(0, 10));
  await page.keyboard.type(SECOND.slice(10));
  await page.keyboard.press("Control+Enter");
  await expect.poll(async () => !!(await stored(SECOND))).toBe(true);
  await expect(page.getByTestId("input-note-text")).toHaveCount(0);
  // the second note is the one selected, not the first
  await expect(page.locator(`[data-note="${(await stored(SECOND))!.id}"]`)).toBeVisible();
  await expect(page.getByTestId("panel-note").getByRole("textbox", { name: "Text" })).toHaveValue(SECOND);
});
