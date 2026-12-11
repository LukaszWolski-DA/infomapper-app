# Fix: Help 1's content (the 22 topics rewritten, each with its own place in the example)

Status: **proposed** (10 December 2026). A fix on `dev` before the tag `slice-48`, decided by Łukasz on 9 December 2026
(Help 1's content judged "bardzo lakoniczny … prawie wszystkie Open in example prowadzą do tej samej kanwy") and ordered
after slice 49 ("Help 1 pójdzie po re-design"). Branch `fix/help-1-content`, from `dev` (slice 49 merged as `3e44d6a`,
tagged `slice-49`). PRD file: `docs/prd/fix-help-1-content.md`; step 1 writes `docs/prd/fix-help-1-content-acceptance.md`.
**The path is an assumption: full, without a migration** (the example is a seed in the repository, AD-46); step 1
confirms it. No new slice number: it completes slice 48, and the tag `slice-48` goes on this fix's merge.

**Files in Łukasz's Downloads folder:** this PRD and `help-1-topics-v2.md`, the 22 topics' texts accepted by Łukasz
chapter by chapter on 10 December 2026 (A, C, D, G and the six modules), with the example's additions at its end. The
sample `help-sample-topics.html` (Transformation and Four-eyes approval) is quoted there and is not needed as a file.
SHA-256 of both: given in the prompt.

## 1. Why

Help 1's mechanism is on `dev` and works. Its content does not: 11 of 22 topics open the example's overview, the texts are
120–150 words, steps name too little, and the example lacks what three module topics describe. The fault was in slice 48's
PRD ("a guide or module topic: the overview"). This fix replaces the texts, gives every topic its own place, and adds to
the example what the topics show.

## 2. What to build

### The topics (texts as in `help-1-topics-v2.md`, word for word)

- **The form** (the file's section "The form"): lead; Why it matters / The problem / What it is for with one callout; steps;
  In the example as a numbered walk-through ("do this" → "you see this"), with a figure where the topic had one; Open in
  example with its words; Rules the app applies (terms and modules) as a When → What table; Common mistakes (or "Good to
  know" for guides); Related topics, each with a one-line reason, linking to active topics and showing greyed ones with
  their help slice.
- **The record grows** (`src/domain/help/topics.ts`): new fields for the callout, the walk-through, the rules table and
  the related topics; step 1 proposes their shape and how the help page renders them (the sample's look: callout box,
  numbered walk-through with the "you see" line, table, related cards). Plain text with the app's marks for labels,
  messages and code, rendered escaped as today.
- **`[CC: check]` marks** (20 in the file): confirm each against the app; where the app says something else, the topic
  follows the app, and the report lists every change made to the accepted text with its reason.
- **`[seed: …]` marks**: the example's additions below.
- Every label a topic names in backticks must exist in the app; extend the help test to check them where it can (step 1
  proposes how far).

### Every topic's own place ("Open in example")

As listed under each topic. Today's place kind (a canvas with an object selected) stays; new kinds:
- the example's **workspace home** on a tab (Overview, Documentation, Baselines);
- a **project home** (Learn: A Getting started, Learn: G InfoCube);
- a **canvas with nothing selected**;
- a **source table selected** on a canvas (step 1: the arrival parameter);
- the **example's catalog** with an item open (InfoCatalog, see below).
The words under the button follow today's pattern ("on its workspace home", "on the project home of …", …). The help
test checks every place against the seed.

### The example's additions (decision (a), Łukasz, 10 December 2026; the file's last section)

1. The logical flag Business key on Customer.customer_number, Station.station_code, Rental.rental_number and Bike
   Model.model_code.
2. A baseline *Stage 1 sign-off* with a note, taken before two changes made by Alex Modeller: Customer.phone with its
   mapping added, and Rental.status's rule rewritten; both mappings In review (today's two deliberate gaps, now with a
   story). Step 1 proposes how a baseline and the change history are seeded consistently (dates, authors, the stored
   snapshot).
3. InfoDocumenter on in the example, with one document *Data dictionary for the business* from its preset, its Model
   state the baseline *Stage 1 sign-off*.
4. InfoCatalog: the example shown in InfoCatalog; catalog entries for Customer, Rental and Station (description, two
   examples, tags), owner and steward from Alex and Sam; **the example's catalog opens in the example window, read-only,
   for everyone signed in, licence or not** (as InfoCube, H5.6). Step 1 says how, given that InfoCatalog reads one
   organization's workspaces and the example belongs to its own organization *Example*.
5. Data Vault 2.0 mode on in the example (hints only; the columns are classified already).
6. Everything made-up, on example.com; nothing from KB or Retail Co. The example stays read-only and the same for everyone.

### Help goes with development

The help test passes; `docs/help/README.md` records the change; the coverage map's help backlog is unchanged.

### Not in this fix

Chapters B, E, F, H–L's other topics (Help 2 to 5); the example's further content (Weather, City Mobility Report, the four
other fact types); Polish and German.

## 3. Data model

None expected (seed and code only). If step 1 finds that the example's catalog or baseline needs a stored change, it
proposes the smallest one for Łukasz's decision.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2.

1. **Reconnaissance.** Copy the two files from Downloads into `docs/prd/` and check them with `cmp` and SHA-256 (stop if
   either differs). Answer in the acceptance doc: the record's new shape and the page's rendering; every `[CC: check]`
   with the app's real text; the new place kinds and the source table's arrival; each seed addition (how, risks), above
   all the baseline and the example's catalog; the help test's extension; the split; the path. Screens on the demo and
   the example only, never KB. No application code.
2. **The example's additions** (seed and what the app needs to show them); full run.
3. **The record, the page and the 22 texts.**
4. **The places**, the help test's extension; full run.
5. **Closing:** `ui:check` of the help page and the example window (1,280 to 1,920 px, light and dark, the 12 px
   measurement), the full run, docs (`decisions.md`: a note on D-100 for the example's new content, on AD-46 if the seed's
   shape changes), the manual acceptance steps. **Stop.** Merge into `dev` only on Łukasz's command; then his review on
   `dev` (KB and the example), then the tag `slice-48` on the merge.

## 5. Acceptance

Slice 48's AC-1 to AC-6 (`claude/help-1-criteria.md`) stay; this fix adds:

| ID | Criterion |
| --- | --- |
| FH-01 | Every one of the 22 topics has the accepted text and form; the report lists every change from the accepted text with its reason. |
| FH-02 | Every topic opens its own place; no two topics share a place unless the file says so (Transformation and Four-eyes keep theirs). |
| FH-03 | The example shows the additions (a) read-only: Business key flags, the baseline and its two changes, the document, the catalog entries in the example's catalog, Data Vault 2.0 mode's readings. |
| FH-04 | Each walk-through can be followed click by click in the example, and says what the example really shows. |
| FH-05 | Nothing breaks: the help test (extended) and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge, with KB and the example): read the topics chapter by chapter, open
each topic's example, follow two walk-throughs click by click.

## 6. Questions for step 1

- Q1 The record's new fields and their rendering.
- Q2 The 20 `[CC: check]` marks: the app's real text for each.
- Q3 The new place kinds and the source table's arrival.
- Q4 The baseline seeded with its two later changes: the snapshot, the change history, authors and dates.
- Q5 The example's catalog in the example window: how, read-only, for everyone.
- Q6 InfoDocumenter's document in the example: stored definition, its baseline.
- Q7 The help test's extension (labels in topics, places).
- Q8 Risks, the split, the full run's parts.
