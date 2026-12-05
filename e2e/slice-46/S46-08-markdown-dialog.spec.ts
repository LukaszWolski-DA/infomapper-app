// Slice 46, Q8 (accepted in step 1, A8): the Markdown dialog opens at the click, saying "Preparing Markdown…" with Copy
// and Download not yet offered, and shows the text once it is made after the next paint; the text is the one slice 34
// made (its own specs check it). The figures before and after are S46-08-markdown.spec.ts (the measurement build).

import { openDocument } from "../slice-28/helpers";
import { markdownButton, markdownDialog, markdownText } from "../slice-34/helpers";
import { signInByName } from "../slice-26/helpers";
import { expect, test } from "./fixtures";

test.use({ seed: "docs" });

test("S46-08: the Markdown dialog opens at the click and shows its text once made", async ({ page }) => {
  await signInByName(page, "Łukasz");
  await openDocument(page);
  // what the dialog shows in the first frame after the click
  const first = await page.evaluate(
    () =>
      new Promise<{ dialog: boolean; preparing: string | null; text: boolean; copyDisabled: boolean | null }>((resolve) => {
        document.querySelector<HTMLElement>('[data-testid="button-markdown"]')!.click();
        requestAnimationFrame(() =>
          resolve({
            dialog: !!document.querySelector('[data-testid="dialog-markdown"]'),
            preparing: document.querySelector('[data-testid="text-markdown-preparing"]')?.textContent ?? null,
            text: !!document.querySelector('[data-testid="text-markdown"]'),
            copyDisabled: document.querySelector<HTMLButtonElement>('[data-testid="button-markdown-copy"]')?.disabled ?? null,
          }),
        );
      }),
  );
  expect(first).toEqual({ dialog: true, preparing: "Preparing Markdown…", text: false, copyDisabled: true });
  await expect(markdownDialog(page)).toBeVisible();
  expect((await markdownText(page)).length).toBeGreaterThan(100);
  await expect(page.getByTestId("text-markdown-preparing")).toHaveCount(0);
  await expect(page.getByTestId("button-markdown-copy")).toBeEnabled();
  await expect(page.getByTestId("button-markdown-download")).toBeEnabled();
  await expect(markdownButton(page)).toBeVisible();
});
