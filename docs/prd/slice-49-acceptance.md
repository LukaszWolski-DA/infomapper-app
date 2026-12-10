# Slice 49 – Design 3: acceptance doc

Step 1 (reconnaissance, no application code), 9 December 2026, on `slice/49-design-3` from `dev` at `b749cca`.
PRD: `docs/prd/slice-49-design-3.md`; prototype iteration 16: `docs/prd/slice-49-prototype.html` ("Design: Before ·
After" in the top bar; its code in the three "Design 3" blocks, lines 13380–13930).

## 0. The checks of step 1

| File | `cmp` with Downloads | SHA-256 | Expected |
| --- | --- | --- | --- |
| `docs/prd/slice-49-design-3.md` | equal | `496b882873520a418d6e36c6f82ffc62f4ac3a12f22fb455546107651d7aa01b` | equal |
| `docs/prd/slice-49-prototype.html` | equal | `14bfecae374a073c9a83ed8d65314776a2d37cab3f9d3eb86eb719107b0669fa` | equal |

- **The slice number 49 is free:** no other `slice-49*` file in `docs/prd/`, no tag `slice-49`, no other branch.
- **D-102, D-103 and AD-47 are the next free numbers:** `docs/decisions.md` ends at D-101 and AD-46; none of the three is
  used.
- **The PRD's counts hold at `b749cca`:**
  - `<Select` has 46 uses in 28 files;
  - no native `<select>` exists outside `src/ui/components/select.tsx`;
  - `selectOption` has 105 calls in 60 spec files.
- **The path is full, without a migration (confirmed).** No table, column or local file format changes.
  - The light path does not fit. The slice changes the canvas page's selection and its show function (AC-5), every
    drop-down of the app, and about 90 earlier spec files (Q3).
  - Steps 2 and 6 touch code that every canvas spec goes through, so each runs a full run (section 12).
- **KB was not opened, read or measured.** No step-1 screen or measurement needed the demo.

## 1. Q1 – The drop-down component

### Facts

- `Select` (`src/ui/components/select.tsx:11-28`) is a styled native `<select>`. Its sizes are `md` (32 px, 13 px text),
  `sm` (28 px, 12.5 px text) and `bar` (30 px, 12 px). Every other prop passes through, and callers read
  `e.target.value` or `e.currentTarget.value` in `onChange`.
- `radix-ui` 1.6.7 is a dependency and contains Select, Popover and DropdownMenu. The app uses Dialog, DropdownMenu and
  Popover today. No native `<dialog>` exists: every dialog is Radix Dialog.
- The picker of slice 17 (`src/ui/pick-popover.tsx`, `src/ui/pick.ts`) is **one imperative picker per page**
  (`openPick`, drawn by `PickHost` in the root layout). It is built for "choose and act", not as a controlled form field
  with a label and a value.
  - Its list is `role="listbox"` with `role="option"`.
  - Its filter rule `pickNorm` (case and extra spaces ignored) is reusable.
- Radix Select has no search field, and its type-ahead fights an input inside its list. Search from 10 options would mean
  working against it.

### Proposal

**One component, `Select`, in `src/ui/components/select.tsx`, built on Radix Popover with its own list box** (the WAI
combobox pattern with a popup list box):

- **The trigger** is a `<button>`: `role="combobox"`, `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls`.
  - `<label htmlFor>` works on it, so `Field` and every `htmlFor` stay as they are.
  - It carries `data-value` with the chosen value, so tests read the value without opening the list.
  - Sizes: 28 px in panels and 32 px on pages, plus `bar` (30 px) for InfoCatalog's bar.
- **The list** is a `role="listbox"` in Radix Popover's portal. Radix's layering works inside Radix Dialog and keeps the
  focus in it.
  - With search (10 or more options), the search field holds the focus and carries `aria-activedescendant` for the
    active option. Without search, the list box holds the focus and carries it.
  - Options are `role="option"` with `aria-selected`, `data-value`, a ✓, an optional description line and an optional
    colour dot. Groups are `role="group"` with a heading.
  - Keyboard: ↑ ↓, Home/End (without search), Enter, Esc (back to the trigger), Tab (closes), and a typed letter jumps
    (without search). Filtering and highlighting use `pickNorm`.
  - It opens below or above as space allows (Radix's collision handling). It measures only when it opens: nothing above
    the canvas reads layout in a commit.
- **Props**:

  ```ts
  { value, onValueChange(value), options: Option[] | Group[], placeholder?, size, disabled, id, aria-*,
    data-testid, className }
  ```

  where `Option = { value, label, description?, dot?, disabled? }`.
  - `onValueChange` fires only when the value changes, as `change` does today. Every caller's command, undo and rights
    check stay as they are.
  - The 46 sites move from `<option>` children to `options`. This is mechanical, one commit per area.
  - `GroupedSelect` (`src/app/_panels/fields.tsx:710-738`; five fields: attribute, mapping, source column, InfoCube
    feeds, InfoCube mapping) becomes the same component with groups and a placeholder that does not stay chosen.
- **Keys reaching the canvas.** Keys pressed in the list never reach the canvas or the help page: Esc and Delete are
  stopped in the capture phase, as `HelpTerm` does.
- **In a Radix DropdownMenu** (the top bar's "New workspace" language, `top-bar.tsx:371`), a popover inside a menu fights
  the menu's type-ahead and focus. That field becomes segments (Q2), so no drop-down sits inside a menu.
- **InfoDocumenter's bar and side panels** use the same component, at `sm` in its 48 px bar.

### Where the PRD and the prototype differ

1. **Text under 12 px in the list.** The prototype's group heads are 11 px, its key-help foot 11 px, and its `kbd`
   10.5 px (lines 13460–13475). The PRD says no text under 12 px. **Proposal:** 12 px group heads, and no key-help foot
   (the keys are standard). Question T1.
2. **Data types' descriptions.** The prototype defines six types (`TYPE_DEF`, line 13484); the app has eight
   (`LOGICAL_TYPES`, `src/domain/types.ts:184`: `datetime` and `custom` are missing there).
   - The descriptions of data types and roles are **new wording**. Roles exist as a table on the People tab ("What each
     role can do", `w/[workspaceId]/page.tsx:403`); the prototype's `ROLE_DEF` is a short form of it.
   - Requirement kinds have no definitions. Stereotypes have theirs (`entity-panel.tsx:128`, today only as an option's
     `title`).
   - Question B1.

## 2. Q2 – The inventory of every `Select`

Rule (PRD): segments for a **fixed** choice of 2–4; a growing list stays a drop-down however short; search from 10
options. "Desc." means the options have a definition to show.

| # | File:line | Field (test id) | Options | Fixed or growing | Proposal | Desc. |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `app/sign-in/start-forms.tsx:274` | First workspace's documentation language (`select-create-workspaceLanguage`) | 3 | fixed | **segments** | – |
| 2 | `app/w/[ws]/_components/baselines.tsx:509` | Compare: Compared with (`select-compare-with`) | Now + baselines | growing | drop-down, search from 10 | – |
| 3 | `baselines.tsx:528` | Compare: Kind (`select-compare-kind`) | All + 7 kinds = 8 | fixed, > 4 | drop-down | – |
| 4 | `invitations.tsx:137` | Invite: Role (`select-invite-role`) | 4 | fixed 4 | **drop-down** (exception: the same field as #5, with descriptions; the prototype does so) | roles (new wording) |
| 5 | `people.tsx:40` | A person's role (`select-person-role`) | 4–5 | fixed | drop-down, the same reason | roles |
| 6 | `settings-form.tsx:156` | Documentation language (`select-workspace-language`) | 3 | fixed | **segments** (PRD, prototype) | – |
| 7 | `stereotypes-box.tsx:301` | Remove a stereotype: move to (`select-stereotype-move-to`) | the workspace's stereotypes | growing | drop-down | stereotypes' definitions |
| 8 | `_components/new-organization-dialog.tsx:103` | New organization: documentation language | 3 | fixed | **segments** | – |
| 9 | `_components/top-bar.tsx:371` | New workspace's language, in the workspace menu (`select-new-workspace-language`) | 3 | fixed | **segments** (short: EN · PL · DE with the full name as title; question T2) | – |
| 10 | `_panels/attribute-panel.tsx:211` | Data type (`select-attribute-type`) | 8 | fixed, > 4 | drop-down | types (new wording, B1) |
| 11 | `_panels/delete-concept-dialog.tsx:71` | Delete a concept: move entities to (`select-move-to`) | concepts | growing | drop-down, dots, search | – |
| 12 | `entity-panel.tsx:119` | Stereotype (`select-entity-stereotype`) | 5 built-in + own | growing | drop-down | definitions (today a `title`) |
| 13 | `entity-panel.tsx:141` | Concept (`select-entity-concept`) | concepts | growing | drop-down, dots, search | – |
| 14 | `fields.tsx:727` `GroupedSelect` (5 uses: `attribute-panel.tsx:328`, `mapping-panel.tsx:420`, `source-panels.tsx:393`, `infocube/app/feeds.tsx:103`, `infocube/app/mapping-panel.tsx:233`) | Add an input or column ("Choose …") | columns or attributes by table or entity | growing | drop-down, groups, search, placeholder | – |
| 15 | `frame-panel.tsx:119` | Frame's concept (`select-frame-concept`) | concepts | growing | drop-down, dots, search | – |
| 16 | `frame-panel.tsx:139` | Frame's source system (`select-frame-system`) | systems | growing | drop-down | – |
| 17 | `import/review-step.tsx:202` | What happened to a column (`select-rename`, one per row) | removed + candidates | growing | drop-down. **Cost:** one per changed column, up to hundreds; only the trigger is drawn per row and the list on open | – |
| 18 | `import/source-step.tsx:253` | Database (`select-vendor`) | 3 + 2 disabled "(later)" | fixed | drop-down, keeping the two "(later)" as disabled options; segments would drop them (question B2) | – |
| 19 | `note-panel.tsx:123` | Pin to (`select-note-pin`) | cards and frames on the canvas | growing | drop-down, placeholder, search | – |
| 20 | `requirement-panel.tsx:121` | Kind (`select-req-kind`) | 5 | fixed, > 4 | drop-down | none in the app |
| 21 | `requirement-panel.tsx:188` | Part of (`select-req-parent`) | requirements | growing | drop-down, search | – |
| 22 | `source-changes.tsx:321` | Move mappings to (`select-move-target`) | columns by table | growing | drop-down, groups, search | – |
| 23 | `source-changes.tsx:371` | Map column to (`select-map-attribute`) | attributes by entity | growing | drop-down, groups, search | – |
| 24 | `canvas/Changes.tsx:93` | Which changes, in the Changes bar on the canvas (`select-changes`) | All open + imports | growing | drop-down (`sm`) | – |
| 25 | `infocatalog/app/catalog-page.tsx:612` | Organization, in the catalog's bar (`select-catalog-organization`) | organizations | growing | drop-down (`bar`) | – |
| 26 | `catalog-page.tsx:673` | Where to search (`select-catalog-scope`) | organization + workspaces | growing | drop-down, search | – |
| 27 | `infocatalog/app/conditions.tsx:120` | Condition: Layer (`select-condition-layer`) | 7 | fixed, > 4 | drop-down | – |
| 28 | `conditions.tsx:141` | Condition: Where (`select-condition-field`) | Any + 1–4 by layer (2 to 5) | fixed per layer, changes with it | drop-down (one field, one control; the count varies) | – |
| 29 | `infocatalog/app/lineage-table.tsx:91` | Start from (`select-table-start`) | 2–3, texts with counts | fixed 2–3 | drop-down (exception: it sits inside a sentence, "Start from … in …", and its labels change with the search) | – |
| 30 | `lineage-table.tsx:113` | Scope (`select-table-scope`) | organization + workspaces | growing | drop-down, search | – |
| 31 | `infocube/app/mapping-panel.tsx:238` | Target attribute (`select-cube-target`) | dimensional attributes by entity | growing | drop-down, groups, search | – |
| 32 | `infocube/app/mapping-panel.tsx:353` | Through relationship (`select-cube-lookup-via`) | the dictionary's relationships | growing | drop-down, placeholder | – |
| 33 | `infocube/app/sections.tsx:198` | Aggregate of (`select-cube-base`) | Not an aggregate + facts | growing | drop-down | – |
| 34 | `sections.tsx:654` | Key in {fact} (`select-cube-key`) | None + attributes | growing | drop-down | – |
| 35 | `infodocumenter/app/editor.tsx:483` | Preview pages (`select-preview-mode`) | 3 | fixed | **question B3**: segments widen the 48 px bar by about 110 px; a drop-down could show the three descriptions that sit today in one `title` | the mode's title split in three |
| 36 | `editor.tsx:498` | Preview zoom (`select-preview-zoom`) | 3 (Fit width, 75 %, 100 %) | fixed | **segments** in the bar (short labels; question B3 with #35) | – |
| 37 | `editor.tsx:765` | Model state (`select-model-state`) | live + baselines | growing | drop-down | – |
| 38 | `infodocumenter/app/figure-editor.tsx:128`, one site for four fields | per figure: View (2), Orientation (3), Size (6), Rows (4) | fixed | View: **segments**; Size: drop-down; Orientation and Rows: drop-down (exception: long labels such as "Landscape, turned" and "Rows as on canvas" do not fit 3–4 across in a 300 px panel row; question B4) | – |
| 39 | `figure-editor.tsx:216` | Add a figure (`select-figure-add`) | canvases and frames | growing | drop-down, search | – |
| 40 | `infodocumenter/app/section-options.tsx:406` (kind `select`, numbers) | Width of the definition column (4), Long definitions (3, long labels), Warn under (5), Items per check (4: 5/10/25/100) | fixed | segments where the labels are short (Width, Items per check); drop-down for Long definitions (long labels) and Warn under (5) | – |
| 41 | `section-options.tsx:432` (kind `choice`) | Changes since: against (`select-changes-against`) | the previous baseline + baselines | growing | drop-down | – |
| 42 | `section-options.tsx:550` (a module's `select`) | InfoCube: Dimensions drawn per star (5) | fixed, > 4 | drop-down | – |
| 43 | `section-options.tsx:584` (`figureSize`) | Size of the figures (6) and Orientation (3) | fixed | Size drop-down; Orientation as #38 | – |
| 44 | `infodocumenter/app/style-panel.tsx:120` | Document language (`select-style-language`) | 3 | fixed | **segments** (PRD; prototype `data-dstyle="lang"`) | – |
| 45 | `style-panel.tsx:174` | Keep rows together (`select-style-keepRows`) | 5 | fixed, > 4 | drop-down | – |
| 46 | `style-panel.tsx:189` | Smallest names (`select-style-smallestPt`) | 4 (5, 6, 7, 8 pt) | fixed | **segments** | – |

Sites 40 to 43 are generic renderers. A section option's spec says `seg` or `select`, so a segment is chosen per option
in the spec (`section-options.tsx`, `src/domain/document/sections.ts:120` for a module's), never by counting the items
at run time.

**Totals:**
- **Segments:** 9 fields: #1, 6, 8, 9, 36, 38's View, 40's two, 44, 46.
- **Questions:** #35, #38's Orientation and Rows, #43's Orientation.
- **Drop-downs:** everything else.

**Search** from 10 options applies by count, so it appears only where a list is long. Concepts, columns, attributes,
requirements and baselines usually are.

## 3. Q3 – The guard and the tests

### The guard (AD-47)

**The rule already exists, as a unit test, not a lint rule.** `tests/control-style-guard.test.ts` with
`tests/lib/control-style.ts:162-172` refuses a native `<select>` in every `.tsx` file outside `src/ui` (slice 37, D-89).
CI's required `check` runs it on every push.

- **Proposal:** keep it there and do not add an ESLint rule that says the same twice.
- Once the new `Select` renders no native `<select>`, the guard also covers `src/ui`, with no exception left.
- AD-47's text then names the guard test, not "lint". Question T3.

### The tests' scale (more than the PRD says)

| What reads the native select | Count |
| --- | --- |
| `selectOption` calls | 105 in 60 files |
| `toHaveValue` on a select | 29 |
| reads of `option` / `optgroup` elements | 53 in 21 files |
| files calling `selectOption` or naming a `select-…` test id (169 places) | **88 spec files and helpers**, in 40 folders |

The folders, with the number of files: fixes 2, slice-00 1, 01a 6, 01b 2, 02b 2, 02c 1, 03a 1, 04a 3, 07a 4, 07b 6,
08 4, 09 1, 10a 1, 10c 4, 13 1, 14a 1, 15a 2, 15b 3, 15c 2, 15d 1, 18 1, 19 2, 20 1, 22 1, 23 2, 24 4, 25 1, 26 4,
27 4, 29 4, 32 1, 33 1, 35 1, 36 5, 38 1, 39 2, 40 2, 41 1, 45 1, 46 1.

`e2e/slice-29` (four files) is the Postgres smoke set, which CI's Schema workflow runs, so it changes too.
`scripts/ui-check.ts:625-626` uses `selectOption` as well.

### Proposal: the helpers, in `e2e/choose.ts`

- `chooseOption(field, valueOrLabel)`:
  1. clicks the trigger;
  2. waits for its list box (`aria-controls`);
  3. clicks `[role=option][data-value=…]`, or an option by its accessible name when given `{ label }`;
  4. waits until the trigger's `data-value` is the new value.
- `expectChosen(field, value)` reads `data-value`.
- `optionsOf(field)` opens the list, reads every option's value and text, and closes it.

A spec keeps finding a field by its test id or its label, as today.

### Proposal: the change

1. A codemod for the mechanical forms. `x.selectOption(v)` becomes `chooseOption(x, v)` (and `{ label }`), and
   `toHaveValue` on a `select-…` id becomes `expectChosen`. This covers about 130 places.
2. The `option` reads change by hand (53 places in 21 files).
3. The specs that type into a select with the keyboard change by hand too.

### Other checks

- **`scripts/lib/ui-check-rules.ts`** (`ControlKind` "select", lines 13, 160, 186, 260) recognises a native `<select>`.
  It is taught to recognise the trigger as `role="combobox"`. That is script code, not shared infrastructure.
- **Heap:** the list renders only while it is open, and a trigger is one button where a native select drew its
  `<option>` elements. Fewer elements per page, so no heap growth is expected. Step 2's full run shows the parts'
  peaks against the heap rule.
- **This is more earlier-spec change than any slice so far.** CLAUDE.md's "Stop rather than decide" names the
  acceptance doc's list as the limit, so the list above is that limit.

## 4. Q4 – Panels

### Facts

**`Kind`** (`src/app/_panels/fields.tsx:28-40`) is 11.5 px `ink-3`, with an `action` slot for "Show on canvas".
Every details panel starts with it.

**Titles today:**

| Panel | Title today |
| --- | --- |
| Source table (`source-panels.tsx:119`), source column (`:310`) | `h2` mono, 15 px |
| Source system (`system-panel.tsx:38`) | `h2` sans, 15 px |
| Relationship (`relationship-panel.tsx:64`), selection (`selection-panel.tsx:48`), bundle (`bundle-panel.tsx:52`), no selection (`overview-panel.tsx:53`) | `h2` 16 px (`text-base`) |
| Entity, attribute, frame, requirement, label, note | none (the name is only a field) |
| Mapping (`mapping-panel.tsx:320-349`), InfoCube's mapping (`infocube/app/mapping-panel.tsx:184-205`) | none: a trace of two pills, with 10.5 px `small` text |

**Density.** Panels draw every field at `md` (32 px, 13 px). No panel passes a size. Input and Select already have `sm`
(28 px, 12.5 px; `src/ui/components/input.tsx:14-25`, `select.tsx:15`). `Textarea` has one size (13 px, at least
76 px high).

**Sections.**
- `Fold` (`fields.tsx:845-907`): its h3 is `text-xs font-semibold text-im-ink-2` with no hairline, and its count is
  11.5 px plain text.
- `Section` (`:42`) has the same look without folding. Requirement, note, frame, selection and the notes list use it.
- The bundle's h3 is 11.5 px uppercase (`bundle-panel.tsx:56`).
- A Fold's open or shut state is stored by its title (`sectionKey`, `:818-822`). Titles do not change in this slice, so
  nothing is lost.

**Hints.**
- `Hint` (`fields.tsx:46`) is 13 px `ink-2`.
- The shared `FIELD_HINT` is already 12 px `ink-3`, but the panels' `Field` (`:49`) never passes `hint`.
- The stereotype's definition (`entity-panel.tsx:133-137`, 11.5 px) sits in the left cell of `grid-cols-2` (`:106`).
- Requirement (`:179`) and the mapping panels also use two-column grids.

**Segments.** `Segmented` (`src/ui/components/segmented.tsx`) uses `inline-flex` and hugs its buttons. Only
`columns={2}` fills the width (`infocube/app/sections.tsx:381`), and no panel passes a class.

**Text under 12 px** (Tailwind sizes): **157** places in `src/`.

| Size | Places |
| --- | --- |
| 10 px | 4 |
| 10.5 px | 15 |
| 11 px | 38 |
| 11.5 px | 98 |
| `text-label` (the token is 11 px) | 2 |

| Area | Places |
| --- | --- |
| `src/app/_panels` | 60 (about 30 in details panels, 8 in `left-panel.tsx`, 12 in `import/*`, 6 in dialogs) |
| `src/app/w` (homes) | 32 |
| `src/modules/infodocumenter` | 22 |
| `src/modules/infocatalog` | 11 |
| `src/ui` | 11 |
| `src/modules/infocube` | 9 |
| `src/app/_components` | 9 (top bar: avatar 11 px, kbd 10.5 px) |
| `src/canvas` (tsx) | 2 |
| `src/app/sign-in` | 1 |

CSS has 25 more: 24 in `src/canvas/canvas.css` and 1 in `infocube.css`. **All 25 are on the canvas's cards, which keep
their geometry** (D-89), so they are out of scope.

### Proposal

1. **One panel header in `Inspector`, not in every panel.** `inspector.tsx:273` has no header; each panel draws its
   `Kind` first.
   - `Kind` gets a `title` (and `mono`), drawn under the kind line at 15 px, 600, `ink`.
   - The ‹ › of AC-5 go into the kind line's right side, beside "Show on canvas" (Q8).
   - The titles: see question B5. They show the stored name, so a draft in the Name field does not move the title.
2. **Density.** A panel-wide size: a `PanelDensity` context (`sm`) read by `Input`, `Select`, `Textarea`
   (a new `sm` at 12.5 px) and `TextField`, so the about 60 fields of the panels need no edit. Pages keep `md`.
3. **`Fold` and `Section`.** 13 px, 600, `ink`, a hairline above, and the count as a neutral `Chip` (`chip.tsx:89-93`).
   It holds only the number, so specs that read "Facts 2" keep passing (Q5).
4. **Hints.** `Hint` becomes 12 px `ink-3`. The stereotype's definition moves out of the grid to the full width under
   both fields, as in the prototype.
5. **Segments fill the width.** `Segmented` gets a `fill` option, used by every panel `Seg` through `fields.tsx:618`.
6. **Text under 12 px.** The slice covers the details panels, the left panel, both homes, the top bar, the bus matrix
   and the new drop-down. That is about 110 of the 157 places. InfoCatalog's and InfoDocumenter's own layouts
   (about 33) and the import wizard stay; the import wizard is question B6. The canvas's CSS stays.
   - The `text-label` token (11 px, menus' group labels and the help page) becomes 12 px. Question T1.

## 5. Q5 – Tabs and trees

### Facts

**Tabs.**
- The tab strip is `left-panel.tsx:668-687`: a `role="tablist"` of `<button role="tab">` (`tab-${id}`).
- `tabsListVariants` and `tabVariants` (`src/ui/components/tabs.tsx:10-41`, density `panel`): natural width, 14 px gaps,
  sideways scroll with a hidden scroll bar, 12 px text, 30 px high.
- The fade is keyed to the **window** (`max-[600px]:`), not the panel.
- The tab set is Model, Sources, Requirements and the modules' tabs (InfoCube's Cube, `src/compose/view.ts:95-117`,
  only while InfoCube is on).
- The chosen tab lives in `useState` only (`panels-context.tsx:12,44`).
- Left panel widths: 200 to 520 px, 264 by default (`side-panels-cookie.ts:7`); 300 px as an overlay below 1,000 px.
  Four tabs fit at 264 px; at 200 px only about three.
- InfoCatalog's page uses the same `panel` density (`catalog-page.tsx:695,706`).
- `tests/ui-components.test.ts:89-92` asserts `flex-none` and no `flex-1` on `tabVariants`.

**Trees.** All four are in `left-panel.tsx`: Model `231-353`, Sources `371-444` (with schema sub-heads `415-423`, 11 px
mono), Requirements `462-533` (groups per kind), Cube `587-660` (sections, then concept sub-heads in `pl-3`). They share
`GroupHead` (`785-823`), `TreeItem` (`834-891`) and `Chevron` (`775-783`).

- `GroupHead`: 11.5 px, `ink-3`, normal weight. Its count is 11 px text (`:820`).
- `Chevron`: 10 px.
- `TreeItem`: `pl-3.5`. The concept's square sits about 23 px in (6 px padding, 10 px arrow, 7 px gap) and an entity's
  dot at 14 px, so entities stand **left of** their concept, as the PRD says.

**Folding.**
- "Collapse all" and "Expand all" are `button-collapse-all` and `button-expand-all` (`:714-723`) beside
  `check-canvas-only`. **No e2e spec uses them.**
- `foldAll` is `:167-174`.
- Shut groups are stored in localStorage as `infomapper:tree-shut`, shared by the tabs.
- While a search is on, a fold says "Clear the search to fold groups." (`:142-150`).
- The concept head's `title` is its definition (`conceptTip`, `tree-data.ts:400-403`).

**More menu.** The canvas toolbar's "More" (`more-breakpoints.ts`, `MoreTools.tsx`) works from widths measured once.
The left panel's tab set varies and the chosen tab must stay, so it needs a measured overflow.

### Proposal

1. **A density `left` in `tabs.tsx`**, with tabs `flex-1` at 12.5 px and 32 px high. `panel` stays as it is for
   InfoCatalog, and the unit test gets the new case.
2. **"More ▾" by measuring.** A `ResizeObserver` on the strip and the tabs' widths are measured once per tab set (never
   in a commit), with a value store as `toolbarRoom` does. The last tabs that do not fit go into a Radix DropdownMenu
   (`MENU_CONTENT`), and the chosen tab is never moved.
   - **The chosen tab is remembered per browser** (`infomapper:left-tab`) so that a reload keeps it. Question T4: today
     it is not kept; keeping it is small but not asked.
3. **`GroupHead`** at 13 px, 600, `ink`, with the colour square, the count as `Chip` and a 16 px arrow in a 20 px box.
   **`TreeItem`** is indented 16 px from the head's square (a shared `TREE_INDENT`). The Sources tree's schema
   sub-heads and the Cube tree's concept sub-heads follow one level deeper.
4. **One toggle** (`button-fold-all`) replaces the two buttons.
   - Alt+click on any head folds or opens every group, in the capture phase, so the head's own toggle does not also
     run.
   - The tooltip line "Alt+click: all groups." is added after the definition in `conceptTip`'s title.
   - During a search, the existing toast.

## 6. Q6 – The path

### Facts

**Top bar.** `top-bar.tsx:71-75`: organization › workspace › project switcher. The **project switcher is drawn on every
page**, the workspace home included. There its label is the last opened project: `shell.ts:130-142` reads the cookie
`infomapper_last_projects` written by the proxy (`proxy.ts:98-102`), else the first project.

**What the project switcher is on the workspace home:**
- the bar's only way to open a project, and to **create** one (`input-new-project`, `:342-349`; the page also has
  `NewProjectTile`, `w/[workspaceId]/page.tsx:260`);
- tested by S0-02 ("the last used project is remembered per workspace", `e2e/slice-00/S0-02.spec.ts:8,31-34`) and S0-04
  (creating a project from the workspace home's switcher).

**The second row.** `breadcrumbs.tsx` (73 lines) is a `nav-breadcrumbs` row holding:
1. Back and Forward (`HistoryNav`);
2. "← Back to InfoCatalog" (`CatalogBack`);
3. the crumbs (organization › workspace › "Workspace home", or project › Home, or project › canvas);
4. **InfoDocumenter's trail** ("Documentation › {document}", `infodocumenter/app/pages.tsx:94,146`);
5. its children: the **view-state bar** on canvas pages and the project home (`app-shell.tsx:79,98`).

**19 spec files** read the crumbs (`breadcrumb`, `nav-breadcrumbs`). Examples: S0-11 reads the exact lists and clicks
by `nth`; S6B-07, S6B-08 and S6B-10 click "Customer 360"; S25-03 and S25-07 read the Documentation trail; S6B-09 reads
the order of the buttons and the crumbs.

### Where the PRD and the prototype differ

- The PRD: "the second row keeps Back and Forward only". The prototype (line 13675) hides only the crumbs and keeps
  "Back, Forward and the view chips". **Proposal: as the prototype.** The view-state bar stays in the row, and so does
  "← Back to InfoCatalog".
- **Neither says where InfoDocumenter's trail goes.** It names the document page, which the top path does not.
  **Proposal:** the top path gains "› Documentation › {document}" after the workspace on the document's pages.
  Question B7.

### Proposal

1. On the workspace home, the project switcher is not drawn. The other pages are unchanged.
2. "+ New project" remains on the page (`NewProjectTile`).
3. The cookie of the last project then serves nothing on the workspace home; the proxy keeps writing it, harmless.
4. S0-02 and S0-04 change. Question B8: this removes slice 0's "last used project in the bar".

## 7. Q7 – The homes

### Thumbnails

**Facts.** The workspace home takes each project's first canvas link (`w/[workspaceId]/page.tsx:113-131`, `[0]`). The
page already holds every project's whole list of links, so "the first canvas no other project shares" costs **no new
read**: a count of projects per canvas over the lists it has.

**Conflict.** `e2e/slice-12b/S12B-08.spec.ts:12-22` asserts that Customer 360 and Order management both show CO, "the
same canvas, the same address". That spec changes, as an earlier spec on the list.

### Settings

**Facts.** `settings-form.tsx:103` is an `auto-fit minmax(320px)` grid of three cards:
- **General:** name, client, description, language.
- **Methodology:** Data Vault 2.0 mode with its "?"; then the module boxes from `settingsBoxes`
  (`src/compose/settings.tsx:11-53`); then an h4 "Process" with four-eyes and its "?".
- **Model conventions**, with its link.

Elsewhere:
- Archive is on the Overview (`lifecycle.tsx:32-62`, `page.tsx:263-277`).
- Organization access is on People (`people.tsx:135`).

**Two places where the PRD is wrong:**
1. **There is no "statuses" setting** (`src/domain/types.ts:93-118`, `SettingsValues` in `settings-form.tsx:33-42`).
   Process holds four-eyes only.
2. **Modules are three, not two.** InfoCatalog's box (`infocatalog/app/settings-box.tsx:46`, "Shown in InfoCatalog to
   everyone in the organization") shows with the `infocatalog` licence. **Proposal:** the Modules group holds all three
   boxes side by side (`auto-fit minmax(280px)`), InfoCatalog's only with its licence.

**The "?".** Every "?" (`dataVault`, `fourEyes`, `infoCube`, `infoDocumenter`) stays in its own file, so the help
registry's `where` does not change. The 11 spec files that read `form-workspace-settings` and the `box-…` ids keep
them.

### People

The invite form (`invitations.tsx:119-127`) has the e-mail in a `flex-1 min-w-[240px]` label. **Proposal:**
`flex: 0 1 360px`.

### Metadata conventions

**Facts.** A classification's and a stereotype's definition is the shared `TextArea rows={2}`
(`conventions.tsx:266-285`, `stereotypes-box.tsx:172-191`). Its variant's `min-h-[76px]` makes it 76 px whatever
`rows` says.

**Proposal:** a `grow` option on the shared `Textarea`, one line high, growing with its text.
- CSS `field-sizing: content` works in Chromium and Safari, **not in Firefox**.
- The fallback sets the height from `scrollHeight` on the element's own `input` event and once on mount, never in a
  commit.
- Question T5: the fallback is about 20 lines; without it, Firefox shows a one-line field that scrolls.

### The project home

**Facts.** `p/[projectId]/page.tsx:147-153`: the left column holds Consistency, Checks, then "Canvases" and
`CanvasTiles`. `project-tiles.tsx:97-143` draws two big add tiles (`ADD_TILE`, 200 px). The h3s on both homes are
13 px `ink-2` (`H3`, `w/page.tsx:551`).

`project-checks.tsx` draws:
- one card per group (`check-group` with `data-group` and `data-severity`);
- every line (`check-line`, up to 20) always shown;
- "Show all" through `projectChecksAction`.

There is no stored state. `project-consistency.tsx` is a server component with the same cards, plus two groups without
a severity (requirements, systems). Canvas tab counts are 10.5 px text (`canvas-tabs.tsx:113-115`); no spec reads them.

**Proposal:**
1. **Canvases first** in the left column.
2. **Small add buttons** "+ New canvas" and "Add from another project" beside the heading. They keep the test ids
   `tile-new-canvas` and `tile-add-canvas`, so S0-04, S0-05, S0-06, S0-10, S12B-03 and S12B-screens need no change.
3. **Checks and consistency as one line per group** (severity, name, count). The line is a button with
   `aria-expanded`.
   - High opens by default. Groups without a severity count as Normal, so they are shut.
   - The open groups are kept in `sessionStorage` under `infomapper:checks-open:{projectId}` (the PRD's assumption,
     confirmed).
   - The server draws the defaults; the stored choice applies after hydration, so a group the person opened shows shut
     for one frame on a reload. Question T6.
   - An arrival at a check (the status bar's jump to `#model-checks`) opens the group it names.
   - `ProjectConsistency` gets a small client part for the fold. Its lines stay rendered on the server.
4. **Canvas tabs' counts** as a neutral `Chip` at 12 px.

**Earlier specs that change:**
- S38-03 (the order in the left column);
- the slice-20 helpers `checkLines` and `groupCounts` (they open a Normal group first), with S20-01, S20-02, S22-05,
  S22-06 and S47-04;
- S7B-13 to S7B-16 for consistency (they open the group first).

**Other workspaces.** This is already a list of rows (`w/page.tsx:280-297`); only the "archived" mark becomes a `Chip`.

## 8. Q8 – Back in the details panel

### Facts

**Selections.** Every selection goes through one holder, `selectionHolder` (`src/canvas/selection-now.ts:23-43`), handed
out by `CanvasProvider` (`CanvasProvider.tsx:43`) as `ui.select`. `SelectionHistory` (`SelectionHistory.tsx:88-117`)
records the browser's places from `ui.selection` (D-38).
- It skips its own applies (`applying`) and Back and Forward.
- `placeOf` (`:41`) leaves out `multi` and `bundle`.

**Kinds** (`src/domain/canvas/line-data.ts:186-211`):
- `card` and `row` (**this canvas's card ids**);
- `map`, `rel`, `frame`, `label`, `note`, `req`;
- `element` (entity, attribute, source_table, source_column, source_system, with no card);
- `ext` (InfoCube's `cube_mapping`).

**Showing on another canvas** (slice 47):
- `useShowJump` (`show-on-canvas.tsx:97-129`) picks the canvas with `bestCanvas` and pushes the canvas's address with
  an arrival (`showQuery`: `card=`, `row=`, `map=`, `rel=`, `ext=`, `req=`).
- `ShowTarget` (`context.ts:87-95`) has **no frame, note, label or source system**.
- A note arrives by `?note=` (`page.tsx:184`). A frame has no arrival.

**The page holds:**
- the whole workspace model (`store.model.load`);
- the workspace's requirements and labels;
- `places`, every canvas with its name and project (`page.tsx:200-214`);
- `canvasesOf`, the canvases of each entity, table and requirement (`:215-220`).

Frames and notes come only for **this** canvas (`page.tsx:112,123`).

**The person and the workspace** are in the browser (`ShellData.user.id`, `workspace.id`; `usePanel().userId` and
`.workspaceId`). There is a per-person localStorage precedent: `infomapper:notes:hide-resolved:{userId}`
(`CanvasProvider.tsx:19`).

**The panel** has no header (`inspector.tsx:273`). `Kind`'s `action` slot holds "Show on canvas".

### Proposal

1. **Storage.** localStorage `infomapper:panel-back:{workspaceId}:{userId}`, holding `{ list, index }`, at most 50 steps.
   - It is never sent to the server and never written in the example window (as the side panels' cookie, `remember`).
2. **A step** is `{ canvasId, target, name }`. `target` is element-level, so that it means the same on every canvas:
   - entity, attribute, source table, source column, source system;
   - mapping, relationship, requirement, label, InfoCube `ext`;
   - frame and note, which belong to their canvas.

   `card` and `row` are turned into the entity, table, attribute or column through the canvas's cards when the step is
   recorded. `multi`, `bundle` and nothing selected are no step.
3. **Recording.** A small `PanelBack` beside `SelectionHistory` watches `ui.selection`.
   - The same target as the current step is no step, even on another canvas.
   - A new step after going back drops the forward steps.
   - A selection applied by the panel's own ‹ ›, or by the browser's Back and Forward (`SelectionHistory`'s
     `applying`), is no step.
4. **Going back.** On this canvas: `ui.show(target)`, or the panel's select for a source system. On another canvas: the
   slice 47 route (`leaveForJump`, then the address with an arrival), switching project as "Show on canvas" does, with
   its toast.
   - Which canvas: the step's own canvas while it exists; else `bestCanvas`.
   - **A frame needs a new arrival, `?frame=`**: a case in `show`, `showAnchors` and `showQuery`, as CLAUDE.md says for
     a later kind. A note uses `?note=`.
5. **Deleted objects.**
   - A model object, requirement or label is checked against the page's data before a step is taken; a gone one is
     dropped from the list and the next is taken.
   - A frame or a note on another canvas can only be checked on arrival. If it is gone, the arrival's gone toast shows,
     and the step is dropped.
6. **The tooltip.** "Back to {name}" and " (on {canvas})" from `places`. The name is read from the page's data when it
   can be, else the step's stored name.
7. **Relation to D-38.**
   - Going back on the same canvas selects, and every single selection is a place of the browser's history (D-38). So
     the panel's ‹ adds a browser Back step, as a click does.
   - Going back on another canvas opens a page, so the browser's Back returns from it, as after "Show on canvas".
   - The browser's Back and Forward never add a step to the panel's list.
   - This reading of "neither changes the other" is question B9.

## 9. Q9 – The bus matrix

### Facts

`bus-matrix-dialog.tsx` is a Radix `DialogContent` at most 960 px wide; its table is at most 60 vh, scrolls, and has a
sticky first column and head. The rows are read when it opens (`busMatrixAction`, a snapshot).
- A name calls `openEntity` and a dot calls `openRelationship`; both close the dialog first (`:43-46`).
- **"Used by", "conformed" and "unused" exist already** (`BUS_MATRIX_TEXTS`, `domain/bus-matrix.ts:10-27`, the row
  `bus-used-by`). Only their look changes.

The demo's full seed has 2 facts (Sales, Orders) × 5 dimensions. Dim Category and Dim Order Flags carry no fact
relationship, so they read "unused". Slice 15's fixtures have 2 × 3; the help's example 1 × 4.

### Proposal

1. **An overlay, not a route.** The same Radix Dialog drawn at the whole screen (`inset-0`, no radius). Esc closes it
   (Radix) and "← Back" closes it.
   - No browser history step, so the browser's Back keeps stepping through the canvas's places. A route would reload
     the canvas on the way back and lose its state.
   - The help page's `pushState` model is not needed here: the PRD asks for "← Back" and Esc only.
2. **Upright heads** with `writing-mode: vertical-rl` and `rotate(180deg)`, which work in Chromium, Firefox and Safari.
   Columns are 32 px wide, the full name in `title`, the SCD type under the name.
   - The facts' column is sticky on the left and the head on top, inside the overlay's scroll box. A sticky corner cell
     needs `z-index`.
3. **Crosshair.** One `mouseover` on the table sets a `data-row` and `data-col` on the table, read by CSS. No React
   render per hover.
4. **30 columns at 1,440 px:** 30 × 32 = 960 px, plus 220 px for the facts' column.
   - **A fixture of its own:** `e2e/slice-49` adds about 30 dimensions and 4 facts to the e2e file through the domain.
     ui:check gets the same as a screen in its own data file, `.data/ui-check-db.json`.
   - Never the seed, never KB.
5. **Earlier specs:** S15-16, RP-10 and S19-05 keep every test id and text. The used-by row's layout changes, its words
   do not.

## 10. Q10 – Help

### Facts

The 22 active topics (`src/domain/help/topics.ts:57-433`) are 6 guides, 10 terms and 6 modules.

**Figures** are drawn for the terms only, from the example's canvases (`help-figures.ts:33`). They are SVGs of the
canvas, without panels or chrome, so **no figure changes**.

**The bus matrix has no active topic.** It is in `HELP_SOON.G` (Help 3, `topics.ts:513`). No topic mentions "Collapse
all", "Expand all", drop-downs or the crumbs.

**The Baselines "?"** is `HelpTerm term="baselines"` at `w/[workspaceId]/page.tsx:202`, a sibling after the tab with
`-ml-2`.
- `HelpTerm` (`src/ui/help-term.tsx`) is a 24 px target with a 14 px icon.
- The registry `HELP_MODULES.baselines` matches the prefix "Baselines (" (`terms.ts:45`).
- S48-02 (`:53-58`) checks that the "?" is the tab's next element.

**The help test** (`tests/help.test.ts`) reads every "?" from the source:
- Fold titles with `help` ("Calculated from", "Reads from the logical model", "Measure") must keep their labels.
- No label changes in this slice, so it keeps passing.

### Topics this slice makes wrong (proposal: updated in step 8)

| Topic | Today | Change |
| --- | --- | --- |
| `a_nav` "Search, Back and Forward" | "Back (Alt ←) and Forward (Alt →), at the left of the bar above the canvas" (`:112`) | add the panel's ‹ › and how they differ |
| `a_panels` "The panels and the object browser" | – | the tabs' "More ▾", the fold toggle and Alt+click, the panel's title |
| `a_projects` "Projects and canvases" | speaks of "the third name and its menu" | on the workspace home the path ends at the workspace |
| `a_orgs` | "each with its menu" | read again against the new path; probably unchanged |
| `m_infocube` | – | **unchanged**: it does not describe the bus matrix (PRD's "InfoCube with the bus matrix" has nothing to update in Help 1) |

### The Baselines "?"

The icon goes to 16 px with a 4 px gap after "Baselines (n)". The **target stays 24 px** (D-89 and ui:check's rule), so
the gap is measured to the icon, not the button. The registry and the "?" stay where they are.

## 11. Differences between the prototype and the PRD the slice touches

1. **The tabs.** The prototype has a switch "Two rows · More ▾" (line 13489). The PRD decided "More ▾" only, so only
   that is built.
2. **The second row.** The prototype keeps the view chips; the PRD says "Back and Forward only" (Q6).
3. **Back in the panel.** The prototype keeps its history in memory, the PRD in localStorage. The PRD wins (Q8).
4. **The checks' open state.** The prototype keeps it in memory (`V.ds3open`), the PRD for the session (Q7).
5. **Segments.** The prototype turns only the two documentation languages into segments; the PRD's rule covers every
   fixed choice of 2–4 (Q2).
6. **Text under 12 px in the drop-down's list** (Q1) and in the canvas tabs' count (prototype 11.5 px, line 13730).
7. **Settings.** The prototype's Modules group has InfoCube and InfoDocumenter only, and has no InfoCatalog box. Its
   "Process" holds four-eyes only, as the app does (Q7).
8. **The bus matrix's "Used by".** The prototype turns it sideways (`tfoot` vertical); the app's words stay.

## 12. Q11 – Risks and the split

### Risks

1. **The drop-down's change to earlier specs** (Q3): about 88 files. It is the largest single risk to the full run's
   time and flakiness. A popover's open and close needs a waited state; the helper waits for `data-value`.
2. **Canvas specs.** The panel's ‹ › and `?frame=` touch the canvas's selection and the show function, so step 6 runs a
   full run.
3. **The canvas's element guard and commit counters.**
   - The Changes bar's drop-down sits over the canvas. It is no drawing layer while shut (one button).
   - The panel's header adds two buttons in the details panel, not on the canvas.
   - Neither re-renders `ModelCanvas`. `S2C-12` and `S6A-08` keep watching.
4. **Heap:** no growth expected (Q3). `e2e/slice-49` joins the last part (from `slice-47`), as the recut rule says.
5. **The path.** No route, address or cookie changes; the workspace home only stops drawing a switcher.

### The split (section 5 corrected)

| Step | What | Run |
| --- | --- | --- |
| 1 | This document | – |
| 2a | **The drop-down**: the component, `GroupedSelect` folded in, every site as a drop-down with the same behaviour, the guard extended to `src/ui`, the e2e helpers and the codemod over every spec, ui:check's control kind | **full run** (shared component, about 88 specs) |
| 2b | **Segments and descriptions**: the fixed choices of Q2 as segments, the descriptions (stereotypes, roles, data types) once their wording is decided (B1) | the touched specs |
| 3 | **Panels** (AC-2): the header in `Kind`, the panel density context, `Fold`, `Section`, `Hint`, `Segmented`'s `fill`, the type hierarchy in the panels | full run (`Fold`'s and `Kind`'s changes reach every panel spec) |
| 4 | **Left panel** (AC-3) | the touched specs |
| 5 | **Homes** (AC-4), with the earlier specs of Q7 | the touched specs |
| 6 | **Back in the panel** (AC-5), with `?frame=` | **full run** (the canvas's selection and show function) |
| 7 | **The bus matrix** (AC-6), with its 30-dimension fixture | the touched specs |
| 8 | **Closing** (AC-7): the Baselines "?", help topics, the 12 px sweep on the touched screens, ui:check, lint, typecheck, `npm test`, the full run, docs and decisions, manual acceptance | full run |

Step 2 is split into 2a and 2b because the mechanical change and the decisions it needs are best kept apart: 2a changes
no behaviour, 2b changes what a person sees.

### Docs at the closing

`decisions.md` (D-102, D-103, AD-47 and AD-47's guard text), `inventory-prototype-vs-app.md`, `known-limitations.md`
(Firefox's `field-sizing` if T5 has no fallback), README, `docs/help/` (Q10), and CLAUDE.md:
- the shared `Select` and the e2e helpers under Testing;
- the panel density context;
- the panel's Back storage key.

## 13. Questions for Łukasz

### Business

- **B1.** The descriptions: write new one-line texts for the eight data types (the prototype has six) and for the five
  roles (a short form of "What each role can do")? Requirement kinds have no definitions today: leave them without one?
- **B2.** The import's Database (#18): keep it a drop-down with "Snowflake (later)" and "Databricks (later)", or three
  segments and drop the two "later" items?
- **B3.** InfoDocumenter's bar: Preview pages (#35) as segments (about 110 px wider) or a drop-down with a description per
  mode; zoom (#36) as segments?
- **B4.** The figure editor and the figures' size options: Orientation (3) and Rows (4) stay drop-downs because their
  labels do not fit across a panel row, an exception to the 2–4 rule?
- **B5.** The panel titles: the entity's, attribute's, frame's, label's and source objects' names; "{key} {name}" for a
  requirement; the relationship's sentence as today at 15 px; the mapping keeps its two pills as its title. Is a note's
  title nothing (its text is the panel's body)?
- **B6.** The import wizard has 12 places under 12 px. Is it in the sweep, or does it stay for later?
- **B7.** InfoDocumenter's trail "Documentation › {document}" moves to the top path when the second row loses its crumbs?
- **B8.** On the workspace home the bar loses the project switcher. Opening and creating a project stay on the page, and
  slice 0's "last used project in the bar" goes. Agreed?
- **B9.** Back in the panel and the browser's Back: a ‹ in the panel adds a browser Back step (as any selection does),
  and the browser's Back never adds a panel step. Agreed?
- **B10.** Settings: Process holds four-eyes only (there is no statuses setting), and Modules holds InfoCatalog's box too
  (with its licence)?

### Technical (Claude's proposals; say if you want otherwise)

- **T1.** No text under 12 px also in the drop-down's list (no key-help foot) and in the `text-label` token (11 to
  12 px, menus' group labels and the help page).
- **T2.** The top bar's new-workspace language as three short segments EN · PL · DE (the full name as their title).
- **T3.** AD-47 names the existing guard test (`tests/control-style-guard.test.ts`, run by CI's `check`) instead of a new
  ESLint rule.
- **T4.** The left panel's chosen tab remembered per browser (today it is forgotten on a reload).
- **T5.** The definitions' one-line field: `field-sizing` with a small fallback for Firefox, or without one (a known
  limitation)?
- **T6.** The checks' open groups in `sessionStorage`, applied after hydration (one frame shut on a reload), not a cookie.

### Łukasz's decisions (9 December 2026), word for word

Step 1 is accepted. Decisions on your questions:

Business (Łukasz, all as recommended):
- B1: yes. New one-line descriptions, exactly these texts. Data types: string "Text of any length."; integer "Whole numbers, e.g. a count or a key."; decimal "Numbers with a fraction, e.g. an amount or a rate."; boolean "Yes or no."; date "A calendar day, without a time."; datetime "A day and a time of day, e.g. when an order was placed."; json "A structured document stored as one value."; custom "A platform's own type, named in the field below." Roles: Owner "Edits and approves; everything, incl. delete and transfer."; Admin "Edits and approves; invites people, changes roles and settings."; Modeler "Edits the model, canvases and notes; cannot approve."; Reviewer "Reads, comments and approves."; Reader "Reads only." Requirement kinds stay without descriptions.
- B2: the import's Database stays a drop-down, keeping "Snowflake (later)" and "Databricks (later)" as disabled options.
- B3: Preview pages is a drop-down with a one-line description per mode (from today's title text); zoom is segments.
- B4: Orientation and Rows stay drop-downs, a recorded exception to the 2-4 rule (labels too long for a panel row).
- B5: titles as you proposed; a note has no title.
- B6: the import wizard is in the 12 px sweep.
- B7: yes, the top path gains "Documentation > {document}" on the document's pages.
- B8: yes, the workspace home's bar has no project switcher; slice 0's last-used project in the bar goes; S0-02 and S0-04 change accordingly.
- B9: yes, as you proposed.
- B10: yes, Process holds four-eyes only and Modules holds InfoCatalog's box too.

Technical (Claude's decisions):
- T1, T2, T3, T4, T6: as you proposed.
- T5: build the small Firefox fallback for the growing definition field (no known limitation).

## 14. Step 2a: the drop-down (9 December 2026)

**What changed**
- `src/ui/components/select.tsx`: the shared `Select` is a `<button role="combobox">` and a Radix pop-over list box, as
  Q1 proposed: the chosen option ticked, groups, search from 10 options (`SEARCH_FROM`), the keyboard, no key reaching
  the canvas while it is open (the window, capture phase), a click outside only closing it (Radix's modal pop-over). The
  trigger carries `data-value` and `data-label`; each option `data-value`, `data-label` and `data-group`. Props:
  `value`, `onValueChange`, `options` (options or groups; `description`, `dot`, `disabled`, `title`), `placeholder`,
  `size`, `fit`. The pure rules (`flatOptions`, `filterOptions`, `typedMatch`, `stepEnabled`) have unit tests
  (`select.test.ts`).
- The 46 sites move to it with the same behaviour; `GroupedSelect` is gone (its five fields pass `columnGroups(…)`).
  No segments, no descriptions and no concept dots yet (step 2b). The look of the closed field is unchanged: the old
  native select matched `:read-only` as the button does, so both draw the panel's background.
- **`fit`** (not in step 1): an inline drop-down (the Changes bar, the import review's rename, InfoCatalog's bar and
  lineage table, the editor's bar, the top bar's language, People's roles) keeps the width of its widest option, as the
  native select did, so the field does not change width with the choice (at most 60 options; above, the chosen one).
- **The list lies above every layer, dialogs included (`z-[100]`).** Found by S35-04: the Compare and rich-text dialogs
  are `z-[90]`; at `z-50` the list opened under the dialog's backdrop.
- The guard (`tests/control-style-guard.test.ts`): no `<select>` in any `.tsx` file of `src`, `src/ui` included, and no
  `createElement("select")` (T3: no ESLint rule).
- `scripts/ui-check.ts`: a `<button role="combobox">` counts as a drop-down; its two `selectOption` calls use the helper.
- `e2e/choose.ts`: `chooseOption`, `expectChosen`, `expectChosenLabel`, `chosenValue`, `optionsOf`, `optionLabels`,
  `optionValues`, `expectOptions`. A picker ("Choose a column…") shows no choice after it acts, so `chooseOption` waits
  only for the list to close there.

**Where step 1 was wrong or incomplete**
1. **The specs' reads.** Step 1 counted 105 `selectOption` calls, 29 value checks and 53 option reads. Changed: 107
   `selectOption` calls (105 in specs, 2 in `scripts/ui-check.ts`), 32 value checks and 5 value reads (`inputValue`), 40
   option reads in 20 files (the 53 included `option-…` test ids of other lists, InfoCatalog's `<datalist>` and the
   fixtures' `{ option: true }`), and **seven reads of the native select through the DOM that the greps missed**
   (`HTMLSelectElement`, `selectedOptions`, `.options`: `e2e/slice-01a/helpers.ts` `pickOption`, `slice-36/helpers.ts`
   `chosenText` and `optionTexts`, `S25-03`, `S28-07`, and the MEASURE-only `S7B-16-changes`). In all, 74 files under
   `e2e/` changed (step 1 said about 88 would; the 88 counted files that only name a test id).
2. **S28-07** counted every button inside a `role="group"` as a segment; the figure size option's group now holds two
   drop-down buttons. The check leaves out `[data-slot="select"]`.
3. **S7B-16-changes** (MEASURE only, not in the full run) timed a choice by setting the native select's value; it now
   opens the list before the time starts and clicks the option, so only the choice is timed as before. Not run in this
   step.
4. **S36-01** took 52 s of its 60 s budget locally (each choice now opens a list); it passed in the full run.

**Checks:** `npm run lint`, `npm run typecheck`, `npm test` (3,081 tests) pass. Full run
https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48372008926 on `9e8490d`: attempt 1, part 14 never ran
its tests (the runner failed to install Playwright's browsers, apt exit 100); the failed jobs were rerun in the same run
(attempt 2, part 14 and the report). Merged report: **1,195 passed, 0 failed, 0 flaky, 17 skipped**. Parts (minutes,
heap peak MB): 1 11.2 / 1,501; 2 8.1 / **1,533**; 3 13.7 / 1,446; 4 11.4 / 1,422; 5 5.2 / 1,382; 6 3.7 / 1,030; 7 5.7 /
1,460; 8 2.6 / 884; 9 8.1 / 1,373; 10 5.3 / 1,292; 11 4.8 / 1,362; 12 5.2 / 932; 13 3.4 / 1,294; 14 4.8 / 1,426; 15
11.3 / 1,449; 16 6.4 / 1,464; 17 5.5 / 1,226; 18 2.3 / 949; 19 7.4 / 1,344; no server restart; every part under the
heap rule's 1,700 MB.

### Łukasz's decision on step 2a (9 December 2026)

Step 2a is accepted.
- Search (Łukasz): a list's search matches only the options' own names, never a group's name. A query containing a dot searches within a group: the part before the dot matches the group's name, the part after it the option's name. Examples in "Add an input…": "cust" lists only columns whose own name contains "cust"; "customers." lists every column of the table customers; "customers.em" lists the columns of customers whose name contains "em". Without a match: "No match".
- Technical (Claude's decisions): S36-01: make it reliably fast with the new list (choose through the helper's keyboard path where it can, or split it); raise its budget only if that is not enough, and say which you did. S7B-16-changes (measuring only): run it once on the demo in this step and report its numbers against its earlier ones.

## 15. Step 2b: segments, descriptions, dots, the search (9 December 2026)

**What changed**
- **Segments** (the shared `Segmented`, which now gives each button `data-value`, takes `titles` and `ariaLabel`, and
  marks its group `data-slot="segmented"`): the documentation language in Settings (`seg-workspace-language`), at the
  first organization's sign-up (`seg-create-workspaceLanguage`) and in "New organization…"
  (`seg-new-organization-workspaceLanguage`); the top bar's new workspace's language as EN · PL · DE with the full names
  as titles (T2, `seg-new-workspace-language`, `DOC_LANGUAGE_SHORT`); the preview's zoom (B3, `seg-preview-zoom`); a
  figure's View (B4, `seg-figure-view`); the dictionary's "Width of the definition column" and Model readiness's "Items
  listed per check" (`segments: true` on a numeric `select` option: the value saved is still the number); the
  document's language (`seg-style-language`) and its smallest names (`seg-style-smallestPt`). A segment group is never
  inside a `<label>` (a click on the label text would press the first segment): Settings' `GroupField`, the two
  sign-up forms' `<div>` with `aria-labelledby`.
- **Drop-downs that stay** (as decided): Database with its two disabled "(later)" items (B2); Preview pages, now with a
  line per mode from what was its title, and no title any more (B3, `PREVIEW_TEXTS.modeDescriptions`); a figure's
  Orientation and Rows (B4, the recorded exception).
- **Descriptions** (one line under the option, `SelectOption.description`; a list with descriptions is at least 280 px
  wide): the eight data types and the five roles with B1's exact texts (`LOGICAL_TYPE_DESCRIPTION` in
  `src/domain/types.ts`, `ROLE_DESCRIPTION` in `src/domain/commands/people.ts`), in the attribute panel, People's role
  and the invitation's role; the stereotypes' definitions from the conventions, in the entity panel and in a
  stereotype's removal dialog (the entity panel's option `title` became the line); the preview modes.
- **The concepts' colour dots** in the entity panel's and the frame panel's Concept and in "Delete concept"'s "Move them
  to", in the list and in the closed field.
- **The search** (Łukasz, section 14): the options' own names only; in a list with groups a dot searches within a group
  (`searchOf`, `filterOptions`, unit tests); "No match" when nothing is left. In the column lists an option's name is its
  label, the column with its type ("cust_id int"), as the list shows it.
- **The list is no modal pop-over any more** (found by S7B-16-changes, below): Radix's modal pop-over hides and locks
  everything outside it when it opens and releases it when it closes; on a dense canvas the release restyled the page,
  about 160 ms of the main thread for one choice. Now a transparent catcher under the list (`select-catcher`,
  `z-[100]`, the list `z-[101]`) takes a click outside: it closes the list and reaches nothing else, the press stopped at
  the window in the capture phase, so a dialog around the field stays open (checked on the demo: the Compare dialog stays,
  a canvas click keeps the mapping selected).
- **The e2e helpers** work on segments too (`chooseOption`, `expectChosen`, `expectChosenLabel`, `chosenValue`,
  `optionsOf` with each option's `description`), and `chooseOption` chooses by the keyboard: ↓ opens the list (pressed
  again until the page has hydrated), the arrows step to the option over disabled ones, Enter chooses.
- **S36-01** (Claude's decision, as asked): the trace showed the time is the editor's own (navigation, Paged.js laying
  out after each choice), not the list's, and its `exactPages` helper chose "auto" and "exact" again and again inside a
  retry because the native select lost a choice made before hydration. `exactPages` now chooses once (the helper waits
  for hydration), and the first test is split in two: "New document from it, the model as it was taken, the footer"
  and "the switch at any time" (from a document made through the domain, `documentFromBaseline`). Budget unchanged
  (60 s). Locally, three runs in a row: 28.3 / 29.2 / 30.4 s and 38.8 / 33.6 / 37.3 s (the single test took 51.7 to
  56.9 s); in CI the single test took 27.8 s before slice 49 (run 48325981494) and 29.3 s with step 2a's list.
- **The figure editor's rows:** View's two segments on a row of their own, then Orientation, then Size
  (`figure-row-orientation`): beside the segments, Orientation no longer showed "As the document" whole at 340 px
  (S28-07).

**S7B-16-changes** (measuring only, `MEASURE=1 MEASURE_BUILD=production`, the measurement build, "Performance test"
with its changes, traced, to the screen, median / p95 ms, one sitting each; slice 7b's figures from
`slice-07b-acceptance.md`):

| View | Switch | Slice 7b | Step 2b, modal list | Step 2b, final |
| --- | --- | --- | --- | --- |
| 100 % | Changes on | 41.4 / 102.9 | 36.4 / 79.6 | 36.2 / 74.8 |
| 100 % | Changes off | 23.7 / 32.4 | 21.9 / 29.2 | 24.7 / 28.0 |
| 100 % | Select: import | 30.5 / 45.7 | **195.8 / 239.5** | 38.4 / 64.8 |
| 100 % | Select: all open | 37.8 / 55.2 | **189.1 / 213.6** | 42.0 / 50.1 |
| 100 % | Focus on | 36.2 / 46.4 | 29.6 / 39.6 | 33.7 / 53.2 |
| 100 % | Focus off | 22.5 / 25.3 | 17.8 / 23.8 | 18.2 / 22.7 |
| 30 % | Changes on | 74.7 / 133.0 | 66.2 / 95.9 | 66.4 / 84.6 |
| 30 % | Changes off | 24.0 / 32.5 | 22.8 / 31.7 | 23.1 / 33.3 |
| 30 % | Select: import | 37.6 / 56.8 | **121.5 / 168.0** | 49.9 / 66.4 |
| 30 % | Select: all open | 64.6 / 78.3 | **148.0 / 179.9** | 71.3 / 92.7 |
| 30 % | Focus on | 50.9 / 73.8 | 40.3 / 52.8 | 44.0 / 57.0 |
| 30 % | Focus off | 18.0 / 22.1 | 15.9 / 33.6 | 19.9 / 27.4 |

- The spec now opens the list before the time starts and clicks the option (step 2a); the native select's value was set
  and its `change` sent. So a choice's time includes the list's closing (unmounting it, the focus back on the field).
- **≤ 100 ms to the screen (slice 7b's bar): met** in every case with the final list (medians); the choices are 8 and 12
  ms above slice 7b's at 100 %, 12 and 7 ms at 30 % (main thread 34.8 to 42.2 ms). With the modal pop-over they were
  121 to 196 ms, almost all main thread.
- The final column was measured before the catcher's window listener was added (one more listener, no other change).
- The project home's load (information): response 193.8 ms, shown 297.2 ms (median of seven).

**Where step 1 was wrong or incomplete**
1. **Radix's modal pop-over** (Q1) costs a whole page's restyle on a dense canvas: the list is non-modal with a catcher.
2. **The figure editor's row** (#38): View as segments does not fit beside Orientation at 340 px; three rows.
3. **A segment group inside a `<label>`** would be pressed by a click on the label's text: three fields needed a
   `<div>` with `aria-labelledby` (Settings' `Field`, both sign-up forms).
4. **S36-01's slowness** was the editor's layouts and a retry of two choices, not the list.
5. **The keys of a focused drop-down** (found by S19-01 with the keyboard path): the canvas's arrow keys (nudge the
   selected cards), its Delete, Back and Forward's Alt+← / → and Undo's Ctrl+Z skip a native `<select>` but not a
   button, so ↓ on a drop-down in a panel moved the selected card ("Undone: Move card"). The three rules
   (`ModelCanvas.tsx` `isTyping`, `history-nav.tsx` `isTextField`, `undo.tsx` `isTyping`) skip `role="combobox"` too, and
   the trigger stops the arrows it opens the list with. **Step 1 did not list these rules**; no other reads a `SELECT`.

**Specs run:**
- All 72 spec files that choose through the helpers or read a field that became segments, before the last two changes:
  176 passed, 2 failed (S19-01, item 5 above; S36-01's reader test, a page that did not load in a long local run, as
  S46-06 once in step 2b's first run; it passed the four times after).
- After the catcher's listener and the keys' rule: S19-01 and S36-01 (5 passed), then the 12 files that press keys
  after a choice (53 passed: relationship-ends, S1B-03, S3A-13, S7A-09, S7B-14, S10A-04, S35-04, S39-03, S40-03, S45-03,
  choice-after-undo, S13-08); S36-01 three times in a row (3 × 3 passed); S28-07, S27-02, S46-06 (9 passed).
- The Postgres smoke specs (`e2e/slice-29`, three files) run in CI's Schema workflow on push.
- `npm run lint`, `npm run typecheck`, `npm test` (3,083 tests) pass.

### Łukasz's decision on step 2b (9 December 2026)

Step 2b is accepted.
- Search in column lists (Łukasz): match the column's name only. The type stays visible after the name in grey and is never matched; "int" no longer lists integer columns. The dot rule stays: "customers.em" matches the group's name before the dot and the column's name after it.
- Technical (Claude's decisions): build the column-name search above first, as a small commit. Measure S7B-16-changes again on the final code of step 3 (with the catcher's last listener) and report the table as before.

## 16. Step 3: the details panels (9 December 2026)

**First, the column lists' search** (Łukasz's decision above, commit `2a3b7a0`): an option may carry a `detail`, shown
after its label in grey and never searched; the column and attribute lists (`columnOptions`, `attributeOptions`,
InfoCube's `attributeGroups`, a change's move targets) give the name as the label and the type as the detail. "int"
lists no integer column; "customers.em" still works. S7B-05 and S7B-10 choose by the name now.

**What changed (S49-02)**
- **One density** (`src/ui/components/density.tsx`: `PanelDensity`, `PageDensity`, `useDensity`): the details panel
  (the inspector's body) draws at "panel": the panels' `TextField` and `TextArea`, the shared `Select` and the type's
  parameter fields at 28 px with 12.5 px text (`textareaVariants` got the `sm` size), `Segmented` across the panel's
  width. A dialog is a page again (`DialogContent` wraps its content in `PageDensity`: React's context passes portals).
  InfoDocumenter's editor and every page stay as they were.
- **The title** (B5): `Kind` takes `title` and `mono`, drawn as `PANEL_TITLE` (15 px, 600, `ink`, test id
  `panel-title`) under the kind line, from the stored name: entity, attribute, frame, label, requirement ("{key}
  {name}"), relationship ("{from} and {to}", was 16 px), source table and column (mono, were a separate `h2`), source
  system; selection, bundle and "Nothing selected" keep their own `h2` at 15 px; both mapping panels keep their two
  pills; a note has none. The kind lines' words are unchanged (the PRD's example "Entity · Object" would be new
  wording; not built).
- **Sections:** in a panel `Fold` and `Section` are 13 px semibold `ink` with a hairline above; a fold's count is a
  `Chip` (`fold-count`). Elsewhere (the editor's folds) as before.
- **Hints:** `Hint` is 12 px `ink-3`; the stereotype's description stands under both fields at the panel's width; the
  frame's "Stands for" line is a hint.
- **No text under 12 px in the panels:** 33 places in 16 files (`text-[10px]` to `text-[11.5px]` → `text-small`),
  `ROW_PHYSICAL`, the kind line, and the `text-label` token 12 px (T1: menus' heads, the picker's, the help page). Left
  alone: the attribute row's drag grip `⋮⋮` (a glyph, aria-hidden).
- **Specs:** S20-04 (the checks box after the kind line *and* the title, slice 20's order otherwise kept).

**Screens** (`.data/ui-check/slice-49-panels/`, before and after on the demo at 1,440 px, light: `pair-entity.png`,
`pair-attribute.png`, `pair-frame.png`, `pair-relationship.png`, `pair-mapping.png`, `pair-source-table.png`).

**ui:check** (`slice-49-step3`, every canvas and star screen, the delete and rich-text dialogs, 1,280 / 1,440 / 1,920
px, light and dark): 0 overlaps, 0 spills, 0 words run together, 0 past the edge, 0 cut text; the small targets are all
spaced (WCAG 2.5.8's exception), none reported.

**S7B-16-changes on step 3's code** (with the catcher's listener; to the screen, median / p95 ms):

| View | Switch | Slice 7b | Step 2b final | Step 3 |
| --- | --- | --- | --- | --- |
| 100 % | Changes on | 41.4 / 102.9 | 36.2 / 74.8 | 39.3 / 90.3 |
| 100 % | Changes off | 23.7 / 32.4 | 24.7 / 28.0 | 22.9 / 41.3 |
| 100 % | Select: import | 30.5 / 45.7 | 38.4 / 64.8 | 41.4 / 89.3 |
| 100 % | Select: all open | 37.8 / 55.2 | 42.0 / 50.1 | 47.9 / 59.8 |
| 100 % | Focus on | 36.2 / 46.4 | 33.7 / 53.2 | 33.1 / 80.1 |
| 100 % | Focus off | 22.5 / 25.3 | 18.2 / 22.7 | 25.2 / 36.0 |
| 30 % | Changes on | 74.7 / 133.0 | 66.4 / 84.6 | 73.7 / 106.6 |
| 30 % | Changes off | 24.0 / 32.5 | 23.1 / 33.3 | 23.9 / 30.4 |
| 30 % | Select: import | 37.6 / 56.8 | 49.9 / 66.4 | 49.1 / 60.0 |
| 30 % | Select: all open | 64.6 / 78.3 | 71.3 / 92.7 | 74.1 / 91.9 |
| 30 % | Focus on | 50.9 / 73.8 | 44.0 / 57.0 | 45.0 / 58.5 |
| 30 % | Focus off | 18.0 / 22.1 | 19.9 / 27.4 | 19.2 / 33.0 |

Every median under the 100 ms bar; the project home's load (information): response 211.7 ms, shown 403.5 ms.

**Where step 1 was wrong or incomplete**
1. **Fold and Section are shared with InfoDocumenter's editor** (Q4 said "`fields.tsx`"): the new look applies only at
   the panel's density, so the editor keeps its layout.
2. **Dialogs inherit a panel's context** through portals: `DialogContent` resets to page density.
3. **The checks box's place** (slice 20's S20-04) is now after the title.
4. **Two fields are not the shared input:** the Labels box (34 px, chips inside) and the rich-text Definition's preview
   keep their heights; making them 28 px would change how they work, not only their size.

**Full run** https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48423316188 on `054b8eb`: **1,196 passed, 0
failed, 0 flaky, 17 skipped**. Parts (minutes, heap peak MB): 1 10.0 / 1,467; 2 11.9 / 1,231; 3 10.6 / **1,882**; 4 8.9
/ 1,649; 5 5.6 / 1,390; 6 2.3 / 823; 7 6.4 / 1,478; 8 2.8 / 955; 9 5.3 / 1,491; 10 4.9 / 1,190; 11 5.2 / 1,332; 12 3.6 /
1,203; 13 3.7 / 1,166; 14 6.0 / 1,332; 15 8.7 / 1,684; 16 8.0 / 1,280; 17 6.0 / 1,287; 18 3.2 / 980; 19 6.7 / 1,181; no
server restart. **Part 3 above 1,700 MB once** (the run before, 48419671692 on `ebb3fee`, the same code but S20-04:
1,456 MB; step 2a's: 1,446 MB): under 1,900 MB, so not cut now (the heap rule: cut after two full runs in a row above
1,700 MB); the next full run decides. The run before (48419671692) failed only S20-04 (item 3 above).

### Łukasz's decision on step 3 (10 December 2026)

Step 3 is accepted.
- Kind line (Łukasz): the entity's kind line names its stereotype: "Entity · Object", "Entity · Link", "Entity · Dictionary" and so on, from the stored stereotype; it follows a change of the stereotype once saved. Other panels keep their kind line as it is.
- Two more items for step 4 (Łukasz, from a check of the branch on the demo): the open Concept list shows no colour dot per option, only the closed field does, although step 2b's report said the list has them: add the dot to every option of the open list in every concept field, with a screenshot of the open list. Heap: part 3 peaked at 1,882 MB in the last full run: cut part 3 into two parts now (not waiting for a second run above 1,700 MB) and report the new parts' peaks.

## 17. Step 4: the left panel (10 December 2026)

**First, the three items of Łukasz's step 3 answer** (commit `0096e23`):
- **The kind line** names the stored stereotype ("Entity · Object", from `e.stereotype`, so a change shows once saved); a
  fact or a dimension (a role, no stereotype) keeps "Entity".
- **The concept squares in the open list:** they were there but drew nothing: an inline `<span>` inside an inline
  wrapper has no width or height (the closed field showed its square only because it sits in a flex row). Step 2b's
  report claimed the list had them without looking. The square is `inline-block` in a flex wrapper; the new spec
  S49-02 checks every option's square is 8 × 8 px.
- **Part 3 cut in two** at `slice-04b1` (after `slice-04a`, where its heap grew most in run 48423316188): twenty parts
  (`e2e/parts.ts`, `tests/e2e-parts.test.ts`, `scripts/e2e.ts`, CLAUDE.md).

**What changed (S49-03)**
- **The tabs** (`src/app/_panels/left-tabs.tsx`, `LeftTabs`; the rule `tabsInRow` in `src/ui/tabs-fit.ts`, unit tests):
  one row filling the panel (`tabsListVariants`/`tabVariants` density `left`: 12.5 px, 32 px, a share each, never
  narrower than the name); the tabs that do not fit go into "More ▾" (`button-tabs-more`, a Radix menu,
  `menu-item-tab-{id}`), the last ones first, the chosen tab always in the row; widths from a hidden measuring row and the
  row's width through one ResizeObserver, never read in a commit; ← → Home End between the row's tabs; the chosen tab
  remembered by the browser (T4, `infomapper:left-tab`, read after mount in `PanelsProvider`). At the default 264 px all
  four tabs fit (slice 37's promise): 4 px of padding a tab, 8 px of inset a side.
- **The trees** (`left-panel.tsx`): `GroupHead` 13 px semibold `ink` with its square, the count a `Chip`
  (`tree-count`), the arrow 16 px in a 20 px square darker on hover; children 16 px right of their head's square
  (48 px; under a head one level down, a schema or a Cube concept, 64 px); a schema's head is a `GroupHead` too (mono);
  a tree item's name wins (`ROW_NAME_WINS`), its stereotype or type giving way; no text under 12 px in the trees.
- **Folding:** one toggle (`button-fold-all`, a box with − or +, "Fold all groups" / "Open all groups (or Alt+click a
  group)") replaces "Collapse all" and "Expand all"; Alt+click on a head folds every group when it was open, opens
  them when it was folded; each head's tooltip ends with "Fold {name}. Alt+click: all groups." (after a concept's
  definition); during a search the toast "Clear the search to fold groups." as before.
- **ui:check** takes `--left-width <px>` (the side panels' cookie) and chooses a tab from "More ▾" when it is not in
  the row.
- **Specs:** S49-02 (the kind line, the title, the squares), S49-03 (the tabs at 520 and 200 px, More, the keyboard,
  the tab after a reload; the toggle and Alt+click); S43-01 and S43-02 (a concept head's tooltip with the fold line,
  `withFold`); S1A-07 (after a reload the remembered tab is the one chosen before: it opens the Model tab).

**Screens** (`.data/ui-check/slice-49-left/`, the demo at 1,440 px, light): `sheet-tabs-200.png` (the four tabs at the
panel's minimum, and "More ▾" open), `sheet-tabs-520.png` (at its maximum), `sheet-tree-and-concepts.png` (the Model
tree open and folded, the open Concept list).

**ui:check** (`slice-49-left-200` and `slice-49-left-520`: the four tab screens and the canvas screens, 1,280 / 1,440 /
1,920 px, light and dark): 0 overlaps, spills, words run together, past the edge or cut text; no unspaced small target.

**Full run** https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48485987992 on `840e4a8`, twenty parts:
**1,199 passed, 0 failed, 0 flaky, 17 skipped**. Parts (minutes, heap peak MB): 1 13.9 / 1,401; 2 7.8 / 1,638; 3 5.0 /
1,324; 4 5.3 / 1,420; 5 8.1 / **1,646**; 6 5.7 / 1,492; 7 3.4 / 879; 8 8.1 / 1,200; 9 2.5 / 1,057; 10 7.4 / 1,340; 11
3.9 / 1,239; 12 4.6 / 1,249; 13 3.5 / 1,148; 14 3.3 / 1,246; 15 4.8 / 1,355; 16 10.8 / 1,364; 17 7.2 / 1,192; 18 5.2
/ 1,141; 19 3.1 / 698; 20 5.2 / 1,518; no restart; every part under 1,700 MB. The old part 3 is now parts 3 (1,324)
and 4 (1,420).

**Where step 1 was wrong or incomplete**
1. **"Four tabs fit a 264 px panel"** held only at 12 px text with no padding of their own: with 12.5 px and 6 px a side
   the Cube tab went into "More" at the default width (S15-06, S15-16). 4 px a side and an 8 px inset fit them.
2. **T4 changes what a reload shows:** the remembered tab, not Model (S1A-07).
3. **The 16 px indent at the panel's minimum (200 px)** leaves a tree item's name little room; the names win over the
   stereotype or type now, but a requirement row (key, name, coverage bar) shows no name at 200 px (question below).
4. **A concept head's tooltip** is its definition and the fold line (S43's specs read it whole).

### Łukasz's decision on step 4 (10 December 2026)

Step 4 is accepted.
- Requirement rows at a narrow panel (Łukasz): below a left panel of about 240 px, a requirement row hides its coverage bar so its name shows; the coverage stays in the row's tooltip and in the requirement's panel. The 16 px indent stays the same in every tree.
- Two faults found by Claude at a 200 px left panel, fixed first as a small commit with screenshots at 200 px of Model, Cube and Requirements: (1) group head names are cut while space is free (Model "Custo..." and "Refere...", Cube "Dim Custo...", about 60 px empty after the count chip): a head's name takes all the room left after its arrow, square and count chip; (2) an extra that does not fit whole is shown cut (a stereotype as "O..." next to "Customer A..."): an extra after a name (stereotype, type, "cols" count, coverage bar) gives way to the name and is hidden when it does not fit whole; it is never shown cut.

## 18. Step 5: the homes (10 December 2026)

**First, the two faults at a 200 px left panel** (commit `6a2b1dc`, screens in `.data/ui-check/slice-49-left-fix/`): a
group head's name takes all the room after its arrow, square and count chip (the head's tools lie over its end and show
on hover, opacity only); an extra after a name (stereotype, type, "cols" count, coverage bar) shows whole or not at all,
never cut; below a tree about 228 px wide (a left panel of about 240 px) a requirement row hides its coverage bar, which
stays in the row's tooltip and in the requirement's panel. The 16 px indent is unchanged.

**What changed (S49-04)**
- **One path** (B7, B8, LF-17): the top bar's path ends where the person is. On the workspace home it ends at the
  workspace (no project switcher); on a project's pages at the project; on a document's pages "Documentation ›
  {document}" stand in the path (`path-trail`, links, the last with `aria-current`). The second row
  (`nav-breadcrumbs`, `breadcrumbs.tsx`) keeps Back, Forward, the catalog's way back and on a canvas the view chips; it
  has no crumbs. A project is opened from its tile and made from "New project" on the workspace home.
- **The workspace home:** section headings 13 px semibold ink (both homes); a project tile draws its first canvas no
  other project shares, else its first (`ownFirstCanvases`, `src/domain/model/thumbnail.ts`, unit test); "Other
  workspaces" rows with the name first and "archived" as a chip right after it.
- **Settings** in one column up to 760 px: General; Modules (InfoCube, InfoDocumenter and InfoCatalog side by side
  where they fit, `box-modules`, with one line on who turns them on); Methodology (Data Vault 2.0); Process (four-eyes
  only, B10, `box-process`); Model conventions (one line and the link). Archive on Overview and Organization access in
  People unchanged.
- **People:** the invite's e-mail field about 360 px (at least 240).
- **Metadata conventions:** a definition is a one-line field that grows with its text (`TextArea`'s `grow`:
  `field-sizing: content`, and where the browser lacks it, Firefox, the height set from the text, T5).
- **The project home:** Canvases first in the left column under the stats, "+ New canvas" and "Add from another
  project" as small buttons beside the heading (no add tile); then Model consistency and Model checks as compact lists:
  one line per group (its severity, name and count chip), High groups open, the others opened by a click, the open
  groups kept per project for the tab (`sessionStorage`, `infomapper:checks-open:{project}`, T6; `check-fold.tsx`). A
  shut group keeps its lines in the page, hidden. The canvas tabs' counts are chips close to the name.

**Screens** (`.data/ui-check/slice-49-homes/`, the demo at 1,440 px, light; `before/` from `6a2b1dc`, `after/` from
`b0b126b`): `pair-ws-overview.png`, `pair-ws-settings.png`, `pair-ws-people.png`, `pair-ws-conventions.png`,
`pair-project-home.png` (each before beside after).

**ui:check** (`s49-step5`: the workspace home, its five tabs and the project home, 1,280 / 1,440 / 1,920 px, light and
dark): 0 overlaps, spills, words run together, past the edge or cut text; the small targets (a document's name link,
the module check boxes, a label's pin) are spaced, as before.

**Specs that change** (all on the old crumbs, the workspace home's project switcher or the old layout):
S0-02, S0-04, S0-06, S0-07, S0-08, S0-11 and slice 0's `createFromSwitcher` (a project from the workspace home's tile);
S6A-02 (Tab from Back and Forward to the first chip); S6A-06 and S6A-08 (the chips fold in a 540 px column, below);
S6B-01 (the project from its tile); S6B-07, S6B-08, S6B-08-edit, S6B-10, S6B-browsers (the project home's tab);
S6B-09 (the buttons before the chips); S7B-13, S7B-14, S7B-15, S20-02, S22-05 (a group opened before its line,
`openGroup` in slice 20's helpers; S7B-15 counts no button but the groups' folds); S9-06, S9-09, S12A-02 (the project's
name in its switcher); S12B-08 (the thumbnail rule); S16-10 (a link: the project home's tab); S25-01 (InfoDocumenter's
box after InfoCube's, beside it); S25-03, S25-07 (`path-trail`); S39-05 (the workspace home from its menu).

**Full runs**
- https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48501862505 on `b0b126b`: 1,197 passed, **2 failed**
  (S6A-06, S6A-08: "+{n}" never showed), 17 skipped. Without the crumbs the four chips fit the 676 px row at 1,280 px.
  Fixed in `6e35a7f`: the specs switch the states at 1,280 px and narrow the window to 1,144 px (a 540 px column); S6A-08
  turns Focus on from the toolbar's More, where it is at that width.
- https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48505734161 on `6e35a7f`, twenty parts, about 16
  minutes: **1,199 passed, 0 failed, 0 flaky, 17 skipped**. Parts (minutes, heap peak MB): 1 9.5 / 1,441; 2 11.7 /
  1,326; 3 5.6 / 1,184; 4 6.1 / 1,339; 5 11.4 / 1,315; 6 4.6 / 1,524; 7 3.5 / 880; 8 7.0 / 1,387; 9 3.6 / 1,183; 10 5.5
  / 1,559; 11 4.7 / 1,341; 12 6.7 / 1,207; 13 5.1 / 971; 14 4.9 / 1,223; 15 5.6 / 1,286; 16 8.9 / **1,678**; 17 5.3 /
  1,553; 18 5.9 / 1,170; 19 2.5 / 801; 20 7.5 / 1,427; no restart; every part under 1,700 MB.

**Where step 1 was wrong or incomplete**
1. **B8 reaches further than S0-02 and S0-04:** every spec that made or opened a project through the project switcher
   while on the workspace home (S0-06, S0-07, S0-08, S6B-01 and slice 0's helper), since a new workspace and the sign-in
   land there.
2. **The crumbs were a way to navigate in 14 specs**, not only something read; the project home's tab, the switchers'
   menus and `path-trail` replace them.
3. **Without the crumbs the view chips fold only in a canvas column under about 586 px**, where the toolbar has already
   moved Focus into "More" (595 px): "+{n}" is now rarely seen at common widths (S6A-06, S6A-08).
4. **T6's shut groups** hide lines that seven specs click, and add buttons to a section S7B-15 checked had none.
5. **The thumbnail rule** changes what S12B-08 read: the two projects no longer share one drawing.

### Łukasz's decision on step 5 (10 December 2026)

Step 5 is accepted.

## 19. Step 6: Back in the details panel (10 December 2026)

**What changed (S49-05, AC-5, Q8, B9)**
- **The buttons:** ‹ and › at the right end of the panel's kind line, after "Show on canvas" (`PanelBackButtons`,
  `src/app/_panels/panel-back-buttons.tsx`, drawn by `Kind` only inside the details panel; 24 px icon buttons). Greyed
  when there is nowhere to go ("Back: nothing selected before", "Forward: nothing to go forward to"); else "Back to
  {name}" / "Forward to {name}", with " (on {canvas})" when it opens another canvas. Shown in every panel, the Overview
  (nothing selected) too.
- **The history** (`src/ui/panel-back.ts`, pure, unit tests): a step is `{ canvasId, target, name }`, the target the
  object itself (a card or a row recorded as its entity, table, attribute or column; mappings, relationships,
  requirements, labels, source systems, frames, notes, InfoCube's dimensional mappings as themselves); at most 50; a new
  selection after going back drops the forward steps; the same object again, or seen on another canvas, is no step
  (the step takes that canvas); several items, a bundle and nothing selected are none; deleted objects are skipped.
  Kept in localStorage `infomapper:panel-back:{workspace}:{person}`, read after hydration, never sent to the server, not
  written in the example's window.
- **Going** (`usePanelBack`, `src/app/_panels/panel-back.tsx`, in `Inspector`): the step's own canvas while it still
  shows the object, else this canvas when it does, else the one that shows it best (`bestCanvas`); an object on no canvas
  opens its panel here. On this canvas as a click (`ui.show`; a frame or a note by `ui.showPlace`); on another canvas,
  or another project's, `leaveForJump` and slice 47's arrival addresses, with "Switched to the project …".
- **A frame's arrival** `?frame=<id>` (`focusFrameId`, `ModelCanvas`): selected and centred at the view's zoom; a gone
  frame is said as a history place ("That frame is no longer on this canvas.").
- **B9:** `SelectionHistory` marks the selection a traversal applies (`src/canvas/selection-origin.ts`) and the panel
  records nothing for it; a ‹ on this canvas is a selection and so a place of the browser's history; a ‹ to another
  canvas opens a page, which the browser's Back leaves. Back and Forward above the canvas are unchanged.
- **A column's panel:** the table's chip in "Column of {table}" shrinks with an ellipsis beside the buttons (its full name
  in its title and on the line below); ui:check found it under "Show on canvas" otherwise.

**Screens** (`.data/ui-check/slice-49-back/`, the demo at 1,440 px, light; the title drawn as a box, since a screenshot
holds no native tooltip): `2-header-back-tooltip.png` ("Back to Customer"), `3-header-back-elsewhere.png` ("Back to
Order Line (on Order lines & products)"), `4-before-switch.png` and `5-after-switch.png` (‹ opened "Order lines &
products" with Order Line selected and centred; › "Forward to Customer (on Customer & orders)").

**ui:check** (`s49-step6`, `s49-step6b`: the canvas and every panel screen, 1,280 / 1,440 / 1,920 px, light and dark): 0
overlaps, spills, words run together, past the edge or cut text after the chip's fix; the small targets are spaced.

**Specs:** S49-05 (three tests: one canvas with the tooltips, greyed buttons, forward dropped, the same object again, a
reload and a deleted object; another canvas with the object selected and in view and B9 both ways; a frame on another
canvas by `?frame=` and another person's empty history). The selection history's, slice 47's and the panels' specs pass
unchanged (56 run locally).

**Full run** https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48528317222 on `5ecb5c4`, twenty parts,
about 19 minutes: **1,202 passed, 0 failed, 0 flaky, 17 skipped**. Parts (minutes, heap peak MB): 1 9.3 / 1,431; 2 8.3 /
**1,701**; 3 4.2 / 1,054; 4 7.7 / 1,210; 5 11.2 / 1,414; 6 5.2 / 1,504; 7 3.6 / 878; 8 6.4 / 1,417; 9 2.5 / 1,067; 10
6.5 / 1,475; 11 6.5 / 1,198; 12 7.1 / 1,299; 13 5.1 / 979; 14 3.1 / 1,305; 15 4.1 / 1,417; 16 8.1 / 1,269; 17 6.5 /
1,275; 18 7.2 / 1,297; 19 3.1 / 864; 20 7.0 / 1,397; no restart. Part 2 passed 1,700 MB once (1,326 in step 5's run):
by the heap rules it is cut after a second run in a row above 1,700 MB.

**Where step 1 was wrong or incomplete**
1. **"The panel has no header"** (Q8's facts) was true before step 3; the buttons went into the kind line as step 3's
   proposal 1 said, the only header the panel has.
2. **A card placed from the tree** is selected before the page knows the card: the step is recorded once the card
   arrives (by the object, not the selection), or such a selection was lost.
3. **The browser's Back restores a selection without a panel step** (B9), so after it the panel's ‹ may name a step
   older than what is shown. This is B9 as decided; S49-05 shows it.
4. **The column panel's chip** had no room beside the buttons (above).

### Łukasz's decision on step 6 (10 December 2026)

Step 6 is accepted.

## 20. Step 7: the bus matrix (10 December 2026)

**What changed (S49-06, AC-6, Q9)** (`src/modules/infocube/app/bus-matrix-dialog.tsx`)
- **The whole screen, an overlay:** the same Radix dialog drawn at `inset-0` (no radius, no route, no history step).
  "← Back" (`button-bus-close`, `BUS_MATRIX_TEXTS.back`) and Esc close it; the canvas under it keeps its selection, view
  and address. Esc is caught on the window in the capture phase, as the help's "?" does: through Radix alone it also
  reached the canvas, which cleared the selection (S49-06 found it).
- **Dimensions as columns 32 px wide:** one upright line each (`writing-mode: vertical-rl`, turned 180°), the name (at
  most 160 px, then an ellipsis) and its SCD type after it; the head's tooltip is "{name} · {type}". Two upright lines
  side by side in 32 px did not work: upright glyphs sit off the line's middle, so the second line reached into the next
  column and was hidden or cut (tried and dropped).
- **Facts as rows** with their grain; the facts' column sticky on the left (220 to 260 px), the heads sticky on top,
  inside the overlay's scroll box. A cell's dots are 24 × 24 px targets, stacked when a fact relates to a dimension in
  two roles (Dim Date in Fact Sales; side by side they were 14 px and crowded).
- **"Used by"** under each column, upright, its words as before ("2 facts conformed", "1 fact", "unused").
- **The crosshair:** one `mouseover` on the table sets `data-hl` on the hovered cell ("cell", `im-line`) and on its
  row's and column's cells ("line", `im-hover`); `mouseout` past the table clears them. No React render per hover.
- **Clicks as before:** a name opens its entity, a dot its relationship, and the matrix closes.
- **No text under 12 px** in the matrix (the type and "Used by" at 12 px).

**The 30-dimension fixture:** `addWideBus` (`src/modules/infocube/data/wide-bus.ts`): the concept "Wide bus" with 30
dimensions and 8 facts beside the Sales star (each fact uses the first four dimensions and a stride of the rest; the
last three unused). Test and check data only: slice 49's fixtures (`seed: "wide"`) and `npm run ui:check --
--wide-bus` (the check's own file); never the seed, the demo or KB.

**Screens** (`.data/ui-check/slice-49-bus/`): `bus-demo-1440.png` (the demo's matrix, ui:check's data), `bus-wide-1440.png`
(33 dimensions and 10 facts at 1,440 × 900, no sideways scrolling), `bus-wide-hover.png` (Fact Returns × Dim Store
hovered), `bus-wide-1440-dark.png`, `bus-star.png` (slice 15's star).

**ui:check** (`s49-step7-demo` and `s49-step7-wide`, the matrix at 1,280 / 1,440 / 1,920 px, light and dark): 0
overlaps, spills, words run together, past the edge or cut text; the small targets (the facts' names, 19 px tall) are
spaced.

**Specs run** (no full run in this step):
- S49-06 (two tests): the wide bus at 1,440 px (the whole screen, 33 heads and 10 facts, no sideways scrolling, a
  head 32 px wide and upright with its tooltip, sticky axes, "Used by", the crosshair and its clearing); the star
  (← Back and Esc keep the selection, the view and the address).
- InfoCube's specs and slice 49's: slices 15a, 15b, 15c, 15d, 18, 19, 22 and 49 without the measuring and screen specs,
  95 tests: 94 passed, 1 failed (S15-01, its sign-in timed out as the run's first test on a cold server), which passed
  three times in a row on its own. After the layout's last changes the matrix's own specs again: S49-06, S15-16, RP-10,
  S19-05, 7 passed.
- lint, typecheck, `npm test` (3,099 passed).

**Where step 1 was wrong or incomplete**
1. **"Esc closes it (Radix)"**: Radix closes it, but the canvas's own Esc (a window listener) then cleared the selection;
   the matrix catches Esc itself.
2. **"The SCD type under the name"** in a 32 px upright column: under the name means after it on the same upright line;
   two lines side by side did not fit (above).
3. **Two dots in one cell** (a dimension in two roles) needed stacking for 24 px targets.
4. **The demo's star has 3 dimensions in slice 15's fixtures** (5 in the full demo): the fixture shows 33, not 35.

### Łukasz's decision on step 7 (10 December 2026)

Step 7 is accepted, with one fault found by Claude on the demo: in the bus matrix the facts' grain ("One sales order",
"One order line") and the head "grain" were 10 px, although the report said no text in the matrix was under 12 px. Fixed
first in step 8.

## 21. Manual acceptance on KB (Łukasz, on `dev`'s preview after the merge, with his own account)

Short and in click order. KB is changed only by Łukasz's own clicks; Claude never opens it.

**AC-1 Drop-downs**
1. Open a canvas of "Kanton Basel" and click an entity's card. In the details panel open **Stereotype**: the app's own
   list with a line under each option; choose another and back (Ctrl+Z undoes it).
2. Open **Concept**: a colour square before each concept. Click an attribute row: open **Data type**: a line under each
   type; with ten or more options a list has a search (e.g. a mapping's "Add an input…"): type part of a name, then a
   name with a dot ("customers.em").
3. Workspace home → **People**: open a person's role: a line under each role.
4. **Documentation** → a document's editor: open **Model state**. **Settings**: the documentation language as three
   segments EN · PL · DE.

**AC-2 Details panels**
5. Select in turn an entity, an attribute, a frame, a relationship, a mapping and a source table: each panel starts
   with its kind line and the name under it; fields 28 px; section heads with a line above and a count chip.
6. Drag the details panel's edge to its narrowest and widest: nothing overlaps or is cut.

**AC-3 Left panel**
7. Drag the left panel to its narrowest: tabs that do not fit wait under **More ▾**; the chosen tab stays in the row.
   Widest: all four tabs in one row. Reload: the same tab is chosen.
8. In Model and Sources click the box above the list (fold all, then open all); Alt+click a group's head.

**AC-4 Homes**
9. Workspace home: the top path ends at the workspace (no project name). Look at **Overview**, **Settings** (one column:
   General, Modules, Methodology, Process, Model conventions), **People** (the invite's e-mail field), **Metadata
   conventions** (a long definition grows as you type).
10. Open a project's tile: Canvases first with "+ New canvas" and "Add from another project" beside the heading; Model
    consistency and Model checks one line per group, High open; open a Normal group, open a canvas, come back with the
    Home tab: the group is still open.

**AC-5 Back in the panel**
11. Select an entity, then one of its attributes, then press **Show on canvas** for something shown on another canvas.
12. In the details panel press ‹ twice (hover first: "Back to … (on …)") and › once: the canvas switches and the object
    is selected and in view.
13. Reload the page and press ‹ again: the history is still there.

**AC-6 Bus matrix**
14. Left panel → **Cube** → **Bus matrix**: the whole screen; scroll, hover a dot (its row and column tinted), press
    **← Back**; open it again and press Esc: the canvas and its selection as before. Open it once more and click a
    dimension's name: its entity is selected.

**AC-7 Small items**
15. Click three "?": a panel term (e.g. "Calculated from"), InfoCube's module "?", and the one after **Baselines (n)**
    (16 px, close to the tab's text).
16. Switch to the Dark theme once (person's menu) and look at a canvas, a panel and a home; switch back.
17. Open an existing document, make a version as before (Print / PDF or Markdown) and compare it with one made before
    the slice: the same.

### Łukasz's approvals (10 December 2026)

Approved by Łukasz on 10 December 2026: D-102, D-103 and AD-47 as written in `docs/decisions.md`; React Flow's
attribution link stays as the second exception to the 12 px rule (beside the drag grip "⋮⋮"). No `pg:backup` is needed
before this merge (no migration; Łukasz's decision).

## 22. Step 8: the closing (10 December 2026)

**First, the fault in step 7:** the bus matrix's grain and the head "grain" were bare `<small>` elements, which the
browser draws at 80 % (10 px). Both are 12 px now.

**The 12 px rule as a measurement:** `npm run ui:check` reports every visible text whose computed font size is under
12 px ("Text under 12 px" in `report.md`, `smallText` in `report.json`: screen, element by its nearest test id, size,
text). Left out: what scales with the canvas's zoom (React Flow's viewport: cards, lines, pills), generated documents,
and text something else lies over (a dialog, a drawer, a pop-over; added after the first count, which also counted
the canvas behind the bus matrix). It also opens three panels it did not before: the frame's (by `?frame=`, a frame
added to its own data), the label's and the source system's.

| At 1,440 px, light, the slice's screens | Views | Texts under 12 px |
| --- | --- | --- |
| Before (the first collector, covered text counted) | 49 | 928 |
| After | 50 | 38 |

The 38 are the two agreed exceptions only: React Flow's attribution link, 9 px, on the 28 canvas views (a library's,
kept as its licence asks; already a named exception of ui:check), and the drag grip "⋮⋮", 11 px, in the attribute
order list (10 views). The other widths found the toolbox's result hints (11 px), fixed. **Fixed** (to 12 px): the status
bar, the Overview's head, the server badge, the account's initial and the people's initials, the object browser's
hint, the homes' counts, keys, meta lines and badges, the menus' hints (`kbd`), the Data Vault chip, the import
wizard's step numbers and its file line, the delete dialog's impact table, InfoDocumenter's Documentation tab and its
editor (the Sections head, the document row, the add-section types, option hints, the figure editor, the style
panel's hints), the toolbox's results, the bus matrix's grain.

**The Baselines tab's "?":** a 16 px icon (`HelpTerm`'s `large`) 4 px after "Baselines (n)", its 24 px target starting
where the text ends (the tab row's 20 px gap taken back); S49-07 measures the icon, the gap and the target.

**Help** (D-101): "Projects and canvases" (a project from its tile on the workspace home; the path ends at the project on
its pages), "The panels and the object browser" (the tabs' "More ▾" and the remembered tab, the fold toggle and Alt+click,
the panel's kind and name), "Search, Back and Forward" (the details panel's ‹ ›, apart from the browser's Back).
"Organizations and workspaces" reads right as it is; no figure changes (they draw the canvas only); every "?" stays at
its label; the help tests pass. `docs/help/README.md` notes the change and the bus matrix's new layout for Help 3.

**ui:check** (the slice's screens: the canvas and every panel and dialog opened from a panel, the left panel's four
tabs, both homes and every workspace tab, the document editor's screens, the import wizard, the star and the bus matrix
on the demo and on the wide fixture; 1,280 / 1,440 / 1,920 px light and dark and 390 px light, 338 views): 0 overlaps,
spills, controls past the edge or cut text. Two findings fixed after it: "words run together" on `star-picker` (the
concept picker, not a Radix pop-over, was not counted as covering the tree under it: ui:check now treats a shown picker
as a cover) and 8 small targets not spaced on `editor-dict-options` (the option check boxes in rows under 24 px, there
since slice 48; now `CHECK_LABEL`'s rows); those three screens again at every width: clean.

**Specs added:** S49-01 (AC-1: the list, descriptions, the keyboard, the search, "No match", segments), S49-04 (AC-4: the
path, a heading, Settings' order, People's e-mail, a definition's one line, the project home's order, the checks' groups
kept after a reload, the tabs' count chips), S49-07 (AC-7). S49-08 ("nothing breaks") is the full run below.

**Documents:** no file that builds a document changed in this slice (the document domain, its CSS and renderer, the
canvas's drawing rules, the Markdown); the editor's controls only.

**Docs:** D-102, D-103 and AD-47 in `docs/decisions.md`, with notes on D-38 (the row under the top bar has no crumbs)
and AD-07 (where the path ends); `inventory-prototype-vs-app.md` (Design 3: done and deliberate differences);
`known-limitations.md` (the panel's history per browser, a frame checked on arrival, what the 12 px measurement leaves
out, upright text); README (slice 49); `docs/help/README.md`. `docs/prd/slice-49-prototype.html` removed.

**Full runs**
- https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48551781499 on `7a44712`: part 14's runner failed to
  install Playwright's browsers (apt exit 100, as in step 2a); the other 1,163 passed, 0 failed. Not rerun: the specs
  S49-01 and S49-04 came after it.
- **https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48558614957 on `650dfa4`:** attempt 1, part 12 hit
  the same runner fault; the failed jobs were rerun in the same run (attempt 2: part 12 and the report). Merged report:
  **1,209 passed, 0 failed, 0 flaky, 17 skipped.** Parts (minutes, heap peak MB): 1 11.2 / 1,409; 2 11.9 / 1,406; 3 6.9
  / 1,007; 4 6.3 / 1,288; 5 11.2 / 1,268; 6 6.7 / 1,446; 7 3.0 / 1,029; 8 7.9 / 1,156; 9 2.9 / 1,074; 10 6.1 / 1,450; 11
  6.1 / 1,241; 12 4.6 / 1,390; 13 5.2 / 1,003; 14 3.7 / 1,309; 15 6.0 / 1,326; 16 8.9 / 1,149; 17 5.2 / 1,507; 18 7.5 /
  1,273; 19 3.1 / 723; 20 5.8 / **1,569**; no restart; every part under 1,700 MB. Part 2 (1,701 MB in step 6) is at
  1,406 MB, so not cut; part 5 reached 1,717 MB in the run on `7a44712` and 1,268 MB here: no part above 1,700 MB in two
  runs in a row.

**Where step 1 was wrong or incomplete**
1. **The 12 px sweep** was larger than the panels: 928 texts on the slice's screens, most of them shared pieces (the
   status bar on every canvas view, the top bar's badge and initial) and InfoDocumenter's editor.
2. **The PRD's acceptance specs** S49-01 and S49-04 were covered by the earlier specs each step changed, without files
   of their own until this step.
3. **ui:check's covers** missed the app's own picker, so it reported words run together that no one sees.
4. **The Baselines "?"** needed its icon size as an option of the shared "?" (`large`), not a change of every "?".

**Before the merge (10 December 2026): a fault Claude found on the demo.** On Order management's project home "1
canvas" in "Other projects" was 11.5 px (`getComputedStyle`, outside the canvas's viewport); now 12 px. **Why ui:check
missed it:** its small-text measurement read only the text inside the window, and "Other projects" lies below the fold
of the project home's second column. It now reads the whole page: text the person reaches by scrolling counts, left out
only behind an open modal dialog (inside the window the covers rule stays), and it names the element's whole text. The
star's project home (Order management) is a screen of its own (`project-home-star`). Proof on both project homes at
1,440 px light: with the old size put back, 1 text under 12 px on each; with the fix, 0. Over every screen at 1,440 px
light the whole-page reading found, outside InfoCatalog and the two exceptions, the Baselines Compare dialog's subtitle
and table heads (11.5 px) and the help page's chips "Help n" and "InfoCube" (10 px, also in a "?"'s pop-over), screens
step 8's list had not opened; all now 12 px, 0 at 1,280, 1,440 and 1,920 px light and dark. InfoCatalog's screens
(slices 39 to 45, never on this slice's list) keep their 11 and 11.5 px type: `docs/ideas.md`. Only styles, ui:check
and docs changed after `650dfa4`, so its full run still counts (Łukasz's rule for this merge).

## 23. Acceptance and tag (10 December 2026)

Łukasz accepted slice 49 on KB on 10 December 2026 ("Wygląda wspaniale!"); a few small items are left for later and are
not part of this slice. The annotated tag `slice-49` (object `a1b3dd39524a29cb68bd1777f571054985ba25a5`) is on the merge
commit into `dev`, `3e44d6ab414488e1ebb2067759158ee6640ae1ee` (PR #135). The branch `slice/49-design-3` is deleted on
GitHub.

**Note (10 December 2026, `fix/s35-04-compare-scroll`):** `5eb22a3` (the 12 px heads of the Compare dialog and the help
page's chips) was merged into `dev` without a full run of its own, and it broke S35-04 ("a long list scrolls to its last
row", four variants; the single-file check on `dev`'s `1a5677e` failed 3 of 3, run 48624327065). The cause: the dialog's
text inherited a 1.5 line height (19.5 px lines, 18.75 px in the table), so a long list was a fraction of a pixel high;
the 12 px heads turned the total into a half pixel, and the wheel stopped half a pixel before the end. Fixed by
`fix/s35-04-compare-scroll`: whole-pixel line heights in the dialog's body (20 px) and its tables (19 px); the spec is
unchanged.
