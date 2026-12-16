# Slice 61 – Export the full model (model/v1)

Status: **proposed** (16 December 2026). Round E (E1 to E8) and acceptance criteria AC-1 to AC-7 with the example's export
accepted by Łukasz on 16 December 2026, 21:42 ("Akceptuję!"); source: `claude/model-export-decision-rounds.md`. **Order
(Łukasz, 21:40): this export first; the import of a logical model (`ldm/v1`) becomes slice 62** (its PRD and prototype 19 wait).
No prototype iteration: a button and a small dialog in the design system's look; the format is the deliverable. **The path is an
assumption: full, without a migration** (a server route and a new domain format). Branch `slice/61-model-export`, from `dev`
(with the tag `slice-60`). PRD file: `docs/prd/slice-61-model-export.md`; step 1 writes `docs/prd/slice-61-acceptance.md`.
**The slice number is an assumption.**

**The laptop has 8 GB of RAM:** no e2e spec, part or dev server on the laptop, except one dev server alone for a manual check;
every e2e run in CI; locally lint, `npm test` and `npm run typecheck`, one at a time; `ui:check` alone. Stop every process you
started at the end of each step.

## 1. Why

Łukasz wants the whole model as one file "for the full context needed to analyse it or build a solution in a given technology":
**for an AI agent, for git and for dbt; not documentation** (InfoDocumenter does that). Today the model leaves the app only as
documents (PDF, Markdown) and InfoCatalog's CSV of lineage. A machine-first file lets an agent analyse the model (a Data Vault
design, gaps), lets git show what changed between two exports, and lets a generator write dbt sources, models and tests.

## 2. What to build

### Decisions (round E, all as Claude recommended)

- **E1** One click exports **the whole workspace**: every project's model.
- **E2** **Every member** may export, Readers and Reviewers included; also in an archived workspace; **also in the example's
  window** (Łukasz, 21:42).
- **E3** «Export model…» on **the workspace home's Overview**.
- **E4** The file carries **the workspace's dictionaries**: entity stereotypes with definitions, classifications with codes and
  definitions, naming conventions, settings (Data Vault 2.0 mode, four-eyes, documentation language, modules on). Not the working
  labels, not InfoCatalog's entries.
- **E5** **YAML or JSON**, chosen in the dialog (YAML by default); the same content.
- **E6** **The live model or a baseline**, chosen in the dialog (as a document's «Model state», D-88).
- **E7** Retired or missing columns, draft and in-review mappings: **in the file, each with its status**.
- **E8** **A small dialog**: the model state, the format, the counts, «Download».

### Acceptance criteria (accepted)

- **AC-1 Where and who.** «Export model…» on the workspace home's Overview, for every member, also in an archived workspace and in
  the example's window.
- **AC-2 The dialog.** «Export the model of {workspace}»: `Model state` (the live model or a baseline, newest first), `Format`
  (YAML, JSON), the counts (concepts, entities, attributes, relationships, systems, tables, columns, mappings, requirements, and
  facts and dimensions while InfoCube is on), «Download».
- **AC-3 The file.** `infomapper: model/v1` with the sections below, every object with its `id`, references by name and `id`,
  statuses kept (E7), the dictionaries (E4); YAML and JSON with the same content; a stable order: two exports without a change
  give the same bytes, and a small change gives a small diff.
- **AC-4 Self-contained.** Every stereotype, classification, status and kind named in the file is defined in its dictionaries;
  the format's JSON Schema can be downloaded from the dialog.
- **AC-5 From a baseline.** The file reads the baseline's content alone and names the baseline and its date in its head.
- **AC-6 Help and portfolio.** A guide «Export the model» with its "?" (the chapter step 1 proposes); the portfolio's line.
- **AC-7 Limits and nothing breaks.** Performance test's size exported within a bar step 1 proposes; the full run passes; KB
  untouched by Claude Code (its own export is Łukasz's to make on `dev`).

### The format (Claude's draft; step 1 checks it against the model's tables and proposes changes)

- **For machines first:** a stable order (sections fixed; inside, by name, then by `id`), every object's `id` (the app's UUID),
  references by name plus `id` (`entity: Customer`, `entity_id: …`), no prose layout, nothing presentational, no canvases.
- **Head:** `infomapper: model/v1`, `exported_at`, `state` (`live` or the baseline's name, id and time), `workspace` (name,
  client, description, settings).
- **`dictionaries`:** stereotypes (code, name, definition, built-in or own), classifications (code, name, definition, scope,
  origin), naming conventions (text), the documentation language.
- **`concepts`**, **`entities`** (stereotype, concept, definition as plain text, alias, attributes with type, length, pk,
  business key, personal data, nullable, definition, alias, `copy_of`, calculated with its rule and inputs), **`relationships`**
  (ends, cardinalities, label, roles).
- **`sources`:** systems → tables → columns (type, length, nullable, key, classifications, status: in source, missing, retired,
  not needed), source relationships.
- **`mappings`:** inputs (columns), target (attribute), kind, rule, status, type check, approved by and when.
- **`requirements`:** key, kind, title, description as plain text, status, priority, owner, `part_of`, links (elements by kind,
  name and `id`), coverage as the app computes it with its reasons.
- **`cube`** (while InfoCube is on; through a module's contribution, as documents do, since InfoMapper never names a module):
  facts (type, grain, factless, aggregate of, measures with additivity, dimensions with keys and roles), dimensions (kind,
  history, unknown member), dimensional mappings.
- The logical part (concepts, entities, attributes, relationships) is exactly what `ldm/v1` reads (slice 62), so a logical model
  can be exported from one workspace and imported into another.

### Claude's technical calls (step 1 checks them)

- **The format is InfoMapper's domain** (`src/domain/export/` or beside the import's, pure): one description from which the
  writer, the JSON Schema and (in slice 62) the import's `ldm/v1` section come, so they never disagree.
- **Made on the server** from one snapshot (`documentModel`'s rule for a baseline, D-88) and streamed through a route with the
  pages' rights (as InfoCatalog's `GET /catalog/export`, slice 41), never from the rows the page holds.
- **A YAML writer** at a pinned version (the same library slice 62 reads with), deterministic output.
- **A file name** `{workspace}-model-{live|baseline}-{yyyy-mm-dd}.yaml|json`, as `markdownFileName` makes names.

### Not in this slice

The import (slice 62); a dbt generator; working labels and InfoCatalog's entries; canvases and their layout; a public address
for the file; a scheduled or automatic export.

## 3. Data model

None expected.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 3 and at the closing, in CI.

1. **Reconnaissance.** Copy this PRD into `docs/prd/`; check it with `cmp` and SHA-256 (stop if it differs). Answer section 6 in
   `slice-61-acceptance.md`, with the format's full proposal. No application code.
2. **The domain:** the format's description, the writer (YAML and JSON, stable order), the JSON Schema; unit tests over the demo,
   the example and Performance test, two exports byte for byte equal, a small change a small diff.
3. **The route and the dialog:** the server export (live and baseline), the dialog with its counts and downloads, the button on
   the Overview for every role and in the example; specs in CI; full run.
4. **Help, portfolio, closing:** the guide and its "?", the portfolio's line, the bench for AC-7, `ui:check` of the dialog (alone);
   typecheck; the full run; docs (D-106 new: the model export; AD-49 new: the format `model/v1` as InfoMapper's domain, one
   description for the writer, the schema and the import; notes under D-88, D-100 and AD-43; the D-T proposals); the manual
   review steps. **Stop.** Merge only on Łukasz's command; his review on `dev`; then the tag `slice-61`.

## 5. Acceptance criteria for the tests

| ID | Criterion |
| --- | --- |
| S61-01 | AC-1 and AC-2: the button for every role (a Reader too), in an archived workspace and in the example; the dialog's choices and counts. |
| S61-02 | AC-3: the downloaded file's sections, ids and references; YAML and JSON with the same content; two downloads byte for byte equal. |
| S61-03 | AC-4: every name of a dictionary used in the file is defined there; the schema validates the file. |
| S61-04 | AC-5: from a baseline, the baseline's content and its head (the example's Stage 1 sign-off: the nine changes absent). |
| S61-05 | AC-6 and AC-7: the help topic and its "?", the portfolio, the bench's figures; the full run. |

**Manual review** (Łukasz, on `dev` after the merge): export the example as YAML and as JSON, read it; export Stage 1 sign-off;
then in his own workspace (KB if he chooses) export, put the file in a git repository, change one attribute, export again and
read the diff; give the file to an AI agent.

## 6. Questions for step 1

- Q1 The format's full proposal against the model's tables and the domain's types: every field, its name, its order, what is
  left out and why; requirements' coverage and reasons; calculated attributes; InfoCube through a module's contribution.
- Q2 One snapshot for the live model and a baseline (`documentModel`, `snapshotOfContent`); what a baseline's content lacks.
- Q3 The route: rights (every member, the archive, the example's router), streaming, size, time; as `GET /catalog/export`.
- Q4 The YAML library (the same as slice 62 will read with): name, version, licence, deterministic output, size in the bundle.
- Q5 The one description: how the writer, the JSON Schema and slice 62's `ldm/v1` reader come from it (the logical section).
- Q6 The dialog: its place on the Overview, its counts (read cheaply), the file name, the downloads (as the export dialogs).
- Q7 Limits: Performance test's size, the file's size, the server's time on Postgres, a bar to propose.
- Q8 The help topic's chapter and texts, the portfolio's line, risks, the path, the full run's parts and heap.
