// S47-07: nothing breaks: a jump writes nothing (no data model change, nothing stored but the browser's view); the
// earlier specs and the full run are reported in the acceptance doc.

import { readFile } from "node:fs/promises";
import { openCanvas, signInAs } from "../slice-01a/helpers";
import { E2E_DB } from "../config";
import { expect, test } from "./fixtures";
import { arrive, attributeId, expectPanel, settledView, showButton, STAR } from "./helpers";

test("S47-07: jumps on a canvas and to another write nothing", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const data = await readFile(E2E_DB, "utf8");
  const email = await attributeId("Customer", "email");
  const code = await attributeId("Country", "country_code");
  await openCanvas(page, arrive(`row=${email}`));
  await expectPanel(page, "attribute:email");
  await page.getByTestId("button-zoom-fit").click();
  await settledView(page);
  await showButton(page).click();
  await settledView(page);
  await openCanvas(page, arrive(`row=${code}`));
  await showButton(page).click();
  await expect(page).toHaveURL(new RegExp(`/c/${STAR}$`));
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await settledView(page);
  expect(await readFile(E2E_DB, "utf8")).toBe(data);
});
