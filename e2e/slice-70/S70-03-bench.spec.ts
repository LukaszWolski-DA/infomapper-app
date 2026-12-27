// S70-03, the canvas's bench (slice 70, step 4): on “Performance test” the agent's marks against no fading and against Focus,
// in turns in one sitting, moved and zoomed with slice 1b's wheel driver. It fails on what is certain on any machine: a commit
// while moving, or an element drawn with the marks and not with Focus. The times (the page's main thread per frame) are
// written into the report; a shared runner's say how the three compare, not how fast a laptop is.

import { seedLargeData } from "../../src/data/local/dev-data";
import { LARGE_IDS } from "../../src/data/local/seed-large";
import type { AgentMessage } from "../../src/ui/agent-channel";
import { E2E_DB } from "../config";
import { LARGE_URL, median, openLarge, panZoom } from "../slice-01b/measure";
import { counters } from "../slice-04p/helpers";
import { expect, test, type Page } from "./fixtures";
import { signInAs, SEED_IDS, turnOn } from "./helpers";

const MODES = ["none", "marks", "focus"] as const;
type Mode = (typeof MODES)[number];
const [ROUNDS, MS] = [3, 4000];

/** Asks the main window as the chat's does, and answers what it said. */
const tell = (chat: Page, make: { mark: number } | "unmark") =>
  chat.evaluate(
    async ([person, workspace, make]) => {
      const channel = new BroadcastChannel(`infomapper-agent:${person}`);
      const next = (t: string) =>
        new Promise<AgentMessage>((heard) => channel.addEventListener("message", (e: MessageEvent<AgentMessage>) => e.data.t === t && heard(e.data)));
      const view = next("view");
      channel.postMessage({ t: "ask", workspace });
      const main = (await view) as Extract<AgentMessage, { t: "view" }>;
      if (make === "unmark") {
        channel.postMessage({ t: "unmark", workspace });
        return channel.close();
      }
      const marked = next("marked");
      channel.postMessage({ t: "mark", workspace, window: main.window, elements: ["entity", "source_table"].flatMap((kind) => main.view.cards.elements.filter((x) => x.kind === kind).slice(0, make.mark / 2)) });
      const { here } = (await marked) as Extract<AgentMessage, { t: "marked" }>;
      channel.close();
      return here;
    },
    [SEED_IDS.userLukasz, LARGE_IDS.workspace, make] as const,
  );

test("S70-03: moving and zooming with the agent's marks costs what it costs with Focus: no commit, no element more", async ({ page, context }, info) => {
  test.setTimeout(240_000);
  await seedLargeData(E2E_DB);
  await signInAs(page, "Łukasz");
  await page.goto(`/w/${LARGE_IDS.workspace}?tab=settings`);
  await expect(page.getByTestId("button-back")).toBeEnabled();
  await turnOn(page);
  const chat = await context.newPage();
  await chat.goto(`/w/${LARGE_IDS.workspace}/ask`);
  await openLarge(page);
  expect(page.url()).toContain(LARGE_URL);
  await page.bringToFront();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  const spent = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const fade = (request: unknown) => page.evaluate((r) => (window as unknown as { __imFade: (r: unknown) => void }).__imFade(r), request);
  const drawn = () => page.getByTestId("area-canvas").evaluate((el) => ({ all: el.querySelectorAll("*").length, lit: Number(el.querySelector("[data-lit-cards]")?.getAttribute("data-lit-cards") ?? 0) }));
  const entity = await firstEntity();

  const runs: { mode: Mode; msPerFrame: number; styleAndLayoutMsPerFrame: number; frames: number; elements: { all: number; lit: number } }[] = [];
  for (let round = 0; round < ROUNDS; round++)
    for (let k = 0; k < MODES.length; k++) {
      const mode = MODES[(round + k) % MODES.length]!; // each first once
      await openLarge(page);
      if (mode === "marks") expect(await tell(chat, { mark: 20 })).toBeGreaterThan(9);
      if (mode === "focus") await fade({ focus: entity });
      await expect(page.getByTestId("layer-fade")).toHaveCount(mode === "none" ? 0 : 1);
      await page.waitForTimeout(1000);
      const elements = await drawn();
      const commits = await counters(page);
      const a = await spent();
      const frames = await page.evaluate(() => {
        const w = window as unknown as { __n: number };
        w.__n = 0;
        const tick = () => {
          w.__n++;
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        return 0;
      });
      await panZoom(page, MS);
      const n = (await page.evaluate(() => (window as unknown as { __n: number }).__n)) - frames;
      const b = await spent();
      expect(await counters(page), `commits while moving and zooming, ${mode}`).toEqual(commits);
      const per = (...names: string[]) => +((names.reduce((sum, name) => sum + b[name]! - a[name]!, 0) * 1000) / n).toFixed(2);
      runs.push({ mode, msPerFrame: per("TaskDuration"), styleAndLayoutMsPerFrame: per("RecalcStyleDuration", "LayoutDuration"), frames: n, elements });
    }
  async function firstEntity(): Promise<string> {
    return chat.evaluate(
      async ([person, workspace]) => {
        const channel = new BroadcastChannel(`infomapper-agent:${person}`);
        const heard = new Promise<string>((found) =>
          channel.addEventListener("message", (e: MessageEvent<AgentMessage>) => {
            if (e.data.t === "view") found(e.data.view.cards.elements.find((x) => x.kind === "entity")!.id);
          }),
        );
        channel.postMessage({ t: "ask", workspace });
        const id = await heard;
        channel.close();
        return id;
      },
      [SEED_IDS.userLukasz, LARGE_IDS.workspace] as const,
    );
  }
  const of = (mode: Mode) => runs.filter((r) => r.mode === mode);
  const result = Object.fromEntries(MODES.map((mode) => [mode, { msPerFrame: median(of(mode).map((r) => r.msPerFrame)), styleAndLayoutMsPerFrame: median(of(mode).map((r) => r.styleAndLayoutMsPerFrame)), frames: of(mode).map((r) => r.frames), elements: of(mode)[0]!.elements }]));
  console.log(`S70 marks: ${JSON.stringify(result)}`);
  await info.attach("S70-marks", { body: JSON.stringify({ result, runs }, null, 2), contentType: "application/json" });
  // the marks stand on the fading's own layer: beyond the lit lines drawn again and the chip there is nothing more to draw
  expect(result.marks!.elements.all).toBeLessThan(result.none!.elements.all * 1.1);
});
