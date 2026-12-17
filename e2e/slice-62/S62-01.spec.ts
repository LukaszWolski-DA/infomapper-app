// S62-01 (slice 62, AC-1 and AC-2): «Import model…» at the top of the Model tab for Owners, Admins and Modelers only;
// the dialog «Import a model onto {canvas}» with its two steps; the template, the instructions (Copy, its answer inside
// the dialog, and as a file) and the JSON Schema, made for this workspace: its stereotypes and its documentation
// language in them, model/v1's names only.

import { test, expect } from "./fixtures";
import { CANVAS, canvasUrl, dialog, importButton, openCanvas, openModelImport, RETAIL, signInAs } from "./helpers";

test("S62-01: the button for editors only, the dialog's steps, the three files for the workspace", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const d = await openModelImport(page);
  // at the top of the Model tab, before the first concept
  await expect(page.getByTestId("tree-concept").first()).toBeVisible();
  await expect(d.getByTestId("text-model-import-title")).toHaveText(`Import a model onto ${CANVAS}`);
  await expect(d.getByTestId("model-import-step-1")).toHaveAttribute("aria-current", "step");
  await expect(d.getByTestId("model-import-step-2")).toBeDisabled();
  await expect(d.getByTestId("button-ldm-next")).toBeDisabled();
  await expect(d.getByTestId("ldm-note")).toHaveText("Choose a filled file, or paste its text.");

  // the template: the workspace's stereotypes and language, model/v1's names
  const [template] = await Promise.all([page.waitForEvent("download"), d.getByTestId("button-ldm-template").click()]);
  expect(template.suggestedFilename()).toBe("ldm-retail-co-dwh.yaml");
  const yaml = await (await template.createReadStream()).toArray().then((b) => Buffer.concat(b).toString("utf8"));
  expect(yaml).toContain('Made for the workspace "Retail Co – DWH"');
  expect(yaml).toContain("Write names, definitions and labels in English.");
  expect(yaml).toContain("one of: object (Object), link (Link), dictionary (Dictionary), context (Context), informative (Informative)");
  expect(yaml).toContain("primary_key: true");
  expect(yaml).not.toMatch(/\bpk:|from_card:|String\(/);

  // Copy: the answer is in the dialog (D-T14), and the clipboard holds the instructions
  // enabled once the instructions are here (fetched when the dialog opens)
  await expect(d.getByTestId("button-ldm-copy")).toBeEnabled();
  await d.getByTestId("button-ldm-copy").click();
  await expect(d.getByTestId("text-ldm-copy")).toContainText("Instructions copied.");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("# Instructions: write an InfoMapper logical model file (ldm/v1)");
  expect(copied).toContain("- Workspace: Retail Co – DWH");
  expect(copied).toContain("- `link`: Link.");

  // the instructions as a file, and the schema with the workspace's codes
  const [instructions] = await Promise.all([page.waitForEvent("download"), d.getByTestId("button-ldm-instructions-file").click()]);
  expect(instructions.suggestedFilename()).toBe("ldm-retail-co-dwh-instructions.md");
  const [schemaFile] = await Promise.all([page.waitForEvent("download"), d.getByTestId("button-ldm-schema").click()]);
  expect(schemaFile.suggestedFilename()).toBe("ldm-retail-co-dwh.schema.json");
  const schema = JSON.parse(await (await schemaFile.createReadStream()).toArray().then((b) => Buffer.concat(b).toString("utf8")));
  expect(schema.$id).toBe("infomapper:ldm/v1");
  expect(schema.properties.entities.items.properties.stereotype.enum).toEqual(["object", "link", "dictionary", "context", "informative"]);
  // nothing in the dialog went to a toast under it
  await expect(page.locator('[data-testid="toast"][data-visible="true"]')).toHaveCount(0);

  await d.getByTestId("button-ldm-cancel").click();
  await expect(dialog(page)).toHaveCount(0);

  // a Modeler has it; a Reviewer and a Reader do not
  await signInAs(page, "Anna Nowak");
  await openCanvas(page, canvasUrl());
  await page.getByTestId("tab-model").click();
  await expect(importButton(page)).toBeVisible();
  for (const name of ["Piotr Wiśniewski", "Kasia Zielińska"] as const) {
    await signInAs(page, name);
    await openCanvas(page, canvasUrl());
    await page.getByTestId("tab-model").click();
    await expect(page.getByTestId("tree-concept").first()).toBeVisible();
    await expect(importButton(page)).toHaveCount(0);
  }
});

test("S62-01: the files are a fetched resource: 401 without a session, never the sign-in page (AD-32's rule)", async ({ playwright, baseURL }) => {
  const anonymous = await playwright.request.newContext({ baseURL });
  const r = await anonymous.get(`/w/${RETAIL}/model-import?file=template`, { maxRedirects: 0 });
  expect(r.status()).toBe(401);
  await anonymous.dispose();
});
