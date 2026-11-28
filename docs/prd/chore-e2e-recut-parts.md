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

**The full run:** [46181118649](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46181118649) on
`cd6d411c1e2077f3ed4e791c927c33a0a53fc653`, 14 min 12 s (19:25:42 to 19:39:54 UTC): **965 passed, 0 failed, 0 flaky, 16
skipped, 0 expected failures**, the same tests as before. Each part had one server, with no restart.

| Part | Before: folders | Before: job, heap peak | After: folders | After: job (tests' time), heap peak |
| --- | --- | --- | --- | --- |
| 1 | `fixes` to `slice-01b` | 11:07, 1,368 MB | `fixes` to `slice-01b` | 11:19 (575 s), 1,174 MB |
| 2 | `slice-02a` to `slice-03a` | 13:03, 1,159 MB | `slice-02a` to `slice-03b` | **13:05** (683 s), 1,304 MB |
| 3 | `slice-03b` to `slice-05a` | 11:36, 1,352 MB | `slice-04a` to `slice-06b` | 10:31 (544 s), 1,601 MB |
| 4 | `slice-06a` to `slice-07b` | 12:36, 1,281 MB | `slice-07a` to `slice-07c` | 10:11 (509 s), 1,608 MB |
| 5 | `slice-07c` to `slice-09` | 10:56, 1,528 MB | `slice-08` to `slice-10b` | 8:13 (417 s), **1,729 MB** |
| 6 | `slice-10a` to `slice-12b` | 9:55, **1,736 MB** | `slice-10c` to `slice-13` | 7:40 (357 s), 1,516 MB |
| 7 | `slice-13` to `slice-15b` | 9:17, 1,488 MB | `slice-14a` to `slice-15d` | 11:45 (581 s), 1,431 MB |
| 8 | `slice-15c` to `slice-20` | 13:52, 1,251 MB | `slice-16` to `slice-22` | 10:53 (544 s), 1,651 MB |
| 9 | `slice-21` to `slice-24` | 5:28, 1,505 MB | `slice-23` to `slice-25` | 5:06 (226 s), 1,374 MB |
| 10 | `slice-25` to `slice-26` | 4:56, 1,369 MB | `slice-26` to `slice-28` | 9:00 (420 s), 1,085 MB |
| 11 | `slice-27` to `slice-39` | **18:05**, 1,440 MB | `slice-30` to `slice-39` | 10:06 (513 s), 1,366 MB |

"Before" is the closing run of slice 39, 46172455028 on `56ac2e2`, 19 min 18 s. The heap limits were 7,898 to 8,039 MB in
both runs.

**What changed:**
- **Time:** the longest part is now part 2, 13:05, not part 11, 18:05. The run's wall clock fell from 19:18 to 14:12. The
  last part (10:06) has about three minutes before it is the longest, so the next slices can join it.
- **Heap:** every peak is under the rule's "about 2 GB": the highest is part 5's 1,729 MB, against 1,736 MB (part 6)
  before. Part 6 went down to 1,516 MB. The peaks the model expected (at most about 1,480 MB) were low by up to about
  300 MB in parts 3, 4, 5 and 8. A peak includes garbage not yet collected (CLAUDE.md, "Heap peaks"), and one run's
  peaks vary by that much (part 6 measured 1,198, 1,689 and 1,736 MB on the old cut). So the heap is as before, not
  lower; the gain of this recut is the time.
