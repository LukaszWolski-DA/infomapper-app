// S66-05 (AC-2): a reader sees the same list, "Show all" too; a project with nothing unfinished says so.

import { SEED_IDS } from "../../src/data/local/seed";
import { expect, test } from "./fixtures";
import { hydrated, kindCounts, OM_HOME, openUnfinished, signInAs, unfinishedFold, unfinishedKind, unfinishedLines, unfinishedSection } from "./helpers";

test("S66-05: a reader's list, and nothing unfinished", async ({ page }) => {
  await signInAs(page, "Kasia Zielińska");
  await page.goto(OM_HOME);
  await hydrated(page);
  await openUnfinished(page);
  expect(await kindCounts(page)).toEqual([
    ["nosource", "No source", 24],
    ["nodef", "No definition", 41],
  ]);
  await openUnfinished(page, "nosource");
  await unfinishedKind(page, "nosource").getByTestId("button-unfinished-all").click();
  await expect(unfinishedLines(page, "nosource")).toHaveCount(24);

  await signInAs(page, "Łukasz");
  await page.goto(`/w/${SEED_IDS.wsBankX}/p/${SEED_IDS.projBankFirst}`);
  await expect(unfinishedSection(page)).toContainText("Not finished yet");
  await expect(page.getByTestId("text-unfinished-none")).toHaveText("Nothing is unfinished.");
  await expect(unfinishedFold(page)).toHaveCount(0);
});
