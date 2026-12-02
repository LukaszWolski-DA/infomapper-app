# Slice 42 – InfoCatalog: the catalog entry: acceptance

Branch `slice/42-infocatalog-catalog-entry`, from `dev` at `e863dfe`. PRD:
[slice-42-infocatalog-catalog-entry.md](slice-42-infocatalog-catalog-entry.md).

## Łukasz's decisions on step 1 (1 December 2026, 14:35)

- **His decisions:** C1 (a) (a fact or a dimension through its entity, a measure and a key through the dimensional
  attribute behind them; dimensional mappings get entries in a later slice), C3 (a) (a create's Undo after an entry was
  written is refused, as today's rule), C6 (a) (each "#" starts one tag that runs to the next "#").
- **Claude's technical calls, accepted:** C2 (a) (`ownSteps: false` in a module's undo registration), C4 (a) (one table
  `catalog_entry`, examples and tags as JSON, at most 20 tags), C5 (a) (owner and steward columns in slice 43), C7 (a)
  (S40-04's rule as it stands, one function), C8 (a) (no write port: saves through `runCommand`, AD-38; reads through the
  catalog port), C9 (a) (full runs in steps 3, 6 and 8). Everything sections 2 to 15 of step 1 take "unless Łukasz says
  otherwise" stands. **S42-06's "catalog write port" is read as C8 (a).**
- **Known limitations accepted:** a merged entity's entry is not moved to the entity kept; "Changed by someone" for a
  writer who left the workspace; change events keep the example values saved.
- **The manual acceptance** (PRD, section 6) changes: no seeded entries on `dev:pg` (§ 5), so "Customer's Catalog box from
  the seed" is dropped; Łukasz writes the entries himself. The list as it now stands, after the migration: as Łukasz
  (Owner), the "Source systems" tab, CRM's details, "Open as a table" and "Open in InfoMapper"; a table's System link;
  write an entry on an attribute with a description of several lines, two examples and three tags (one new, one typed in
  another letter case, one picked from the chips); "#Core" and a word from the description in the search; the "Catalog"
  mark; Markdown of the item; empty every field and save (the entry goes); an entry with an example on Customer.email
  (personal data): "Show examples", "Real value" disabled; in InfoMapper delete an attribute that has an entry, check the
  catalog, Undo, check again; as Anna (Modeler) write an entry; as Kasia (Reader, guest: no catalog) and as a Reviewer: no
  button; in an archived workspace: no button; as Anna in "Lighthouse Źródło programme" with its switch on (no role): read
  only, then the switch off again. Long texts, Polish letters, a tag of 40 characters.

## Step 1: the check against the code (1 December 2026)

No application code, no migration, no change to any data file, no online database. The facts below were read on `dev`
at `e863dfe` (**fact**, with file and line). What I inferred is marked **assumption**. Read: CLAUDE.md; `docs/decisions.md`
D-87, D-91 to D-93, AD-33, AD-38, AD-41 to AD-43 with their notes; `docs/data-model-v2.md`; `docs/known-limitations.md`;
slice 41's PRD and acceptance doc; the PRD; the new prototype's `PLAT` block (`catalogHtml` L11690-11699, `editEntry`
L11741-11766, `score` L11457-11468, `sysIdOf` L11425, the tile L11524-11527, `orgTags`/`addOrgTags`/`up9`
L12680-12689); the code the PRD names in its section 4 and what it leads to.

### 0. The files and the number

| Check | Result |
| --- | --- |
| `docs/prd/slice-42-infocatalog-catalog-entry.md` | copied from Downloads; `cmp` reports no difference; SHA-256 `17c9fe8cc992532d6853d986323a6fdf2a51af386898b7717b08a1bb213aab8b`, as given |
| `docs/prototype/infomapper-prototype-with-sources.html` | was `74c70cd919af6e65eb13f560294de42f6be03fd42d0ff082e546b6d9f0029029`, as given; replaced by `infomapper-infocatalog-prototype.html` (iteration 9); `cmp` reports no difference; SHA-256 `9aee8a466b56b6060d1f070ac1c3cab9b371348cad4e27b603884df4e929f7fa`, as given |
| The slice number | 42 is free: no other `slice-42` file in `docs/prd/`, no `e2e/slice-42`, no mention in `docs/ideas.md`, `inventory-prototype-vs-app.md` or `known-limitations.md`. D-94 and AD-44 are free (no match in `decisions.md`) |
| The checkout | `dev` at `e863dfe` (= `origin/dev`), clean |

### 1. What Łukasz needs to decide before step 2

The first option is my recommendation. The details are in the sections named.

| # | Question | Options |
| --- | --- | --- |
| C1 | **How InfoCube's kinds get an entry** (Q2, § 4). Fact: a fact's and a dimension's item id is its **entity's** id (`src/modules/infocube/domain/catalog.ts:65-67`); a measure's, a key's and a dimensional mapping's id is InfoCube's own row (`cube_measure.id`, `cube_key.id`, `cube_mapping.id`, `catalog.ts:83-130`). A column pointing to those rows makes InfoCatalog's table depend on InfoCube's. | **(a)** A fact or a dimension points to its entity (`entity_id`, no new column). A measure and a key point to the **dimensional attribute** behind them (`attribute_id`: `cube_measure.attribute_id`, `cube_key.attribute_id`, `src/modules/infocube/domain/tables.ts`): the entry is that attribute's, shown on its measure and on its key; when the measure mark is removed and the attribute stays, the entry stays with the attribute (not shown, since the attribute is no item) and shows again if it becomes a measure or a key. **Dimensional mappings get entries in a later slice**, said plainly in the drawer ("Catalog entries for dimensional mappings come later.", no button) and in `ideas.md`. No InfoCube table is named. (b) All five InfoCube kinds get entries in a later slice. (c) A column without a SQL foreign key, its parent table given by InfoCube through the composition root: works for one module table only (undo's check reads one parent table per column, `undo.ts:593-595`), so a measure, a key and a mapping would need three such columns. |
| C2 | **Catalog saves outside InfoMapper's undo history while the cascade still takes the entry** (Q2, § 4). Fact: the cascade follows only tables registered **in** undo (`cascadingModuleTables` reads `tables.modules`, `module-cascade.ts:32-51`; `undoTables` puts only those in `modules`, `undo.ts:229-257`), and a change group is an undo step when every event's table is in undo (`isUndoable`, `undo.ts:293-303`; `historyOf`, `run-command.ts:267-271`). A table registered for the cascade therefore makes its own saves undo steps. Baselines' precedent does not carry over: `baseline` is outside undo and has no parent to follow. | **(a)** One more field of a module's undo registration: `ownSteps: false` ("its rows follow their parents and come back with them, but a group that writes only such tables is not an undo step"). `isUndoable` then needs at least one event of a table without it. The cascade, the revert and its checks are unchanged: an item's delete with its entry is one step, Undo brings both back. InfoCatalog's tables register with it; no other module changes. (b) An option of `runCommand` (`{ history: false }`) passed by the catalog's actions: a caller's flag, so any other path that writes the tables would make undo steps. |
| C3 | **InfoMapper's Undo of a create after an entry was written on the item** (Q2, § 4). Fact: a revert that deletes a row with live children is refused (`consistent`, `undo.ts:557-577`), as for InfoCube's rows today. So "Create attribute", an import or a paste can no longer be undone by its author once someone wrote a catalog entry on what it made; the toast says "This can't be undone because it was changed afterwards." and the next Ctrl+Z goes further back. Likewise a Redo of a delete is refused when the entry was edited after the Undo brought it back. | **(a)** As today's rule: refused. (b) The revert soft-deletes the entries too: one person's Undo would remove another person's catalog text without a word (it comes back with Redo). |
| C4 | **Where examples and tags are stored** (Q3, § 5). | **(a)** One table, `catalog_entry`, with `examples jsonb` (an array of `{ value, note, madeUp }`) and `tags jsonb` (an array of names), read and written whole and never searched in SQL: AD-18's fourth place, as a document's recipe (`20261111120000_infodocumenter.sql`, `document_definition_recipe_ck`). One row per entry: one write per save, one change event with the whole entry, one statement more per catalog read, one parent for the cascade. The SQL checks the arrays' types and lengths; the element rules (500 characters, 40 per tag, no comma, unique by folded name) are the domain's and the local rules', as the recipe's are. (b) Three tables as the PRD: a save diffs examples and tags into row writes (up to about 20 rows, soft-deleted ones piling up or `remove`s), the cascade follows two levels, three statements more per catalog read; tags unique per entry also in SQL. |
| C5 | **Owner and steward columns** (Q3, § 5). | **(a)** In slice 43's migration, not now: their shape is not decided (the prototype's "Inherit" against "set here", L11752-11753, and which kinds carry them, `RESP_K`), and adding two nullable columns later is one `alter table`. (b) Now, empty, as the PRD proposes. |
| C6 | **A "#" query** (Q7, § 8). The PRD: "each word as a whole tag". A tag may hold spaces (only a comma is refused), so "#core finance" could never find the tag "Core finance". | **(a)** Each "#" starts one tag that runs to the next "#": "#core finance" is the tag "Core finance", "#core #finance" are two tags, both required. Folded as the rest of the search. (b) As the PRD: each word one whole tag. |
| C7 | **Which items are personal data** (Q4, § 6). Fact: S40-04's rule already covers a source table with a personal-data column (`conditions.ts:228`), and also a concept (its entities), a mapping (its attribute or an input column) and InfoCube's fact, dimension, measure, key and dimensional mapping (`conditions.ts:223-236`). The PRD lists attribute, entity, column and table only, and calls the table "new". | **(a)** One function with S40-04's rule as it stands, every kind it names; the condition, the drawer, the dialog and the server all ask it. (b) The PRD's four kinds only: then the condition "Personal data" and the entry's rule disagree on concepts and mappings. |
| C8 | **The write path** (Q6, § 7). The PRD asks for a write port with the rights inside it. Fact: AD-38's note says "a later write goes through `runCommand` or passes its checked access and history to `apply`"; `runCommand` reads the role and the archive again inside the write's transaction (`recordingStore`, `checked-access.ts:12-50`; `accessChangedRefusal`, `access-check.ts:28-38`). | **(a)** No write port: a domain command in InfoCatalog's domain (`saveCatalogEntry`), run by a server action through `runCommand`, as InfoDocumenter's are (`src/modules/infodocumenter/app/actions.ts:12-55`). The entries are read with the catalog's read (Q5); one new read on the catalog port, `organizationTags`. Contract tests: the save, the removal, the cascade and its undo in `tests/contract/writes.test.ts`, the reads in `tests/contract/catalog.test.ts`. (b) A separate `catalogContent` port with its own transaction and rights: a second write path beside AD-38's one. |
| C9 | **Full runs** (§ 10). "Test runs"' exception asks for a full run in a step that touches undo and change groups, the table registry or the local adapter: step 3 does all three. The PRD's step 3 says "unit and contract tests only"; its step 2 (no shared infrastructure) has a full run. | **(a)** Full runs in steps 3, 6 and 8; step 2 runs its specs and the earlier InfoCatalog specs it touches. (b) Steps 2, 3, 6 and 8. |

Everything else below is a correction or a proposal that I take unless Łukasz says otherwise.

### 2. Corrections to the PRD

1. **A source table with a personal-data column is not new** (C7): `conditions.ts:228` has it since slice 40.
2. **No write port** (C8). The rights inside the write are `runCommand`'s re-read of the role and the archive. The licence
   and the organization membership (the rest of `catalogWritable`) are checked when the command is built, not again in
   the transaction: only Łukasz's `pg:licence` grants a licence and nothing revokes one; a member's removal from the
   organization removes their workspace roles, which are re-read. **The command must read the workspace and the role
   through `store.workspaces.get` and `getMember`** (two statements): `recordingStore` records only those calls, and a read
   through `catalog.read` would leave nothing to compare.
3. **The cascade needs the tables in undo** (C2). The PRD's first option ("register the tables for undo's cascade only")
   does not exist yet; C2 (a) adds it.
4. **Step 3 needs a full run** (C9).
5. **"Changed by {person}"**: the catalog's snapshot names the workspace's members only (`src/data/catalog.ts:12-17`). A
   writer who later left the workspace reads "Changed by someone, {date}" (InfoCube's details say "someone" the same way,
   `infocube/domain/catalog.ts:164`). Proposal: as that; a known limitation.
6. **Examples are not searched.** The prototype searches example values and notes (`score`, L11460); the PRD searches the
   description and tags only. I keep the PRD: a hidden example (personal data) must not make an item found.
7. **The org's tag list is read, not stored** (the PRD's call), unlike the prototype's (`addOrgTags`, a list that never
   shrinks). It follows the PRD: a tag no live entry uses leaves the list.
8. **Two people writing the first entry of one item at the same moment:** the unique live entry per item refuses the
   second write (`conflict`); the dialog then shows the concurrency message with the first writer and time, as for a stale
   version.
9. **Merging two entities** deletes the merged one (`entityCascade`): its entry goes with it (Undo brings it back), it is
   not moved to the entity kept. Proposal: as that; a known limitation and an idea.
10. **Change events keep what was saved.** An example's real value, later removed or hidden because its item became
    personal data, stays in the entry's change events (as every model text does). Readers never see change events; a known
    limitation.

### 3. Q1 – source systems

- **The description:** `source_system.description`, plain text, nullable (fact: `20261002000000_initial_schema.sql:196-207`,
  `SourceSystem` in `src/domain/types.ts:284-287`). It is the definition and is searched (tier 4).
- **The kind** `source_system` in `coreCatalogItems` (`src/domain/catalog/items.ts:83`), after concepts and before source
  tables in the model's order; title its name, path "{n} source tables · {m} columns" (live ones), anchors its tables, no
  marks (a system is not personal data). **The tab** `{ key: "systems", label: "Source systems", kinds: ["source_system"] }`
  in `CORE_TABS` before "Source tables" (`items.ts:63-73`); `kind=systems` in the address needs nothing else
  (`address.ts` reads the tabs' keys; the item reference's kind passes `^[a-z_]{1,40}$`, `item.ts:24`).
- **Details** (`details.ts`): a `source_system` case: the facts Source tables, Columns, Columns mapped (columns read by a live
  mapping input), the text Description, the group "Source tables" with each table's column count as its note
  (`GROUP_LIMIT` 50). The table's "System" fact (`details.ts:191`) becomes `k.linked("System", [k.link("source_system", …)])`.
- **Lineage and Impact:** `LineageKind` gains `source_system` in `src/domain/model/lineage.ts:24`, handled as `concept` is
  (a union of its children): the existence check (L184), `requirementsOf` (L199), the walk (L303) and Impact (L451) over its
  live tables; `systemsOf` answers itself. `LineageModel.sourceTables` already carries `source_system_id` (L96), so the
  index reads nothing new. The unit test proves a system's sets equal the union of its tables' sets (guardrail 4).
  `CORE_TARGETS` in `src/domain/catalog/lineage.ts:13` gains the kind.
- **"Open as a table":** `LAYERS_FOR.source_system` = System, Source table, Source column, Mapping, Entity, Attribute
  (`lineage-table.ts`, `columnsFor` L121); the rows from its start are its tables' paths, its untouched columns as gap rows
  (slice 41's C1 applied to each table).
- **"Open in InfoMapper":** `?system={id}` works on any canvas today: `arrivalSelection` selects the system as an element
  (`src/app/w/[workspaceId]/p/[projectId]/c/[canvasId]/page.tsx:386-389`). So the item's `open` is
  `{ param: "system", value: id }` (`CatalogOpen` in `items.ts:51` gains `"system"`), the canvas the first of
  `canvasesShowing` (any canvas with one of its tables; one with all of them first, `canvases.ts:36-62`), and a system on no
  canvas goes to `?gone=off-canvas` with "{name} is not on any canvas" (S39-05's way). No Sources-panel code. This is the
  smaller of the two.
- **The System facet** (`facets.ts:144`) reads `systemsOf`, so a system counts under its own name once `systemsOf`
  answers it. Markdown of a system and its Kind "Source system" in the results' exports come from the details and the
  `kindLabel` with no new code.
- **Earlier specs that change:** `e2e/slice-39/S39-03.spec.ts:118` (the tab labels) and `tests/catalog.test.ts:83` (the
  core tabs). To check in step 2: `e2e/slice-40/S40-03.spec.ts` (System facet counts now include the systems themselves;
  L110 compares the results with the Source columns tab after clearing the filters), `tests/catalog-facets.test.ts` and
  `tests/catalog-lineage.test.ts`. The landing count (`S39-01.spec.ts:64`) is computed by the same function and stays.

### 4. Q2 – pointing, cascade and undo

- **Pointing:** the PRD's one nullable foreign key per kind is the project's pattern (fact: `label_link` and
  `requirement_link`, `20261002000000_initial_schema.sql:386-405`, their `PARENTS` in `undo.ts:204-224`, the local
  "one target" check `src/data/local/schema.ts:574-578`). Eleven columns: `concept_id`, `entity_id`, `attribute_id`,
  `relationship_id`, `source_system_id`, `source_table_id`, `source_column_id`, `mapping_id`, `requirement_id`,
  `classification_id`, `stereotype_id`; a check that exactly one is set; a partial unique index per column
  (`where … is not null and deleted_at is null`), which also serves as its index; the local rules' `unique` with `where`
  (`src/data/rows.ts:18`). InfoCube's kinds: C1.
- **The cascade:** InfoCatalog's undo registration (`src/modules/infocatalog/domain/tables.ts`) gives the eleven parents;
  `moduleCascade` then soft-deletes a live entry in the item's delete group, whoever deletes it (`run-command.ts:97`,
  `withModuleCascades` L222-230). No InfoMapper command names the table.
- **Out of the history:** C2 (a). `actionFor` gives `model.edit` for its events in a revert (the default, `undo.ts:364`):
  only someone who may delete the item undoes its delete.
- **Undo and Redo:** the item's Undo brings the entry back with its version raised and `updated_by` the person who undid
  (as every reverted row); "Changed by" then names them. Proposal: as that (the row's stamp is the truth: they restored it).
  A Redo deletes it again; refused if the entry changed in between (the rule). A create's Undo: C3.
- **Cost:** every Undo reads the workspace's rows of every table in undo (`loadForUndo`, `src/data/postgres/store.ts:237`):
  one statement more (C4 a). Four-eyes' change log (`store.changeEvents.list`) carries catalog events, which its readers
  pass over by object type.

### 5. Q3 – tables

- **The usual columns** (fact: `document_definition`, `20261111120000_infodocumenter.sql`): `id`, `workspace_id`, `version
  integer not null default 1`, `created_at`, `created_by`, `updated_at`, `updated_by`, `deleted_at`. The version is the
  concurrency check (AD-12): the save sends the version the dialog opened with.
- **`catalog_entry`** (with C4 a and C5 a): the eleven item columns; `description text` (null, or 1 to 10,000 characters,
  no surrounding blanks); `examples jsonb not null default '[]'` (`jsonb_typeof = 'array'`, at most 10); `tags jsonb not null
  default '[]'` (array, at most 20: **a limit the PRD does not give**; proposal 20); a check that the entry is not empty
  (some text, an example or a tag: an empty save removes the entry instead); RLS on; baseline flag "out".
- **The migration:** `supabase/migrations/20261202120000_infocatalog_entries.sql` (the PRD's name; later than every
  migration, the last being `20261127120000_infocatalog.sql`). It only adds a table.
- **The local adapter:** `src/modules/infocatalog/data/tables.ts` (`INFOCATALOG_RULES`, `InfoCatalogDb`), joined in
  `src/compose/tables.ts` (`MODULE_UNDO`, `MODULE_RULES`, `ComposedDb`, `MODULE_BASELINE`). A module's table is not in the
  file's format (AD-33): no format step. `"infocatalog"` already is in the lint's modules (slice 39).
- **The tags list from the entries:** reading the org's live entries' `tags` (one statement over the org's live
  workspaces), folded and de-duplicated in the domain with the first spelling kept. At four times KB's size this is a few
  thousand small arrays; step 6's bench measures it. It is read only when a writer opens the dialog.
- **Backups:** `pg:backup`, `pg:restore` and `pg:kb` read tables by the store's rules (`scripts/lib/organization-rows.ts`);
  step 3 checks the new table goes through `tests/contract/copy.test.ts`.
- **Demo seed:** the PRD's four entries in "Retail Co – DWH" (Customer; Customer.email with one made-up example; the table
  `customers`; the system CRM), written by `npm run seed`, `reset-dev-data` and `demo` (`src/compose/seed.ts`) and by
  slice 42's fixtures; never by earlier fixtures, so their data stays as it is. On `infomapper-dev` `pg:seed` builds the
  demo (`scripts/lib/seed-rows.ts`) only into an empty database, and its `--reset` refuses while KB is there (`scripts/pg-seed.ts:7-10`): **the acceptance on
  `dev:pg` starts without the seed's entries** (Customer's box from the seed, in the manual list, is then not there).
  Proposal: drop that line of the manual acceptance; Łukasz writes the entries himself.

### 6. Q4 – personal data

- **Today:** S40-04's rule is inline in `workspaceItemLayers` (`src/modules/infocatalog/domain/conditions.ts:223-236`),
  reading the lineage's lookup and InfoCube's feeds. The results' "Personal data" mark is another rule (attributes and
  columns only, `items.ts:148`, `:192-201`) and stays.
- **Proposal:** `src/modules/infocatalog/domain/personal-data.ts`, `personalData(item, context)`, the code moved out of
  `workspaceItemLayers` unchanged (C7 a); only InfoCatalog uses it. The condition calls it; the server builds the
  drawer's view and the item's Markdown with it; the save's command checks it. The dialog reads the view's flag.
- **What the server sends:** a reader of a personal-data item gets its made-up examples only, behind "Show examples"; real
  ones are dropped on the server, never hidden in the browser. A writer's dialog gets them all, each real one marked "Real
  value on personal data: remove it or mark it made up"; the save refuses while one is left ("Personal data: made-up values
  only.").
- **The save's cost:** the rule needs the workspace's snapshot with InfoCube's feeds (`catalogLineage`, `compose/catalog.ts:103`),
  the same read as the drawer's: the save's 1 s bar is judged on the preview after the merge.

### 7. Q5 – reading entries

- **With the catalog's read:** `catalog.read(…, tables)` already reads the module tables a contribution names, in the same
  read-only transaction and with the same rights (`src/data/catalog.ts:19-34`, AD-41). `CATALOG_TABLES`
  (`compose/catalog.ts:51`) gains `catalog_entry`: one statement more per search and per item, no round trip of its own,
  no rights of its own. The items are augmented after the read by InfoCatalog's domain (`withEntries`: the description and
  the tags into `fields.other`, the tags for the results, the "Catalog" mark), never in `items.ts`.
- **The organization's tags:** a new port read, `catalog.organizationTags(userId, unlocked, organizationId)`, both
  adapters: empty unless `opensCatalog` holds (`permissions.ts:235-244`); the tags of every live entry in the org's live
  workspaces, **including those the person does not read**, names only. Its contract case says so in its title. The dialog's
  action asks it only after `catalogWritable` for the item's workspace.
- **The window:** it opens items through the same action (`catalogItemAction`), so it shows the entry as read at that
  moment; a change shows when the item is opened again (AD-43). The window's box has no button.

### 8. Q6 – writing

- **Shape:** `saveCatalogEntry(ctx, input, state)` in `src/modules/infocatalog/domain/entry.ts` (pure, Zod at the action):
  the item reference, the version known (or none), the description, the examples, the tags text. It returns an insert, an
  update or a soft delete of the entry (every field empty), or nothing to write. The action (`src/app/catalog/actions.ts`,
  `saveCatalogEntryAction`) runs it through `runCommand` (session, unlocked organization, the access re-read, change events
  with the actor). The workspace id comes from the events, so the cascade and live-canvas steps pass it by.
- **Refusals** (proposed texts; the PRD gives the last three):

  | Case | Code | Text |
  | --- | --- | --- |
  | not a writer (role, guest, no licence) | `forbidden` | "You can't write catalog entries in {workspace}." |
  | archived | `archived` | the app's `ARCHIVED_MESSAGE` |
  | the item is gone | `not_found` | "This item is no longer in the catalog." |
  | description over 10,000 | `invalid` | "A description is at most 10,000 characters." |
  | more than 10 examples | `invalid` | "An entry has at most 10 examples." |
  | a value empty or over 500, a note over 500 | `invalid` | "An example's value is 1 to 500 characters, its note at most 500." |
  | more than 20 tags | `invalid` | "An entry has at most 20 tags." |
  | a tag over 40 or with a comma | `invalid` | "A tag is at most 40 characters, without a comma." |
  | a real value on personal data | `invalid` | "Personal data: made-up values only." |
  | a stale version or a first entry already written | `stale_version` | "{person} changed this entry at {time}. Your text is kept below: copy what you need, then reopen." |

- `runCommand` revalidates the layout after a stale or forbidden refusal (`run-command.ts:127`); the catalog page is
  rendered by a client component and does not lose the dialog's text. Step 4's spec checks that.

### 9. Q7 – search and ranking

- **The fields:** the description and the tags go into `fields.other`, the fifth tier ("in a rule or another field",
  `match.ts:4-5`, `:43-51`); highlighted where the results show them.
- **"#" queries:** in `searchCatalog` (`search.ts:71`), before folding (the fold drops "#"): a query starting with "#" keeps
  the items whose tags hold every tag asked (C6), compared folded; tier 5 for all, the usual order after it.
- **The mark:** `CatalogMark` gains `{ t: "catalog" }` (`items.ts:14`), its words "Catalog" in `markText`
  (`view.ts:106`); the tags in the results' Details after the path.
- **The address:** unchanged; `q=%23core` round-trips through `URLSearchParams`. A tag chip in the drawer sets `q` to
  "#{tag}" in the current scope and tab "All".

### 10. Q8 – risks

1. **The full run's part:** `e2e/slice-42/` joins part 12 (`slice-39` onwards, `e2e/parts.ts:33`), which peaked at
   1,448 MB on slice 41's last full run (`slice-41-acceptance.md:1013-1028`). **Assumption:** about 150 to 300 MB more; below
   1,900 MB. Step 6 reports every part's peak; over 1,900 MB a `chore/` recut, as the PRD says.
2. **The drawer's length:** 10,000 characters is about four screens at 560 px. The box shows the whole text (line breaks
   kept, no fold): the drawer scrolls. Proposal: no fold in this slice; an idea if the acceptance finds it long.
3. **390 px:** the dialog's example rows (value, note, mark, remove) stack in two lines below 600 px. `ui:check` covers it.
4. **Hydration:** a click on "Write a catalog entry" before hydration is lost (slice 41's step 8 flake): the specs wait
   for hydration (`windowHydrated`'s way).
5. **The preview bar:** every search reads one more table; the drawer and the save each read a snapshot. Judged after the
   merge (S42-05).

### 11. Differences between the prototype and the PRD (the PRD wins)

| Prototype (iteration 9) | PRD / proposal |
| --- | --- |
| "No catalog entry yet: a longer description, examples, tags." (L11692) | "No catalog entry yet." |
| "Last changed by {by}, {at}" (L11697) | "Changed by {person}, {date}" |
| "Hidden: this item holds personal data. Show examples" and "Hide examples" (L11693-11694) | "Show examples"; proposal: keep "Hide examples" too |
| Examples as a table Example · Note · mark (L11694) | a short list: value in code font, note, mark |
| Personal data = the item has the classification PII (`it.cls`, L11742) | S40-04's rule (C7) |
| "Personal data: real values cannot be stored as examples." (L11754) | "Personal data: made-up values only." |
| The org's tag list stored and never shrinking (`addOrgTags`) | read from the entries |
| Search reads example values and notes, owner, steward (L11460) | description and tags; "#" queries (not in the prototype) |
| The tile's third bullet "Descriptions, examples, notes and proposals to the modeller" (L11526) | "Descriptions, examples and tags written in the catalog" |
| Owner and steward pickers, proposals, notes | slices 43 and InfoCatalog 3 |
| A system keyed by its name (`sysIdOf`, L11425) | the system's id |

### 12. Earlier specs and tests each step changes

| Step | Spec or test | Why |
| --- | --- | --- |
| 2 | `e2e/slice-39/S39-03.spec.ts:118`, `tests/catalog.test.ts:83` | the new tab |
| 2 | to check: `e2e/slice-40/S40-03.spec.ts`, `tests/catalog-facets.test.ts`, `tests/catalog-lineage.test.ts`, `tests/contract/catalog.test.ts` | systems in the facet and the items |
| 3 | `tests/table-registry.test.ts` (no change expected: it reads the migration), `tests/layer-rules.test.ts` (a `data` probe for InfoCatalog if missing) | the new table |
| 5 | `e2e/slice-39/S39-01.spec.ts:23` | the tile's third bullet |

### 13. The plan for steps 2 to 8

1. **Step 2 – source systems** (S42-01): the kind, its tab, details, the table's link, `lineage.ts`'s `source_system` with its
   unit test, the table's columns, "Open in InfoMapper", the facet, Markdown. A draft PR into `dev`. The specs S42-01 and
   the earlier InfoCatalog specs of § 12; CI.
2. **Step 3 – the table and the writes** (S42-06): the migration; the local rules; the registry with `ownSteps: false` (C2)
   and its unit tests in `undo.test.ts` (a catalog-only group is no step; an item's delete with its entry is one; its Undo
   brings both back; a create's Undo refused, C3); `catalogWritable` with its unit tests; `personal-data.ts`; the command and
   its unit tests; `organizationTags`; the contract cases; the demo seed. **A full run** (C9).
3. **Step 4 – the entry on the screen** (S42-02, S42-03, S42-04): the box, the dialog, examples, the personal-data rule's
   view, tags and the org's list, the window read only. Specs S42-02 to S42-04.
4. **Step 5 – search, results, Markdown, the tile** (S42-05). Spec S42-05.
5. **Step 6 – the after checks:** `ui:check` (the drawer with an entry, the dialog with examples and on a personal-data item,
   a system's details; 1,280, 1,440, 1,920 light and dark, 390); `scripts/bench-catalog.ts` with entries at KB's size and four
   times (reference figures); a full run with every part's heap.
6. **Step 7 – Łukasz's migration and acceptance** on `dev:pg` (section 3 of the PRD; § 5 above on the seed).
7. **Step 8 – closing:** docs, D-94 and AD-44 and the notes quoted in full, a full run on the final commit; merge and tag on
   Łukasz's command; then the preview measurement (S42-05's three bars).

Steps 2 to 5 end with lint, typecheck, `npm test` and their specs as single files.

### 14. The unit tests (by the PRD's lists)

`catalogWritable`: each of the five roles, a guest, an organization owner without a role, an archived workspace, no licence,
a locked organization. `lineage.ts`: a system's lineage, impact, requirements and systems equal its tables' union; a system
with no tables. The registry: C2's three cases and C3. `personal-data.ts`: the cases moved from the condition's tests. The
command: every refusal of § 8, an empty save removing the entry, the tags' spelling taken from the list, "#" and blanks
dropped, the version check. The search: tier 5 for the description and tags; "#" queries (C6).

### 15. Ideas (for `docs/ideas.md`, not in this slice)

- Entries on dimensional mappings (C1 a).
- An entry follows a merge to the entity kept (§ 2.9).
- Searching example values of items that are not personal data.
- A fold for a long description in the drawer.

## Step 2: source systems in the catalog (1 December 2026)

S42-01 as step 1's § 3 describes it. No migration, no catalog entry, no data file changed.

**What was built**

- **The kind** `source_system` (`src/domain/catalog/items.ts`): every live system of the workspace, after concepts and
  before source tables; its name, "{n} source tables · {m} columns" (live ones), its description as the definition
  (searched on the fourth tier), anchors its live tables, `open: { param: "system" }` (`CatalogOpen` gains `"system"`).
  The tab `{ key: "systems", label: "Source systems" }` before "Source tables" in `CORE_TABS`.
- **Details** (`src/domain/catalog/details.ts`): Source tables, Columns, Columns mapped (its columns a live mapping
  reads); the text "Definition", or "No definition in the model yet." (`SYSTEM_NO_DEFINITION`); the group "Source tables"
  with each table's column count (the first 50). A table's "System" is now a link to its system.
- **Lineage and Impact** (`src/domain/model/lineage.ts`): `LineageKind` gains `source_system`, handled as a concept is,
  as the union of its live tables (`tablesOfSystem`): its lineage walks each table as a table's own lineage does (the
  walk moved into the walker's `table`, shared by both), its impact starts from each table's columns, its requirements
  are its tables', `systemsOf` answers itself; its tables are the item's own (highlighted). `LineageModel` gains
  `sourceSystems` (both callers pass the model). `CORE_TARGETS` (`src/domain/catalog/lineage.ts`) gains the kind.
- **"Open as a table"** (`lineage-table.ts`): `LAYERS_FOR.source_system` = System, Source table, Source column, Mapping,
  Entity, Attribute; a system's start adds its tables' untouched columns as gap rows (slice 41's C1). The System cell is
  now a reference to the system (it opens it in the drawer; `KIND_COLUMN.source_system` in `table-follow.ts`, so the
  table follows a system in the drawer like any item).
- **"Open in InfoMapper"**: through the existing code: the first canvas of `canvasesShowing` with `?system={id}` (the
  canvas's `arrivalSelection` selects the system and opens its panel), or `?gone=off-canvas` when no canvas shows any of
  its tables.
- **The System facet, Markdown, the results' exports:** no change; they read `systemsOf`, the details and `kindLabel`.

**Tests changed, with their reasons**

| Test | Change | Reason |
| --- | --- | --- |
| `e2e/slice-39/S39-03.spec.ts:118` | "Source systems" in the tab labels, before "Source tables" | the new tab |
| `tests/catalog.test.ts:83` | the same in `CATALOG_TABS`' labels | the new tab |
| `tests/catalog-lineage-table.test.ts` ("the same answer as the drawer's Lineage") | a system's own columns are its tables' (as a table's are its own), and a table without columns leaves the expected tables for both | a system is now an item the table starts from |
| `src/domain/model/lineage.test.ts` | the model gains `sourceSystems` (CRM, WEB, one without tables) | `LineageModel.sourceSystems` |

Checked and unchanged (they pass as they are): `e2e/slice-40/S40-03.spec.ts`, `tests/catalog-facets.test.ts`,
`tests/catalog-lineage.test.ts`.

**New tests:** `src/domain/model/lineage.test.ts` "slice 42: a source system is the union of its tables" (lineage, impact,
requirements and `self` equal its tables' union, with the feeds and without; the tables' order; a system without tables;
an unknown and a deleted one); `tests/catalog-drawer.test.ts` "a source system" (the item, its details, the table's link,
`?system=` on the canvases); `e2e/slice-42/S42-01.spec.ts`, six tests (the tab and the result; the details and the
table's System link; Lineage, Impact and Context; Open as a table; Open in InfoMapper with the system selected; a
reader without a role, no button).

**Checks** (nothing else running in the checkout)

| Check | Result |
| --- | --- |
| `npm run lint` | passed |
| `npm run typecheck` | passed |
| `npm test` | 241 files passed, 2 skipped; 2,853 tests passed, 18 skipped |
| `e2e/slice-42/S42-01.spec.ts` | 6 passed (on the second run; the first run's 4 failures were the spec's own expectations: the tables are in the model's order, by name; the result's workspace shows only with more than one workspace in scope; the canvas drops its arrival parameters from the address, as S39-05 expects) |
| `e2e/slice-39/S39-03.spec.ts` | 8 passed |
| `e2e/slice-39/S39-04.spec.ts` | 11 passed (the table's System fact is now a link) |
| `e2e/slice-40/S40-03.spec.ts` | 5 passed |
| `e2e/slice-41/S41-01.spec.ts` | 9 passed (the System cell is now a reference) |
| `e2e/slice-41/S41-02.spec.ts` | 12 passed |

No full run in this step (C9 a).

**Assumed:** a system without a description shows the "Definition" text "No definition in the model yet." in the drawer
(S42-01's words), and its Markdown then prints that sentence as the definition's paragraph rather than the italic
`_No definition in the model yet._` of the other kinds. The System cell in the lineage table opening its system is a
small step beyond the PRD's list: without it a system could be the table's start but never its current item.

### Łukasz's answers to step 2 (1 December 2026)

Step 2 accepted. The System cell in the lineage table opening the system stays. Markdown of a system without a
description prints "_No definition in the model yet._" in italics like every other kind: fixed in step 3 (below).

## Step 3: the table and the write path (1 December 2026)

S42-06 and the data side of S42-02 to S42-04, by step 1's C1 a, C2 a, C3 a, C4 a, C5 a, C7 a and C8 a. No screen changes.
The migration is not run on `infomapper-dev` (Łukasz, step 7).

**Step 2's note, fixed:** a system's details mark its fallback text as the model's missing one (`CatalogText.missing`,
`details.ts`), and the item's Markdown then writes `_No definition in the model yet._` (`exports.ts`), with its unit test
in `tests/catalog-exports.test.ts`.

**What was built**

- **The migration** `supabase/migrations/20261202120000_infocatalog_entries.sql`: one table, `catalog_entry`: the usual
  columns; the eleven nullable item columns with their foreign keys and `catalog_entry_one_item_ck` (exactly one set); a
  partial unique index per item column for live rows (each also its index), and one on the workspace; `description`
  (null, or 1 to 10,000 characters without surrounding blanks); `examples` and `tags` as `jsonb` arrays (at most 10 and
  20); `catalog_entry_not_empty_ck`; RLS on. No owner or steward columns (C5 a). It only adds a table.
- **The module's table** (`src/modules/infocatalog/`): `domain/types.ts` (`CatalogEntry`, `CatalogExample`,
  `ENTRY_ITEM_COLUMNS` and their tables, `ENTRY_LIMITS`, the `WritableRows` augmentation), `data/tables.ts` (the local rules
  mirroring the SQL: the key, the eleven partial unique indexes, the checks), `domain/tables.ts` (baseline flag "out";
  undo: the eleven parents, `ownSteps: false`); joined in `src/compose/tables.ts` (`ComposedDb` and the three records).
  The schema check's list (`tests/schema/compare-schema.test.ts`) names the table.
- **C2 a:** `ModuleUndoTable.ownSteps` (`false` only) and `UndoTables.noOwnSteps` (`src/domain/commands/undo.ts`):
  `isUndoable` needs one event of a table with steps of its own, so a group of only catalog entries is no undo step,
  while an item's delete with its entry is one; the cascade and the revert are unchanged. Only InfoCatalog sets it.
- **C1 a:** `entryTargetOf` (`domain/entry.ts`): InfoMapper's kinds by their own column; a module's kind by its lineage
  target (a fact or a dimension its entity, a measure or a key its attribute); a dimensional mapping has no entry
  ("Catalog entries for dimensional mappings come later."). InfoCatalog names no InfoCube table.
- **Rights:** `catalogWritable(input, workspaceId)` beside `catalogReadable` (`src/domain/permissions.ts`); each readable
  workspace carries `writable` (Owners, Admins and Modelers, not archived), so the port's `readable` answers it too.
- **C7 a:** `domain/personal-data.ts` (`personalDataRule`): S40-04's rule moved unchanged out of `workspaceItemLayers`,
  which now calls it.
- **C8 a:** `saveCatalogEntry` (`domain/entry.ts`, pure) with `parseTags`, `tagList` and `entryAt`; the composition's
  `catalogEntryState` (`src/compose/catalog.ts`: the rights, the item, its entry, the rule and the organization's tags,
  through the catalog port); the action `saveCatalogEntryAction` (`src/app/catalog/actions.ts`) through `runCommand`,
  which reads the workspace and the role through `store.workspaces.get` and `getMember` so the write compares them
  (AD-38). The command reaches `src/app` through the composition root (lint: `app` never imports a module). The refusals
  are step 1's § 8 table, word for word; a stale one carries `changedBy` and `changedAt` as fields, for step 4's dialog
  to say the time in the browser's zone.
- **Reads:** `catalog_entry` in `CATALOG_TABLES` (InfoCatalog's `INFOCATALOG_TABLES`), so a search and an item read the
  entries in the catalog's one read under its rights; the port's new `catalog.organizationTags(userId, unlocked,
  organizationId, table)` on both adapters: the `tags` of every live entry in the organization's live workspaces, names
  only, empty unless the person reads its catalog. The table is passed in, as `read`'s are, so `src/data` names no module.
- **The demo:** `src/modules/infocatalog/data/demo.ts` (`addCatalogDemo`) through `addCatalogDemoData` and
  `addAllDemoData` (`src/compose/seed.ts`): Customer (a two-line description, two made-up examples, Core and CRM),
  Customer.email (one made-up example, Core and Contact data), `customers` (a description, CRM), CRM (a description,
  Core), so "#Core" will find three. Written by `npm run seed`, `reset-dev-data`, `demo` and slice 42's fixtures; never
  by `addSeedDemoData`, which the earlier fixtures and `pg:seed` call. **Assumed:** Customer.email has the tags Core and
  Contact data (the PRD's list gave "#Core" two items; the third is it, its second tag from the prototype's seed).

**Tests added or changed, with their reasons**

| Test | Added or changed | Why |
| --- | --- | --- |
| `tests/catalog-entry.test.ts` | added (12) | every refusal with its words; the tag rules; real values on personal data (a stored one too); an empty save; the version, a first entry written meanwhile, an entry removed meanwhile; C1 a on every kind of the demo; the demo's four entries under the table's rules, none in `addSeedDemoData` |
| `tests/catalog-entry-undo.test.ts` | added (5) | C2 a and C3 a: the registration; a save, change and removal are no undo step; an attribute's delete takes its entry in its group and Undo brings both back; a Redo refused after the entry changed; a create's Undo refused once an entry was written |
| `tests/catalog-personal-data.test.ts` | added (3) | the moved rule answers as the condition's code at `e863dfe` (copied unchanged as the reference) for every item of the demo, InfoCube on and off, and the condition layer reads it |
| `src/domain/permissions-catalog.test.ts` | added 7 cases; one expectation changed | `catalogWritable`: every role, a member by the switch, a guest, an organization owner and admin without a role, an archived workspace, no licence, a locked organization; a readable workspace now carries `writable` (a Reader's is false) |
| `src/modules/infocatalog/domain/view.test.ts` | changed | the workspace fixture has `writable` |
| `tests/catalog-exports.test.ts` | added 1 | step 2's note: a system's missing definition in italics |
| `tests/catalog-drawer.test.ts` | changed | the system's fallback text carries `missing: true` |
| `tests/contract/writes.test.ts` | added a block (13 answers) | on both adapters: a save, a second live entry (the unique index), a row on two items (the check), a change, the attribute's delete taking its entry and its undo, an empty save removing it |
| `tests/contract/catalog.test.ts` | added 2 cases and the read | `organizationTags` "across all its live workspaces, those the person does not read too; names only" (a deleted entry and another organization's leave nothing; a guest, another organization's person and a locked organization get none); the entries in the catalog's read, readable workspaces only |
| `tests/contract/copy.test.ts` | changed | the copied demo has the four entries, and the copy (`pg:kb`) carries them; `pg:backup` and `pg:restore` read the table by the store's rules, so their code needs no change |
| `tests/schema/compare-schema.test.ts` | changed | the stored tables' list names `catalog_entry` |

**Checks**

| Check | Result |
| --- | --- |
| `npm run lint`, `npm run typecheck` | passed |
| `npm test` | 244 files passed, 2 skipped; 2,883 tests passed, 18 skipped |
| The contract tests on Postgres (CI's Schema workflow, `migrations`) | failed on `a3c3f67`: my contract fixture gave two entries the same entity, which Postgres's unique index refused (the local file loads unchecked); fixed in `46c1d0f`, then `migrations`, `smoke` and `check` passed |

**The full run** (C9 a: this step touches undo and change groups, the table registry and the local adapter), the
workflow E2E on `a3c3f67`, [run 46669802100](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46669802100):
**1,030 passed, 0 failed, 0 flaky, 16 skipped, 0 expected failures**. Parts 1 to 11 ran in its first attempt; part 12's
runner failed before any test, installing Playwright's system packages (an apt download from Ubuntu's mirror timed
out), so the failed jobs were run again in the same run on the same commit and part 12 passed. One server per part, no
restart.

| Part | Folders | Time | Heap peak |
| --- | --- | --- | --- |
| 1 | `fixes` to `slice-01b` | 12:46 (766 s) | 1,249 MB |
| 2 | `slice-02a` to `slice-03b` | **14:29** (869 s) | 1,449 MB |
| 3 | `slice-04a` to `slice-06b` | 13:59 (839 s) | 1,281 MB |
| 4 | `slice-07a` to `slice-08` | 13:07 (787 s) | 1,320 MB |
| 5 | `slice-09` to `slice-10b` | 9:36 (576 s) | 1,044 MB |
| 6 | `slice-10c` to `slice-13` | 6:17 (377 s) | 1,390 MB |
| 7 | `slice-14a` to `slice-15c` | 7:35 (455 s) | 1,465 MB |
| 8 | `slice-15d` to `slice-19` | 8:53 (533 s) | 1,212 MB |
| 9 | `slice-20` to `slice-25` | 10:22 (622 s) | 1,293 MB |
| 10 | `slice-26` to `slice-33` | 6:40 (400 s) | 1,323 MB |
| 11 | `slice-34` to `slice-38` | 4:41 (281 s) | 1,240 MB |
| 12 | `slice-39` to `slice-42` | 4:28 (268 s) | **1,468 MB** |

No part passes 1,900 MB; the highest peak is part 12's 1,468 MB (1,448 MB on slice 41's last run). The commits after
`a3c3f67` change a contract test and this document only (`git diff --stat a3c3f67..HEAD`): neither is run by the E2E
workflow.

## Step 4: the entry on the screen (1 December 2026)

### What was built

- **The box** "Catalog · written in InfoCatalog", after Context in the drawer and the details window
  (`src/modules/infocatalog/app/entry-box.tsx`, `CatalogBoxBody`): the description with its line breaks, the examples as a
  short list (the value in a code font, the note, the mark "Made up" or "Real value"), the tags as chips "#Tag", "Changed
  by {person}, {date}" (the date in the browser's zone, `LocalMinute`; "someone" for a person no longer in the workspace),
  or "No catalog entry yet."; a dimensional mapping says "Catalog entries for dimensional mappings come later." (C1 a).
- **The view on the server** (`domain/entry-view.ts`, `catalogBoxView`; `CatalogItemView.catalog`, built in
  `catalogItemView` from the entries the catalog's read already holds): the entry, `catalogWritable` for the workspace,
  S40-04's rule (C7 a) and the organization's name. **A reader of a personal-data item never receives a real value**: it
  is dropped there, not hidden in the browser. A writer receives every example.
- **Personal data** in the box: examples behind "Show examples" (and "Hide examples") for everyone; a writer sees a
  stored real one marked "Real value on personal data: remove it or mark it made up".
- **The dialog** (`EntryDialog`, on the shared `Dialog`): "Catalog entry: {name}", the prototype's sentence, Description,
  Examples (up to 10 rows: value, note, "Made up" / "Real value", remove; "+ Add an example" until ten), "Tags (comma
  between them)" with "One list for {organization}:" and the organization's tags as chips (a click adds one, once,
  compared folded), Cancel and Save. On a personal-data item "Real value" is disabled under the PRD's warning, and a
  stored real one is marked as in the box. Every refusal shows in the dialog with the command's words; "changed
  meanwhile" says who and when in the browser's zone, keeps the text, disables Save, and Cancel reads the item again.
  After a save the toast "Catalog entry saved." (or **"Catalog entry removed."** when every field was empty: wording not
  in the PRD, Łukasz to confirm) and the drawer reads the item again.
- **The organization's list** is asked when the dialog opens (`catalogEntryTagsAction` → `catalogEntryTags` in
  `src/compose/catalog.ts`: null unless the person writes in the item's workspace; names only), as step 1's § 7 planned;
  the drawer's read is unchanged for readers.
- **A tag chip in the drawer** (until step 5): it switches to the Search tab, fills the field with "#{tag}" and runs
  today's search in the current scope over every kind. Today's search folds the "#" away, so "#Core" finds what "core"
  finds; step 5 makes it a tag search (C6 a). In the details window the tags are marks, not buttons.
- **Read only:** no button for a person `catalogWritable` refuses (a Reviewer, a Reader, a member without a role in a
  workspace whose switch is on), in an archived workspace, and in the details window (no `entry` prop); the window shows a
  change once the item is opened again (a reload).
- **The design system:** `TAG_CHIP` in `src/ui/components/chip.tsx` (a tag as a button, 24 px) and `Segmented`'s
  `disabledValues` (one choice disabled, the others not); everything else is `Button`, `IconButton`, `Input`, `Textarea`,
  `Field`, `chipVariants` and the drawer's section. The catalog page's keys (Esc, ↑ ↓) leave a dialog alone.

### Tests

| Test | What |
| --- | --- |
| `tests/catalog-entry-view.test.ts` (new, 5) | a kind without entries, an item without one, the writer or "someone", a real value dropped for a reader of a personal-data item (not in the answer at all), kept for a writer |
| `e2e/slice-42/S42-02.spec.ts` (new, 10) | the box after Context with the demo's entry; write an entry of several lines with Polish letters, reload, empty it (the entry goes); a stale save from a second page; Anna (Modeler) writes; a Reviewer and Anna without a role: no button; Bank X (archived): no button; the details window read only, a change after a reload; a fact, a measure (stored on the entity and the attribute), a dimensional mapping (none); an attribute deleted in InfoMapper takes its entry, Undo brings both back; a description of 10,000 characters kept, 10,001 refused in the dialog, no sideways scroll |
| `e2e/slice-42/S42-03.spec.ts` (new, 3) | Customer.email: "Show examples", "Real value" disabled under the warning; two examples (real and made up) on an item that is not personal data, the short list, ten at most; an item that becomes personal data later: a Reviewer's page never holds the real value, the writer's save refused until it is marked made up |
| `e2e/slice-42/S42-04.spec.ts` (new, 3) | three tags (new, another letter case, a chip; a chip adds once); the new tag joins the list; 40 characters kept, 41 refused; a tag no entry uses leaves the list; a drawer chip fills the search |
| `e2e/slice-42/S42-screens.spec.ts` (new, on demand) | the screenshots below |

No earlier test changed. Earlier specs run as single files because the drawer changed: `S39-04`, `S39-05`, `S40-01`,
`S40-02` (section order), `S41-05` (the window).

### Checks

- `npm run lint`, `npm run typecheck`: clean. `npm test`: 2,888 passed, 18 skipped.
- Specs on the local e2e server (nothing else running): S42-02, S42-03, S42-04 (16 tests) and S39-04, S39-05, S40-01,
  S40-02, S41-05: all passed. The first run had five failures, all in the new specs' own data or waits (a table name that
  does not exist, a description 21 characters short of the limit, a poll that read a restored entry as gone, a second click
  the delete asks for an attribute that feeds a dimensional mapping, and a wait for the dialog's tag list that matched
  before the list had loaded; the list now carries `data-loaded`). No application fix came from them.
- No full run in this step (C9 a).

### Screenshots

`SCREENS=.data/screens-s42 npm run e2e -- e2e/slice-42/S42-screens.spec.ts` (git-ignored): `box-entry`, `box-empty`,
`box-pii-hidden`, `box-pii-shown`, `dialog-entry`, `dialog-pii`, each at 1,440 px light and 390 px dark.

**Seen in them:** the demo's Customer counts as personal data under S40-04's rule (C7 a: an entity with a personal-data
attribute), so its two made-up examples are behind "Show examples" too.

### Łukasz's answer to step 4 (1 December 2026)

Accepted, with the toasts "Catalog entry saved." and "Catalog entry removed.".

## Step 5: shown and searched (1 December 2026)

### What was built

- **The entries in the items** (`src/modules/infocatalog/domain/entry-items.ts`, `withEntries`, applied by
  `workspaceCatalogItems` in `src/compose/catalog.ts` whenever the read holds an entry): an item with a live entry gets its
  description and its tags into `fields.other`, the ranking's last tier ("in a rule or another field"), its tags
  (`CatalogItem.tags`) and the mark `{ t: "catalog" }`. A module kind finds its entry through its contribution's lineage
  target (C1 a), without building the lineage index. **Examples are never searched.** Every reader of the items (the
  search, the facets, the conditions, the lineage table, the drawer) sees the same items; the drawer leaves the mark out
  (it has the box).
- **"#" queries** (`src/domain/catalog/match.ts`, C6 a): `catalogQuery` splits at "#"; each part after a "#" is one tag,
  folded as the search folds (case, accents, blanks); an item must have every tag asked, whole (`foldTag`). **Words before
  the first "#" are an ordinary search combined with the tags** ("customer #core": items tagged Core that also match
  "customer", ranked by the words' tier). I chose it because it costs nothing more, refuses nothing the person typed and
  narrows as every other word does; a query of tags only puts every item found on tier 5, the usual order after it. A
  lone "#" asks for nothing (the page's examples, as an empty query).
- **Results:** the mark "Catalog" with the others, the tags "#Tag" under the path in Details. The app has one result
  style (the table, one column below 900 px), not the prototype's compact and cards: both widths are tested.
- **The drawer's tag chip** now runs the real tag search "#{tag}" in the current scope, every kind.
- **Markdown of an item:** "## Catalog" after "## Impact": "*Written in InfoCatalog by {person}, {date}.*" (the date as
  the export's other times, in the browser's offset), the description as a paragraph escaped as other text, "Tags: #a, #b",
  the examples as a list ("- `value` — note — Made up"); on a personal-data item "{n} examples, hidden (personal data)."
  (singular for one: "1 example, hidden (personal data)."; n is what the reader receives: a reader never receives a real
  value, so a reader's n counts the made-up ones), or "_No catalog entry yet._"; a dimensional mapping "Catalog entries
  for dimensional mappings come later.". The results' and the lineage table's exports are unchanged.
- **The tile's third bullet:** "Descriptions, examples and tags written in the catalog".
- **The address:** nothing needed. `q` is read and written by `URLSearchParams` (`#` as `%23`), so a reload and a link
  keep a "#" search (S42-05 reloads one).

### Tests

| Test | What |
| --- | --- |
| `tests/catalog-tags.test.ts` (new, 5) | a query's tags (C6 a); tags matched whole and folded; on the demo "#Core" (three items), "#core", "#contact data", "#core #Contact data"; a description's word on tier 5 below a name; examples not searched; the mark and the tags |
| `tests/catalog-exports.test.ts` (2 new, 5 changed) | "## Catalog" after Impact with an entry (escaping, tags, examples), on a personal-data item, without one, a dimensional mapping; the five earlier cases pass an item without an entry (`ItemExportInput.catalog` is required) |
| `e2e/slice-42/S42-05.spec.ts` (new, 6) | "#Core", "#core", "#Contact data", "#core #contact data", a reload keeps it; "loyalty" and "crm" (a description below a name); the mark and the tags at 1,280 and 600 px; the drawer's chip; Markdown of the customers table (an entry), segment_code (none) and Customer.email (personal data); the tile's bullet |
| `e2e/slice-39/S39-01.spec.ts` (changed) | the tile's third bullet, as expected |
| `e2e/slice-41/S41-03.spec.ts` (changed) | it asserted no "## Catalog" ("until InfoCatalog 2"); now the item ends with "## Catalog" and "_No catalog entry yet._" (its seed has no entries); the other catalog sections still absent |

### Checks

- `npm run lint`, `npm run typecheck`: clean. `npm test`: 2,895 passed, 18 skipped.
- Specs on the local e2e server, nothing else running: S42-05, S42-04, S39-01, S39-03, S40-03, S41-03: 32 passed, first
  run.
- No full run in this step (C9 a).

### Łukasz's answer to step 5 (1 December 2026)

Accepted. "customer #core" as built (the words before the first "#" an ordinary search combined with the tags).
**Claude's technical call, recorded on Łukasz's instruction:** in an item's Markdown, "{n} examples, hidden (personal
data)." counts the examples the reader receives, never the stored count: a reader never receives a real value on a
personal-data item, and a stored count would tell a reader that hidden real values exist.

## Step 6: the after checks (1 December 2026)

### ui:check

`npm run ui:check -- --label s42-step6 --only catalog-entry,catalog-system,catalog-results-tags` (its own server and file,
`.data/ui-check-db.json`). The script's file now takes slice 42's demo entries (`addAllDemoData` in place of
`addSeedDemoData`) and one more entry that draws every part of the box on Customer.segment_code (`richEntry`: three
lines with a 38-letter word, three examples with a real one, a 56-character value and a long note, five tags with one of
40 characters and Polish letters). Eight new screens, each at 1,280, 1,440 and 1,920 px light and dark and at 390 px
(the script's phone view is light, as for every screen since slice 37): 56 views.

| Screen | What |
| --- | --- |
| `catalog-entry-box` | the rich entry in the drawer, scrolled to the box |
| `catalog-entry-none` | Customer.last_order_id: "No catalog entry yet." and "Write a catalog entry" |
| `catalog-entry-pii`, `catalog-entry-pii-open` | Customer.email: "Show examples" shut, then open |
| `catalog-entry-dialog` | the dialog on the rich entry: three example rows, the tags field, the organization's chips |
| `catalog-entry-dialog-pii` | the dialog on Customer.email with a row added: the warning, "Real value" disabled |
| `catalog-system` | CRM's details (the drawer's top) |
| `catalog-results-tags` | "#Core" over the organization: the mark "Catalog" and the tags in Details |

**Result:** 0 overlaps, 0 spills, 0 words run together, 0 controls past the edge, 0 targets under 24 px, 0 cut texts
in all 56 views (`.data/ui-check/s42-step6-20261201-2009/report.md`).

**Fixed anyway** (seen in the screenshots, not a rule's finding): at 390 px an example's note shared its line with the
"Made up / Real value" switch and was cut after about 17 characters. Below 600 px the value and the note now each have a
line of their own, the switch and the remove button right-aligned under them. `--only catalog-entry-dialog` again: 0
findings in 14 views (`s42-step6-fix-20261201-2013`).

### The bench

`npx tsx scripts/bench-catalog.ts` with `BENCH_PG` on a Postgres 18.3 cluster on 127.0.0.1 (initdb in the scratchpad,
emptied by the bench; never `infomapper-dev`), medians of 9 after a warm-up, nothing else running. Entries on a third of
each workspace's entities, attributes, source tables, source columns and mappings (a description of about 200
characters, two examples, two or three tags of 30): 1,798 entries at KB's size (5,641 items), 7,056 at four times
(21,955 items). For comparison the same sitting with `BENCH_ENTRIES=0` (this branch, no entries). Slice 41's acceptance
doc has no page-search or drawer figures; slice 40's last ones (local adapter) were 37.3 ms and 145.0 ms for "a" and
3.9 ms and 9.2 ms for Customer's drawer, in line with the no-entries column. Step 1 measured nothing (its § 10 named this
bench). Reference figures, no bar; S42-05's 1 s bars are judged on the preview after the merge.

| What | KB's size, local: none → entries | KB's size, Postgres: none → entries | Four times, local: none → entries | Four times, Postgres: none → entries |
| --- | --- | --- | --- | --- |
| `catalog.read` (every readable workspace) | 7.6 → 10.8 ms | 93.0 → 108.5 ms | 61.3 → 71.5 ms | 315.2 → 382.4 ms |
| The index (items with entries, folded) | 40.4 → 43.6 ms | 23.6 → 37.0 ms | 67.3 → 115.4 ms | 67.0 → 126.5 ms |
| The page's search "customer" (`catalogSearchView`) | 39.8 → 54.2 ms | 109.2 → 150.0 ms | 146.5 → 240.8 ms | 373.3 → 588.8 ms |
| The page's search "a" | 42.0 → 58.8 ms | 110.6 → 150.5 ms | 140.1 → 270.7 ms | 380.6 → 565.7 ms |
| "a", the filters open, none ticked | 141.6 → 134.2 ms | 171.8 → 224.1 ms | 407.2 → 563.0 ms | 636.7 → 869.5 ms |
| A "#Core" search over the index (`searchCatalog`; 178 / 707 results) | – → 0.6 ms | – → 0.2 ms | – → 1.2 ms | – → 1.2 ms |
| "customer #core" (8 / 44 results) | – → 0.3 ms | – → 0.3 ms | – → 1.6 ms | – → 1.6 ms |
| A description's word, "stewards" (1,791 / 7,056 results) | – → 2.7 ms | – → 2.8 ms | – → 8.1 ms | – → 8.1 ms |
| The drawer, Customer (`catalogItemView`) | 3.7 → 4.7 ms | 17.7 → 18.5 ms | 12.1 → 12.3 ms | 17.4 → 23.5 ms |
| The drawer, the entity with 200 attributes | 12.8 → 17.7 ms | 54.3 → 70.0 ms | 17.6 → 25.1 ms | 63.6 → 71.6 ms |
| The organization's tags (`catalog.organizationTags`) | – → 1.0 ms | – → 23.0 ms | – → 0.9 ms | – → 90.4 ms |
| A save's state and command (`catalogEntryState`, `saveCatalogEntry`) | – → 6.5 ms | – | – → 21.3 ms | – |
| A save with the local adapter's write (the whole file written) | – → 69.3 ms | – | – → 371.0 ms | – |

"#core #finance" has no item with both tags in the bench's data, so it times an empty answer (0.2 to 1.1 ms). The first
sitting with entries gave every tag search 0 results (the bench gave out its tags by a counter that was always 1 more
than a multiple of 3, so "Core" was never given); fixed in the bench and run again: the table is the second sitting.

**Reading them:**
- **The search pays for the entries in the read and the index**, not in the matching: one more table read with the
  catalog's rows (+15 to +67 ms on Postgres) and the index, which now folds every entry's description and tags (+13 to
  +60 ms). At four times on Postgres a plain search is about 1.6 times what it was without entries (589 against 373 ms),
  the filtered one 870 against 637 ms; the matching itself (a "#" query, a description's word) takes a few
  milliseconds. An entry on a third of every item, each with a 200-character description, is far more than KB will have
  soon (today: none).
- **The drawer** reads one workspace and is within a few milliseconds of before.
- **The organization's tags** on Postgres: one statement over every live entry of the organization (90 ms at 7,056
  entries); asked only when a writer opens the dialog.
- **The save:** its own work before the write is 6 to 21 ms; its write on Postgres is one row in `runCommand`'s
  transaction with the workspace's lock (not measured here: the bench has no request context). The local adapter writes
  its whole file (69 and 371 ms here), as every local write does.
- No optimisation was made (CLAUDE.md: report, do not optimise on my own). If the preview misses a bar after the merge,
  the first places to look are the index's folding of the descriptions and reading `catalog_entry` only for the
  workspaces in scope.

### The migration, ready for step 7

Checked on a Postgres 18.3 cluster on 127.0.0.1 (initdb in the scratchpad; `INFOMAPPER_MIGRATION_URL` set in the
environment, which wins over `.env.postgres.local`): `pg:migrate` applied every migration to an empty database; then the
database was set back to `dev`'s state (`catalog_entry` dropped, its row removed from
`supabase_migrations.schema_migrations`), and the dry run said:

```
Target: 127.0.0.1/migrate42
27 applied before, 1 to apply (dry run: nothing is applied).
  would apply 20261202120000_infocatalog_entries.sql
```

`pg:migrate` then applied it; `schema:check -- --existing`: "The schema matches the domain: 48 tables, 649 columns (not
in the domain yet: none); Row Level Security on every table"; `catalog_entry` empty, RLS on. Nothing ran against
`infomapper-dev`. The cluster is stopped.

**Łukasz's commands, from the slice branch, one at a time** (in the repository, after `git switch
slice/42-infocatalog-catalog-entry` and `git pull`):

1. `npm run pg:backup`: KB's rows into `.data/backups/pg/kb-<time>.json`. It says "Not in the database yet, so left out
   (no rows of them can be there): catalog_entry." and prints the rows per table: keep that list.
2. `npm run pg:migrate -- --dry-run`: "… 1 to apply (dry run: nothing is applied)." and only
   `would apply 20261202120000_infocatalog_entries.sql`. Stop if it lists anything else.
3. `npm run pg:migrate`: "Applied 20261202120000_infocatalog_entries.sql".
4. `npm run pg:backup`: a second file; every table's count as in step 1, and `catalog_entry 0` added.
5. Compare the two lists: KB unchanged in every table, `catalog_entry` new and empty. Optionally
   `npm run schema:check -- --existing` (it only reads: 48 tables, RLS on every table).

### Checks

- `npm run lint`, `npm run typecheck`: clean. `npm test`: 2,895 passed, 18 skipped. One earlier `npm test` that step
  (right after the bench, with the cluster still running) failed once in `tests/own-model-guard.test.ts` ("none reads the
  local data file or the backups…"); it passed alone and in the next whole run; its message was not kept. Reported, not
  fixed.

### The full run

**First run, [46728287338](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46728287338) on `f61d27e`:**
1,051 passed, **1 failed**, 16 skipped. S42-01's first test read a system's result path exactly ("2 source tables · 15
columns") and got "…columns#Core": step 5 had put the tags line inside the Details cell that carries `text-result-path`.
I had not run S42-01 again in step 5 (its seed holds CRM's demo entry since step 3). **Fix** `56732a7`: the cell is
`cell-result-details`, the path keeps `text-result-path` on its own text, the tags `text-result-tags` beside it. S42-01,
S42-05 and S39-03 as single files: 20 passed.

**The full run, [46732433526](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46732433526) on `56732a7`:**
1,052 passed, 0 failed, 0 flaky, 16 skipped, 0 expected failures; 14 min 40 s from start to the merged report. The heap
peak is the dev server's (`child` in each part's memory log).

| Part | Time | Heap peak |
| --- | --- | --- |
| 1 | 11:40 | 1,289 MB |
| 2 | 12:45 | **1,562 MB** |
| 3 | 12:35 | 1,301 MB |
| 4 | 12:28 | 1,558 MB |
| 5 | 11:27 | 1,084 MB |
| 6 | 8:11 | 1,453 MB |
| 7 | 11:20 | 1,055 MB |
| 8 | 10:27 | 1,199 MB |
| 9 | 11:52 | 1,521 MB |
| 10 | 8:13 | 1,301 MB |
| 11 | 7:34 | 1,176 MB |
| 12 | 6:54 | 1,267 MB |

The highest is part 2's 1,562 MB, under 1,900 MB: no recut. Part 12 (with `e2e/slice-42/`) is the shortest. After
`56732a7` only this file changes.

## Step 7: Łukasz's migration and acceptance (1 December 2026)

### The migration on `infomapper-dev` (Łukasz, 21:28 to 21:30, from the slice branch)

| Step | Result |
| --- | --- |
| `npm run pg:backup` | `kb-20261201-2128.json`, 4,917 rows |
| `npm run pg:migrate -- --dry-run` | 27 applied, 1 to apply |
| `npm run pg:migrate` | applied `20261202120000_infocatalog_entries.sql` |
| `npm run pg:backup` | `kb-20261201-2129.json`, 4,917 rows; every table the same as before |
| `npm run schema:check -- --existing` | 48 tables, 649 columns, Row Level Security on every table |

### The acceptance on `npm run dev:pg` (Łukasz, 21:35 to 21:56, the demo accounts): passed

He checked:
- the landing zone's tile, its third bullet;
- the "Source systems" tab and CRM's details; CRM's "Open as a table" (the System cell opens the system); "Open in
  InfoMapper" and back; a table's System link;
- entries written on Customer, Customer.email and CRM (as Anna);
- the organization's tag chips, a chip clicked twice, "crm" taking the list's spelling, a new tag;
- "Real value" disabled on a personal-data item;
- "#Core", "#core", "#core #contact data", a word of a description, a reload, the drawer's tag chip;
- Markdown of the results and of Customer;
- an empty save removing the entry, and its unused tag leaving the list;
- an attribute deleted in InfoMapper taking its entry, and Undo bringing both back;
- "Lighthouse Źródło programme" (switch on, no role) and an archived workspace: read only;
- the details window: read only;
- a stale save from a second tab keeping the text;
- a long description; a tag of 40 characters (41 refused).

**Note 1 (fixed in step 8, Claude's technical call):** in an item's Markdown the entry's description kept its line breaks
as plain newlines, which a Markdown viewer joins into one paragraph.

## Step 8: the closing (1 December 2026)

### Note 1, fixed (Claude's technical call)

An item's Markdown now ends every line of the entry's description that another line follows with a hard line break (a
trailing backslash, CommonMark), its trailing blanks dropped; an empty line (or one of blanks only) stays a paragraph
break, and a paragraph's last line takes none. A backslash of the text itself is escaped first, so "C:\" at a line's end
reads `C:\\\`. `hardBreaks` in `src/modules/infocatalog/domain/exports.ts`; the test "keeps the description's lines apart
with hard line breaks…" in `tests/catalog-exports.test.ts`, and the section's earlier test now expects the backslash.
The drawer is unchanged (it draws the description with `white-space: pre-wrap` from the same text; S42-02's multi-line
case passes as before).

### The docs

- `docs/decisions.md`: **D-94** and **AD-44** (new) with a note of the calls Łukasz made (D-94) and of Claude's technical
  calls (AD-44); notes on D-89, D-91, D-92, D-93, AD-33, AD-38, AD-41 and AD-42.
- `CLAUDE.md`: slice 42 in the overview; the cascade's `ownSteps`; "The catalog entry" among the extension points (the
  table, the write, the rights, the reads, the personal-data rule, the screen, "#" queries); the module rule for a module
  without tables; slice 42's e2e fixtures and helpers.
- `docs/data-model-v2.md`: `catalog_entry` (section 15), the table groups, AD-18's JSON places, the baseline content's
  "out" tables.
- `docs/inventory-prototype-vs-app.md`: the prototype's iteration 9; source systems and the catalog entry present;
  slice 42's deliberate differences.
- `docs/known-limitations.md`: a merged entity's entry not moved; "Changed by someone"; change events keep example
  values; the Markdown count; the search's cost with entries.
- `docs/ideas.md`: entries on dimensional mappings; an entry following a merge; searching example values; folding a long
  description; the search's cost with entries.
- `README.md`: slice 42's paragraph and its acceptance doc.

### The full run

[Run 46745501848](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46745501848) on
`7225cc3f99657ded4f5bc593365045825374a026` (which contains `dev`'s head): 1,052 passed, 0 failed, 0 flaky, 16 skipped,
0 expected failures; 18 min 56 s from start to the merged report. The heap peak is the dev server's.

| Part | Time | Heap peak |
| --- | --- | --- |
| 1 | 14:39 | 1,437 MB |
| 2 | 17:43 | 1,402 MB |
| 3 | 13:56 | 1,449 MB |
| 4 | 10:18 | **1,780 MB** |
| 5 | 12:43 | 1,346 MB |
| 6 | 9:39 | 1,311 MB |
| 7 | 9:04 | 1,564 MB |
| 8 | 8:55 | 1,354 MB |
| 9 | 12:11 | 1,295 MB |
| 10 | 12:46 | 1,212 MB |
| 11 | 8:33 | 1,184 MB |
| 12 | 8:15 | 1,454 MB |

The highest is part 4's 1,780 MB, under 1,900 MB (it was 1,558 MB in step 6's run on the same tests: the runners differ
from run to run, and every part took longer this time). `npm test` on the same commit: 2,896 passed, 18 skipped;
`tests/own-model-guard.test.ts` passed. CI's `check`, `migrations` and `smoke` passed on it. After it only this file
changes.

## Preview measurement (2 December 2026)

S42-05's three 1 s bars (a search, the drawer, an entry's save), judged on `dev`'s preview after the merge, as slices 39
to 41's (chore PR 112's S41-measure the example).

**The deployment:** `dev`'s head is the merge `41cbe252cbe3ce1a06bd6c973eb8a2ce3df3945f` (`origin/dev`, no later commit);
Vercel's status on it is `success` (22:04:19 UTC on 1 December), and the branch address serves `dev`'s newest deployment.

**The spec:** `e2e/slice-29/S42-measure.spec.ts`, through the Protection Bypass for Automation, `INFOMAPPER_TIMING=1` on
the preview, the demo accounts (Łukasz, owner of "Retail Co – DWH", and Anna, modeler) and the organization InfoMate
only, the whole organization in scope; 2 tries discarded, then 7 counted, from the last keystroke or the click until the
answer is on the screen, with the server action's own request time:
- **searches with entries:** "customer", "#Core" (tags only) and "hurtowy", a word only in Customer's catalog
  description (the one live entry of InfoMate on `infomapper-dev`, written in step 7: tags Core and CRM, so "#Core"
  finds one item); for comparison slice 40's plain "a" and "a" with the facet Personal data;
- **the drawer:** a click on a result row until its Catalog box is drawn: Customer (with its entry, the description
  shown) and Customer Address (without one, "No catalog entry yet.");
- **an entry's save** (Łukasz): a short description on the source column `items.cat_code` of "Retail Co – DWH" (no spec
  and no acceptance step uses it), Save until the toast "Catalog entry saved."; after every try the entry is removed again
  with an empty save ("Catalog entry removed.", not counted). The spec refuses to start while the column has a live entry
  and checks at its end that it has none.

**The figures:**

| What | Shown, median (fastest–slowest) | The request, median | Over 1 s | Slice 41's preview, shown |
| --- | --- | --- | --- | --- |
| Łukasz: search "customer" (with entries) | **840 ms** (838–844) | 456 ms | 0 of 7 | 863 ms |
| Łukasz: search "#Core" | **840 ms** (835–845) | 431 ms | 0 of 7 | – |
| Łukasz: search "hurtowy" (a description's word) | **839 ms** (834–844) | 462 ms | 0 of 7 | – |
| Łukasz: search "a", plain | 841 ms (839–860) | 443 ms | 0 of 7 | 871 ms |
| Łukasz: search "a", one facet (Personal data) | 841 ms (839–1,350) | 498 ms | 1 of 7 | 870 ms |
| Łukasz: the drawer, Customer (with an entry) | **459 ms** (443–672) | 381 ms | 0 of 7 | 453 ms (to Lineage and Impact) |
| Łukasz: the drawer, Customer Address (no entry) | 451 ms (437–501) | 358 ms | 0 of 7 | – |
| Łukasz: an entry's save | **864 ms** (852–1,373) | 508 ms | 1 of 7 | – |
| Anna: search "customer" (with entries) | **849 ms** (844–1,363) | 500 ms | 1 of 7 | 873 ms |
| Anna: search "#Core" | **846 ms** (842–849) | 443 ms | 0 of 7 | – |
| Anna: search "hurtowy" | **840 ms** (836–845) | 434 ms | 0 of 7 | – |
| Anna: search "a", plain | 845 ms (835–850) | 473 ms | 0 of 7 | 866 ms |
| Anna: search "a", one facet | 843 ms (841–851) | 457 ms | 0 of 7 | 853 ms |

**Verdict: the preview meets S42-05's bars.** A search with entries answers in 839 to 849 ms (median), the drawer of an
item with an entry in 459 ms, an entry's save in 864 ms; 3 of the 91 counted tries passed 1 s (1,350, 1,363 and
1,373 ms), each a single slow try among fast ones, the preview's occasional slow answer seen in slices 40 and 41 (Anna's
"customer", 1,391 ms, in slice 41's sitting). The entries cost nothing visible on the demo: every search median is 13 to
31 ms under slice 41's, within the preview's spread from sitting to sitting; the drawer is within 6 ms of slice 41's.
The demo has one live entry, so the search's extra read is small here; step 6's bench (an entry on a third of the items,
at four times KB's size, a local Postgres) put a search at 589 ms on the server alone, which a large catalog would add
to on the preview: judged again when KB has many entries. Where the time goes: a search's request is 431 to 500 ms and
about 0.35 to 0.4 s more is the debounce after the last keystroke (150 ms) and the browser drawing the results; the
save's request (one transaction with the workspace's lock and the item's catalog read before it) is 508 ms and the rest
the toast and the drawer's reread.

**What the sitting wrote on `infomapper-dev`:** 9 entries on `items.cat_code`, each removed again (9 soft-deleted rows and
their change events stay, as every write leaves them); the column ends without a live entry, Customer's entry is
unchanged. **KB's rows are untouched:** nothing ran with `MEASURE_WORKSPACE`, so every spec measured the demo; no
`pg:backup` or other command ran on KB.

**A slip in the run, reported:** the command `MEASURE=1 PG_BASE_URL=<preview> npx playwright test --config
playwright.pg.config.ts S42-measure` ran **every** spec of `e2e/slice-29` (30 tests in 13 files), not only S42-measure:
with `MEASURE=1` set in Git Bash, Playwright 1.63 here took no file filter from the bare name (without `MEASURE=1` the same
name lists one file; with the path `e2e/slice-29/S42-measure.spec.ts` it lists one file in both). So the sitting also
ran the smoke specs that read (the write specs skipped themselves against the preview, as designed: F13), S29-08,
S39-measure, S40-measure and S41-measure (they read only), and **S30-measure, which writes on the demo**: S30-13's renames,
an added attribute, a moved card and Undo on the demo's first canvas, and S30-05's 10,000-column import into "Retail Co –
DWH" with Anna's renames meanwhile; both undo every step they made (back to the undo list's top before they began) and
passed, and after the sitting "Retail Co – DWH" has its three source systems as before. They wrote soft-deleted rows and
change events in the demo and steps on the demo accounts' undo histories, nothing in KB. The figures above are
S42-measure's own; the other specs' figures from the same sitting are in the run's log only (the S41 rows matched slice 41's,
the largest 1 try of 7 over its bar). **CLAUDE.md's measuring commands name a spec by its bare name;** a later command gives
the spec's path (`e2e/slice-29/S42-measure.spec.ts`), and the commands' text is for a `chore/` branch to correct (an idea,
`docs/ideas.md`).
