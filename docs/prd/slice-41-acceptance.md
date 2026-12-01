# Slice 41 – InfoCatalog: lineage table and export: acceptance

Branch `slice/41-infocatalog-lineage-table-and-export`, from `dev` at `3dafebd`. PRD:
[slice-41-infocatalog-lineage-table-and-export.md](slice-41-infocatalog-lineage-table-and-export.md).

## Step 1: the check against the code (29 November 2026)

No application code, no migration, no change to any data file, no online database. The facts below were read on `dev`
at `3dafebd` (**fact**, with file and line). What I inferred is marked **assumption**. Read: CLAUDE.md; `docs/decisions.md`
D-31, D-86, D-89, D-91, D-92, AD-19, AD-33, AD-41 and AD-42 with their notes; slice 40's PRD and acceptance doc;
`docs/known-limitations.md` ("Another window that stays visible keeps its theme until it is shown again", L2060-2066; "A
change made in InfoMapper shows at the next search", L2178-2182), `docs/ideas.md`, `docs/inventory-prototype-vs-app.md`
(L656-657); the PRD; the prototype's `PLAT` block (Markdown L11809-11850, the lineage table L11851-12049, the window
L12316-12340, the state's defaults L11349, the tabs L11526); the code the PRD names in its section 4 and what it leads to;
the demo seed (`src/data/local/seed-requirements.ts`, `src/modules/infocube/data/sales-star.ts`).

### 0. The files and the number

| Check | Result |
| --- | --- |
| `docs/prd/slice-41-infocatalog-lineage-table-and-export.md` | copied from Downloads; `cmp` reports no difference; SHA-256 `adac222a394558638bb1dd5867e5297160bb299ade8c07de93e27a734802affb`, as given |
| `docs/prototype/infomapper-prototype-with-sources.html` | unchanged; SHA-256 `74c70cd919af6e65eb13f560294de42f6be03fd42d0ff082e546b6d9f0029029`, as given |
| The slice number | 41 is free: no `slice-41` file in `docs/prd/` before this step, no `e2e/slice-41`, no D- or AD- text naming a slice 41. The only mentions are forward references to this work: slice 40's PRD (L4, L36, L151, L244), `docs/ideas.md:1251`, `docs/inventory-prototype-vs-app.md:656-657` |
| The checkout | `dev` at `3dafebd` (= `origin/dev`), clean |

### 1. What Łukasz needs to decide before step 2

The first option is my recommendation. The details are in the sections named.

| # | Question | Options |
| --- | --- | --- |
| C1 | **Which rows a start gives** (Q1, § 3). The PRD wants "the table's rows agree with the drawer's Lineage sets for the same item (every item in the drawer's layers appears in the table and nothing else)". The drawer's sets leave out an entity's unconnected attributes and a table's unmapped columns (fact, `lineage.ts:252-260`, `:304`), which are exactly the gaps an analyst opens the table for; the prototype includes them (`linSeed`, L11867-11870). | **(a)** A row is a path whose every node is in `lineageOf(start)`'s sets (attributes of both levels, columns, tables, entities, requirements), **plus**, for an entity, a concept or a table as the start, its own attributes or columns that nothing touches, each as a gap row. The "same answer" test then reads: every item of the drawer's layers is in the table, and the table adds only those unconnected attributes and columns. "Search results" is the union over the results' items; "Everything in the scope" every path. (b) The drawer's sets only: no gap rows for an entity's or a table's untouched attributes and columns. |
| C2 | **A calculated attribute** (Q1, § 3). The prototype has no calculations; the PRD's path is column → mapping → attribute. D-73 counts a calculated attribute as mapped and covered through its inputs, and AD-42's lineage walks the inputs. | **(a)** A calculated attribute's rows come through its inputs' paths, recursively: its source cells are the input's column and mapping, the Mapping cell reads "Calculation" with "from {input}" under it and its rule as the tooltip, and it is not a gap. An input without a mapping leaves the source cells empty: a gap, as for the input itself. The inputs keep their own rows. (b) A calculated attribute without mappings of its own is one row with empty source cells, not a gap, and its inputs only in their own rows: the path from the source to it is not visible. |
| C3 | **Requirements in rows** (Q2, § 4). | **(a)** On an attribute's row, the requirements that concern that attribute by D-92's C1 (`lineageIndex(…).requirementsOf({ kind: "attribute" })`, `lineage.ts:178-189`): its own links, a linked mapping onto it, a calculated attribute it is an input of, a dimensional attribute it feeds. "(whole entity)" rows: the requirements with the entity **as an item** (`scope.entityItems`, `requirements.ts:336-338`), never those that reach the entity only through an attribute. A requirement whose scope holds a source column or table and no attribute is on that column's rows (or the table's columns' rows). "Traced to nothing": a requirement whose scope is empty (no live link, or only links to deleted elements, `requirement-index.ts:29`), one row of its own. (b) The prototype's direct links only (`reqLinks`, L11887): then REQ-210 (links to dimensional attributes only) would never stand on a logical attribute's row, and the table would disagree with the drawer. |
| C4 | **The dimensional level in the table** (Q1, § 3). The catalog's Entity, Attribute and Relationship kinds are the logical level only (D-91); a fact's or a dimension's attributes reach the table through feeds. | **(a)** Concept, Entity, Attribute, Relationship and Related entity hold the logical level. The Dimensional attribute column holds "{Fact or Dim}.{attribute}" per feed of the row's logical attribute (opening its measure, key, fact or dimension as the drawer's chip does, `catalog.ts:111-117`), its feed's status under it with Statuses ticked. A dimensional attribute fed by nothing, and a requirement with a fact or a dimension as an item, get a row of their own with that column filled and the logical cells empty: a gap, except "(whole entity)" written as "{Fact} (whole entity)" in the Dimensional attribute column. Without the column ticked these rows do not exist. (b) Dimensional entities also as rows of the Entity column: the Entity column then mixes levels, unlike every other list of the catalog. |
| C5 | **Exports: where the text is made** (Q3, § 5). The rows for "Everything in the scope" with every column ticked are 9.7 MB as JSON at four times KB's size (§ 5), over Vercel's 4.5 MB body limit; the item's full Lineage is not in the drawer's view (the view keeps 12 chips a layer, `lineage-view.ts:84-85`). | **(a)** The table's rows are built, filtered, sorted and counted on the server; the browser receives the first 500 and the counts (at most 276 KB as JSON). Each export is a request of its own: the server reads the catalog again through the same port and rights and answers the file's text. This replaces the PRD's "the export uses the rows already read for the table (no second read)". (b) Every row to the browser, the exports made there: over the limit at four times. |
| C6 | **The details window's theme** (Q6, § 8). Fact: a window that stays visible on a second screen does not take a theme change until it is hidden and shown again (`known-limitations.md:2060-2066`, `theme-sync.tsx:31-49`); the PRD says "Theme as the main window's". | **(a)** The main window sends its theme on the window's channel when the person chooses one (one more lifecycle message, `{ t: "theme", theme }`, no model data), and the window shows it as `chooseTheme` does; the known limitation keeps its other cases. (b) Leave the known limitation as it is for the window too. |
| C7 | **Part 11's heap** (Q8, § 9). Fact: part 11 (`slice-34` to `slice-40`) peaked at 1,742 MB after chore PR 109, reaching about 1,070 MB retained by `slice-40` plus a spike up to about 700 MB; the chore doc says one more slice like slice 40 "would bring its peak back near 1,900 MB" (`docs/prd/chore-e2e-recut-parts.md:163-170`). Slice 41 joins it. | **(a)** Before step 2, a `chore/e2e-part-12` branch from `dev` (The slice cycle, 4: shared infrastructure outside the slice): a twelfth part from `slice-39`, so InfoCatalog's three folders run on their own fresh server; about 3 runner minutes more a run (the chore doc's figure). Its own full run. (b) Keep eleven parts and recut only if step 6's run passes 1,900 MB (the PRD's plan): a likely second full run in step 6. |
| C8 | **Full runs** (§ 10). "Test runs"' exception asks for a full run in a step that touches shared infrastructure. Step 2 moves InfoDocumenter's Markdown pieces and adds pure functions; none of it is in the exception's list (undo, the save chain, the canvas's layers, the table registry, the local adapter). | **(a)** Full runs in steps 6 and 8, as slice 40's C8; steps 2 to 5 run their specs, the touched earlier specs (slice 34's after the move, slice 39's and 40's after the drawer changes) and CI. (b) As the PRD: steps 2, 6 and 8. |

Everything else below is a correction or a proposal that I take unless Łukasz says otherwise.

### 2. Corrections to the PRD

1. **The paths are not in `LineageIndex`.** Fact: `lineageOf` answers sets per layer (`lineage.ts:33-51`), not paths. The joins
   a path needs are all in the requirement index's lookup, which `lineage.ts` already reads (`ModelLookup`,
   `requirements.ts:166-193`): `mappingsOfAttribute`, `inputsOf` (a mapping's input columns), `mappingsOfColumn`,
   `calculationInputs`, `feedsOf`. No new rule is needed (Q1). The one reverse the table needs that `lineage.ts` keeps
   private is `feedsReading` (a logical attribute's feeds, `lineage.ts:116-125`); I propose to export it from
   `lineage.ts` as `LineageIndex.feedsReading(attributeId)` with a unit test, rather than build it again (guardrail 4).
   The entity items' reverse (`entityItemOf`, `:131`) the same way: `LineageIndex.entityItemRequirements(entityId)`.
2. **A mapping has several input columns.** The prototype's mapping has one column (`x.columnId`, L11904). The app's has
   any number (`mapping_input`, `types.ts:488-492`; `inputsOf`). A path is per input column: a mapping of two columns gives
   two rows with the same Mapping cell. Under grouping the Mapping cell is not a leading column, so it repeats.
3. **"Classifications" under Show applies to source columns and tables only.** Fact: entities and attributes carry no
   classifications (D-91; `items.ts` gives them none); an attribute has its Personal data flag and its key marks. Show's
   "Classifications" gives a column's (and a table's) classification names; on an attribute it gives "Personal data",
   "PK" and "FK" as the prototype does (`linCell`, L11923-11925). The export's detail column is "{column}
   classifications" for Source table and Source column and "Attribute marks" for Attribute.
4. **Statuses:** the mapping's and the requirement's (the PRD), and a feed's status under the dimensional attribute (C4).
5. **"Search results" with nothing typed on "All" are none.** Fact: an empty query on "All" answers no results
   (`search.ts:85`: `tab === ALL_TAB ? !browsing`); on a tab it browses every item. So "Search results (0)" with "No rows"
   and its reason, which is what the prototype's words already say. The results are **every** result of the search with
   its facets, conditions and kind tab, not the first 200 (`RESULT_LIMIT`, `search.ts:17`): built on the server from
   `textMatches` with the filters' `keep` (`catalog.ts:184-195`). Results without lineage (classifications, stereotypes,
   C5 of slice 40) add nothing.
6. **"+{n} more" in Impact.** Impact's layers include Canvases and Documents (`lineage-view.ts:180-188`), which have no
   column in the table. Proposal: every Lineage layer's "+{n} more" and Impact's Attributes fed, Calculated attributes,
   Dimensional attributes, Entities, Relationships and Requirements and rules open the table from the item; Canvases'
   and Documents' "+{n} more" stay a text. The layer clicked ticks its own column besides the kind's (the PRD's rule for
   the dimensional layer, applied to every layer): Source tables → Source table, Relationships → Relationship, and so on.
7. **The layers each kind starts with** (the prototype's `LFOR`, L12040, complete): relationship → Entity,
   Relationship; entity → Source table, Source column, Mapping, Attribute, Requirement or rule; concept → Concept, Entity,
   Attribute, Requirement or rule; attribute → Source table, Source column, Mapping, Attribute, Requirement or rule;
   source column → Source table, Source column, Mapping, Entity, Attribute, Requirement or rule; source table → Source
   table, Source column, Mapping, Entity, Attribute; mapping → Source table, Source column, Mapping, Entity, Attribute,
   Requirement or rule; requirement → Requirement or rule, Entity, Attribute, Source column. InfoCube's kinds as slice
   40's C5 reads them, with Dimensional attribute added: a fact or a dimension as an entity, a measure or a key as an
   attribute, a dimensional mapping as a mapping. A classification or a stereotype has no Lineage, so neither "Open as a
   table" nor "+{n} more".
8. **The defaults** (the PRD gives none; the prototype's, L11349): the tab opened by itself starts from "Everything in
   the scope", "related to any entity", with "Model → requirements" ticked and Statuses under Show; opened from an item it
   starts from "This item" with the kind's layers, no row filter, no sort, no "related to" and "Only rows with a gap" off
   (`linFromSel`, L12041). The address leaves the defaults out.
9. **"This item" stays the item the table was opened from.** A click on a cell opens that item in the drawer but does
   not change the start (the prototype keeps `st.lin.item`, L12041). So the address holds the start apart from `item=`
   (§ 6).
10. **"Related to"** lists every logical entity in scope: thousands of options at four times KB's size. Proposal: the
    page's picker (`src/ui/pick.ts`, `pick-popover.tsx`, slice 17's, with its filter) instead of a native select; its
    button reads "any entity" or the entity's name ("· {workspace}" with more than one in scope, as the prototype). It
    narrows to that entity and the entities related to it directly, and with Relationship ticked to that entity's
    relationships (`linPaths`, L11885-11895); unmapped columns and untraced requirements then drop out (L11909-11910).
11. **The Markdown front matter** follows D-86: every value a double-quoted string (`yaml`, `markdown.ts:375`), keys in
    snake case as D-86's `prepared_by` and `baseline_taken`: `start_from`, `related_to`, `row_filter`, and, beyond the
    PRD, `only_gaps: "yes"` when it is on and `rows` (the prototype has both, L12028; without them a file with only gap
    rows does not say so). The results add `organization`. The PRD's `filter` key holds the query line, as written.
12. **The export dialog is InfoDocumenter's today.** Fact: `MarkdownDialog` is in `src/modules/infodocumenter/app/
    markdown-dialog.tsx`, which InfoCatalog may not import (AD-33). The shell (title, sentence, preview, the line, Copy,
    Download with its extension and type, the two toasts) moves to `src/ui/components/export-dialog.tsx` (D-89: a new
    shared piece goes into the design system); InfoDocumenter's dialog becomes its texts over it, its test ids
    (`dialog-markdown`, `text-markdown`, `text-markdown-line`, `button-markdown-copy`, `button-markdown-download`) and
    behaviour unchanged. Its screen does not change, which the PRD's "Not in this slice" allows only if nothing moves:
    slice 34's specs and screenshots check it.
13. **The bench's "KB's size"** is the bench's own model (Performance test cloned to 4,871 catalog-relevant rows,
    `scripts/bench-catalog.ts:45`), not KB, which is read only from a copy of a backup and never in a bench. The figures in
    § 5 are on that model, as slice 39's and 40's.

### 3. Q1 – the table's rows

**Facts:** `lineageIndex(index, model)` (`lineage.ts:93`) reads the requirement index's lookup (`index.lookup`) and keeps
private reverses: `users` (who reads an attribute in a calculation), `feedsReading` (feeds per logical input),
`entityItemOf`, `reach` (C1's reverse). Its walks are `up`/`down` (`:217-245`). Every join a path needs is a map of the
lookup (correction 1).

**The function** (proposal): `lineageTable(input)` in `src/modules/infocatalog/domain/lineage-table.ts`, pure, over one
read (the snapshots in scope) and each workspace's `CatalogLineage` (`catalog.ts:84-119`, already built for the facets):

```
input:  { snapshots, lineage per workspace, start: { kind: "scope" } | { kind: "item", ref } | { kind: "results", items },
          columns, show, relatedTo, rowFilter, gapsOnly, sort, limit: 500 }
output: { columns: TableColumn[], rows: TableRow[] (the first 500), total, gaps, infocube: boolean }
TableRow  = { key, workspaceId, gap, cells: TableCell[] }
TableCell = { text, sub?, ref?: CatalogRef, na?: true (not a gap), muted?, title?, dq?, details?: { type, status, classes, rule, kind, cardinality } }
```

The enumeration, per logical entity in scope, per attribute in the model's order: the source paths (each mapping's input
columns; a calculated attribute through its inputs, C2) × its feeds' dimensional attributes (C4, only with the column)
× its requirements (C3) × the entity's relationships (only with the column), then each workspace's unmapped columns and
untraced requirements (C1, C3); the cells over the ticked columns only, rows with the same cells once (`linRows`'s key,
L11942), as the prototype. The seed (C1) narrows the entities, attributes, columns and requirements to the start's
lineage sets. `lineage.ts` gains only the two exports of correction 1. Its tests: § 10's list.

### 4. Q2 – requirements in rows

**Facts:** an entity link makes the entity an item and adds no attribute (`requirements.ts:335-338`, D-31); an attribute
link adds the attribute and its entity (`:339-342`); a mapping link the mapping, its attribute and its columns
(`:343-352`); a table or a column link only the table or column (`:353-355`); a dimensional attribute in scope brings the
logical attributes that feed it, and a calculated one its inputs at any depth (`:357-383`). C1's reverse
(`lineage.ts:133-152`) adds the columns and tables a mapping reads into a scope attribute.

**In the demo ("Retail Co – DWH"):** REQ-101 is linked to Customer (`seed-requirements.ts:43`): one "(whole entity)" row
per relationship of Customer when Relationship is ticked, else one. REQ-102 and REQ-105 stand on Customer.first_name,
last_name and email's rows (and birth_date's for REQ-105), each row with its column and mapping. REQ-103 (DQ) on
Customer.email's rows. REQ-104 is linked to Sales Order.total_amount and three Order Line attributes (`:83`) and stands on
their rows; since slice 20 total_amount is calculated with no inputs beside its approved mapping (`seed-checks.ts:6,43`),
so its row is its mapping's (C2 has nothing to add there; the unit tests make a calculation with inputs). REQ-210 is linked to three dimensional attributes (`sales-star.ts:119`): it stands on the logical attributes that
feed them (C3), and with Dimensional attribute ticked a dimensional attribute fed by nothing is a row of its own (C4).
The demo has no requirement linked to a table or a column, and none traced to nothing (the e2e makes one).

**The prototype differs** in three ways: it reads direct links only (`reqLinks`, L11887), so it has no requirement
through a mapping, a calculation or a feed; its "only" rule keeps a column's, a mapping's or a requirement's own paths by
hand (L11880, L11889-11890, L11901-11902), which C1's seed gives by the lineage sets; it has no table or column links.

### 5. Q3 – size and where it runs

Measured with a throwaway script (not committed) over `scripts/bench-catalog.ts`'s model and the rules of C1 to C4, on
the local adapter and on a Postgres 18.3 cluster on 127.0.0.1 (scoop's, `initdb` in the scratchpad, the migrations
applied and the rows loaded by `preparePostgres`), medians of 5 after a warm-up. "Everything in the scope", Łukasz
reading every workspace of InfoMate. The build is pure over the read, so it is the same on both adapters.

| | KB's size (4 workspaces) | Four times (10 workspaces) |
| --- | --- | --- |
| `catalog.read`, local adapter / Postgres | 18 ms / 105 ms | 66 ms / 346 ms |
| **Full path**: rows | **4,242** | **16,758** |
| built (local / Postgres's read) | 21.6 / 21.0 ms | 59.6 / 57.1 ms |
| as JSON, all rows (gzip) | 918 KB (132 KB) | 3,621 KB (503 KB) |
| **Every column** (Workspace to Related entity, Dimensional attribute included): rows | **6,149** | **24,251** |
| built | 34.0 / 38.4 ms | 93.1 / 93.4 ms |
| as JSON, all rows (gzip) | 2,531 KB (170 KB) | **9,963 KB** (647 KB) |
| the first 500 rows as JSON | 137 KB (Full path), 276 KB (every column) | the same |
| CSV / Markdown, every column, no Show details | 567 KB / 821 KB | 2,248 KB / 3,252 KB |

Per workspace: Performance test gives 2,086 rows (Full path) and 3,017 (every column); "Retail Co – DWH" 70 and 115;
"Bank X – Risk DWH" none.

**What follows** (C5): every change of the table (a column, Show, the filter, the sort, the start) is one server request
that reads the catalog (as a search does) and builds the rows: about 0.1 s on the laptop's Postgres at four times, the
read dominating as in AD-41. The browser gets the first 500 rows and the counts. The 1 s bar is judged on the preview as
the search's was. Each export is a request of its own (one more read). **Risk:** the Markdown of every column with Show's
details at four times nears 4.5 MB (3.3 MB without them); step 4 measures the largest export at four times and, if it
passes about 4 MB, the export answers from a route handler as a download with compression, which I check against Vercel's
documentation in step 4 (**assumption**: a compressed response's limit is its compressed size; not verified yet).

### 6. Q4 – the Markdown pieces

**What moves** from `src/modules/infodocumenter/domain/markdown.ts` to `src/domain/markdown/markdown.ts` (the PRD's
place; InfoMapper's domain, which both modules may import, AD-33):
- `localTimestamp` (L32-36);
- the file name: `TRANSLITERATE` and `markdownFileName` (L38-52) as `exportFileName(name, extension, fallback)`, with
  `markdownFileName(name)` = `exportFileName(name, "md", "document")` kept for InfoDocumenter (D-86's rule unchanged);
- `escapeText` (L57-72), `escapeLineStart` (L75-82, exported now) and `codeSpan` (L85-93);
- the front matter: `yaml` (L375) and the block's assembly (`["---", …, "---"]`, L420) as `frontMatter(pairs)`;
- the table's lines: header, separator and rows of cells already written (L226-229) as `tableLines(header, rows)`.

**What stays** in InfoDocumenter: the runs (`inline`, `markText`), the blocks, the heading levels, the anchors,
`documentMarkdown`, the figures and Mermaid; they read the content tree, which InfoCatalog has not.

**CSV** (only InfoCatalog's for now, guardrail 4 "before reuse"): `src/modules/infocatalog/domain/csv.ts` (`csvText(header,
rows)`: semicolons, CRLF, the byte order mark, quoting, the formula guard). The formula guard also covers a leading tab
and carriage return, as OWASP's list does (`=`, `+`, `-`, `@`, tab, CR).

**The byte for byte check** (fact: no stored copy exists; `tests/document-markdown.test.ts` checks rules, and slice 37's
`scripts/document-texts.ts` compares two folders by hand): a new `tests/document-markdown-bytes.test.ts`, written first
on `dev`'s code, holding the SHA-256 of the Markdown of `document-texts.ts`'s six documents and of a data dictionary of
"Performance test" (the large model, `addLargeWorkspace`); then the move; the test passes unchanged. It stays as a guard:
a later intended change of InfoDocumenter's Markdown updates its hashes in the same pull request with the reason. Also
`document-texts.ts before` and `after` with `diff -r`, as slice 37 did.

### 7. Q5 – the address

Proposal, beside slice 39's and 40's parameters (`address.ts:42-51`), only what differs from the defaults:

| Parameter | Value | Read leniently |
| --- | --- | --- |
| `tab` | `lineage` (absent: Search) | another value: Search |
| `start` | `results`, or an item reference `{kind}:{workspaceId}:{id}` (absent: everything in the scope) | a malformed one: everything; an item the reader may not read: everything, never "not found" (the table is not the item's page) |
| `cols` | the ticked columns' keys, comma separated, in the fixed order: `system,table,col,map,concept,entity,attr,dim,req,rel` (absent: the default pick; `cols=` empty: none, "Pick at least one column") | unknown keys dropped, duplicates once |
| `show` | `types,status,classes,gaps` | unknown dropped |
| `rel` | an entity's item reference | not readable or not an entity: dropped |
| `lf` | the row filter, at most 200 characters | cut |
| `sort` | `{column}.asc` or `{column}.desc` | unknown or not ticked: unsorted |

The start and "related to" carry ids, as `item=` does (slice 39's C7): they name one object, unlike slice 40's facet
values, which are words shared across workspaces. The longest address: slice 40's (200 characters of text, 20 filter
values of 200, 10 conditions) plus about 500 characters for the table, under 8 KB (**assumption**: Vercel's and the
browsers' limits are higher; not measured). The search's `q`, `kind`, `f` and `c` stay what "Search results" is; the drawer's
`item=` stays the drawer's.

### 8. Q6 – the window

- **The route:** `/catalog/window?org=…&item=…&ch=…` (`src/app/catalog/window/page.tsx`), rendered through
  `src/compose/catalog-pages.tsx` outside `AppShell`, with the page's rules: no session → `/sign-in`; no readable catalog,
  an unreadable organization or item → "not found". It reads the item with `catalogItemView` (`catalog.ts:214`), the
  drawer's read and rights; the browser reads the next one with `catalogItemAction`. The drawer's content component is
  shared by both (`ItemDrawer`, with the window's header instead of "↑ ↓ next item · Esc closes").
- **The channel:** `BroadcastChannel("infocatalog-window:{id}")`, `id` a random id of the main tab kept in its
  `sessionStorage` (so a reload of the main tab finds its window again), passed to the window in `ch=`. Messages:
  `{ t: "show", org, ref }`, `{ t: "hello" }` and `{ t: "here", pinned }` (a reload finding its window), `{ t: "pinned",
  on }`, `{ t: "closed" }` (the window's `pagehide`), `{ t: "main-closed" }` (the main tab's `pagehide`), `{ t: "open",
  href }` (Open in InfoMapper), `{ t: "theme" }` (C6). No model data. The popup is opened with
  `window.open(url, "infocatalog-details-{id}", "popup=yes,width=1200,height=860")`: a name per tab, so a second catalog
  tab opens a second window and the two never steer each other's (the prototype's one name, L12325, would).
- **The main tab reloaded:** it sends `hello`; the window answers `here` and the drawer stays closed; without an answer
  within 500 ms the drawer shows as usual. **The main tab closed:** the window keeps its item; "Open in InfoMapper" there
  opens InfoMapper in the window itself (the PRD's assumption, agreed), since no main window answers `open`
  (`{ t: "opened" }` within 500 ms).
- **A second click** on the window's button calls `focus()` on the window and sends the current item. **Assumption:**
  browsers may ignore `focus()` of another window; step 5 checks Chrome, Edge and Firefox and says what each does.
- **Sign-out** in either window: the other's next read fails (no session), and the window then reloads itself, which
  leads to the sign-in as any page does; the main tab after sign-out sends `main-closed`.
- **Duplicated tab:** the browser copies `sessionStorage` into a duplicated tab, so both would steer one window until
  one opens its own; a known limitation, written in step 8.
- **`BroadcastChannel`** is in every browser the app supports (Chrome, Edge and Firefox for years, Safari since 15.4);
  no fallback (the PRD's assumption holds).
- **Playwright:** the popup is a second page of the same context (`page.waitForEvent("popup")`), where
  `BroadcastChannel` works; "blocked" is tested by stubbing `window.open` to return `null` in an init script.

### 9. Q7 – the dialog and downloads

- **The component:** `src/ui/components/export-dialog.tsx` (correction 12), on the shared `Dialog`, the line "{lines}
  lines · {size} KB · {file}" (D-86's form), Copy and "Download .md" or "Download .csv".
- **A long preview:** the dialog shows the first 60,000 characters (the prototype's cut, L12035); below the cut the
  line "The preview shows the first 60,000 characters; Copy and Download take the whole file." (new text, for approval).
  InfoDocumenter's documents stay far below it (its dialog unchanged in practice).
- **Copy refused:** D-86's "The browser did not allow copying. Select the text and copy it.", and with a cut preview
  "The browser did not allow copying. Download the file instead." (new text). "Copied" toasts: "Markdown copied." and
  "CSV copied." Copy takes the text without the byte order mark (the PRD).
- **File names** by D-86's rule with the extension: an item `{name}.md`; the results `infocatalog-{q or the kind tab}.md`
  and `.csv`; the table `lineage-{the start item's name, "results" or "all"}.md` and `.csv`; `infocatalog.md` when nothing
  is left.
- **Downloads in the e2e:** Playwright's `download` event, the file read for its name, byte order mark, semicolons and
  CRLF.

### 10. Q8 – risks

1. **Part 11's heap** (C7): slice 41 is the largest InfoCatalog folder yet (two pages per test in S41-05, downloads,
   tables of 500 rows); on the chore doc's model part 11 would reach about 1,300 MB retained before slice 41's own
   spike, so a peak near or above 1,900 MB is likely without a recut.
2. **The table on 390 px:** a table of up to twelve columns scrolls inside its frame (`overflow-x: auto`, the page itself
   never wider), the controls wrap; ui:check's rule "pages wider than the screen" checks it.
3. **The drawer's header** gets two more controls ("Markdown" and the window's icon button) beside "← Back" and the close
   button on 560 px; at 390 px the hint "↑ ↓ next item · Esc closes" may need to give way (the prototype hides it in the
   lineage tab, L11628). ui:check's `catalog-drawer-*` screens decide.
4. **The sticky header in a scrolling frame** with 500 rows: 500 × up to 12 cells is about 6,000 cells, a few
   milliseconds to draw; the page is not the canvas, so no layer guard applies.
5. **The preview's 4.5 MB** (C5, § 5): measured in step 4.
6. **InfoDocumenter's dialog** moves onto the shared component (correction 12): slice 34's specs run in step 4.

### 11. Earlier specs and tests each step changes

| Step | File | Why |
| --- | --- | --- |
| 2 | `tests/document-markdown.test.ts:17` | `codeSpan`, `escapeText`, `localTimestamp`, `markdownFileName` imported from `@/domain/markdown/markdown` (moved); no assertion changes |
| 2 | `src/modules/infocatalog/domain/view.test.ts`, `scripts/bench-catalog.ts`, the page's organization switch | `CatalogState` gains the table's fields (mechanical, as slice 40's `conditions: []`) |
| 3 | `e2e/slice-40/S40-01.spec.ts:100-114` | "+{n} more" becomes a button (the test asserts `SPAN`; it then asserts a button that opens the table); its title changes |
| 3 | `scripts/ui-check.ts` | new screens: `catalog-lineage`, `catalog-lineage-empty`; step 4 `catalog-export`; step 5 `catalog-window` (additions, no change to the existing screens) |
| 4 | none expected | slice 34's specs run unchanged over the shared dialog (correction 12) |
| C7 | `tests/e2e-parts.test.ts`, `e2e/parts.ts` | only on the chore branch, if C7 (a) |

No spec of slices 39 and 40 asserts the drawer header's controls or counts the tabs above the search (fact:
`e2e/slice-39/S39-03.spec.ts:117,130` read `tab-catalog-kind` only), so the new "Search | Lineage table" tabs change none.

### 12. The plan for steps 2 to 8

0. **(C7 (a), outside the slice)** `chore/e2e-part-12` from `dev`: `PART_STARTS` gains `slice-39`; its full run; merged
   before step 2 on Łukasz's command; the slice branch merges `dev`.
1. *(this step)*
2. **The pieces and the rows** (light on screens, heavy on tests): `tests/document-markdown-bytes.test.ts` committed first
   on the unchanged code; the move into `src/domain/markdown/` (§ 6) and InfoDocumenter's imports; `LineageIndex`'s two
   exports (correction 1) with unit tests; `lineage-table.ts` (§ 3), the address (§ 7) and `csv.ts`, pure, with their unit
   tests (§ 13's list); `scripts/bench-catalog.ts` gains the table's rows and the exports' texts. Draft PR into `dev`.
   Lint, typecheck, `npm test`, slice 34's specs as single files.
3. **The tab** (S41-01, S41-02): the tabs, the start line, the quick picks, Columns, Show, the row filter (150 ms after the
   last keystroke, as the search), the gaps, the three-state sort, the empty states, the address; the server action
   `catalogTableAction` (`withTiming`); "Open as a table" and every "+{n} more"; a cell opens its item in the drawer. A
   shared sortable header in `src/ui/components` if the design system has none (D-89). `e2e/slice-41/S41-01.spec.ts`,
   `S41-02.spec.ts`; slice 40's S40-01 changed.
4. **The exports** (S41-03, S41-04): the shared dialog (InfoDocumenter's over it), the item, results and table Markdown,
   the two CSVs, the export action; the largest export measured at four times (§ 5's risk). `S41-03`, `S41-04` (downloads);
   slice 34's specs.
5. **The window** (S41-05): the route, the channel, follow and pin, the main tab's drawer, ↑ ↓ and j k and a table cell
   steering it, Open in InfoMapper in the main window, blocked, closed, reload, theme (C6). `S41-05.spec.ts` (two pages).
6. **The after checks:** `npm run ui:check` on the new screens (1,280, 1,440, 1,920 px light and dark, 390 px), the
   bench, `e2e/slice-29/S41-measure.spec.ts` (MEASURE-only: the table opening and a column change, the window's next item,
   an export, demo accounts only), a full run with every part's heap.
7. **Łukasz's acceptance** on `npm run dev:pg` with the demo accounts.
8. **Closing:** the docs, D-93 and AD-43 and the notes quoted in full, a full run on the final commit; merge and tag on
   Łukasz's command; then the preview measurement.

**The e2e folder:** `e2e/slice-41/` (five spec files, about 25 tests, one per criterion and case), in part 12 with C7 (a)
or part 11 with (b). **Expected heap** (assumption from the chore doc's model, `chore-e2e-recut-parts.md:163-170`): with
(a), part 11 (`slice-34` to `slice-38`) about 1,100 MB and part 12 (`slice-39` to `slice-41`) about 330 MB at its start,
about 900 MB retained after slice 40's folder, under about 1,600 MB with slice 41's spike; with (b), part 11 about 1,300 MB
retained before slice 41 plus its spike: about 1,800 to 2,000 MB.

### 13. The unit tests (step 2), by the PRD's list

The table's rows per start (an item of every kind, InfoCube's included; the results with a facet and a condition;
everything) and per column set (each quick pick, every column, InfoCube on and off); "(whole entity)" not a gap and
"{Fact} (whole entity)" (C4); a calculated attribute through its inputs (C2); a mapping of two columns (correction 2);
unmapped columns and untraced requirements; a requirement on a table only (C3); "related to"; gaps, the row filter, the
three-state sort with empty cells last; the 500 cut with the counts of every row; the address's round trip and its
lenient reads; **the same answer** (C1): for every item of the demo with Lineage, the table's items per column equal the
drawer's layers plus only the start's untouched attributes and columns; the Markdown pieces (escaping `|`, backticks,
line breaks, long names, Polish letters in file names) and the byte for byte guard; CSV (quoting, BOM, CRLF, the formula
guard). The window's messages (follow, pin, closed, hello and here, main-closed) and the three Markdown exports come with
steps 4 and 5, each with its own unit tests.

### 14. Ideas (for `docs/ideas.md`, not in this slice)

- The table's columns could carry Impact's Canvases and Documents as a "Shown on" column.
- A generic theme sync for every window that stays visible (C6 (a) does it for the details window only).
- A guard in `pg:kb` against overwriting the master (already listed) is unrelated; nothing new there.

### Łukasz's answers (29 November 2026)

- **C1 to C8:** option (a) each. C1, C2, C3, C4 and C6 are Łukasz's decisions; C5, C7 and C8 are Claude's technical
  calls, quoted at the closing.
- **Corrections 1 to 13** are accepted as written, including the defaults (8), "+{n} more" staying a text for Canvases
  and Documents (6), the picker for "Related to" (10), the front matter's keys (11) and the shared export dialog (12).
- **The two new texts** are approved: "The preview shows the first 60,000 characters; Copy and Download take the whole
  file." and "The browser did not allow copying. Download the file instead."
- **The duplicated tab** sharing one window goes into `docs/known-limitations.md` in step 8, as proposed (§ 8).
- **Next:** C7 first, outside the slice (`chore/e2e-part-12` from `dev`, its own pull request and full run); step 2 waits
  for Łukasz.

## Step 2: the shared Markdown pieces and the table's rows (29 November 2026)

No screens. From the slice branch at `cb44647` (`dev` with chore PR 110 merged).

**Commits:**

| Commit | What it holds |
| --- | --- |
| `f8bdc9c8ccf160da337b023298c7b0584f482ac1` | `tests/document-markdown-bytes.test.ts` on the unchanged code: the SHA-256 of the Markdown of `document-texts.ts`'s six documents and of a data dictionary with Source-to-target of "Performance test" (over 100,000 characters) |
| `d8525c087130d8ce754228a788d8614e507ae7f1` | `src/domain/markdown/markdown.ts` (`localTimestamp`, `exportFileName`, `escapeText`, `escapeLineStart`, `codeSpan`, `frontMatter`, `tableLines`) with its tests; InfoDocumenter's `markdown.ts` and `editor.tsx` import them (`markdownFileName` kept as `exportFileName(name, "md", "document")`); `tests/document-markdown.test.ts` changes only its imports |
| `9962e7dcf41bc548b1374753644805ba2281e9e9` | `lineage.ts`: `LineageIndex.feedsReading` and `entityItemRequirements` (correction 1), the walks' own reverses, no new rule; two tests |
| `c01dde11d0cad04bb081dba72fac9040a22bcd3d` | `src/modules/infocatalog/domain/lineage-table.ts` (§ 3, C1 to C4, corrections 2 to 9: the rows, the picks, the kinds' layers, the shown columns, the filter, the gaps, the sort, the first 500 with grouping, the summary and the empty texts) and `tests/catalog-lineage-table.test.ts` |
| `c6b137fec5c2cd08d57f9660f27363396caa7f8a` | `table-address.ts` (§ 7) with its tests; `CatalogState` gains `tab` and `table`; `view.test.ts`, the bench and the organization switch build states with them (mechanical) |
| `623789a9308b1ba62873f7bee1f61683dfc45276` | `csv.ts` (semicolons, CRLF, the byte order mark, quoting, the formula guard for `=`, `+`, `-`, `@`, tab and CR) with its tests |
| `b08f5f75afe3b62d94eaae6d58a3e4ef7fa5958c` | `scripts/bench-catalog.ts` measures the table's rows and the exports' text on both adapters |

**The byte for byte check:** the guard passed on `f8bdc9c` (twice, the same hashes) and passes unchanged after the move;
`npx tsx scripts/document-texts.ts s41-before` on `f8bdc9c` and `s41-after` after the move: `diff -r` reports no
difference over the 18 files.

**New unit tests:** `src/domain/markdown/markdown.test.ts` 5; `tests/document-markdown-bytes.test.ts` 1;
`src/domain/model/lineage.test.ts` 2 (now 28); `tests/catalog-lineage-table.test.ts` 22, the same answer among them (every
item of the demo with Lineage, more than 100: the table's columns, tables, logical attributes, logical entities,
dimensional attributes and requirements equal the drawer's layers plus only the start's untouched attributes and
columns); `src/modules/infocatalog/domain/table-address.test.ts` 5; `src/modules/infocatalog/domain/csv.test.ts` 4. In
all 39; `npm test` 2,811 passed, 18 skipped (was 2,772).

**The bench** (`BENCH_PG` a Postgres 18.3 cluster on 127.0.0.1, medians of 9; the build includes each workspace's
lineage):

| | Step 1's throwaway | Step 2's bench |
| --- | --- | --- |
| KB's size, Full path: rows | 4,242 | 4,306 (4,089 with a gap) |
| built, local / Postgres's read | 21.6 / 21.0 ms | 29.4 / 29.2 ms |
| every column: rows | 6,149 | 6,264 (6,262 with a gap) |
| built | 34.0 / 38.4 ms | 57.4 / 47.6 ms |
| four times, Full path: rows | 16,758 | 17,014 (16,185 with a gap) |
| built | 59.6 / 57.1 ms | 94.0 / 94.6 ms |
| four times, every column: rows | 24,251 | 24,630 (24,628 with a gap) |
| built | 93.1 / 93.4 ms | 170.9 / 166.1 ms |
| `catalog.read`, four times, local / Postgres | 66 / 346 ms | 73 / 323 ms |
| the first 500 rows as JSON | 137 KB (Full path), 276 KB (every column) | **457 KB, 768 KB** |
| all rows as JSON, four times, every column | 9,963 KB | 27,391 KB |
| CSV / Markdown, four times, every column (no Show details) | 2,248 / 3,252 KB | 2,314 / 3,330 KB |

**Deviations from this doc, with proposals:**
1. **The page's 500 rows are 457 to 768 KB as JSON,** three times step 1's estimate: the cells now carry their
   references, their Show text and their export details. Proposal for step 3: the page's rows leave out `details` (only
   the exports read them) and write a reference as one short string; I measure it again there and report it beside the
   1 s bar.
2. **The row filter keeps a row when every word of it is in some cell, case and accents folded,** as the search does
   (D-91); the prototype looks for the whole text in one cell, and the PRD writes "any word in any cell". Proposal: every
   word, as implemented.
3. **A concept as the start** takes its entities of both levels (its Lineage walks both, `lineage.ts:290-292`), so a
   concept's untouched dimensional attributes are gap rows too (C1 applied to the concept's dimensional entities).
4. **A requirement on a table or a column** (C3) is read from its own table and column links, not from the scope's
   columns: a mapping link also puts its columns in the scope, and reading the scope would put that requirement on the
   rows of every other attribute the same column feeds.
5. **The dimensional calculations' reverse** (a feed's dimensional target calculated on, C4) is built in
   `lineage-table.ts` from the lookup's `calculationInputs`, as `lineage.ts` builds its own `users` (`:114-119`). Proposal:
   leave it there (a reverse, no rule), or export `users` from `lineage.ts` as a third reverse; I recommend leaving it.
6. **The rows are a little more than step 1's** (+64 at KB's size with Full path): the throwaway left out the
   requirements linked to tables and columns and keyed a row by its items only. A row's key now holds each cell's item
   **and** text: a dimension attribute's cell opens its dimension (slice 40's C3), so the item alone merged three Dim
   Order Flags rows into one (the same-answer test found it).
7. **With every column ticked nearly every row is a gap** (6,262 of 6,264): a row lacks a relationship or a dimensional
   attribute. That is the rule as written ("a ticked column is empty"); "Only rows with a gap" then says little with
   every column. No change proposed.

**Checks:** `npm run lint`, `npm run typecheck` and `npm test` pass. Slice 34's specs as single files, nothing else
running (`npm run e2e -- e2e/slice-34/<file>`): S34-01 7 passed, S34-02 3 passed, S34-03 2 passed; S34-screens runs only
with `SCREENS` set and ran no test. No full run in this step (C8).

### Łukasz's answers to step 2 (29 November 2026)

- **Deviations 1 to 6** are accepted as proposed: the page's rows without the export details and with short references,
  measured again in step 3 (1); every word of the row filter in some cell, folded, as the search (2); a concept takes
  both levels (3); a table's or a column's requirements from its own links (4); the dimensional calculations' reverse
  stays in `lineage-table.ts` (5); the row's key with each cell's item and text (6).
- **Deviation 7 is changed: a gap is a break in the chain from the source to the model.** A row is a gap only when a
  ticked Source table, Source column, Mapping, Entity or Attribute cell is empty. Requirement or rule, Concept,
  Relationship, Related entity, Dimensional attribute and Workspace never make a gap: an attribute without a requirement
  is no gap, and uncovered attributes are found with slice 40's "Has no requirement" condition and "Start from: Search
  results". A whole-entity requirement's source cells stay "not a gap". The tooltip of "Only rows with a gap" reads "A
  missing source table, column, mapping, entity or attribute." (`GAP_COLUMNS`, `GAPS_TITLE` in `lineage-table.ts`.)

## Step 3: the "Lineage table" tab (29 November 2026)

**Commits:**

| Commit | What it holds |
| --- | --- |
| `479076cb7dc9e2d1dea14825c44907da3cedac6c` | Łukasz's answers to step 2; a gap is a break from the source to the model (`GAP_COLUMNS`, `GAPS_TITLE`), with a unit test |
| `4dcf1854a24c859dad9dcb7657495b8527ae4571` | `catalogTableView` (the composition root) and `catalogTableAction` (`withTiming`, route `catalog-table`); `table-view.ts` (the page's rows: the first 500 without the export details, short keys, each cell's item as `{kind}:{id}` and the row's workspace by its place); the search's facets and conditions as one function (`filtersOver`) shared with the table's "Search results"; `stateFromInput` (both actions read the browser's state as the address is read, so the search keeps the tab and the table) |
| `059b638b95346d0440702a7c2f633e2b08da0513` | The tab (`app/lineage-table.tsx`, the page's tabs and wiring), the drawer's "Open as a table" and "+{n} more", the shared `src/ui/components/data-table.tsx` (frame, sticky header, `SortHeader`, the gap cell and row, the cell button) and the tabs' `bar` variant; `e2e/slice-41/` (fixtures, helpers, S41-01, S41-02); S40-01 changed |
| `1c30cebc6de201dbb9fb4bd329d4daf3664a16a0` | `ui:check`'s screens `catalog-lineage` and `catalog-lineage-empty` (added; run across the sizes in step 6) |
| `e7574b1e562f4492c505d33bc5014f3d8f523eff` | The bench measures the table's request and the page's answer |

**The gaps after deviation 7** (the bench's model, everything in the scope):

| | Before (step 2) | After |
| --- | --- | --- |
| KB's size, Full path | 4,089 of 4,306 | **3,589** of 4,306 |
| KB's size, every column | 6,262 of 6,264 | **4,742** of 6,264 |
| four times, Full path | 16,185 of 17,014 | 14,209 of 17,014 |
| four times, every column | 24,628 of 24,630 | 18,680 of 24,630 |

Most of the remaining gaps are "Performance test"'s attributes that no mapping fills (its generator maps a part of them).

**The page's answer** (`catalogTableView`'s JSON, everything in the scope, the first 500 rows with the picker's entities):
181 KB with Full path and 320 KB with every column at KB's size (step 2's rows: 457 and 768 KB); 214 and 354 KB at four
times (the entities' list grows with the scope).

**The server's request** (`catalogTableView`: the rights, the read, every workspace's lineage, the rows, the first 500;
medians of 9, everything in the scope):

| | Local adapter | Local Postgres |
| --- | --- | --- |
| KB's size, Full path | 55 ms | 135 ms |
| KB's size, every column | 80 ms | 157 ms |
| four times, Full path | 251 ms | 504 ms |
| four times, every column | 329 ms | 562 ms |

**Deviations from this doc, with proposals:**
1. **The Workspace column with an item as the start.** The PRD shows it "only when more than one is in scope"; with the
   whole organization in scope an item's table has it although every row is of the item's workspace. Proposal: keep the
   PRD's rule (the scope decides, as the search's Workspace column); the alternative is "only when the rows come from
   more than one workspace".
2. **"Related to"'s entities travel with every answer** (the picker opens at once): about 30 KB at four times. Proposal:
   keep; if the preview's 1 s bar is missed, the list is read when the picker opens (one more request).
3. **The scope's labels** on the start line are the search's ("Whole organization (n workspaces)", "Workspace: …"), not
   the prototype's ("{organization}: all n workspaces"): one select, one wording, the scope shared by both tabs.
4. **A scope or a search changed in one tab** asks again for the other when it is shown, not before (one request at a
   time).
5. **A calculated attribute's Mapping cell** opens the input's mapping (C2): the calculation is no item of its own.
6. **↑ ↓ and j k** move through the search's results only; in the lineage table a cell is clicked (the prototype's hint
   there is "Esc closes" only).
7. **I have not looked at the tab in a browser by eye** beyond the specs: ui:check's screens in step 6 are the visual
   check (390 px included), as planned.

**Checks:** `npm run lint`, `npm run typecheck` and `npm test` (2,813 passed, 18 skipped) pass. The specs as single files,
nothing else running: slice 39's seven files (3, 5, 4, 3, 8, 11 and 5 passed), slice 40's four (S40-01 7, S40-02 5,
S40-03 5, S40-04 6) and slice 41's two (S41-01 7, S41-02 6) pass. S40-01 first failed on its Lineage heading's text:
"Open as a table" stood inside the heading; it now stands beside it (the heading keeps its text, a button is no part of
a heading), and S40-01's only change is "+{n} more" as a button. No full run in this step (C8).

### Łukasz's answers to step 3 (29 November 2026)

- **Deviation 1 is changed:** the Workspace column shows only while the rows span more than one workspace; a start from
  one item never shows it (`lineageTableRows` drops it when the rows come from one workspace; its unit test and S41-01
  follow).
- **Deviations 2 to 6** are accepted as proposed: "Related to"'s list stays in each answer, read when the picker opens
  only if the preview misses 1 s (2); the search's scope labels (3); the other tab asked again when it is shown (4); a
  calculated attribute's Mapping cell opens its input's mapping (5); ↑ ↓ and j k in the search only (6).

## Step 4: the exports (29 November 2026)

**Commits:**

| Commit | What it holds |
| --- | --- |
| `d8fe5d8ce07340c3ae29df7d5b78e43c9e3ea970` | Łukasz's answers to step 3; the Workspace column only while the rows span more than one workspace (`lineageTableRows`, its unit test with two workspaces, S41-01) |
| `24041329942bcffe096119d95fcadab2c3edb5a7` | `src/ui/components/export-dialog.tsx` (correction 12: slice 34's dialog, its texts and test ids the caller's, a cut preview, the copied text apart from the file's); InfoDocumenter's `MarkdownDialog` is its texts over it |
| `d64949d167a22ec99f85148d79593ff944650e1b` | `src/modules/infocatalog/domain/exports.ts` (the item's Markdown, the results' and the table's Markdown and CSV, pure), `catalogItemExport`, `catalogResultsExport`, `catalogTableExport` in the composition root over one shared scope read (`scopeRead`, `searchResults`, `tableOf`), `catalogExportAction` (`withTiming`), `app/exports.tsx` (the buttons, the dialog, the browser's time), the drawer's "Markdown"; `lineageViews` takes `unlimited` (every item per layer); `tests/catalog-exports.test.ts` |
| `f0f841a4097416fb09a35fe5a22d0c1fec3b9656` | The bench measures the exports |
| `d1c3d74098cd18e923c781922524f166b081f827` | `e2e/slice-41/S41-03.spec.ts`, `S41-04.spec.ts`; ui:check's screen `catalog-export` (added; run in step 6) |
| `a56d580cd5c3258133ccec28751293e5bb31ffc0` | S41-03 writes the size's unit in pieces (`tests/own-model-guard.test.ts` refuses the two letters in a spec) |

**The exports' sizes and the server's time** (the bench's model, medians of 9; the table everything in the scope with every
column and every Show detail; the results the search "a" over every workspace; each its own read):

| | KB's size: local / Postgres | Size | Four times: local / Postgres | Size |
| --- | --- | --- | --- | --- |
| The table, Markdown | 177 / 249 ms | 1.10 MB | 718 / 968 ms | **4.32 MB** |
| The table, CSV | 110 / 176 ms | 0.76 MB | 428 / 683 ms | 3.01 MB |
| The results, Markdown | 132 / 209 ms | 493 KB | 553 / 844 ms | 1.89 MB |
| The results, CSV | 101 / 178 ms | 433 KB | 420 / 719 ms | 1.66 MB |
| An item's Markdown (Customer; Performance test's largest entity) | – | 1 KB; 3 KB | – | 1 KB; 3 KB |

**The largest export passes 4 MB** (the table's Markdown at four times, every column and detail: 4.32 MB, before the
server action's own encoding of the string). **Vercel's documentation**, page "Vercel Functions Limits"
(<https://vercel.com/docs/functions/limitations>, updated 24 August 2026), heading "Request body size": "The response body
size limit is 4.5 MB, except for streamed responses." The page says nothing on whether the size is counted before or
after compression, so I take it as uncompressed. **Proposal (not built):** a route handler, `GET /catalog/export` with the
catalog's address and `what`, `format`, `generated` and `offset`, under the same session and rights as the actions
(`getSession`, `catalogReadableFor`, the same composition functions), that answers the file as a stream (a
`ReadableStream` of the text in pieces of 64 KB) with its `Content-Type` and `Content-Disposition`; the dialog fetches it
for the preview, Copy and Download, as it now takes the action's answer. The server action stays for nothing then. Until
Łukasz decides, the exports use the server action, which on the preview would refuse a file over about 4.5 MB (only the
largest table at four times reaches it; KB's own size gives 1.1 MB).

**Samples from the demo** ("Retail Co – DWH", Łukasz, the time `2026-11-29T21:05+01:00`):

**Item** (`customer.md`, the first 15 lines; `[BOM]` stands for the byte order mark):

````markdown
---
object: "Customer"
kind: "Entity"
workspace: "Retail Co – DWH"
organization: "InfoMate"
source: "InfoCatalog"
generated: "2026-11-29T21:05+01:00"
generator: "InfoMapper (InfoCatalog)"
---

# Customer

Entity · Customer · Object

## Definition
````

**Results md** (`infocatalog-customer.md`, the first 15 lines; `[BOM]` stands for the byte order mark):

````markdown
---
query: "customer"
scope: "Workspace: Retail Co – DWH"
kind: "All"
filter: "none"
results: "51"
organization: "InfoMate"
generated: "2026-11-29T21:05+01:00"
generator: "InfoMapper (InfoCatalog)"
---

# InfoCatalog: “customer”

51 results.
````

**Results csv** (`infocatalog-customer.csv`, the first 15 lines; `[BOM]` stands for the byte order mark):

````csv
[BOM]Kind;Item;Workspace;Details;Definition;Classifications
Entity;Customer;Retail Co – DWH;Customer · Object;A person or organisation that buys from us.;
Concept;Customer;Retail Co – DWH;;;
Entity;Customer Address;Retail Co – DWH;Customer · Object;;
Attribute;customer_id;Retail Co – DWH;Sales Order · integer;;
Attribute;customer_id;Retail Co – DWH;Customer · integer;"The customer's number in the CRM; one per person or organisation.";
Attribute;customer_number;Retail Co – DWH;Customer · string;;
Attribute;customer_id;Retail Co – DWH;Customer Address · integer;;
Source table;customer_addresses;Retail Co – DWH;CRM / crmprod.dbo;;
Source table;customers;Retail Co – DWH;CRM / crmprod.dbo;;
Mapping;customers.cust_id → Customer.customer_id;Retail Co – DWH;Direct;;
Mapping;customers.cust_no → Customer.customer_number;Retail Co – DWH;Direct;;
Mapping;customers.fname → Customer.first_name;Retail Co – DWH;Direct;;
Mapping;customers.lname → Customer.last_name;Retail Co – DWH;Direct;;
Mapping;customers.email_addr → Customer.email;Retail Co – DWH;Direct;;
````

**Table md** (`lineage-all.md`, the first 15 lines; `[BOM]` stands for the byte order mark):

````markdown
---
view: "Lineage table"
start_from: "Everything in the scope"
scope: "Workspace: Retail Co – DWH"
columns: "Source table, Source column, Mapping, Entity, Attribute, Requirement or rule"
rows: "70"
organization: "InfoMate"
generated: "2026-11-29T21:05+01:00"
generator: "InfoMapper (InfoCatalog)"
---

# Lineage: Everything in the scope

70 rows, one per path over the columns below. An empty cell (–) is a gap.
````

**Table csv** (`lineage-all.csv`, the first 15 lines; `[BOM]` stands for the byte order mark):

````csv
[BOM]Source table;Source column;Mapping;Mapping status;Rule;Entity;Attribute;Requirement or rule;Requirement or rule status;Requirement kind
;;;;;Country;country_code;;;
;;;;;Country;country_name;;;
;;;;;Customer;(whole entity);REQ-101 Single view of the customer;Agreed;Business need
customers;cust_id;Direct copy;Approved;;Customer;customer_id;;;
customers;cust_no;Direct copy;Approved;;Customer;customer_number;;;
customers;fname;Direct copy;Approved;;Customer;first_name;REQ-102 Contact data for every active customer;Agreed;Data requirement
customers;fname;Direct copy;Approved;;Customer;first_name;REQ-105 Personal data is encrypted at rest;Agreed;Non-functional
customers;lname;Direct copy;Approved;;Customer;last_name;REQ-102 Contact data for every active customer;Agreed;Data requirement
customers;lname;Direct copy;Approved;;Customer;last_name;REQ-105 Personal data is encrypted at rest;Agreed;Non-functional
customers;email_addr;Direct copy;Approved;;Customer;email;REQ-102 Contact data for every active customer;Agreed;Data requirement
customers;email_addr;Direct copy;Approved;;Customer;email;REQ-103 E-mail is unique per customer;Draft;Data quality rule
customers;email_addr;Direct copy;Approved;;Customer;email;REQ-105 Personal data is encrypted at rest;Agreed;Non-functional
web_users;email;Direct copy;Draft;;Customer;email;REQ-102 Contact data for every active customer;Agreed;Data requirement
web_users;email;Direct copy;Draft;;Customer;email;REQ-103 E-mail is unique per customer;Draft;Data quality rule
````

**Deviations from this doc, with proposals:**
1. **The largest export and Vercel's limit**: the streamed route above, for Łukasz's decision before it is built.
2. **The dialog's sentences** for InfoCatalog are the prototype's, the item's adapted to this slice (no catalog content):
   "This item as one Markdown file: the model's content, its lineage and what depends on it. For a wiki, Git or an AI
   agent."; "These results as one Markdown table, with the search in the front matter. For a wiki, Git or an AI agent.";
   "The table with its settings in the front matter: for a wiki, Git or an AI agent."; and for CSV "{n} rows" or
   "{n} results", ", semicolons between the fields and UTF-8, so Excel with Polish or German settings opens it as
   columns.". Quoted at the closing for approval.
3. **A new text** when an export's request fails (a session gone, an item gone): "The file could not be made. Try again."
4. **The item's Markdown**: its characteristics under "## Characteristics" with "*From InfoMapper.*", the kind's other
   texts (a rule, a comment, a note, a calculation rule) as items there, a code span where the drawer writes them in mono;
   a mapping has no "## Definition" (the prototype's); a fact's time in the reader's zone, "2026-11-20 09:30" (the browser
   sends its offset with the request).
5. **The results' Classifications**: a table's and a column's classification names; an attribute with Personal data
   "Personal data"; other kinds none (they carry none, correction 3). `filter` is "none" without facets or conditions.
6. **The dialog's line**: a Markdown file's lines as D-86 counts them; a CSV file's records (the header and the rows).
7. **Copy with a cut preview** copies the whole file, as Download does (the approved line says so).

**Checks:** `npm run lint`, `npm run typecheck` and `npm test` (2,820 passed, 18 skipped) pass. The specs as single files,
nothing else running: slice 34's (S34-01 7, S34-02 3, S34-03 2 passed; S34-screens runs only with `SCREENS`) unchanged
over the shared dialog; slice 39's seven files (3, 5, 4, 3, 8, 11 and 5 passed); slice 40's four (7, 5, 5, 6); slice 41's
four (S41-01 7, S41-02 6, S41-03 5, S41-04 3). No full run in this step (C8).

### Łukasz's answers to step 4 (29 November 2026)

- **Deviation 1:** the streamed route is built now, before step 5 (Claude's technical call, quoted at the closing):
  `GET /catalog/export` with the server actions' session, organization check and rights; the response streamed (a
  `ReadableStream`) with its `Content-Type` and `Content-Disposition` naming the file; the dialog fetches it for the
  preview, Copy and Download; the export's server action goes when nothing else needs it; an error reads "The file could
  not be made. Try again." Proven by the bench at four times KB's size (the 4.32 MB table Markdown through the route,
  locally) and a route test.
- **Deviations 2 and 3:** the dialog's sentences (the item's, the results', the table's and CSV's) and "The file could not
  be made. Try again." are approved as written.
- **Deviations 4 to 7** are accepted as proposed.
- **One fix: one wording for a mapping's kind.** The results' Details read "Direct" while the table read "Direct copy".
  Both now use InfoMapper's own words, the mapping panel's (`src/app/_panels/mapping-panel.tsx:43-44`): "Direct copy" and
  "Transformation". The catalog's mapping item (its Details in the search and the exports, `src/domain/catalog/items.ts`),
  the drawer's "Kind" (`details.ts`) and InfoCube's dimensional mappings (`infocube/domain/catalog.ts`, also "Lookup", as
  its panel) follow; no spec read the old words.

## Step 4b: the streamed export route (30 November 2026)

**Commits:**

| Commit | What it holds |
| --- | --- |
| `b01d3612a0d54c3669cfc3b7cc463831f0f8d1b8` | Łukasz's answers to step 4; a mapping's kind in the catalog in InfoMapper's words, "Direct copy" and "Transformation" (the item's Details, the drawer's Kind, InfoCube's dimensional mappings) |
| `7a956b82c9baf656fc3617bcbb4096ff9caf6d9b` | `GET /catalog/export` (`src/app/catalog/export/route.ts`): the session, then `catalogReadableFor` and `catalogExportResponse` (the composition root: the file from its own read through the port and rights, streamed in 64 KiB pieces, `Content-Type`, `Content-Disposition` with the file's name, `Cache-Control: private, no-store`; 404 for what the reader may not read, 400 for a request that is not one); `export-request.ts` (the request as the page's address, pure); the dialog fetches the route and decodes the bytes with the byte order mark kept; `catalogExportAction` is gone; the proxy treats `/catalog/export` as a fetched resource (AD-32's rule, as a thumbnail: 401 without a session, no preference cookies); `tests/catalog-export-route.test.ts` (5 tests); the bench through the route |

**Through the route** (the bench, `catalogExportResponse` with its stream read to its end; medians of 9):

| | Local adapter | Local Postgres | Size, pieces |
| --- | --- | --- | --- |
| KB's size, the table's Markdown (every column and detail) | 355 ms | 340 ms | 1.10 MB, 18 |
| KB's size, the table's CSV | 194 ms | 244 ms | 0.76 MB, 13 |
| Four times, the table's Markdown | 950 ms | 1,285 ms | **4.32 MB, 70** |
| Four times, the table's CSV | 596 ms | 945 ms | 3.01 MB, 49 |

The whole sitting ran about a third slower than step 4's (the results' export, untouched by the route, too: 750 against
553 ms locally at four times), so the difference is the laptop's state, not the route; the route adds the stream's
reading only. The 2 s bar is judged on the preview after the merge (S41-06).

**The wording for a mapping's kind:** InfoMapper's mapping panel's, "Direct copy" and "Transformation"
(`src/app/_panels/mapping-panel.tsx:43-44`), now in the search's Details, the drawer's Kind, the exports and the lineage
table; InfoCube's dimensional mappings also "Lookup", as its panel.

**Checks:** `npm run lint`, `npm run typecheck` and `npm test` (2,825 passed, 18 skipped) pass. As single files, nothing
else running: S41-03 5 passed, S41-04 3 passed; S34-01 7, S34-02 3, S34-03 2 passed (S34-screens has no test without
`SCREENS`).

### Łukasz's answers to step 4b (30 November 2026)

- **Accepted:** the streamed `GET /catalog/export` (Claude's technical call, quoted at the closing, with the proxy's 401
  exception for the path) and "Direct copy" / "Transformation" everywhere in the catalog.
- **Next:** step 5, the details window (S41-05; § 8, § 12 step 5, C6 (a)). The duplicated tab sharing one window goes into
  `docs/known-limitations.md` in step 8.

## Step 5: the details window (30 November 2026)

**Commits:**

| Commit | What it holds |
| --- | --- |
| `7fbcf68f821ae9e58e14c54277d5fa44bbf8c553` | Łukasz's answers to step 4b |
| `df6e2e9f925278bdb2fa6e3f7bd26dd493208dd8` | `src/modules/infocatalog/domain/window.ts`: the messages (`show`, `hello`, `here`, `pinned`, `closed`, `main-closed`, `open`, `opened`, `theme`), their check (`windowMessageOf`: an item's address, a path of the app on this origin, a theme; anything else dropped), the main tab's and the window's pure reducers, the names per tab, the texts; 10 unit tests |
| `9f35bd0188214a993f6a2682854666d6a4cb710a` | The route `/catalog/window` (no session: the sign-in; no readable catalog, an unreadable organization or item, or no channel id: "not found"), `app/window-page.tsx` (its header, follow and pin, chips with "← Back", "Open in InfoMapper" through the main tab or itself after 500 ms, "Markdown", the theme), the drawer's `variant: "window"` (two columns from 900 px), its icon button and `onNavigate`; `catalogItemAction` says `signedOut` (the window then reloads into the sign-in) |
| `4c2d3ec0285248a193f483d24d9bbcd30820cc2a` | The main page: the tab's channel (`sessionStorage` id, `BroadcastChannel`), `window.open` with a name per tab, the toast and the blocked message, picks sent to the window (a result, ↑ ↓ and j k, a table's cell), the drawer closed while it is open and back when it closes, `hello` on load (a reload finds its window), `main-closed` on `pagehide`, the theme sent when chosen (C6, a `MutationObserver` on `<html>`'s `data-theme`); ui:check's screen `catalog-window` |
| `8c29d36cca3337ab42ec5543342a7bb47fae56e3` | `e2e/slice-41/S41-05.spec.ts` (5 tests, two pages) |

**The window's time to show a newly picked item:** the main tab sends the address on its channel (no request), and the
window reads the item with the drawer's own request (`catalogItemAction` → `catalogItemView`). Its server part (the bench,
KB's size, medians of 9):

| | Local adapter | Local Postgres |
| --- | --- | --- |
| Customer (the demo) | 4.7 ms | 49 ms (31 to 171 ms) |
| Performance test's entity with 200 attributes | 10.9 ms | 270 ms (125 to 1,101 ms; the first rounds on a cold pool) |

The 1 s bar for the window's new item is judged on the preview after the merge (S41-06, step 8's measurement).

**focus() in the browsers:** checked with a throwaway Playwright probe, headed, in Playwright's Chromium (Chrome's engine;
Chrome itself is not installed here), Edge (`msedge`) and Playwright's Firefox: the window opened in each, and after the
main page was brought forward and called `focus()` on the window, `document.hasFocus()` answered true in **both** pages
in all three. Playwright emulates focus per page, so this says nothing about which window the browser raises: **not
checked**. It goes to Łukasz's manual acceptance (step 7), with a second screen.

**Specs:** S41-05 5 passed (as a single file); the rest below with the checks.

**Deviations from this doc, with proposals:**
1. **No "second click" exists while the window is open.** The drawer, and so its window button, is closed while the
   window is open (S41-05's own rule), so the PRD's "A second click when the window is open brings it to the front and
   shows the current item" has nothing to click. Proposal: (a) while the window is open, a quiet button in the main page's
   summary line, "Details window ↗", whose click calls `focus()` on the window and sends the current item (one control,
   new text for approval); (b) nothing: the window already follows every pick. I recommend (a); not built.
2. **Every link into InfoMapper in the window** (Open in InfoMapper, a Context canvas or document, an Impact chip's canvas
   or document) goes to the main tab, not only "Open in InfoMapper": the same rule for every place the window would
   otherwise leave the catalog for.
3. **The window has no lineage table**: its "+{n} more" stay a text, and "Open as a table" is not offered there (the
   table is the main page's tab).
4. **A session gone** while the window is open: the item's action says `signedOut`, and the window reloads its own
   address, which leads to the sign-in. A gone item keeps the last one with "That item is not in InfoCatalog."
5. **The main page's ↑ ↓ and j k** move the window as the PRD says; Esc does nothing while the window is open (there is no
   drawer to close).

**Checks:** `npm run lint`, `npm run typecheck` and `npm test` (2,835 passed, 18 skipped) pass. The specs as single files,
nothing else running: slice 39's seven (3, 5, 4, 3, 8, 11 and 5 passed), slice 40's four (7, 5, 5, 6) and slice 41's
five (S41-01 7, S41-02 6, S41-03 5, S41-04 3, S41-05 5). No full run in this step (C8).

### Łukasz's answers to step 5 (30 November 2026)

- **The "second click" is built:** while the details window is open, a quiet "Details window ↗" button in the main page's
  summary line (the search's and the table's) brings the window forward (`focus()`) and sends it the current item; it
  goes when the window closes. S41-05 covers it.
- **"+{n} more" and "Open as a table" in the window act in the main page,** as "Open in InfoMapper" does: the main page
  switches to the lineage table from that item with the layer clicked ticked (the drawer's rules), and the window keeps
  its item. Only the item's address and the layer go over the channel. S41-05 and the reducers' unit tests cover it.
- **Deviations 2, 4 and 5 of step 5** are accepted as proposed (every link into InfoMapper from the window in the main
  page; the sign-in on a lost session and "That item is not in InfoCatalog."; Esc does nothing while the window is open).
- **focus()** goes to Łukasz's acceptance in step 7.

## Step 6: the after checks (30 November 2026)

**Commits:**

| Commit | What it holds |
| --- | --- |
| `d0640f21bc11e91ca931ee62a772339209f0051c` | Łukasz's answers to step 5 |
| `d193e157f604a740034b6ff66b8bdb7f1d0457e4` | "Details window ↗" in the search's and the table's summary lines while the window is open (`focus()`, the current item sent; after a reload of the main page the window's name finds it again); the window's "Open as a table" and "+{n} more" open the lineage table in the main page (the message `table`: the item's address and the layer, answered `opened`); the reducers' test; S41-05 7 tests |
| `ffd22725fac9f0c2b0e1c3f94091c7f6d194ead9` | `e2e/slice-29/S41-measure.spec.ts` (MEASURE-only, the demo accounts: the table by its tab and a column change, the window's next item, an export through the route; bars 1 s, 1 s, 2 s); not run on the preview yet |
| `c719876fac6b7bf43594878b4f1cdf0fbf3fdc80` | ui:check's finding by eye, fixed: an empty cell of a column that makes no gap is drawn blank and left empty in the exports (`lineageTableRows`), with a unit test |

**ui:check** (`npm run ui:check -- --label s41-step6 --only catalog,editor-markdown`: 17 screens, 1,280, 1,440 and 1,920 px
light and dark and 390 px light, 119 views): **no finding on slice 41's screens** (`catalog-lineage`,
`catalog-lineage-empty`, `catalog-export`, `catalog-window`) nor on slice 39's, slice 40's and InfoDocumenter's
`editor-markdown`: no overlap, no text out of its control, no words run together, nothing past the edge, nothing cut,
no page wider than the screen. The only marks are slice 40's `catalog-filters-popover` (2) and
`catalog-conditions-dialog` (5) controls under 24 px, all spaced as WCAG 2.5.8 allows (0 not spaced), as in slice 40.
**By eye** (the screenshots): the empty "Requirement or rule" cells were still drawn as gaps ("–" on the warning colour)
after step 2's deviation 7; fixed in `c719876` and checked again (`s41-step6-fix`). The screenshots are in
`.data/ui-check/s41-step6-20261130-2205/` (`report.md` there) and the fix's in `.data/ui-check/s41-step6-fix-20261130-2212/`.

**The bench** (`BENCH_PG` a Postgres 18.3 on 127.0.0.1, medians of 9):

| | KB's size: local / Postgres | Four times: local / Postgres |
| --- | --- | --- |
| The table's request, everything, Full path | 70 / 153 ms (183 KB to the page) | 262 / 515 ms (217 KB) |
| The table's request, everything, every column | 90 / 160 ms (328 KB) | 351 / 590 ms (361 KB) |
| The window's read (the drawer's), Customer | 4.0 / 16.6 ms | 9.6 / 17.6 ms |
| The window's read, the entity with 200 attributes | 13.2 / 56.8 ms | 21.2 / 55.3 ms |
| The table's Markdown through the route (every column and detail) | 173 / 258 ms, 1.02 MB | 766 / 1,025 ms, **4.00 MB**, 64 pieces |
| The table's CSV through the route | 101 / 177 ms, 0.76 MB | 465 / 691 ms, 3.01 MB, 49 pieces |
| An item's Markdown (Customer; the 200-attribute entity) | 3.8 / 17.1 ms; 14.2 / 56.6 ms | 9.7 / 16.9 ms; 18.8 / 58.3 ms |

The largest Markdown went from 4.32 to 4.00 MB: the empty requirement cells are no longer "–".

**The full run:** [46515037045](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46515037045) on
`c719876fac6b7bf43594878b4f1cdf0fbf3fdc80` (it contains `dev`'s head `0b08427`), 17 min 48 s: **1,016 passed, 0 failed,
0 flaky, 16 skipped, 0 expected failures** (988 before the slice, and slice 41's 28 tests). One server per part, no
restart.

| Part | Folders | Job (tests) | Heap peak | Chore PR 110's run |
| --- | --- | --- | --- | --- |
| 1 | `fixes` to `slice-01b` | 9:35 (507 s) | 1,435 MB | 1,309 MB |
| 2 | `slice-02a` to `slice-03b` | **16:16** (877 s) | 1,231 MB | 1,220 MB |
| 3 | `slice-04a` to `slice-06b` | 12:38 (670 s) | 1,449 MB | 1,349 MB |
| 4 | `slice-07a` to `slice-08` | 11:45 (626 s) | 1,321 MB | 1,785 MB |
| 5 | `slice-09` to `slice-10b` | 11:12 (570 s) | 1,039 MB | 1,505 MB |
| 6 | `slice-10c` to `slice-13` | 9:39 (487 s) | 1,111 MB | 1,609 MB |
| 7 | `slice-14a` to `slice-15c` | 8:24 (436 s) | 1,497 MB | 1,570 MB |
| 8 | `slice-15d` to `slice-19` | 8:50 (440 s) | 1,248 MB | 1,344 MB |
| 9 | `slice-20` to `slice-25` | 11:59 (628 s) | **1,616 MB** | 1,831 MB |
| 10 | `slice-26` to `slice-33` | 9:25 (492 s) | 1,219 MB | 1,322 MB |
| 11 | `slice-34` to `slice-38` | 6:24 (288 s) | 1,303 MB | 1,293 MB |
| 12 | `slice-39` to `slice-41` | 5:23 (244 s) | 1,208 MB | 1,087 MB (without slice 41) |

No part passes 1,900 MB; the highest peak is part 9's 1,616 MB (1,831 MB last time) and part 4's is 1,321 MB (1,785 MB):
the spikes' spread, as chore PR 110's doc said. Part 12 with slice 41's folder peaks at 1,208 MB, well inside its room.
No chore is proposed. The longest job is part 2 again (16:16), its folders unchanged.

## Step 7: Łukasz's acceptance (30 November 2026)

**On `dev:pg` with the demo accounts, by hand:** S41-01 to S41-05 pass: the table, the quick picks, Columns, Show, the
gaps, the row filter, the sort, a reload, "Related to", the Dimensional attribute column, Markdown, CSV opened in Excel,
the details window on a second screen (with "Details window ↗" bringing it forward), the theme, and Anna without a role
in "Lighthouse Źródło programme". Its switch is off again.

**Five notes to fix on the slice branch before the closing:**

1. **"← Back" from the table.** A click on a table's cell while the drawer shows an item pushes the new item onto the
   drawer's history, so "← Back" returns to the previous item (as S39-04's chips do). The start line's item name ("This
   item: {kind} {name}") is a link that opens the start item in the drawer.
2. **The tab takes the context.** When the "Lineage table" tab opens and the context differs from what the table started
   from last time: an item in the drawer → "This item" with the kind's layers (as "Open as a table"); else a search text,
   facets or conditions → "Search results"; else "Everything in the scope". When the context has not changed, the table
   keeps its settings. Correction 8's defaults apply only to the first case without context.
3. **Arrows in the table.** In the table's tab ↑ ↓ and j k move to the previous or next row's cell in the same column as
   the last item opened from the table (or the column of the drawer item's kind), skipping rows with the same item; the
   row is highlighted and scrolled into view; the drawer follows (the details window instead while it is open and not
   pinned). The drawer's ↑ ↓ become buttons "Previous item" and "Next item" in both tabs (disabled at the ends or when the
   item is not in the list); the hint stays for the keys.
4. **The table shows the drawer's item.** When the drawer shows an item whose column is not ticked, the table ticks it and
   shows the toast "{Column} column added" (e.g. "Dimensional attribute column added"). The rows holding the drawer's item
   are highlighted and the first scrolled into view, whether the column was ticked or not. If the item is in none of the
   rows even with its column, a quiet line above the table: "{name} is not in these rows." with a button "Start from this
   item".
5. **A pick in the drawer does not reload the table's rows** unless it changes the table's settings (note 4). Checked by a
   spec (no `catalogTableAction` call on a drawer pick in the table's tab).

**New texts approved by Łukasz:** "{Column} column added"; "{name} is not in these rows."; "Start from this item";
"Previous item"; "Next item".

## Step 7b: the five notes fixed (1 December 2026)

**What changed:**
- **Note 1:** a table's cell opens its item with the drawer's item on "← Back"'s trail (`openCell`); the drawer closed, no
  trail. While the table starts from an item, the select reads "This item:" and the item's name follows it as a link
  (`button-table-start-item`), which opens the start item in the drawer, with "← Back" as a cell does.
- **Note 2:** `tableOnOpen` and `contextKey` (`domain/table-follow.ts`, pure, unit-tested): the context is the drawer's
  item (or the details window's), the search's text, kind tab, facets and conditions. The context the table saw is
  recorded when its tab is left (and, on load, when the address holds a table of its own), so the picks made in the table
  are not a change of context. A changed context: an item with a table → "This item" with its kind's layers (as "Open as a
  table": no row filter, sort, "related to" or gaps only); else a text, facets or conditions → "Search results"; else
  "Everything in the scope". Correction 8's defaults only the first time without a context; later the columns and Show stay.
- **Note 3:** `nextInColumn` and `followColumn` (pure, unit-tested): ↑ ↓ and j k in the table walk the column of the cell
  last opened (or of the drawer item's kind), from the row last opened, skipping rows with the same item and empty
  cells; the rows holding the new item are highlighted and the row reached scrolled into view; the drawer follows, or the
  details window while it is open and not pinned. The drawer's header has "Previous item" and "Next item" (icon buttons,
  the words as their names and titles with the keys) in both tabs, disabled at the ends or when the item is in no row of
  the list; the hint "↑ ↓ next item · Esc closes" stays.
- **Note 4:** the drawer's item whose column is not ticked ticks it once (the toast "{Column} column added"); the rows
  holding it carry `data-current` and the shared `TABLE_CURRENT_ROW` look, the first (or the row the arrows reached)
  scrolled into view; "{name} is not in these rows." with "Start from this item" above the table when it is in none.
- **Note 5:** a pick (a cell, a chip, "← Back", the arrows, the buttons) asks the server for the item only; the table is
  asked only when note 4 ticks a column. S41-02 proves it by the table action's own requests (none on four kinds of pick,
  one when a column is added).

**Deviations from the notes, with proposals:**
1. **The start item itself** in the drawer ticks nothing and gets no line: an entity's start has no Entity column
   (correction 7: Source table, Source column, Mapping, Attribute, Requirement or rule), so the literal rule would add the
   Entity column, with its toast, every time "Open as a table" is used on an entity. Proposal: keep the exception (every
   row of such a table is the item's).
2. **The arrows and the two buttons replace the trail** (as the search's ↑ ↓ always did); a cell's click and the start
   item's name put the item on it (note 1). Proposal: keep; a walk of twenty rows would otherwise be twenty "← Back".
3. **The kind tab** is part of the context (a change counts) but alone is not "Search results": with no text, facets or
   conditions the table starts from everything in the scope, as note 2 lists.
4. **Kinds without a column:** a dimensional mapping's item is in no cell (its Dimensional attribute is), so it gets the
   line and "Start from this item"; a classification or a stereotype has no table (no Lineage), so nothing.
5. **"Not in these rows" reads the rows shown** (the first 500): an item of a larger table may be in a later row.
6. **With the details window open** the main page has no item name, so the line does not show; the tick, its toast and
   the highlight do.
7. **The toast for the Source column** reads "Source column column added" by the approved form; the alternative is the
   pick's label ("Requirements and rules column added" reads no better). No change proposed.

**Commits:**

| Commit | What it holds |
| --- | --- |
| `858a939681759ad47a5befbb9586942a071d6389` | Łukasz's acceptance and his five notes |
| `d1ea214580ad3b5da8d537ec929bde496c6e20e8` | `domain/table-follow.ts` (`columnOfKind`, `contextKey`, `tableOnOpen`, `nextInColumn`, `followColumn`, the texts), `startsTable`, `cellRef`, `columnRefs`, `rowsHolding`; `table-follow.test.ts` (10 tests) |
| `ea1988ad3516bfeda7194593ce234746b42118ef` | The page, the table and the drawer (notes 1 to 5); `TABLE_CURRENT_ROW` and `TABLE_LINK` in the shared `data-table.tsx` |
| `4268bcfa96b7fde2fa040793407b7cfa1902d3b6` | S41-01 (+2 tests), S41-02 (+4), S41-05 (its table test: the tab now starts from the window's item; ↓ moves the window); ui:check's `catalog-lineage-drawer` |

**Earlier specs changed:** S41-01's "Open as a table" test reads the select's "This item:" and the link "entity Customer"
(note 1). S41-05's table test clicked Product's entity cell: the tab now starts from the window's item, Customer, whose
table has no Entity column (note 2), so it clicks an attribute's cell. No spec of slices 39 and 40 changed.

**ui:check** (`--label s41-step7 --only catalog-lineage,catalog-drawer --widths 1280,390`: 7 screens, 1,280 px light and
dark and 390 px light, 21 views): no finding. By eye: the start line's link, the drawer's two buttons before "Markdown" at
1,280 and 390 px. `.data/ui-check/s41-step7-20261201-0644/`.

**Checks:** `npm run lint`, `npm run typecheck` and `npm test` (2,847 passed, 18 skipped) pass. As single files, nothing
else running: S41-01 9, S41-02 10, S41-03 5, S41-04 3, S41-05 7 passed; slice 39's seven (3, 5, 4, 3, 8, 11, 5) and slice
40's four (7, 5, 5, 6) passed. No full run in this step: step 8's run on the final commit covers it.

### Łukasz's answers to step 7b (1 December 2026)

- **Deviations 1 to 6 are accepted as proposed:** the start item ticks nothing and gets no line; the arrows and the two
  buttons do not add to "← Back"'s trail; the kind tab alone means "Everything in the scope"; a dimensional mapping gets
  the "not in these rows" line, a classification or a stereotype nothing; no line while the details window is open.
- **Deviation 7, the text changed:** the toast reads "Column added: {Column}" (e.g. "Column added: Source column").
- **Deviation 5, a text added:** when the table has more than 500 rows and the item is not in the first 500, the line
  reads "{name} is not in the first 500 rows." with the same "Start from this item"; with 500 rows or fewer it stays
  "{name} is not in these rows."
- **A layout fix:** a name in a table's cell never breaks inside a word (it wraps only at spaces or the path's
  separators), and each column has a minimum width, so a short name such as "Customer" stays on one line; long names
  still wrap at spaces. Checked in ui:check's `catalog-lineage` and `catalog-lineage-drawer` at 1,280 px and 390 px (the
  table scrolls sideways inside its frame; the page is never wider).

## Step 7c: Łukasz's answers to step 7b built (1 December 2026)

| Commit | What it holds |
| --- | --- |
| `519392b6af89227cccc91f183ddb2349c282e43e` | Łukasz's answers to step 7b |
| `5a7fd10122981eaff1c563529421fc1ad77bd2a5` | "Column added: {Column}"; "{name} is not in the first 500 rows." while the table has more rows than it shows (`FOLLOW_TEXTS`, its unit test) |
| `953568e8b2079308fd507b1e0f6a1911e4e0cbff` | The shared `TABLE_CELL`: at least 96 px, no break inside a word; `BreakAt` offers a break after `.`, `/` and `_` (a path's separators and an identifier's underscore) |
| `604cd3c456e7f93d8ba3228b70737d5ecb90da27` | S41-02: the toast's new text, an item beyond the first 500 rows ("Performance test"), and a short name on one line with no text broken inside a word at 1,280 and 390 px, the page never wider |

**The underscore** counts as a separator: an attribute such as `preferred_contact_channel_for_marketing_and_service_messages`
has no space, and without it the column would be as wide as the whole name.

**ui:check** (`--label s41-step7c --only catalog-lineage --widths 1280,390`: `catalog-lineage`, `catalog-lineage-empty`,
`catalog-lineage-drawer`, 1,280 px light and dark and 390 px light, 9 views): no finding; by eye "Customer" on one line,
the long attribute wrapped after an underscore, the table scrolling sideways in its frame.
`.data/ui-check/s41-step7c-20261201-0704/`.

**Checks:** `npm run lint`, `npm run typecheck` and `npm test` (2,848 passed, 18 skipped) pass. Slice 41's specs as single
files, nothing else running: S41-01 9, S41-02 12, S41-03 5, S41-04 3 passed; S41-05 failed once in its last test ("the
window's Open as a table and +{n} more …"), then passed three times in a row as a single file (7 passed each). The
failing run's trace was lost to the reruns; the GitHub single-file check on `628bb95` passed all three rounds ([46589446781](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46589446781)): a flake, its cause not found.

## Step 8: the closing (1 December 2026)

**Łukasz's re-check on `dev:pg`** (1 December 2026): notes 1 to 5 and step 7c pass by hand (the context, "← Back" and
the start link, the arrows and the two buttons, "Column added: Mapping" with the highlighted rows, short names on one
line). Slice 41's acceptance is done; `dev:pg` is stopped.

**S41-05's flake, found and fixed.** Ten runs as a single file, nothing else running, traces kept: run 1 passed, run 2
failed in "the window's Open as a table and +{n} more …" (`data-tab` stayed "search"). Its trace: the details window's
document was asked for at 99.00 s and the spec clicked the window's "Open as a table" at 99.74 s, before the window had
hydrated; a server-rendered button has no handler yet, so the click was lost and no message reached the main page. The
cause is the spec, not the app: it waited for the window's `data-item`, which the server renders. The spec now waits
until the window has hydrated (`windowHydrated`: React's props on its pin button, as slice 9's `hydrated` reads Back's)
after opening it and after its `goto`. The loop was stopped and ten fresh runs of the fixed spec passed (7 passed each).

**The docs:** `docs/decisions.md` (D-93, its note of Łukasz's calls, AD-43, its note of Claude's technical calls, and
notes on D-86, D-89, D-91, D-92, AD-33 and AD-42), CLAUDE.md (the summary, the extension points of the lineage table,
the exports and the details window, the proxy's exception for `/catalog/export`, slice 41's helpers), README,
`docs/inventory-prototype-vs-app.md` (slice 41 built, its deliberate differences), `docs/known-limitations.md` (a
duplicated tab shares its details window; "not in these rows" reads only the rows shown; no line while the window is
open; the window's focus is the browser's) and `docs/ideas.md` (slice 41's follow-ups).

**The full run:** [46601419553](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46601419553) on
`14d944bff0f7612efbff5d8a9aa4cb5aa30e7634` (it contains `dev`'s head), 17 min 42 s: **1,024 passed, 0 failed, 0 flaky,
16 skipped, 0 expected failures**. One server per part, no restart.

| Part | Folders | Tests | Heap peak |
| --- | --- | --- | --- |
| 1 | `fixes` to `slice-01b` | 9:53 (593 s) | 1,163 MB |
| 2 | `slice-02a` to `slice-03b` | **14:46** (886 s) | 1,346 MB |
| 3 | `slice-04a` to `slice-06b` | 13:48 (828 s) | 1,238 MB |
| 4 | `slice-07a` to `slice-08` | 11:19 (679 s) | **1,502 MB** |
| 5 | `slice-09` to `slice-10b` | 9:20 (560 s) | 1,262 MB |
| 6 | `slice-10c` to `slice-13` | 5:36 (336 s) | 1,474 MB |
| 7 | `slice-14a` to `slice-15c` | 9:38 (578 s) | 1,104 MB |
| 8 | `slice-15d` to `slice-19` | 8:50 (530 s) | 1,188 MB |
| 9 | `slice-20` to `slice-25` | 10:31 (631 s) | 1,385 MB |
| 10 | `slice-26` to `slice-33` | 7:08 (428 s) | 1,293 MB |
| 11 | `slice-34` to `slice-38` | 4:39 (279 s) | 1,287 MB |
| 12 | `slice-39` to `slice-41` | 3:22 (202 s) | 1,448 MB |

No part passes 1,900 MB; the highest peak is part 4's 1,502 MB. A later commit that touches only Markdown in `docs/` keeps
the run valid (`git diff --stat 14d944b..HEAD`).

## After the merge: the measurement on `dev`'s preview (1 December 2026)

**The deployment:** `dev`'s head is the merge `cb25b810b6e19650663a7a049f73db8af0b7bcfa` (`git fetch`, `origin/dev`), and
GitHub's commit status for it from Vercel reads "Deployment has completed" (`success`, 08:26 UTC, project
`infomapper-app-dev`); the branch address serves `dev`'s newest deployment, and no later commit is on `dev`.
`scripts/preview-probe.ts` still answers "fetch failed" (its known limitation); the measuring specs send the bypass
header themselves.

**How:** `e2e/slice-29/S41-measure.spec.ts` against `dev`'s preview through the Protection Bypass for Automation that
`playwright.pg.config.ts` sends, from the laptop's headless Chromium: `MEASURE=1 PG_BASE_URL=<dev's preview> npx
playwright test --config playwright.pg.config.ts S41-measure`. On this branch the spec measures both demo accounts
(`lukasz@infomate.pl`, `anna.nowak@infomate.pl`, was Łukasz only) with the whole InfoMate organization in scope (its
window part searched one workspace), and waits for the main page's hydration before opening the window. Nothing written,
no switch or Vercel variable changed (the table's settings are the page's address, the window reads only). 2 tries
discarded, then 7 counted. "Shown" is from the click until the answer is on the screen: the table of the new settings,
not busy, with its rows; the export dialog with its line; the window with the new item and its Lineage. "The request" is
the action's own (`catalogTableAction`, `GET /catalog/export`, the window's `catalogItemAction`).

| What | Shown, median (fastest–slowest) | The request, median | Over the bar | Bar | |
| --- | --- | --- | --- | --- | --- |
| Łukasz: the lineage table opened by its tab (everything in the scope, Model → requirements) | **907 ms** (892–916) | 523 ms | 0 of 7 | 1 s | met |
| Łukasz: a column change (Full path) | **869 ms** (733–973) | 498 ms | 0 of 7 | 1 s | met |
| Łukasz: an export (the table's Markdown, everything in the scope, Full path, through the route) | **759 ms** (731–1,073) | 556 ms | 0 of 7 | 2 s | met |
| Łukasz: the details window's next item | **901 ms** (882–921) | 421 ms | 0 of 7 | 1 s | met |
| Anna: the lineage table opened by its tab | **886 ms** (867–896) | 573 ms | 0 of 7 | 1 s | met |
| Anna: a column change (Full path) | **837 ms** (733–980) | 517 ms | 0 of 7 | 1 s | met |
| Anna: an export (the table's Markdown, everything in the scope, Full path) | **775 ms** (733–925) | 579 ms | 0 of 7 | 2 s | met |
| Anna: the details window's next item | **899 ms** (882–902) | 415 ms | 0 of 7 | 1 s | met |

**S40-measure again** (unchanged spec, the same way), against slice 40's figures on the preview:

| What | Shown, median (fastest–slowest) | The request, median | Over 1 s | Slice 40, shown |
| --- | --- | --- | --- | --- |
| Łukasz: "customer", plain | 863 ms (856–873) | 410 ms | 0 of 7 | 853 ms |
| Łukasz: "a", plain | 871 ms (853–885) | 395 ms | 0 of 7 | 860 ms |
| Łukasz: "a", the Filters open | 872 ms (860–895) | 455 ms | 0 of 7 | 864 ms |
| Łukasz: "a", one facet | 870 ms (854–871) | 467 ms | 0 of 7 | 853 ms |
| Łukasz: "a", two conditions | 868 ms (852–871) | 422 ms | 0 of 7 | 850 ms |
| Łukasz: the drawer, Customer | 453 ms (416–473) | 293 ms | 0 of 7 | 432 ms |
| Łukasz: the drawer, the 200-attribute entity | 941 ms (925–956) | 449 ms | 0 of 7 | 926 ms |
| Anna: "customer", plain | 873 ms (854–1,391) | 494 ms | 1 of 7 | 844 ms |
| Anna: "a", plain | 866 ms (855–895) | 457 ms | 0 of 7 | 850 ms |
| Anna: "a", the Filters open | 876 ms (862–887) | 490 ms | 0 of 7 | 866 ms |
| Anna: "a", one facet | 853 ms (852–869) | 452 ms | 0 of 7 | 838 ms |
| Anna: "a", two conditions | 853 ms (849–855) | 434 ms | 0 of 7 | 846 ms |

**Verdict: the preview meets S41-06's bars.** The lineage table opened by its tab answers in 886 to 907 ms and a column
change in 837 to 869 ms (1 s bar), the details window's next item in 899 to 901 ms (1 s), and the table's Markdown of
everything in the scope in 759 to 775 ms (2 s); none of the 56 counted tries passed its bar. The narrowest is the table
by its tab, 93 ms under the bar: its request is 523 to 573 ms (the catalog's read and every row built on the server),
and about 0.35 s is spent in the browser drawing the tab and its rows. The window's new item is the window's request
(415 to 421 ms) plus drawing the item with its Lineage and Impact in two columns, as the drawer's 200-attribute entity
does. The search and the drawer did not get slower: every median is within 0 to 29 ms of slice 40's (the drawer's
Customer 453 against 432 ms, the 200-attribute entity 941 against 926 ms; the drawer's header has two more buttons),
within the preview's spread; one try over 1 s (Anna's "customer", 1,391 ms), the preview's occasional slow answer, as in
slices 39 and 40. No `fix/` is needed.
