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
