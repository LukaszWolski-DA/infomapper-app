// The base of every spec's `test` (slice 69, S69-07): it collects the Content Security Policy's violations on every page,
// popup and window of the test, of a second person's context too, and fails the test on one. Nothing is excused quietly: a
// test that breaks the policy on purpose takes its violations itself (`takeViolations`), and says why.
//
// A violation is what the browser writes to the console, which Playwright gives from a page's first moment on, also for a
// popup and with JavaScript off. `tests/e2e-base-guard.test.ts` fails a spec that takes its `test` from Playwright.
//
// Everything else of Playwright is handed on, so a file outside the fixtures imports from here only.

import { test as playwright, type Browser, type BrowserContext, type ConsoleMessage } from "@playwright/test";

export * from "@playwright/test";

const seen = new WeakMap<BrowserContext, string[]>();
let current: BrowserContext[] = [];

/** Firefox also writes a note that it ignores `'self'` beside `'strict-dynamic'`, as the standard says: nothing is blocked. */
const isViolation = (m: ConsoleMessage) => /content[ -]security[ -]policy/i.test(m.text()) && !/Ignoring .*strict-dynamic/i.test(m.text());

function watch(context: BrowserContext): void {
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
    watch(context);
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
      watch(context);
      await use();
      const violations = current.flatMap((c) => takeViolations(c));
      if (violations.length) throw new Error(`The Content Security Policy was violated (${violations.length}):\n${[...new Set(violations)].join("\n")}`);
    },
    { auto: true },
  ],
});
