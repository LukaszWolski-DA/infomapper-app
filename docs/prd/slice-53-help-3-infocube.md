# Slice 53 – Help 3: chapter G, InfoCube (11 topics)

Status: **proposed** (12 December 2026); the example's story, the 11 topics and decisions D-G1 to D-G7 accepted by Łukasz
on 12 December 2026, 10:15 ("OK, pasuje!"), all as Claude recommended. **The path is an assumption: full, without a
migration** (the example is a seed, AD-46). Branch `slice/53-help-3-infocube`, from `dev` (with the tag `slice-52` and the
role-texts fix `a5e9744`). PRD file: `docs/prd/slice-53-help-3-infocube.md`; step 1 writes
`docs/prd/slice-53-acceptance.md`. **The slice number is an assumption** (step 1 confirms it).

**Files in Łukasz's Downloads folder:** this PRD and `help-3-topics.md` (findings, the example's story for chapter G, the 11
topics' texts and decisions D-G1 to D-G7, accepted). SHA-256 of both: given in the prompt.

## 1. Why

Chapter G is InfoCube: the star built on the logical model. Six of its topics are active since Help 1 (InfoCube, Fact type
and grain, Measures and additivity, History, Role-playing dimensions, Unknown member); this slice adds the other eleven.
Writing them showed that the example has **one transaction fact only**: no periodic or accumulating snapshot, no factless
or aggregate fact, no junk dimension, no outrigger, and a bus matrix with nothing conformed between facts. The additions
below give each topic something real to point at, all fed from the logical model as InfoCube requires.

## 2. What to build

### The topics (texts as in `help-3-topics.md`, word for word)

- G1–G11 in the topic record and page as Help 1, 2a, 2b and 2c; G1–G10 are terms, G11 The bus matrix a guide (D-G5).
- `[CC: check]` and `[seed]` marks: confirm each against the app; the app wins; list every change to the accepted text
  with its reason.
- **The chapter's order** (D-G1): InfoCube (module), Create a dimension from an entity, Dimensional mappings and "fed",
  Lookups, Fact type and grain, Measures and additivity, A calculated measure, A dimension's history (SCD), Role-playing
  dimensions, Unknown member, Outriggers, Junk dimension, Periodic snapshot fact, Accumulating snapshot fact, Factless fact,
  Aggregate fact, The bus matrix. *Learn: G InfoCube*'s canvases in the same order.
- Chapter G leaves `HELP_SOON`; related topics in Help 1, 2a, 2b and 2c that point to G topics (e.g. `soon: "Lookups"`,
  `soon: "Accumulating snapshot fact"`, `soon: "Aggregate fact"`) become links; the page's "still to come" starts with
  chapter E ("Help 4").
- One canvas per term topic; one row unless a line would cross a card, then two rows named in `EXAMPLE_TWO_ROW_CANVASES`
  with the reason; the figure test without exceptions (D-E5).

### The example's additions (the file's section "The example's story for chapter G")

All dated 8 December before the sign-off, so Compare with *Stage 1 sign-off* still shows its nine lines; written by Alex,
approved by Sam.

1. **Sources:** FLEET.xlsx gains the sheets REPAIR and VISIT (columns as in the file), the same in FLEET's first import and
   in its re-import of 9 December, so the re-import's changes stay as they are.
2. **Logical entities** with their mappings from the sources (approved) and their relationships: Station Status (`Context`,
   from STATION_STATUS), Bike Repair (`Object`, from REPAIR), Maintenance Visit (`Object`, from VISIT) (D-G6). Their
   key copies as the file says.
3. **Facts:** Fact Station Availability (`Periodic`), Fact Bike Repair (`Accumulating`, Dim Date in three roles), Fact
   Maintenance Visit (`Factless fact`), Fact Rental Monthly (`Aggregate of` Fact Rental, with avg_price `Calculated from`
   revenue and rentals, `Non-additive`); grains, measures, additivity, roles and keys as the file says; every attribute fed
   from the logical model except surrogate keys.
4. **Dim Rental Flags** (`Junk`) from Rental's own attributes: status, round_trip, ride_length; Fact Rental gains
   rental_flags_key (D-G3).
5. **The outrigger:** Dim Customer gains account_opened_date_key and a relationship Dim Date 1 → 0..* Dim Customer «opened
   on», fed from Customer.created_at (D-G2).
6. **Dim Date's unknown member on**, date_key ⟦-1⟧, a label «Not yet» (D-G4); Fact Bike Repair's milestone keys point to it
   while a repair is open. Step 1 proposes what replaces Dim Date as the deliberate model check that Show on canvas and model
   checks and Unknown member quote, or the texts that say there is none.
7. **Ten canvases** in *Learn: G InfoCube* as the file lists, each with only what its walk-through selects, no figure equal
   to another's; the project's description updated.
8. **The deliberate gaps** updated (`tests/example-seed.test.ts`, `scripts/example-gaps.ts`, `docs/help/README.md`).
9. **Help 1, 2a, 2b and 2c stay true:** every text the additions change is updated and listed (at least the Overview's
   FLEET sentence, chapter B's counts, the Data Vault reading, InfoCube's module walk-through «One fact, four dimensions»,
   Unknown member and Show on canvas and model checks if D-G4 changes their check, any column named unread).
10. Made-up data only; read-only and the same for everyone.

### The "?" (D-G7)

New term keys in `HELP_TERMS`, drawn with `help` as the existing ones: a fact's `Fact type` lists Fact type and grain, then
Periodic snapshot fact and Accumulating snapshot fact (the existing key extended); a dimension's `Kind` (Junk dimension);
`Aggregate of` (Aggregate fact); `Factless fact` (Factless fact); the dimensional mapping panel's `How the value is carried`
(Lookups, then Dimensional mappings and "fed"). `Outrigger of` gets none. If `Flag` or the dimensional panel's fields cannot
carry a "?" today, step 1 says what it takes.

### The bus matrix's place (D-G5)

"Open in example" on The bus matrix opens the example's bus matrix on the whole screen, if a place can say so (slice 47's
address parameters, slice 49's whole-screen matrix); otherwise the Cube tab of *Learn: G* and the walk's first step
«Press `Bus matrix`». Step 1 says which, and the cost.

### Places

As listed under each topic.

### Not in this slice

Bridges (many-to-many between dimensions); a Month dimension (the aggregate's month points to Dim Date's first day);
generated SQL or dbt for the star; InfoCube's dimensional mapping notes beyond what exists.

## 3. Data model

None expected: seed and code only. If the bus matrix's place needs an address parameter, it is code, not data.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 2 and at the closing. The example's
additions are larger than in Help 2a–2c; step 1 may propose splitting step 2 (sources and logical entities, then the star).

1. **Reconnaissance.** Copy the two files from Downloads into `docs/prd/` and check them with `cmp` and SHA-256 (stop if
   either differs; a " (1)" suffix is possible). Answer in `slice-53-acceptance.md` the questions in section 6. Screens on
   the demo and the example only. No application code.
2. **The example's additions**, with Help 1, 2a, 2b and 2c's affected texts in the same step; full run.
3. **The 11 texts, the places, the "?", the bus matrix's place, the help test.** Click through every walk-through.
4. **Closing:** `ui:check` of chapter G's new topics and places (1,280, 1,440 and 1,920 px, light and dark, the 12 px
   measurement), `npm run typecheck` on the whole project, the full run, docs (a note under D-100 for chapter G's content,
   under AD-46 if the seed's rules change), the manual review steps in the PR description. **Stop.** Merge into `dev` only
   on Łukasz's command; his review on `dev`; then the tag `slice-53` on the slice's merge commit.

## 5. Acceptance criteria

| ID | Criterion |
| --- | --- |
| S53-01 | Chapter G's 11 topics are active with the accepted texts and form, in D-G1's order; every change from the accepted text is listed with its reason. |
| S53-02 | Each opens its own place; each term topic has its own canvas and figure, none equal to another, no line through a card; every walk-through can be followed click by click. |
| S53-03 | The example shows the additions read-only: the new sources and entities, the four facts, the junk dimension, the outrigger, Dim Date's unknown member; the bus matrix shows five facts with Dim Date and Dim Station conformed; the new "?" open their topics. |
| S53-04 | Help 1's, 2a's, 2b's and 2c's topics still hold (as changed and listed); Compare with Stage 1 sign-off still shows nine changes. |
| S53-05 | Nothing breaks: the help test, `npm run typecheck` and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge): Help → chapter G, each new topic → Open in example → its
walk-through; the bus matrix; the new "?" on a fact, a dimension and a dimensional mapping.

## 6. Questions for step 1

- Q1 The additions in the seed (InfoMapper's part and InfoCube's `data/example.ts`), dated before the sign-off; FLEET's two
  imports with REPAIR and VISIT; Compare still nine; how they go in and how `tests/example-story.test.ts` checks them.
- Q2 Every `[CC: check]` and `[seed]` mark: the app's real text (card role words, the create dialog for a Reader, the
  "fed" counts on cards, `Fed from concepts`' rows, the lookup sentence, the calculation line for a fact, the bus matrix's
  tooltip and outriggers in it, the duplicate-name warning, the document sections).
- Q3 The Help 1, 2a, 2b and 2c texts the additions change, with D-G4's consequence for the deliberate model check.
- Q4 The ten canvases, their cards, their layout (one or two rows), and the project's order.
- Q5 The "?" keys (D-G7): where each is drawn, whether `Flag` and the dimensional mapping panel can carry one.
- Q6 The bus matrix's place (D-G5): a link to the whole-screen matrix, or the fallback.
- Q7 Risks, a split of step 2, the path, the full run's parts and heap (part 2 runs close to 1,700 MB).
