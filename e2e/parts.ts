// The full e2e run in twenty-eight parts (chore e2e reliability, P2 B; four since slice 14b; seven since chore CI e2e; eight
// since chore e2e eight parts, cut in folder order by the median folder times of five full runs in GitHub Actions on
// slices 17 to 20; recut by chore recut e2e parts on the median folder times of the three full runs on slice 26 and
// PR 59, with slice-07b and slice-07c, the heaviest folders on the server's heap, in one part of their own folders and
// slice-07a; nine since chore ninth e2e part, cut by the median folder times and heap growth of the three full runs
// 43903061704, 43964990106 and 44038848793, each part's heap growth under about 1.5 GB; ten since chore e2e recut, cut by the median folder times and retained
// heap growth of the three full runs 44915828042, 44909278968 and 44897852644, each part's retained heap under about
// 1.2 GB, `docs/prd/chore-e2e-recut.md`; recut by chore e2e parts recut on the folder times, retained heap growth and
// peaks above the retained heap of the full runs 45425975437, 45440728536, 45487488095 and 45563847036, eleven since
// then, each part's expected peak at most about 1.5 GB, `docs/prd/chore-e2e-parts-recut.md`; recut by chore e2e recut parts after
// slice 39 on the same model over the full runs 46147574548, 46152508526 and 46172455028, the longest part about 12
// minutes and every part's worst peak under about 1.5 GB, `docs/prd/chore-e2e-recut-parts.md`; recut after slice 40 by
// chore e2e part 11 heap on the folder times, retained heap growth and spikes of the full runs 46181118649, 46239133767
// and 46281932736, the longest part as before and every part's expected peak at most about 1.5 GB, part 11 having
// peaked at 1,948 MB, `docs/prd/chore-e2e-recut-parts.md`, "After slice 40"; twelve since chore e2e part 12 before slice 41, InfoCatalog's folders from `slice-39` in a part of
// their own, `docs/prd/chore-e2e-part-12.md`; recut after slice 47 by chore recut e2e parts 47 on the folder times,
// retained heap growth and spikes of the full runs 47587199671, 47578569258, 47566290928 and 47539148942, every part's
// expected peak at most about 1.4 GB and the longest part about 12 minutes, the last part with room for the next slice,
// `docs/prd/chore-e2e-recut-parts-47.md`; thirteen since chore e2e part 9 heap after slice 45, `slice-25` and `slice-26`
// (InfoDocumenter's Paged.js layouts, the run's largest spikes) in a part of their own, `docs/prd/chore-e2e-part-9-heap.md`; sixteen since slice 48's step 3a (Łukasz's
// instruction, 9 December 2026), parts 5, 7 and 13 each cut in two at `slice-09`, `slice-15a` and `slice-45` on the
// folders' heap in the full runs 48170590877 and 48242412000 (those parts peaked at 1,717 to 1,879 MB), so that no part is
// expected above about 1,700 MB with slice 48's later steps in the last part; seventeen since slice 48's step 4b, the
// last part (`slice-45` to `slice-48`, peaks 1,246, 1,547 and 1,699 MB with slice 48's own specs) cut at `slice-47`,
// `docs/prd/slice-48-acceptance.md`; nineteen since slice 48's step 5, parts 7 and 10 (above 1,700 MB in two full runs in a
// row: 1,827 and 1,828 MB, 1,703 and 1,737 MB) cut at `slice-11` and at `slice-19`, where part 10's heap grew most in
// run 48283049341, `docs/prd/slice-48-acceptance.md`; twenty since slice 49's step 4 (Łukasz's instruction, 10 December
// 2026), part 3 (peak 1,882 MB in run 48423316188) cut at `slice-04b1`, after `slice-04a` where its heap grew most,
// `docs/prd/slice-49-acceptance.md`; twenty-one since fix/12px-rest, part 16 (1,820 and 1,705 MB in
// runs 48733383645 and 48754606539, two in a row above 1,700 MB) cut at `slice-35`, where its heap grew most (915 to
// 1,650 MB); twenty-two since chore/e2e-part-5, part 5 (1,706 and 1,717 MB in runs 48754606539 and
// 48757716604) cut at `slice-07a`, after `slice-06b` where its heap grew most; twenty-three since chore/e2e-part-22, part 22
// (1,742 and 1,731 MB in runs 48818321822 and 48822839191) cut at `slice-48`, where its heap grew most (650 to 1,533 MB
// and 582 to 1,419 MB); twenty-four since chore/e2e-part-23-heap, part 23 (1,806 and 1,894 MB in runs 49131947258 and
// 49147483708, two in a row above 1,700 MB) cut at `slice-54`, where its heap grew most (its peak from 1,166 to 1,427 MB
// and from 1,309 to 1,593 MB); twenty-five since chore/e2e-part-24-heap, part 24 (1,801 and 1,719 MB in runs
// 50046393821 and 50054332941 on slice 62's branch, two in a row above 1,700 MB) cut at `slice-58`, where its heap grew
// most (667 to 1,186 MB and 699 to 1,328 MB); twenty-seven since chore/e2e-part-25-heap, part 25 (1,753 and 1,752 MB in runs
// 50383049704 and 50386963862 on slice 64's branch, two in a row above 1,700 MB) cut at `slice-63`, where its heap grew
// most (1,101 to 1,543 MB), and part 2 (1,778 and 1,869 MB in runs 50386963862 and 50391172487, two in a row) cut at
// `slice-02c`, where its heap grew most over the two runs (864 to 1,469 MB and 1,146 to 1,412 MB); twenty-eight since
// chore/e2e-part-27-heap, part 27 (2,091 MB in run 52005409733 on slice 70's branch, above 1,900 MB at once) cut at `slice-66`,
// which halves its time and its heap's growth (1,307 MB before that folder)): each part runs with its own fresh dev server, so the server's heap, which grows about 6 MB per
// test, never comes near Next.js's restart threshold, and in GitHub Actions the parts run side by side
// (`.github/workflows/e2e.yml` reads this list). A part is a run of folders in Playwright's order (alphabetical), from
// its first folder up to the next part's first; a folder added later falls into the part before it, a new slice into
// the last one. Recut in folder order when the last part is the longest by more than about a minute on the median of
// the last three full runs (CLAUDE.md, "The full run in twenty-eight parts").

import { readdirSync } from "node:fs";
import path from "node:path";

/**
 * Folders that run only against Postgres (slice 29: the smoke set, `playwright.pg.config.ts`, in the Schema workflow):
 * never part of the full run, which stays on the local adapter.
 */
export const POSTGRES_ONLY_FOLDERS: readonly string[] = ["slice-29"];

/** The first folder of parts 2 to 19. */
export const PART_STARTS = ["slice-02a", "slice-02c", "slice-03b", "slice-04b1", "slice-06a", "slice-07a", "slice-07c", "slice-09", "slice-10a", "slice-11", "slice-12b", "slice-15a", "slice-16", "slice-19", "slice-22", "slice-25", "slice-27", "slice-35", "slice-36", "slice-41", "slice-45", "slice-47", "slice-48", "slice-54", "slice-58", "slice-63", "slice-66"] as const;
export const PART_COUNT = PART_STARTS.length + 1;

/** The folders under `e2e/` that part `part` (1-based) runs. */
export function partFolders(part: number, folders = e2eFolders()): string[] {
  if (!Number.isInteger(part) || part < 1 || part > PART_COUNT) throw new Error(`E2E_PART must be 1 to ${PART_COUNT}, not ${part}`);
  const from = part === 1 ? "" : (PART_STARTS[part - 2] ?? "");
  const to = PART_STARTS[part - 1];
  return folders.filter((f) => f >= from && (to === undefined || f < to));
}

/** The spec files of a `playwright test --list --reporter=json` report, relative to `e2e/`, with `/`, sorted. */
export function listedFiles(report: { suites?: { file?: string }[] }): string[] {
  const files = (report.suites ?? []).map((s) => s.file).filter((f): f is string => !!f);
  return [...new Set(files.map((f) => f.replace(/\\/g, "/").replace(/^e2e\//, "")))].sort();
}

function e2eFolders(): string[] {
  return readdirSync(path.resolve("e2e"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .filter((name) => !POSTGRES_ONLY_FOLDERS.includes(name))
    .sort();
}
