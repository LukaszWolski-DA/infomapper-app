// The base of every spec's `test` (slice 69, S69-07): it collects the Content Security Policy's violations on every page,
// popup and window of the test, of a second person's context too, and fails the test on one. Nothing is excused quietly: a
// test that breaks the policy on purpose takes its violations itself (`takeViolations`), and says why.
//
// A violation is what the browser writes to the console, which Playwright gives from a page's first moment on, also for a
// popup and with JavaScript off. `tests/e2e-base-guard.test.ts` fails a spec that takes its `test` from Playwright.
//
// Since slice 70 it also fails a test when a page other than the chat's reached the AI provider: the policy should have
// stopped it. (A request the policy blocks never finishes.)
//
// Everything else of Playwright is handed on, so a file outside the fixtures imports from here only.

import { test as playwright, type Browser, type BrowserContext, type ConsoleMessage, type Page } from "@playwright/test";

export * from "@playwright/test";

const seen = new WeakMap<BrowserContext, string[]>();
let current: BrowserContext[] = [];

const isViolation = (m: ConsoleMessage) => /content[ -]security[ -]policy/i.test(m.text()); // with hyphens in Firefox

/** Keeps the blobs a page made while their addresses hold, for `blobText`. */
function keepBlobs(): void {
  const kept = new Map<string, Blob>();
  (window as unknown as { __blobs?: Map<string, Blob> }).__blobs = kept;
  const { createObjectURL, revokeObjectURL } = URL;
  URL.createObjectURL = (o: Blob | MediaSource) => {
    const url = createObjectURL.call(URL, o);
    if (o instanceof Blob) kept.set(url, o);
    return url;
  };
  URL.revokeObjectURL = (url: string) => {
    kept.delete(url);
    revokeObjectURL.call(URL, url);
  };
}

/** The text of an image or a file the page made itself (`blob:…`, a fragment ignored). Not by `fetch`: the policy blocks it. */
export const blobText = (page: Page, url: string): Promise<string> =>
  page.evaluate(async (u) => {
    const blob = (window as unknown as { __blobs: Map<string, Blob> }).__blobs.get(u.split("#")[0]!);
    if (!blob) throw new Error(`The page holds no blob at ${u}`);
    return blob.text();
  }, url);

async function watch(context: BrowserContext): Promise<void> {
  if (!current.includes(context)) current.push(context);
  if (seen.has(context)) return;
  const list: string[] = [];
  seen.set(context, list);
  context.on("console", (m) => {
    if (!isViolation(m)) return;
    let at = "?";
    try {
      at = new URL(m.page()?.url() ?? "").pathname;
    } catch {}
    list.push(`${at}: ${m.text().slice(0, 600)}`);
  });
  context.on("requestfinished", (r) => {
    if (new URL(r.url()).host !== "api.anthropic.com") return;
    let at = "?";
    try {
      at = new URL(r.frame().url()).pathname;
    } catch {}
    if (!/^\/w\/[^/]+\/ask$/.test(at)) list.push(`${at}: reached the AI provider, which only the chat's page may`);
  });
  await context.addInitScript(keepBlobs);
}

const PATCHED = Symbol("policy watch");

/** Every context the browser makes from now on (`newPage` makes one too). */
function watchBrowser(browser: Browser): void {
  const b = browser as Browser & { [PATCHED]?: true };
  if (b[PATCHED]) return;
  b[PATCHED] = true;
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (...args: Parameters<Browser["newContext"]>) => {
    const context = await newContext(...args);
    await watch(context);
    return context;
  };
}

/** The violations of a context so far, taken off its list: a test that breaks the policy on purpose reads them itself. */
export const takeViolations = (context: BrowserContext): string[] => (seen.get(context) ?? []).splice(0);

export const test = playwright.extend<{ policyWatch: void }>({
  policyWatch: [
    async ({ browser, context }, use) => {
      current = [];
      watchBrowser(browser);
      await watch(context);
      await use();
      const violations = current.flatMap((c) => takeViolations(c));
      if (violations.length) throw new Error(`The Content Security Policy was violated (${violations.length}):\n${[...new Set(violations)].join("\n")}`);
    },
    { auto: true },
  ],
});
