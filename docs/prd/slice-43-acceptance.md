# Slice 43 – A concept's definition: acceptance

Branch `slice/43-concept-definition`, from `dev` at `6258019` (PR 115's merge). PRD:
[slice-43-concept-definition.md](slice-43-concept-definition.md).

## Łukasz's decisions on step 1 (2 December 2026, about 14:25)

- **His decisions:** K1 (a) (a concept's definition printed as plain text paragraphs in documents, as an entity's), K2
  (a) (existing documents read with the new check ticked where "Entities without a definition" is, until the section's
  options are next saved; a hidden marker), K3 (a) (InfoCatalog reads a concept's definition as an entity's; the
  drawer's section "Definition"). **A note to D-94 at the closing:** slices 44 and 45 now hold owners and stewards,
  completeness and the filters.
- **Claude's technical calls, accepted:** the shared rich text dialog that keeps the typed text and offers "Use this" and
  "Keep mine" (D-66), used by the entity panel and the concept menu; the one-line helper in InfoMapper's domain, the
  tooltip cut at 239 characters plus "…"; the demo definition as a demo step of its own (the seed, `reset-dev-data`,
  `npm run demo` and slice 43's fixtures; never `seed-model.ts` or `pg:seed`). Everything sections 2 to 11 take "unless
  Łukasz says otherwise" stands.

## Step 1: the check against the code (2 December 2026)

No application code, no migration, no change to any data file, no online database. The facts below were read on `dev`
at `6258019` (**fact**, with file and line; `6258019` holds the same code as the PRD's `021005e` plus slice 42's
measurement spec and docs). What I inferred is marked **assumption**. Read: CLAUDE.md; `docs/decisions.md` D-42, D-46,
D-47, D-80 to D-87, D-91 to D-94, AD-33, AD-38; `docs/data-model-v2.md` (`concept`); `docs/known-limitations.md`; slice
42's PRD and acceptance doc; the PRD; the new prototype's changes (the diff against iteration 9: `plainLine` and `conTip`
L3464-3468, the group header's `title` L3493, the menu item L7725 and its handler L7733, `richTarget`'s `con` L6728, the
Overview's and the dictionary's `dcondef` L10506 and L10601, `READY` and `conDef` L10723-10732, the three labels
L10016, L10053, L10090, the catalog's `plainLine` L11449, the CSS L2195-2199); the code the PRD names in its section 4
and what it leads to.

### 0. The files and the number

| Check | Result |
| --- | --- |
| PR 115 | head `668fbb2d5478f0fefa198dabc9837c24399fe532`, as given; merged into `dev` with a merge commit, `6258019054009c7363e82b8db03766ad4b03be9a`; no tag |
| `docs/prd/slice-43-concept-definition.md` | copied from Downloads; `cmp` reports no difference; SHA-256 `76bd60675d4f68c0c8f3165fa9bd5fef607edf5561f0b5064915c2e59ebb877b`, as given |
| `docs/prototype/infomapper-prototype-with-sources.html` | was `9aee8a466b56b6060d1f070ac1c3cab9b371348cad4e27b603884df4e929f7fa`, as given; replaced by `infomapper-infocatalog-prototype.html` (iteration 10); `cmp` reports no difference; SHA-256 `38bc53aa3134c0e5c6e7eb61f8edfd2c1e0a743c1a7ec07961b112a85ddd86f1`, as given. The diff is 26 lines added and 11 changed, all in the parts the PRD names |
| The slice number | 43 is free as a file (`docs/prd/`, `e2e/`); D-95 is free in `decisions.md`. **But "slice 43" is already promised to other work** in D-94 ("owner and steward, catalog editors and the organization's settings (slice 43); completeness … (slice 44)", `decisions.md:199`), `data-model-v2.md:1005`, `inventory-prototype-vs-app.md:39, 663, 724` and slice 42's PRD and acceptance doc. The PRD moves those to 44 and 45 (its section 9). Proposal: the closing adds a note to D-94 ("its slices 43 and 44 became 44 and 45") and corrects the other three docs; slice 42's PRD and acceptance doc stay as written |
| The checkout | `dev` at `6258019` (= `origin/dev`), clean; the branch made from it |

### 1. What Łukasz needs to decide before step 2

The first option is my recommendation. The details are in the sections named.

| # | Question (what Łukasz sees) | Options |
| --- | --- | --- |
| K1 | **A concept's definition in a document is printed as plain text** (Q4, § 5). Fact: InfoDocumenter prints every definition from its plain text column, never its HTML: an entity's (`builders.ts:201`, `e.definition_text` in one paragraph run), an attribute's (`builders.ts:111`), the workspace's description (`sections-model.ts:17-22`, `paragraphs`); the content tree has no rich-text node and the renderer escapes every model text (`document-html.tsx:3`). D-80: "names and definitions are printed as the model has them". The prototype prints the HTML (`plain` → `richOrText`, L10486), for entities too: a difference since slice 25. | **(a)** As an entity's: the concept's plain text, its paragraphs and line breaks kept (`paragraphs(description_text)`), bold, italics and colours not shown, a list's items as lines. Same in Markdown. (b) Rich text for concepts only: a new content-tree kind, its HTML and Markdown renderers and the sanitizing rules in the document, while entity definitions stay plain: two looks for definitions in one document. Rich text for every definition in documents is an idea of its own (§ 11) |
| K2 | **The new readiness check in documents that exist** (Q3, § 4). Fact: a recipe stores its ticked checks (`readinessOptions`, `sections.ts:114-118`), so no existing recipe holds the new one. The PRD's read rule ("ticked whenever `entityDefinitions` is") has a flaw: the editor's check list saves the whole list (`section-options.tsx:365-378`), so a person who unticks "Concepts without a definition" while "Entities without a definition" stays ticked would see it ticked again at once: it could never be turned off. | **(a)** Existing recipes read with the new check ticked where "Entities without a definition" is ticked, **until the section's options are next saved**; from then the person's choice holds. Technically a hidden marker in the readiness options (`checksVersion: 2`) set by the read rule and stored with the next save (§ 4). New documents, new sections and every preset have it ticked. (b) The PRD's rule as written (cannot be unticked while the entity check is on). (c) Existing documents unchanged; only new documents and sections get the check |
| K3 | **InfoCatalog's drawer keeps a concept's paragraphs** (Q2, § 3). Fact: the result's line already joins paragraphs into one line for every kind (`definitionLine`, `src/domain/catalog/match.ts:99-108`: whitespace to one space, 180 characters around the first match); the drawer shows an entity's definition with its paragraphs (`whitespace-pre-wrap`, `item-drawer.tsx:187`); Markdown keeps each line (`exports.ts:33`, `:82`). The prototype flattens a concept's definition everywhere only because it stores HTML for concepts (`plainLine`, L11449) and plain text for entities. | **(a)** A concept's definition reads exactly as an entity's: one line under the result (as today), its paragraphs in the drawer and in Markdown. The drawer's section is renamed from "Description" to "Definition" (`details.ts:182`), as an entity's. (b) Joined into one line in the drawer and Markdown too, for concepts only |

Everything else below is a correction or a technical call that I take unless Łukasz says otherwise.

### 2. Corrections to the PRD

1. **"As rich text in the document's style"** (S43-03) cannot hold as written: documents print plain text (K1).
2. **InfoCatalog needs almost nothing** (S43-04): the concept's `description_text` is already its definition, searched on
   the definition tier (`items.ts:126-127`), counted by the gap "No definition" and the condition "has / has no
   definition" (`fields.definition`, the same line), flattened in the result's line (`match.ts:101`) and written under
   "## Definition" (`exports.ts:61, 82`: "Description" is one of `DEFINITION_TITLES`). The only change is the drawer's title
   (K3). The PRD's "the drawer's Definition 'from InfoMapper'": the note "from InfoMapper" stands on Characteristics only
   (`item-drawer.tsx:191`), for every kind; an entity's Definition has none. Proposal: as an entity's.
3. **The one-line function is the tooltip's only new user** (Q2, § 3); InfoCatalog's existing flattening already gives
   the same text and keeps its own 180-character window.
4. **The Overview's concept list needs a tree field** (Q4, § 5): a list item holds one line of runs only
   (`content.ts:91`). A definition under it needs a new optional field, its HTML, CSS and Markdown, with
   `tests/document-markdown-html.test.ts` showing the HTML otherwise unchanged (CLAUDE.md, "The tree's additions").
5. **The menu needs D-66** (Q1, § 2): a text field keeps what was typed after a refusal and shows the conflict line
   ("Changed meanwhile to:", "Use this", "Keep mine"); the entity's definition does it inside `RichTextField`
   (`rich-text-field.tsx:44-95`), not in `RichTextDialog`. "The app's usual stale-version message" alone would lose the
   text. Proposal: the dialog with its conflict logic moves out of `RichTextField` into a shared `RichTextEditDialog`
   (`src/ui/rich-text/`), used by both; the entity's and the attribute's fields behave as before.
6. **The tooltip's cut:** the prototype keeps 239 characters and adds "…" (`conTip`, L3466: 240 with the mark). The PRD's
   "the first 240 characters with '…'" is read as the prototype's.
7. **The demo seed** (PRD § 3: `seed-model.ts`): `buildSeed` is every e2e fixture's base, so a definition there reaches
   every earlier fixture, which the PRD forbids. Proposal in § 6.
8. **The path:** the PRD's five steps stand. The slice meets the light path's terms (no data model change, no shared
   infrastructure in "Test runs"' list), but the PRD chose five steps and a full run in step 4; I keep them.

### 2a. Q1 – the command (technical)

- **Fact:** `concept.description_html` and `description_text` exist (`20261002000000_initial_schema.sql:97-111`;
  `Concept`, `src/domain/types.ts:191-198`); only `newConcept` writes them, as null (`concept.ts:40-51`). An entity's
  definition: `updateEntity` (`entity.ts:142`, `definition: richTextSchema.optional()`; `:189-192`, `sanitizeRich`, the
  patch only when the HTML differs; "Nothing to change." otherwise), `richTextSchema` (`commands/shared.ts:76`, at most
  100,000 characters, nullable), `sanitizeRich` (`rich-text.ts:175-180`: sanitized HTML and its plain text, null in both
  when empty). `renameConcept` (`concept.ts:88-104`) and `setConceptColor` (`:59-84`) read the concept with
  `current(...)` (version, workspace, live) after `begin(access, "model.edit", …)`.
- **Proposal:** `setConceptDefinition(ctx, access, { concept }, { conceptId, expectedVersion, definition })` in
  `concept.ts` after `renameConcept`: `begin(access, "model.edit", …)` (the rights are a rename's: Owners, Admins and
  Modelers; a Reviewer, a Reader, a guest and an archived workspace are refused by `begin`, as a rename); `current` (stale
  version, not found, another workspace); `sanitizeRich(definition)`; the same HTML again: "Nothing to change."; an
  empty editor clears both to null. One update of `concept`, so one change event (before and after images, as every
  model edit) and one undo step through `runCommand`. **The step's name** `writeSet.label = "Change definition of
  {concept}"`, as a stereotype's and a classification's (`change-label.ts:169, 184`); without it the fallback names it
  by the table only. The action `setConceptDefinitionAction` beside `renameConceptAction` (`src/app/_actions/model.ts:40-48`),
  answering `Saved` (the new version).
- **The menu:** `left-panel.tsx:285-296`, a `DropdownMenuItem` between "Rename" and the separator before "Delete
  concept…": "Write a definition…" or "Edit definition…" by whether the plain text has words. The menu exists only while
  `editable` (`left-panel.tsx:255`), which is `shell.standing === "full"` (`page.tsx:168`): so no item for a Reviewer, a
  Reader or in an archived workspace, as Rename. It opens the shared dialog (§ 2, 5) with subtitle "Concept definition",
  the concept's name as title, the editor's own footer ("Ctrl + Enter saves, Esc cancels", `rich-text-editor.tsx:17`),
  and saves with `saveRow(c, (v) => setConceptDefinitionAction(…))` on the concept's row, as the rename does
  (`left-panel.tsx:212`).
- **What the page needs:** `TreeConcept` (`tree-data.ts:43-49`, built at `:198-201` and `:215-218`) gets the concept's
  `definitionHtml` and `definitionText` (a few hundred bytes per concept in the page).
- **Unit tests:** the command (write, clear, nothing to change, stale, not found, each role refused, archived, the label,
  sanitizing a script out), on both adapters' writes in `tests/contract/writes.test.ts` (one more kind of write).

### 3. Q2 – one line (technical)

- **Fact:** `description_text` holds no markup: paragraphs and headings separated by a blank line, list items and line
  breaks by one newline (`plain`, `rich-text.ts:160-172`). So the one-line rule is "every run of white space to one
  space, trimmed" on the stored text; no HTML is read.
- **Proposal:** `oneLine(text)` and `cutLine(text, max)` (239 characters and "…", trailing spaces dropped before the
  mark, as `conTip`) in `src/domain/model/plain-text.ts`; the tooltip reads them. InfoCatalog's `definitionLine`
  (`match.ts:101`) uses `oneLine` for its flattening, with the same output (its tests unchanged).
- **The tooltip:** `title` on the concept's `GroupHead` button in the Model tab (`left-panel.tsx:245-253`; `GroupHead`
  gets an optional `title`, `:763-792`): "{name}: {one line}" or "{name}: no definition yet." plus " Write one from its ⋯
  menu." while `editable`. Only the Model tab; a module tab's concept sub-heads (`left-panel.tsx:619`) stay as they are
  (PRD: Model tab). The browser draws it; nothing is measured or rendered for it.

### 4. Q3 – readiness in existing documents (Łukasz: K2; the rest technical)

- **Fact:** `READINESS_CHECKS` (`sections.ts:111`), stored as a subset that `subsetOf` puts back into that order on every
  parse (`sections.ts:31-35`), so a check placed first in the list is first in every document, whatever order a recipe
  stored. `READINESS_DEFAULTS` ticks all (`:118`); presets and new sections take the defaults (`commands.ts:361`). The
  section reads the recipe's checks in that order (`readiness.ts:57-79`) with labels from `CHECK_LABEL` (`:26-34`) and
  `labels.ts` (EN `:96`, PL `:321`, DE `:541`); the editor's check boxes come from `OPTION_TEXTS.readiness`
  (`section-options.tsx:120-121`, `:283-286`) and read the stored options raw (`editor.tsx:899`). A saved change
  merges the patch into the stored options and stores `kind.options.parse(merged)` (`commands.ts:290-295`). Every read of
  `document_definition` goes through InfoDocumenter's row upgrade (`upgradeDocument`, `style.ts:104-122`, registered as
  `TableRules.upgrade`, `data/tables.ts:31`), on both adapters (`src/data/rows.ts`), never written back.
- **Proposal for K2 (a):** `conceptDefinitions` first in `READINESS_CHECKS`; the readiness options get
  `checksVersion: z.literal(2)` (hidden, never shown). `upgradeDocument` gains one rule: a `ready` section whose options
  lack `checksVersion` gets `conceptDefinitions` added when `entityDefinitions` is ticked, and `checksVersion: 2`. The
  editor and the document both read the upgraded row, so the check box and the pages agree. The next save of that
  section's options stores the marker with the person's choice, and the rule no longer touches it. A recipe is never
  rewritten by a read: no data change, no migration, no file format. `READINESS_DEFAULTS` holds both. Unit tests: an old
  recipe (on, off), the untick that sticks, idempotence (`upgradeDocument(up)` is null), a new section, a preset.
- **The check:** the scope's concepts (`scopeEntities`, both levels, `parts.ts`) with no words in `description_text`
  (`wordsIn`, as the entity check), by the concepts' order; labels `rc_conDef` "Concepts without a definition", "Koncepty
  bez definicji", "Konzepte ohne Definition"; the editor's text "Concepts without a definition". It follows the list and
  the maximum as the others (`readiness.ts:118-126`).
- **Assumption, step 3 confirms:** no hint of `domain/hints.ts` is needed (readiness has none today).

### 5. Q4 – documents (Łukasz: K1; the rest technical)

- **The Overview** (`sections-model.ts:55-66`): a concept's list item gets an optional `text` (its paragraphs as runs,
  line breaks kept) in the content tree (`content.ts:91`); the HTML draws it under the line as the prototype's
  `.dcondef` (9 pt, indented 5 mm, `document-css.ts`), Markdown as the item's continuation paragraphs. Nothing without a
  definition. HTML of every document without a concept definition unchanged (`tests/document-markdown-html.test.ts`).
- **The dictionary** (`builders.ts:216-219`): after the concept's heading, before its figure, `paragraphs(description_text)`
  (existing nodes, styled as the prototype's `.dcgrp>.dcondef` with a class on the paragraph or a `style` on the node,
  step 3 picks the smaller); only when grouped by concept. The concept-per-page break and the entity groups' `keep` are
  untouched.
- **The quick sheet and Paged.js** read the same tree: nothing else.
- **Baselines:** a content keeps every column of `concept` (`CONTENT_TABLES.model.concepts`, `src/domain/baseline/content.ts:55`;
  `snapshotOfContent` reads it back), so a document from a baseline prints the definition as the baseline holds it. The
  comparison has no concept kind (`compare.ts`: a concept only as an entity's field, `:72`, `:120`): unchanged. The demo
  baseline "Stage 1 sign-off" holds no concept definition, so a document from it prints none, also after a live one is
  written: S43-03's case, in a spec.
- **Markdown** goes through the tree (`markdown.ts`): the dictionary's paragraphs need nothing; the Overview's new field
  needs its lines (above). The Mermaid figures are unchanged.
- **Which document tests change, and why:**
  - `tests/document-sections-26.test.ts:128-136, 149-151`: the first label is now "Concepts without a definition"; the
    row index of the weak definitions' count moves by one; German's first label is "Konzepte ohne Definition".
  - `tests/document-markdown-bytes.test.ts:47-55`: the three "every section" documents (they hold `ready`,
    `markdown-documents.ts:139`) gain the readiness row and the list of the demo's concepts; the demo's three documents
    and Performance test's dictionary hold no `ready` and no concept definition, so their hashes stay. Updated in the
    same pull request with the reason (CLAUDE.md, "The exports").
  - `.data/ui-check/documents-before` (`scripts/document-texts.ts`): the same three documents differ by the readiness
    row; the other fifteen files equal.
  - **Assumption, step 3 confirms:** no e2e spec changes: S26-04 checks parts with `toContain`
    (`e2e/slice-26/S26-04.spec.ts:44-45`), S28-06 every control's name (the new check box has its label). Any test that
    compares `READINESS_DEFAULTS` or a preset's options in full is listed then.

### 6. The demo data (technical)

- **Fact:** the seed's concepts are written with null definitions (`seed-model.ts:257`, `seed-large.ts:106`);
  `buildSeed` is every e2e fixture's base; the chain is `addSeedDemoData` (`compose/seed.ts:143-148`, also `pg:seed`,
  slices 25, 35 and 40's fixtures and `tests/lib/markdown-documents.ts:23-28`) and `addAllDemoData` (`:160-164`: the
  seed, the reset, `npm run demo`, `ui:check` and slice 42's fixtures).
- **Proposal:** a step of its own, `addConceptDefinitionsDemoData` (Customer's two paragraphs from the prototype, L2385,
  as rich text through `sanitizeRich`, written by Anna), and one more outer function after `addAllDemoData` that the seed,
  the reset, `npm run demo`, `ui:check` and slice 43's fixtures call; `addAllDemoData` stays as slice 42's fixtures read
  it, and `pg:seed` stays as it is (so `infomapper-dev`'s demo gets no definition: Łukasz writes one in the acceptance).
  It runs after the baseline, so "Stage 1 sign-off" holds none. KB gets nothing.

### 7. Q5 – risks (technical)

1. **No migration** (confirmed): both columns are nullable `text` without a check (`20261002000000_initial_schema.sql:97-111`;
   the only check is `concept_color_ck`); the local adapter's rules check the colour only (`src/data/local/schema.ts:309-317`);
   the local file's rows carry both columns since the first format (`seed-model.ts:257`); Postgres writes a `concept`
   update by its columns as a rename (`applyWriteSet`). No Vercel, GitHub or Supabase setting. RLS unchanged.
2. **The recipe's read rule** is a row upgrade of a module table, not the table registry and not the local file's format
   (AD-33: "no file format"); it is not in "Test runs"' exception list.
3. **The shared dialog** (§ 2, 5) changes `RichTextField`, used by every entity, attribute and requirement panel:
   slice 4a's and slice 13's specs on definitions and conflicts run as single files in step 2.
4. **The menu for each role:** Owner, Admin, Modeler: the item; Reviewer, Reader, guest, archived workspace: no menu at
   all (as today); the tooltip for everyone with a role, archived included.
5. **The full run's part:** `e2e/slice-43/` joins part 12 (`slice-39` onwards, `e2e/parts.ts:33`), as the recut rule
   says. Part 12 peaked at 1,454 MB on slice 42's last run (the highest part was part 4's 1,780 MB); about five specs
   more add about 30 MB. No recut expected.
6. **The canvas** is untouched (no frame tooltip): no element guard, no measuring sitting (CLAUDE.md, "When to measure").
7. **Undo of a concept's delete** brings the definition back with the row (a soft delete keeps the columns).
8. **Nothing else plans differently:** no new port, no new table, no module change outside InfoDocumenter and
   InfoCatalog's one title.

### 8. Differences between the prototype and the PRD (the PRD and the app win)

| Where | Prototype (iteration 10) | Slice 43 |
| --- | --- | --- |
| Documents | the definition's HTML (`richOrText`), entities' too | plain text paragraphs, as the app's entities since slice 25 (K1) |
| InfoCatalog | `plainLine` on a concept's definition everywhere | as an entity's: one line in results, paragraphs in the drawer and Markdown (K3) |
| The drawer's title | "Definition" | "Definition" (was "Description" in the app) |
| The menu label | by `plainText` of the HTML | by the words of `description_text` (the same answer) |
| The conflict | the prototype has none | D-66's line in the dialog (§ 2, 5) |
| Existing documents | the check list is code, every document has it | K2 |

### 9. Earlier specs and tests each step changes

- **Step 2:** none expected. `RichTextField`'s refactor keeps its test ids and behaviour; `definitionLine`'s output is
  unchanged.
- **Step 3:** `tests/document-sections-26.test.ts` and `tests/document-markdown-bytes.test.ts` (§ 5), with reasons.
- Any other change found is listed in that step's report.

### 10. The plan for steps 2 to 5

2. **The command, the menu, the tooltip, InfoCatalog's title** (S43-01, S43-02, S43-04): `setConceptDefinition` and
   its action; the contract writes; `oneLine` and `cutLine`; `TreeConcept`'s two fields; `RichTextEditDialog` out of
   `RichTextField`; the menu item and the tooltip; the drawer's "Definition"; `e2e/slice-43/` (fixtures from slice 42's,
   seed "plain" and "full"; `S43-01` with the roles and Undo/Redo and a stale save, `S43-02`, `S43-04` with the search,
   the gap, the drawer and Markdown). The draft PR into `dev`. Lint, typecheck, `npm test`, the specs touched as single
   files: slice 4a's definition specs, slice 13's rich-text conflicts, the concept menu's (slice 1b / 2b) and slice 39
   and 40's concept cases.
3. **InfoDocumenter** (S43-03): the Overview's tree field with HTML, CSS and Markdown; the dictionary's paragraphs; the
   readiness check, its labels, the editor's text, the read rule (K2) with its tests; the demo step and slice 43's
   fixtures; the hashes and the unit test updated with reasons; `S43-03` (Overview, dictionary, readiness in an old and a
   new document, the untick that sticks, a document from the baseline, Markdown).
4. **The after checks:** `npm run ui:check` (the menu, the dialog, a document's Overview; 1,280, 1,440, 1,920 px light and
   dark, 390 px); `scripts/document-texts.ts` against `documents-before` (only the three documents above differ); the
   full run in twelve parts with every part's heap.
5. **Łukasz's acceptance** on `npm run dev:pg` with the demo accounts (the PRD's list; the demo there has no concept
   definition, so he writes the first one). Then the closing: D-95 and the notes (D-42, D-46, D-80, D-91, D-94 with the
   slice numbers) quoted in full, the docs, a full run on the final commit; merge and tag `slice-43` on his command.

### 11. Ideas (for `docs/ideas.md`, not in this slice)

- Rich text for every definition in a document (entities, attributes, concepts), as the prototype prints them (K1).
- From the PRD: a concept panel on the right; the concept in baselines' comparison; a tooltip on concept frames.

## Step 2: the command, the menu, the tooltip, InfoCatalog's title (2 December 2026)

### What was built

- **The command** `setConceptDefinition` (`src/domain/commands/concept.ts`, after `renameConcept`): `model.edit` (a
  rename's rights), the version check, `sanitizeRich` with the entity's `richTextSchema`, an empty editor clearing both
  columns, "Nothing to change." for the same HTML, one update of `concept` and its change event, the undo step named
  "Change definition of {concept}" (`conceptDefinitionLabel`). The action `setConceptDefinitionAction`
  (`src/app/_actions/model.ts`), answering the new version.
- **The shared dialog** `RichTextEditDialog` (`src/ui/rich-text/rich-text-edit-dialog.tsx`): slice 13's save, "Saved.",
  the kept text after a stale or cut refusal, "Changed meanwhile to:" with "Use this" and "Keep mine", "Not saved",
  moved unchanged out of `RichTextField`, which now mounts it; its two decisions are pure (`rich-save.ts`:
  `richSaveOutcome`, `richConflict`). The entity's, attribute's and requirement's fields behave as before (their specs
  pass unchanged, below).
- **The menu and the tooltip** (`src/app/_panels/left-panel.tsx`): "Write a definition…" or "Edit definition…" between
  Rename and the separator before "Delete concept…" (the menu exists only for those who may edit, as before), opening the
  shared dialog with "Concept definition" and the concept's name, saved with `saveRow` on the concept's row; the dialog
  reads the concept from the newest tree, so a refusal's fresh page reaches it. The tooltip is the `title` of the concept's
  `GroupHead` in the Model tab (`conceptTip`, `hasDefinition`, `CONCEPT_TIP_MAX` in `tree-data.ts`); `TreeConcept` carries
  `definitionHtml` and `definitionText` only when written, in the Model tab only.
- **One line:** `oneLine` and `cutLine` (`src/domain/model/plain-text.ts`); InfoCatalog's `definitionLine` uses `oneLine`
  (the same output).
- **InfoCatalog:** a concept's drawer section is "Definition" (`src/domain/catalog/details.ts:182`, was "Description");
  its Markdown is unchanged ("Description" and "Definition" were both read as the definition).
- **The demo:** `addConceptDefinitionsDemo` (`src/data/local/seed-definitions.ts`, the prototype's two paragraphs on
  Customer, by Anna), `addConceptDefinitionsDemoData` and `addLatestDemoData` (`src/compose/seed.ts`): the seed, the reset,
  `npm run demo` and `ui:check` (as step 1's § 6 proposed, so step 4's screens show it) call `addLatestDemoData`;
  `addAllDemoData` stays as slice 42's fixtures read it; `buildSeed` and `pg:seed` are unchanged. It runs after the
  baseline, so "Stage 1 sign-off" holds no concept definition. The local files `.data/dev-db.json` and
  `.data/demo-db.json` were not touched.

### Tests

- **Unit, new:** `src/domain/commands/concept.test.ts` (write and sanitize, one update, the event, the label, undoable;
  clear with an empty editor in four forms; nothing to change; owners, admins and modelers allowed, reviewers, readers,
  no role and archived refused; stale version, deleted concept), `src/domain/model/plain-text.test.ts` (`oneLine`,
  `cutLine` at 239 + "…"), `src/ui/rich-text/rich-save.test.ts` (the dialog's keep-the-text decisions),
  `src/app/_panels/tree-data.test.ts` (the tree's fields, `conceptTip`, `hasDefinition`),
  `tests/concept-definition-demo.test.ts` (the demo step only in `addLatestDemoData`, not in the seed, slice 42's chain or
  the baseline).
- **Changed:** `tests/contract/writes.test.ts`: two steps more in the scenario ("concept definition" and "concept definition
  cleared", both `{ ok: true }`), so both adapters write and clear a definition alike (CI's Schema job compares them on
  Postgres). No other earlier test changed.
- **e2e, new** (`e2e/slice-43/`, fixtures with `seed` "plain" by default and "full" = `addLatestDemoData`):
  - `S43-01` (3 tests): the owner's menu in order, the dialog's subtitle, title, footer and Cancel; two paragraphs with
    bold and Polish letters stored as sanitized HTML and plain text; one change group; the tooltip; Undo and Redo with
    "Undone/Redone: Change definition of Sales"; "Edit definition…"; an empty save clears both. Anna (Modeler) writes one
    with Ctrl + Enter; Piotr (Reviewer) and Kasia (Reader) see the tooltip and no ⋯ menu; the archived "Bank X – Risk DWH"
    (a concept added as test data) has no menu for its owner and the tooltip without the hint. A stale save: Anna writes
    on a second page, Łukasz's save is refused with the usual message, his text stays in the editor, "Changed meanwhile
    to:" shows Anna's, Save is off, "Keep mine" saves his on the newest version.
  - `S43-02`: a definition with a paragraph, a list and a line break on one line, cut to 239 + "…" (240), Polish letters;
    a reader's tooltip without the hint; nothing on the canvas.
  - `S43-04` (`seed` "full"): "prospect" finds Customer, its result line one line; the drawer's "Definition" with both
    paragraphs and no "Description"; Markdown under "## Definition"; the gap "No definition" keeps Sales, not Customer.
  - One fix while writing them: S43-02 first read the tooltip right after the file showed the save; the file is written
    before the answer reaches the page (CLAUDE.md, slice 14b's note), so it now waits for the attribute.

### Checks

- `npm run lint`: clean. `npm run typecheck`: clean. `npm test`: 2,909 passed, 18 skipped (250 files, 2 skipped).
- `e2e/slice-43/` (5 tests): passed, S43-02 again on its own after the fix above.
- **Earlier specs touched, run as files on one server, nothing else running** (37 tests, all passed, unchanged): the rich
  text field (`S4A-04`, `S4A-05`, `S4A-11`, `S13-04`), the concept menu and the Model tab (`S1A-07`, `S1A-10`, `S1A-11`,
  `S2B-12`, `S10A-04`, `S15-06`, `S16-10`, `S21-05`), InfoCatalog's concept cases (`S41-02`).

**Step 2's checks in CI** (on `0c63982`): `check`, `migrations` (with the contract suite on Postgres) and `smoke` passed.

## Step 3: InfoDocumenter (2 December 2026)

### What was built

- **The content tree** (`src/domain/document/content.ts`): a list item may have `text`, paragraphs under it (each its
  runs, line breaks kept). The HTML draws them in `<div class="dcondef">` with one `<p>` each (`document-html.tsx`;
  `document-css.ts`: 9 pt, 5 mm in, as the prototype's `.dcondef`); Markdown writes them as continuation paragraphs
  indented two spaces under the item (`markdown.ts`), a line break as a hard break kept in the indent. A document without
  a concept definition draws and writes exactly as before.
- **The Overview** (`sections-model.ts`): each concept's item carries `conceptDefinitionParagraphs(description_text)`
  (`paragraphs`, K1 a: plain text, as an entity's definition); nothing for a concept without one.
- **The dictionary** (`builders.ts`): grouped by concept, the same paragraphs right after the concept's heading, before
  its figure and its entities; not grouped, nothing.
- **Model readiness** (`sections.ts`, `readiness.ts`, `labels.ts`, `section-options.tsx`): `conceptDefinitions` first in
  `READINESS_CHECKS`, label `rc_conDef` ("Concepts without a definition", "Koncepty bez definicji", "Konzepte ohne
  Definition"); the concepts that have entities in the document's scope (`byConcept`, both levels, the concepts' order)
  whose definition has no words (`wordsIn`); the list and the maximum as the other checks.
- **The read rule (K2 a):** the readiness options have `checksVersion: 2` (a default, never shown). `upgradeDocument`
  (`style.ts`, InfoDocumenter's row upgrade, run on every read on both adapters, never written back) reads a `ready`
  section without it with `conceptDefinitions` ticked where `entityDefinitions` is, and the marker; the editor and the
  pages both read that, so the check box and the document agree. The next save of the section's options stores the
  merged options with the marker and the person's choice. A recipe without the entity check gets the marker only.
  Defaults, new sections and every preset tick it.
- **Baselines:** nothing to change: a document from a baseline reads the concept rows its content holds.

### Tests

- **Unit, new:** `tests/document-concept-definition.test.ts` (9): the Overview's paragraphs in the tree, the HTML and
  Markdown, nothing for a concept without one, a line break; the dictionary's paragraphs after the heading and before the
  first entity, nothing ungrouped; the check first, its three labels, the concepts listed and counted (a definition of
  spaces counts as none, the scope narrows it, unticked it is gone); the read rule (an old recipe read ticked with the
  marker and the stored row untouched, a recipe without the entity check, idempotent; the untick saved through
  `updateDocument` stays; defaults and every preset with a readiness section, the sign-off from the demo baseline).
- **Changed, with reasons:**
  - `tests/document-sections-26.test.ts`: the labels' list starts with "Concepts without a definition"; the weak
    definitions' count is in row 3, not 2; German's first label is "Konzepte ohne Definition" (the entity check second).
  - `tests/document-markdown-bytes.test.ts`: the three "every section" hashes (they hold Model readiness, which gained
    its first row and the list of the demo's concepts, none with a definition there). Checked when changing them: the
    same three documents with the new check left out hash exactly as before. The demo's three documents and Performance
    test's dictionary are unchanged. The reason is in the file's header.
- **e2e, new:** `e2e/slice-43/S43-03.spec.ts` (4, `seed` "full"):
  - a live document (Overview, dictionary, readiness): Customer's two paragraphs under its line (one `.dcondef`, no bold)
    and under its heading in the dictionary, once; the readiness table's first row and its list (Sales, Product,
    Reference data; not Customer); Markdown with the indented paragraphs, the dictionary's paragraphs and the table row,
    the downloaded file equal to the dialog's text;
  - a recipe saved as slice 42 did (no new check, no marker): the pages show the check, the stored row is untouched, the
    check box is ticked; unticking saves the marker with the person's choice; reopened, it is unticked and the line gone;
  - the Polish and German labels;
  - a document from the demo baseline "Stage 1 sign-off": no definition in the Overview or the dictionary (it was taken
    before Customer's definition was written), and readiness lists Customer.

### Checks

- `npm run lint`: clean. `npm run typecheck`: clean. `npm test`: 2,918 passed, 18 skipped (251 files, 2 skipped).
- `e2e/slice-43/S43-03.spec.ts` (4 tests): passed (one pattern of mine fixed first: the page's text starts with the
  section's number).
- **Earlier specs touched, run as files on one server, nothing else running** (61 tests): the Overview, the dictionary,
  readiness, the editor's options, Markdown and baselines' documents (`S25-03`, `S25-04`, `S25-07`, `S26-01` to `S26-04`,
  `S26-07` to `S26-09`, `S27-04`, `S27-06`, `S28-05` to `S28-07`, `S34-01` to `S34-03`, `S36-01` to `S36-05`): 60 passed,
  unchanged. `S25-03`'s first test failed as the run's very first test: the editor's page did not show within 15 s on the
  fresh server (its route compiled cold). Run three times on its own, each with a fresh server: 3 passed in every round.
  Not this slice's.

## Step 4: the after checks (2 December 2026)

### ui:check

`npm run ui:check -- --label slice-43 --only concept-,catalog-drawer-concept` (its own server and file). The script's file
takes `addLatestDemoData` (Customer's definition) and one document of its own, "Concept definitions check", with Model
overview, Data dictionary and Model readiness at their defaults (`conceptDocument`). Eight new screens, at 1,280, 1,440
and 1,920 px light and dark and at 390 px light (the canvas screens from 1,001 px, as the left panel's others):

| Screen | What |
| --- | --- |
| `concept-menu-write`, `concept-menu-edit` | Sales' ⋯ menu with "Write a definition…", Customer's with "Edit definition…" |
| `concept-definition-dialog` | the dialog on Sales with two paragraphs typed, bold, a list and Polish letters |
| `concept-tooltip` | the Model tab with Customer's head hovered: the tooltip is the browser's own and no screenshot shows it; S43-02 checks its text |
| `concept-document-overview`, `-dict`, `-ready` | the check's document with its section selected: Customer's definition under its line and under its heading; readiness with "Concepts without a definition" |
| `catalog-drawer-concept` | Customer the concept in InfoCatalog's drawer: "Definition" with its two paragraphs |

**Result** (`.data/ui-check/slice-43-20261202-1537/report.md`): 0 overlaps, 0 spills, 0 words run together, 0 controls
past the edge, 0 cut texts in every view. **Small targets** are reported on `concept-tooltip` and the three document
screens; each is a control that was there before (the Model tab's two native check boxes and the notes' ✓ and ↺ on the
canvas; the editor's native check boxes, the new "Concepts without a definition" among them, drawn by the same list as its
neighbours). The existing screens report the same controls (`--only canvas-concept-menu,editor-section,canvas-entity`
at 1,440 light: `check-project-only`, `check-canvas-only`, `button-note-resolve`, `button-label-open`, `check-section-on`,
`check-figure-on`): not this slice's, and not changed here.

**Fixed** (seen in the screenshots, not a rule's finding): in the laid-out pages, a concept's name and its entities in
the Model overview ran together ("CustomerCustomer, …"). The markup has the two spaces between them since slice 26, but
Paged.js drops whitespace-only text between elements. The line is now laid out as the prototype's (`.dcon`: flex, wrap,
a 2 mm gap, baseline; `.dcondef` takes the full width under it), in CSS only (`document-css.ts`). `--only
concept-document-` again: 0 findings beyond the same small targets, 21 views (`slice-43-fix-20261202-1544`).

**The generated documents** (`npx tsx scripts/document-texts.ts slice-43` against `documents-before`): the CSS of all six
differs by the concept line's rules (the fix above and `.dcondef`); the HTML and Markdown of the three "every section"
documents by Model readiness's new first row (the table's banding below it shifts by one) and its list; the demo's three
documents' HTML and Markdown are unchanged.

### The full run

[Run 46906810569](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46906810569) on
`6f4dceb9fdee9887860306c37dc8c25779fe1164` (which contains `dev`'s head, `6258019`): 1,061 passed, 0 failed, 0 flaky, 16
skipped, 0 expected failures; 16 min 32 s from start to the merged report. `e2e/slice-43/` (9 tests) ran in part 12.
`S25-03` (step 3's cold-start failure) passed in all three of its tests. The heap peak is the dev server's.

| Part | Time | Heap peak |
| --- | --- | --- |
| 1 | 13:09 | 1,302 MB |
| 2 | 13:11 | 1,235 MB |
| 3 | 10:14 | 1,519 MB |
| 4 | 13:14 | 1,316 MB |
| 5 | 7:37 | 1,335 MB |
| 6 | 5:29 | 1,615 MB |
| 7 | 7:38 | 1,593 MB |
| 8 | 5:58 | 1,436 MB |
| 9 | 8:19 | **1,715 MB** |
| 10 | 9:19 | 1,210 MB |
| 11 | 4:42 | 1,282 MB |
| 12 | 8:11 | 1,355 MB |

The highest is part 9's 1,715 MB, under 1,900 MB: no recut. CI on the same commit: `check`, `migrations` and `smoke`
passed. After it only this file changes.

## Step 5: Łukasz's acceptance (2 December 2026)

### The acceptance on `npm run dev:pg` (Łukasz, 16:11 to 16:18, the demo accounts): passed, no notes

No migration (the slice has none). He checked:
- as Łukasz (Owner) in Retail Co – DWH: Customer's ⋯ menu with "Write a definition…", the dialog, a definition of two
  paragraphs with Polish letters, bold and a list; the tooltip on the concept's name with and without a definition;
  "Edit definition…", Undo and Redo; an empty save clearing Sales' definition;
- InfoCatalog: the concept's result line, the drawer's "Definition", a search by a word of the definition, Markdown, the
  gap "No definition";
- InfoDocumenter: a document's Overview (the concept's name and its entities apart), the data dictionary, Model
  readiness with "Concepts without a definition", unticking it kept after reopening, a document from the baseline
  without the definition, Markdown, the Polish label;
- Anna (Modeler) writing one; a Reader and an archived workspace without the menu item, the tooltip shown.

## Step 6: the closing (2 December 2026)

### The docs

- `docs/decisions.md`: **D-95** (new) with its two notes (the calls Łukasz made; Claude's technical calls, for his
  approval); notes on D-42, D-46 (the concept menu; D-47's delete stays last), D-66 (the shared dialog), D-81 (Model
  readiness and the Overview), D-91 (InfoCatalog's concept definition) and D-94 (slices 44 and 45).
- `CLAUDE.md`: slice 43 in "What this is"; "A concept's definition" under the modules' extension points (the command,
  the shared dialog, the tree's list item text, the readiness marker and the rule for a later check, the demo step);
  slice 43's fixtures and helpers under Testing.
- `docs/data-model-v2.md`: `concept.description_html` and `description_text` written since slice 43; the owner and
  steward columns come with slice 44.
- `docs/inventory-prototype-vs-app.md`: the concept's definition **done** (slice 43) with the deliberate differences;
  InfoCatalog's owners, stewards and completeness in slices 44 and 45.
- `docs/ideas.md`: the idea from PR 115 marked done in slice 43; four ideas it left (a concept panel on the right, the
  concept in baselines' comparison, a tooltip on concept frames, rich text for every definition in documents).
- `README.md`: slice 43's paragraph and its acceptance link.
- `docs/known-limitations.md`: no change (nothing the slice leaves needs one).

### The full run

Run 46906810569 (step 4, on `6f4dceb9fdee9887860306c37dc8c25779fe1164`, which contains `dev`'s head) still counts for the
final commit: every commit after it changes Markdown files only (`docs/`, `CLAUDE.md`, `README.md`), as CLAUDE.md's
"Test runs" allows; `git diff --stat 6f4dceb..HEAD` lists only those files.
