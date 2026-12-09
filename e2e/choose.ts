// Slice 49 (S49-01, step 2a; AD-47): the drop-down in tests. Since slice 49 every drop-down is the shared `Select`
// (`src/ui/components/select.tsx`): a `<button role="combobox">` carrying the chosen value as `data-value`, and on click a
// pop-over list box (`select-list`) whose options carry `data-value` and `data-label`. Playwright's `selectOption` and
// `toHaveValue` read a native `<select>` and no longer apply; these helpers do the same through the list, as a person
// does. A spec still finds the field by its test id or its label (`getByLabel` names the trigger through `<label for>`).
// Step 2b: a fixed choice of two to four is the shared `Segmented` (`data-slot="segmented"`, a `role="group"` of buttons
// with `data-value` and `aria-pressed`); every helper below works on both, so a spec names the field and the value only.

import { expect, type Locator } from "@playwright/test";

/** What to choose: a value, else a label (as `selectOption("x")` matched either), or `{ label }` / `{ index }`. */
export type Choice = string | { readonly value: string } | { readonly label: string } | { readonly index: number };

/** Whether the field is a group of segments (else the drop-down). */
const isSegmented = async (field: Locator): Promise<boolean> => (await field.getAttribute("data-slot")) === "segmented";

/** The pressed segment of a group of segments. */
const pressed = (field: Locator): Locator => field.locator('button[aria-pressed="true"]');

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
  if (await isSegmented(field)) {
    const buttons = field.locator("button");
    const button =
      typeof choice === "string"
        ? field.locator(`button[data-value=${css(choice)}]`).or(field.getByRole("button", { name: choice, exact: true })).first()
        : "value" in choice
          ? field.locator(`button[data-value=${css(choice.value)}]`)
          : "label" in choice
            ? field.getByRole("button", { name: choice.label, exact: true })
            : buttons.nth(choice.index);
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    return;
  }
  const picker = (await field.getAttribute("data-label")) === "";
  // the keyboard's way, as a person who knows it (S36-01, Łukasz's step 2a answer): ↓ opens the list on the active
  // option, the arrows step over disabled ones, Enter chooses; no click waits for the list's place to settle
  // a press before the page has hydrated opens nothing: press again until the list is there
  const list = selectList(field);
  await expect(async () => {
    if (!(await list.isVisible())) {
      await field.focus();
      await field.press("ArrowDown");
    }
    await expect(list).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  await field.page().waitForFunction(() => !!document.activeElement?.closest('[data-testid="select-list"]'));
  const option = optionOf(list, choice);
  const value = await option.getAttribute("data-value");
  const steps = await list.evaluate((el, v) => {
    const opts = [...el.querySelectorAll<HTMLElement>('[role="option"]')];
    const focus = el.querySelector<HTMLElement>("[aria-activedescendant]");
    const at = opts.findIndex((o) => o.id === focus?.getAttribute("aria-activedescendant"));
    const to = opts.findIndex((o) => o.dataset.value === v);
    if (to < 0 || opts[to]!.getAttribute("aria-disabled") === "true") return null;
    // count only enabled options between them: the arrows skip disabled ones
    const from = at < 0 ? -1 : at;
    const [a, b] = from <= to ? [from, to] : [to, from];
    let n = 0;
    for (let i = a + 1; i <= b; i++) if (opts[i]!.getAttribute("aria-disabled") !== "true") n++;
    return from <= to ? n : -n;
  }, value);
  if (steps === null) await option.click(); // a disabled or missing option: the click fails as a person's would
  else {
    const key = steps >= 0 ? "ArrowDown" : "ArrowUp";
    for (let i = 0; i < Math.abs(steps); i++) await field.page().keyboard.press(key);
    await expect(option).toHaveAttribute("data-active", "true");
    await field.page().keyboard.press("Enter");
  }
  await expect(list).toBeHidden();
  if (value !== null && !picker) await expect(field).toHaveAttribute("data-value", value);
}

/** The field shows this value chosen (a native select's `toHaveValue`). */
export async function expectChosen(field: Locator, value: string | RegExp, options?: { timeout?: number }): Promise<void> {
  if (await isSegmented(field)) await expect(pressed(field)).toHaveAttribute("data-value", value, options);
  else await expect(field).toHaveAttribute("data-value", value, options);
}

/** The field shows this option's label chosen (a native select's `option:checked` text). */
export async function expectChosenLabel(field: Locator, label: string | RegExp, options?: { timeout?: number }): Promise<void> {
  if (await isSegmented(field)) await expect(pressed(field)).toHaveText(label, options);
  else await expect(field).toHaveAttribute("data-label", label, options);
}

/** The value the field shows chosen (a native select's `inputValue()`). */
export async function chosenValue(field: Locator): Promise<string> {
  if (await isSegmented(field)) return (await pressed(field).getAttribute("data-value")) ?? "";
  return (await field.getAttribute("data-value")) ?? "";
}

export interface ShownOption {
  readonly value: string;
  readonly label: string;
  readonly disabled: boolean;
  readonly selected: boolean;
  readonly group: string;
  readonly title: string;
  /** The line under it (slice 49 step 2b). */
  readonly description: string;
}

/** Every option of the drop-down in order, read from its open list, which is closed again (Esc). */
export async function optionsOf(field: Locator): Promise<ShownOption[]> {
  if (await isSegmented(field))
    return field.locator("button").evaluateAll((els) =>
      els.map((e) => ({
        value: e.getAttribute("data-value") ?? "",
        label: (e.textContent ?? "").trim(),
        disabled: (e as HTMLButtonElement).disabled,
        selected: e.getAttribute("aria-pressed") === "true",
        group: "",
        title: e.getAttribute("title") ?? "",
        description: "",
      })),
    );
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
      description: e.getAttribute("data-description") ?? "",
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
