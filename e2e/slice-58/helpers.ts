// Slice 58's steps: chapter J's topics and the example's catalog.

import type { Page } from "@playwright/test";

/** Chapter J's seven guides, in the help's order. */
export const J_TOPICS = ["j_entry", "j_search", "j_lineage", "j_table", "j_people", "j_completeness", "j_concept"] as const;

/** The catalog's drawer and one of its sections. */
export const drawer = (page: Page) => page.getByTestId("drawer-catalog");
export const section = (page: Page, name: "lineage" | "impact" | "catalog" | "responsibility" | "completeness") => drawer(page).getByTestId(`section-drawer-${name}`);

/** A role's line in the drawer's Responsibility: its name and where it comes from ("here", "parent"). */
export const role = (page: Page, which: "owner" | "steward") => section(page, "responsibility").locator(`[data-testid=text-responsibility][data-role=${which}]`);

/** The page's answer: `<main>`'s attributes say which item, query and tab it shows (the address changes first). */
export const main = (page: Page) => page.getByTestId("page-catalog");
