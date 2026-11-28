# chore/e2e-recut-parts: the full run's parts after slice 39

Branch `chore/e2e-recut-parts` from `dev` at `74f815c` (after slice 39 and its preview measurement), 28 November 2026.
No application code and no e2e spec changes: only where the parts are cut. The changed files are `e2e/parts.ts`, its
unit test `tests/e2e-parts.test.ts` (its expected cut) and CLAUDE.md's line that names the cut. The number of parts stays
eleven. The change is checked by a full run, as every recut before it.

## 1. Why

The recut rule (CLAUDE.md, "The full run in eleven parts") asks for one. In the last three full runs, part 11, the last
(`slice-27` to `slice-39`), ran its tests for 963, 916 and 937 s. Its jobs took 18:14, 17:22 and 18:05. The next longest
part by median is part 8, at 13:52. Part 11 is longest by about four minutes. Part 6 (`slice-10a` to `slice-12b`) also
peaked at 1,689 and 1,736 MB in the last two runs.

## 2. The facts and the model

The source is the artifacts `part-<n>` of the full runs 46147574548 (slice 39, step 6, `4f34b1d`), 46152508526 (step 7,
`2463e76`) and 46172455028 (the closing, `56ac2e2`). The data is each part's memory logs (`.tests.jsonl`, and
`.server.jsonl` for the child server's `heapUsedMb`). They were read with a throwaway script in the session's
scratchpad, not committed, and only numbers were read.

The method is PR 94's (`docs/prd/chore-e2e-parts-recut.md`, section 2). For each folder, over the three runs:
- **time:** the median wall time;
- **growth:** the median retained heap growth, at least 4 MB a test;
- **spike:** the peak above the folder's start heap, as a median and as the worst.

For each part:
- **time:** its folders' times + 30 s;
- **retained heap:** 330 MB + its folders' growth;
- **expected peak and worst peak:** the highest of the retained heap at a folder's start + that folder's median or worst
  spike.

On today's cut the model gives part 11 967 s (measured 916 to 963 s). It gives part 6 an expected peak of 1,808 MB
(measured 1,198, 1,689 and 1,736 MB).

## 3. The cut

| | `PART_STARTS` |
| --- | --- |
| Old (chore e2e parts recut) | `slice-02a`, `slice-03b`, `slice-06a`, `slice-07c`, `slice-10a`, `slice-13`, `slice-15c`, `slice-21`, `slice-25`, `slice-27` |
| New | `slice-02a`, `slice-04a`, `slice-07a`, `slice-08`, `slice-10c`, `slice-14a`, `slice-16`, `slice-23`, `slice-26`, `slice-30` |

The new cut came from an exhaustive search over the in-order cuts into eleven parts in two passes:
1. the shortest longest part, with every expected peak at most 1,500 MB and every worst peak at most 1,650 MB: 736 s;
2. then, among the cuts whose longest part is at most 740 s, the one with the lowest worst peak.

| Part | Folders | Tests | Model time | Retained | Expected peak | Worst peak |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | `fixes` to `slice-01b` | 89 | 590 s | ~1,070 MB | ~1,315 MB | ~1,400 MB |
| 2 | `slice-02a` to `slice-03b` | 90 | 736 s | ~1,210 MB | ~1,365 MB | ~1,480 MB |
| 3 | `slice-04a` to `slice-06b` | 103 | 717 s | ~1,210 MB | ~1,375 MB | ~1,460 MB |
| 4 | `slice-07a` to `slice-07c` | 94 | 622 s | ~1,155 MB | ~1,365 MB | ~1,425 MB |
| 5 | `slice-08` to `slice-10b` | 104 | 522 s | ~1,200 MB | ~1,360 MB | ~1,435 MB |
| 6 | `slice-10c` to `slice-13` | 73 | 368 s | ~1,320 MB | ~1,275 MB | ~1,345 MB |
| 7 | `slice-14a` to `slice-15d` | 89 | 537 s | ~1,230 MB | ~1,400 MB | ~1,425 MB |
| 8 | `slice-16` to `slice-22` | 100 | 704 s | ~1,070 MB | ~1,135 MB | ~1,290 MB |
| 9 | `slice-23` to `slice-25` | 55 | 274 s | ~1,080 MB | ~1,345 MB | ~1,390 MB |
| 10 | `slice-26` to `slice-28` | 61 | 410 s | ~1,015 MB | ~1,065 MB | ~1,300 MB |
| 11 | `slice-30` to `slice-39` | 123 | 693 s | ~1,075 MB | ~1,220 MB | ~1,240 MB |

**The old cut in the same model:** part 11 967 s; part 8 734 s. The worst peaks are part 6 1,822 MB, part 11 1,810 MB
and part 7 1,792 MB.

**Room for the next slices:** a new slice's folder joins part 11 (the recut rule). At 693 s it has about 40 s before it
reaches part 2's 736 s, roughly one slice of 15 to 20 tests. Part 11's heap has room: about 1,240 MB at worst.

**Twelve parts** would shorten the longest part only to 657 s, about 80 s of wall clock (`slice-34` to `slice-39` as a
twelfth part, the rest as today). The extra job costs about 3 runner minutes a run: its checkout, install and its dev
server's start and warm-up. The heap is already under the bar with eleven. So twelve is not clearly better, and the
count stays eleven.

## 4. The results

The full run on this branch is in section 4 once it has run.
