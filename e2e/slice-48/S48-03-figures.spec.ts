// S48-03's figures (step 3b; AC-3, H2.3, H3.1, H5.6): each of the ten term topics shows its canvas of the example under
// "In the example", drawn by the documents' figure engine with IBM Plex embedded, its caption the canvas's name; a guide
// and a module show none. For everyone: no licence, any organization and role, in the example window too. A figure that
// cannot be drawn says so and the rest of the page works. The file `/help/figure/{topic}` answers 401 without a session.
// SCREENS=<folder> saves Role-playing dimensions with its figure.

import seed from "../../src/data/example/example-db.json";
import { exampleId } from "../../src/data/example/ids";
import { HELP_TOPICS, topicCanvas } from "../../src/domain/help/topics";
import { blobText } from "../base";
import { signInAs } from "../slice-00/helpers";
import { test, expect, type Page } from "./fixtures";
import { exampleCanvasUrl, openExampleFromMenu } from "./helpers";

const TERMS = HELP_TOPICS.filter((t) => t.kind === "term");
const help = (page: Page) => page.getByTestId("help-page");
const topic = (page: Page, id: string) => page.getByTestId("help-topic").and(page.locator(`[data-topic="${id}"]`));
const figure = (page: Page) => page.getByTestId("help-figure");
/** The canvas a topic's figure is drawn from and its "Open in example" opens, by the seed's key. */
const canvasOf = (key: string) => seed.canvas.find((c) => c.id === exampleId(`canvas:${key}`))!;

/** The figure's image drawn: decoded, its caption, and the SVG it shows (the blob's text). */
async function drawnFigure(page: Page) {
  await expect(figure(page)).toHaveAttribute("data-state", "drawn");
  const img = page.getByTestId("help-figure-image");
  await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const svg = await blobText(page, await img.evaluate((el) => (el as HTMLImageElement).src));
  return { caption: await page.getByTestId("help-figure-caption").textContent(), svg };
}

/** The names of the cards on a canvas of the example, by its id (slice 55: a requirement card by its key). */
const cardNames = (canvasId: string) =>
  seed.canvas_item
    .filter((i) => i.canvas_id === canvasId)
    .map((i) =>
      i.requirement_id
        ? seed.requirement.find((r) => r.id === i.requirement_id)!.key
        : [...seed.entity, ...seed.source_table].find((x) => x.id === (i.entity_id ?? i.source_table_id))!.name,
    );

for (const person of ["Łukasz", "Kasia Zielińska", "Marek Lis"] as const) {
  test(`S48-03: every term topic shows its canvas of the example as a figure, as ${person}; a guide and a module none`, async ({ page }) => {
    await signInAs(page, person);
    await page.goto("/");
    await page.getByTestId("button-help").click();
    await expect(help(page)).toHaveAttribute("data-topic", "a_orgs");
    await expect(figure(page)).toHaveCount(0);
    for (const t of TERMS) {
      await topic(page, t.id).click();
      await expect(help(page)).toHaveAttribute("data-topic", t.id);
      const { caption, svg } = await drawnFigure(page);
      const canvas = canvasOf(topicCanvas(t)!);
      expect(caption).toBe(canvas.name.replace(/^Topic: /, ""));
      // the canvas "Open in example" opens, with its cards; IBM Plex embedded
      await expect(page.getByTestId("help-open-note")).toContainText(`on the canvas ${canvas.name}`);
      for (const name of cardNames(canvas.id)) expect(svg, `${t.id}: ${name}`).toContain(name);
      expect(svg).toContain("@font-face{font-family:'IBM Plex Sans'");
      // under "In the example", before the button
      await expect(page.getByTestId("help-example").getByTestId("help-figure")).toHaveCount(1);
    }
    await topic(page, "m_infocube").click();
    await expect(help(page)).toHaveAttribute("data-topic", "m_infocube");
    await expect(figure(page)).toHaveCount(0);
  });
}

test("S48-03: the figure in the example window too", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto("/");
  const popup = await openExampleFromMenu(page);
  await popup.getByTestId("button-help").click();
  await topic(popup, "roles").click();
  const { caption, svg } = await drawnFigure(popup);
  expect(caption).toBe("Role-playing dimensions");
  for (const name of ["Dim Station", "Fact Rental", "Dim Date"]) expect(svg).toContain(name);
});

test("S48-03: a figure that cannot be drawn says so; the rest of the page works", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto("/");
  await page.route("**/help/figure/roles", (route) => route.fulfill({ status: 500, body: "" }));
  await page.getByTestId("button-help").click();
  await topic(page, "roles").click();
  await expect(figure(page)).toHaveAttribute("data-state", "failed");
  await expect(page.getByTestId("help-figure-failed")).toHaveText("The figure could not be drawn.");
  await expect(page.getByTestId("help-notes")).toBeVisible();
  // another topic draws its own; Open in example still opens the topic's place
  await topic(page, "scd").click();
  await drawnFigure(page);
  await topic(page, "roles").click();
  await expect(page.getByTestId("help-figure-failed")).toBeVisible();
  const [popup] = await Promise.all([page.waitForEvent("popup"), page.getByTestId("button-help-open-in-example").click()]);
  await expect(popup).toHaveURL(new RegExp(exampleCanvasUrl("Learn: G InfoCube", "Topic: Role-playing dimensions")));
  // the failure is asked again once the file answers
  await page.unroute("**/help/figure/roles");
  await topic(page, "scd").click();
  await topic(page, "roles").click();
  await drawnFigure(page);
});

test("S48-03: the figure's file answers 401 without a session, 404 for a topic without a figure", async ({ page, browser }) => {
  const outside = await browser.newContext();
  expect((await outside.request.get("/help/figure/roles", { maxRedirects: 0 })).status()).toBe(401);
  await outside.close();
  await signInAs(page, "Marek Lis");
  expect((await page.request.get("/help/figure/roles")).status()).toBe(200);
  expect((await page.request.get("/help/figure/a_orgs")).status()).toBe(404);
});

test("S48-03: Role-playing dimensions with its figure (SCREENS)", async ({ page }) => {
  test.skip(!process.env.SCREENS, "screenshots only with SCREENS=<folder>");
  await signInAs(page, "Marek Lis");
  await page.goto("/");
  await page.getByTestId("button-help").click();
  await topic(page, "roles").click();
  await drawnFigure(page);
  await page.getByTestId("help-example").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${process.env.SCREENS}/s48-help-roles-figure.png` });
});

