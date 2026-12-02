# chore/e2e-measuring-paths: measuring commands by path, and the parts after slice 43

Branch `chore/e2e-measuring-paths` from `dev` at `373ba1a` (slice 43's merge), 2 December 2026. No application code and
no change to what any spec does: only the measuring commands' text, the idea it settles and this record. The parts stay
as they are (§ 2).

## 1. The measuring commands name their spec by its path

**Why.** Slice 42's preview measurement (`docs/prd/slice-42-acceptance.md`, "A slip in the run") ran
`MEASURE=1 PG_BASE_URL=<preview> npx playwright test --config playwright.pg.config.ts S42-measure` in Git Bash, and
Playwright 1.63 took no file filter from the bare name: it ran every spec of `e2e/slice-29`, S30-measure's writes on the
demo included. The same name given as a path selects one file in every case.

**What changed** (each command now gives `e2e/slice-29/<spec>.spec.ts`):

| Where | Spec |
| --- | --- |
| `CLAUDE.md`, "Commands" | S29-08 (`S29-08-measure.spec.ts`), S30-measure, S39-measure (S42-measure already had its path) |
| `README.md`, the commands' table | S39-measure |
| the specs' own header comments | `S29-08-measure.spec.ts` (two commands), `S30-measure`, `S39-measure`, `S40-measure`, `S41-measure`, `S42-measure` |

The acceptance docs of slices 30 and 39 to 42 keep the commands as they were run: they are records, not instructions.
`docs/ideas.md`'s "The measuring commands by path" is marked done.

**The check** (`--list` only: nothing ran, and `PG_BASE_URL` pointed at a closed local port, so no preview was
reached): `MEASURE=1 PG_BASE_URL=http://127.0.0.1:9 npx playwright test --config playwright.pg.config.ts
e2e/slice-29/<spec>.spec.ts --list` lists exactly that one file for each of S29-08-measure, S30-measure, S39-measure,
S40-measure, S41-measure and S42-measure. The bare name `S30-measure` listed one file too in this check, so slice 42's
slip did not reproduce here (it happened against the preview, in that session's Git Bash); the path is right in both.

## 2. The parts: no recut

**The rule** (Łukasz's prompt for this chore, and CLAUDE.md's recut rule): recut `PART_STARTS` only if one part is high in
all three of the last full runs (over about 1,700 MB) or clearly the longest in all three.

**The facts**, from each part's artifacts (`part.json`, and the child server's `heapUsedMb` in
`e2e-memory-ci-part<n>.server.jsonl`), read with a throwaway script in the session's scratchpad: the job's time on the
runner, the tests' own time (`part.json`'s start to end) and the heap peak.

| Part | 46732433526 (slice 42 step 6, `56732a7`) | 46745501848 (slice 42 closing, `7225cc3`) | 46906810569 (slice 43 step 4, `6f4dceb`) |
| --- | --- | --- | --- |
| 1 | 11:40 · 10:21 · 1,289 MB | 14:39 · 8:44 · 1,437 MB | 14:40 · 13:09 · 1,302 MB |
| 2 | **12:45** · 11:28 · 1,562 MB | **17:43** · 14:27 · 1,402 MB | 14:37 · 13:11 · 1,235 MB |
| 3 | 12:35 · 10:58 · 1,301 MB | 13:56 · 10:35 · 1,449 MB | **14:57** · 10:14 · 1,519 MB |
| 4 | 12:28 · 11:02 · 1,558 MB | 10:18 · 9:09 · **1,780 MB** | 14:42 · 13:14 · 1,316 MB |
| 5 | 11:27 · 9:54 · 1,084 MB | 12:43 · 6:24 · 1,346 MB | 8:53 · 7:37 · 1,335 MB |
| 6 | 8:11 · 6:31 · 1,453 MB | 9:39 · 8:04 · 1,311 MB | 6:38 · 5:29 · 1,615 MB |
| 7 | 11:20 · 9:46 · 1,055 MB | 9:04 · 7:30 · 1,564 MB | 8:56 · 7:38 · 1,593 MB |
| 8 | 10:27 · 8:51 · 1,199 MB | 8:55 · 6:08 · 1,354 MB | 13:12 · 5:58 · 1,436 MB |
| 9 | 11:52 · 10:13 · 1,521 MB | 12:11 · 10:39 · 1,295 MB | 9:36 · 8:19 · **1,715 MB** |
| 10 | 8:13 · 7:09 · 1,301 MB | 12:46 · 8:48 · 1,212 MB | 11:34 · 9:19 · 1,210 MB |
| 11 | 7:34 · 6:06 · 1,176 MB | 8:33 · 6:56 · 1,184 MB | 5:53 · 4:42 · 1,282 MB |
| 12 | 6:54 · 5:27 · 1,267 MB | 8:15 · 6:36 · 1,454 MB | 9:49 · 8:11 · 1,355 MB |

Each cell is the job's time · the tests' time · the heap peak. Slice 42's acceptance tables give the job's time; slice
43's step 4 table gave the tests' time (`part.json`); both are here.

**The decision: no recut.**
- **Heap:** no part is over about 1,700 MB in all three runs. The two peaks over it belong to different parts in
  different runs (part 4's 1,780 MB, part 9's 1,715 MB), and each of those parts was at 1,295 to 1,558 MB in the other
  two runs. Every peak is under 1,900 MB.
- **Time:** part 2 is the longest job in two runs (12:45, 17:43), but not in the third: there parts 3, 4, 1 and 2 finish
  within 20 s of each other (14:57, 14:42, 14:40, 14:37), and by the tests' own time part 4 (13:14) and part 1 (13:09)
  are as long as part 2 (13:11). No part is clearly the longest in all three. The last part (12) is among the shorter
  ones, so CLAUDE.md's recut rule for a new slice's folder does not apply either. The runner's time varies by several
  minutes from run to run on the same tests (part 8: 8:55 to 13:12).
- Nothing in `e2e/parts.ts` or `tests/e2e-parts.test.ts` changes, so no full run is needed for this chore.
