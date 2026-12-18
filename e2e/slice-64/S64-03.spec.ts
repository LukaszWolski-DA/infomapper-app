// S64-03 (AC-5, AC-6; D-S4, D-S7, D-S9, D-T10): «Add context…» in a card's menu after the quick items and in the entity
// and table panels (disabled without a card here); the dialog's defaults per kind; the preview's counts and names as the
// domain's plan says, for several options; the warning over 30 cards; nothing for a reader. And the fact's «Show its
// sources» counting the logical entities that feed it (D-S9).

import { expect, test } from "./fixtures";
import { asLukasz, openCanvas, RETAIL, signInAs, store } from "../slice-01b/helpers";
import { hydrated } from "../slice-09/helpers";
import { arrive, entityId, tableId } from "../slice-47/helpers";
import { createRequirement } from "../../src/domain/commands/requirement";
import { contextDefaults, CONTEXT_TEXTS } from "../../src/domain/model/context";
import { readDb } from "../../src/data/local/file";
import { catalogLineage, CATALOG_TABLES } from "../../src/compose/catalog";
import { workspaceSnapshotOf, type StoredRows } from "../../src/domain/model/workspace-model";
import type { ModuleTable } from "../../src/domain/types";
import { E2E_DB } from "../config";
import { cardMenu, choose, CO_ID, contextDialog, expectPreview, inOm, itemsOf, pressed, STAR } from "./helpers";

test.use({ seed: "full" });

const VIEW = { x: 20, y: 20, zoom: 0.5 };

test("S64-03: the card menu's item and the dialog's defaults per kind; the preview follows the options as the domain's plan", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, inOm(CO_ID), VIEW);
  await hydrated(page);

  // a logical entity: after the quick item, before «Draw a relationship from here»
  let menu = await cardMenu(page, "Customer");
  const items = await menu.locator('[role="menuitem"]').allInnerTexts();
  const at = items.findIndex((t) => t.includes(CONTEXT_TEXTS.item));
  expect(items[at - 1]).toMatch(/Show its sources|Sources are all on this canvas/);
  expect(items[at + 1]).toContain("Draw a relationship from here");
  await menu.getByTestId("toolbox-add-context").click();
  await expect(contextDialog(page)).toBeVisible();
  await expect(contextDialog(page).getByTestId("context-title")).toHaveText("Add the context of Customer");
  await expect(contextDialog(page)).toContainText(CONTEXT_TEXTS.intro);
  const customer = { kind: "entity" as const, id: await entityId("Customer") };
  const logical = contextDefaults("logical");
  expect(await pressed(page, "seg-context-lineage")).toBe("both");
  expect(await pressed(page, "seg-context-far")).toBe("one");
  expect(await pressed(page, "seg-context-related")).toBe("no");
  expect(await pressed(page, "seg-context-requirements")).toBe("none");
  await expectPreview(page, CO_ID, customer, logical);
  // each option adds what it names
  await choose(page, "seg-context-related", "yes");
  await expectPreview(page, CO_ID, customer, { ...logical, related: true });
  await choose(page, "seg-context-requirements", "linked");
  await expectPreview(page, CO_ID, customer, { ...logical, related: true, requirements: "linked" });
  await choose(page, "seg-context-requirements", "lineage");
  await choose(page, "seg-context-far", "chain");
  const g = await expectPreview(page, CO_ID, customer, { ...logical, far: "chain", related: true, requirements: "lineage" });
  await expect(contextDialog(page).getByTestId("button-context-add")).toHaveText(CONTEXT_TEXTS.add(g.total));
  await choose(page, "seg-context-lineage", "none");
  await expectPreview(page, CO_ID, customer, { ...logical, lineage: "none", far: "chain", related: true, requirements: "lineage" });
  await contextDialog(page).getByTestId("button-context-cancel").click();
  await expect(contextDialog(page)).toHaveCount(0);

  // a source table: Targets, no «related entities» row
  menu = await cardMenu(page, "customers");
  await menu.getByTestId("toolbox-add-context").click();
  await expect(contextDialog(page).getByTestId("context-title")).toHaveText("Add the context of customers");
  expect(await pressed(page, "seg-context-lineage")).toBe("targets");
  await expect(contextDialog(page).getByTestId("seg-context-related")).toHaveCount(0);
  await expectPreview(page, CO_ID, { kind: "source_table", id: await tableId("customers") }, contextDefaults("table"));
  await page.keyboard.press("Escape");
  await expect(contextDialog(page)).toHaveCount(0);

  // a fact: Sources
  await openCanvas(page, inOm(STAR), VIEW);
  await hydrated(page);
  menu = await cardMenu(page, "Fact Sales");
  await menu.getByTestId("toolbox-add-context").click();
  expect(await pressed(page, "seg-context-lineage")).toBe("sources");
  await expectPreview(page, STAR, { kind: "entity", id: (await liveEntity("Fact Sales")).id }, contextDefaults("dimensional"));
});

test("S64-03: the panels' button (D-S7), the warning over 30 cards, and nothing for a reader", async ({ page, browser }) => {
  // 31 requirements linked to Customer: «Linked to it» names 31 cards
  for (let i = 0; i < 31; i++) {
    const requirements = await store().requirements.list(RETAIL);
    const entity = await liveEntity("Customer");
    await asLukasz((ctx, access) => createRequirement(ctx, access, { requirements, entities: [entity] }, { link: { kind: "entity", id: entity.id } }));
  }
  await signInAs(page, "Łukasz");
  await openCanvas(page, arrive(`card=entity:${await entityId("Customer")}`, inOm(CO_ID)));
  await hydrated(page);
  const button = page.getByTestId("panel-inspector").getByTestId("button-add-context");
  await expect(button).toBeEnabled();
  await button.click();
  await expect(contextDialog(page).getByTestId("context-title")).toHaveText("Add the context of Customer");
  await choose(page, "seg-context-lineage", "none");
  await choose(page, "seg-context-requirements", "linked");
  await expect(contextDialog(page).getByTestId("context-warning")).toHaveText(CONTEXT_TEXTS.many);
  await expect(contextDialog(page).getByTestId("button-context-add")).toBeEnabled();
  await page.keyboard.press("Escape");

  // an entity without a card here: disabled with the reason
  await openCanvas(page, arrive(`entity=${await entityId("Product")}`, inOm(CO_ID)));
  await hydrated(page);
  await expect(page.getByTestId("panel-inspector").getByTestId("button-add-context")).toBeDisabled();
  await expect(page.getByTestId("panel-inspector").getByTestId("button-add-context")).toHaveAttribute("title", CONTEXT_TEXTS.notHere);

  // a reader: neither the panel's button nor the card menu's item
  const reader = await browser.newContext();
  const kasia = await reader.newPage();
  await signInAs(kasia, "Kasia Zielińska");
  await openCanvas(kasia, arrive(`card=entity:${await entityId("Customer")}`, inOm(CO_ID)));
  await expect(kasia.getByTestId("panel-inspector").getByTestId("button-show-on-canvas")).toBeVisible();
  await expect(kasia.getByTestId("button-add-context")).toHaveCount(0);
  const menu = await cardMenu(kasia, "Customer");
  await expect(menu.getByTestId("toolbox-add-context")).toHaveCount(0);
  await reader.close();
});

test("S64-03: a fact's «Show its sources» counts and places the logical entities that feed it (D-S9)", async ({ page }) => {
  const fact = await liveEntity("Fact Sales");
  const db = (await readDb(E2E_DB)) as unknown as Record<string, unknown[]>;
  const snapshot = workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, RETAIL, Object.fromEntries(CATALOG_TABLES.map((t) => [t, db[t] ?? []])) as never)!;
  const sources = catalogLineage(snapshot).index.stepsOf({ kind: "entity", id: fact.id }, "up", { oneStep: true })!.entities.map((e) => e.id);
  const before = await itemsOf(STAR);
  const missing = sources.filter((id) => !before.some((i) => i.entity_id === id));
  expect(missing.length).toBeGreaterThan(0);

  await signInAs(page, "Łukasz");
  await openCanvas(page, inOm(STAR), VIEW);
  await hydrated(page);
  const menu = await cardMenu(page, "Fact Sales");
  const item = menu.getByTestId("toolbox-item").filter({ hasText: `Show its sources (${missing.length})` });
  await expect(item).toBeEnabled();
  await item.click();
  await expect.poll(async () => (await itemsOf(STAR)).filter((i) => i.entity_id && missing.includes(i.entity_id)).length).toBe(missing.length);
  // placed on the left of the fact
  const after = await itemsOf(STAR);
  const factX = after.find((i) => i.entity_id === fact.id)!.x;
  for (const id of missing) expect(after.find((i) => i.entity_id === id)!.x).toBeLessThan(factX);
});

/** A live entity of the demo by name (either level). */
async function liveEntity(name: string) {
  return (await store().model.load(RETAIL)).entities.find((e) => e.name === name)!;
}
