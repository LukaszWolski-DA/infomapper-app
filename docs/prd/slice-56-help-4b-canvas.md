# Slice 56 – Help 4b: chapter F, the canvas and the working layer (9 topics)

Status: **proposed** (12 December 2026); the example's story, the 9 topics and decisions D-F1 to D-F6 accepted by Łukasz on
12 December 2026, 21:49 ("Akceptuje"), all as Claude recommended. Help 4 is split: 4a = E and I (slice 55, tagged), **4b = F
(this slice)**, 4c = H InfoDocumenter. **The path is an assumption: full, without a migration** (the example is a seed, AD-46).
Branch `slice/56-help-4b-canvas`, from `dev` (with the tag `slice-55`, at `5d64449` or later). PRD file:
`docs/prd/slice-56-help-4b-canvas.md`; step 1 writes `docs/prd/slice-56-acceptance.md`. **The slice number is an assumption**
(step 1 confirms it).

**Files in Łukasz's Downloads folder:** this PRD and `help-4b-topics.md` (findings, the example's story for chapter F, the 9
topics' texts and decisions D-F1 to D-F6, accepted). SHA-256 of both: given in the prompt.

## 1. Why

The canvas's working layer (frames, notes, labels, live canvases, the working context) and its views (layers, Focus, the
Changes view, names or aliases, notation, the page outline) are what a modeller uses every hour, and chapter F has no topic
yet. Writing the nine showed that the example has no frame, note or label at all, and that a reader of the example cannot
switch the working context, the names or the page outline: what the topics show must already be set in the seed.

## 2. What to build

### The topics (texts as in `help-4b-topics.md`, word for word)

- F1–F9 (terms) in the topic record and page as Help 1 to 4a.
- `[CC: check]` and `[seed]` marks: confirm each against the app; the app wins; list every change to the accepted text with
  its reason. Walk steps a reader cannot do say so (slice 55's D-S2 wording).
- **The chapter's order:** Frames, Notes, Labels and pins, Live canvases and the working context, Focus and the layers, The
  Changes view, Names or aliases on a canvas, IE and UML notation, The page outline.
- **D-F2:** «The page outline and a canvas in a new window» becomes «The page outline». A canvas in a new window is not built;
  it leaves the still-to-come list (its topic comes with the slice that builds it, under "Help goes with development"). Step 1
  confirms that nothing in the help or `docs/help/README.md` still promises it.
- Chapter F leaves `HELP_SOON`; related topics that point to it (e.g. E6's «Focus and the layers (chapter F)», G or B topics'
  `soon:` «Frames») become links; the page's "still to come" starts with chapter H ("Help 4c").
- One canvas per term topic; one row unless a line would cross a card, then two rows named in `EXAMPLE_TWO_ROW_CANVASES` with
  the reason; the figure test without exceptions. Frames and notes count as cards for the figure test if the test can see them
  (step 1 says).

### The example's additions (the file's section "The example's story for chapter F")

1. **Labels** GDPR-3 («Mask personal data outside production»: Customer.email, Customer.phone, the mappings into them, the
   columns CUSTOMER.EMAIL and PHONE) and BIKE-12 (Bike.purchase_date); GDPR-3 pinned to the project *Learn: F Canvas*.
2. **A live canvas** GDPR-3 in *Learn: F Canvas*: Customer and CUSTOMER as context cards with the labeled rows, the two mappings
   lit.
3. **Notes:** on Rental's card, pinned and Open, «Ask Finance: does a cancelled rental still count in revenue?» (Alex); a free
   note, Resolved, «Station names checked with the operations team.» (Sam).
4. **Frames** on *Topic: Frames*: concept *Fleet* (Bike, Bike Model); source system *BOOKING* (CUSTOMER, RENTAL, and BIKE from
   FLEET on purpose, D-F3); a free area *Later* (grey), collapsed, around Weather and DAILY_WEATHER.
5. **Names:** *Topic: Names on a canvas* with entity and attribute aliases shown, Rental's card an exception.
6. **The page outline** on *Topic: Page outline*: A4, Landscape, 7 pt, the cards inside page 1.
7. **Nine canvases** in a new project *Learn: F Canvas* between E and G (D-F4); F4's is the live canvas.
8. Dated 8 December before the sign-off: Compare *Stage 1 sign-off* with Now still nine changes, *Hand-over to developers* with
   Now «No changes.».
9. **The deliberate gaps** updated (`tests/example-seed.test.ts`, `scripts/example-gaps.ts`, `docs/help/README.md`): BIKE in the
   BOOKING frame, the open note.
10. **Help 1 to 4a stay true:** every text the additions change is updated and listed (at least «Projects and canvases»: seven
    projects and Learn: F's canvases), with slice 55's sweep over every count and name list.
11. Made-up data only; read-only and the same for everyone.

### The "?" (D-F5)

New term keys in `HELP_TERMS`: a frame's `Stands for` (Frames), a note's `Attached to` (Notes), an element's `Labels` (Labels
and pins). If one cannot carry a "?" today, step 1 says what it takes.

### The places

Each term topic opens its canvas with its object selected (a frame, a note, an attribute, a relationship) or none. F4 opens
the live canvas. F6 (the Changes view) opens its canvas; whether a place can turn the view on, step 1 says, with its cost; the
fallback is the walk's step «Press `Changes`». New place kinds for a frame or a note only if the existing arrivals cannot
select them (slice 47's `?note=` exists on the project home's links).

### The portfolio (D-F6, D-104)

`src/domain/portfolio/portfolio.ts`: the Help line «Help, chapters A to E, G and I, with a live example» → «Help, chapters A to
G and I, with a live example»; the Designed line for the remaining chapters names H, J, K and L; the date set to the merge day.

### Not in this slice

A canvas in a new window; a place that switches a reader's names, layer or notation; changes to how frames, notes or labels
work.

## 3. Data model

None expected: seed and code only.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 2 and at the closing.

1. **Reconnaissance.** Copy the two files from Downloads into `docs/prd/` and check them with `cmp` and SHA-256 (stop if
   either differs; a " (1)" suffix is possible). Answer in `slice-56-acceptance.md` the questions in section 6. Screens on the
   demo and the example only. No application code.
2. **The example's additions**, with Help 1 to 4a's affected texts in the same step; full run.
3. **The 9 texts, the places, the "?", the help test, the portfolio's data file.** Click through every walk-through.
4. **Closing:** `ui:check` of chapter F's new topics and places (1,280, 1,440 and 1,920 px, light and dark, the 12 px
   measurement), `npm run typecheck` on the whole project, the full run, docs (a note under D-100 for chapter F's content, under
   AD-46 if the seed's rules change, the D-T proposals for approval), the manual review steps in the PR description. **Stop.**
   Merge into `dev` only on Łukasz's command; his review on `dev`; then the tag `slice-56` on the slice's merge commit.

## 5. Acceptance criteria

| ID | Criterion |
| --- | --- |
| S56-01 | Chapter F's 9 new topics are active with the accepted texts and form, in the chapter's order, topic 9 named «The page outline»; every change from the accepted text is listed with its reason. |
| S56-02 | Each opens its own place; each has its own canvas and figure, none equal to another, no line through a card; every walk-through can be followed click by click. |
| S56-03 | The example shows the additions read-only: two labels (GDPR-3 pinned), the live canvas GDPR-3 with context cards, two notes (one open and pinned, one resolved and free), three frames with BIKE under «Doesn't belong here» and one collapsed, the aliases canvas with an exception, the page outline; the three new "?" open their topics. |
| S56-04 | Help 1's to 4a's topics still hold (as changed and listed); Compare *Stage 1 sign-off* with Now still shows nine changes and *Hand-over to developers* with Now «No changes.»; the portfolio's Help line reads chapters A to G and I. |
| S56-05 | Nothing breaks: the help test, `npm run typecheck` and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge): Help → chapter F, each new topic → Open in example → its walk-through;
the "?" of `Stands for`, `Attached to` and `Labels`; the live canvas GDPR-3; the start page's portfolio.

## 6. Questions for step 1

- Q1 The additions in the seed (labels, label links, the project pin, the live canvas, notes, frames, the canvases' look and
  names), dated as the file says; Compare still nine and «No changes.»; how they go in and how `tests/example-story.test.ts`
  checks them.
- Q2 Every `[CC: check]` and `[seed]` mark: the app's real text (the frame's move question, the label panel's counts and
  order, the note's date form, the live canvas's context cards and `Labeled` filter, the names check boxes' states, the
  notation's scope (per person or per workspace, and whether a reader can switch it), the page outline's further pages, «Use
  this look on all canvases» and the outline, the Changes view's counts and a resolved change under its import).
- Q3 The Help 1 to 4a texts the additions change (the sweep).
- Q4 The nine canvases, their cards, frames and notes, their layout, the new project; how the figure test treats frames and
  notes.
- Q5 The "?" keys (D-F5): where each is drawn.
- Q6 The places: a frame and a note selected by a place; whether a place can turn the Changes view on, and the cost.
- Q7 D-F2: removing «a canvas in a new window» from the help's still-to-come; any other text that promises it.
- Q8 Risks, the path, the full run's parts and heap (parts 2 and 11 were near 1,670 MB in slice 55's step 2).
