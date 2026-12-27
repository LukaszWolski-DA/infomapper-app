// S70-03 (AC-4), the subject: the chat's window knows what the main window shows and has selected, says so before the
// question is sent, and sends exactly that. «Stay with this» holds it; the main window used last leads. (An element of an
// answer that selects comes with step 4.)

import { selectOnCanvas } from "./canvas";
import { expect, test, type Page } from "./fixtures";
import { ask, canvasUrl, expectTurn, HOME, SEED_IDS, talkBeside, turn } from "./helpers";
import { stubProvider } from "./provider";

const line = (window: Page) => window.getByTestId("text-chat-subject");
const part = (window: Page, scope: string) => window.getByTestId("seg-chat-subject").locator(`[data-value="${scope}"]`);
const FREE = "You can still name anything else in your question";
const subjectOf = (body: { messages: { content: unknown[] }[] }) => JSON.parse(/^<subject>(.*)<\/subject>$/.exec((body.messages.at(-1)!.content[0] as { text: string }).text)![1]!) as Record<string, unknown>;

test("S70-03: the line follows the canvas's selection, and the question carries it", async ({ page, context }) => {
  const provider = await stubProvider(context, { blocks: [{ text: "One." }] }, { blocks: [{ text: "Two." }] }, { blocks: [{ text: "Three." }] });
  const window = await talkBeside(page, canvasUrl());
  await expect(line(window)).toHaveText(`About This canvas: Customer & orders · ${FREE}`);
  await expect(part(window, "selection")).toBeDisabled();
  await expect(part(window, "canvas")).toHaveAttribute("aria-pressed", "true");

  await selectOnCanvas(page, "Customer");
  await expect(line(window)).toHaveText(`About Customer · ${FREE}`);
  await expect(part(window, "selection")).toHaveText("Selection (1)");
  await selectOnCanvas(page, "Sales Order", "add");
  await expect(line(window)).toHaveText(`About Customer, Sales Order · ${FREE}`);
  await ask(window, "Check these together.");
  await expectTurn(window, "done");
  await expect(turn(window).getByTestId("text-chat-about")).toHaveText("About Customer, Sales Order");
  expect(subjectOf(provider.sent[0]!)).toMatchObject({ workspace: "Retail Co – DWH", about: "selection", more: 0, elements: [{ kind: "entity", id: expect.any(String), name: "Customer" }, { kind: "entity", name: "Sales Order" }] });

  // the whole model by hand, until something else is selected
  await part(window, "model").click();
  await expect(line(window)).toHaveText("About Whole model · a larger question: it reads more and uses more tokens");
  await ask(window, "And in all?");
  await expect(turn(window).getByTestId("text-chat-answer")).toHaveText("Two.");
  expect(subjectOf(provider.sent[1]!)).toEqual({ date: expect.stringMatching(/^\d{4}-\d\d-\d\d$/), workspace: "Retail Co – DWH", about: "model" });
  await selectOnCanvas(page, "Customer");
  await expect(line(window)).toHaveText(`About Customer · ${FREE}`);

  // held, whatever is selected; let go, it is the selection of now
  await window.getByTestId("button-chat-stay").click();
  await expect(line(window)).toHaveText("About Customer · stays, whatever you select");
  await selectOnCanvas(page, "Sales Order");
  await expect(part(window, "selection")).toHaveAttribute("aria-pressed", "false");
  await expect(line(window)).toHaveText("About Customer · stays, whatever you select");
  await ask(window, "Still this one?");
  await expect(turn(window).getByTestId("text-chat-answer")).toHaveText("Three.");
  expect(subjectOf(provider.sent[2]!)).toMatchObject({ elements: [{ name: "Customer" }] });
  await window.getByTestId("button-chat-stay").click();
  await expect(line(window)).toHaveText(`About Sales Order · ${FREE}`);
});

test("S70-03: the main window used last leads; the project home and the workspace home; no window left", async ({ page, context }) => {
  const window = await talkBeside(page, canvasUrl());
  await expect(line(window)).toContainText("This canvas: Customer & orders");
  const second = await context.newPage();
  await second.goto(`${HOME}/p/${SEED_IDS.projCustomer360}`);
  await expect(second.getByTestId("button-back")).toBeVisible();
  await second.getByTestId("bar-top").click({ position: { x: 5, y: 5 } });
  await expect(line(window)).toContainText("This project: Customer 360");
  await expect(part(window, "canvas")).toBeDisabled();
  await selectOnCanvas(page, "Customer");
  await expect(line(window)).toContainText("About Customer ·");
  await page.goto(HOME);
  await expect(line(window)).toContainText("Whole model");
  await second.getByTestId("bar-top").click({ position: { x: 5, y: 5 } });
  await expect(line(window)).toContainText("This project: Customer 360");
  await page.close();
  await second.close();
  await expect(line(window)).toContainText("This project: Customer 360");
  // a chat window loaded alone knows of nothing
  await window.reload();
  await expect(window.getByTestId("button-chat-connect")).toBeVisible();
});
