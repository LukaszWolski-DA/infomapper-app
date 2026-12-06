# Chore: the full run's parts recut after slice 47 (chore/recut-e2e-parts-47)

Branch `chore/recut-e2e-parts-47` from `dev` at `f165f44` (slice 47's merge, tag `slice-47`), on Łukasz's request of
6 December 2026: shared infrastructure, so outside a slice (CLAUDE.md, "The slice cycle", 4). Only the cut changes
(`e2e/parts.ts`, `tests/e2e-parts.test.ts`, CLAUDE.md's line); no test and no application code. The workflow reads
`PART_COUNT`, which stays 12, and needs no change.

## 1. Why

In slice 47's closing full run (47587199671) parts 4 (`slice-07a` to `slice-08`) and 12 (`slice-39` to `slice-47`)
peaked at 1,847 and 1,837 MB, near CLAUDE.md's mark of about 2 GB, and the next slice's folder joins part 12.

## 2. The facts and the model

The source is the artifacts `part-<n>` of the full runs 47587199671 (slice 47's closing, `3d66f72`), 47578569258
(slice 47's first full run, `07cbbe4`), 47566290928 (slice 44 with `dev`) and 47539148942 (slice 46's closing): each part's
memory logs (`.tests.jsonl`, and `.server.jsonl` for the child server's `heapUsedMb`). They were read with a throwaway
script in the session's scratchpad, not committed; only numbers were read.

The method is the earlier recuts' (`chore-e2e-recut-parts.md`, section 2 and "After slice 40"). For each folder, over the
runs: the median wall time; the median retained growth (the lowest heap within the 90 s after the folder, at least 4 MB a
test); the spike above the retained heap at the folder's start, as a median and as the worst. For each part: its folders'
times + 30 s; a retained heap from 330 MB plus its folders' growth; the expected peak (and the worst) as the highest
retained heap at a folder's start plus that folder's median (worst) spike. The next slice is modelled as a folder like
slice 47's (146 s, 112 MB retained, a 429 MB spike).

**The child server's peaks in the four runs** (parts 1 to 12):

| Run | Peaks (MB) |
| --- | --- |
| 47587199671 | 1,321 / 1,223 / 1,261 / **1,847** / 1,444 / 1,627 / 1,188 / 1,337 / 1,333 / 1,232 / 1,249 / **1,837** |
| 47578569258 | 1,358 / 1,368 / 1,233 / 1,289 / 1,357 / 1,380 / 1,525 / 1,462 / 1,385 / 1,155 / 1,093 / 1,497 |
| 47566290928 | 1,238 / 1,771 / 1,301 / 1,301 / 1,518 / 1,517 / 1,048 / 1,444 / 1,672 / 1,221 / 1,311 / 1,264 |
| 47539148942 | 1,366 / 1,701 / 1,328 / 1,318 / 1,382 / 1,664 / 1,499 / 1,215 / 1,363 / 1,137 / 1,142 / 1,593 |

**Today's cut in the model:** part 12 is the highest, expected 1,656 MB (worst 1,837), and with the next slice expected
1,768 MB in 886 s, the longest part; part 6 expected 1,529 MB; part 2 1,483 MB; part 4 1,409 MB (its measured peaks
spread from 1,289 to 1,847 MB, a spike's spread, as the earlier docs saw). The longest part now is part 12, 740 s.

## 3. The cut

Twelve parts as before (no extra job), cut by the expected peak with every part at most about 12 minutes; the first cut
that keeps every part's expected peak at or under 1,410 MB, the last part included with the next slice:

| | `PART_STARTS` |
| --- | --- |
| Old | `slice-02a`, `slice-04a`, `slice-07a`, `slice-09`, `slice-10c`, `slice-14a`, `slice-15d`, `slice-20`, `slice-26`, `slice-34`, `slice-39` |
| New | `slice-02a`, `slice-03b`, `slice-06a`, `slice-07c`, `slice-10a`, `slice-12b`, `slice-16`, `slice-22`, `slice-27`, `slice-36`, `slice-41` |

| Part | Folders | Model: time | Expected peak | Worst peak |
| --- | --- | --- | --- | --- |
| 1 | `fixes` to `slice-01b` | 617 s | 1,250 MB | 1,356 MB |
| 2 | `slice-02a` to `slice-03a` | 555 s | 1,305 MB | 1,387 MB |
| 3 | `slice-03b` to `slice-05a` | 696 s | 1,214 MB | 1,373 MB |
| 4 | `slice-06a` to `slice-07b` | 554 s | 1,389 MB | 1,515 MB |
| 5 | `slice-07c` to `slice-09` | 459 s | 1,201 MB | 1,325 MB |
| 6 | `slice-10a` to `slice-12a` | 495 s | 1,381 MB | 1,621 MB |
| 7 | `slice-12b` to `slice-15d` | 703 s | 1,398 MB | 1,542 MB |
| 8 | `slice-16` to `slice-21` | 602 s | 1,259 MB | 1,339 MB |
| 9 | `slice-22` to `slice-26` | 561 s | 1,353 MB | 1,417 MB |
| 10 | `slice-27` to `slice-35` | 524 s | 1,316 MB | 1,444 MB |
| 11 | `slice-36` to `slice-40` | 349 s | 1,327 MB | 1,564 MB |
| 12 | `slice-41` to `slice-47` | 576 s | 1,295 MB | 1,477 MB |

With the next slice, part 12: expected 1,408 MB in 722 s. The highest expected peak goes from 1,656 to 1,398 MB, the
longest part from 740 to 703 s. `slice-07a` and `slice-07b`, the heaviest pair, stay together in part 4 without
`slice-07c` and `slice-08`; InfoCatalog's folders are split at `slice-41`.

A thirteenth part was modelled too: it lowers the highest expected peak only to 1,389 MB, so it is not worth a job.

## 4. The results

The full run on the branch: see below (filled when it has run).
