// Slice 70's pictures for Łukasz, made in every full run on the demo: the chat's first screen, the key's dialog, agent access
// turned off, and the top bar at 1,280 px with «Ask the agent»; light and dark, the first screen also narrow; and the
// conversation beside a canvas, its answers the stub's (`provider.ts`), the key a made-up text; from step 4 an answer with
// links, a flow marked on the canvas beside the chat, a change list without ids and the conversations kept.

import { expect, test, type Page } from "./fixtures";
import { selectOnCanvas } from "./canvas";
import { attributeId, columnId, entityId } from "../slice-47/helpers";
import { ask, canvasUrl, expectState, expectTurn, HOME, loadModel, openChat, openSettings, signInAs, talkBeside, turn, turnOn } from "./helpers";
import { holdNext, stubProvider, streamInPage } from "./provider";

for (const theme of ["light", "dark"] as const)
  test(`S70: pictures of the chat's window, ${theme}`, async ({ page, context, baseURL }, info) => {
    await context.addCookies([{ name: "im-theme", value: theme, url: baseURL! }]);
    const shot = async (of: Page, name: string, clip?: { x: number; y: number; width: number; height: number }) => {
      const path = info.outputPath(`${name}-${theme}.png`);
      await of.screenshot({ path, clip });
      await info.attach(`${name}-${theme}`, { path, contentType: "image/png" });
    };
    await page.setViewportSize({ width: 1280, height: 770 });
    await signInAs(page, "Łukasz");
    await page.goto(HOME);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(page.getByTestId("button-ask-agent")).toBeVisible();
    await shot(page, "4-top-bar", { x: 0, y: 0, width: 1280, height: 160 });

    const window = await openChat(page);
    await window.setViewportSize({ width: 560, height: 860 });
    await expectState(window, "off");
    await shot(window, "3-access-off");
    await openSettings(page);
    await turnOn(page);
    await expectState(window, "no-key");
    await shot(window, "1-first-screen");
    await window.getByTestId("button-chat-connect").click();
    await expect(window.getByTestId("dialog-chat-key")).toBeVisible();
    await window.getByTestId("dialog-chat-key").evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    await shot(window, "2-key-dialog");
    await window.getByTestId("button-chat-key-cancel").click();
    await window.setViewportSize({ width: 390, height: 700 });
    await shot(window, "5-narrow");
  });

for (const theme of ["light", "dark"] as const)
  test(`S70: pictures of the conversation, ${theme}`, async ({ page, context, baseURL }, info) => {
    await context.addCookies([{ name: "im-theme", value: theme, url: baseURL! }]);
    const { entities, attributes } = await loadModel();
    const customer = entities.find((e) => e.name === "Customer")!;
    const link = (name: string) => `[${name}](im:${attributes.find((a) => a.entity_id === customer.id && a.name === name)!.id})`;
    const text = `**From the model:** ${`[Customer](im:${customer.id})`} is filled from two systems, CRM and the web shop.

| Attribute | Comes from | Status |
|---|---|---|
| ${link("customer_id")} | customers.cust_id | Approved |
| ${link("email")} | customers.email_addr, web_users.email | In review |

**Assumption:** an e-mail in both systems means the same person. The model has no rule for that.`;
    await stubProvider(
      context,
      { blocks: [{ tool: "get_element", input: { element_id: customer.id } }, { tool: "get_lineage", input: { element_id: customer.id } }], input: 6200, output: 240 },
      { blocks: [{ text }], input: 3900, cached: 6200, output: 410 },
      { status: 402, type: "billing_error" },
      { status: 529, type: "overloaded_error" },
      { status: 529, type: "overloaded_error" },
      { status: 529, type: "overloaded_error" },
    );
    const window = await talkBeside(page, canvasUrl());
    await window.setViewportSize({ width: 560, height: 860 });
    const shot = async (name: string) => {
      const path = info.outputPath(`${name}-${theme}.png`);
      // the development server's own badge covers the field's corner
      await window.evaluate(() => document.querySelector("nextjs-portal")?.remove());
      await window.screenshot({ path });
      await info.attach(`${name}-${theme}`, { path, contentType: "image/png" });
    };
    await selectOnCanvas(page, "Customer");
    await expect(window.getByTestId("text-chat-subject")).toContainText("About Customer");
    await shot("6-subject-selection");
    const release = await holdNext(window);
    await ask(window, "Where does this come from, and what does it feed?");
    await expect(window.getByTestId("button-chat-steps")).toContainText("Reading the model…");
    await shot("7-reading");
    release();
    await expectTurn(window, "done");
    await window.getByTestId("button-chat-steps").click();
    await window.getByTestId("text-chat-tokens").click();
    await shot("8-answer");
    await window.getByTestId("seg-chat-subject").locator('[data-value="model"]').click();
    await expect(window.getByTestId("text-chat-subject")).toContainText("Whole model");
    await shot("9-subject-whole-model");
    await streamInPage(window, "The model has three subject areas: customers, orders and products. Customers are");
    await ask(window, "What is in this model?");
    await expect(turn(window).getByTestId("text-chat-answer")).toContainText("Customers are");
    await window.getByTestId("button-chat-stop").click();
    await expectTurn(window, "stopped");
    await shot("10-stopped");
    for (const [name, title] of [["11-no-resources", "The provider has no resources left for this key"], ["12-overloaded", "The provider is overloaded"]] as const) {
      await window.getByTestId("button-chat-new").click();
      await ask(window, "What changes if I change this?");
      await expect(window.getByTestId("box-chat-problem")).toContainText(title, { timeout: 15_000 });
      await shot(name);
    }
    await window.setViewportSize({ width: 390, height: 700 });
    await shot("13-narrow");
  });

for (const theme of ["light", "dark"] as const)
  test(`S70: pictures of links, marks, a change list and the conversations, ${theme}`, async ({ page, context, baseURL }, info) => {
    await context.addCookies([{ name: "im-theme", value: theme, url: baseURL! }]);
    const id = {
      customer: await entityId("Customer"),
      email: await attributeId("Customer", "email"),
      key: await attributeId("Customer", "customer_id"),
      crm: await columnId("customers", "email_addr"),
      web: await columnId("web_users", "email"),
      order: await entityId("Sales Order"),
      product: await entityId("Product"),
    };
    const reads = (...ids: string[]) => ({ blocks: ids.map((element_id) => ({ tool: "get_element", input: { element_id } })), input: 9400, output: 180 });
    const at = (key: keyof typeof id) => `[x](im:${id[key]})`;
    const flow = `**From the model:** ${at("email")} of ${at("customer")} has two sources:

- ${at("crm")} from the CRM, approved
- ${at("web")} from the web shop, in review

${at("order")} reaches it through ${at("key")}. ${at("product")} has nothing to do with it.

**Assumption:** the CRM's address wins when the two differ. No rule says so.`;
    const list = `**A list of changes.** Nothing is changed in InfoMapper.

| Change | Element | What to do |
|---|---|---|
| update | ${at("email")} | Definition: “The address the customer is written to.” |
| update | ${at("customer")} | Grain: “One row per customer.” |
| add | customer_since | Date, may be empty; from customers.created_at |`;
    const provider = await stubProvider(context, reads(id.email, id.customer, id.crm, id.web, id.order, id.key, id.product), { blocks: [{ text: flow }], input: 3100, cached: 9400, output: 320 }, { blocks: [{ text: list }], input: 900, cached: 12500, output: 260 });
    const window = await talkBeside(page, canvasUrl());
    const shot = async (of: Page, name: string) => {
      const path = info.outputPath(`${name}-${theme}.png`);
      await of.evaluate(() => document.querySelector("nextjs-portal")?.remove());
      await of.screenshot({ path });
      await info.attach(`${name}-${theme}`, { path, contentType: "image/png" });
    };
    await window.setViewportSize({ width: 560, height: 860 });
    await page.setViewportSize({ width: 1280, height: 770 });
    await ask(window, "Where does the customer's e-mail come from?");
    await expectTurn(window, "done");
    await window.getByTestId("button-chat-show").click();
    await expect(window.getByTestId("text-chat-said")).toContainText("are on this canvas");
    await expect(page.getByTestId("chip-marks")).toBeVisible();
    await page.waitForTimeout(600);
    await shot(window, "14-answer-with-links");
    await shot(page, "15-marked-flow");
    await ask(window, "Prepare a change list");
    await expect(turn(window).getByTestId("text-chat-answer")).toContainText("A list of changes");
    await expect(turn(window).getByTestId("text-chat-answer")).not.toContainText(id.email);
    await shot(window, "16-change-list");
    await window.setViewportSize({ width: 390, height: 700 });
    await turn(window).evaluate((el) => el.scrollIntoView({ block: "start" }));
    await shot(window, "17-change-list-narrow");
    await window.setViewportSize({ width: 560, height: 860 });
    for (const question of ["Which attributes have no source?", "What identifies an order across the systems?"]) {
      await window.getByTestId("button-chat-new").click();
      await provider.answer({ blocks: [{ text: "None." }], input: 800, output: 40 });
      await ask(window, question);
      await expectTurn(window, "done");
    }
    await window.getByTestId("button-chat-conversations").click();
    await expect(window.getByTestId("button-chat-conversation")).toHaveCount(3);
    await window.getByTestId("panel-chat-conversations").evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    await shot(window, "18-conversations");
  });
