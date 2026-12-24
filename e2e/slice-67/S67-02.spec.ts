// S67-02 (AC-2): «Turn off for all {n}» on «Primary keys that may be empty» corrects every line of the kind, also those not
// shown, in one undo step; a key changed meanwhile refuses the whole; a reader sees the lines, never the button.

import { expect, test } from "./fixtures";
import { changeAs, expectToast, groupsOf, hydrated, kindCounts, manyEmptyKeys, OM_HOME, openUnfinished, rawAttribute, SEED_IDS, signInAs, turnOff, undoButton, unfinishedKind, unfinishedLines } from "./helpers";

const TITLE = "Turns “Can be empty” off for these primary keys, in one step. Model checks may then show foreign keys that disagree with their relationship.";

test("S67-02: turned off for all 24 in one step, and back with one Undo", async ({ page }) => {
  const ids = await manyEmptyKeys(23);
  const nullable = async () => (await Promise.all(ids.map(rawAttribute))).filter((a) => a!.is_nullable).length;
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  await hydrated(page);
  await openUnfinished(page);
  await openUnfinished(page, "pkempty");
  expect((await kindCounts(page)).find(([id]) => id === "pkempty")).toEqual(["pkempty", "Primary keys that may be empty", 24]);
  await expect(unfinishedLines(page, "pkempty")).toHaveCount(20);
  await expect(turnOff(page)).toHaveCount(1);
  await expect(turnOff(page)).toHaveText("Turn off for all 24");
  await expect(turnOff(page)).toHaveAttribute("title", TITLE);

  // one of them, below the 20 shown, changed in another session: nothing is written, the fresh page's next click works
  await changeAs("Order Line", "part_key_23", { alias: "last" }, SEED_IDS.userAnna);
  await turnOff(page).click();
  await expectToast(page, "Someone changed this meanwhile.");
  expect(await nullable()).toBe(24);

  await turnOff(page).click();
  await expectToast(page, "“Can be empty” turned off for 24 primary keys");
  await expect(unfinishedKind(page, "pkempty")).toHaveCount(0);
  expect(await nullable()).toBe(0);
  const last = await Promise.all(ids.map(async (id) => (await groupsOf(id)).at(-1)!.group));
  expect(new Set(last).size).toBe(1);

  await undoButton(page).click();
  await expect(unfinishedKind(page, "pkempty")).toBeVisible();
  await expect(turnOff(page)).toHaveText("Turn off for all 24");
  expect(await nullable()).toBe(24);
});

test("S67-02: one key's button is «Turn off»; a reader has none", async ({ page }) => {
  await manyEmptyKeys(0);
  await signInAs(page, "Kasia Zielińska");
  await page.goto(OM_HOME);
  await hydrated(page);
  await openUnfinished(page);
  await openUnfinished(page, "pkempty");
  await expect(unfinishedLines(page, "pkempty")).toHaveText(["Order Line.order_line_ida primary key cannot be empty: turn “Can be empty” off"]);
  await expect(turnOff(page)).toHaveCount(0);
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  await hydrated(page);
  await openUnfinished(page);
  await openUnfinished(page, "pkempty");
  await expect(turnOff(page)).toHaveText("Turn off");
  await turnOff(page).click();
  await expectToast(page, "“Can be empty” turned off for 1 primary key");
  await expect(unfinishedKind(page, "pkempty")).toHaveCount(0);
});
