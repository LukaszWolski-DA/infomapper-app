// The job summary of a GitHub Actions e2e run (chore CI e2e, P5), as Markdown on stdout.
//   npx tsx scripts/e2e-summary.ts full <report.json> <parts folder> [<blob folder> <matrix>]   the full run: counts,
//       the parts that left no blob (of the plan's matrix, `[1,2,…]`), tests that began and never ended, each part's
//       duration and memory, restarts, failures, folder times
//   npx tsx scripts/e2e-summary.ts check <report.json> <round> [<memory log folder>]   one round of a single-file check
// <report.json> is Playwright's JSON report (the merged one for the full run). <parts folder> holds one folder per part
// (`part-<n>`, the part's artifact): `part.json` (start, end, exit, written by the workflow), `server.log` (the dev
// server's output, scripts/e2e-server.ts) and the memory log (`*.server.jsonl`, `*.system.jsonl`, `*.tests.jsonl`,
// E2E_MEMORY_LOG=1). `part.json`'s `finished` is false when the part's step was stopped (its limit, chore/e2e-part-timeout).

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { partsWithoutBlob, unfinishedTests, type BegunTest } from "./lib/e2e-summary-rules";

type Annotation = { type: string; description?: string };
type Result = { status: string; duration: number; error?: { message?: string } };
type Test = { status: string; expectedStatus?: string; results: Result[] };
type Spec = { title: string; file: string; line: number; tests: Test[] };
type Suite = { title: string; file?: string; specs?: Spec[]; suites?: Suite[] };
type Report = { suites?: Suite[]; stats?: { expected: number; unexpected: number; flaky: number; skipped: number; duration: number } };

/** The text Next.js's dev server prints when it restarts at its memory threshold (F1). */
const RESTART = "approaching the used memory threshold";

const [mode, reportFile, third, fourth, fifth] = process.argv.slice(2);
if ((mode !== "full" && mode !== "check") || !reportFile || !third) throw new Error("usage: e2e-summary.ts full <report.json> <parts folder> [<blob folder> <matrix>] | check <report.json> <round> [<memory log folder>]");

const report: Report = existsSync(reportFile) ? (JSON.parse(readFileSync(reportFile, "utf8")) as Report) : {};
const specs: Spec[] = [];
const walk = (s: Suite) => {
  specs.push(...(s.specs ?? []));
  for (const c of s.suites ?? []) walk(c);
};
for (const s of report.suites ?? []) walk(s);

const minutes = (ms: number) => `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`;
const firstLine = (text = "") => text.replace(/\x1b\[[0-9;]*m/g, "").split("\n").find((l) => l.trim())?.trim().slice(0, 200) ?? "";
const out: string[] = [];

/** The lines of every `*<suffix>` file in a folder (none when it does not exist). */
const logLines = (dir: string, suffix: string) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith(suffix))
        .flatMap((f) => readFileSync(path.join(dir, f), "utf8").split("\n"))
    : [];
const unfinishedRows = (where: string, tests: BegunTest[]) => tests.map((t) => `| ${where} | \`${t.file}:${t.line}\` | ${t.title.replace(/\|/g, "\\|").slice(0, 120)} |`);

/** Tests marked `test.fail` that failed, as marked: Playwright's "expected" with the expected status "failed". */
const expectedFailures = specs.filter((sp) => sp.tests.some((t) => t.expectedStatus === "failed" && t.status === "expected"));
const s = report.stats;
if (!s) out.push("**No report:** Playwright's JSON report is missing (a part or the merge failed before it).", "");
else
  out.push(
    // a merged report's own duration spans the parts' runs side by side, not one run: the parts' table has the times
    `**${s.expected - expectedFailures.length} passed, ${s.unexpected} failed, ${s.flaky} flaky, ${s.skipped} skipped, ${expectedFailures.length} expected failures** (test.fail: Playwright counts them as expected).`,
    "",
  );
if (expectedFailures.length > 0) {
  out.push("### Expected failures", "", "| File | Test |", "| --- | --- |");
  for (const sp of expectedFailures) out.push(`| \`${sp.file}:${sp.line}\` | ${sp.title.replace(/\|/g, "\\|").slice(0, 120)} |`);
  out.push("");
}

const failed = specs.filter((sp) => sp.tests.some((t) => t.status === "unexpected" || t.status === "flaky"));
if (failed.length > 0) {
  out.push("### Failed tests", "", "| File | Test | Error |", "| --- | --- | --- |");
  for (const sp of failed) {
    const err = sp.tests.flatMap((t) => t.results).find((r) => r.error)?.error?.message;
    out.push(`| \`${sp.file}:${sp.line}\` | ${sp.title.replace(/\|/g, "\\|").slice(0, 120)} | ${firstLine(err).replace(/\|/g, "\\|")} |`);
  }
  out.push("");
}

// the canvas scroll watch (fix/e2e-visible-clicks, e2e/canvas-scroll-watch.ts): report only, never a failure
const scrolled = specs.flatMap((sp) =>
  sp.tests.flatMap((t) => {
    const a = [...((t as { annotations?: Annotation[] }).annotations ?? []), ...t.results.flatMap((r) => (r as { annotations?: Annotation[] }).annotations ?? [])].find((x) => x.type === "canvas-scroll");
    return a ? [{ sp, text: a.description ?? "" }] : [];
  }),
);
if (scrolled.length > 0) {
  out.push(`### Canvas scrolls (the watch, report only): ${scrolled.length} tests`, "", "| File | Test | Scrolls |", "| --- | --- | --- |");
  for (const { sp, text } of scrolled) out.push(`| \`${sp.file}:${sp.line}\` | ${sp.title.replace(/\|/g, "\\|").slice(0, 80)} | ${text.split(":")[0]!.replace(/\|/g, "\\|")} |`);
  out.push("");
}

if (mode === "check") {
  out.unshift(`## Single-file check, round ${third}`, "");
  const unfinished = fourth ? unfinishedTests(logLines(fourth, ".tests.jsonl")) : [];
  if (unfinished.length > 0) {
    out.push("### Began and never ended (the round was stopped)", "", "| Round | File | Test |", "| --- | --- | --- |", ...unfinishedRows(third, unfinished), "");
  }
  out.push("| File | Test | Result | Time |", "| --- | --- | --- | ---: |");
  for (const sp of specs) for (const t of sp.tests) out.push(`| \`${sp.file}:${sp.line}\` | ${sp.title.replace(/\|/g, "\\|").slice(0, 120)} | ${t.status} | ${Math.round(t.results.reduce((a, r) => a + r.duration, 0) / 1000)} s |`);
} else {
  out.unshift("## Full e2e run", "");
  const dirs = existsSync(third)
    ? readdirSync(third)
        .filter((d) => /^part-\d+$/.test(d))
        .sort((a, b) => Number(a.slice(5)) - Number(b.slice(5)))
    : [];
  if (fourth && fifth !== undefined) {
    const missing = partsWithoutBlob(fifth, existsSync(fourth) ? readdirSync(fourth) : []);
    out.push(
      missing.length > 0
        ? `**Parts that left no blob: ${missing.join(", ")}.** Their tests are not in the counts above. A part whose step was stopped has its folder below; a part with no folder at all most likely lost its runner (no limit inside the job catches that).`
        : "Every part left its blob.",
      "",
    );
  }
  const unfinished = dirs.flatMap((d) => unfinishedRows(d.slice(5), unfinishedTests(logLines(path.join(third, d), ".tests.jsonl"))));
  if (unfinished.length > 0) out.push("### Began and never ended (the part was stopped)", "", "| Part | File | Test |", "| --- | --- | --- |", ...unfinished, "");
  out.push("### Parts", "", "| Part | Duration | Exit | Heap peak | Heap limit | Threshold (80 %) | Peak of threshold | Lowest available | Restart printed |", "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |");
  for (const d of dirs) {
    const dir = path.join(third, d);
    const files = readdirSync(dir);
    const part = existsSync(path.join(dir, "part.json")) ? (JSON.parse(readFileSync(path.join(dir, "part.json"), "utf8")) as { start: number | null; end: number; exit: number | null; finished?: boolean }) : undefined;
    const exit = part === undefined ? "–" : part.finished === false ? "**stopped**" : String(part.exit);
    const lines = (suffix: string) =>
      files
        .filter((f) => f.endsWith(suffix))
        .flatMap((f) => readFileSync(path.join(dir, f), "utf8").split("\n"))
        .filter(Boolean)
        .flatMap((l) => {
          // a stopped part's log may end in a line cut off mid-write
          try {
            return [JSON.parse(l) as Record<string, unknown>];
          } catch {
            return [];
          }
        });
    const child = lines(".server.jsonl").filter((l) => l.role === "child" && typeof l.heapUsedMb === "number");
    const system = lines(".system.jsonl").filter((l) => typeof l.availableMb === "number");
    const peak = child.length ? Math.max(...child.map((l) => l.heapUsedMb as number)) : undefined;
    const limit = child.length ? Math.max(...child.map((l) => l.heapLimitMb as number)) : undefined;
    const threshold = limit === undefined ? undefined : Math.round(limit * 0.8);
    const lowest = system.length ? Math.min(...system.map((l) => l.availableMb as number)) : undefined;
    const log = existsSync(path.join(dir, "server.log")) ? readFileSync(path.join(dir, "server.log"), "utf8") : undefined;
    const restartCount = log === undefined ? undefined : log.split(RESTART).length - 1;
    const restarts = restartCount === undefined ? "no log" : restartCount === 0 ? "no" : `**yes, ${restartCount}×**`;
    const mb = (n?: number) => (n === undefined ? "–" : `${n.toLocaleString("en-GB")} MB`);
    out.push(
      `| ${d.slice(5)} | ${part && part.start !== null ? minutes((part.end - part.start) * 1000) : "–"} | ${exit} | ${mb(peak)} | ${mb(limit)} | ${mb(threshold)} | ${peak !== undefined && threshold ? `${Math.round((peak / threshold) * 100)} %` : "–"} | ${mb(lowest)} | ${restarts} |`,
    );
  }
  out.push("");

  const folders = new Map<string, { tests: number; ms: number }>();
  for (const sp of specs) {
    const folder = sp.file.replace(/\\/g, "/").split("/")[0]!;
    const f = folders.get(folder) ?? { tests: 0, ms: 0 };
    for (const t of sp.tests) {
      f.tests += 1;
      f.ms += t.results.reduce((a, r) => a + r.duration, 0);
    }
    folders.set(folder, f);
  }
  out.push("### Folder times", "", "| Folder | Tests | Time |", "| --- | ---: | ---: |");
  for (const [folder, f] of [...folders].sort(([a], [b]) => (a < b ? -1 : 1))) out.push(`| ${folder} | ${f.tests} | ${Math.round(f.ms / 1000)} s |`);
}

console.log(out.join("\n"));
