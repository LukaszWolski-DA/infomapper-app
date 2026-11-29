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

## After slice 40: part 11's heap (chore/e2e-part-11-heap, 29 November 2026)

Branch `chore/e2e-part-11-heap` from `dev` at `9533ad5`. Only the cut changes (`e2e/parts.ts`, `tests/e2e-parts.test.ts`,
CLAUDE.md's line); no test and no application code. The workflow reads `PART_COUNT` and needs no change.

**Why:** slice 40's folder joined part 11 (`slice-30` to `slice-40`), which peaked at 1,853 MB in slice 40's step 6 run
and at **1,948 MB** in its closing run (46281932736), over the 1,900 MB line Łukasz set. Parts 5 and 8 had peaked at
1,729 and 1,651 MB on the same cut.

**The model** is section 2's, over the full runs 46181118649 (this cut's own, without slice 40), 46239133767 (slice 40,
step 6) and 46281932736 (slice 40's closing): per folder the median wall time, the median retained growth (the lowest
heap within the next 90 s, at least 4 MB a test) and the spike above the retained heap at the folder's start, median and
worst. It reproduces today's cut: part 11 expected 1,852 MB (measured 1,366 without slice 40, then 1,853 and 1,948),
part 5 1,613 MB (measured 1,353 to 1,729), part 8 1,715 MB (measured 1,202 to 1,651). The worst-spike figure is too
pessimistic to cut by (no cut into 11 or 12 parts keeps it under 1,600 MB), so the cut is by the expected peak.

**The options:**

| | Longest part (model) | Highest expected peak | Highest worst peak | CI cost |
| --- | --- | --- | --- | --- |
| Today's cut | 713 s (part 2) | 1,852 MB (part 11) | 2,017 MB | – |
| **Eleven parts, recut** | **713 s (part 2, unchanged)** | **1,507 MB (part 4)** | **1,732 MB** | **the same runner minutes** |
| Twelve parts | 612 s (part 1) | 1,495 MB | 1,681 MB | about 3 runner minutes more a run (one more job's checkout, install, server start and warm-up), about 100 s less wall clock |

No cut, with eleven or twelve parts, brings the expected peak much under about 1,500 MB: a few folders grow the retained
heap by about 400 to 600 MB on their own (`slice-13`, `slice-25`, `fixes`) or spike by about 800 MB (`slice-12b`,
`slice-36`). A twelfth part lowers the expected peak by 12 MB only, so **the count stays eleven**.

**The cut:**

| | `PART_STARTS` |
| --- | --- |
| Old (after slice 39) | `slice-02a`, `slice-04a`, `slice-07a`, `slice-08`, `slice-10c`, `slice-14a`, `slice-16`, `slice-23`, `slice-26`, `slice-30` |
| New | `slice-02a`, `slice-04a`, `slice-07a`, `slice-09`, `slice-10c`, `slice-14a`, `slice-15d`, `slice-20`, `slice-26`, `slice-34` |

Parts 1, 2, 3 and 6 keep their folders; `slice-08` moves into part 4, `slice-15d` into part 8, `slice-20` to `slice-22`
into part 9, and `slice-30` to `slice-33` into part 10.

**The full run:** [46288297933](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46288297933) on
`3a5991dccae0d6c2fc0eef5cd39cc52f5d76a064`, 17 min 11 s: **988 passed, 0 failed, 0 flaky, 16 skipped, 0 expected
failures**, the same tests as before. One server per part, no restart.

| Part | Before: folders | Before: job (tests), heap peak | After: folders | After: job (tests), heap peak |
| --- | --- | --- | --- | --- |
| 1 | `fixes` to `slice-01b` | 11:25 (581 s), 1,319 MB | `fixes` to `slice-01b` | 11:34 (588 s), 1,162 MB |
| 2 | `slice-02a` to `slice-03b` | 14:05 (732 s), 1,271 MB | `slice-02a` to `slice-03b` | 11:42 (589 s), 1,560 MB |
| 3 | `slice-04a` to `slice-06b` | 12:42 (652 s), 1,227 MB | `slice-04a` to `slice-06b` | **15:43** (816 s), 1,224 MB |
| 4 | `slice-07a` to `slice-07c` | 10:30 (524 s), 1,358 MB | `slice-07a` to `slice-08` | 14:35 (745 s), 1,471 MB |
| 5 | `slice-08` to `slice-10b` | 9:00 (452 s), 1,663 MB | `slice-09` to `slice-10b` | 8:52 (429 s), 1,361 MB |
| 6 | `slice-10c` to `slice-13` | 6:12 (296 s), 1,645 MB | `slice-10c` to `slice-13` | 8:00 (365 s), 1,362 MB |
| 7 | `slice-14a` to `slice-15d` | 9:37 (471 s), 1,552 MB | `slice-14a` to `slice-15c` | 9:13 (443 s), 1,558 MB |
| 8 | `slice-16` to `slice-22` | 13:59 (714 s), 1,202 MB | `slice-15d` to `slice-19` | 8:18 (391 s), 1,450 MB |
| 9 | `slice-23` to `slice-25` | 5:15 (232 s), 1,269 MB | `slice-20` to `slice-25` | 10:29 (510 s), 1,425 MB |
| 10 | `slice-26` to `slice-28` | 7:06 (327 s), 1,213 MB | `slice-26` to `slice-33` | 9:32 (465 s), 1,246 MB |
| 11 | `slice-30` to `slice-40` | 9:53 (510 s), **1,948 MB** | `slice-34` to `slice-40` | 9:04 (444 s), **1,742 MB** |

"Before" is slice 40's closing run, 46281932736 on `d6c5619`, 15 min 42 s.

**What changed:**
- **Heap:** the highest peak is part 11's 1,742 MB (was 1,948 MB); every other part is at most 1,560 MB (was up to
  1,663 MB). Part 11 peaked in its last folder, `slice-40` (S40-04): 1,068 MB retained at the folder's start plus a
  674 MB spike, within that folder's worst spike so far (697 MB). The model expected about 1,445 MB there; the gap is a
  spike's spread, as section 4 saw.
- **Time:** the longest job is part 3, 15:43, whose folders did not change: its tests took 816 s, against 544, 712 and
  652 s in the three earlier runs. This run's runners were slower all over (17:11 wall clock against 15:42; 117 runner
  minutes against 110 for the same tests). On the model the longest part stays part 2's 713 s, as before.
- **Room for the next slices:** a new slice joins part 11, which starts at `slice-34` with about 330 MB and reaches about
  1,070 MB retained by `slice-40`. One more slice like slice 40 (about 235 MB retained and a 500 to 700 MB spike) would
  bring its peak back near 1,900 MB, so the next slice's closing run decides the next recut.
