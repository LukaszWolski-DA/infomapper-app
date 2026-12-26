// S69-07 on the production build (slice 69, D-T1), where the policy has none of the development server's additions: its
// text on every kind of page, what it blocks, and the one page without a nonce. That page is Next.js's own, made at build
// time and answered when the server cannot make a page at all: its scripts are blocked, its text shows, and its «Reload» is
// a form's button, so it works without them.

import fs from "node:fs";
import { expect, takeViolations, test } from "../base";
import { expectBlocked, nonceOf, policyOf } from "../slice-69/policy";
import { firstCanvas, PEOPLE, query, signIn, workspaceId } from "./helpers";

const POLICY =
  "default-src 'self'; script-src 'self' 'nonce-{n}'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' data:; " +
  "connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

test("every kind of page has the policy, as it is written, and keeps to it", async ({ page, baseURL }) => {
  test.skip(!process.env.PG_SERVE, "a production build only: dev:pg adds the development server's parts");
  const ws = await workspaceId("Retail Co – DWH");
  const { projectId, canvasId } = await firstCanvas("Retail Co – DWH");
  const [doc] = await query<{ id: string }>("select id from document_definition where workspace_id = $1 and deleted_at is null and shared order by created_at, id limit 1", [ws]);
  const checked = async (url: string, testId: string, expected = POLICY) => {
    const policy = policyOf((await page.goto(url))!.headers());
    expect(policy.replace(nonceOf(policy), "{n}"), url).toBe(expected);
    await expect(page.getByTestId(testId).first(), url).toBeVisible();
  };
  await checked("/sign-in", "panel-account-sign-in");
  await checked("/invite/not-a-link", "page-invite");
  await signIn(page, PEOPLE.lukasz);
  await checked("/?to=apps", "page-landing");
  await checked(`/w/${ws}`, "page-workspace-home");
  await checked(`/w/${ws}/p/${projectId}`, "page-project-home");
  await checked(`/w/${ws}/p/${projectId}/c/${canvasId}`, "area-canvas");
  await expect(page.locator(".react-flow__node").first()).toBeVisible();
  await checked(`/w/${ws}/d/${doc!.id}/view`, "document-pages");
  await expect(page.getByTestId("document-pages")).toHaveAttribute("data-state", "done", { timeout: 30_000 });
  await checked("/no/such/page", "page-not-found");
  // slice 70: the chat's address alone may reach the provider; this server lets no agent read, so its page is «not found»
  await checked(`/w/${ws}/ask`, "page-not-found", POLICY.replace("connect-src 'self'", "connect-src 'self' https://api.anthropic.com"));
  await page.goto(`/w/${ws}`);
  await expectBlocked(page);

  // the page made at build time, answered with the policy a page gets
  const file = ".next/server/app/_global-error.html";
  const html = fs.readFileSync(file, "utf8");
  const policy = policyOf((await page.request.get("/sign-in")).headers());
  const url = new URL("/w/broken?a=1", baseURL).href;
  let times = 0;
  await page.route((u) => u.pathname === "/w/broken", (route) => (times++, route.fulfill({ status: 500, contentType: "text/html", headers: { "content-security-policy": policy }, body: html })));
  await page.goto(url);
  const text = page.getByRole("heading", { name: "This page couldn’t load" });
  await expect(text).toBeVisible();
  await page.getByRole("button", { name: "Reload" }).click();
  await expect.poll(() => times).toBe(2);
  expect(new URL(page.url()).pathname).toBe("/w/broken");
  await expect(text).toBeVisible();
  // on purpose: this page's own scripts have no nonce, so the browser blocks and reports them
  await expect.poll(() => takeViolations(page.context()).filter((v) => /script-src/.test(v)).length).toBeGreaterThan(0);
});
