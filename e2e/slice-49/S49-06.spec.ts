// S49-06 (slice 49, AC-6, Q9; Łukasz's step 7 prompt): the bus matrix on the whole screen, an overlay over the canvas.
// "← Back" and Esc return to the canvas as it was (its selection and view); dimensions are upright columns about 32 px
// wide with their SCD type and the full name in a tooltip; the facts' column is sticky on the left and the heads on top;
// "Used by" under each column; hovering a cell tints its row and column and the cell a little more; 30 dimensions (the
// wide bus, test data only) fit 1,440 px without sideways scrolling. `SCREENS=<folder>` keeps screenshots.
import path from "node:path";
import { test, expect, type Page } from "./fixtures";
import { signInAs } from "../slice-00/helpers";
import { openStar } from "../slice-15b/helpers";
import { openBusMatrix } from "../slice-15d/helpers";
import { hydrated } from "../slice-09/helpers";
import { viewportTransform } from "../slice-05a/helpers";
import { WIDE_BUS_DIMENSIONS } from "../../src/modules/infocube/data/wide-bus";
import { clickVisible } from "../canvas-click";

const shot = async (page: Page, name: string) => {
  if (process.env.SCREENS) await page.screenshot({ path: path.join(process.env.SCREENS, `${name}.png`) });
};

test.describe("the wide bus", () => {
  test.use({ seed: "wide", viewport: { width: 1440, height: 900 } });

  test("S49-06: 30 dimensions fit 1,440 px; upright heads, sticky axes, Used by, the crosshair", async ({ page }) => {
    await signInAs(page, "Łukasz");
    await openStar(page);
    await hydrated(page);
    const dialog = await openBusMatrix(page);
    // the whole screen
    // the whole screen (once its opening animation has ended)
    await expect
      .poll(async () => {
        const b = (await dialog.boundingBox())!;
        return [b.x, b.y, b.width, b.height].map(Math.round);
      })
      .toEqual([0, 0, 1440, 900]);
    // the star's 3 and the wide bus's 30 dimensions, the star's 2 and the wide bus's 8 facts
    await expect(dialog.getByTestId("bus-dimension")).toHaveCount(3 + WIDE_BUS_DIMENSIONS.length);
    await expect(dialog.getByTestId("bus-fact")).toHaveCount(2 + 8);
    // no sideways scrolling
    const scroll = await dialog.getByTestId("bus-matrix").evaluate((e) => [e.scrollWidth, e.clientWidth]);
    expect(scroll[0]).toBeLessThanOrEqual(scroll[1]!);

    // a head: about 32 px wide, upright, its name and SCD type, the full name in its tooltip
    const head = dialog.getByTestId("bus-dimension").filter({ hasText: "Dim Payment Method" });
    expect(Math.round((await head.boundingBox())!.width)).toBe(32);
    await expect(head).toHaveText(/^Dim Payment Method\s*SCD [0-2]$/);
    await expect(head).toHaveAttribute("title", /^Dim Payment Method · SCD [0-2]$/);
    expect(await head.locator("div").first().evaluate((e) => getComputedStyle(e).writingMode)).toBe("vertical-rl");
    // sticky: the facts' column on the left, the heads on top
    expect(await dialog.getByTestId("bus-fact").first().locator("th").evaluate((e) => getComputedStyle(e).position)).toBe("sticky");
    expect(await head.evaluate((e) => getComputedStyle(e).position)).toBe("sticky");
    // Used by: conformed, one fact and unused, as before
    const usedBy = (name: string) => dialog.locator(`[data-testid="bus-used-by"][data-dimension-id="${(name)}"]`);
    const idOf = (name: string) => dialog.getByTestId("bus-dimension").filter({ hasText: name }).getAttribute("data-entity-id");
    await expect(usedBy((await idOf("Dim Store"))!)).toHaveText(/^8 facts\s*conformed$/);
    await expect(usedBy((await idOf("Dim Weather"))!)).toHaveText("unused");
    await shot(page, "bus-wide-1440");

    // the crosshair: the cell, its row and its column; nothing else
    const fact = dialog.getByTestId("bus-fact").filter({ hasText: "Fact Returns" });
    const factId = await fact.getAttribute("data-entity-id");
    const dimId = (await idOf("Dim Store"))!;
    const cell = fact.locator(`[data-testid="bus-cell"][data-dimension-id="${dimId}"]`);
    await cell.hover();
    await expect(cell).toHaveAttribute("data-hl", "cell");
    await expect(fact.locator("th")).toHaveAttribute("data-hl", "line");
    await expect(fact.locator('[data-testid="bus-cell"]').first()).toHaveAttribute("data-hl", "line");
    await expect(dialog.locator(`[data-testid="bus-cell"][data-dimension-id="${dimId}"]`).first()).toHaveAttribute("data-hl", /line|cell/);
    await expect(usedBy(dimId)).toHaveAttribute("data-hl", "line");
    await expect(dialog.getByTestId("bus-fact").filter({ hasText: "Fact Payments" }).locator('[data-testid="bus-cell"]').last()).not.toHaveAttribute("data-hl");
    const [tint, dark, plain] = await Promise.all([
      fact.locator('[data-testid="bus-cell"]').first().evaluate((e) => getComputedStyle(e).backgroundColor),
      cell.evaluate((e) => getComputedStyle(e).backgroundColor),
      dialog.getByTestId("bus-fact").filter({ hasText: "Fact Payments" }).locator('[data-testid="bus-cell"]').last().evaluate((e) => getComputedStyle(e).backgroundColor),
    ]);
    expect(new Set([tint, dark, plain]).size).toBe(3);
    await shot(page, "bus-wide-hover");
    expect(factId).toBeTruthy();
    // leaving the table clears it
    await dialog.getByRole("heading", { name: "Bus matrix" }).hover();
    await expect(dialog.locator("[data-hl]")).toHaveCount(0);
  });
});

test.describe("the star", () => {
  test.use({ seed: "star" });

  test("S49-06: ← Back and Esc return to the canvas as it was: its selection and view", async ({ page }) => {
    await signInAs(page, "Łukasz");
    await openStar(page);
    await hydrated(page);
    await clickVisible(page.getByTestId("card-entity").filter({ has: page.getByTestId("card-name").getByText("Fact Sales", { exact: true }) }).getByTestId("card-name"));
    const title = page.getByTestId("inspector-body").getByTestId("panel-title");
    await expect(title).toHaveText("Fact Sales");
    const view = await viewportTransform(page);
    const url = page.url();

    let dialog = await openBusMatrix(page);
    await shot(page, "bus-star");
    await dialog.getByTestId("button-bus-close").click();
    await expect(dialog).toHaveCount(0);
    await expect(title).toHaveText("Fact Sales");
    expect(await viewportTransform(page)).toEqual(view);
    expect(page.url()).toBe(url);

    dialog = await openBusMatrix(page);
    await expect(dialog.getByTestId("button-bus-close")).toHaveText("← Back");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(title).toHaveText("Fact Sales");
    expect(await viewportTransform(page)).toEqual(view);
    expect(page.url()).toBe(url);
  });
});
