# Slice 46 – KB small items

Status: **proposed** (5 December 2026); **acceptance criteria accepted by Łukasz on 5 December 2026**. Six small items
from Łukasz's work on KB's model (3 to 5 December 2026), in the manner of slice 21's small items (D-76). **Light path**
(CLAUDE.md, "The slice cycle", 2) as an assumption: no data model change, no local file format, no migration; the
dictionary's new option is read with its default as every option added later (D-81; slice 27's F8: no file format).
Step 1 confirms the path: if B2 changes shared tokens in `src/app/globals.css` and that counts as shared infrastructure
by "Test runs"' list, the full path. Branch `slice/46-kb-small-items`, from `dev`. PRD file:
`docs/prd/slice-46-kb-small-items.md`; step 1 writes `docs/prd/slice-46-acceptance.md`. Test regime: CLAUDE.md,
"Testing". **The slice number is an assumption** (slice 45 is planned for InfoCatalog's completeness; step 1 confirms the
next free number).

**Files in Łukasz's Downloads folder** (The slice cycle, 3): this PRD and `ideas-to-append.md` (the entries collected
outside the repository since 3 December; SHA-256s given in the prompt). **No prototype change** (assumption: every item
follows a pattern the app already has; the dictionary's Alias column is the only candidate for a prototype change, and
Łukasz chose to go without one).

Written from Łukasz's notes of 3 to 5 December 2026 (`ideas-to-append.md`, "Łukasz's notes from working on KB" and
"Aliases in the data dictionary"), decisions D-56, D-64, D-80, D-81, slice 37's PRD and S37-01, and the prototype;
**without reading the code**. Facts and assumptions are marked; every assumption is checked in step 1.

## 1. Why

Łukasz builds KB's model by hand every day. Six things cost him time or trust: aliases he collected cannot reach the
dictionary; a delete's confirmation he cannot read; panels that are not white; navigation that flashes and selects text;
an alias switch that lags; and a change to resolve that stays open after he answered it. None needs a data model change.

Decisions taken before this PRD (Łukasz, 3 to 5 December 2026):
- **D1 option A** (3 December): an Alias field and an Alias column in the data dictionary, optional like the others.
- **D1's preset** (5 December): on in "Data dictionary for the business"; off in existing recipes.
- **B2** (5 December): the side panels white, as slice 37 decided; today they are light grey.
- **B3** (5 December): what bothers him is the fluency of moving around, and text that gets highlighted as if selected
  for copying.
- **B1** (5 December): the names do change, but now and then with a lag.
- **B6** (5 December): still open after a reload; Claude Code checks it.
- **Claude Code's own proposals** (5 December): Łukasz asks for them in step 1 (section 7, Q8).
- **The acceptance criteria S46-01 to S46-07** (5 December): accepted as written in section 6.

## 2. What to build

### D1 – Aliases in the data dictionary

Aliases (D-64) are on entities and attributes, shown on the canvas and found by the search; D-80 prints names only.

- **An entity field "Alias"** among the dictionary's fields above each entity's table (today Stereotype, Definition,
  Mapping coverage, Requirements, Relationships): printed as a line with its label, near the entity's name (*assumption:
  right under the heading, before the stereotype line*); nothing printed when the entity has no alias.
- **An attribute column "Alias"** among the attribute columns (today Attribute, Type, Keys, Nullable, Personal data,
  Definition, Mapped from, Calculation, Requirements), right after Attribute (*assumption*); an empty cell when the
  attribute has none.
- **In all three dictionary layouts** (slice 26: definitions under the row, after the table or as a column) and for the
  dimensional entities the dictionary shows through InfoCube's contribution (facts, dimensions and their attributes have
  aliases too).
- **Defaults:** off in every stored recipe (read with the default, no file format); **on, both, in the preset "Data
  dictionary for the business"**; off in the other presets.
- **The option's hint** (slice 28's hints for an option ticked while nothing in the document uses it): when Alias is on
  and no entity or attribute in the document's scope has an alias, the hint says so (*assumption: "No entity or
  attribute in this document has an alias."*).
- **Labels:** "Alias" in English, Polish and German (*assumption: the same word in all three; German to Łukasz's
  review with the other German words*).
- **Markdown** (slice 34) prints the same: the renderer reads the same tree, so the field and the column come with it
  (*assumption*, step 1 checks).
- **Not in D1:** aliases in entity headings, the source-to-target mapping and figures (option B, later).

### B4 – A delete's second click that can be read

Deleting an attribute of a dimension in its panel showed the armed button (the second click, which names what goes
with the attribute: its measure, its key link, InfoCube's rows, mappings, copies; `armedDeleteText`, *fact from
CLAUDE.md's note on slice 10c*) so wide that its text could not be read.

- The armed state's text is readable at the panel's narrowest width: **the explanation above the button, wrapping, and
  the button with a short label** (*assumption: "Delete"; the text says what goes*), or the button's own text wrapping.
  Step 1 proposes one, the same for every panel that uses the two-click delete (InfoMapper's and InfoCube's).
- Checked with the longest text the app can build (an attribute with a measure, a key link, mappings and copies) at the
  details panel's minimum width.

### B2 – White side panels

Slice 37's PRD (accepted 26 November 2026): "**side panels white; only the canvas grey**", and S37-01: "white pages and
panels, only the canvas light grey". **Łukasz, 5 December: the panels are light grey.** The design system has two near
tokens (slice 37's appendix A): `surface` `#ffffff` / `#1f262f` (dark) and `panel` `#f6f7f9` / `#181e25`. *Assumption:*
the side panels still use `--im-panel` (or a class on `bg-im-panel`), either left from before slice 37 or brought back
since.

- Step 1 lists **which panels are not white** (the left panel's tabs and tree, the details panel, its sections and
  folds, InfoDocumenter's editor panels, InfoCube's sections), with the token or class each uses, in light and dark,
  and says whether slice 37 changed them and something brought them back (with the commit), or slice 37 left them.
- The fix: every side panel's background on `--im-surface`, light and dark; the canvas stays on `--im-canvas`; what
  still uses `--im-panel` afterwards is listed with its reason (e.g. a hover, a nested fold). Before and after
  screenshots (`npm run ui:check`, 1,280, 1,440 and 1,920 px, light and dark).

### B3 – Smooth navigation: no flash, no stray text selection

Łukasz: moving between items and windows the details panel seems to show and go for a moment; and text gets
highlighted as if selected for copying.

- **Step 1 reproduces** on the demo (never KB): which moves flash (a click on a card, a row, a line, a tab; Back and
  Forward; switching canvases or projects; a click while a save is on its way) and which text gets selected (after a
  double click, a drag across a panel, Shift+click on the canvas). For the flash, whether the panel's content changes
  twice (the late-selection rules in `known-limitations.md`), the panel mounts again, or a fresh page's data replaces it.
- **The fix, by what step 1 finds:** the panel does not show an intermediate state on a single move; and text that is
  not meant to be copied is not selectable: panel labels, headings, section titles, list rows that act as buttons, the
  canvas's cards (*assumption: as the canvas already does*). Field values, definitions, names in read-only fields and
  any text a person may copy stay selectable (slice 16 keeps the browser's menu on text fields and selected text).
- A test per move found in step 1 that fails without the fix (as the late-selection fixes did).

### B1 – The alias switch without a lag

Łukasz: after "Show aliases" (D-64) the names change, but now and then with a noticeable lag.

- **Step 1 measures** on the "Performance test" workspace (or a canvas of KB's largest canvas's size: step 1 reads its
  counts from a copy of KB's backup, counts only, CLAUDE.md): from the click on each check box (entity names, attribute
  names) to the screen, with and without card exceptions, at 100 % and 30 % zoom; and where the time goes (the write's
  round trip, the fresh page, the canvas's commits). *Assumption to check:* the switch is a write (`setCanvasNames`,
  one undo step) and the cards change only after its answer, or change again with the fresh page, as "Show all" did
  (`ideas.md`, "No fresh page after 'Show all' when only cards change").
- **The fix only when the cause is in the switch itself** (e.g. the names shown at once and the write's answer not
  drawing them again); otherwise the figures are reported and nothing changes. No bar unless Łukasz approves one in step
  1 (CLAUDE.md, "When to measure").

### B6 – A new column's change settles when the column is mapped

After GEDA's re-import, `CODE.KAT_ID` raised "New column to decide". Łukasz then added it as a second input to the
existing mappings of several code entities' keys (dropping the column on an attribute's row and choosing D-48's "add to
this mapping"), as their rules filter on it. **After a reload the change is still open**; its card reads "New column to
decide · GEDA.CODE.KAT_ID · 2026-12-03 · New in the source, number(8). · On GEDA_PDM2LDM, GEDA_PDM" (it listed a third,
untitled canvas on 4 December).

- D-56: a change settles itself when its question is answered elsewhere, with a resolution that says so. Mapping the
  column answers "new column to decide".
- **Step 1 finds why it stays open:** which commands settle a "new column" change (a new mapping only, or also an input
  added to an existing one, a column dropped on a mapped row, the mapping panel's added input, a header drop), and which
  actions the change card offers to a person whose column is already mapped.
- **The fix:** a column that becomes an input of any mapping, by any path, settles its open "new column" change with
  the resolution "mapped" (*assumption: D-56's existing wording for a mapped column*), in the same change group; undo
  brings the change back. **Changes already open** whose column is mapped (KB's `CODE.KAT_ID`): step 1 proposes how they
  settle, as Łukasz's KB is written only in his own acceptance: either settled when read (no write), or an action on the
  card for a mapped column ("Already mapped: settle"), one undo step.

## 3. Data model

**None.** No migration, no local file format, no new table or column. The dictionary's options live in the recipe's
JSON (AD-18's fourth place) and are read with their defaults. B6 may write a change's resolution as D-56 already does.

## 4. Sources

- Decisions: D-47, D-48, D-56, D-63, D-64, D-75, D-76, D-80, D-81 (and slice 28's hints, D-83), AD-18, AD-24; slice 37's
  PRD (section 2, "White pages"; appendix A's tokens), S37-01 and DS1.2.
- `ideas.md`: "The layer switch at 30 %" (slice 11), "No fresh page after 'Show all' when only cards change" (slice 6a);
  the late-selection fixes in `known-limitations.md`.
- `ideas-to-append.md` from Łukasz's Downloads: the notes this slice builds and the rest, for the closing.

## 5. Steps

Stop after each step; wait for Łukasz.

1. **Reconnaissance and check.** Copy this PRD and `ideas-to-append.md` from Downloads into the repository (the PRD into
   `docs/prd/`, `ideas-to-append.md` into `docs/prd/slice-46-ideas-to-append.md` until the closing) and check both with
   `cmp` and SHA-256 (stop if either differs). Answer Q1–Q8 in `slice-46-acceptance.md`: facts with file and line, where
   the PRD is wrong or costs more, a proposal for each item; B3's reproduction and B1's measurement on the demo and the
   "Performance test" workspace (never KB; KB's counts only from a copy of a backup); B2's panels and their history;
   B6's cause; **your own proposals (Q8)**; the plan for step 2; the path confirmed. No application code.
2. **Build, check and close.** The six items (and any proposal Łukasz accepted in his answers to step 1), unit and e2e
   specs (a spec per item; B3's and B6's fail without the fix), `npm run ui:check` (B2, B4, D1's editor options),
   lint, typecheck, `npm test`, the full run; the docs and decisions quoted in full (section 8); the manual acceptance
   steps; `ideas-to-append.md`'s entries appended to `docs/ideas.md`, those built here marked done. **Stop** for
   Łukasz's acceptance. Merge into `dev` and tag only on his command.

## 6. Acceptance criteria

Łukasz's criteria (accepted 5 December 2026).

| ID | Criterion |
| --- | --- |
| S46-01 | **Aliases in the dictionary.** The Data dictionary section has an "Alias" field among the entity fields and an "Alias" column among the attribute columns, each turned on and off like the others; in all three layouts, for logical and dimensional entities, in the preview, the PDF and the Markdown. An empty alias prints nothing. Both are on in "Data dictionary for the business", off in the other presets and in every document made before. Ticked while nothing in the document has an alias, the option shows a hint. Labels in English, Polish and German. |
| S46-02 | **A delete's second click can be read.** In every panel with the two-click delete, the armed state's whole text can be read at the panel's narrowest width, also for an attribute with a measure, a key link, mappings and copies; nothing is cut or overlaps (`ui:check`). |
| S46-03 | **White side panels.** Every side panel of InfoMapper, InfoCube and InfoDocumenter has the white surface of S37-01 in light mode and its counterpart in dark mode; only the canvas is light grey. Before and after screenshots at 1,280, 1,440 and 1,920 px, light and dark. |
| S46-04 | **Smooth navigation.** For every move step 1 found, the details panel goes from the old item to the new one without an intermediate state; labels, headings, section titles, buttons and list rows that act as buttons are not selected by a double click or a drag; field values, definitions and names in read-only fields can still be selected and copied. |
| S46-05 | **The alias switch.** Step 1's figures for the switch (both check boxes, with and without exceptions, at 100 % and 30 %) are reported; when the cause is in the switch, the names change on the screen without waiting for the server, and the figures after the fix are reported against those before. |
| S46-06 | **A mapped new column settles its change.** Adding a column as an input of any mapping, by any path, settles its open "new column to decide" with D-56's resolution, in the same undo step; undo brings it back. A change already open whose column is mapped settles as step 1 proposed and Łukasz accepted. KB's `CODE.KAT_ID` is settled in Łukasz's acceptance. |
| S46-07 | **Nothing breaks.** No data model change; every earlier e2e test passes unchanged or is listed with its reason; CI and the full run before the merge, with the highest heap peak; Claude Code's proposals built only as Łukasz accepted them. |

**Manual acceptance** (Łukasz, step 2, on `dev:pg` with the demo accounts, then on KB as he decides): a dictionary from
"Data dictionary for the business" with aliases in the preview, the PDF and the Markdown, an older document without
them until ticked, the hint on a document without aliases; deleting a dimension's attribute with a measure and a key
link at the narrowest panel; the panels white, light and dark; moving between cards, rows, lines, tabs and canvases
without a flash, a double click on a panel label selecting nothing, a definition still copyable; the alias switch on a
large canvas; on KB, `CODE.KAT_ID`'s change settled.

## 7. Questions for step 1

- **Q1. D1's options.** Where the dictionary's fields and columns are declared (sections, presets, the option checks,
  the three layouts, InfoCube's contribution, the Markdown renderer); the field's place and the column's; the defaults
  for stored recipes; the hint's text; the labels; the earlier specs and fixtures that count the dictionary's options or
  columns.
- **Q2. B4's layout.** Every panel with the two-click delete (InfoMapper's attribute, entity, relationship, mapping and
  others; InfoCube's), the armed texts and their longest form, the panel's minimum width; one layout for all.
- **Q3. B2's panels.** Which panels are not white and why (token or class, light and dark), whether slice 37 changed
  them and what brought them back (the commit), or slice 37 left them; the fix; what keeps `--im-panel` and why; the
  screenshots.
- **Q4. B3's reproduction.** The moves that flash and their cause (with a trace or commit counts); the text that gets
  selected and how; the fix's rule for what may be selected; the tests.
- **Q5. B1's measurement.** The figures, where the time goes, whether the cause is in the switch, the proposed fix and
  its risk (the canvas's commit rules, AD-24; undo's step).
- **Q6. B6's cause.** The settle rules for "new column" and every path that adds a mapping input; the resolution's
  wording; what the card offers for a mapped column; how an already-open change settles (on read or by an action).
- **Q7. Risks.** The full run's part for `e2e/slice-46/`; earlier specs that assume today's panel colours, delete text
  or selection behaviour; anything that changes the light path.
- **Q8. Your proposals.** From what you read in the code, `docs/ideas.md`, `known-limitations.md` and
  `ideas-to-append.md`: **up to three items of the same size** that would help Łukasz's daily modelling on KB, each with
  why, its cost and its risk. Candidates Łukasz has already noted (choose among them or propose others): the Delete key
  removing a selected card from the canvas (note 9); placing a mapped entity's card from an attribute's, column's or
  mapping's panel (note 10); the Markdown button's 206 ms (note 11, measured in a production build); keeping an old
  source comment as a note on re-import. Nothing from Q8 is built unless Łukasz accepts it in his answers to step 1.

## 8. Decisions (proposals) and docs

Quoted in full at the closing for Łukasz's approval; proposals for step 1 to correct.

- **D-xx (new, the next free number): KB small items** (slice 46), as D-76 for slice 21: the dictionary's Alias field
  and column with their defaults and hint; the two-click delete's readable armed state; white side panels; navigation
  without an intermediate panel and with selection limited to copyable text; the alias switch (if changed); a mapped new
  column settling its change; any accepted proposal.
- **Notes:** D-64 (aliases now also in the data dictionary), D-80 and D-81 (the dictionary's new field and column, the
  preset), D-56 (a new column settles when it becomes an input by any path; already-open changes), S37-01 (the side
  panels on `surface`, as it decided), D-47 (the armed text's layout) if it describes it.
- Docs: `decisions.md`, `ideas.md` (the entries of `ideas-to-append.md` appended; built ones marked done),
  `inventory-prototype-vs-app.md` (the dictionary's Alias, which the prototype lacks), `known-limitations.md`, README
  if needed.

## 9. Left for later

Aliases in entity headings, the source-to-target mapping and figures (option B); everything else in
`ideas-to-append.md` not chosen in Q8: technical attributes generated by the load, foreign keys that follow their
original's name, definition and alias, copying cards to another canvas, a Markdown model import, the source import's
hints and suggestions, physical conventions, load type, the generator.
