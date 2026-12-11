// Slice 50's steps: the help page and its topics, "Open in example" into the example's window, and the example's
// sources by name (the committed seed).

import seed from "../../src/data/example/example-db.json";
import { expect, type Page } from "@playwright/test";

export const help = (page: Page) => page.getByTestId("help-page");
export const topic = (page: Page, id: string) => page.getByTestId("help-topic").and(page.locator(`[data-topic="${id}"]`));

/** Chapter B's eight topics, in the help's order. */
export const B_TOPICS = ["b_systems", "b_import", "b_changes", "b_states", "b_rels", "b_class", "b_notes", "b_dvread"] as const;

/** The example's source system, table and column ids by name. */
export const SOURCES = {
  system: (name: string) => seed.source_system.find((s) => s.name === name)!.id,
  table: (name: string) => seed.source_table.find((t) => t.name === name)!.id,
};

/** Opens the help page on a topic. */
export async function openTopic(page: Page, id: string): Promise<void> {
  if (!(await help(page).isVisible())) await page.getByTestId("button-help").click();
  await topic(page, id).click();
  await expect(help(page)).toHaveAttribute("data-topic", id);
}

/** Presses "Open in example": the example's window, opened the first time and reused after. */
export async function openInExample(page: Page, popup: Page | null): Promise<Page> {
  if (popup) {
    await page.getByTestId("button-help-open-in-example").click();
    return popup;
  }
  const [opened] = await Promise.all([page.waitForEvent("popup"), page.getByTestId("button-help-open-in-example").click()]);
  return opened;
}
