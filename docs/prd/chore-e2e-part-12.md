# Chore: a twelfth e2e part before slice 41 (chore/e2e-part-12)

Branch `chore/e2e-part-12` from `dev` at `3dafebd`, on Łukasz's decision C7 (a) in slice 41's step 1
(`docs/prd/slice-41-acceptance.md`, § 1 and § 12, step 0): shared infrastructure, so outside the slice (CLAUDE.md, "The
slice cycle", 4). Only the cut changes (`e2e/parts.ts`, `tests/e2e-parts.test.ts`, the count's words in
`scripts/e2e.ts` and CLAUDE.md); no test and no application code. The workflow reads `PART_COUNT` and needs no change.

**Why:** after chore PR 109 part 11 (`slice-34` to `slice-40`) peaked at 1,742 MB, starting at about 330 MB and reaching
about 1,070 MB retained by `slice-40`, whose spike added about 674 MB (`chore-e2e-recut-parts.md`, "After slice 40").
Slice 41 would join that part as its last folder, the largest InfoCatalog folder yet (two pages per test for the details
window, downloads, tables of 500 rows): on the same model about 1,300 MB retained before its own spike, so a peak near or
over the 1,900 MB line.

**The cut:** a twelfth part from `slice-39`, so InfoCatalog's folders (`slice-39`, `slice-40`, later `slice-41`) run on a
fresh server of their own.

| | `PART_STARTS` |
| --- | --- |
| Old (after slice 40) | `slice-02a`, `slice-04a`, `slice-07a`, `slice-09`, `slice-10c`, `slice-14a`, `slice-15d`, `slice-20`, `slice-26`, `slice-34` |
| New | the same, then `slice-39` |

Parts 1 to 10 keep their folders; part 11 becomes `slice-34` to `slice-38`, part 12 `slice-39` and later. The cost is one
more job a run (its checkout, install, server start and warm-up: about 3 runner minutes, the earlier doc's figure), with
a little less wall clock since part 11's tests are split.

**Expected** (an estimate from the earlier doc's figures, before the run): part 11 without `slice-39` and `slice-40` well
under its 1,742 MB; part 12 starting at about 330 MB, with slice 40's spike (up to about 700 MB) on a smaller retained
heap, so about 1,300 MB or less; with slice 41 later, part 12's expected peak stays under about 1,600 MB.

**The full run:** [46295722184](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46295722184) on
`8eef30998b7281458972a4a2b47142e5b942bf0e`, 17 min 57 s: **988 passed, 0 failed, 0 flaky, 16 skipped, 0 expected
failures**, the same tests as PR 109's run. One server per part, no restart (one child start each).

| Part | Folders | Job (tests) | Heap peak | PR 109's run (46288297933) |
| --- | --- | --- | --- | --- |
| 1 | `fixes` to `slice-01b` | 14:16 (768 s) | 1,309 MB | 11:34 (588 s), 1,162 MB |
| 2 | `slice-02a` to `slice-03b` | **16:27** (899 s) | 1,220 MB | 11:42 (589 s), 1,560 MB |
| 3 | `slice-04a` to `slice-06b` | 11:11 (579 s) | 1,349 MB | 15:43 (816 s), 1,224 MB |
| 4 | `slice-07a` to `slice-08` | 10:57 (559 s) | 1,785 MB | 14:35 (745 s), 1,471 MB |
| 5 | `slice-09` to `slice-10b` | 7:15 (377 s) | 1,505 MB | 8:52 (429 s), 1,361 MB |
| 6 | `slice-10c` to `slice-13` | 7:19 (362 s) | 1,609 MB | 8:00 (365 s), 1,362 MB |
| 7 | `slice-14a` to `slice-15c` | 9:01 (459 s) | 1,570 MB | 9:13 (443 s), 1,558 MB |
| 8 | `slice-15d` to `slice-19` | 9:36 (489 s) | 1,344 MB | 8:18 (391 s), 1,450 MB |
| 9 | `slice-20` to `slice-25` | 9:21 (485 s) | **1,831 MB** | 10:29 (510 s), 1,425 MB |
| 10 | `slice-26` to `slice-33` | 8:45 (441 s) | 1,322 MB | 9:32 (465 s), 1,246 MB |
| 11 | `slice-34` to `slice-38` | 6:29 (312 s) | 1,293 MB | `slice-34` to `slice-40`: 9:04 (444 s), 1,742 MB |
| 12 | `slice-39` to `slice-40` | 5:15 (220 s) | 1,087 MB | – |

"Tests" is the part's own time (`part.json`: its server, warm-up and tests); the heap peak is the dev server's child
process, as the job summary reads it.

**What changed:**
- **Parts 11 and 12:** the former part 11 split into 1,293 MB (`slice-34` to `slice-38`) and 1,087 MB (`slice-39` and
  `slice-40`), against 1,742 MB together. Part 12 has about 800 MB of room under the 1,900 MB line for slice 41's folder,
  which on slice 40's figures (about 235 MB retained and a spike up to about 700 MB) gives an expected peak of about
  1,300 to 1,550 MB.
- **Parts 4 and 9,** whose folders did not change, peaked higher than in PR 109's run: 1,785 MB (was 1,471) and
  1,831 MB (was 1,425), under the line but near it. PR 109's model's highest expected peak was 1,507 MB (part 4); the gap is a spike's
  spread, as that doc saw for part 11 (its "What changed"). If either passes 1,900 MB in a later run, a separate chore
  recuts them; nothing in this branch touches them.
- **Time:** the longest job is part 2, 16:27 (899 s of tests, against 589 s in PR 109's run), its folders unchanged;
  parts 1 and 2 ran slower and part 3 faster than there, so the runners' spread again. The run's wall clock was 17:57
  (17:11 in PR 109's run). Part 12 is the shortest job.
