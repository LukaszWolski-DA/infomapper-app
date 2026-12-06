# Slice 45 – InfoCatalog: completeness and filters: acceptance

Branch `slice/45-infocatalog-completeness-and-filters`, from `dev` at `bc96efd` (PR 126's merge). PRD:
[slice-45-infocatalog-completeness-and-filters.md](slice-45-infocatalog-completeness-and-filters.md).

## Step 1: the check against the code (6 December 2026)

No application code, no migration, no change to any data file, no online database; KB not opened, written or
measured. The facts below were read on `dev` at `bc96efd` (**fact**, with file and line). What I inferred is marked
**assumption**; a figure I estimated without running the app's code is marked **estimate**. Read: CLAUDE.md;
`docs/decisions.md` D-91 to D-98 and AD-41 to AD-45 with their notes; slices 40 to 44's acceptance docs (the bench
sections); the PRD; the prototype's parts the PRD names (`COMP_K`, `compOf`, `compMeter`, `compHtml`, `it7Md`
L12604-12638; the drawer's header chip L11659 and its section order L11664; the results' mark L12348; `FACETS`,
`FLAGS`, `CLAYERS`, `fv`, `queryText` L12090-12169; the lineage table's `LDET` L11891 and its export columns L12053;
the CSS L2174-2188); and the code below.

### 0. The file and the path

| Check | Result |
| --- | --- |
| `dev` | `bc96efdec9c18e15e9efd55908f42730c1c8a94f` (= `origin/dev`), clean; the branch made from it |
| `docs/prd/slice-45-infocatalog-completeness-and-filters.md` | copied from Downloads, 17,623 bytes; `cmp` reports no difference; SHA-256 `5d0bdc54412becaa55d296a66f5004c89a2bc8052a944c649e562eaffec2f194`, as given |
| The prototype | unchanged since slice 44: SHA-256 `89096a7cf922daf579b2489a9c333d6652b0ae63c2243c29036ed59a0275442c` |
| Next free numbers | **D-99** (the last is D-98, slice 47) and **AD-46** (the last is AD-45) |

**The light path holds.** Everything the PRD asks is computed on read in InfoCatalog's domain and the composition root
(`src/compose/catalog.ts`): no table, column, migration, local file format, undo, save chain, canvas layer, table
registry or local adapter change. One caveat I propose to avoid rather than accept (§ 2, Q2): the results' mark would
naturally go into `CatalogMark` (`src/domain/catalog/items.ts:14`), InfoMapper's domain type, as slice 42's "catalog"
mark did; I propose to keep completeness out of `CatalogItem` and `CatalogMark` altogether, so S45-07's "InfoMapper
unchanged" holds literally.

### 1. Q1 – the checks

**Facts.**
- **The prototype's checks** (`compOf`, L12606-12626) per kind, with its labels and fix hints:

  | Kind | Check (label) | Met by (prototype) | Fix hint (prototype) |
  | --- | --- | --- | --- |
  | Entity | Definition | the model's definition | "InfoMapper, or a proposal" |
  | | Owner / Data steward | the effective value | "the catalog entry" |
  | | "Every attribute fed" or "{n} attribute(s) not fed" | no attribute unfed (an entity without attributes: met) | "InfoMapper: map or calculate them" |
  | Attribute | Definition | | "InfoMapper, or a proposal" |
  | | "Fed (mapped or calculated)" | calculated, a mapping or a dimensional feed | "InfoMapper" |
  | | Owner / Data steward | | "the catalog entry, or its entity" |
  | | "Personal data covered by a rule" (only with Personal data) | **any requirement linked directly to the attribute** | "InfoMapper: link a requirement or rule" |
  | Source table | Description | its comment, or the entry's description | "the import's comment, or the catalog entry" |
  | | Owner / Data steward | | "the catalog entry, or its system" |
  | | "Used by the model" | a column read by a mapping | "InfoMapper" |
  | Source column | Description | as the table | "the import's comment, or the catalog entry" |
  | | Owner / Data steward | | "the catalog entry, or its table or system" |
  | | "Used, or marked not needed" | read by a mapping, or not needed | "InfoMapper" |
  | Requirement | Owner | the model's owner | "InfoMapper, or a proposal" |
  | | Data steward | | "the catalog entry" |
  | | "Traced to the model" | any link | "InfoMapper" |

- **Definition:** an entity's and an attribute's catalog item carries `definition_text` (`src/domain/catalog/items.ts:142`,
  `:158`): the plain text of the rich definition (AD-17).
- **Description of a table or a column:** the item's `definition` is `comment ?? note_text` (`items.ts:215`, `:234`):
  the import's comment **or the modeller's note**. Slice 7c (D-57, format 8) moved hand-typed column comments into notes
  (`src/data/local/upgrade-8.ts`), so in older models a modeller's description may live in the note. The entry's
  description is `catalog_entry.description` (`src/modules/infocatalog/domain/types.ts`).
- **Owner, Data steward:** `CatalogItem.people` (`items.ts:58`) holds the effective owner and steward of every item,
  computed by `responsibilityIndex` (`src/modules/infocatalog/domain/responsibility.ts:65`) in `withResponsibility`
  (`src/compose/catalog.ts:86`); a requirement's owner is `owner_name` (`responsibility.ts:137`), its steward its own
  (`:138`). Inheritance is already in the value: nothing new to compute.
- **Fed:** slice 40's gap "Not mapped" is `countsAsMapped(derivations, mapping or feed)` (`facets.ts:120`, D-73's rule
  through a calculation: a calculated attribute counts only through its inputs). This is **stricter than the
  prototype**, whose `fed` takes any calculated attribute (`a.calc`, L12609). The PRD's assumption (S40-03's rule) is
  right and keeps the facet "Gaps: Not mapped" and completeness in agreement.
- **Used / Used or marked not needed:** the gap rule for a column is "no mapping reads it, not marked not needed and not
  retired" (`facets.ts:162-164`); `source_column.not_needed` (`src/domain/types.ts:328`); `lookup.mappingsOfColumn` holds
  live mappings of any status. **A retired column** is not a gap there; the PRD does not say.
- **A rule:** the requirement kinds are `need`, `data`, `business_rule`, `dq_rule`, `non_functional`
  (`src/domain/types.ts:534`), named "Business need", "Data requirement", "Business rule", "Data quality rule",
  "Non-functional" (`src/domain/model/requirements.ts:24-30`). Links point to an entity, an attribute, a mapping, a source
  table or a source column (`liveRequirementLinksOf`, `src/domain/model/workspace-model.ts:106-112`). Slice 40's
  condition "Has requirement or rule: kind Data quality rule" counts requirements **by their scope**
  (`lineage.index.requirementsOf(target)`, `conditions.ts:213-219`): direct links, the entity's links and a mapping's,
  as D-31 counts them. The prototype counts any kind, linked directly to the attribute only.
- **Traced:** `snapshot.requirementLinks` are the live links whose target is live (`workspace-model.ts:106-112`); "at
  least one" is a set lookup.

**Where the PRD is wrong or incomplete.**
1. **The labels differ from the prototype's** ("Fed" vs "Fed (mapped or calculated)", "A rule" vs "Personal data covered
   by a rule", "Used or marked not needed" vs "Used, or marked not needed", "Traced" vs "Traced to the model"), and the
   prototype's entity check says "{n} attributes not fed" when it fails.
2. **The fix hints:** the prototype's "or a proposal" points to InfoCatalog 3, which is not built; its hints are shorter
   than the PRD's ("InfoMapper" alone for Fed, Used, Traced).
3. **Description:** the PRD says "the source's comment or the entry's description" but the item's text the catalog
   already shows and searches is "comment or note".
4. **A retired column** and **"A rule"'s kind and reach** are open (below).

**Proposals.**
- **P1.1 (labels and hints, Claude's call unless you say otherwise):** the prototype's labels, its entity line "{n}
  attribute(s) not fed" when it fails, and the hints without "or a proposal":
  Definition "InfoMapper"; Description "the import's comment, or the catalog entry"; Owner and Data steward "the catalog
  entry" (entity), "the catalog entry, or its entity" (attribute), "…, or its system" (table), "…, or its table or
  system" (column); a requirement's Owner "InfoMapper, on the requirement" (slice 44's own words, "Kept in InfoMapper, on
  the requirement."), its Data steward "the catalog entry"; Fed and Every attribute fed "InfoMapper: map or calculate
  them" / "InfoMapper: a mapping or a calculation"; the rule "InfoMapper: link a data quality rule"; Used and Used or
  marked not needed "InfoMapper: a mapping" / "InfoMapper: a mapping, or Not needed"; Traced "InfoMapper: link it to the
  model". (The PRD's hints, mostly; the prototype's labels.)
- **P1.2 (Description, Łukasz's question Q-A):** (a) the import's comment, the modeller's note or the entry's
  description (what the catalog already shows as the item's text; recommended: a note moved there by slice 7c's upgrade is
  the modeller's description); (b) only the comment or the entry (the PRD, A7.4 literally).
- **P1.3 ("A rule", Łukasz's question Q-B):** (a) a **Data quality rule** among the attribute's requirements **by scope**
  (direct, its entity's, its mappings'), the same answer as slice 40's condition "Has requirement or rule: kind Data
  quality rule" on that attribute (recommended: the facet, the condition and the check never disagree); (b) a Data quality
  rule linked directly to the attribute only; (c) the prototype: any kind, directly.
- **P1.4 (retired column, Claude's call):** a retired column meets "Used, or marked not needed", as it is no gap under
  "Gaps: Not mapped" (`facets.ts:164`); the column is gone from the source and nothing in InfoMapper can fix it.
- **P1.5 (entity without attributes, Claude's call):** "Every attribute fed" met, as the PRD and the prototype say.
- **The kinds:** the five of the PRD; InfoCube's fact, dimension, measure and key have none (A7.4), nor a mapping, a
  relationship, a concept, a source system, a classification, a stereotype or a dimensional mapping. "Entity" means the
  logical kind `entity` (`items.ts`: InfoCube's entities are the kinds `fact` and `dimension`).

**On the demo** (a scratch script over `buildSeed` and `addNewestDemoData` in memory, with P1.2 (b), P1.3 (a), P1.4;
nothing written to `.data/`): "Retail Co – DWH", 179 items, the checks in 12 ms including the lineage's build.

| Kind | Complete | Missing 1 | Missing 2 or more |
| --- | --- | --- | --- |
| Entity | 0 | 0 | 6 |
| Attribute | 0 | 4 (only the steward: Sales Order's order_number, order_date, total_amount, …) | 33 |
| Source table | 1 (`customers`: its entry's description, CRM's owner and steward, read by mappings) | 0 | 5 |
| Source column | 0 | 7 (only the description: `cust_id`, `cust_no`, `fname`, …) | 29 |
| Requirement | 0 | 6 (only the steward: REQ-101 to REQ-106 …) | 0 |

All three facet values have items, so **no demo step is needed** (PRD § 3). The demo's tags are Core, CRM and Contact data
(six live entries).

### 2. Q2 – where it runs

**Facts.**
- `workspaceCatalogItems` (`compose/catalog.ts:72`) runs for every caller of the catalog: the search, the landing
  tile's count (`catalogItemCount`, `:171`), the table, the exports, the drawer. It builds the people for every item, but
  **no lineage**.
- **A plain search builds no lineage and no facet values:** with the filters shut and nothing set,
  `catalogSearchView` returns after the text search (`compose/catalog.ts:235`). The facets, the conditions and the
  lineage are built only when the filters are open or set (`filtersOver`, `:185-206`, `catalogLineage` per workspace).
- Everything completeness reads is in the one catalog read (`CATALOG_TABLES`, `:63`): the snapshot's model, requirements
  and links, the entries (`snapshot.modules.catalog_entry`) and the people (`item.people`). **No second read.**

**Where the PRD costs more than it assumes.** The results' mark "4/5 filled" is shown on a **plain** search too (S45-01),
and "Fed", "Every attribute fed" and "A rule" need the workspace's lookup (`lookupModel`'s mappings, feeds and
attributes) and, for P1.3 (a), the requirement index's scope. So the mark means **building each workspace's lineage on a
plain search**, which today builds none: at four times KB's size the lineage's build is 26 ms (local, today's bench), one
plain search is 353 to 404 ms (local) and the lineage only for the workspaces of the shown results.

**Proposals (Claude's calls).**
- **P2.1:** one pure function `completenessIndex(snapshot, lineage, entries)` in
  `src/modules/infocatalog/domain/completeness.ts` → `of(item): { checks: { key, label, met, fix }[]; met; total } |
  null`; built once per workspace beside the facets, never stored. An entity's "Every attribute fed" reads the same
  `fed` predicate as its attributes (one `countsAsMapped` per workspace, memoised), not the lineage again.
- **P2.2: not in `workspaceCatalogItems`.** Completeness is computed only where it is shown: (1) for the **page's results**
  (at most 200) on every search, building the lineage only for the workspaces that hold a shown result of the five kinds;
  (2) for **every item in scope** only when the facets are computed (filters open or set), reusing the lineage
  `filtersOver` already builds; (3) for the one item of the drawer and its Markdown (`catalogItemView` and
  `catalogItemExport` already build its workspace's lineage). The landing count, the table and the exports never compute
  it. The view carries it apart from the item (a map by `itemKey` into `catalogView` and the drawer's view), so neither
  `CatalogItem` nor `CatalogMark` changes.
- **Estimate of the cost:** per item a constant number of map lookups; per entity its attributes once. At four times KB's
  size (21,955 items) with the filters open, **about 15 to 30 ms** on top of the facets' values (117 ms today, local); on a
  plain search the lineage of the shown results' workspaces (≤ 26 ms) and 200 items' checks (< 1 ms). Step 2's bench
  measures it on the app's code.

### 3. Q3 – the drawer

**Facts.**
- The drawer's header shows the item's marks in `text-drawer-marks` only when there are some
  (`src/modules/infocatalog/app/item-drawer.tsx:165-170`); the drawer's view filters the "catalog" mark out
  (`compose/catalog.ts`, `catalogItemView`'s `marks`).
- **The app's section order** is: the texts, Characteristics, Lineage, Impact, the kind's groups, Context, Catalog,
  Responsibility (`item-drawer.tsx:189-322`). The prototype's (L11662-11664): Definition, Facts, Lineage, Impact, the
  groups, Responsibility, **Completeness**, Catalog.
- The details window draws the same `ItemDrawer` with `variant="window"` (`app/window-page.tsx:150-152`), so a section
  added to the drawer is in the window without more code.

**Where the PRD is wrong.** "After Responsibility, before Lineage; the prototype's order" cannot hold: Lineage comes long
before Responsibility in both the app and the prototype.

**Proposals (Claude's calls).**
- **P3.1:** the section "Completeness · of the metadata" **after Responsibility, last** (right after Responsibility, as
  the prototype; the Catalog box stays where slice 44 put it): the line with the meter and "**{met} of {total}** filled",
  then one row per check: ✓ and its label, or ○, its label and its hint on the right (under the label below 600 px). Read
  only, for every reader, in the details window too.
- **P3.2:** the header's meter **first among the marks** (the prototype's place), "{met}/{total}" with a 36 px bar,
  orange while something is missing and green when complete (the prototype's `pf-comp` and `.full`, through the shared
  chip variants: `chipVariants` in `src/ui/components`), its title "Completeness of the metadata: {met} of {total}
  filled; missing: {labels}" (the PRD's title listing what is missing). The marks' row then shows for the five kinds
  even without other marks. 390 px: the row wraps (`flex-wrap`, as today).

### 4. Q4 – the facets and the condition

**Facts.**
- `FACETS` today: Classification, Status, System, Owner or steward, Gaps (`facets.ts:27-34`); a value is a token
  `{facet}:{value}`, parsed by `parseFilter` (`:66-91`), its counts from `facetAnswer` (`:207-245`): an item without a
  token of a ticked facet drops out (`:217`). The prototype's (L12090): Classification, **Tag**, Status, System, Owner
  or steward, **Completeness**, Catalog and gaps.
- The chips and the condition dialog are drawn from these lists (`app/filters.tsx:104`, `app/conditions.tsx:128`): a new
  facet or layer needs no new screen code.
- `CONDITION_LAYERS`: Mapping, Requirement or rule, Relationship, Definition, Personal data, Owner or steward
  (`conditions.ts:31-48`). The prototype's layer "Catalog entry" (L12129) has a "where" (Owner, Data steward, Tag); its
  "Catalog and gaps" facet has the flag "Has a catalog entry" (L12091).
- An entry exists only while it holds something: an empty save removes it (`entry.ts:192-200`), and every item with a
  live entry has the mark `{ t: "catalog" }` (`entry-items.ts:28`). A dimensional mapping has no entry (slice 42); every
  other kind has one place (`entryTargetOf`, `entry.ts:61-67`).
- The query line names facets by `QUERY_FACET` (`conditions.ts:303`) and writes values by `queryValue` (`:291`: bare when
  one word of letters, digits, `#`, `.`, `-`, else quoted). The prototype's query line has a bug for Completeness (its
  `fn` has no `comp`, so it writes "undefined = Complete", L12161).
- **Earlier specs that count them:** `e2e/slice-40/S40-03.spec.ts:43` expects exactly the five chips in order.

**Proposals (Claude's calls unless you say otherwise).**
- **P4.1 (order):** Classification, **Tag**, Status, System, Owner or steward, **Completeness**, Gaps (the prototype's,
  with slice 40's Gaps last).
- **P4.2 (Tag):** the values are the tags of the items in scope (an item's own entry's tags; never inherited), labelled
  "#Core", grouped by the catalog's folding (`foldText`, as the tag list); several: any; token `tag:{folded}`, e.g.
  `f=tag:core`; the query line `tag = #Core`, `tag in (#Core, "#Contact data")` (the PRD wrote `tag = "Core"`; with the
  "#" the line reads as the search's "#" query and the results show tags).
- **P4.3 (Completeness):** values "Complete", "Missing 1", "Missing 2 or more"; tokens `comp:complete`, `comp:missing1`,
  `comp:missing2`; the query line `completeness = Complete`, `completeness in ("Missing 1", "Missing 2 or more")`. Items
  of other kinds carry no value: not counted, and gone while a value is ticked (as the prototype, and as `facetAnswer`
  already does). The values keep their fixed order (Complete, Missing 1, Missing 2 or more), not by count.
- **P4.4 (the condition):** the layer "Catalog entry", Has / Has no, **no "where"** (the PRD; the owner and steward
  have their own layer since slice 44 and the tags are the facet); token `has.entry` / `no.entry`; chips "Has catalog
  entry" / "Has no catalog entry", the query line `has catalog entry` / `has no catalog entry`. It applies to every kind
  that can have an entry; a dimensional mapping drops out under both (slice 40's § 2.6). Read from the mark "catalog",
  nothing new computed.

### 5. Q5 – exports and the lineage table

**Facts.**
- **The results' export:** `RESULT_HEADER` = Kind, Item, Workspace, Details, Definition, Classifications
  (`exports.ts:164`), filled in `catalogResultsExport` (`compose/catalog.ts:397-434`) from the items, which already carry
  `people` and `tags`: the new columns need no other read. CSV is semicolon-separated with a formula guard (`csv.ts`).
- **The lineage table's "Show":** `SHOW_KEYS` = types, status, classes (`lineage-table.ts:69-71`); each tick adds a
  detail **per column** of the row (a column's or an attribute's classifications as the cell's marks and, in the
  exports, a column "{Column} classifications" after it: `exports.ts:211-228`). A row spans up to ten objects, one per
  column, so "the object the row's main column names" is not how Show works. The address keeps `show=` as a list
  (`table-address.ts:52-76`). The prototype has one tick "Classifications and tags" (L11891) and no owner or steward.
- `lineageTableRows` reads each workspace's snapshot, which holds the entries (`CATALOG_TABLES`), so tags and people are
  at hand per cell (the responsibility index once per workspace).

**Proposals.**
- **P5.1 (results, Claude's call):** after Classifications: **Tags, Owner, Data steward**. Tags "#Core, #Contact data"
  (", " and "#" in both CSV and Markdown, as an item's Markdown writes them since slice 42); the effective owner and
  steward (own or inherited); **empty** where none or for a kind without Responsibility (as an empty Definition). In
  Markdown every cell escaped as today.
- **P5.2 (lineage table, Łukasz's question Q-C):** Show gains **"Tags"** (each ticked column's object's tags under its
  cell as chips, and "{Column} tags" in the exports) and the exports follow Show, so owner and steward need a tick too:
  (a) one more tick **"Owner and steward"**, off by default, adding "{Column} owner" and "{Column} steward" after each
  ticked column whose object has Responsibility (system, table, column, entity, attribute, requirement; a mapping shows
  its target's), shown under the cell on the screen as "Owner: …" (recommended: the same rule as every other detail);
  (b) owner and steward in the exports only, always, for every column with Responsibility (no tick; wider files);
  (c) owner and steward only for the start item's kind's column. Tags and "Owner and steward" are separate ticks from
  "Classifications" (the prototype merged tags into it; slice 41 named the tick "Classifications").
- **P5.3:** InfoDocumenter's documents unchanged (A7.7); `tests/document-markdown-bytes.test.ts` guards it.

### 6. Q6 – Markdown of an item

**Facts.** `itemMarkdown` writes … "## Impact", "## Responsibility" (`exports.ts:101`), "## Catalog" (`:102`) last. The
prototype (`it7Md`, L12637): "## Completeness", "{ok} of {n} filled.", then a task list "- [x] {label}" / "- [ ]
{label} ({fix})".

**Proposal (Łukasz's question Q-D):** "## Completeness" **after "## Catalog"** (the PRD; last, as in the drawer), the
line "{met} of {total} filled." and then (a) the prototype's task list, "- [x] Definition" / "- [ ] Owner (the catalog
entry, or its entity)" (recommended: GitHub, Azure DevOps and most editors draw it as check boxes), or (b) the PRD's
"- ✓ Definition" / "- ○ Owner: the catalog entry, or its entity". Escaped as other text; only for the five kinds.

### 7. Q7 – performance: the bench on `dev` before any change

`BENCH_PG=… npx tsx scripts/bench-catalog.ts` on `dev` (`bc96efd`), the local adapter and a Postgres 18.3 cluster on
127.0.0.1 (initdb in the scratchpad, stopped after; never `infomapper-dev`), medians of 9 after a warm-up. The same
model as slice 44's step 6 (entries on a third of the items, owners and stewards mostly on parents). Reference figures,
no bar.

| What | KB's size, Postgres: slice 44 → today | Four times, Postgres: slice 44 → today | Four times, local adapter: slice 44 → today |
| --- | --- | --- | --- |
| `catalog.read` | 109.6 → 136.4 ms | 377.2 → 534.2 ms | 72.4 → 98.3 ms |
| The index (items with entries and people) | 62.1 → 70.5 ms | 187.3 → 260.7 ms | 187.7 → 257.8 ms |
| A plain search, "customer" | 160.5 → 198.7 ms | 571.1 → 750.1 ms | 289.3 → 353.0 ms |
| A plain search, "a" | 159.3 → 209.9 ms | 571.6 → 925.9 ms | 282.7 → 403.7 ms |
| Filtered: "a", the filters open, none ticked | 244.4 → **295.0 ms** | 890.3 → **1,134.0 ms** (slowest 1,278) | 608.6 → 799.9 ms |
| "a", Owner or steward = Finance team | 271.7 → 290.6 ms | 880.0 → 1,361.5 ms | 579.8 → 933.7 ms |
| "a", has no owner | 270.2 → 282.6 ms | 859.7 → 1,290.4 ms | 543.6 → 718.3 ms |
| The drawer, Customer | 19.9 → 40.1 ms | 19.0 → 22.1 ms | 11.8 → 18.9 ms |
| The drawer, the entity with 200 attributes | 81.9 → 106.9 ms | 78.6 → 93.0 ms | 30.5 → 48.3 ms |
| The organization's suggestions | 25.7 → 28.2 ms | 86.1 → 103.1 ms | 1.5 → 1.5 ms |
| The lineage's build (every workspace) | – → 9.3 ms (local) | – | – → 26.1 ms |
| The facets' values of every item | – → 33.6 ms (local) | – | – → 117.5 ms |

The model is the same as slice 44's (5,641 and 21,955 items; 1,813 and 7,107 entries). The raw output stays in the
scratchpad (numbers only).

**Reading them.**
- **Everything is slower today by about a third, the local adapter as much as Postgres** (the index +37 %, the local
  read +36 %, a local plain search +22 to 43 %), with no change in the catalog's code since slice 44 but slices 46 and 47,
  which touched neither the catalog's read nor its index. The laptop had **0.8 GB free of 8 GB** during the run (Spotify,
  Chrome, the Horizon client open), so it was paging: I read today's figures as the machine, not a regression. **Assumption**
  until an A/B in one sitting proves it.
- **Even so, at four times KB's size on Postgres the filtered search is over 1 s today** (1,134 ms, with a facet 1,362 ms);
  in slice 44 it was 890 ms with 110 ms of margin. At KB's real size it is 295 ms (705 ms of margin).
- **Proposal for step 2 (Claude's call):** run the bench as an A/B in one sitting (the tag `slice-44` in a worktree and the
  branch, each first once, nothing else open), so the figure for completeness is its own cost and not the machine's. If
  the four-times filtered search stays over 1 s on `dev` itself, that is reported, not optimised here (CLAUDE.md, The
  slice cycle, 6): the bar is judged on the preview at KB's size (S45-06), where today's figure leaves ample room.

**What I would cut if the bar is at risk** (on a `fix/` branch, AD-41's plan, never in this slice on my own): (1) the round
trips: the filtered search reads the whole scope and builds every workspace's index on each keystroke's request; cache
the read's index per workspace by its data version for the request's lifetime, or read only the workspaces in scope
(already so for one workspace); (2) completeness only for the page and the facet's counts, as P2.2 proposes anyway;
(3) the conditions' layers only for the layers asked (today every layer of every item while the filters are open,
177 ms at four times, local).

### 8. Q8 – risks

- **The full run's part:** `e2e/slice-45/` joins part 12 (`PART_STARTS`' last is `slice-41`, `e2e/parts.ts`), by the
  recut rule.
- **Earlier specs that change** (assertions of what this slice adds by design; each to be named in the step 2 report):
  - `e2e/slice-40/S40-03.spec.ts:43`: the chips' list (Tag and Completeness added);
  - `e2e/slice-41/S41-03.spec.ts:54` (Customer's Markdown ends with "## Catalog"), `:76` (the results' Markdown header);
  - `e2e/slice-41/S41-04.spec.ts:67` (the results' CSV header);
  - `e2e/slice-42/S42-05.spec.ts:90`, `:93`, `:97` (a table's and two attributes' Markdown anchored at "## Catalog"'s end);
  - `tests/catalog-exports.test.ts:184`, `:194` (the results' headers);
  - `e2e/slice-41/S41-02.spec.ts` only if it reads Show's whole list (it counts "Show · 1"; the default stays Statuses).
  Slice 44's `S44-05` (between Responsibility and Catalog) and slice 42's drawer specs are unaffected by P3.1 and Q-D (a).
- **The light path:** holds (§ 0). No shared infrastructure; the composition root and InfoCatalog's module only.
- **The 1 s bar:** at KB's size 295 ms today (Postgres, server side); at four times 1,134 ms today, over 1 s before any
  change (§ 7: the machine was paging). Completeness adds an estimated 15 to 30 ms to a filtered search at four times.
- **KB:** the manual acceptance names `Building.RecordedBy` and GEDA; I did not open KB to check them (never). Its
  `Building.RecordedBy` must hold Personal data for "A rule" to show.

### 9. The plan for step 2 (one step: build, check and close)

1. `completeness.ts` (pure) with its unit tests: every check per kind, met and missing, inherited people, a retired
   column, an entity without attributes, personal data with and without a rule (by Q-B).
2. The facets Tag and Completeness and the condition "Catalog entry" (`facets.ts`, `conditions.ts`, the address, the
   query line), unit tests for tokens, counts and words.
3. `compose/catalog.ts`: the results' completeness for the page, the facets' for the scope, the drawer's and Markdown's;
   the view's mark and meter; the drawer's section (`app/item-drawer.tsx`, a new `app/completeness-box.tsx`).
4. Exports: the results' three columns; Show's "Tags" (and Q-C's answer); Markdown's section (Q-D).
5. e2e `e2e/slice-45/S45-01` … `S45-07` on the demo (`seed` "full" by default: `addNewestDemoData`); the earlier specs of
   § 8 updated; the bench with "Completeness = Missing 2 or more" and "Tag = Core" at both sizes; `npm run ui:check`
   (the meter, the section, the two facets, the condition, Show; 1,280 to 1,920 px light and dark, 390 px); lint,
   typecheck, `npm test`, the full run; the docs and D-99 (and notes on D-91, D-93, D-94, AD-45 or a new AD-46) quoted
   in full; the manual acceptance steps. Stop.

### 10. Questions for Łukasz

- **Q-A (Description of a table or a column):** (a) comment, modeller's note or entry (recommended); (b) comment or entry
  only.
- **Q-B ("Personal data covered by a rule"):** (a) a Data quality rule by scope, as slice 40's condition (recommended);
  (b) a Data quality rule linked directly to the attribute; (c) any requirement linked directly (the prototype).
- **Q-C (owner and steward in the lineage table's exports):** (a) a Show tick "Owner and steward", off by default, per
  column with Responsibility (recommended); (b) always in the exports; (c) only the start item's column.
- **Q-D (Markdown's list):** (a) the prototype's task list "- [x]" / "- [ ] … (hint)" (recommended); (b) the PRD's "✓" /
  "○ …: hint".

Everything else above marked "Claude's call" stands unless you say otherwise: the prototype's labels with the PRD's
hints less "or a proposal" (P1.1), a retired column met (P1.4), completeness not on `CatalogItem` and computed only
where shown (P2.2), the section last after Responsibility and the meter first among the marks (P3.1, P3.2), the facets'
order and tokens, "#" in Tag's words (P4.1 to P4.3), the condition without "where" (P4.4), the results' columns Tags,
Owner, Data steward, empty when none (P5.1).

## Łukasz's answers to step 1 (6 December 2026)

- **Q-A:** (a) the import's comment, the modeller's note or the catalog entry's description.
- **Q-B:** (a) a Data quality rule anywhere in the attribute's requirement scope, the same answer as slice 40's condition.
- **Q-C:** (a) a "Show" tick "Owner and steward", off by default.
- **Q-D:** (a) the task list, `- [x]` / `- [ ] … (hint)`.
- Every other proposal accepted as written: completeness only where it is shown (the first 200 results, every item in
  scope only while the filters are open, the drawer and Markdown), the section last after Responsibility, the
  prototype's labels with the PRD's hints without "or a proposal", a retired column as used, an entity without attributes
  as fed, the meter first among the marks (orange or green, a title with what is missing), the facets' order,
  `tag = #Core` and the address tokens, the condition without "where", the export's columns after Classifications, no
  demo step, slice 40's stricter "fed".
- **The bench:** Łukasz closes other programs before the A/B; slice 44's tag against the branch in one sitting, reporting
  how much of the third comes from the machine and how much from code merged since slice 44. If the code itself got
  slower, it is reported and not optimised here (its own `fix/` branch).

## Step 2: build, check and close (6 December 2026)

### What was built

- **Completeness** (`src/modules/infocatalog/domain/completeness.ts`, `completenessIndex`): the checks per kind, their
  words (`COMPLETENESS_TEXTS`), the facet's band (`bandOf`) and the meter's title (`meterTitle`); pure, over a
  workspace's snapshot, its lineage's index and lookup and its entries.
- **Where it runs** (`src/compose/catalog.ts`, P2.2 as accepted): `catalogSearchView` computes it for the page's results
  (a workspace's lineage built only for a workspace with a shown result of the five kinds) and, while the facets are
  computed, for every item in scope from the lineage `filtersOver` builds anyway; `catalogItemView` (the drawer and its
  Markdown) from the drawer's own lineage. `workspaceCatalogItems`, the landing count, the table and the exports never
  compute it; `CatalogItem` and `CatalogMark` are unchanged (InfoMapper's domain untouched).
- **The drawer:** the meter first among the header's marks (`CompletenessChip`) and the section last, after
  Responsibility (`CompletenessBody`, `app/completeness-box.tsx`); the details window draws the same drawer.
- **The results:** "{met}/{total} filled" (`resultCompleteness`, `view.ts`) after the marks while something is missing.
- **The facets** (`facets.ts`): `tag` after Classification, `comp` after Owner or steward with its values in their fixed
  order (`FACETS[].order`); tokens `tag:{folded}`, `comp:complete|missing1|missing2`; the query line's `tag` and
  `completeness` (`QUERY_FACET`).
- **The condition** (`conditions.ts`): the layer `entry`, no fields, read from the mark "Catalog" where the item has a
  place for an entry (`entryTargetOf`); `conditionHint`'s own sentence in `app/conditions.tsx`.
- **The exports** (`exports.ts`): `RESULT_HEADER` gains Tags, Owner, Data steward; `itemMarkdown` ends with "## Completeness"
  as a task list. **The lineage table** (`lineage-table.ts`): `SHOW_KEYS` gains `tags` and `people` ("Tags", "Owner and
  steward"), `TAG_COLUMNS` and `PEOPLE_COLUMNS`, each cell's item read through `TableWorkspace.item` (the catalog's items
  of its workspace), drawn under the cell (`tg`, `pp` in `table-view.ts`) and written as "{Column} tags", "{Column}
  owner", "{Column} steward" by the exports.

### A correction to step 1 (Q-B)

Step 1 wrote that a requirement's scope reaches an attribute "directly, through its entity and through its mappings". The
code says otherwise for the entity: since slice 4b-1, "an entity link does not bring its attributes"
(`scopeOfLinks`, `src/domain/model/requirements.ts`). So "Personal data covered by a rule" (Q-B a, slice 40's
condition's answer) is met by a Data quality rule linked to the attribute, to a mapping onto it, or reaching it through a
calculation or a feed, **not** by a rule linked only to its entity. `tests/catalog-completeness.test.ts` holds the three
cases. The facet, the condition and the check still agree. Whether a rule on the entity should count is in
`docs/ideas.md` (slice 45's list).

### Earlier specs and tests changed by design

| File | What changed | Why |
| --- | --- | --- |
| `e2e/slice-40/S40-03.spec.ts:43` | the chips' list gains Tag and Completeness | S45-02, S45-03 |
| `e2e/slice-41/S41-03.spec.ts:53-57` | Customer's Markdown has "## Completeness" after "## Catalog"; it is no longer in the "not yet" list | S45-05 |
| `e2e/slice-41/S41-03.spec.ts:76` | the results' Markdown header gains Tags, Owner, Data steward | S45-04 |
| `e2e/slice-41/S41-04.spec.ts:67` | the results' CSV header gains the same | S45-04 |
| `e2e/slice-42/S42-05.spec.ts:90-97` | the three Markdown texts anchored at "## Catalog"'s end now end before "## Completeness" | S45-05 |
| `tests/catalog-exports.test.ts:178-198` | the results' rows and headers with the three new columns | S45-04 |
| `tests/catalog-facets.test.ts:82` | `tag:` is a facet's token now (was refused) | S45-03 |

S41-02 was not touched (Show's default stays Statuses). No other earlier spec or test changed.

### Manual acceptance (Łukasz, on `dev`'s preview after the merge, on KB)

No migration and no `pg:migrate`; a `pg:backup` before the merge only if KB changed since the last backup.

1. **An attribute with personal data:** open `Building.RecordedBy` in InfoCatalog. The header shows the meter (orange);
   the last section, "Completeness · of the metadata", lists "Personal data covered by a rule" with ○ and "InfoMapper:
   link a data quality rule". (If it shows no such row, `RecordedBy` has no Personal data flag in KB.) A Data quality
   rule linked to the attribute itself (or to its mapping) turns it ✓ on the next read; one linked only to `Building`
   does not (step 2's correction).
2. **An entity with an unfed attribute:** its last check reads "{n} attribute(s) not fed" with "InfoMapper: map or
   calculate them"; the count matches the attributes without a mapping, a feed or a calculation of them.
3. **A table and a column with the import's comment:** "Description" ✓ although neither has a catalog entry.
4. **A column marked Not needed:** "Used, or marked not needed" ✓.
5. **Inherited owner and steward:** an item under GEDA whose owner and steward are set on GEDA only: Owner and Data
   steward ✓ (the Responsibility section above says "inherited from GEDA").
6. **The facet Completeness:** Filters, Completeness: Complete, Missing 1, Missing 2 or more in that order; tick one and
   compare its count with the kind tabs' counts; the query line says `completeness = …`; a reload keeps it.
7. **The facet Tag:** set a tag on an item's catalog entry, search again: Tag lists "#{tag}" with its count; ticked,
   the query line says `tag = #{tag}`.
8. **"Has no catalog entry":** + Condition, Catalog entry, Has no: an orange chip, the query line `has no catalog entry`,
   the items with an entry gone.
9. **The results' exports:** CSV and Markdown of a search: the columns Tags, Owner, Data steward after Classifications,
   inherited names filled.
10. **The lineage table:** Show, tick "Tags" and "Owner and steward": the lines under each cell; its CSV has "{Column}
    tags", "{Column} owner", "{Column} steward".
11. **An item's Markdown:** "## Completeness" last, with "- [x]" and "- [ ] … (where it is filled)".
12. **The 1 s bar (S45-06):** a filtered search on KB (Completeness and a Tag ticked) answers within 1 s on the preview.

### The bench: slice 44's tag against the branch in one sitting (S45-06's reference figures)

`BENCH_PG=… npx tsx scripts/bench-catalog.ts`, the tag `slice-44` in a temporary worktree and this branch, in one sitting
in the order slice 44, branch, branch, slice 44 (each side first once), the same Postgres 18.3 cluster on 127.0.0.1 as
step 1 (never `infomapper-dev`), 2.0 GB of 7.9 GB free (step 1: 0.8 GB). Medians of 9 after a warm-up, in ms: the two
slice 44 runs, then the two branch runs.

| What | KB's size, Postgres | Four times, Postgres | Four times, local |
| --- | --- | --- | --- |
| Filtered "a", the filters open, none ticked | 326, 313 → 293, 273 | 1,106, 1,129 → 1,267, 1,108 | 667, 627 → 776, 730 |
| "a", Owner or steward = Finance team | 255, 260 → 270, 281 | 962, 980 → 1,079, 1,265 | 668, 731 → 736, 814 |
| **"a", Completeness = Missing 2 or more** | – → **300, 310** | – → 1,225, 1,105 | – → 790, 787 |
| **"a", Tag = #Core** | – → **270, 299** | – → 1,183, 1,172 | – → 753, 727 |
| **"a", Completeness, Tag, has no catalog entry** | – → **275, 292** | – → 1,050, 1,096 | – → 829, 706 |
| A plain search "a" (the page's completeness) | 200, 200 → 195, 178 | 696, 642 → 793, 659 | 322, 309 → 348, 364 |
| The drawer, Customer | 23, 22 → 20, 23 | 19, 20 → 35, 27 | 14, 12 → 12, 13 |
| Every item's completeness (pure, local) | – → 18, 16 | – | – → 50, 42 |

**Reading them.**
- **The third of step 1 is the machine, not code merged since slice 44.** The tag `slice-44`'s own code, run today, is
  as slow as `dev` was in step 1: at KB's size on Postgres 313 to 326 ms (slice 44's own figure: 244), at four times 1,106
  to 1,129 ms (slice 44's: 890; `dev` in step 1: 1,134). The same code measured slower by a quarter to a third, so the
  difference lies in the laptop (memory and its state), and slices 46 and 47 added nothing measurable to the catalog.
- **Slice 45's own cost** is within the run-to-run spread on Postgres at KB's size (the branch even ran faster) and about
  +6 % (some 70 ms) at four times; on the local adapter, where the read costs least, it shows: +16 % at four times (about
  100 ms) and +19 % at KB's size (about 35 ms), of which completeness itself is 16 to 18 ms and 42 to 50 ms (every item,
  pure). A plain search changes within the spread. The drawer's few milliseconds more at four times on Postgres (about
  10 ms) are within its own spread at KB's size.
- **The 1 s bar** (S45-06, judged on `dev`'s preview at KB's size): every filtered search here is 270 to 310 ms at KB's
  size, about 700 ms of margin. **At four times KB's size the filtered searches are over 1 s on this laptop, slice 44's
  code as much as this branch's**: that is reported, not optimised here (step 1's § 7 lists what a `fix/` branch would
  cut first: the round trips and the per-request rebuilding of each workspace's index).
- The figures for slice 45 are the measuring spec's to confirm on the preview after the merge
  (`e2e/slice-29/S45-measure.spec.ts`, MEASURE=1, the demo accounts).

### Checks

- `npm run lint`, `npm run typecheck`, `npm test` (3,021 passed, 18 skipped): pass. CI on the PR (`check`, `migrations`,
  `smoke`): pass.
- Slice 45's specs and the changed earlier specs locally: 35 passed (two of S45-04's failed on their first run by the
  spec's own mistakes, a search that did not return `email` and `show=status` being the default; fixed in the spec).
- `npm run ui:check -- --label slice-45` (the meter, the section, the results' mark, the two facets, the condition,
  Show, with the earlier catalog drawer, filter and condition screens; 1,280, 1,440 and 1,920 px light and dark, 390 px
  light; 140 views): no overlap, spill, crowding, past the edge, cut text or wider page; the small targets are all the
  shared check box with its spacing, as on slices 40 and 44's screens.
- **The full run:** [run 47663662797](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47663662797) on
  `f095871`, which holds `dev`'s head (`bc96efd`): **1,151 passed, 0 failed, 0 flaky, 16 skipped**, no expected failures;
  wall clock 18 minutes. Parts' times (s) and heap peaks (MB): 1: 606 / 1,248; 2: 705 / 1,228; 3: 874 / 1,201;
  4: 522 / 1,560; 5: 572 / 1,396; 6: 531 / 1,545; 7: 592 / 1,370; 8: 514 / 1,440; 9: 416 / 1,916; 10: 641 / 1,338;
  11: 291 / 1,467; 12: 703 / 1,484. **Part 9's peak (1,916 MB) is near the 2 GB line** of the recut rule; slice 45 is in
  part 12, so this is reported for a `chore/` recut, not changed here.
- A later commit with Markdown in `docs/` only keeps this run valid (`git diff --stat f095871..HEAD`).
