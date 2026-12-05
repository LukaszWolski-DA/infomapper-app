// TEMPORARY diagnosis of S47-06's cross-canvas Back on CI (removed before the slice closes).
import { signInAs } from "../slice-01a/helpers";
import { expect, test } from "./fixtures";
import { arrive, attributeId, CO_C360, expectPanel, openArriving, panelShows, settledView, showButton, STAR } from "./helpers";

test("S47-diag: what happens around Back after a jump to another canvas", async ({ page }) => {
  const log: string[] = [];
  const t0 = Date.now();
  page.on("framenavigated", (f) => f === page.mainFrame() && log.push(`${Date.now() - t0} nav ${f.url().replace(/.*\/c\//, "c/")}`));
  page.on("console", (m) => /reload|Fast Refresh|error/i.test(m.text()) && log.push(`${Date.now() - t0} console ${m.type()} ${m.text().slice(0, 160)}`));
  page.on("load", () => log.push(`${Date.now() - t0} load`));
  const state = () =>
    page.evaluate(() => {
      const nav = (window as unknown as { navigation?: { currentEntry: { key: string; index: number } } }).navigation;
      const places = Object.keys(sessionStorage).filter((k) => k.startsWith("infomapper:place:")).map((k) => `${k.slice(17, 25)}=${sessionStorage.getItem(k)?.slice(0, 120)}`);
      return { at: location.pathname.replace(/.*\/c\//, "c/"), key: nav?.currentEntry.key.slice(0, 8), idx: nav?.currentEntry.index, hist: JSON.stringify(history.state)?.slice(0, 60), places };
    });
  await page.addInitScript(() => {
    const w = window as unknown as { __imLog: (s: string) => void };
    w.__imLog = (line: string) => sessionStorage.setItem("im-diag", (sessionStorage.getItem("im-diag") ?? "") + "|" + line);
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    w.__imLog(`${Math.round(performance.now())} document ${nav?.type} ${location.pathname.slice(-12)}`);
    addEventListener("pagehide", () => w.__imLog(`${Math.round(performance.now())} pagehide ${location.pathname.slice(-12)}`));
    addEventListener("beforeunload", () => w.__imLog(`${Math.round(performance.now())} beforeunload ${new Error().stack?.slice(0, 200)}`));
    const reload = location.reload.bind(location);
    try {
      Object.defineProperty(location, "reload", { value: () => { w.__imLog(`reload() ${new Error().stack?.replace(/\s+/g, " ").slice(0, 300)}`); reload(); } });
    } catch {
      w.__imLog("reload not patchable");
    }
  });
  await signInAs(page, "Łukasz");
  const code = await attributeId("Country", "country_code");
  await openArriving(page, arrive(`row=${code}`, CO_C360), { x: 100, y: 80, zoom: 0.5 });
  await expectPanel(page, "attribute:country_code");
  await settledView(page);
  log.push(`${Date.now() - t0} before ${JSON.stringify(await state())}`);
  await showButton(page).click();
  await expect(page).toHaveURL(new RegExp(`/c/${STAR}$`));
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  log.push(`${Date.now() - t0} star ${JSON.stringify(await state())}`);
  await page.getByTestId("button-back").click();
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(500);
    try {
      log.push(`${Date.now() - t0} after ${JSON.stringify(await state())} panel=${await panelShows(page)}`);
    } catch (e) {
      log.push(`${Date.now() - t0} after error ${String(e).slice(0, 80)}`);
    }
  }
  const diag = (await page.evaluate(() => sessionStorage.getItem("im-diag") ?? "")) as string;
  for (const l of diag.split("|")) log.push(`diag ${l}`);
  console.log(log.join("\n"));
  expect(true).toBe(true);
});
