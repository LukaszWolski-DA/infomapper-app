// Slice 48's steps: the help's example by its address, its rows by name, a server action sent by hand (as a crafted
// request would), and the e2e data file's fingerprint.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import seed from "../../src/data/example/example-db.json";
import { E2E_DB } from "../config";

export const EXAMPLE = {
  workspace: seed.workspace[0]!.id,
  organization: seed.organization[0]!.id,
  project: (name: string) => seed.project.find((p) => p.name === name)!.id,
  canvas: (name: string) => seed.canvas.find((c) => c.name === name)!.id,
  entity: (name: string) => seed.entity.find((e) => e.name === name)!.id,
  /** The mapping into `{entity}.{attribute}` of the logical model. */
  mapping: (entity: string, attribute: string) => {
    const e = seed.entity.find((x) => x.name === entity)!;
    const a = seed.attribute.find((x) => x.entity_id === e.id && x.name === attribute)!;
    return seed.mapping.find((m) => m.attribute_id === a.id)!;
  },
};

/** The example's dimensional mapping into `{entity}.{attribute}` (InfoCube's). */
export const cubeMappingInto = (entity: string, attribute: string) => {
  const e = seed.entity.find((x) => x.name === entity)!;
  const a = seed.attribute.find((x) => x.entity_id === e.id && x.name === attribute)!;
  return seed.cube_mapping.find((m) => m.attribute_id === a.id)!;
};

/** The example's overview, where "Open the example" goes. */
export const EXAMPLE_OVERVIEW = () => exampleCanvasUrl("Learn: A Getting started", "Overview: logical model");

/** Opens the example window from the workspace menu and answers it once its page shows the example's mark. */
export async function openExampleFromMenu(page: Page): Promise<Page> {
  await page.getByTestId("switcher-workspace").click();
  const [popup] = await Promise.all([page.waitForEvent("popup"), page.getByTestId("menu-item-open-example").click()]);
  await expect(popup.getByTestId("path-workspace")).toHaveText("Example – Bike rental");
  return popup;
}

/** A canvas of the example: its project and canvas by name. */
export const exampleCanvasUrl = (project: string, canvas: string, query = "") =>
  `/w/${EXAMPLE.workspace}/p/${EXAMPLE.project(project)}/c/${EXAMPLE.canvas(canvas)}${query}`;

/** The e2e data file's SHA-256 (a write would change it). */
export const fileHash = () => createHash("sha256").update(readFileSync(E2E_DB)).digest("hex");

/**
 * Sends a server action by its name from the page, with these arguments, as a crafted request does: its id is read from
 * the page's own scripts. Answers the action's result (the line of the answer that carries `ok`).
 */
export async function sendAction(page: Page, name: string, args: unknown[]): Promise<{ ok: boolean; code?: string; message?: string }> {
  return page.evaluate(
    async ([name, args]) => {
      const urls = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => u.includes("/_next/static/chunks/"));
      let id: string | undefined;
      for (const u of urls) {
        const text = await fetch(u).then((r) => r.text());
        for (const m of text.matchAll(/__next_internal_action_entry_do_not_use__ \[(\{.*?\})\]?,/g)) {
          try {
            for (const [key, value] of Object.entries(JSON.parse(m[1]!) as Record<string, { name: string }>)) if (value.name === name) id = key;
          } catch {
            // not an entry of this shape
          }
        }
        if (id) break;
      }
      if (!id) throw new Error(`No server action ${name} on this page`);
      const response = await fetch(location.pathname, {
        method: "POST",
        headers: { "next-action": id, "content-type": "text/plain;charset=UTF-8", accept: "text/x-component" },
        body: JSON.stringify(args),
      });
      const line = (await response.text()).split("\n").find((l) => l.includes('"ok":'));
      return JSON.parse(line!.slice(line!.indexOf(":") + 1));
    },
    [name, args] as const,
  );
}
