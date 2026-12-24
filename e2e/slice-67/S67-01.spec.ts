// S67-01 (AC-1): marking a primary key turns «Can be empty» off in the same step; the box is then disabled with the reason
// beside it; Undo gives back both; unmarking leaves it off and free. An older key still on may be turned off by a click.

import { expect, test } from "./fixtures";
import { attributeOf, canvasUrl, emptyKeys, flag, groupsOf, hydrated, neverEmpty, openAttribute, openCanvas, rawAttribute, signInAs, undoButton, WHOLE_CO } from "./helpers";

test("S67-01: a primary key is never empty", async ({ page }) => {
  const { id } = await attributeOf("Customer", "segment_code");
  const flags = async () => {
    const a = (await rawAttribute(id))!;
    return [a.is_primary_key, a.is_nullable];
  };
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await hydrated(page);
  await openAttribute(page, "Customer", "segment_code");
  await expect(flag(page, "Can be empty")).toHaveAttribute("aria-pressed", "true");
  await expect(neverEmpty(page)).toHaveCount(0);
  const groups = (await groupsOf(id)).length;

  await flag(page, "Primary key").click();
  await expect(flag(page, "Primary key")).toHaveAttribute("aria-pressed", "true");
  await expect(flag(page, "Can be empty")).toHaveAttribute("aria-pressed", "false");
  await expect(flag(page, "Can be empty")).toBeDisabled();
  await expect(flag(page, "Can be empty")).toHaveAccessibleDescription("A primary key can never be empty.");
  await expect(neverEmpty(page)).toHaveText("A primary key can never be empty.");
  expect(await flags()).toEqual([true, false]);
  expect((await groupsOf(id)).length).toBe(groups + 1);

  // one Undo, both back
  await undoButton(page).click();
  await expect(flag(page, "Primary key")).toHaveAttribute("aria-pressed", "false");
  await expect(flag(page, "Can be empty")).toHaveAttribute("aria-pressed", "true");
  expect(await flags()).toEqual([false, true]);

  // unmarked by hand: off, and free again
  await flag(page, "Primary key").click();
  await expect(flag(page, "Can be empty")).toBeDisabled();
  await flag(page, "Primary key").click();
  await expect(flag(page, "Can be empty")).toBeEnabled();
  await expect(flag(page, "Can be empty")).toHaveAttribute("aria-pressed", "false");
  await expect(neverEmpty(page)).toHaveCount(0);
  await flag(page, "Can be empty").click();
  await expect(flag(page, "Can be empty")).toHaveAttribute("aria-pressed", "true");
  expect(await flags()).toEqual([false, true]);
});

test("S67-01: an older primary key that may be empty is turned off by one click, and stays off", async ({ page }) => {
  const { id } = await attributeOf("Customer", "customer_id");
  await emptyKeys([id]);
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await hydrated(page);
  await openAttribute(page, "Customer", "customer_id");
  await expect(neverEmpty(page)).toHaveText("A primary key can never be empty: turn “Can be empty” off.");
  await expect(flag(page, "Can be empty")).toBeEnabled();
  await flag(page, "Can be empty").click();
  await expect(flag(page, "Can be empty")).toBeDisabled();
  await expect(neverEmpty(page)).toHaveText("A primary key can never be empty.");
  expect((await rawAttribute(id))!.is_nullable).toBe(false);
});
