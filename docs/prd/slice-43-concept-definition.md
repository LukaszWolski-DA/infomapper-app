# Slice 43 – A concept's definition

Status: **proposed** (2 December 2026). An InfoMapper slice between InfoCatalog 2's slices 42 and 44 (Łukasz, 2 December
2026: "as soon as possible, now"). **Short path** if step 1 confirms its assumptions (CLAUDE.md, "The slice cycle", 2):
one command on columns that exist, one menu item, a tooltip, two document sections, one readiness check. **No migration
expected.** Branch `slice/43-concept-definition`, from `dev` (`021005e` or later, after PR 115). PRD file:
`docs/prd/slice-43-concept-definition.md`; step 1 writes `docs/prd/slice-43-acceptance.md`. Test regime: CLAUDE.md,
"Testing" (the full run in twelve parts; report the highest heap peak of all parts). The slice number is an assumption
(step 1 confirms it).

**Two files in Łukasz's Downloads folder** (The slice cycle, 3): this PRD and the prototype
`infomapper-infocatalog-prototype.html` (SHA-256s given in the prompt). **The prototype changes:** iteration 10 (accepted by
Łukasz on 2 December 2026) replaces the repository's `docs/prototype/infomapper-prototype-with-sources.html`
(`9aee8a46…f7fa` → `38bc53aa3134c0e5c6e7eb61f8edfd2c1e0a743c1a7ec07961b112a85ddd86f1`; the repository keeps its own file
name). This slice takes from it: the concept's ⋯ menu item (`data-cm="def"`), `richTarget`'s `con` case, `plainLine` and
`conTip`, the `title` on the concept's group header, the Overview's and the dictionary's `dcondef`, the readiness check
`conDef` with its three labels, the catalog's `plainLine` for a concept, the CSS `.dcondef`. Only the parts named here.

Written from round K1 (`claude/concept-definition-decision-rounds.md`, not in the repository, so this PRD quotes what it
needs), Claude Code's report on PR 115 (the idea in `docs/ideas.md`), and lookups in the code on `dev` at `021005e`
(marked "fact, `021005e`"). Facts and assumptions are marked; every assumption is checked in step 1.

## 1. Why

A concept is the model's top layer, yet nothing in the app says what it means: an entity and an attribute have
definitions (D-42), a concept has only a name and a colour. Business metadata (definitions first) is the project's first
priority, and InfoCatalog's coming completeness checks count a definition as needed to trust an item. The table has had
the columns since the first migration; nothing writes them.

Decisions taken before this PRD (Łukasz, 2 December 2026, round K1, on Claude's recommendations):
- **K1.1:** written through "Edit definition…" in the concept's ⋯ menu in the left panel's Model tab, in the shared rich
  text dialog. Not now: a concept panel on the right; the Metadata conventions tab.
- **K1.2:** rich text, as an entity's definition (D-42, the same editor; HTML and plain text kept).
- **K1.3:** shown in InfoCatalog, as a tooltip in the left panel, in InfoDocumenter (Overview, the dictionary's concept
  headings) and as a readiness check; not in baselines' comparison (no concept kind; later).
- **K1.4 (Claude's technical call):** written by the workspace's Owners, Admins and Modelers, as a rename; an ordinary
  model change.
- **K1.5:** a concept's definition stays out of InfoCatalog's proposals (A5.1 unchanged).

## 2. What to build

### The command and the menu (S43-01)

Fact, `021005e`: `concept.description_html` and `concept.description_text` exist
(`supabase/migrations/20261002000000_initial_schema.sql:97-111`; `Concept` in `src/domain/types.ts:191-198`).
`src/domain/commands/concept.ts` has `createConcept`, `newConcept` (writes both as null, L40-50), `setConceptColor` (L66),
`renameConcept` (L91), `deleteConcept` (L130); nothing else writes them (Claude Code's report on PR 115). An entity's
definition is written by `updateEntity` (`src/domain/commands/entity.ts:165`, `definition: richTextSchema.optional()`,
sanitized on the server with `sanitizeRich`, `src/domain/model/rich-text.ts`) through `updateEntityAction`
(`src/app/_actions/model.ts:86`), and edited with `RichTextField` (`src/app/_panels/entity-panel.tsx:156-163`). A dialog
version exists (`src/ui/rich-text/rich-text-dialog.tsx`). The left panel's concept menu is in
`src/app/_panels/left-panel.tsx` (`button-concept-menu`, rename by double-click, L206-241).

- **A command** `setConceptDefinition` (*assumption: the name*) in `concept.ts`, beside `renameConcept`: the concept, the
  version known, the definition (rich text, the same schema and server sanitizing as an entity's); writes
  `description_html` and `description_text` (the plain text as an entity's `definition_text` is derived); an empty
  editor clears both (null). The version check, a change event, one Undo step (an ordinary model change, as a rename).
  Refused like a rename for a Reviewer, a Reader, a guest without an edit role and an archived workspace.
- **An action** `setConceptDefinitionAction` in `src/app/_actions/model.ts`, as `renameConceptAction` (L40).
- **The menu item:** in the concept's ⋯ menu, between "Rename" and "Delete concept": "Write a definition…" while the
  concept has no definition (no words in its plain text), "Edit definition…" when it has one; shown only to those who may
  rename (the same rule). It opens `RichTextDialog` with subtitle "Concept definition", the concept's name as its title,
  the same toolbar as an entity's definition, "Ctrl + Enter saves, Esc cancels", Cancel and Save. A save after someone
  else's: the app's usual stale-version message (as an entity's definition).

### The tooltip (S43-02)

- On the concept's name in the Model tab (the group header with the concept's colour): the browser's own tooltip
  (`title`, Claude's call, as the left panel's other hints): "{name}: {the definition as one line}", the first 240
  characters with "…" when cut; paragraphs, list items and line breaks become spaces (the prototype's `plainLine`);
  without a definition "{name}: no definition yet." with " Write one from its ⋯ menu." for those who may edit.
- *Assumption:* the plain text column already holds the text without markup; the one-line rule (paragraphs to spaces)
  is one pure function in InfoMapper's domain used by the tooltip and InfoCatalog (guardrail 4). Step 1 decides (Q2).
- Nothing else in InfoMapper changes: no new panel, nothing on the canvas's concept frames.

### InfoDocumenter (S43-03)

Fact, `021005e`: the Overview lists the concepts with their entities (`src/modules/infodocumenter/domain/sections-model.ts:55-62`);
the dictionary groups by concept (`byConcept`, `parts.ts`); the readiness checks are `READINESS_CHECKS` in
`sections.ts:111` (a recipe stores the ticked ones as a subset, `READINESS_DEFAULTS` all of them), labelled in
`readiness.ts:26-34` from `labels.ts` (EN, PL, DE).

- **The Overview's concept list:** under each concept's name and entities, its definition as rich text in the
  document's style; nothing for a concept without one.
- **The data dictionary**, grouped by concept: the definition under each concept heading (before the concept's figure,
  when shown); nothing without one.
- **Model readiness:** a first check `conceptDefinitions`, label `rc_conDef`: "Concepts without a definition" (PL
  "Koncepty bez definicji", DE "Konzepte ohne Definition"): the concepts that have entities in the document's scope and
  no definition (no words). It follows the section's choices as the other checks (the list, the maximum).
  **Existing documents:** S43-03 says they show the new line where they show the other definition checks. Fact: a
  recipe stores its ticked checks, so an existing recipe does not hold the new one. *Proposal, step 1 corrects (Q3):* the
  new check counts as ticked whenever a recipe ticks `entityDefinitions` (read rule, no data change), and new documents
  tick it by default; or say plainly if another way is simpler.
- **Baselines:** a document from a baseline reads the concept rows the baseline holds (fact from Claude Code's report:
  `src/domain/baseline/content.ts:55` keeps every column), so it shows the definition as it was then. No change to the
  comparison.
- **Markdown** of a document carries the same text (its existing rich text to Markdown path).
- InfoDocumenter's tests that compare whole documents change only by the new readiness line (and a definition where the
  test data has one); each listed with its reason.

### InfoCatalog (S43-04)

Fact, `021005e`: `src/domain/catalog/items.ts:127` takes `description_text` as a concept's definition and searches it;
`details.ts:182` shows it as the concept's "Description"; `src/modules/infocatalog/domain/exports.ts:64, 81-82` writes it
under "## Definition".

- The result's line, the drawer and Markdown show the definition with **paragraphs joined by spaces** (the one-line
  function above); searched on the definition tier as today. The facet gap "No definition" (S40-03) and the condition
  "has / has no definition" (S40-04) answer for concepts by the new text. *Assumption:* no other InfoCatalog change;
  step 1 lists any test that counts concepts without a definition.

### Not in this slice

A concept panel on the right; the Metadata conventions tab; a tooltip or text on the canvas's concept frames; the
concept as a kind of baselines' comparison; a concept's definition in InfoCatalog's proposals; the model checks on the
project home (they check no definitions today); importing definitions.

## 3. Data model

**None expected:** the columns exist. No migration, no change to the local file's format, no Vercel, GitHub or Supabase
settings. *Step 1 confirms* (the local adapter's rules and the data file already carry the two columns; a check
constraint, if any, allows the text). The demo seed (`seed-model.ts`, `seed-large.ts`): *proposal* Customer gets the
prototype's two-paragraph definition so the demo shows one, and the other concepts stay empty (the readiness check shows
them); never in earlier fixtures. KB gets nothing.

## 4. Sources

- Decisions: D-42 (rich text definitions), D-46 and D-47 (the concept menu and rename), AD-38 (one write path), D-80 to
  D-87 (InfoDocumenter, baselines), D-91 to D-94 (InfoCatalog), AD-19, AD-33.
- Code (fact, `021005e`): `src/domain/commands/concept.ts`, `entity.ts`; `src/domain/model/rich-text.ts`;
  `src/app/_actions/model.ts`; `src/app/_panels/left-panel.tsx`, `entity-panel.tsx`; `src/ui/rich-text/`;
  `src/modules/infodocumenter/domain/` (`sections.ts`, `readiness.ts`, `labels.ts`, `sections-model.ts`, `parts.ts`,
  `markdown.ts`); `src/domain/baseline/content.ts`; `src/domain/catalog/items.ts`, `details.ts`;
  `src/modules/infocatalog/domain/exports.ts`; `src/data/local/seed-model.ts`, `seed-large.ts`; `e2e/parts.ts`.
- The prototype: the parts named at the top.

## 5. Steps

Stop after each step; wait for Łukasz.

1. **Reconnaissance and check.** Copy this PRD and the prototype from Downloads into the repository and check them with
   `cmp` and the SHA-256 (stop if either differs). Answer Q1–Q5 in `slice-43-acceptance.md`: every place where the PRD is
   wrong or costs more than it assumes, with a proposal; the plan for steps 2 to 5. No application code.
2. **The command, the menu, the tooltip, InfoCatalog's one line** (S43-01, S43-02, S43-04), with unit tests and
   `e2e/slice-43/` specs. A draft PR into `dev`.
3. **InfoDocumenter** (S43-03): Overview, dictionary, the readiness check, baselines, Markdown; the demo seed.
4. **The after checks:** `npm run ui:check` on the menu, the dialog and a document's Overview (1,280, 1,440, 1,920 px light
   and dark, 390 px); a full run in twelve parts (every part's heap; over 1,900 MB: say so).
5. **Łukasz's acceptance** on `npm run dev:pg` with the demo accounts (section 6). **Stop** with what he saw. Then the
   closing: the docs and the decisions quoted in full for approval (section 8); one full run on the final commit; merge
   into `dev` and tag `slice-43` only on Łukasz's command.

Each of steps 2 and 3 ends with lint, typecheck, `npm test`, the specs touched as single files (nothing else running).

## 6. Acceptance criteria

Łukasz's criteria (2 December 2026, agreed one at a time).

| ID | Criterion |
| --- | --- |
| S43-01 | **Writing a concept's definition.** In the left panel's Model tab, a concept's ⋯ menu has "Write a definition…" (no definition yet) or "Edit definition…", between Rename and Delete concept, for the workspace's Owners, Admins and Modelers (as Rename). It opens the shared rich text dialog: subtitle "Concept definition", the concept's name as its title, the same editor and tools as an entity's definition, "Ctrl + Enter saves, Esc cancels", Cancel and Save. A save is an ordinary model change: one Undo step, a change event, the version check as every model edit (a save after someone else's is refused with the app's usual message). Saving an empty editor clears the definition. Reviewers and Readers have no menu item; in an archived workspace there is none either. |
| S43-02 | **Shown in InfoMapper.** In the left panel's Model tab, a concept's name has a tooltip: "{name}: {the definition as one line, its first 240 characters, "…" when cut}", or "{name}: no definition yet." with " Write one from its ⋯ menu." for those who may edit. Paragraphs, list items and line breaks become spaces. Everyone with a role in the workspace sees it, archived workspaces included. Nothing else in InfoMapper changes: no new panel, nothing on the canvas's concept frames, and baselines' comparison still has no concept kind. |
| S43-03 | **InfoDocumenter.** A concept's definition appears under its name in the Model overview's concept list and under each concept heading of the data dictionary (when grouped by concept), as rich text with the document's style; a concept without a definition shows nothing there. Model readiness gets a first check, "Concepts without a definition" (PL "Koncepty bez definicji", DE "Konzepte ohne Definition"), listing the concepts that have entities in the document's scope and no definition; it follows the section's existing on / off choices like the other checks. A document from a baseline shows each concept's definition as that baseline holds it. The Markdown of a document carries the same text. Documents of concepts without definitions stay exactly as before, apart from the new readiness line. |
| S43-04 | **InfoCatalog, and nothing breaks.** In InfoCatalog a concept's definition is its definition: one line under its result (paragraphs joined by spaces), the drawer's Definition "from InfoMapper", searched on the definition tier, in the item's Markdown under "## Definition", and the gap "No definition" no longer applies once it has one. InfoMapper, InfoCube, InfoDocumenter and InfoCatalog otherwise look and work as before; every earlier e2e test passes unchanged or is listed with its reason. No migration (step 1 confirms), no data change, no Vercel, GitHub or Supabase settings. The command is InfoMapper's own, on the one write path (AD-38). |
| S43-05 | CI, the Schema workflow and the full e2e run before the merge; every earlier test that changed is listed with its reason. CC reports the highest heap peak of all twelve parts; over 1,900 MB, a recut on its own `chore/` branch. |

**Manual acceptance:** Łukasz, step 5, on `dev:pg` with the demo accounts: as Łukasz (Owner) in Retail Co – DWH, a
concept's ⋯ menu ("Write a definition…"), a definition of two paragraphs with bold and a list, Save; the tooltip on its
name; "Edit definition…", a change, Undo and Redo; an empty save clears it; InfoCatalog: the concept's result, drawer,
search by a word of the definition, Markdown; InfoDocumenter: a document's Overview and dictionary with the definition,
Model readiness with "Concepts without a definition", a document from a baseline unchanged; as Anna (Modeler) write one;
as Piotr (Reviewer) or Kasia (Reader): no menu item, the tooltip shown; an archived workspace: no menu item. Polish
letters and a long definition.

## 7. Questions for step 1

- **Q1. The command.** Its name and place; the schema and sanitizing shared with an entity's definition; how
  `description_text` is derived; the change event's shape; Undo; the refusals; whether a rename's rights helper serves.
- **Q2. One line.** Whether `description_text` already has paragraphs as line breaks; the one-line function's place
  (InfoMapper's domain) and its users (the tooltip, InfoCatalog); InfoCatalog's existing truncation.
- **Q3. Readiness in existing documents.** How the new check appears in documents whose recipes do not list it (the
  read rule proposed, or better), with no data change; the check's order (first); the three labels.
- **Q4. Documents.** The Overview's and the dictionary's markup for the definition; the document's style; Markdown;
  baselines (the concept rows a baseline holds); which document tests change and why.
- **Q5. Risks.** No migration (the local adapter's rules, the data file, any check); the menu's item for each role; the
  full run's part for `e2e/slice-43/`; anything that changes this plan.

## 8. Decisions (proposals) and docs

Quoted in full at the closing for Łukasz's approval; proposals for step 1 to correct.

- **D-95 (new): a concept's definition** (slice 43): the menu item and dialog, the tooltip, InfoDocumenter's Overview,
  dictionary and readiness check, InfoCatalog's one line; K1's decisions and what is not in it.
- **Notes:** D-42 (a concept's definition is rich text too), D-46 / D-47 (the concept menu's new item), D-80s
  (InfoDocumenter: the readiness check, the Overview, the dictionary), D-91 (InfoCatalog's concept definition on one
  line), D-94 (completeness, when it comes, counts a concept's definition).
- **Claude's technical calls to approve:** the browser's tooltip; the 240 characters; the one-line function; the
  readiness check's read rule for existing documents; the demo seed.
- Docs: `decisions.md`, CLAUDE.md if needed, `data-model-v2.md` (the columns now written), `inventory-prototype-vs-app.md`,
  `ideas.md` (the concept panel; the concept in baselines' comparison; a tooltip on frames; mark the idea from PR 115 as
  done), `known-limitations.md` if needed.

## 9. Left for later

A concept panel on the right; the Metadata conventions tab; concept frames' tooltips; the concept in baselines'
comparison; proposals for a concept's definition; InfoCatalog 2's slices 44 (responsibility and catalog editors) and 45
(completeness and filters).
