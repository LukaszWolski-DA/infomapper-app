# Slice 57 – Help 4c: chapter H, InfoDocumenter (7 topics)

Status: **proposed** (13 December 2026); the example's story, the 7 topics and decisions D-V1 to D-V6 accepted by Łukasz on
13 December 2026, 07:55 ("Akceptuję"), all as Claude recommended. Help 4 is split: 4a = E and I (slice 55, tagged), 4b = F
(slice 56, tagged), **4c = H (this slice)**; then Help 5 (J, K, L). **The path is an assumption: full, without a migration**
(the example is a seed, AD-46). Branch `slice/57-help-4c-infodocumenter`, from `dev` (with the tag `slice-56` and the fix
`fix/s48-03-figures-timeout` if it is merged by then). PRD file: `docs/prd/slice-57-help-4c-infodocumenter.md`; step 1 writes
`docs/prd/slice-57-acceptance.md`. **The slice number is an assumption** (step 1 confirms it).

**Files in Łukasz's Downloads folder:** this PRD and `help-4c-topics.md` (findings, the example's story for chapter H, the 7
topics' texts and decisions D-V1 to D-V6, accepted). SHA-256 of both: given in the prompt.

## 1. Why

InfoDocumenter is how the model reaches people who never open it, and chapter H has only its module topic. Writing the seven
showed that the example holds one document, so it cannot show three audiences side by side, a document from the live model, a
document in another language, or the changes between two baselines in a document.

## 2. What to build

### The topics (texts as in `help-4c-topics.md`, word for word)

- H1–H7 as **guides** (D-V1): no canvas, no figure, no Learn: H project; each place is the `Documentation` tab or a document
  (its pages or its editor).
- `[CC: check]` and `[seed]` marks: confirm each against the app; the app wins; list every change to the accepted text with
  its reason. Steps a reader cannot do say so (slice 55's D-S2 wording).
- **The chapter's order:** InfoDocumenter (the module), Documents and presets, Sections, Figures, The document's language, Print
  and PDF, Markdown export, Documents from a baseline and changes since it.
- **D-V4:** H7 is also chapter I's (after Compare with now). Step 1 says how a topic shared by two chapters is listed and
  counted (once, with a mention in the other chapter, or as a link), and proposes the simplest.
- Chapter H leaves `HELP_SOON`; related topics that point to it (the InfoDocumenter module topic's «Documents and presets», the
  Baselines topics, the page outline's «Figures (chapter H)», …) become links; the page's "still to come" starts with chapter
  J ("Help 5").

### The example's additions (the file's section "The example's story for chapter H")

1. **«Source-to-target specification for ETL»**: shared, by Alex on 9 December 12:30, from the live model, `Mappings included`
   «All mappings; drafts are marked.», its Diagrams with a Learn: D canvas «Adjusted», all rows, relationships and mappings,
   status marks, «Landscape, turned».
2. **«Sign-off package for the client»**: shared, by Alex on 9 December 12:10, from the baseline *Hand-over to developers*, its
   «Changes since a baseline» compared with *Stage 1 sign-off* (the nine changes), «Language of the document» Polski (D-V2).
3. The existing «Data dictionary for the business» unchanged.
4. Documents are outside a baseline: Compare *Stage 1 sign-off* with Now still nine changes, *Hand-over to developers* with Now
   «No changes.».
5. **Help 1 to 4b stay true:** every text the additions change is updated and listed (at least the InfoDocumenter module topic's
   «one shared document»), with the sweep over every count and name list.
6. Made-up data only; read-only and the same for everyone.

### The "?" (D-V5)

New term keys in `HELP_TERMS`: the editor's `Model state` (Documents from a baseline and changes since it), «Language of the
document» (The document's language) and `Mappings included` (Documents and presets). If one cannot carry a "?" (InfoDocumenter's
`Field` is its own, `app/field.tsx`), step 1 says what it takes.

### The places

A help place may open the example's `Documentation` tab (exists: `{ home: "docs" }`), a document's pages and its editor, with a
section selected if that is cheap. Whether a place can open the Markdown dialog, step 1 says, with its cost; the fallback is the
walk's «Press `Markdown`». Step 1 also says what a reader of the example may do in the editor and on the pages (open the editor
`Read only`, preview, `Print / PDF`, `Markdown`).

### The portfolio (D-V6, D-104)

`src/domain/portfolio/portfolio.ts`: the Help line «Help, chapters A to G and I, with a live example» → «Help, chapters A to I,
with a live example»; the Designed line names J, K and L; the date set to the merge day.

### Not in this slice

Changes to InfoDocumenter; translated model content; a document's export other than print and Markdown.

## 3. Data model

None expected: seed and code only.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 2 and at the closing.

1. **Reconnaissance.** Copy the two files from Downloads into `docs/prd/` and check them with `cmp` and SHA-256 (stop if
   either differs; a " (1)" suffix is possible). Answer in `slice-57-acceptance.md` the questions in section 6. Screens on the
   demo and the example only. No application code.
2. **The example's additions**, with Help 1 to 4b's affected texts in the same step; full run.
3. **The 7 texts, the places, the "?", the help test, the portfolio's data file.** Click through every walk-through.
4. **Closing:** `ui:check` of chapter H's topics and places (1,280, 1,440 and 1,920 px, light and dark, the 12 px
   measurement), `npm run typecheck` on the whole project, the full run, docs (a note under D-100 for chapter H's content, under
   AD-46 if the seed's rules change, the D-T proposals for approval), the manual review steps in the PR description. **Stop.**
   Merge into `dev` only on Łukasz's command; his review on `dev`; then the tag `slice-57` on the slice's merge commit.

## 5. Acceptance criteria

| ID | Criterion |
| --- | --- |
| S57-01 | Chapter H's 7 new topics are active as guides with the accepted texts and form, in the chapter's order, H7 also in chapter I; every change from the accepted text is listed with its reason. |
| S57-02 | Each opens its own place (the tab, a document's pages or its editor); every walk-through can be followed click by click. |
| S57-03 | The example shows three shared documents read-only: the dictionary (Stage 1 sign-off, English), the specification (live model, «DRAFT · live model», drafts marked, a turned figure) and the sign-off package (Hand-over to developers, Polish, its changes since Stage 1 sign-off listing nine); the three new "?" open their topics. |
| S57-04 | Help 1's to 4b's topics still hold (as changed and listed); Compare *Stage 1 sign-off* with Now still shows nine changes and *Hand-over to developers* with Now «No changes.»; the portfolio's Help line reads chapters A to I. |
| S57-05 | Nothing breaks: the help test, the documents' own tests (Markdown bytes, the HTML unchanged for the demo), `npm run typecheck` and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge): Help → chapter H, each topic → Open in example → its walk-through; the
"?" of `Model state`, «Language of the document» and `Mappings included`; the sign-off package's Polish pages and its changes;
the start page's portfolio.

## 6. Questions for step 1

- Q1 The two documents in the seed (recipes, authors, times, the baseline and comparison they name, the language); Compare
  still nine and «No changes.»; how they go in and how `tests/example-story.test.ts` checks them; what `scripts/document-texts.ts`
  and the Markdown byte test say about the example's documents.
- Q2 Every `[CC: check]` and `[seed]` mark: the app's real text (the tab's rows, the preset's section order, the Polish headings
  and cover, the watermark's rules, the figure's warnings, a deleted canvas in a figure, print from Quick preview, the Markdown's
  front matter), and which Learn: D canvas the specification's figure takes.
- Q3 The Help 1 to 4b texts the additions change (the sweep).
- Q4 Guides with documents as places: the place kinds needed (pages, editor, a section selected), and the help test's rules for
  guides without a figure.
- Q5 The "?" keys (D-V5): where each is drawn, InfoDocumenter's own `Field`.
- Q6 What a reader of the example may do in the editor and on the pages; whether a place can open the Markdown dialog, and the
  cost.
- Q7 D-V4: a topic in two chapters.
- Q8 Risks, the path, the full run's parts and heap.
