// Slice 67's pictures for Łukasz (there was no prototype), from the demo data, made in every full run: they are attached to
// the HTML report and lie in the part's artifact. The disabled box, the dialog without and with a difference, the home's
// «Turn off for all».

import { expect, test } from "./fixtures";
import { attributeOf, canvasUrl, changeAs, chooseKey, hydrated, linkDialog, linkKey, manyEmptyKeys, neverEmpty, OM_HOME, openAttribute, openCanvas, openLinkDialog, openUnfinished, ownNamedKey, pasteAs, signInAs, starUrl, turnOff, unfinishedKind, WHOLE_CO } from "./helpers";

test("S67: pictures of the panel, the dialog and the home", async ({ page }, info) => {
  const shot = async (name: string) => {
    const path = info.outputPath(`${name}.png`);
    await page.screenshot({ path });
    await info.attach(name, { path, contentType: "image/png" });
  };
  const land = await ownNamedKey();
  await changeAs("Sales Order", "order_number", { isForeignKey: true });
  await pasteAs("Order Line", await attributeOf("Sales Order", "order_number"));
  await signInAs(page, "Łukasz");
  await page.setViewportSize({ width: 1440, height: 1000 });

  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await hydrated(page);
  await openAttribute(page, "Customer", "customer_id");
  await neverEmpty(page).scrollIntoViewIfNeeded();
  await shot("1-box-disabled");

  await openAttribute(page, "Sales Order", "order_number");
  await openLinkDialog(page);
  await chooseKey(page, "Customer.customer_id");
  await expect(linkDialog(page).getByTestId("link-change")).toHaveCount(1);
  await shot("3-dialog-with-a-difference");

  await page.goto(`${starUrl()}?row=${land}`);
  await hydrated(page);
  await openLinkDialog(page);
  await expect(linkKey(page, "Country.country_code")).toBeVisible();
  await chooseKey(page, "Country.country_code");
  await expect(linkDialog(page).getByTestId("link-same")).toBeVisible();
  await shot("2-dialog-without-a-difference");

  // only now: the 24 keys would fill the dialog
  await manyEmptyKeys(23);
  await page.goto(OM_HOME);
  await hydrated(page);
  await openUnfinished(page);
  await openUnfinished(page, "pkempty");
  await expect(turnOff(page)).toBeVisible();
  await unfinishedKind(page, "pkempty").evaluate((e) => e.scrollIntoView({ block: "center" }));
  await shot("4-turn-off-for-all");
});
