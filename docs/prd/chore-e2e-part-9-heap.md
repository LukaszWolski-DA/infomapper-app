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

**The full run:** [47695684224](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47695684224) on
`d28601b6d92e9fab1316e1da628c564bb2a0860b`, 15 min 5 s (20:07:54 to 20:22:59 UTC, 6 December): **1,150 passed, 1 failed,
0 flaky, 16 skipped, 0 expected failures**. One server per part, no restart.

| Part | Folders | Part's time | Heap peak |
| --- | --- | --- | --- |
| 1 | `fixes` to `slice-01b` | 634 s | 1,233 MB |
| 2 | `slice-02a` to `slice-03a` | 699 s | 1,211 MB |
| 3 | `slice-03b` to `slice-05a` | 559 s | 1,483 MB |
| 4 | `slice-06a` to `slice-07b` | 679 s | 1,164 MB |
| 5 | `slice-07c` to `slice-09` | 578 s | 1,572 MB |
| 6 | `slice-10a` to `slice-12a` | 691 s | 1,148 MB |
| 7 | `slice-12b` to `slice-15d` | 738 s | 1,470 MB |
| 8 | `slice-16` to `slice-21` | 464 s | 1,633 MB |
| 9 | `slice-22` to `slice-24` | 286 s | 1,205 MB |
| 10 | `slice-25` to `slice-26` | 338 s | 1,275 MB |
| 11 | `slice-27` to `slice-35` | 444 s | 1,285 MB |
| 12 | `slice-36` to `slice-40` | 423 s | 1,323 MB |
| 13 | `slice-41` to `slice-47` | 579 s | 1,648 MB |

Part 9's old folders peak at 1,205 and 1,275 MB, against 1,916 MB together; the run's highest peak is 1,648 MB.

**The failure:** S41-05 ("a lineage table's cell steers the window; …", part 13, folders unchanged by this cut) timed out
waiting for the details window's popup after the pop-out click (`popOut`, line 58), and the settle fixture's teardown
then waited out its time too. The single-file check
[47697379917](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47697379917) (3 rounds) passed 3 of 3: a
flake under load, not caused by the cut. Reported to Łukasz; `fix/e2e-s41-05-popup` looks into it.

**The second full run** (Łukasz's call):
[47699579648](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47699579648) on
`5c8f54fce354c5810bc60fd74e94828bc3f6b7e4`, 17 min 2 s (20:45:15 to 21:02:17 UTC): **1,151 passed, 0 failed, 0 flaky,
16 skipped, 0 expected failures**. One server per part, no restart. Parts' times and heap peaks, 1 to 13: 635 s 1,175 MB /
677 s 1,234 / 540 s 1,669 / 543 s 1,260 / 399 s 1,757 / 534 s 1,542 / 842 s 1,325 / 435 s 1,619 / **248 s 1,151** /
**354 s 1,273** / 532 s 1,420 / 286 s 1,574 / 701 s 1,485. Parts 9 and 10 (the old part 9's folders) stay near 1.2 to
1.3 GB in both runs; the highest peak is part 5's 1,757 MB (`slice-07c` to `slice-09`, unchanged, its known spike).
