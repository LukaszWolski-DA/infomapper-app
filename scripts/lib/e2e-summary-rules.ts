// Pure rules of the e2e job summary (scripts/e2e-summary.ts; chore/e2e-part-timeout): which parts left no blob, and
// which test began and never ended in a memory log (e2e/memory-reporter.ts's `.tests.jsonl`).

/** A test the memory reporter saw begin. */
export type BegunTest = { n: number; file: string; line: number; title: string };

/**
 * The tests that began and never ended, from a `.tests.jsonl` log's lines in order: a `begin` line whose number has no
 * `end` line. One worker runs a part's tests one after another, so at most one is left when the run was stopped.
 * Lines that do not parse are skipped (the run may have been stopped while a line was written).
 */
export function unfinishedTests(lines: readonly string[]): BegunTest[] {
  const open = new Map<number, BegunTest>();
  for (const text of lines) {
    if (!text.trim()) continue;
    let line: Record<string, unknown>;
    try {
      line = JSON.parse(text) as Record<string, unknown>;
    } catch {
      continue;
    }
    if (typeof line.n !== "number") continue;
    if (line.event === "begin") open.set(line.n, { n: line.n, file: String(line.file ?? ""), line: Number(line.line ?? 0), title: String(line.title ?? "") });
    else if (line.event === "end") open.delete(line.n);
  }
  return [...open.values()];
}

/** The parts of the plan's matrix (`[1,2,…]`, as JSON) without `part-<n>.zip` among the blob folder's files. */
export function partsWithoutBlob(matrix: string, blobFiles: readonly string[]): number[] {
  let parts: unknown;
  try {
    parts = JSON.parse(matrix);
  } catch {
    return [];
  }
  if (!Array.isArray(parts)) return [];
  const present = new Set(blobFiles);
  return parts.filter((p): p is number => typeof p === "number" && !present.has(`part-${p}.zip`)).sort((a, b) => a - b);
}
