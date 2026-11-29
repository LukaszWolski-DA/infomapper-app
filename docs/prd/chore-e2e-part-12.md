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

**The full run:** see "The run" below.
