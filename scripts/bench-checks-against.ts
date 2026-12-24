// The model checks of this checkout against an earlier version's, on the same data in one sitting (slice 66, D-S10): the
// two versions' code is bundled apart and run in turns, so the laptop's state falls on both alike. The earlier code comes
// from git (`git archive`) into `.data/bench/`, removed again at the end; nothing else is written.
// Three figures: a canvas's marks and counts after a write, and the project home's whole computation with every line's
// words (since slice 66 what is not finished yet too), on the synthetic model with naming rules and business key links
// (`synthetic({ naming: true })`), and the home on Performance test. Bars: marks +20 ms, the home +30 ms, Performance
// test's home 15 ms in total, all in Node; Chromium's marks are reported (`--browser`).
// Run: npx tsx scripts/bench-checks-against.ts [--against slice-65] [--browser]

import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { buildSeed } from "../src/data/local/seed";
import { addLargeWorkspace, LARGE_IDS } from "../src/data/local/seed-large";
import type { ChecksDb } from "./lib/checks-model";
import { synthetic, SYNTHETIC_WS } from "./lib/synthetic-checks";

const WARM_UP = 5, ROUNDS = 25;
const option = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const against = option("--against") ?? "slice-65";
const ms = (v: number) => `${v.toFixed(1)} ms`;

/** One version's functions over one data file. */
interface Version {
  open: (db: ChecksDb, ws: string) => { marks: () => number; home: () => number };
}
type Times = { before: number; now: number };

const ENTRY = `
import { homeOf, marksOf, prepare } from "./lib/checks-model";
export const open = (db, ws) => {
  const p = prepare(db, ws);
  const all = new Set(p.model.entities.map((e) => e.id)), canvas = new Set(p.model.entities.slice(0, 40).map((e) => e.id));
  return { marks: () => marksOf(p, canvas).checks.count, home: () => { const h = homeOf(p, all); return h.lines.length + (h.lacking?.length ?? 0); } };
};`;

async function bundleOf(root: string, format: "cjs" | "iife", globalName?: string): Promise<string> {
  const out = await build({
    stdin: { contents: ENTRY, resolveDir: path.join(root, "scripts"), loader: "ts" },
    bundle: true,
    write: false,
    format,
    globalName,
    platform: format === "cjs" ? "node" : "browser",
    target: "es2022",
    tsconfig: path.join(root, "tsconfig.json"),
    logLevel: "error",
  });
  return out.outputFiles[0]!.text;
}

/** Medians of runs in turns (before, now, now, before, …). Plain text too: the browser gets its source. */
function inTurns(before: () => unknown, now: () => unknown, warmUp: number, rounds: number): Times {
  const t: [number[], number[]] = [[], []];
  for (let i = -warmUp; i < rounds; i++) {
    for (const side of i % 2 ? [0, 1] : [1, 0]) {
      const start = performance.now();
      (side ? now : before)();
      if (i >= 0) t[side as 0 | 1].push(performance.now() - start);
    }
  }
  const median = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
  return { before: median(t[0]), now: median(t[1]) };
}

async function main() {
  const old = path.resolve(".data/bench", against.replace(/[^\w.-]/g, "_"));
  rmSync(old, { recursive: true, force: true });
  mkdirSync(old, { recursive: true });
  try {
    const tar = path.join(old, "code.tar");
    execFileSync("git", ["archive", "-o", tar, against, "src", "scripts", "tsconfig.json"]);
    execFileSync("tar", ["-xf", "code.tar"], { cwd: old });
    const roots = [old, path.resolve(".")];
    const versions = await Promise.all(
      roots.map(async (root, i): Promise<Version> => {
        const file = path.join(old, `version-${i}.cjs`);
        writeFileSync(file, await bundleOf(root, "cjs"));
        return (await import(`file:///${file.replace(/\\/g, "/")}`)) as Version;
      }),
    );
    const large = buildSeed() as ChecksDb;
    addLargeWorkspace(large, new Date().toISOString());
    const run = (db: ChecksDb, ws: string, what: "marks" | "home") => {
      const [a, b] = versions.map((v) => v.open(db, ws));
      return { lines: [a![what](), b![what]()], ...inTurns(a![what], b![what], WARM_UP, ROUNDS) };
    };
    const synth = synthetic({ naming: true });
    const say = (name: string, r: Times & { lines: number[] }, value: number, limit: number, plus: string) =>
      console.log(`${name}: ${ms(r.before)} before (${r.lines[0]}), ${ms(r.now)} now (${r.lines[1]}); ${plus}${ms(value)}, bar ${plus}${ms(limit)} ${value <= limit ? "met" : "MISSED"}`);
    console.log(`Against ${against}, Node ${process.version}, ${ROUNDS} rounds in turns, medians`);
    const marks = run(synth, SYNTHETIC_WS, "marks");
    say("Synthetic, marks and counts (a canvas after a write)", marks, marks.now - marks.before, 20, "+");
    const home = run(synth, SYNTHETIC_WS, "home");
    say("Synthetic, the home with every line", home, home.now - home.before, 30, "+");
    const perf = run(large, LARGE_IDS.workspace, "home");
    say("Performance test, the home with every line", perf, perf.now, 15, "");

    if (process.argv.includes("--browser")) {
      const browser = await chromium.launch();
      try {
        const page = await browser.newPage();
        for (const [i, root] of roots.entries()) await page.addScriptTag({ content: await bundleOf(root, "iife", `version${i}`) });
        const r = await page.evaluate(
          ([db, ws, source, warmUp, rounds]) => {
            const w = window as unknown as { version0: Version; version1: Version };
            const turns = new Function(`const __name = (f) => f; return (${source as string})`)() as typeof inTurns;
            const [a, b] = [w.version0, w.version1].map((v) => v.open(db as ChecksDb, ws as string));
            return turns(a!.marks, b!.marks, warmUp as number, rounds as number);
          },
          [synth, SYNTHETIC_WS, inTurns.toString(), WARM_UP, ROUNDS] as const,
        );
        console.log(`Synthetic, marks and counts in Chromium ${browser.version()} (headless): ${ms(r.before)} before, ${ms(r.now)} now; +${ms(r.now - r.before)} (reported, no bar)`);
      } finally {
        await browser.close();
      }
    }
  } finally {
    rmSync(old, { recursive: true, force: true });
  }
}

void main();
