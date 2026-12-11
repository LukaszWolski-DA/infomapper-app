# Slice 52 – Help 2c: chapter D, mappings (5 topics)

Status: **proposed** (11 December 2026); the example's story, the 5 topics and decisions D-D1 to D-D5 accepted by Łukasz on
11 December 2026 ("Help 2c OK"). Help 2 is split into 2a (chapter B, slice 50), 2b (chapter C, slice 51) and 2c (this
slice: the rest of chapter D). **The path is an assumption: full, without a migration** (the example is a seed, AD-46).
Branch `slice/52-help-2c-mappings`, from `dev` (with the tag `slice-51`). PRD file:
`docs/prd/slice-52-help-2c-mappings.md`; step 1 writes `docs/prd/slice-52-acceptance.md`. **The slice number is an
assumption** (step 1 confirms it).

**Files in Łukasz's Downloads folder:** this PRD and `help-2c-topics.md` (findings, the example's story for chapter D,
the 5 topics' texts and decisions D-D1 to D-D5, accepted). SHA-256 of both: given in the prompt.

## 1. Why

Chapter D is the mapping: the promise to the developer. Four of its topics are active since Help 1 (Direct copy,
Transformation, Several inputs, Four-eyes approval); this slice adds the other five. Writing them showed that the example
has **no Draft mapping, no type problem and no attribute with two mappings**; one addition (Alex's first try at
Station.geo_point) gives all three.

## 2. What to build

### The topics (texts as in `help-2c-topics.md`, word for word)

- D1–D5 in the topic record and page as Help 1, 2a and 2b; all five are terms.
- `[CC: check]` marks: confirm each against the app; the app wins; list every change to the accepted text with its reason.
- Chapter D leaves `HELP_SOON`; related topics in Help 1, 2a and 2b that point to D topics (e.g. `soon: "Statuses"`)
  become links; the page's "still to come" starts with chapter E ("Help 4" per `HELP_SOON`; step 1 confirms the names of
  the next help slices).
- One canvas per term topic (the help test's rule).

### The example's additions (the file's section "The example's story for chapter D")

1. Two direct copies, both `Draft`, by Alex: STATION_STATUS.LAT → Station.geo_point and STATION_STATUS.LON →
   Station.geo_point; each fails the type check (numeric(9,6) into `custom` geography).
2. A Note on the LAT one, the file's text.
3. Dated 8 December before the sign-off, so Compare with *Stage 1 sign-off* still shows its nine lines.
4. Five canvases in *Learn: D Mappings*: *Topic: Combined mapping*, *Topic: Statuses*, *Topic: Type check*, *Topic: Sent
   back to review*, *Topic: Mapping notes*, with the cards the file lists, one row each, no line through a card, no
   figure equal to another canvas's.
5. *Topic: Informative entity* re-laid if a new LAT/LON line would pass through a card (it shows Station and
   STATION_STATUS), keeping its two-row exception or naming the change in `EXAMPLE_TWO_ROW_CANVASES`' reason.
6. The deliberate gaps updated: Station.geo_point fed only by two Drafts with a type problem; STATION_STATUS.LAT and LON
   no longer "not read" (`tests/example-seed.test.ts`, `docs/help/README.md`).
7. Help 1, 2a and 2b stay true: C3's walk step on geo_point changes (the file's text); Four-eyes approval's rule «a
   reviewer may add a note and still approve» changes (D-D5, the file's text); every other quoted count or line the
   additions change is updated and listed.
8. Made-up data only; read-only and the same for everyone.

### The "?" (D-D3)

Two new term keys in `HELP_TERMS`: the mapping panel's `Status` (topics Statuses, Four-eyes approval) and its `Inputs`
fold (Combined mapping, Transformation), drawn with `help` on `Field` and `Fold`. InfoCube's dimensional mapping panel is
not part of it.

### Ideas (D-D4)

Add to `docs/ideas.md`: D-50's hint (a combined mapping that mixes source systems, in Data Vault 2.0 mode) is decided but
not built; rainy_days in the example would show it. The help says nothing about it.

### Places

As listed under each topic.

### Not in this slice

Building D-50's hint; InfoCube's dimensional mappings' statuses and notes (chapter G); canvas notes (chapter F).

## 3. Data model

None expected: seed and code only.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 2 and at the closing.

1. **Reconnaissance.** Copy the two files from Downloads into `docs/prd/` and check them with `cmp` and SHA-256 (stop if
   either differs; a " (1)" suffix is possible). Answer in `slice-52-acceptance.md` the questions in section 6. Screens
   on the demo and the example only. No application code.
2. **The example's additions**, with Help 1, 2a and 2b's affected texts in the same step; full run.
3. **The 5 texts, the places, the two "?", the help test, `docs/ideas.md`.** Click through every walk-through.
4. **Closing:** `ui:check` of chapter D's new topics and places (1,280, 1,440 and 1,920 px, light and dark, the 12 px
   measurement), `npm run typecheck` on the whole project, the full run, docs (a note under D-100 for chapter D's
   content, under AD-46 if the seed's rules change), the manual review steps in the PR description. **Stop.** Merge
   into `dev` only on Łukasz's command; his review on `dev`; then the tag `slice-52`.

## 5. Acceptance criteria

| ID | Criterion |
| --- | --- |
| S52-01 | Chapter D's 5 topics are active with the accepted texts and form; every change from the accepted text is listed with its reason. |
| S52-02 | Each opens its own place; each has its own canvas and figure, none equal to another; every walk-through can be followed click by click. |
| S52-03 | The example shows the additions read-only: the two Drafts with their type problem, the Note, the five canvases; the `Status` and `Inputs` "?" open their topics. |
| S52-04 | Help 1's, 2a's and 2b's topics still hold (C3 and Four-eyes as changed); Compare with Stage 1 sign-off still shows nine changes. |
| S52-05 | Nothing breaks: the help test, `npm run typecheck` and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge): Help → chapter D, each topic → Open in example → its walk-through;
a mapping's `Status` and `Inputs` "?".

## 6. Questions for step 1

- Q1 The additions in the seed, dated before the sign-off; Compare still nine; how they go in (hand-written rows or the
  app's commands, as `tests/example-story.test.ts` checks them).
- Q2 Every `[CC: check]` mark: the app's real text (the status bar's counts, the entity and bundle panels' status counts,
  the document filter's labels, the source-to-target's Type check and Note columns, InfoCatalog's labels, the canvas
  line menu, a Reviewer's Note field, Compare's line for Rental.status, Model consistency's place).
- Q3 The Help 1, 2a and 2b texts the additions change (C3, Four-eyes, counts, figures that show Station or
  STATION_STATUS).
- Q4 The five canvases, their places, and whether *Topic: Informative entity* needs a new layout.
- Q5 The help test's extension and the two "?" keys (where they are drawn, `termMatches`).
- Q6 Risks, the split, the path, the full run's parts.
