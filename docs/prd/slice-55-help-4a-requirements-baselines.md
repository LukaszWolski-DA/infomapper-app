# Slice 55 – Help 4a: chapters E and I, requirements and baselines (8 topics)

Status: **proposed** (12 December 2026); the example's story, the 8 topics and decisions D-R1 to D-R6 accepted by Łukasz on
12 December 2026, 17:04 ("Co do Help - masz moją akceptację"), all as Claude recommended. Help 4 is split (Claude, 12
December 16:51): 4a = E Requirements and I Baselines (this slice), 4b = F Canvas and the working layer, 4c = H InfoDocumenter.
**The path is an assumption: full, without a migration** (the example is a seed, AD-46). Branch
`slice/55-help-4a-requirements-baselines`, from `dev` (with the tag `slice-54`, at `c96395a` or later). PRD file:
`docs/prd/slice-55-help-4a-requirements-baselines.md`; step 1 writes `docs/prd/slice-55-acceptance.md`. **The slice number
is an assumption** (step 1 confirms it).

**Files in Łukasz's Downloads folder:** this PRD and `help-4a-topics.md` (findings, the example's story for chapters E and
I, the 8 topics' texts and decisions D-R1 to D-R6, accepted). SHA-256 of both: given in the prompt.

## 1. Why

Requirements are the business's side of the model: what was asked for, and whether the model delivers it. Baselines are
what was signed. Chapter E has no topic yet; chapter I has its module topic only. Writing the eight showed that the
example's three requirements are all covered, so it cannot show a business rule, a non-functional requirement, a breakdown
with a gap, or a requirement that stopped being covered; and with one baseline it cannot show two being compared.

## 2. What to build

### The topics (texts as in `help-4a-topics.md`, word for word)

- E1–E6 (terms) and I1–I2 (guides) in the topic record and page as Help 1 to 3.
- `[CC: check]` and `[seed]` marks: confirm each against the app; the app wins; list every change to the accepted text with
  its reason.
- **The chapters' order:** E: Kinds of requirements, Breaking a need down, Linking to elements, Coverage and its reasons,
  Requirement cards and traces, Focus on a requirement. I: Baselines (module), Creating a baseline, Compare with now.
- Chapters E and I leave `HELP_SOON`; related topics in Help 1 to 3 that point to them (e.g. `soon: "Compare with now"`)
  become links; the page's "still to come" starts with chapter F ("Help 4b"; step 1 confirms the names of the next slices in
  `HELP_SOON`: F "Help 4b", H "Help 4c").
- One canvas per term topic; one row unless a line would cross a card, then two rows named in `EXAMPLE_TWO_ROW_CANVASES`
  with the reason; the figure test without exceptions.

### The example's additions (the file's section "The example's story for chapters E and I")

1. **Requirements**, dated 8 December before the sign-off, agreed by Sam unless named: BR-4 (business rule «Price is never
   negative», `Rule` ⟦price >= 0⟧, on the mapping RENTAL.PRICE → Rental.price), BR-5 (non-functional «Personal data masked
   outside production», `Draft`, on Customer, ⟦SEC-12⟧), BR-6 (need «Monthly report to the city», ⟦CITY-2026-04⟧, on City
   Mobility Report) with BR-7 (data «Monthly figures per station», `Part of` BR-6, on the report's rentals, revenue,
   avg_bikes_docked and rainy_days), BR-8 (data «Bike age for the fleet report», `Implemented`, on Bike.purchase_date). Owners,
   priorities and descriptions as the file says; each description in its kind's template headings. [seed: the descriptions'
   words, Claude's draft accepted with the file; CC writes them from the topics' sentences where the file gives none]
2. **The gaps they show, from the example's own story:** BR-7 «3 of 4 covered» (rainy_days In review); BR-8 «0 of 1 covered»,
   «column left the source» (PURCHASED retired by FLEET's re-import of 9 December).
3. **A second baseline**, *Hand-over to developers*, by Alex on 9 December at 12:00, after the re-imports and his changes,
   note «Handed to the build team.» (D-R2): Compare *Stage 1 sign-off* with it shows the nine changes; it with Now «No
   changes.»; Compare *Stage 1 sign-off* with Now still nine.
4. **Six canvases** in a new project *Learn: E Requirements* (D-R4), as the file lists; chapter I has no project.
5. **The deliberate gaps** updated (`tests/example-seed.test.ts`, `scripts/example-gaps.ts`, `docs/help/README.md`).
6. **Help 1 to 3 stay true:** every text the additions change is updated and listed (at least the Baselines module topic's
   «(1)», any requirement count, the project homes).
7. Made-up data only; read-only and the same for everyone.

### The "?" (D-R5)

New term keys in `HELP_TERMS`: a requirement's `Kind` (Kinds of requirements), `Part of` (Breaking a need down) and its
`Coverage` heading (Coverage and its reasons); an element's `Requirements` section (Linking to elements). If a section heading
cannot carry a "?" today, step 1 says what it takes.

### The places (D-R3)

Creating a baseline opens the workspace home's `Baselines` tab. Compare with now opens *Stage 1 sign-off*'s Compare dialog if
a place can say so (as slice 53's `?dialog=` for the bus matrix); otherwise the tab and the walk's first step «Press
`Compare…`». Step 1 says which, and the cost.

### The portfolio (D-R6, D-104)

The data file `src/domain/portfolio/portfolio.ts`: the platform's Help line «Help, chapters A to D and G, with a live example»
→ «Help, chapters A to E, G and I, with a live example»; the Designed line for the remaining chapters names F, H, J, K and L;
the date set to the merge day.

### Not in this slice

Requirement templates' changes; a requirement's coverage rolling up from its parts (if it does not today); comparing
requirement links in Compare; documents from a baseline (chapter H).

## 3. Data model

None expected: seed and code only.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 2 and at the closing.

1. **Reconnaissance.** Copy the two files from Downloads into `docs/prd/` and check them with `cmp` and SHA-256 (stop if
   either differs; a " (1)" suffix is possible). Answer in `slice-55-acceptance.md` the questions in section 6. Screens on the
   demo and the example only. No application code.
2. **The example's additions**, with Help 1 to 3's affected texts in the same step; full run.
3. **The 8 texts, the places, the "?", the help test, the portfolio's data file.** Click through every walk-through.
4. **Closing:** `ui:check` of chapters E's and I's new topics and places (1,280, 1,440 and 1,920 px, light and dark, the 12 px
   measurement), `npm run typecheck` on the whole project, the full run, docs (a note under D-100 for chapters E and I's
   content, under AD-46 if the seed's rules change), the manual review steps in the PR description. **Stop.** Merge into
   `dev` only on Łukasz's command; his review on `dev`; then the tag `slice-55` on the slice's merge commit.

## 5. Acceptance criteria

| ID | Criterion |
| --- | --- |
| S55-01 | Chapters E's 6 and I's 2 new topics are active with the accepted texts and form, in the chapters' order; every change from the accepted text is listed with its reason. |
| S55-02 | Each opens its own place; each term topic has its own canvas and figure, none equal to another, no line through a card; every walk-through can be followed click by click. |
| S55-03 | The example shows the additions read-only: BR-4 to BR-8 with their kinds, breakdown and links; BR-7 «3 of 4 covered» and BR-8 «column left the source»; two baselines, compared both ways as the file says; the four new "?" open their topics. |
| S55-04 | Help 1's to 3's topics still hold (as changed and listed); Compare *Stage 1 sign-off* with Now still shows nine changes; the portfolio's Help line reads chapters A to E, G and I. |
| S55-05 | Nothing breaks: the help test, `npm run typecheck` and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge): Help → chapters E and I, each new topic → Open in example → its
walk-through; a requirement's `Kind`, `Part of` and `Coverage` "?"; the Baselines tab and Compare; the start page's portfolio.

## 6. Questions for step 1

- Q1 The additions in the seed (requirements, their links, the second baseline), dated as the file says; Compare *Stage 1
  sign-off* with Now still nine; how they go in and how `tests/example-story.test.ts` checks them.
- Q2 Every `[CC: check]` and `[seed]` mark: the app's real text (the Requirements tab's grouping and its button, the kind
  change's effect on an expression, the cycle's message, whether coverage rolls up, «nothing traced», the requirement marker on
  a card, the layers' names, «Focus on this»'s place, the baselines' counts).
- Q3 The Help 1 to 3 texts the additions change.
- Q4 The six canvases, their cards, their layout, the new project.
- Q5 The "?" keys (D-R5): where each is drawn, whether `Section` can carry one.
- Q6 The Compare dialog's place (D-R3): a link, or the fallback.
- Q7 Risks, the path, the full run's parts and heap.
