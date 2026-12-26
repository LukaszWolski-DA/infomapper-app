// S69-07 (D-T1): every page and window carries the Content Security Policy with a nonce of its own and breaks no rule of it
// (`e2e/base.ts` fails this and every other spec on a violation); what the policy is for is blocked. The answers of a
// resource (a thumbnail's drawing, an export's file) and of the agents' endpoint are no pages and carry none. The
// production build's policy, without the development server's additions, is `e2e/slice-29/S69-smoke-policy.spec.ts`.

import { DEMO_DOCUMENT_NAMES, laidOut, formUrl, storedDocument, viewUrl } from "../slice-25/helpers";
import { figureImages } from "../slice-27/helpers";
import { exampleCanvasUrl, openExampleFromMenu } from "../slice-48/helpers";
import { catalogUrl, drawer, grantCatalogLicence, openWindowFromTab, RETAIL, resultRows, rowNamed, signInTo } from "./helpers";
import { nonceOf, policyOf, expectBlocked } from "./policy";
import { expect, testWithDemo as test, type Page } from "./fixtures";
import { canvasUrl, projectPath } from "../slice-60/helpers";

test("S69-07: every page and window has its policy and keeps to it", async ({ page }) => {
  test.setTimeout(240_000);
  await grantCatalogLicence();
  const nonces = new Set<string>();
  const checked = async (p: Page, url: string, testId: string) => {
    const answer = (await p.goto(url))!;
    const policy = policyOf(answer.headers());
    expect(policy, url).toContain("script-src 'self' 'nonce-");
    // slice 70: one page may reach the AI provider too, the chat's
    expect(policy, url).toMatch(url.endsWith("/ask") ? /connect-src 'self' ws:\/\/[^ ;]+ https:\/\/api\.anthropic\.com;/ : /connect-src 'self' ws:\/\/[^ ;]+;/);
    expect(policy, url).toContain("frame-ancestors 'none'");
    nonces.add(nonceOf(policy));
    await expect(p.getByTestId(testId).first(), url).toBeVisible();
    // Next.js has put this answer's nonce on every script of the page it sent
    const scripts = (await answer.text()).match(/<script\b[^>]*>/g) ?? [];
    expect(scripts.length, url).toBeGreaterThan(0);
    expect(scripts.filter((s) => !s.includes(`nonce="${nonceOf(policy)}"`) && !s.includes('type="application/json"')), url).toEqual([]);
  };
  const doc = (await storedDocument(DEMO_DOCUMENT_NAMES.shared))!;
  const home = `/w/${RETAIL}`;

  const outside: [string, string][] = [["/sign-in", "button-dev-user"], ["/invite/not-a-link", "page-invite"], ["/reset/not-a-link", "page-reset"]];
  for (const [url, id] of outside) await checked(page, url, id);
  await signInTo(page, "Łukasz");
  const inside: [string, string][] = [
    ["/", "page-landing"],
    ["/infolabs", "page-infolabs"],
    [home, "page-workspace-home"],
    ...["conventions", "docs", "baselines", "people", "settings"].map((t): [string, string] => [`${home}?tab=${t}`, "page-workspace-home"]),
    [projectPath(), "page-project-home"],
    [`${home}/ask`, "page-agent"],
    [canvasUrl(), "area-canvas"],
    [formUrl(doc.id), "page-document-editor"],
    [catalogUrl({ q: "customer" }), "row-catalog-result"],
    ["/no/such/page", "page-not-found"],
    [`${home}/p/no-such-project`, "bar-top"],
    [exampleCanvasUrl("Learn: A Getting started", "Overview: logical model"), "area-canvas"],
  ];
  for (const [url, id] of inside) await checked(page, url, id);
  expect(nonces.size).toBe(outside.length + inside.length);

  // the document page: Paged.js's pages, their figures as images with their fonts, and the browser's print
  await checked(page, viewUrl(doc.id), "document-pages");
  const pages = await laidOut(page);
  expect(pages).toBeGreaterThan(1);
  for (const image of await figureImages(page)) expect(image).toBeTruthy();
  expect((await page.pdf()).length).toBeGreaterThan(20_000);

  // the windows: a canvas, the help's example, InfoCatalog's details
  await page.goto(canvasUrl());
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  const canvasWindow = await openWindowFromTab(page, "Customer & orders");
  const example = await openExampleFromMenu(page);
  await expect(example.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await page.getByTestId("button-help").click();
  await expect(page.getByTestId("help-page")).toBeVisible();
  await page.getByTestId("button-help-close").click();
  await page.goto(catalogUrl({ q: "Customer", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  await rowNamed(page, "entity", "Customer").click();
  const [details] = await Promise.all([page.waitForEvent("popup"), drawer(page).getByTestId("button-drawer-window").click()]);
  await expect(details.getByTestId("text-drawer-name")).toHaveText("Customer");
  for (const w of [canvasWindow, example, details]) await w.close();
});

test("S69-07: another host, an added script and another host's script are blocked", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(canvasUrl());
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expectBlocked(page);
});

test("S69-07: a resource and the agents' endpoint carry no policy; the caller cannot bring one", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(projectPath());
  const href = await page.getByTestId("tile-thumbnail").first().locator("use").getAttribute("href");
  const drawing = await page.request.get(href!.split("#")[0]!);
  expect([drawing.status(), policyOf(drawing.headers())]).toEqual([200, ""]);
  expect(policyOf((await page.request.post("/mcp", { data: {} })).headers())).toBe("");
  const answer = await page.request.get("/sign-in", { headers: { "content-security-policy": "script-src 'nonce-mine'" } });
  expect(policyOf(answer.headers())).not.toContain("nonce-mine");
  expect(await answer.text()).not.toContain('nonce="mine"');
});
