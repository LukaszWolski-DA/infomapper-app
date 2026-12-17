# Slice 62 – Import a logical model from a file (ldm/v1)

Status: **proposed** (16 December 2026). Decisions of 11 December (1–7) and round L of 16 December (L1–L7, InfoCube to v2),
prototype iteration 19 (accepted 21:24) and acceptance criteria AC-1 to AC-8 (accepted 21:25, "brzmi bardzo dobrze i
intuicyjnie"). **Renumbered from 61 to 62 (Łukasz, 21:40): the full model export (`model/v1`) is slice 61 and comes first;
`ldm/v1` is the logical-model section of its format (AD-49), so this slice's reader uses that one description.** Sources: `claude/ldm-import-notes.md`, `claude/ldm-import-round-L.md`. **The path is an assumption: full,
without a migration** (a new write command and a new dialog; copies already exist, D-63). Branch `slice/62-ldm-import`, from
`dev` (with the tag `slice-61`). PRD file: `docs/prd/slice-62-ldm-import.md`; step 1 writes `docs/prd/slice-62-acceptance.md`.
**The slice number is an assumption.**

**Files in Łukasz's Downloads folder:** this PRD and the prototype iteration 19, `infomapper-infocatalog-prototype.html`,
which replaces `docs/prototype/infomapper-prototype-with-sources.html` (The slice cycle, 3). SHA-256 of both: given in the prompt.

**The laptop has 8 GB of RAM:** no e2e spec, part or dev server on the laptop, except one dev server alone for a manual check;
every e2e run in CI; locally lint, `npm test` and `npm run typecheck`, one at a time; `ui:check` alone. Stop every process you
started at the end of each step.

## 1. Why

A modeller often starts from a description: a workshop's notes, a requirements document, a model in another tool. Today every
concept, entity, attribute and relationship is drawn by hand. With a file format InfoMapper reads, a person or an AI agent can
write the model as text, and the import puts it on the canvas in one undo step, with the workspace's own words.

## 2. What to build (the prototype 19's «Import model…», with these decisions)

### Decisions

- **1** v1 creates new objects only: no update, no matching to existing objects (the round trip is later).
- **2** Scope: concepts (name, definition); entities (name, concept, stereotype, definition, alias); attributes (name, type with
  length, pk, business key, personal data, nullable, definition, alias); relationships (from, to, label, role, cardinalities).
  Not: sources, mappings, requirements, InfoCube's facts and dimensions (v2: a `cube:` section, round L), XMI (later).
- **3** The cards land on the active canvas.
- **L1** A concept's or entity's name already in the workspace gets `_IMP`, then `_IMP2`, `_IMP3` (compared without case; the
  same for names with spaces); the review lists every renamed object.
- **L2** One concept frame per concept with its entities; the frames in one row to the right of what is on the canvas, ordered
  so related concepts stand side by side (the order with the fewest frames between related concepts; every order tried up to 7
  concepts, a greedy order beyond); the view fits the imported set.
- **L3** Errors stop the import and are listed all at once: an unreadable file (with its line), a first line other than
  `infomapper: ldm/v1`, no concepts, a concept or entity without a name or twice, an entity without a concept of the file, a
  relationship end that is not an entity of the file, an unreadable cardinality, a relationship to itself without a role.
  Warnings go ahead: an unknown stereotype (→ the workspace's first), an unknown or missing type (→ String), an attribute
  without a name or twice in its entity (skipped), an entity without attributes, a key the format does not know (ignored),
  many to many (no key copy), a one side without a primary key (no copy).
- **L4 (and 7)** The import copies the one side's primary key onto the many side of every relationship, as copy-and-paste does
  (D-63): the PK's name, or `{entity}_{pk}` when that name is taken in the entity; a relationship to itself takes its `role`'s
  name (`{role}_{pk}` for a composite key); the copy keeps the original's type, length and personal-data flag, is nullable when
  the one side is optional, and sits after the entity's keys. The review lists every copy.
- **L5** The template, the instructions for an AI agent and the JSON Schema are made at the click for this workspace: its
  stereotypes (with definitions), types, documentation language, naming conventions and Data Vault 2.0 mode.
- **L6** «Import model…» at the top of the left panel's Model tab, as «Import sources…»; Owners, Admins and Modelers.
- **L7** YAML and JSON by one parser; the JSON Schema `infomapper: ldm/v1`; no four-eyes for imported model objects; a help
  topic and its "?" with the feature.

### Acceptance criteria (accepted)

- **AC-1 Where and who.** «Import model…» at the top of the Model tab, for Owners, Admins and Modelers (not in an archived
  workspace, not in the example). A dialog «Import a model onto {canvas}» with two steps, File and Review, as the source import.
- **AC-2 The template.** In the File step: «Download the template» (`ldm-{workspace}.yaml`), «Copy the instructions for AI» (and
  the instructions as a file), and the JSON Schema; all made at the click for this workspace (L5).
- **AC-3 Reading the file.** A .yaml, .yml or .json file, or pasted text, read by one parser; errors stop and are listed all at
  once, warnings go ahead (L3).
- **AC-4 The review.** The counts (concepts, entities, attributes, relationships, key copies); the renamed names (L1); the key
  copies (L4); the warnings; per concept its entities and attributes (type, PK, BK, PII); the relationships with their
  cardinalities; «Nothing is written until you import. The import is one undo step.»
- **AC-5 Applying.** Everything created new in one undo step, with the key copies as copies (D-63); no four-eyes; the model
  checks find no «Relationships without a copied key» for the imported relationships.
- **AC-6 On the canvas.** The frames (L2); the view fits the imported set; the toast «Imported … onto {canvas}, with N foreign key
  copies. M names got _IMP.» with Undo.
- **AC-7 Help and portfolio.** A guide in chapter C «Import a model from a file» with its "?"; the portfolio's line for the
  import moves to InfoMapper's Today; the example's window has no import.
- **AC-8 Limits and nothing breaks.** A file of 500 entities and 10,000 attributes is read, reviewed and imported within a bar
  step 1 proposes (reference figures at Performance test's size); the full run passes; KB untouched by Claude Code.

### Claude's technical calls (step 1 checks them)

- **The format and its rules are InfoMapper's domain**, the logical-model section of slice 61's one description of `model/v1`
  (AD-49), so a logical model exported by slice 61 imports here unchanged; pure: the reader's result, the plan (errors,
  warnings, renames, key copies, the concepts' order) and the template, instructions and schema from one description of the
  format, so the three never disagree. A YAML library at a pinned version (step 1 proposes one; JSON read as YAML or by
  `JSON.parse`, the same result), its errors with their line.
- **Read and plan where the source import does** (in the browser for the review, as the source wizard's read and plan), and
  **checked again on the server** inside the write: the command re-reads the names taken and the stereotypes, so a name made
  meanwhile still gets `_IMP`.
- **One write command** through `runCommand` (one change group, one undo step, change events, the count rules), creating
  concepts, entities, attributes with copies, relationships, the canvas's cards and frames; the canvas placement by the
  canvas's own geometry (`frameAround`, card heights) and `showBounds`.
- **The copies** use the copy rule of slice 10c (D-63: `copy_of`, the copy follows its original's type and personal data).

### Not in this slice

InfoCube (v2); sources, mappings, requirements; updating existing objects; «Export as YAML»; XMI; a public address for the
template.

## 3. Data model

None expected (step 1 confirms: the attribute's copy column and the frame rows exist).

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 3 and at the closing, in CI.

1. **Reconnaissance.** Copy the PRD into `docs/prd/` and the prototype over `docs/prototype/infomapper-prototype-with-sources.html`;
   check both with `cmp` and SHA-256 (stop if either differs). Answer section 6 in `slice-62-acceptance.md`. No application code.
2. **The domain:** the format, the reader, the plan (errors, warnings, renames, key copies, the order), the template,
   instructions and schema; unit tests over the prototype's two samples, the example file of 11 December and a large file.
3. **The dialog and the write:** the Model tab's button, the two steps, downloads and copy, the review, the write command, the
   canvas placement, the toast with Undo; specs in CI; full run.
4. **Help, portfolio, closing:** the guide and its "?", the portfolio's line, the bench for AC-8, `ui:check` of the dialog (both
   steps, light and dark, alone); typecheck; the full run; docs (D-107 new: the logical model's import; AD-50 new: the format
   `ldm/v1` as InfoMapper's domain and its one description; notes under D-55, D-63, D-79; the D-T proposals); the manual review
   steps. **Stop.** Merge only on Łukasz's command; his review on `dev`; then the tag `slice-62`.

## 5. Acceptance criteria for the tests

| ID | Criterion |
| --- | --- |
| S62-01 | AC-1 and AC-2: the button for Owners, Admins and Modelers only; the dialog's steps; the three files made for the workspace (its stereotypes and language in them). |
| S62-02 | AC-3: the prototype's sample with mistakes lists every error at once and imports nothing; the warnings of L3 with their defaults; YAML and JSON give the same plan. |
| S62-03 | AC-4 and AC-5: the Bike rental sample's review (counts, `_IMP` names, the five key copies) and its import in one undo step; Undo removes all of it; the model checks without «no copied key» for it. |
| S62-04 | AC-6: the frames in L2's order to the right of the canvas's content, the view fitted, the toast. |
| S62-05 | AC-7 and AC-8: the help topic and its "?", the portfolio, the example without the button, the bench's figures; the full run. |

**Manual review** (Łukasz, on `dev` after the merge): download the template and the AI instructions in a workspace of his own (not
KB unless he chooses), give them to an AI agent with a short description, import the result onto a new canvas, read the review,
import, Undo, import again.

## 6. Questions for step 1

- Q1 The source import's shape (`src/domain/import/`, its wizard, read → plan → review → apply, one undo step): what the model
  import can share and what is its own.
- Q2 The YAML library (name, version, size, licence, line numbers in errors, safe loading); JSON through the same path.
- Q3 The write: one command or the existing commands in one change group; copies (D-63's column and rule); frames and cards on
  the canvas; the count rules; where names are re-checked on the server.
- Q4 The layout: the canvas's geometry for frames and card heights; the row to the right of the content; `showBounds`.
- Q5 The template, instructions and schema from one description: the workspace's stereotypes, types, language, conventions,
  DV mode; file names; downloads and copy in the app (as InfoDocumenter's Markdown dialog).
- Q6 Limits: the file's size, the browser's work at 500 entities and 10,000 attributes, the write's size on Postgres (one
  transaction), a bar to propose.
- Q7 Every difference between the prototype 19 and the app this slice touches (the Model tab's top, the dialog's look in the
  design system, the business key and alias the prototype's panels lack).
- Q8 The help topic, its "?" and the portfolio's line; risks; the path; the full run's parts and heap.
