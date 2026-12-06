# Chore: part 9's heap after slice 45 (chore/e2e-part-9-heap)

Branch `chore/e2e-part-9-heap` from `dev` at `a57c7b3` (slice 45's merge, tag `slice-45`), on Łukasz's request of
6 December 2026: shared infrastructure, so outside a slice (CLAUDE.md, "The slice cycle", 4). Only the cut changes
(`e2e/parts.ts`, `tests/e2e-parts.test.ts`, `scripts/e2e.ts`'s comment, CLAUDE.md's lines); no test and no application
code. The workflow reads `PART_COUNT` and needs no change.

## 1. Why

In slice 45's closing full run (47663662797) part 9 (`slice-22` to `slice-26`) peaked at **1,916 MB**, near CLAUDE.md's
mark of about 2 GB; in the recut's own run (47625549995) it peaked at 1,752 MB, the run's highest.

## 2. Where the spike comes from

The child server's heap in part 9's memory logs (`part-9` artifacts of both runs, read with a throwaway script in the
session's scratchpad; numbers only):

| Folder | Tests | Heap at its start → its highest (47663662797) | (47625549995) |
| --- | --- | --- | --- |
| `slice-22` | 13 | 238 → 828 MB | 290 → 638 MB |
| `slice-23` | 15 | 785 → 907 MB | 572 → 1,082 MB |
| `slice-24` | 14 | 601 → 1,037 MB | 660 → 907 MB |
| `slice-25` | 26 | 711 → 1,617 MB | 751 → **1,752 MB** |
| `slice-26` | 28 | 1,264 → **1,916 MB** | 1,678 → 1,696 MB |

The peaks are in InfoDocumenter's folders: `slice-25` spikes about 900 to 1,000 MB above its start (Paged.js layouts:
S25-05 to S25-08), and `slice-26` in slice 45's run started on `slice-25`'s uncollected garbage and climbed to 1,916 MB
(S26-05 to S26-07). The earlier recuts saw the same (`chore-e2e-parts-recut.md`: `slice-25` spikes 600 to 700 MB and
grew 527 MB in one run).

**Does anything hold memory it should not?** Part 9 was run on the laptop with a garbage collection forced before every
5-second sample (a temporary change to `scripts/e2e-memory-probe.cjs`, not committed; `E2E_MEMORY_LOG=1`, 87 passed):

| Folder | Retained at its start → its end | Per test |
| --- | --- | --- |
| `slice-22` | 310 → 413 MB | 7.9 MB |
| `slice-23` | 413 → 506 MB | 6.2 MB |
| `slice-24` | 506 → 633 MB | 9.1 MB |
| `slice-25` | 633 → 854 MB | 8.5 MB |
| `slice-26` | 854 → 986 MB | 4.7 MB |

The part retains about 7 MB a test and peaks at 988 MB with forced collections: the known growth of React's
development-only async tracking (`docs/known-limitations.md`, "The development server keeps every rendered request": 4 to
8 MB a test), under CLAUDE.md's bar of about 8 MB a test for hunting a leak. No module-level store in InfoDocumenter's
server path grows with requests (`figure-fonts.ts`' one promise, the local adapter's one file cache). So the 1,916 MB
is about 1 GB retained plus about 900 MB of garbage V8 had not collected yet (the child's heap limit on the runner is
7,898 MB, so it collects late). No application change.

## 3. The cut

Within twelve parts `slice-25` cannot start low without loading another part: part 9 without `slice-26` keeps the 1,752
MB case (it was in `slice-25`, starting at about 750 MB); moving the cut further on puts `slice-36` to `slice-47`
together again, the folders that peaked at 1,837 MB before slice 47's recut. So a thirteenth part, `slice-25` and
`slice-26` on their own, every other part unchanged:

| | `PART_STARTS` |
| --- | --- |
| Old | `slice-02a`, `slice-03b`, `slice-06a`, `slice-07c`, `slice-10a`, `slice-12b`, `slice-16`, `slice-22`, `slice-27`, `slice-36`, `slice-41` |
| New | `slice-02a`, `slice-03b`, `slice-06a`, `slice-07c`, `slice-10a`, `slice-12b`, `slice-16`, `slice-22`, `slice-25`, `slice-27`, `slice-36`, `slice-41` |

Expected: part 9 (`slice-22` to `slice-24`, about 3 minutes) under about 1.1 GB; part 10 (`slice-25`, `slice-26`, about
4 minutes) with `slice-25` from about 300 MB retained, its worst spike to about 1.3 GB, and `slice-26` from about 520 MB.
Parts 11 to 13 are the old parts 10 to 12. The parts run side by side, so the wall clock does not grow; one more runner
job.

## 4. The results

(The full run follows.)
