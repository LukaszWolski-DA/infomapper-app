// The base of every fixture that reseeds (fix/write-after-reseed): before a test's pages close, and so before the next
// test's reseed, it waits until no save is on its way. A save still on its way when the next test reseeded wrote the
// earlier test's whole file over the fresh seed, or landed on the fresh seed itself (the seed's ids and versions are the
// same every time): S11-08 found S11-07's rename and names switch in PR 66's full run 44043914367
// (docs/known-limitations.md).
//
// "On its way" is what a page counts (leave-guard's `track`: the save chain and the canvas's queue, read through the
// test hook `window.__imSavesOnTheWay`) and every POST the default context has sent and not yet had answered (server
// actions outside the chain, the import's upload, the sign-in), until its page has loaded a new document: the browser
// abandons a request of the document it leaves, and Playwright never reports that request's end (a sign-in as another
// person or a `page.goto` right after a save, in S3B-02, S3B-12, S25-02 and others). No test's assertions change: the
// wait is after the test.
//
// A page that does not answer (fix/e2e-s41-05-popup: S41-05's main page froze in a full run, and the wait's evaluate never
// returned, so the teardown took the test's whole timeout again) is asked only for the time left of the wait; then its
// save check is skipped, said in a warning and in a test annotation ("page not answering: save check skipped after
// {n} s"), and its requests no longer count. The fixture also records the test's pages' crashes, page errors and console
// errors, attached to a failed test as "page-events", which tells a renderer crash from a hang.
//
// A skipped page is then asked to pause (fix/e2e-freeze-stack): Debugger.pause through the DevTools session the fixture
// opened on each of the test's pages when it appeared, with the Debugger enabled then (Chromium refuses a pause while the
// Debugger is off, and an enable sent to a page already looping waits behind the loop). It waits at most
// `PAUSE_TIMEOUT_MS`. A page whose script runs pauses at once: its stack (function, file, line, column per frame) is
// attached as "page-stack". A page that does not pause is not running script: it is stuck outside it (style or layout of
// the page, or the browser), annotated "no pause: script not running". The trap is scoped (e2e/pause-trap.ts): by default
// only InfoCatalog's spec folders (slice-39 to slice-45), where both freezes happened, the help's (slice-48, since
// chore/pause-trap-slice-48) and the self-check; E2E_PAUSE_TRAP=all
// turns it on for every test, and MEASURE=1 off, so no timing runs with the Debugger on. A skipped page outside the trap
// gets only the "not answering" annotation.

import { test as base, type BrowserContext, type Page, type Request, type TestInfo } from "@playwright/test";
import { beginCanvasWatch, finishCanvasWatch, watchCanvasScrolls, watchNewContexts } from "./canvas-scroll-watch";
import { pauseTrapOn } from "./pause-trap";

/** How long the wait may take before the test goes on anyway, with a warning (a save held on purpose and never let go). */
export const SETTLE_TIMEOUT_MS = 10_000;

/** After a page's save check was skipped, how long the other pages may still be asked. */
const SKIP_GRACE_MS = 1_000;

/** How long a skipped page may take to pause (a page stuck outside script never does). */
export const PAUSE_TIMEOUT_MS = 5_000;

type Session = Awaited<ReturnType<BrowserContext["newCDPSession"]>>;
/** Each watched page's DevTools session, opened when the page appeared, with the Debugger enabled. */
const debuggers = new WeakMap<Page, Promise<Session | null>>();

/** Enables the Debugger on a context's pages, popups included, as each appears (the fixture calls it where `pauseTrapOn`). */
export function watchDebugger(context: BrowserContext): void {
  const watch = (page: Page) => {
    if (debuggers.has(page)) return;
    debuggers.set(
      page,
      (async () => {
        const session = await context.newCDPSession(page);
        await session.send("Debugger.enable");
        return session;
      })().catch(() => null),
    );
  };
  for (const page of context.pages()) watch(page);
  context.on("page", watch);
}

/**
 * Waits until a watched page's Debugger is on (fix/settle-page-not-answering). An enable that reaches a page whose script
 * already loops waits behind the loop, so that page never pauses: a self-check that freezes a page right after making it
 * waits here first, as a page of a real test, which freezes later, already has its Debugger on. True when it is on; false
 * for a page the trap does not watch or whose session failed.
 */
export async function debuggerReady(page: Page): Promise<boolean> {
  return !!(await debuggers.get(page));
}

/** The POST requests of a context still waiting for their answer. */
const posts = new WeakMap<BrowserContext, Set<Request>>();
/** How many documents each page has loaded (`domcontentloaded`; a Next.js navigation inside the app is no new document). */
const documents = new WeakMap<Page, number>();
/** Pages whose renderer crashed: nothing on them can still be on its way. */
const crashed = new WeakSet<Page>();
/** The page's document count when each POST started. */
const sentFrom = new WeakMap<Request, number>();

function trackPosts(context: BrowserContext): void {
  if (posts.has(context)) return;
  const open = new Set<Request>();
  posts.set(context, open);
  const watch = (page: Page) => {
    page.on("domcontentloaded", () => documents.set(page, (documents.get(page) ?? 0) + 1));
    page.on("crash", () => crashed.add(page));
  };
  for (const page of context.pages()) watch(page);
  context.on("page", watch);
  context.on("request", (r) => {
    if (r.method() !== "POST") return;
    open.add(r);
    const page = pageOf(r);
    if (page) sentFrom.set(r, documents.get(page) ?? 0);
  });
  const done = (r: Request) => void open.delete(r);
  context.on("requestfinished", done);
  context.on("requestfailed", done);
}

function pageOf(r: Request): Page | null {
  try {
    return r.frame().page();
  } catch {
    return null;
  }
}

/**
 * Whether a request still counts: its page is open (a page the test closed itself, a closed tab in S14B, may never
 * report its requests' end) and has loaded no new document since the request started (the browser abandoned it with the
 * document it left; the server may still be handling it for a moment, docs/known-limitations.md).
 */
function stillOpen(r: Request): boolean {
  const page = pageOf(r);
  if (!page || page.isClosed() || crashed.has(page)) return false;
  return (documents.get(page) ?? 0) === (sentFrom.get(r) ?? 0);
}

/** A page whose save check was skipped, and after how many milliseconds of the wait. */
export interface SkippedPage {
  readonly page: Page;
  readonly afterMs: number;
}

/** The pages one wait has given up on: never asked again, their requests no longer counted. */
type Skips = Map<Page, number>;

const NOT_ANSWERED = Symbol("not answered");

/**
 * The saves a page counts, or 0 for a page without the hook (not loaded, another site), one that is closing, or one that
 * did not answer within `budgetMs` (then `skips` holds it).
 */
async function pageSaves(page: Page, budgetMs: number, skips: Skips, startedAt: number): Promise<number> {
  if (page.isClosed() || crashed.has(page) || skips.has(page)) return 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const asked = page.evaluate(() => (window as unknown as { __imSavesOnTheWay?: () => number }).__imSavesOnTheWay?.() ?? 0);
    asked.catch(() => {}); // a skipped page's call may fail later, when its page closes
    const n = await Promise.race([asked, new Promise<typeof NOT_ANSWERED>((done) => (timer = setTimeout(() => done(NOT_ANSWERED), Math.max(0, budgetMs))))]);
    if (n !== NOT_ANSWERED) return n;
    skips.set(page, Date.now() - startedAt);
    return 0;
  } catch {
    // a page in the middle of a navigation: ask again
    return page.isClosed() || crashed.has(page) ? 0 : 1;
  } finally {
    clearTimeout(timer);
  }
}

/** How many saves the open pages of these contexts have on their way, and the requests the tracked ones have open. */
async function onTheWay(contexts: readonly BrowserContext[], until: number, skips: Skips, startedAt: number): Promise<number> {
  let n = 0;
  for (const context of contexts) {
    for (const r of posts.get(context) ?? []) {
      const page = pageOf(r);
      if (stillOpen(r) && !(page && skips.has(page))) n++;
    }
    for (const page of context.pages()) n += await pageSaves(page, until - Date.now(), skips, startedAt);
  }
  return n;
}

/**
 * Waits until nothing is on its way in `context` and in every other open context of its browser (a test's second
 * person), twice in a row a frame apart; a later save the first answer starts (the chain's next one) counts as soon as
 * it is queued. Answers whether everything settled within `timeout`.
 */
export async function settleSaves(context: BrowserContext, timeout = SETTLE_TIMEOUT_MS, skipped?: (pages: readonly SkippedPage[]) => void): Promise<boolean> {
  const contexts = () => {
    const all = context.browser()?.contexts() ?? [];
    return all.includes(context) ? all : [context, ...all];
  };
  const startedAt = Date.now();
  const until = startedAt + timeout;
  const skips: Skips = new Map();
  const result = await (async () => {
    let quiet = 0;
    // a page skipped at the end of the wait used its time: the others get one more second of rounds
    while (Date.now() < until || (skips.size > 0 && Date.now() < until + SKIP_GRACE_MS)) {
      quiet = (await onTheWay(contexts(), skips.size > 0 ? until + SKIP_GRACE_MS : until, skips, startedAt)) === 0 ? quiet + 1 : 0;
      if (quiet >= 2) return true;
      await new Promise((r) => setTimeout(r, 25));
    }
    return false;
  })();
  if (skips.size) skipped?.([...skips].map(([page, afterMs]) => ({ page, afterMs })));
  return result;
}

/** The words of a skipped page's warning and annotation. */
export const notAnsweringText = (afterMs: number) => `page not answering: save check skipped after ${Math.round(afterMs / 1000)} s`;

/**
 * The fixture's wait after a test: a warning when something is still on its way, and for every page that did not answer
 * a warning and an annotation of type "settle" on the test.
 */
export async function settleAfterTest(context: BrowserContext, testInfo: TestInfo, timeout = SETTLE_TIMEOUT_MS): Promise<void> {
  const name = testInfo.titlePath.join(" › ");
  let skipped: readonly SkippedPage[] = [];
  const settled = await settleSaves(context, timeout, (pages) => {
    skipped = pages;
    for (const { page, afterMs } of pages) {
      const text = notAnsweringText(afterMs);
      console.warn(`[settle] ${name}: ${text} (${safeUrl(page)})`);
      testInfo.annotations.push({ type: "settle", description: text });
    }
  });
  if (!settled) console.warn(`[settle] ${name}: a save was still on its way after ${timeout} ms`);
  for (const { page } of skipped) {
    if (!debuggers.has(page)) continue; // outside the pause trap
    const stack = await pausedStack(page);
    if (stack) {
      console.warn(`[settle] ${name}: paused, stack attached as page-stack (${safeUrl(page)})`);
      await testInfo.attach("page-stack", { body: `${safeUrl(page)}\n${stack}`, contentType: "text/plain" });
    } else {
      console.warn(`[settle] ${name}: ${NO_PAUSE_TEXT} (${safeUrl(page)})`);
      testInfo.annotations.push({ type: "settle", description: NO_PAUSE_TEXT });
    }
  }
}

/** The annotation of a skipped page that did not pause within `PAUSE_TIMEOUT_MS`. */
export const NO_PAUSE_TEXT = "no pause: script not running";

/**
 * Asks a watched page to pause its script (`watchDebugger`) and answers its stack, one frame a line ("function
 * file:line:column"), or null when no pause came within `timeoutMs` or the page has no session.
 */
export async function pausedStack(page: Page, timeoutMs = PAUSE_TIMEOUT_MS): Promise<string | null> {
  if (page.isClosed()) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => (timer = setTimeout(() => done(null), timeoutMs)));
  const asked = (async () => {
    const session = await debuggers.get(page);
    if (!session) return null;
    const paused = new Promise<string>((done) =>
      session!.once("Debugger.paused", (e) =>
        done(
          e.callFrames
            .map((f) => `${f.functionName || "(anonymous)"} ${f.url || "(evaluated)"}:${f.location.lineNumber + 1}:${(f.location.columnNumber ?? 0) + 1}`)
            .join("\n"),
        ),
      ),
    );
    void session.send("Debugger.pause").catch(() => {});
    const stack = await paused;
    // let the page run on (its test is over; its context closes next)
    void session.send("Debugger.resume").catch(() => {});
    return stack;
  })().catch(() => null);
  try {
    return await Promise.race([asked, late]);
  } finally {
    clearTimeout(timer);
  }
}

function safeUrl(page: Page): string {
  try {
    return new URL(page.url()).pathname;
  } catch {
    return "?";
  }
}

/** What a test's pages reported: crashes, page errors, console errors, each with its second since the recording began. */
export interface PageEvents {
  readonly lines: string[];
}

/** Records the crashes, uncaught page errors and console errors of a context's pages, popups included. */
export function recordPageEvents(context: BrowserContext): PageEvents {
  const since = Date.now();
  const lines: string[] = [];
  const add = (page: Page, what: string) => lines.push(`${((Date.now() - since) / 1000).toFixed(2)} s ${safeUrl(page)} ${what}`);
  const watch = (page: Page) => {
    page.on("crash", () => add(page, "crash"));
    page.on("pageerror", (e) => add(page, `page error: ${e.message.slice(0, 500)}`));
    page.on("console", (m) => {
      if (m.type() === "error") add(page, `console error: ${m.text().slice(0, 500)}`);
    });
    page.on("close", () => add(page, "closed"));
  };
  for (const page of context.pages()) watch(page);
  context.on("page", watch);
  return { lines };
}

/**
 * Waits until the page's saves have their answers (chore/e2e-saves-settled): the e2e data file is written before a save's
 * answer reaches the page, so a stored row alone does not mean the write, and the undo step it records, has finished. A
 * spec calls it after a poll on the data file and before a step that needs the save finished (Undo, Redo, a reload, a
 * new page). Fails the test when something is still on its way after `timeout`.
 */
export async function savesSettled(page: Page, timeout = SETTLE_TIMEOUT_MS): Promise<void> {
  trackPosts(page.context());
  if (!(await settleSaves(page.context(), timeout))) throw new Error(`a save was still on its way after ${timeout} ms`);
}

export const test = base.extend<{ settledSaves: void }>({
  settledSaves: [
    async ({ browser, context }, use, testInfo) => {
      trackPosts(context);
      // the canvas scroll watch (fix/e2e-visible-clicks): every context of the test; a scroll of the canvas fails it
      const since = Date.now();
      beginCanvasWatch();
      watchNewContexts(browser);
      await watchCanvasScrolls(context);
      const events = recordPageEvents(context);
      if (pauseTrapOn(testInfo.file)) watchDebugger(context);
      await use();
      await settleAfterTest(context, testInfo);
      if (testInfo.status !== testInfo.expectedStatus && events.lines.some((l) => !l.endsWith(" closed")))
        await testInfo.attach("page-events", { body: events.lines.join("\n"), contentType: "text/plain" });
      finishCanvasWatch(since, testInfo);
    },
    { auto: true },
  ],
});
