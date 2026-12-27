// S70-03 (AC-4), from the answer to the canvas (step 4): a click on an element selects it in the main window used last, on the
// open canvas or in the details panel; «Show on canvas» fades everything else until Escape or a click; neither writes
// anything. The rules are `agent-elements.test.ts`, the windows' `tests/chat-main-link.test.ts`.

import { clickVisible } from "../canvas-click";
import { emptySpot } from "../slice-01b/helpers";
import { undoButton } from "../slice-12a/helpers";
import { deleteEntityAs } from "../slice-12b/helpers";
import { archive } from "../slice-07a/helpers";
import { counters } from "../slice-04p/helpers";
import { setCard } from "../slice-06a/helpers";
import { card } from "../slice-01a/helpers";
import { attributeId, entityId, expectPanel, tableId } from "../slice-47/helpers";
import { fileHash } from "../slice-48/helpers";
import { expect, test, type Page } from "./fixtures";
import { ask, canvasUrl, connect, expectState, expectTurn, HOME, openChat, openSettings, signInAs, talkBeside, turnOn } from "./helpers";
import { stubProvider } from "./provider";

const said = (window: Page) => window.getByTestId("text-chat-said");
const element = (window: Page, name: string) => window.getByTestId("text-chat-element").filter({ hasText: name });
const veil = (page: Page) => page.getByTestId("layer-fade");

/** An answer that links these after reading them, and one line of what it says of each. */
async function answered(context: Parameters<typeof stubProvider>[0], ids: readonly string[]) {
  return stubProvider(
    context,
    { blocks: ids.map((id) => ({ tool: "get_element", input: { element_id: id } })) },
    { blocks: [{ text: `**From the model:** ${ids.map((id) => `[x](im:${id})`).join(", ")}.` }] },
  );
}

test("S70-03: an element selects in the main window: a card, a row of a collapsed card, and one that is not on this canvas", async ({ page, context }) => {
  await setCard("Customer", { collapsed: true });
  const ids = [await entityId("Sales Order"), await attributeId("Customer", "email"), await entityId("Product")];
  await answered(context, ids);
  const window = await talkBeside(page, canvasUrl());
  await ask(window, "What is there?");
  await expectTurn(window, "done");
  const stored = fileHash();
  const at = page.url();
  await element(window, "Sales Order").click();
  await expectPanel(page, "entity:Sales Order");
  await expect(card(page, "Sales Order")).toBeInViewport();
  // the collapsed card opens in this browser only
  await element(window, "email").click();
  await expectPanel(page, "attribute:email");
  // Product has no card here: the panel shows it, the page stays
  await element(window, "Product").click();
  await expectPanel(page, "entity:Product");
  expect(page.url()).toBe(at);
  await expect(said(window)).toHaveCount(0);
  await expect(undoButton(page)).toBeDisabled();
  expect(fileHash(), "nothing was written").toBe(stored);
});

test("S70-03: an element that is gone, no canvas, no window: said under the answer", async ({ page, context }) => {
  await answered(context, [await entityId("Sales Order")]);
  const window = await talkBeside(page, canvasUrl());
  await ask(window, "What is there?");
  await expectTurn(window, "done");
  await deleteEntityAs("Sales Order");
  await page.reload();
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expect(card(page, "Sales Order")).toHaveCount(0);
  await element(window, "Sales Order").click();
  await expect(said(window)).toHaveText("Sales Order is no longer in the model.");
  await window.getByTestId("button-chat-show").click();
  await expect(said(window)).toHaveText("None of them is on this canvas.");
  await expect(veil(page)).toHaveCount(0);

  await page.goto(HOME);
  await expect(window.getByTestId("text-chat-subject")).toContainText("Whole model");
  await element(window, "Sales Order").click();
  await expect(said(window)).toHaveText("InfoMapper shows no canvas now. Open one there, then try again.");
  await page.close();
  await window.getByTestId("button-chat-show").click();
  await expect(said(window)).toContainText("No InfoMapper window of this workspace is open.");
  await expect(window.getByTestId("link-chat-open-app")).toHaveAttribute("href", HOME);
});

test("S70-03: «Show on canvas» marks what is here, counts the rest, writes nothing, and ends with Escape or a click", async ({ page, context }) => {
  const email = await attributeId("Customer", "email");
  await answered(context, [await tableId("customers"), email, await entityId("Product")]);
  const window = await talkBeside(page, canvasUrl());
  await ask(window, "Where does the e-mail come from?");
  await expectTurn(window, "done");
  const stored = fileHash();
  const show = window.getByTestId("button-chat-show");
  await show.click();
  await expect(veil(page)).toHaveAttribute("data-fade", /^lit:marks:/);
  await expect(veil(page)).toHaveAttribute("data-lit-cards", "2");
  await expect(page.getByTestId("lit-row-marked")).toHaveCount(1);
  await expect(page.getByTestId("chip-marks")).toContainText("Marked by the agent");
  await expect(said(window)).toHaveText("2 of 3 are on this canvas. Escape ends it.");

  // moving and zooming with the marks on commits nothing: the canvas, the Overview and the fading stay as they are
  await page.waitForTimeout(1000);
  const before = await counters(page);
  const empty = await emptySpot(page);
  await page.mouse.move(empty.x, empty.y);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(20, 10);
  await page.keyboard.down("Control");
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -20);
  await page.keyboard.up("Control");
  await page.waitForTimeout(500);
  expect(await counters(page), "commits while moving and zooming with the marks on").toEqual(before);
  await expect(veil(page)).toHaveCount(1);

  await page.keyboard.press("Escape");
  await expect(veil(page)).toHaveCount(0);
  await expect(said(window)).toHaveCount(0);
  await expect(page.getByTestId("chip-marks")).toHaveCount(0);
  await show.click();
  await expect(veil(page)).toHaveCount(1);
  await clickVisible(card(page, "Customer").locator(".c-head .c-l2"));
  await expect(veil(page)).toHaveCount(0);
  await expectPanel(page, "entity:Customer");
  await show.click();
  await expect(veil(page)).toHaveCount(1);
  await window.keyboard.press("Escape");
  await expect(veil(page)).toHaveCount(0);
  await expect(undoButton(page)).toBeDisabled();
  expect(fileHash(), "nothing was written").toBe(stored);
});

for (const who of ["a reader", "an archived workspace"] as const)
  test(`S70-03: ${who}: an element selects and marks as for anyone`, async ({ page, context }) => {
    await answered(context, [await entityId("Customer")]);
    await signInAs(page, "Łukasz");
    await openSettings(page);
    await turnOn(page);
    if (who === "a reader") await signInAs(page, "Kasia Zielińska");
    else await archive();
    await page.goto(canvasUrl());
    const window = await openChat(page);
    await connect(window);
    await expectState(window, "ready");
    await ask(window, "What is it?");
    await expectTurn(window, "done");
    const stored = fileHash();
    await element(window, "Customer").click();
    await expect(page.getByTestId("panel-inspector").getByTestId("panel-entity")).toBeVisible();
    await window.getByTestId("button-chat-show").click();
    await expect(veil(page)).toHaveAttribute("data-lit-cards", "1");
    await expect(said(window)).toHaveText("1 of 1 are on this canvas. Escape ends it.");
    expect(fileHash(), "nothing was written").toBe(stored);
  });
