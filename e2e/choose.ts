// Slice 49 (S49-01, step 2a; AD-47): the drop-down in tests. Since slice 49 every drop-down is the shared `Select`
// (`src/ui/components/select.tsx`): a `<button role="combobox">` carrying the chosen value as `data-value`, and on click a
// pop-over list box (`select-list`) whose options carry `data-value` and `data-label`. Playwright's `selectOption` and
// `toHaveValue` read a native `<select>` and no longer apply; these helpers do the same through the list, as a person
// does. A spec still finds the field by its test id or its label (`getByLabel` names the trigger through `<label for>`).

import { expect, type Locator } from "@playwright/test";

/** What to choose: a value, else a label (as `selectOption("x")` matched either), or `{ label }` / `{ index }`. */
export type Choice = string | { readonly value: string } | { readonly label: string } | { readonly index: number };

/** The open list of the page (only one drop-down is open at a time). */
export const selectList = (field: Locator): Locator => field.page().getByTestId("select-list");

const css = (s: string) => JSON.stringify(s);

function optionOf(list: Locator, choice: Choice): Locator {
  const opts = list.locator('[role="option"]');
  if (typeof choice === "string") return list.locator(`[role="option"][data-value=${css(choice)}], [role="option"][data-label=${css(choice)}]`).first();
  if ("value" in choice) return list.locator(`[role="option"][data-value=${css(choice.value)}]`);
  if ("label" in choice) return list.locator(`[role="option"][data-label=${css(choice.label)}]`);
  return opts.nth(choice.index);
}

/** Opens the drop-down `field` and chooses an option; waits until the list is closed and the field shows the choice.
 * A picker ("Choose a column…", "Add an input…") shows no choice: it acts and stays empty, so nothing more is awaited. */
export async function chooseOption(field: Locator, choice: Choice): Promise<void> {
  const picker = (await field.getAttribute("data-label")) === "";
  await field.click();
  const list = selectList(field);
  await expect(list).toBeVisible();
  const option = optionOf(list, choice);
  const value = await option.getAttribute("data-value");
  await option.click();
  await expect(list).toBeHidden();
  if (value !== null && !picker) await expect(field).toHaveAttribute("data-value", value);
}

/** The field shows this value chosen (a native select's `toHaveValue`). */
export async function expectChosen(field: Locator, value: string | RegExp, options?: { timeout?: number }): Promise<void> {
  await expect(field).toHaveAttribute("data-value", value, options);
}

/** The field shows this option's label chosen (a native select's `option:checked` text). */
export async function expectChosenLabel(field: Locator, label: string | RegExp, options?: { timeout?: number }): Promise<void> {
  await expect(field).toHaveAttribute("data-label", label, options);
}

/** The value the field shows chosen (a native select's `inputValue()`). */
export async function chosenValue(field: Locator): Promise<string> {
  return (await field.getAttribute("data-value")) ?? "";
}

export interface ShownOption {
  readonly value: string;
  readonly label: string;
  readonly disabled: boolean;
  readonly selected: boolean;
  readonly group: string;
  readonly title: string;
}

/** Every option of the drop-down in order, read from its open list, which is closed again (Esc). */
export async function optionsOf(field: Locator): Promise<ShownOption[]> {
  await field.click();
  const list = selectList(field);
  await expect(list).toBeVisible();
  const out = await list.locator('[role="option"]').evaluateAll((els) =>
    els.map((e) => ({
      value: e.getAttribute("data-value") ?? "",
      label: e.getAttribute("data-label") ?? "",
      disabled: e.getAttribute("aria-disabled") === "true",
      selected: e.getAttribute("aria-selected") === "true",
      group: e.getAttribute("data-group") ?? "",
      title: e.getAttribute("title") ?? "",
    })),
  );
  await field.page().keyboard.press("Escape");
  await expect(list).toBeHidden();
  return out;
}

/** The labels of every option, in order (a native select's `locator("option").allTextContents()`). */
export async function optionLabels(field: Locator): Promise<string[]> {
  return (await optionsOf(field)).map((o) => o.label);
}

/** The values of every option, in order. */
export async function optionValues(field: Locator): Promise<string[]> {
  return (await optionsOf(field)).map((o) => o.value);
}

/** The options' labels are these, in order (a native select's `expect(select.locator("option")).toHaveText([...])`),
 * read again until they are or the expectation times out. */
export async function expectOptions(field: Locator, expected: readonly (string | RegExp)[]): Promise<void> {
  const fits = (labels: readonly string[]) =>
    labels.length === expected.length && labels.every((l, i) => (typeof expected[i] === "string" ? l === expected[i] : (expected[i] as RegExp).test(l)));
  await expect
    .poll(async () => {
      const labels = await optionLabels(field);
      return fits(labels) ? "as expected" : labels.join(" | ");
    })
    .toBe("as expected");
}
