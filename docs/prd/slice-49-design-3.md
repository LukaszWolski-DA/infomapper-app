# Slice 49 – Design 3: drop-downs, panels, trees, homes, Back in the panel, the bus matrix

Status: **proposed** (9 December 2026); **prototype iteration 16 and the acceptance criteria AC-1 to AC-7 accepted by
Łukasz on 9 December 2026**. From Łukasz's look-and-feel notes LF-1 to LF-29 (`claude/look-and-feel-notes.md`, not in the
repository: this PRD quotes what it needs). **The path is an assumption: full, without a migration** (CLAUDE.md, "The
slice cycle"): shared components change across the whole app, no data model change. Branch `slice/49-design-3`, from
`dev`. PRD file: `docs/prd/slice-49-design-3.md`; step 1 writes `docs/prd/slice-49-acceptance.md`. Test regime: CLAUDE.md,
"Testing". **The slice number is an assumption** (the next free number after 48; step 1 confirms it).

**Order (Łukasz, 9 December 2026, 17:59: "Help 1 pójdzie po re-design"):** this slice is built first, from `dev` at
`b749cca` or later. Help 1's content rework (richer topics, an own "Open in example" place per topic, the example's
additions, then the tag `slice-48`) follows after this slice's merge and is written for the new look.

**Files in Łukasz's Downloads folder** (The slice cycle, 3): this PRD and the prototype
`infomapper-infocatalog-prototype.html`, iteration 16, SHA-256
`14bfecae374a073c9a83ed8d65314776a2d37cab3f9d3eb86eb719107b0669fa`. Its look is in a layer switched in the top bar
(**Design: Before · After**); "After" is this slice. The layer's code is at the end of the file, in three blocks marked
"Design 3" (iteration 14: left panel, panels, drop-downs, fold arrows; iteration 15: the homes and the drop-down sweep;
iteration 16: Back in the panel, the bus matrix, the Baselines "?"). SHA-256 of this PRD: given in the prompt.

Written with a read of `dev` at `b749cca` for the facts below (marked *fact*); everything else is checked in step 1.

## 1. Why

Łukasz works in KB every day. His notes of 8 and 9 December: drop-downs drawn by the operating system, panels whose
fields are too tall and whose sections do not stand out, a concept's head smaller than its entities and entities indented
left of their concept, tabs hidden without a sign, tiny fold arrows, two paths at the top, Settings in uneven columns, the
canvases 800 px down the project home under 15 tall check cards, a bus matrix that is unreadable with many dimensions, and
no quick way back to the previously selected object. Slices 37 and 38 built the design system's tokens and components;
this slice applies them consistently and adds the few components missing.

### Decisions taken before this PRD (Łukasz, 8–9 December 2026)

- **Drop-downs:** the design system's own list with a description per option (PoC option 3), a search field in long lists
  (from 10 options), and a segmented control instead of a drop-down for a choice of 2–4 ("2-4 opcje – segmenty +
  wyszukiwanie w długich listach").
- **Segments only for a fixed choice** of 2–4 (language, kind, mode); a list of things that grows (organizations,
  baselines, projects, people) stays a drop-down however short it is today.
- **The font files stay** (IBM's own IBM Plex Sans, self-hosted); the type hierarchy becomes the rule (section 2,
  "Panels").
- **Tree fold arrows:** the recommended option of the PoC (16 px arrow, one toggle for all groups, Alt+click).
- **Left panel's tabs:** "More ▾" (one row; the rest in a menu).
- **Workspace home:** Archive stays on the Overview; Organization access stays in People.
- **InfoDocumenter** keeps its layout; only its controls follow the drop-down rule (Łukasz: "A w documentation?").
- **Back in the panel** switches canvas when the previous object is on another one; **the browser keeps the history**
  ("wolę aby takie rzeczy trzymała przeglądarka").
- **Scope** includes the bus matrix and the Baselines "?".

## 2. What to build

The prototype's "After" is the reference for every item; where this section and the prototype differ, this section
wins and step 1 reports the difference.

### Drop-downs (AC-1; LF-14, LF-18)

- *Fact:* every drop-down is the shared `Select` (`src/ui/components/select.tsx`), a styled native `<select>`: 46 uses in
  28 files; no raw `<select>` outside it. The open list is drawn by the operating system. e2e specs choose with
  `selectOption`: 105 calls in 60 spec files. `radix-ui` is a dependency; the picker of slice 17
  (`src/ui/pick-popover.tsx`) already has a searchable list.
- **One component** replaces the native list everywhere `Select` is used, with the same props where possible:
  - the design system's list: popover, radius 12, shadow, hover, ✓ on the chosen option, 28 px in panels and 32 px on
    pages (the trigger), opened below or above as space allows;
  - an optional one-line **description** per option (stereotypes from the conventions, roles from "What each role can
    do", data types), and an optional colour dot (concepts);
  - **search** from 10 options, filtering and highlighting; groups (e.g. source columns by table);
  - keyboard: ↑ ↓, Home/End, Enter, Esc, Tab, typing a letter jumps (without search); a screen reader announces it as a
    list box (Radix or the picker's pattern, step 1 proposes);
  - choosing fires the same change as today, so every caller's write, undo and rights check stay as they are.
- **Segments for fixed choices of 2–4:** the shared `Segmented` (`src/ui/components/segmented.tsx`). At least the
  workspace's and the document's **documentation language** (English, Polski, Deutsch). Step 1 lists every `Select` and
  marks which are fixed choices of 2–4 (segments), which are growing lists (drop-down), with a short reason each.
- **The rule in code (Claude's technical decision, AD-47 proposal):** a lint rule fails the build when a native `<select>`
  is written outside the shared component, so no screen falls back to the browser's list again.
- **Tests:** one e2e helper (e.g. `chooseOption(page, field, label)`) replaces every `selectOption` call; step 1 proposes
  its shape and how a spec finds a field (by its label, as today).

### Details panels (AC-2; LF-6 to LF-9, LF-11, LF-12, LF-15)

- **Title:** every details panel has the kind line (12 px grey, e.g. "Entity · Object") and then the object's name as a
  title, 15 px semibold black, one size in every panel; mono for technical names (tables, columns). *Fact:* the
  relationship panel has a 16 px title, the source panels a 15 px mono title; entity, attribute and frame have none (their
  name is only in the Name field, which stays).
- **Density:** fields and drop-downs in panels 28 px with 12.5 px text (the design system's panel size); pages keep 32 px.
  *Fact:* panel fields use size `md` (32 px) today.
- **Sections:** a `Fold` title 13 px semibold black, a hairline above, the count as a chip. *Fact:* 12 px semibold
  `ink-2` today (`src/app/_panels/fields.tsx`).
- **Hints and descriptions** under fields: 12 px grey, the panel's full width. *Fact:* the stereotype's description sits
  in the left half of a two-column grid (`entity-panel.tsx`).
- **Segmented controls in a panel** fill its width, buttons shared equally (e.g. a frame's "Stands for").
- **The type hierarchy** (decided 8 December), for every screen this slice touches:

| Element | Size | Weight | Colour |
| --- | --- | --- | --- |
| A panel's or page's title | 15 px | 600 | `ink` |
| A section's heading | 13 px | 600 | `ink` |
| A field's label | 12 px | 500 | `ink-2` |
| A value, a row's name | 12.5–13 px | 400 (500 for a chosen or key item) | `ink` |
| A description, a hint, a count, a kind line | 12 px | 400 | `ink-3` |

  No text under 12 px. *Fact:* many places use 11.5 px or 11 px today; step 1 counts them.

### Left panel: tabs and trees (AC-3; LF-1 to LF-5, LF-16)

- **Tabs** (Model, Sources, Requirements, Cube): fill the panel's width in one row; when they do not fit, the last ones go
  into "More ▾" and the chosen tab always stays in the row. *Fact:* natural width, sideways scroll with a hidden scroll
  bar (slice 37, F8); the fade works only below a 600 px window.
- **Trees** (Model, Sources, Requirements, Cube): a group head 13 px semibold black with its colour square; children
  indented 16 px from it. *Fact:* the concept's dot sits 18 px from the edge, an entity's 14 px (entities 4 px left of
  their concept).
- **Counts** next to heads as chips (the design system's `Chip`).
- **Fold arrows:** 16 px in a 20 px square, darker on hover. **One** toggle beside "Only on this canvas" folds all
  groups and becomes "Open all groups" once all are folded (a box with − or +). Alt+click on a head folds or opens every
  group; the head's tooltip says so. *Fact:* today a 10 px arrow and two buttons (collapse all, expand all).

### Workspace and project homes (AC-4; LF-17, LF-19, LF-21 to LF-24, LF-26 to LF-29)

- **One path** (`src/app/_components/breadcrumbs.tsx`, `top-bar.tsx`): the top bar's path ends where you are; on the
  workspace home it ends at the workspace (no project). The second row keeps Back and Forward only. *Fact:* on the
  workspace home the top path names the last project opened.
- **Section headings** on both homes 13 px semibold black.
- **Project thumbnails:** each project draws the first canvas no other project shares (falls back to its first canvas).
- **Other workspaces:** list rows, the mark as a chip right after the name.
- **Settings in one column** (at most 760 px): General; Modules (InfoCube and InfoDocumenter side by side); Methodology
  (Data Vault 2.0 mode); Process (four-eyes, statuses); Model conventions (one line and the way to its tab). Every
  setting, "?" and rights check as today.
- **People:** the invite's e-mail field about 360 px.
- **Metadata conventions:** a definition is a one-line field that grows with its text.
- **Project home:** Canvases first in the left column under the stats; "+ New canvas" and "Add from another project" as
  small buttons beside the heading (no big empty tile); Model checks and Model consistency as a compact list, one line
  per check (severity, name, count), High open, the rest opened by a click, what is open kept for the browser session
  (*assumption:* session storage; step 1 proposes); canvas tabs' counts as chips.

### Back in the details panel (AC-5; LF-10)

- ‹ and › at the right of the panel's header; ‹ goes to the previously selected object, › forward again; greyed when
  there is nowhere to go.
- The history: what is selected (entity, attribute, mapping, relationship, requirement, frame, source table and column,
  InfoCube objects), at most 50 steps; a new selection after going back drops the forward steps; the same object again,
  or seen on another canvas, is no new step; deleted objects skipped.
- On another canvas (or another project's canvas): ‹ switches to it, selects the object and centres it (slice 47's
  show, D-98).
- The tooltip names the target: "Back to {name}" and " (on {canvas})" when it is elsewhere.
- **The browser keeps it** (its local storage), per workspace and per signed-in person; it survives a reload; never sent
  to the server.
- **Separate from Back and Forward above the canvas** (`history-nav.tsx`, D-38, slice 47), which keep stepping through
  jumps; neither changes the other.

### The bus matrix (AC-6; LF-13)

- *Fact:* `src/modules/infocube/app/bus-matrix-dialog.tsx`, a dialog at most 960 px wide, the table at most 60 % of the
  screen's height, dimension names horizontal up to 160 px each.
- **The whole screen** (an overlay like the help page, or a route; step 1 proposes) with "← Back" and Esc back to where
  you were.
- **Dimension heads upright**, columns about 32 px, each with its SCD type, the full name in a tooltip; facts as rows with
  their grain; the facts' column sticky on the left, the heads sticky on top.
- **"Used by"** under each column: the number of facts, "conformed" when more than one, "unused" in warning colour.
- **Crosshair:** hovering a cell tints its row and column, the cell darker.
- Clicks as today (a name selects the entity, a cell the relationship). About 30 dimensions fit 1,440 px.

### Small items, help and what stays (AC-7; LF-25)

- **The Baselines tab's "?"** 16 px, 4 px after "Baselines (n)".
- **Help goes with development:** topics whose text or figure shows something this slice changes are updated in the same
  PR (at least Panels, Search/Back and Forward with the panel's ‹ ›, InfoCube with the bus matrix); every "?" stays at its
  label; the help test passes. Step 1 lists the topics and figures affected. Only what this slice makes wrong is
  updated; the content rework of the 22 topics is not part of this slice (it follows it).
- **Unchanged:** no data model change, no migration, KB's data untouched; no interface wording renamed; documents
  generated by InfoDocumenter identical (only the editor's controls change).
- `npm run ui:check` (or its equivalent) over the changed screens at 1,280, 1,440 and 1,920 px, light and dark: no
  overlap, no cut text, no click target under 24 px.

### Not in this slice

The panels' show/hide icon (an idea, `claude/panel-toggle-poc.html`, not asked by Łukasz); a "?" sheet of shortcuts; the
look of disabled controls; the phone; the bus matrix's filter and export (later); InfoCatalog's and InfoDocumenter's own
layouts.

## 3. Data model

**None.** No migration, no local file format change. The panel's Back history and the open check groups live in the
browser only.

## 4. Sources

- `claude/look-and-feel-notes.md` (LF-1 to LF-29, the PoCs, the decisions), prototype iteration 16 (quoted above).
- Design system: "InfoLabs Design System" (tokens, components); slices 37 (tokens, components) and 38 (layout).
- Decisions: D-38 (history places), D-98 (Show on canvas), D-100 and D-101 (help and help goes with development).
- PoCs: `claude/dropdown-poc.html`, `claude/tree-collapse-poc.html`, `claude/font-comparison.html` (not in the repository;
  the prototype carries what they decided).

## 5. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. A first proposal of the split (step 1 corrects it):

1. **Reconnaissance and check.** Copy this PRD and the prototype from Downloads into the repository (the PRD into
   `docs/prd/`, the prototype into `docs/prd/slice-49-prototype.html` until the closing) and check both with `cmp` and
   SHA-256 (stop if either differs). Answer Q1–Q11 in `slice-49-acceptance.md`: facts with file and line, where the PRD
   is wrong or costs more, a proposal for each item, the build split confirmed, the path confirmed. Screens on the demo,
   never KB. No application code.
2. **The drop-down** (AC-1): the component, segments for the fixed choices, the lint rule, the e2e helper replacing every
   `selectOption`; full run.
3. **Panels** (AC-2): titles, density, sections, hints, segments' width, the type hierarchy in the panels.
4. **Left panel** (AC-3): tabs with "More ▾", the four trees, counts, fold arrows.
5. **Homes** (AC-4): the path, thumbnails, other workspaces, Settings, People, conventions, the project home.
6. **Back in the panel** (AC-5).
7. **The bus matrix** (AC-6).
8. **Closing** (AC-7): the Baselines "?", help topics and figures, the type hierarchy's sweep (no text under 12 px on the
   touched screens), `ui:check`, lint, typecheck, `npm test`, the full run; the docs and decisions quoted in full
   (section 8); the manual acceptance steps. **Stop** for Łukasz's acceptance on the deployed `dev`, on KB. Merge into
   `dev` and tag only on his command.

## 6. Acceptance criteria

Łukasz's criteria (agreed 9 December 2026, `claude/design-3-criteria.md`), and S49-08 as in every slice.

| ID | Criterion |
| --- | --- |
| S49-01 (AC-1) | **Drop-downs.** Every drop-down opens the design system's list, never the browser's: panels, workspace tabs (incl. Documentation and the document editor), dialogs, InfoCube, InfoCatalog. A definition under each option that has one (stereotypes, roles, data types). Search from 10 options. ↑ ↓ Enter Esc and typing. A fixed choice of 2–4 (e.g. documentation language) as segments; growing lists stay drop-downs. Choosing writes as before; undo where it worked. A lint rule fails the build on a native `<select>` outside the shared component. |
| S49-02 (AC-2) | **Details panels.** Kind line and the object's name as a title (15 px, semibold, black; mono for tables and columns) in every panel; fields 28 px with 12.5 px text; section heads 13 px semibold black with a hairline and a count chip; hints 12 px grey at full width; segments in a panel fill its width; the type hierarchy, no text under 12 px. |
| S49-03 (AC-3) | **Left panel.** Tabs fill the width in one row, the rest in "More ▾", the chosen tab always visible. In every tree: heads 13 px semibold black with the colour square, children indented 16 px, counts as chips, 16 px fold arrows; one toggle folds all and becomes "Open all groups"; Alt+click folds or opens every group, said in the tooltip. |
| S49-04 (AC-4) | **Homes.** One path (on the workspace home without a project); headings 13 px black; own thumbnails; other workspaces as rows with a chip; Settings in one column in the agreed order; Archive on the Overview and Organization access in People unchanged; invite e-mail ≈ 360 px; conventions' definitions one line that grows; project home: Canvases first with small add buttons, checks as a compact list (High open, open groups kept for the session), canvas tabs' counts as chips. |
| S49-05 (AC-5) | **Back in the panel.** ‹ › in the panel's header; history of selected objects (≤ 50) across canvases and projects; ‹ switches canvas, selects and centres; the tooltip names the target and its canvas; no step for the same object; deleted objects skipped; independent of Back above the canvas; kept by the browser per workspace and person, surviving a reload, never sent to the server. |
| S49-06 (AC-6) | **Bus matrix.** Whole screen, ← Back and Esc; dimension heads upright (≈ 32 px) with their SCD type, full name in a tooltip; facts with grain as rows; sticky facts' column and heads; "Used by" with conformed and unused; crosshair on hover; clicks as today; about 30 dimensions fit 1,440 px. |
| S49-07 (AC-7) | **Help, small items, unchanged.** The Baselines "?" 16 px, 4 px after its tab; help topics and figures updated where this slice changes them, the help test passes; light and dark at 1,280/1,440/1,920 px without overlap, cut text or click targets under 24 px; no data model change or migration; no wording renamed; InfoDocumenter's documents identical. |
| S49-08 | **Nothing breaks.** Every earlier e2e test passes (with the new helper) or is listed with its reason; CI and the full run before the merge, 0 failed and 0 flaky, every part under the heap rule; KB untouched by CC. |

**Manual acceptance** (Łukasz, on KB, on the deployed `dev`): AC-1 (an entity's Stereotype, Concept and Data type; a
role in People; Model state in the document editor; the documentation language in Settings); AC-2 (select an entity, an
attribute, a frame, a relationship, a mapping, a source table; widen and narrow the right panel); AC-3 (left panel at its
minimum and maximum; fold and open groups in Model and Sources, once with Alt); AC-4 (Overview, Settings, People,
Metadata conventions; a project's home and its checks; open a canvas and come back); AC-5 (an entity, one of its
attributes, "Show on canvas" for something on another canvas; ‹ twice, › once; reload and ‹ again); AC-6 (open the bus
matrix, scroll, hover, click a dimension, come back); AC-7 (three "?": a panel term, InfoCube, Baselines; dark theme once;
generate a version of an existing document and compare it).

## 7. Questions for step 1

- **Q1. The drop-down component.** Radix Select, Radix Popover with a listbox, or the picker's pattern (`pick-popover.tsx`);
  accessibility (role, labels, `aria-activedescendant`); its props against today's `Select`; descriptions and dots; in
  dialogs (top layer) and in the document editor's toolbar.
- **Q2. The inventory.** Every `Select` use (46 in 28 files at `b749cca`): its field, its options, fixed or growing,
  segments or drop-down, whether its options have definitions.
- **Q3. The guard and the tests.** The lint rule; the e2e helper replacing `selectOption` (105 calls in 60 files); a
  mechanical change per spec or a codemod; the full run's heap with the new component.
- **Q4. Panels.** Every details panel and where its title, kind line, sections and hints come from (`fields.tsx`,
  `inspector.tsx`, each panel); the count of text under 12 px in the app and which of it this slice covers.
- **Q5. Tabs and trees.** `tabs.tsx` with "More ▾" (keyboard, the chosen tab kept visible, resizing); the four trees'
  shared pieces (`left-panel.tsx`), indents, counts, the fold toggle, Alt+click.
- **Q6. The path.** `breadcrumbs.tsx` and `top-bar.tsx`: what the second row keeps; the workspace home's path.
- **Q7. The homes.** Thumbnails (`w/[workspaceId]/thumbnail`), Settings' regrouping (`settings-form.tsx`, `lifecycle.tsx`,
  `stereotypes-box.tsx`), People's invite field (`people.tsx`, `invitations.tsx`), conventions' fields (`conventions.tsx`),
  the project home (`p/[projectId]/page.tsx`, `project-checks.tsx`): the checks' list and where its open state is kept.
- **Q8. Back in the panel.** Where selection changes are seen (the canvas provider, the inspector); the history's storage
  key (workspace and person) and its size; switching canvas and project; relation to `history-nav.tsx` (D-38) so that
  neither changes the other.
- **Q9. The bus matrix.** Overlay or route; sticky heads and column; upright heads in every browser; the crosshair;
  Esc and Back; a demo with enough dimensions to see 30 columns (a test fixture, never KB).
- **Q10. Help.** The topics and figures this slice makes wrong (the content rework follows this slice); the help test; the Baselines
  "?" through the help registry.
- **Q11. Risks and the split.** The full run's part for `e2e/slice-49/`; heap; anything that changes the path; section
  5's split corrected.

## 8. Decisions (proposals) and docs

Quoted in full at the closing for Łukasz's approval; proposals for step 1 to correct. *The numbers are an assumption*
(next free after D-101 and AD-46; step 1 confirms).

- **D-102 (proposal): Design rules of slice 49:** the type hierarchy (no text under 12 px); panel density 28 px; one
  drop-down with descriptions and search from 10 options; segments only for fixed choices of 2–4; counts as chips; tree
  heads and 16 px indents; one fold toggle; one path at the top.
- **D-103 (proposal): Back in the details panel:** a selection history kept by the browser per workspace and person,
  switching canvas; independent of D-38's history.
- **AD-47 (proposal, technical, Claude's): no native `<select>` outside the shared component**, enforced by lint; e2e
  specs choose through one helper.
- Docs: `decisions.md`, `inventory-prototype-vs-app.md`, `known-limitations.md`, README (screens), `docs/help/` (topics
  changed), the design system's notes if the repository keeps any.

## 9. Left for later

The panels' show/hide icon (idea); a "?" sheet of shortcuts; disabled controls' look; the bus matrix's filter and export;
InfoCatalog's and InfoDocumenter's own layouts; the phone.
