# Slice 41 – InfoCatalog: lineage table and export

Status: **proposed** (29 November 2026). The third and last slice of InfoCatalog 1 (read only). Slices 39 (entry and
search, D-91, AD-41) and 40 (dependencies and filters, D-92, AD-42) are merged. **Full path** (CLAUDE.md, "The slice
cycle", 2): a new tab with its own state in the address, three exports, a second window with messages between windows,
shared Markdown pieces moved out of a module into InfoMapper's domain. **No migration.** Branch
`slice/41-infocatalog-lineage-table-and-export`, from `dev` (`3dafebd` or later). PRD file:
`docs/prd/slice-41-infocatalog-lineage-table-and-export.md`; step 1 writes `docs/prd/slice-41-acceptance.md`. Test regime:
CLAUDE.md, "Testing" (the full run in eleven parts; report the highest heap peak of all parts; part 11 had 1,742 MB after
chore PR 109). The slice number is an assumption (step 1 confirms it).

**One file in Łukasz's Downloads folder** (The slice cycle, 3): this PRD (SHA-256 given in the prompt). **The prototype
does not change:** `docs/prototype/infomapper-prototype-with-sources.html` (SHA-256
`74c70cd919af6e65eb13f560294de42f6be03fd42d0ff082e546b6d9f0029029`). This slice takes from its `PLAT` block: the lineage
table (iteration 3: `LPICK`, `LHEAD`, `LORDER`, `PRESETS`, `LDET`, `LFOR`, `linSeed`, `linPaths`, `linCell`, `linRows`,
`drawLin`, `linExport`, `showExport`; iteration 6: `linView`, `drawLtools`, the "Start from … in … related to …" line);
Markdown (iteration 2: `objMd`, `resultsMd`, `mdOpen`); the details window (iteration 5: `popOut`, `winHead`, `winView`,
the `message` listener); the CSS `pf-tabs`, `pf-lt`, `pf-lopts`, `pf-cb`, `pf-lstart`, `pf-ltoolbar`, `pf-win`, `pf-wdet`,
`pf-whead`, `pf-follow`, `pf-wgrid`, `pf-md`. Only the parts named here (section 2, "Not in this slice").

Written from the decision rounds A1 to A6 (`claude/infocatalog-decision-rounds.md`, quoted as "A1.2" etc.), the split and
the criteria agreed with Łukasz on 28–29 November 2026 (`claude/infocatalog-1-criteria.md`,
`claude/infocatalog-1-criteria-slice-41.md`; neither is in the repository, so this PRD quotes what it needs), slice 40's
PRD, acceptance doc, D-92 and AD-42, and lookups in the code on `dev` at `3dafebd` (marked "fact, `3dafebd`"). Facts and
assumptions are marked; every assumption is checked in step 1.

## 1. Why

Slice 40 shows an item's lineage and impact in the drawer, capped at 12 and 10 chips per layer, with "+{n} more" that
leads nowhere. An analyst needs the **whole picture as a table**: every path from the source column through the mapping
and the attribute to the requirement, with the gaps visible, sortable and filterable; and needs to **take it out** of
the app: into a wiki, Git or an AI agent (Markdown) and into Excel (CSV). And with two screens, the details belong on the
second one while the first keeps the search.

Decisions taken before this PRD (Łukasz, 26–29 November 2026, on Claude's recommendations):
- **The second split (28 November):** slice 41 is the "Lineage table" tab (columns, quick picks, gaps, sorting),
  Markdown and CSV (an item, the results, the table), the details window for a second screen (guardrail 5's decision).
- **A1.2, guardrail 4:** shared logic moves to InfoMapper's domain before reuse ("lineage, traceability, Markdown pieces
  InfoDocumenter already has"); no copies, no module importing another.
- **A1.2, guardrail 5:** live updates between windows stay within one browser (`BroadcastChannel` or `postMessage`); live
  updates through the server are a separate decision, outside InfoCatalog.
- **S40-01:** "+{n} more" was not clickable in slice 40; the full list is slice 41's lineage table.

## 2. What to build

### The lineage table: rows (S41-01, S41-06)

Fact, `3dafebd`: `src/domain/model/lineage.ts` (AD-42) gives `lineageIndex(index, model)` → `LineageIndex`; a `Lineage`
holds the item's source tables, source columns, attributes, entities, **dimensional attributes** (`dimensional`) and
requirements, plus the links followed (`mappings`, `feeds`); an `Impact` holds what depends on it. It is built in
`src/compose/catalog.ts` (line 102) over the requirement index (D-31) with InfoCube's feeds. So S41-01's assumption
"AD-42's function returns the dimensional layer" holds (fact); step 1 confirms the table can read paths from it (Q1).

- **One row per path over the ticked columns.** A path runs column → mapping → attribute (→ dimensional attribute through
  a feed) with its entity and concept, and the requirements that cover the attribute (or its entity) by D-31; a
  relationship and its other entity add rows per relationship. The prototype's `linPaths` is the reference for the
  shape; **the rules are AD-42's and D-31's**, never the prototype's direct links (as slice 40, Q4).
- **Where the paths come from:** *assumption:* a pure function in InfoCatalog's domain
  (`src/modules/infocatalog/domain/lineage-table.ts`) that only **reads** `LineageIndex` and the snapshot's rows and
  enumerates paths; it adds no rule of its own (S41-06: "no second copy of the lineage rules"). If enumerating paths needs
  a rule that is not in `lineage.ts` (for example which mapping joins which column to which attribute), that rule goes
  into `lineage.ts` first, with its unit test (guardrail 4). Step 1 decides (Q1).
- **Columns, left to right:** Workspace (only when more than one is in scope), System, Source table, Source column,
  Mapping, Concept, Entity, Attribute, **Dimensional attribute (only while InfoCube is on in a workspace in scope)**,
  Requirement or rule, Relationship, Related entity (shown with Relationship).
- **Special rows:** a requirement covering a whole entity shows "(whole entity)" under Attribute, its source cells empty
  and **not** a gap; a column nobody maps, and a requirement traced to nothing, each get a row of their own; draft and
  approved mappings both count (every status, as AD-42).
- **Cells:** a cell holding an item is a button that opens it in the drawer (S39-04, with "← Back"); a mapping cell
  reads "Direct copy" or "Transformation" with its rule as a tooltip; a requirement cell "{key} {name}" with "DQ" before a
  data quality rule; a relationship cell its label with → or ← and the cardinalities under it.
- **Grouping:** while unsorted, a repeated value in the leading columns (workspace, system, table, concept, entity) is
  left blank (the prototype's `rep`), with a line between groups (`pf-grp`).
- **Rights:** the same as the drawer and the search (S39-02): only workspaces the reader may read, filtered inside the
  adapter; a reader without a role sees the same rows (read only).
- **Limit:** the first 500 rows are drawn, with "the first 500 shown"; the exports carry every row.

### The lineage table: the screen (S41-01, S41-02)

- **The tab:** "Search" and "Lineage table" in the catalog's header (the prototype's `pf-tabs`), one of them active; the
  drawer works in both.
- **The start line** (layout B, iteration 6, `pf-lstart`): "Start from [this item: {kind} {name} | Search results: "{q}"
  ({n}) | Everything in the scope] in [scope] related to [any entity | an entity]". "This item" is offered only when an
  item is selected or the table was opened from one. **"Search results" are the current search with slice 40's facets
  and conditions.** "Related to" narrows to the entity and its directly related entities (the prototype's `near`).
- **Ways in:** the tab; **"Open as a table"** in the drawer's Lineage section (beside the note); **each "+{n} more"**
  in Lineage and Impact becomes a button that opens the table from this item (fact, `3dafebd`: `text-lineage-more` in
  `item-drawer.tsx`, line 243, is a plain `span` today). Opening from an item ticks the layers that fit its kind (the
  prototype's `LFOR`: a column → Source table, Source column, Mapping, Entity, Attribute, Requirement or rule; an entity
  → Source table, Source column, Mapping, Attribute, Requirement or rule; a requirement → Requirement or rule, Entity,
  Attribute, Source column; a relationship → Entity, Relationship; …), **plus Dimensional attribute when the "+{n} more"
  clicked was the Dimensional attributes layer**.
- **Above the table (S41-02):** quick picks "Model → requirements", "Source → model", "Full path", "Entities and
  relationships", "Requirements → sources" (the active one marked; no dimensional pick); "Columns · {n} ▾" with a check
  box per layer; "Show ▾" with "Data types", "Statuses", "Classifications" (no tags until InfoCatalog 2) and "Only rows
  with a gap"; "Filter the rows" (any word in any cell, `pf-lfilter`).
- **Gaps:** a row is a gap when a ticked column is empty, except the workspace column, the related entity and a
  whole-entity requirement's source cells. Gap cells read "–" on the warning colour (`pf-gaprow`); the summary line reads
  "{n} rows · {m} with a gap · one row per path over the ticked columns".
- **Sorting in three states:** a header click sorts ascending, a second click descending, a third returns to the grouped
  order (↑ / ↓ in the header); empty cells last; while sorted every value is written out (no blank repeats).
- **Empty states:** no column ticked: "Pick at least one column" with "Tick the layers you need, or start from a quick
  pick."; nothing matches: "No rows" with the reason (no gaps: "No gaps here: every row has all its columns."; otherwise
  "Nothing in the scope matches. Start from something else, or widen the scope.").
- **The address:** the tab, the start, "related to", the ticked columns, Show's ticks, the row filter and the sort join
  the catalog's state (slice 39's C7, slice 40's filters), so a reload or a link shows the same table; unknown values are
  dropped, never an error.
- **Layout:** the table scrolls inside its frame with a sticky header (`pf-lscroll`, `pf-lt`), the drawer beside it on
  1,100 px or more as in the search; on 390 px the controls wrap and the table scrolls sideways inside its frame (no page
  scroll). Built from the design system's shared components (D-89); a new shared piece (for example a sortable table
  header) goes into the design system, not the module.

### Markdown (S41-03)

Fact, `3dafebd`: InfoDocumenter's `src/modules/infodocumenter/domain/markdown.ts` (slice 34, D-86) has the pieces:
`localTimestamp`, `markdownFileName` (with transliteration), `escapeText`, `codeSpan`, the front matter (every value a
double-quoted string, its `yaml` helper) and the table writer inside `documentMarkdown`.

- **The shared pieces move into InfoMapper's domain** (guardrail 4; *assumption:* `src/domain/markdown/`, step 1 names
  it and lists exactly which pieces, Q4): the front matter, escaping (text and code spans, `|` in tables), a table
  writer, the file name and the timestamp. InfoDocumenter imports them from there; **its documents stay byte for byte
  the same** for the demo's documents (slice 34's compare test, or a new one over the demo and the large model).
- **One dialog** for every export (the prototype's `showExport`, from the shared dialog component): a short line on what
  it is, the text in a preview (`pf-md`), a line "{lines} lines · {size} KB · {file name}", "Copy" and "Download .md".
- **An item** ("Markdown" in the drawer's header): front matter `object`, `kind`, `workspace`, `organization`, `source:
  "InfoCatalog"`, `generated`, `generator: "InfoMapper (InfoCatalog)"`; `# {name}`; a line with kind, path and
  classifications; `## Definition` with "*From InfoMapper.*" (or "_No definition in the model yet._"); the kind's
  characteristics as the drawer shows them (S39-04; a mapping: its ends, kind, status, rule); `## Lineage` with **every**
  item per layer (not 12), as "**{layer}:** `a`, `b`, …"; `## Impact` with "What depends on it." and **a count per layer**.
  No catalog sections (Responsibility, Catalog, Completeness, Proposals, Notes) until InfoCatalog 2 and 3.
- **The results** ("Markdown" above the results list): front matter `query`, `scope`, `kind`, `filter` (slice 40's query
  line, or "none"), `results` (the count), `generated`, `generator`; `# InfoCatalog: "{q}"` (or the kind tab); "{n}
  results."; a table Kind | Item | Workspace | Details | Definition | Classifications with **every** result (not 500).
- **The lineage table** ("Markdown" above the table): front matter `view: "Lineage table"`, `start from`, `scope`,
  `columns`, `related to` and `row filter` when set, `generated`, `generator`; `# Lineage: {start}`; "{n} rows, one per path
  over the columns below. An empty cell (–) is a gap."; the table with every row, gaps as "–", Show's details as columns of
  their own ("{column} type", "{column} status", "Rule" after Mapping, "Requirement kind" after Requirement or rule,
  "{column} classifications", "Cardinality" after Relationship).
- **Rights:** as on the screen; nothing the reader may not see goes into a file.

### CSV (S41-04)

- **"CSV"** next to "Markdown" above the lineage table and above the results; the same dialog with "Copy" and "Download
  .csv". No CSV for a single item.
- **Format:** **always semicolons** between fields; UTF-8 with a byte order mark; CRLF line ends; a value with `;`, `"`,
  a line break or a leading or trailing space in double quotes, `"` doubled (the prototype's `q`, extended). Excel with
  Polish or German settings opens it as columns.
- **Formula guard** (Claude's technical call): a value starting with `=`, `+`, `-` or `@` gets a leading apostrophe
  (`'`), so Excel does not run it as a formula (for example a mapping rule). CSV only; Markdown unchanged.
- **The lineage table:** a header row with the column names and Show's detail columns (as Markdown); every row; an empty
  cell empty (no "–").
- **The results:** Kind; Item; Workspace; Details; Definition; Classifications; every result.
- "Copy" copies the text without the byte order mark.

### The details window for a second screen (S41-05)

- **The button:** in the drawer's header, an icon button "Open the details in a window of their own: drag it to a second
  screen" (the prototype's `POP_IC`). It opens a popup window (about 1,200 × 860) at the item's own address in a window
  view (*assumption:* `/catalog/window` with the same item address as the drawer; Q6), with a toast "The details have
  their own window now: drag it to your second screen. It follows what you pick here." A blocked window: "The browser
  blocked the new window. Allow pop-ups for this page; until then the details stay in the side panel." (the drawer stays).
  A second click when the window is open brings it to the front and shows the current item.
- **The window:** header "InfoCatalog · details window", a status with a dot "Follows the selection in the main window"
  and "Pin this item"; pinned: "Pinned to this item" (grey dot) with "Follow again". The drawer's content (header,
  characteristics, Lineage, Impact, connected items, context, "Markdown") in two columns when wide (`pf-wgrid`), one below
  900 px. Theme as the main window's (*fact to check, Q6:* known-limitations.md notes a second window's theme sync).
- **The main window:** while the window is open, **the drawer stays closed and the results (or the table) take the full
  width**; a click on a result, ↑ ↓ or j k, and **a click on a lineage table's cell**, move the window to that item unless
  it is pinned. When the window closes, the drawer comes back with the current item.
- **Clicks in the window:** chips and connected items open their item in the window itself with "← Back" (the main
  window does not change); "Open in InfoMapper" acts in the main window (its toast "Opened in the main window."); if no main
  window answers, *assumption:* the window opens InfoMapper itself (Q6).
- **Messages between windows (guardrail 5, Claude's technical call):** `BroadcastChannel` within one browser carries
  **only the item's address** (workspace, kind, id) and the window's lifecycle (opened, closed, pinned), **never model
  data**. The window reads the item from the server through the same route, port and rights as the drawer. Nothing goes
  through the server; live updates through the server stay a separate decision. A change made in InfoMapper shows at the
  next item picked (as slice 39's known limitation). Several catalog tabs in one browser must not steer each other's
  windows (*assumption:* a channel name per main tab, Q6).

### Performance (S41-06)

On a local Postgres and the local adapter, the bench (`scripts/bench-catalog.ts`) gains: the lineage table's rows for
"Everything in the scope" with "Full path" and with every column ticked, and the exports' text, at KB's size and four
times that. On the preview, after the merge, the measurement (`e2e/slice-29/S40-measure.spec.ts` or a new
`S41-measure`), with the demo accounts only:
- the lineage table opening and changing its columns: within 1 s;
- the details window showing a newly picked item: within 1 s;
- an export file ready: within 2 s.

If one misses, the round trips are cut first (AD-41's plan) on a `fix/` branch. *Assumption:* the rows are built on the
server over the read the search already does; the export uses the rows already read for the table (no second read).
Step 1 measures the number of paths at KB's size and four times (Q3) and says whether all rows travel to the browser or
the export asks the server separately.

### Tests

- **Unit:** the table's rows per start (an item of each kind, the results with facets and conditions, everything) and per
  column set (each quick pick, every column, InfoCube on and off); "(whole entity)" not a gap; unmapped columns and
  untraced requirements; "related to"; gaps, row filter, three-state sort; the address round trip; Markdown for an item
  of each kind, the results and the table (escaping `|`, backticks, line breaks, long names, Polish letters in file names);
  CSV quoting, the byte order mark, CRLF and the formula guard; the window's messages (a pure reducer: follow, pin,
  closed).
- **The same answer:** InfoDocumenter's Markdown byte for byte the same for the demo's documents (and the large model)
  after the pieces move; the table's rows agree with the drawer's Lineage sets for the same item (every item in the
  drawer's layers appears in the table and nothing else).
- **Contract:** unchanged port (if the port changes, its contract test changes with it).
- **E2E** (`e2e/slice-41/`, in part 11 or as step 1 proposes): S41-01 to S41-05 with the demo accounts: "+{n} more" and
  "Open as a table" from Customer; each quick pick; a gap row; sort three times; a reload keeps the table; downloads of
  .md and .csv (Playwright's download event: names, byte order mark, semicolons); the window as a second page (follow,
  pin, a lineage cell steers it, "Open in InfoMapper" in the main page, closing restores the drawer); a reader without a
  role; long names.
- **Earlier specs** that change are listed with the reason (*expected:* slice 40's spec that checks "+{n} more" is not a
  button).

### Not in this slice

Tags in Show and in the exports, catalog sections in Markdown, facets and conditions of InfoCatalog 2 and 3; CSV for a
single item; a separator choice; Word, PDF or HTML exports of the catalog; the lineage tree over several steps; saved
tables or filters; ✦ Ask; a canvas in a second window (ideas.md); live updates through the server; any change to
InfoMapper's or InfoDocumenter's screens.

## 3. Data model

None. No migration, no change to the local file, no Vercel, GitHub or Supabase settings.

## 4. Sources

- Decisions: D-31, D-86 (Markdown), D-89 (shared components), D-91 and AD-41 (slice 39), D-92 and AD-42 (slice 40),
  AD-33, AD-19.
- Code (fact, `3dafebd`): `src/domain/model/lineage.ts`, `requirement-index.ts`; `src/compose/catalog.ts`;
  `src/modules/infocatalog/` (`domain/address.ts`, `domain/lineage-view.ts`, `domain/view.ts`, `domain/search.ts`,
  `app/catalog-page.tsx`, `app/item-drawer.tsx`, `app/filters.tsx`, `app/conditions.tsx`);
  `src/modules/infodocumenter/domain/markdown.ts` and its users (`app/editor.tsx`, `domain/baselines.test.ts`);
  `scripts/bench-catalog.ts`; `e2e/slice-29/S40-measure.spec.ts`, `measure-target.ts`; `e2e/parts.ts`;
  `src/ui/theme-sync.tsx`; known-limitations.md (the second window's theme; "A change made in InfoMapper shows at the
  next search").
- The prototype: the functions and CSS named at the top.

## 5. Steps

Stop after each step; wait for Łukasz.

1. **Reconnaissance and check.** Copy this PRD from Downloads into the repository and check it with `cmp` and the
   SHA-256 (stop if it differs); confirm the prototype is `74c70cd9…9029`. Answer Q1–Q8 in `slice-41-acceptance.md`:
   every place where the PRD is wrong or costs more than it assumes, with a proposal; the plan for steps 2 to 8. No
   application code.
2. **The shared Markdown pieces** moved into InfoMapper's domain (InfoDocumenter byte for byte the same) and **the
   table's rows** (any rule added to `lineage.ts` first), with their unit tests. A draft PR into `dev`. A full run.
3. **The "Lineage table" tab** (S41-01, S41-02): the start line, columns, quick picks, Show, gaps, the row filter, the
   sort, the address, "Open as a table" and "+{n} more".
4. **Markdown and CSV** (S41-03, S41-04): the dialog, the three Markdown exports, the two CSV exports.
5. **The details window** (S41-05).
6. **The after checks:** `npm run ui:check` on the table, the export dialog and the window (1,280, 1,440, 1,920 px light
   and dark, 390 px), the bench, a full run (report every part's heap; if part 11 passes 1,900 MB, say so: a separate
   `chore/` recuts the parts).
7. **Łukasz's acceptance** on `npm run dev:pg` with the demo accounts (section 6). **Stop** with what he saw.
8. **Close.** The docs and the decisions quoted in full for approval (section 8); one full run on the final commit. Merge
   into `dev` and tag `slice-41` only on Łukasz's command. Then the preview measurement.

Each of steps 2 to 5 ends with lint, typecheck, `npm test`, the specs touched as single files (nothing else running).

## 6. Acceptance criteria

Łukasz's criteria (29 November 2026, agreed one at a time).

| ID | Criterion |
| --- | --- |
| S41-01 | **The lineage table.** A "Lineage table" tab next to the search with the line "Start from [this item \| search results (n) \| everything in the scope] in [scope] related to [any entity \| an entity]" ("search results" includes slice 40's facets and conditions). One row per path over the ticked columns, left to right: Workspace (only with more than one in scope), System, Source table, Source column, Mapping, Concept, Entity, Attribute, Dimensional attribute (only while InfoCube is on in a workspace in scope), Requirement or rule, Relationship and Related entity. While unsorted, repeated values in the leading columns stay blank, with a line between groups. A requirement traced to a whole entity shows "(whole entity)" under Attribute; its source cells are empty but not a gap. A column nobody maps and a requirement traced to nothing each get a row of their own. Every cell holding an item opens it in the drawer. The rows come from the same lineage function and rights as the drawer; draft and approved mappings both count; requirements follow D-31. The first 500 rows shown; exports carry every row. Ways in: the tab; "Open as a table" in the drawer's Lineage section; each "+{n} more" opens the table from this item with the layers that fit its kind. The table's settings are in the address. |
| S41-02 | **Working with the table.** Quick picks (Model → requirements, Source → model, Full path, Entities and relationships, Requirements → sources; the active one marked; no dimensional pick); "Columns · n ▾"; "Show ▾" with Data types, Statuses, Classifications (tags with InfoCatalog 2) and "Only rows with a gap"; "Filter the rows" (any word in any cell). Starting from an item ticks the layers that fit its kind; any tick can be changed. A row is a gap when a ticked column is empty (not the workspace column, the related entity or a whole-entity requirement's source cells); gap cells "–" on orange; "n rows · m with a gap". Sorting in three states: ascending, descending, back to the grouped order; empty cells last; while sorted every value written out. "Pick at least one column"; "No rows" with the reason. All settings in the address. |
| S41-03 | **Markdown.** One dialog with a preview, "Copy", "Download .md" and a line with the line count, size and file name. An item: front matter; name, kind, path, classifications; the definition ("From InfoMapper"); the kind's characteristics; the full Lineage (every item); Impact as a count per layer; no catalog sections until InfoCatalog 2. The results: front matter with the search, scope, kind tab, the filter as slice 40's query line and the count; every result as a table row. The lineage table: front matter with its settings; every row; gaps as "–"; Show's details as columns of their own. Rights as on the screen; the generator "InfoMapper (InfoCatalog)". The shared Markdown pieces live in InfoMapper's domain; InfoDocumenter's documents byte for byte the same. |
| S41-04 | **CSV.** "CSV" next to "Markdown" for the lineage table and the results, the same dialog with "Copy" and "Download .csv". Always semicolons, UTF-8 with a byte order mark, CRLF, quotes where needed. The table: every row, a header row, Show's details as columns, empty cells empty. The results: Kind, Item, Workspace, Details, Definition, Classifications, every result. No CSV for a single item. Rights as on the screen. A value starting with `=`, `+`, `-` or `@` gets a leading apostrophe. |
| S41-05 | **The details window for a second screen.** A button in the drawer's header opens the item's details in a window of their own. "InfoCatalog · details window", "Follows the selection in the main window" with "Pin this item"; pinned: "Pinned to this item" with "Follow again"; two columns when wide, one below 900 px. While it is open the main window's drawer stays closed and the results take the full width; a click, ↑ ↓ or j k, and a click on a lineage table's cell move the window unless pinned; closing it brings the drawer back. In the window, chips open their item there with "← Back"; "Open in InfoMapper" acts in the main window. A blocked window: a message, the details stay in the drawer. The window reads the item from the server with the drawer's rights and address; a change in InfoMapper shows at the next item picked. Messages between windows within one browser carry only the item's address. |
| S41-06 | **One logic, nothing breaks.** The table's rows from the one lineage function (AD-42); no second copy of the rules. The shared Markdown pieces in InfoMapper's domain; InfoDocumenter's documents byte for byte the same. InfoMapper, InfoDocumenter and InfoCatalog's slices 39–40 as before; no migration, no data change, no settings. Slice 39's module rules hold; the window is a new view of the same port. On the preview after the merge: the table within 1 s, the window's new item within 1 s, an export within 2 s; if one misses, round trips cut first on a `fix/` branch. |
| S41-07 | CI, the Schema workflow, the full run before the merge; every earlier test changed, with its reason. |

**Manual acceptance:** Łukasz, step 7, on `dev:pg` with the demo accounts (InfoMate holds the licence), in an ordinary
browser (pop-ups allowed for `localhost`), ideally with a second screen: as Łukasz, Customer's "+{n} more" and "Open as
a table"; each quick pick; Columns and Show; "Only rows with a gap"; the row filter; sorting three times; a reload and a
link in a new tab; with InfoCube on, the Dimensional attribute column; Markdown of an item, the results (with a filter)
and the table, opened in mermaid.live's editor or a Markdown viewer (demo data only); CSV of the table and the results
opened in Excel (columns, Polish letters, a rule starting with "="); the details window: follow, pin, a lineage cell,
"Open in InfoMapper", closing it; as Anna in "Lighthouse Źródło programme" with its switch on (no role): the same table
read only; then the switch off again. Long names and many rows.

## 7. Questions for step 1

- **Q1. The table's rows.** Can the paths be enumerated from `LineageIndex` and the snapshot without a new rule? Which
  joins (column → mapping → attribute, attribute → feed → dimensional attribute, requirement coverage at entity and
  attribute level) are already in `lineage.ts`, which must move there first; the function's name, place and output.
- **Q2. Requirements in rows.** How D-31's coverage turns into rows: a requirement scoped to an entity vs to an attribute
  vs to a table; when it is "(whole entity)"; "a requirement traced to nothing"; differences from the prototype's
  `reqLinks`, with examples in the demo.
- **Q3. Size and where it runs.** The number of paths at KB's size and four times (Full path, every column); whether all
  rows go to the browser (the 500 drawn, the rest for exports) or the export asks the server; the payload size; the bench.
- **Q4. Markdown pieces.** Exactly which pieces move from `infodocumenter/domain/markdown.ts`, where to, and how the byte
  for byte check is made (existing tests or a new compare over the demo and the large model).
- **Q5. The address.** The table's state in the address (encoding, unknown values, length with many columns), and how
  it lives beside the search's and the filters' state.
- **Q6. The window.** Its route; `BroadcastChannel`'s name per main tab; what the window does when the main window is
  closed or reloaded; the theme (`theme-sync.tsx` and the known limitation); sign-out in one window; Playwright with two
  pages; a fallback where `BroadcastChannel` is missing (*assumption:* none needed in the supported browsers).
- **Q7. The dialog and downloads.** The shared dialog component for the export; a long preview (the prototype cuts at
  60,000 characters); Copy where the clipboard is refused; file names (`markdownFileName`).
- **Q8. Risks.** The full run's part for `e2e/slice-41/` and part 11's heap; the table on 390 px; the drawer's header
  with one more button; anything that changes this plan.

## 8. Decisions (proposals) and docs

Quoted in full at the closing for Łukasz's approval; proposals for step 1 to correct.

- **D-93 (new): InfoCatalog, lineage table and export** (slice 41): the tab, its start line, columns, quick picks, Show,
  gaps, sorting, the row filter and their texts; "Open as a table" and "+{n} more"; the Markdown and CSV exports and
  their formats; the details window and its texts.
- **AD-43 (new): windows within one browser** (guardrail 5): `BroadcastChannel` carries only an item's address and the
  window's lifecycle, never data; each window reads through the same port and rights; live updates through the server
  remain a separate decision.
- **Notes:** AD-42 (the table reads the one function; any rule added there), D-86 (its Markdown pieces now in InfoMapper's
  domain, shared with InfoCatalog; documents unchanged), D-92 ("+{n} more" now a button), D-91 (the tabs, the window),
  D-89 (any new shared component), AD-33 (no change expected).
- **Claude's technical calls to approve:** the 500-row display limit; the shared Markdown pieces; the CSV formula guard;
  AD-43; the 1 s and 2 s bars; a `chore/` recut if part 11 passes 1,900 MB.
- Docs: `decisions.md`, CLAUDE.md, `inventory-prototype-vs-app.md`, `known-limitations.md`, `ideas.md`, README if needed.

## 9. Left for later

InfoCatalog 2 (catalog content, stewards and owners, tags, completeness, "Catalog editor", their facets, conditions,
columns and Markdown sections); InfoCatalog 3 (proposals); saved tables and filters; ✦ Ask; a typed query mode; the
lineage tree over several steps; a canvas in a second window; live updates through the server; other export formats.
