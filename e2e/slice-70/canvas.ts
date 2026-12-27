// Selecting on the canvas beside the chat (slice 70): a card by its header, alone or added with Ctrl.

import { clickVisible } from "../canvas-click";
import { card } from "../slice-01a/helpers";
import type { Page } from "../base";

export async function selectOnCanvas(page: Page, name: string, how: "alone" | "add" = "alone"): Promise<void> {
  const head = card(page, name).locator(".c-head .c-l2");
  if (how === "alone") return clickVisible(head);
  await page.keyboard.down("Control");
  await clickVisible(head);
  await page.keyboard.up("Control");
}
