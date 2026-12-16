# Slice 58 – Help 5a: chapter J, InfoCatalog (7 topics)

Status: **proposed** (16 December 2026); the example's story, the 7 topics and decisions D-J1 to D-J6 accepted by Łukasz on
16 December 2026, 08:39 ("OK, może być"), all as Claude recommended, the concept definitions as Claude drafted them. Help 5 is
split: **5a = J InfoCatalog (this slice)**, 5b = K People, roles and settings + L Data Vault 2.0. **The path is an assumption:
full, without a migration** (the example is a seed, AD-46). Branch `slice/58-help-5a-infocatalog`, from `dev` (with the tag
`slice-57`, at `6ecc36d` or later). PRD file: `docs/prd/slice-58-help-5a-infocatalog.md`; step 1 writes
`docs/prd/slice-58-acceptance.md`. **The slice number is an assumption** (step 1 confirms it).

**Files in Łukasz's Downloads folder:** this PRD and `help-5a-topics.md` (findings, the example's story for chapter J, the 7
topics' texts and decisions D-J1 to D-J6, accepted). SHA-256 of both: given in the prompt.

**The laptop has 8 GB of RAM:** no e2e spec, part or dev server on the laptop; every e2e run in CI (the single-file check, the
E2E workflow); locally only lint, `npm test` and `npm run typecheck`, one at a time; `ui:check` alone with nothing else running.
Stop every process you started at the end of each step.

## 1. Why

InfoCatalog is how people outside the modelling team find and describe the model, and chapter J has only its module topic.
Writing the seven showed that the example's catalog holds three entity entries only: no concept has a definition, no system
or attribute has an entry, nobody is a catalog editor, so inheritance, a concept's definition and an attribute's entry cannot
be shown.

## 2. What to build

### The topics (texts as in `help-5a-topics.md`, word for word)

- J1–J7 as **guides** (D-J1): no canvas, no figure, no Learn: J project; each place is the example's catalog (an item, a search,
  the lineage table).
- `[CC: check]` and `[seed]` marks: confirm each against the app; the app wins; list every change to the accepted text with
  its reason. Steps a reader cannot do say so (slice 55's wording).
- **The chapter's order:** InfoCatalog (the module), The catalog entry, Search and filters, Dependencies and lineage, The lineage
  table and its export, Owner, steward and editors, Completeness, A concept's definition.
- **D-J2:** «Proposals from InfoCatalog to InfoMapper» leaves the still-to-come list and `docs/help/README.md` (not built,
  InfoCatalog 3); no help text promises it. The portfolio's roadmap line for proposals stays.
- Chapter J leaves `HELP_SOON`; related topics that point to it become links; the page's still to come is K and L («Help 5b»).

### The example's additions (the file's section "The example's story for chapter J")

1. **The four concepts' definitions** as drafted in the file (Customer, Rental, Fleet, Stations), by Alex, before the sign-off.
2. **A catalog entry on the source system FLEET**: Owner «Fleet maintenance team», Data steward «Alex Modeller».
3. **A catalog entry on Customer.email**: the drafted description, tag #personal-data, no examples.
4. **Sam Reviewer a catalog editor** of the example's organization.
5. Compare *Stage 1 sign-off* with Now still nine changes, *Hand-over to developers* with Now «No changes.» (step 1 says whether
   a concept's definition is in a baseline and in Compare's kinds, and dates the definitions so both hold).
6. **Help 1 to 4c and the example's documents stay true:** every text the additions change is updated and listed (the sweep), incl.
   the documents' Model overview and any Model readiness line.
7. Made-up data only; read-only and the same for everyone.

### The "?" (D-J5)

New term keys in `HELP_TERMS` (a guide may lead, as slice 57 allowed): the drawer's `Lineage` (Dependencies and lineage),
`Responsibility` (Owner, steward and editors) and `Completeness` (Completeness). If one cannot carry a "?", step 1 says what it
takes.

### The places (D-J4)

A help place may open the example's catalog with: any item kind (an entity, an attribute, a column, a table, a system, a
concept), a query (`q=`), filters and conditions (`f=`, `c=`), and the lineage table (`tab=`, `start=`, its settings). The
catalog's address already holds all of these (D-92, D-93); step 1 says what a help place needs and the cost. Fallback: the walk
types the query or presses the tab.

### The portfolio (D-J6, D-104)

`src/domain/portfolio/portfolio.ts`: the Help line «Help, chapters A to I, with a live example» → «Help, chapters A to J, with
a live example»; the Designed line names K and L; the date set to the merge day.

### Not in this slice

Changes to InfoCatalog; proposals; writing in the example's catalog.

## 3. Data model

None expected: seed and code only.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 2 and at the closing, in CI.

1. **Reconnaissance.** Copy the two files from Downloads into `docs/prd/` and check them with `cmp` and SHA-256 (stop if
   either differs; a " (1)" suffix is possible). Answer in `slice-58-acceptance.md` the questions in section 6. No application
   code.
2. **The example's additions**, with Help 1 to 4c's affected texts in the same step; full run.
3. **The 7 texts, the places, the "?", the help test, the portfolio's data file.** Click through every walk-through (the example
   on a dev server only if the laptop has nothing else running; otherwise on `dev`'s preview after the merge, said so).
4. **Closing:** `ui:check` of chapter J's topics and places (alone), `npm run typecheck`, the full run, docs (a note under D-100,
   under AD-46 if the seed's rules change, the D-T proposals for approval), the manual review steps in the PR description.
   **Stop.** Merge into `dev` only on Łukasz's command; his review on `dev`; then the tag `slice-58`.

## 5. Acceptance criteria

| ID | Criterion |
| --- | --- |
| S58-01 | Chapter J's 7 new topics are active as guides with the accepted texts and form, in the chapter's order; «Proposals» is no longer promised; every change from the accepted text is listed with its reason. |
| S58-02 | Each opens its own place in the example's catalog; every walk-through can be followed click by click. |
| S58-03 | The example's catalog shows the additions read-only: the four concepts' definitions, FLEET's owner and steward inherited by its tables and columns, Customer.email's entry, Sam in «Catalog editors», Bike's missing completeness; the three new "?" open their topics. |
| S58-04 | Help 1's to 4c's topics and the example's documents still hold (as changed and listed); Compare still nine and «No changes.»; the portfolio's Help line reads chapters A to J. |
| S58-05 | Nothing breaks: the help test, `npm run typecheck` and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge): Help → chapter J, each topic → Open in example → its walk-through; the "?"
of Lineage, Responsibility and Completeness; the concepts' definitions in the catalog and in a document's Model overview; the
start page's portfolio.

## 6. Questions for step 1

- Q1 The additions in the seed (concept definitions, two entries, the catalog editor), dated; whether a concept's definition is
  baseline content and one of Compare's kinds; Compare still nine and «No changes.»; how `tests/example-story.test.ts` checks
  them; what the example's three documents now print.
- Q2 Every `[CC: check]` and `[seed]` mark: the app's real text (the examples' control, the personal-data rule for examples,
  the search's results for «email», the condition's answer, RENTAL.PRICE's lineage chain, `Related to`'s rows, BIKE's
  inheritance words, Bike's and Customer's completeness, where `Open in InfoMapper` opens a concept).
- Q3 The Help 1 to 4c texts and document texts the additions change (the sweep).
- Q4 The places (D-J4): what a help place needs for item kinds, a query, filters and the lineage table; the cost; the help
  test's rules for these places.
- Q5 The "?" keys (D-J5): where each is drawn in the drawer.
- Q6 What a reader of the example may do in its catalog (export, copy the query, open a window).
- Q7 D-J2: removing «Proposals» from the still-to-come list and any text that promises it.
- Q8 Risks, the path, the full run's 24 parts and heap, and how the walk-throughs are checked within the 8 GB limit.
