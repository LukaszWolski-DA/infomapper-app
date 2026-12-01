# Slice 42 – InfoCatalog: the catalog entry

Status: **proposed** (1 December 2026). The first slice of InfoCatalog 2 (the catalog's own content). InfoCatalog 1
(slices 39–41: D-91, D-92, D-93, AD-41, AD-42, AD-43) is merged. **Full path** (CLAUDE.md, "The slice cycle", 2): the
module's **first tables and first writes**, a new kind in the catalog, a new right in the rights function. **One
migration.** Branch `slice/42-infocatalog-catalog-entry`, from `dev` (`e863dfe` or later). PRD file:
`docs/prd/slice-42-infocatalog-catalog-entry.md`; step 1 writes `docs/prd/slice-42-acceptance.md`. Test regime:
CLAUDE.md, "Testing" (the full run in twelve parts; report the highest heap peak of all parts). The slice number is an
assumption (step 1 confirms it).

**Two files in Łukasz's Downloads folder** (The slice cycle, 3): this PRD and the prototype
`infomapper-infocatalog-prototype.html` (SHA-256s given in the prompt). **The prototype changes:** iteration 9 (accepted
by Łukasz on 1 December 2026) replaces the repository's `docs/prototype/infomapper-prototype-with-sources.html`
(`74c70cd9…9029` → `9aee8a466b56b6060d1f070ac1c3cab9b371348cad4e27b603884df4e929f7fa`; the repository keeps its own file
name). This slice takes from its `PLAT` block: the source systems (`sysIdOf`, the `system` kind in `KINDS`, `indexWs`'s
systems, the `system` branches of the details, `lineageOf`, `impactOf`, `linSeed`, `LFOR`); the catalog entry (`entry`,
`keyOf`, `catalogBox`, `editEntry` without its owner and steward pickers, the examples rows, `pf-tagsug`, `orgTags`,
`addOrgTags`, `up9`'s CRM seed without its owner and steward); the CSS `pf-cat`, `pf-ex`, `pf-tag`, `pf-tagsug`,
`pf-k.system`. Only the parts named here (section 2, "Not in this slice").

Written from round A7 (`claude/infocatalog-decision-rounds.md`, quoted as "A7.1" etc.; earlier rounds A1–A6 quoted the
same way), the split and the criteria agreed with Łukasz on 1 December 2026 (`claude/infocatalog-2-criteria.md`, not in
the repository, so this PRD quotes what it needs), slice 41's PRD and D-93, and lookups in the code on `dev` at `e863dfe`
(marked "fact, `e863dfe`"). Facts and assumptions are marked; every assumption is checked in step 1.

## 1. Why

InfoCatalog 1 shows what InfoMapper knows: definitions, characteristics, lineage, impact. A business reader also needs
**what the model does not say**: a longer description in plain words, examples of the data, tags that group items the
way the business thinks. That content belongs to the catalog, not to the model (one-way visibility: the catalog reads
the model; the model never sees the catalog). Slice 42 adds the catalog entry; slice 43 adds owners, stewards and the
catalog editors; slice 44 adds completeness and the catalog's filters.

Decisions taken before this PRD (Łukasz, 26 November – 1 December 2026, on Claude's recommendations):
- **A3.1, A3.2:** the catalog searches its own fields (description, tags) and shows them in the detail skeleton after
  context.
- **A4.1:** the workspace's Owners, Admins and Modelers write catalog content for their workspace; catalog editors (any
  named user, granted per organization) join in slice 43.
- **A7.1:** catalog tags are one list per organization, on every kind of object; never InfoMapper's classifications or
  labels; free text with suggestions; managing the list later.
- **A7.2:** responsibility runs in two chains, source system → table → column and entity → attribute, so a **source
  system is a catalog object** (this slice shows it; its people come in slice 43).
- **A7.5:** catalog notes go to InfoCatalog 3 with the proposals.
- **A7.6:** examples on personal-data items: only "Made up", hidden behind "Show examples"; the app cannot check it is
  made up, and says so.
- **A7.7:** catalog content never goes to InfoMapper, baselines or InfoDocumenter's documents; read only in an archived
  workspace; no Undo in the catalog ("Changed by {person}, {date}"; a mistake is fixed by another edit); no notifications.
- **A7's technical calls (Claude's, to be quoted at the closing):** the module's own tables pointing to InfoMapper's rows
  (AD-33); deleting an item takes its entry in the same change group, InfoMapper's Undo restores both; writes through
  the one write path (AD-38) with change events; "may write catalog content" one more answer of the rights function
  (A1.2, guardrail 2); the migration only adds tables.

## 2. What to build

### Source systems in the catalog (S42-01)

Fact, `e863dfe`: InfoMapper's catalog items are built per workspace in `src/domain/catalog/items.ts` (the kind tabs in
`KIND_TABS`, lines 63–71: entities, attributes, relationships, concepts, tables, columns, mappings, requirements,
classes); a table's path uses its system's name (`systems`, line 99); there is no `source_system` item. The canvas page
already selects a system on arrival with `?system=` (slice 7b, F15; `src/app/w/[workspaceId]/p/[projectId]/c/[canvasId]/page.tsx`, line 184).

- **A new kind `source_system`** in `items.ts`: title the system's name, path "{n} source tables · {m} columns", the
  definition its description (*assumption:* `source_system.description`; step 1 names the column, Q1), searched by name
  and description. A kind tab **"Source systems"** (`systems`) before "Source tables".
- **Details** (`src/domain/catalog/details.ts`, `coreCatalogDetails`): characteristics Source tables, Columns, Columns
  mapped; the group "Source tables" (each with its column count), the first 50 as the other groups (`GROUP_LIMIT`). A
  table's "System" characteristic becomes a link to its system.
- **Lineage and Impact** through the system's tables, by the one lineage function (AD-42): a system's lineage is the
  union of its tables', its impact the union of its tables' (no new rule; if `lineage.ts` needs one, it goes there first
  with its unit test, guardrail 4). Context: the canvases showing any of its tables (`canvasesShowing`).
- **"Open as a table":** `columnsFor` gives a system System, Source table, Source column, Mapping, Entity, Attribute;
  "start from this item" enumerates the paths of its tables.
- **"Open in InfoMapper"** (S42-01 said "the system selected in the Sources panel", with a fallback): *fact,
  `e863dfe`:* `?system=` selects a system on a canvas. *Proposal:* the first canvas in the Context list with
  `?system={id}`; a system on no canvas opens the workspace's home with "{name} is not on any canvas" (S39-05's rule).
  Step 1 says which of the two the app supports with less code (Q1); the business rule is "the system is selected".
- **The System facet** (S40-03) counts a system under its own name; **Markdown** (S41-03) exports it like any item; the
  results' Markdown and CSV list it with Kind "Source system".
- Rights as S39-02, inside the adapter (no new rule).

### The catalog entry (S42-02)

- **One entry per item**, for every kind the catalog shows: InfoMapper's (concept, entity, attribute, relationship,
  source system, source table, source column, mapping, requirement, classification, stereotype) and, with InfoCube on,
  InfoCube's (fact, dimension, measure, key, dimensional mapping). *For InfoCube's kinds see Q2:* the entry must not make
  InfoCatalog depend on InfoCube's tables.
- **Fields in slice 42:** a **longer description** (plain text with line breaks, no formatting; *Claude's technical
  call:* at most 10,000 characters), **examples** (below), **tags** (below), and who changed it and when. Owner and
  steward come in slice 43 (their columns may exist from this migration, empty: Q3).
- **The drawer:** a box **"Catalog · written in InfoCatalog"** after Context (A3.2): the description (line breaks kept),
  the examples, the tags as chips "#Tag", and "Changed by {person}, {date}" (the date in the browser's zone,
  `src/ui/local-time.ts`); without an entry "No catalog entry yet." The prototype's `catalogBox` is the reference for the
  look, built from the design system's shared components (D-89).
- **Writers:** the workspace's **Owners, Admins and Modelers** (`may write catalog content`, below). They see "Write a
  catalog entry" (no entry) or "Edit catalog entry"; it opens a dialog (the shared dialog component) with Description,
  Examples, Tags, "Save" and "Cancel". Everyone else who finds the item (S39-02) reads the box and sees no button: a
  Reviewer, a Reader, a member without a role in a workspace whose switch is on, an organization owner without a role.
- **Archived workspace:** read only for everyone; no button.
- **No Undo in the catalog:** a mistake is fixed by another edit. **Saving with every field empty removes the entry**
  (its examples and tags with it).
- **The details window** (S41-05) shows the box read only, without the button, and shows a change once its item is opened
  again (AD-43: the window reads through the same route; messages carry addresses only).
- **Never elsewhere:** the entry is not shown in InfoMapper, not copied into a baseline's content, not read by
  InfoDocumenter (A7.7).
- **Concurrency** (*Claude's technical call*): a save carries the entry's version; if someone else saved in between, the
  dialog says "{person} changed this entry at {time}. Your text is kept below: copy what you need, then reopen." and
  nothing is overwritten. Step 1 confirms the version column is the project's usual one (Q3).

### Examples and personal data (S42-03)

- **Up to 10 examples** per entry (*Claude's technical call*), each a **value** (text, at most 500 characters), an optional
  **note** (at most 500), a mark **"Made up"** (default) or **"Real value"**, in the order written. In the drawer a short
  list: the value in a code font, the note, the mark.
- **Personal data** (S42-03): an attribute with its Personal data flag, an entity with such an attribute, a source column
  classified as personal data (S40-04's rule, fact `e863dfe`: the condition layer `pii` in
  `src/modules/infocatalog/domain/conditions.ts`), **and a source table with such a column** (new). *Assumption:* the
  rule moves into one pure function the condition, the drawer, the dialog and the server all ask (guardrail 4: in
  InfoCatalog's domain if only InfoCatalog uses it; step 1 decides, Q4). A system is not personal data by this rule.
- On a **personal-data item**: examples hidden behind "Show examples" for everyone; in the dialog "Real value" disabled,
  with the warning "Personal data: made-up values only. InfoCatalog cannot check that a value is made up: marking it 'Made
  up' is your statement."; **the server refuses a real value** on a personal-data item, whichever way it arrives (a
  plain answer, "Personal data: made-up values only.").
- **An item that becomes personal data later** keeps its real examples stored but hidden: readers never see them (not on
  the screen, not in Markdown, not in the window); writers see each marked "Real value on personal data: remove it or
  mark it made up" in the dialog, and saving with such a row still in it is refused with the same words.
- **Markdown** (S41-03, the item): examples only for an item that is not personal data; for a personal-data item
  "{n} examples, hidden (personal data)."

### Tags (S42-04)

- **One list per organization**, on items of every kind in any of its workspaces; never shown in InfoMapper.
- **The dialog:** a field "Tags" (separated by commas); under it "One list for {organization}:" with the organization's
  tags as chips; a click adds one to the field (once). On save each tag is trimmed, a leading "#" dropped, empty ones
  skipped; a tag matching an existing one in another letter case **takes the list's spelling**; a tag of more than 40
  characters or with a comma is refused with "A tag is at most 40 characters, without a comma.".
- **The list is the tags at least one entry uses** in the organization's workspaces; a tag no entry uses leaves it by
  itself (*Claude's technical call:* no tag table of its own; the list is read from the entries' tags, Q3).
- **The whole organization's list is suggested** to every writer, including tags used only in workspaces that writer
  does not find: names only, never the items (S42-04, option (a)). *Rights note:* the list is read across the
  organization's workspaces on purpose; the port says so in its contract test.
- Shown as "#Tag" in the drawer, the results and Markdown.

### Shown and searched (S42-05)

Fact, `e863dfe`: the search folds and ranks in `src/domain/catalog/match.ts` and `fold.ts` over an item's `fields`
(`alias`, `definition`, `other`), in `src/modules/infocatalog/domain/search.ts`.

- **Search** also matches the entry's description and tags, on the ranking's **last step** ("in a rule or another
  field"); a query starting with "#" ("#Core", "#core finance") searches tags only, each word as a whole tag (folded:
  case and Polish letters as the rest of the search).
- **Results:** the mark "Catalog" when the item has an entry; its tags as "#Tag" in the Details column.
- **The drawer:** the Catalog box (above); a tag chip starts the search "#{tag}" in the current scope.
- **Markdown** (S41-03, the item): "## Catalog" after "## Impact": "*Written in InfoCatalog by {person}, {date}.*", the
  description (escaped as other text), "Tags: #a, #b", the examples as a list (value as a code span, note, mark) by
  S42-03's rule, or "_No catalog entry yet._". The results' and the lineage table's exports are unchanged (tags join them
  in slice 44).
- **The landing zone's InfoCatalog tile** (fact, `e863dfe`: `src/modules/infocatalog/app/landing-words.ts`, line 17),
  third bullet: "Descriptions, examples and tags written in the catalog".
- **Where the entries are read** (*assumption, Q5*): the catalog index port reads the module's entries of the readable
  workspaces with the items, in the same read and with the same rights inside the adapter (guardrail 1), and hands them to
  InfoCatalog's contribution; or InfoCatalog's own read after the port's, filtered by the port's readable workspaces.
  Step 1 picks the one with fewer round trips (AD-41's lesson) and no rights of its own.

### Rights (S42-02, S42-06)

Fact, `e863dfe`: `catalogReadable(input: CatalogRightsInput)` in `src/domain/permissions.ts` (line 246).

- **`catalogWritable`** (*assumption: the name*), a pure function beside `catalogReadable`: may this person write catalog
  content for this workspace: yes for its Owners, Admins and Modelers while the organization holds the licence, the
  person reads its catalog (not a guest) and the workspace is not archived; otherwise no. Slice 43 adds the catalog
  editors as one more input. Every screen asks it for the button; **the port asks it again on the server** in the write's
  transaction (AD-38: the role and the archive read again).
- Unit tests: every role, a guest, an organization owner without a role, an archived workspace, no licence.

### Writes (S42-06)

Fact, `e863dfe`: InfoDocumenter's actions run through `runCommand` (`src/app/_lib/run-command.ts`); a module's tables
are registered in `src/compose/tables.ts` (`UNDO_TABLES`, `STORE_SCHEMA`, `ComposedDb`) with their local rules (e.g.
`src/modules/infodocumenter/data/tables.ts`); `moduleCascade` (`src/domain/commands/module-cascade.ts`) takes a module's
rows with a deleted parent, the parents being the ones registered for undo (`UndoTables.parents`, a column and the
parent's table); baselines' commands run **outside undo** (`src/domain/commands/baseline.ts`, line 1); every table has a
baseline flag (`BASELINE_TABLES`, `BASELINE_FLAGS`).

- **A catalog write port** in `data` (*assumption: the name* `catalogContent`), both adapters, with a contract test:
  save an entry (with its examples and tags), remove it, read the entries of given items, read the organization's tags.
  Rights inside it (`catalogWritable`, `catalogReadable`).
- **One write path** (AD-38): one transaction; the role and the archive read again; change events with the actor.
- **Not in InfoMapper's undo history** (A7.7: no Undo in the catalog): a catalog save is not undone by InfoMapper's Undo.
  **But** the entry must go with its item: when an item is deleted, its entry (examples, tags) is soft-deleted in the
  same change group, and InfoMapper's Undo of that delete brings it back. *These two pull against each other in today's
  registry (a table registered for undo to follow its parents may make its own saves undoable): Q2 says how* (options
  step 1 weighs: register the tables for undo's cascade only and keep the catalog's saves out of the person's history,
  as baselines' commands are; or another way within AD-33's extension points).
- **Pointing to the item** (*assumption, Q2*): the cascade registers parents as a column and a table, so the entry
  points to its item with **one nullable foreign key per InfoMapper kind** (`entity_id`, `attribute_id`,
  `relationship_id`, `concept_id`, `source_system_id`, `source_table_id`, `source_column_id`, `mapping_id`,
  `requirement_id`, `classification_id`, `stereotype_id`) and a check that exactly one is set, rather than a kind and an id
  the cascade cannot follow. InfoCube's kinds: Q2.
- **Baseline flag "out"** for every new table (A7.7).
- **No InfoMapper command names a module table** (AD-33); InfoMapper behaves as before with no module registered.

## 3. Data model

**One migration** (*assumption:* `supabase/migrations/20261202120000_infocatalog_entries.sql`; step 1 names it), mirrored
in the local adapter's rules and the data file's shape; every table in the table registry (the guard test), baseline
flag "out". *Proposal, step 1 corrects (Q3):*

- **`catalog_entry`**: the project's usual columns (id, workspace, version, created and changed by and at, `deleted_at`;
  as `data-model-v2.md` and the other module tables have them); one nullable foreign key per kind (section 2, "Writes"),
  a check exactly one set; `description` text, nullable, at most 10,000 characters; **`owner_user_id`,
  `steward_user_id`** nullable foreign keys to `app_user`, unused until slice 43 (*Claude's technical call:* one migration
  less in slice 43; step 1 may move them to 43 if they cost here); a unique live entry per item.
- **`catalog_example`**: usual columns; `entry_id` (foreign key, parent for the cascade); `position`; `value` text (1–500);
  `note` text (nullable, ≤ 500); `made_up` boolean, default true.
- **`catalog_entry_tag`**: usual columns; `entry_id` (foreign key); `name` text (1–40, no comma, no leading "#"); unique per
  entry by its folded name. No organization-level tag table (the list is read from these rows).
- `data-model-v2.md` documents the three tables; `decisions.md` the D and the AD.

**Łukasz's part:** the migration one step at a time on `infomapper-dev`, just before his acceptance: `pg:backup` from
`dev`, the dry run, `pg:migrate` from the slice branch, `pg:backup` again, the counts compared (KB unchanged; three new
empty tables). No Vercel, GitHub or Supabase settings. The demo data file (`.data/demo-db.json`) gets the seed below; KB
gets nothing.

**Demo seed** (*proposal*, from the prototype's seeds, demo only): in Retail Co – DWH, entries on Customer (a longer
description, two made-up examples, tags Core, CRM), Customer.email (personal data: one made-up example), the table
`customers` (description, tag CRM) and the system CRM (description, tag Core); so "#Core" finds three items.

## 4. Sources

- Decisions: AD-33 (modules, extension points), AD-38 (one write path), AD-35 (licence), AD-19 (layers), D-89 (shared
  components), D-91 and AD-41 (slice 39), D-92 and AD-42 (slice 40), D-93 and AD-43 (slice 41), D-87 (baselines outside
  undo), D-31.
- Code (fact, `e863dfe`): `src/domain/catalog/` (`items.ts`, `details.ts`, `match.ts`, `fold.ts`, `contribution.ts`,
  `lineage.ts`, `read.ts`, `canvases.ts`); `src/domain/model/lineage.ts`; `src/domain/permissions.ts`
  (`catalogReadable`); `src/data/catalog.ts`; `src/compose/catalog.ts`, `tables.ts`; `src/domain/commands/module-cascade.ts`,
  `undo.ts`, `baseline.ts`; `src/app/_lib/run-command.ts`; `src/modules/infodocumenter/data/tables.ts` (a module's rules);
  `src/modules/infocatalog/` (`domain/search.ts`, `conditions.ts`, `facets.ts`, `exports.ts`, `lineage-table.ts`,
  `app/item-drawer.tsx`, `app/landing-words.ts`, `app/window-page.tsx`); `tests/table-registry.test.ts`;
  `scripts/bench-catalog.ts`; `e2e/parts.ts`.
- The prototype: the functions and CSS named at the top.

## 5. Steps

Stop after each step; wait for Łukasz.

1. **Reconnaissance and check.** Copy this PRD and the prototype from Downloads into the repository and check them with
   `cmp` and the SHA-256 (stop if either differs). Answer Q1–Q8 in `slice-42-acceptance.md`: every place where the PRD
   is wrong or costs more than it assumes, with a proposal; the plan for steps 2 to 8. No application code.
2. **Source systems in the catalog** (S42-01): the kind, its details, lineage, impact, the table's columns, "Open in
   InfoMapper", the facet, Markdown. No migration yet. A draft PR into `dev`. A full run.
3. **The tables and the port** (S42-06): the migration, the local rules and the data file's shape, the registry, the
   cascade, `catalogWritable`, the write port with its contract test, the personal-data function; the demo seed. Unit and
   contract tests only.
4. **The entry on the screen** (S42-02, S42-03, S42-04): the Catalog box, the dialog, examples and the personal-data rule,
   tags and the organization's list, the window read only.
5. **Search, results, Markdown, the tile** (S42-05).
6. **The after checks:** `npm run ui:check` on the drawer with an entry, the dialog (with examples, a personal-data item,
   the tag chips) and a system's details (1,280, 1,440, 1,920 px light and dark, 390 px); the bench with entries at KB's
   size and four times; a full run (every part's heap; over 1,900 MB: say so, a separate `chore/` recuts).
7. **Łukasz's migration and acceptance** on `npm run dev:pg` with the demo accounts (section 6): first the migration one
   step at a time (section 3), then the acceptance. **Stop** with what he saw.
8. **Close.** The docs and the decisions quoted in full for approval (section 8); one full run on the final commit. Merge
   into `dev` and tag `slice-42` only on Łukasz's command. Then the preview measurement.

Each of steps 2 to 5 ends with lint, typecheck, `npm test`, the specs touched as single files (nothing else running).

## 6. Acceptance criteria

Łukasz's criteria (1 December 2026, agreed one at a time).

| ID | Criterion |
| --- | --- |
| S42-01 | **Source systems as a kind of their own.** InfoCatalog gets a kind tab "Source systems" (before Source tables), searched by name and description like the other kinds. A system's result shows its name, "{n} source tables · {m} columns", its workspace and marks. Its details (read only, "From InfoMapper"): the definition (the system's description, or "No definition in the model yet."); characteristics: Source tables, Columns, Columns mapped; its source tables as links (each with its column count); Lineage and Impact through its tables, by the same domain function as a table's (S40-01, S40-02); Context (canvases showing its tables). A table's "System" characteristic links to its system. "Open as a table" starts the lineage table from the system with the columns System, Source table, Source column, Mapping, Entity, Attribute. "Open in InfoMapper" opens its workspace with the system selected (step 1 checks how; otherwise the Sources panel with the system expanded). The System facet counts a system under its own name. Markdown exports a system like any item. Rights as S39-02. |
| S42-02 | **The catalog entry.** Every item in the catalog, of every kind (with InfoCube on, also its kinds), may have one catalog entry, written in InfoCatalog and kept apart from the model: a longer description (plain text with line breaks), examples (S42-03), tags (S42-04); owner and steward in slice 43. In the drawer a box "Catalog · written in InfoCatalog" with "Changed by {person}, {date}", or "No catalog entry yet." Writers: the workspace's Owners, Admins and Modelers (catalog editors in slice 43), with "Write a catalog entry" / "Edit catalog entry", a dialog with Save and Cancel; everyone else reads it without a button. Archived workspace: read only. No Undo in the catalog; an entry saved with every field empty is removed. An item deleted in InfoMapper takes its entry in the same change group; InfoMapper's Undo brings both back. Never shown in InfoMapper, baselines or InfoDocumenter's documents. The details window shows it read only and shows a change once the item is opened again. |
| S42-03 | **Examples.** Up to 10 per entry: value, optional note, "Made up" or "Real value"; a short list in the drawer. Personal data: S40-04's rule and also a source table with such a column. On a personal-data item: hidden behind "Show examples" for everyone; "Real value" disabled, with the warning that InfoCatalog cannot check it and marking it made up is the writer's statement; the server refuses a real value. An item that becomes personal data later keeps its real examples stored but hidden from readers; writers see them marked "Real value on personal data: remove it or mark it made up". Markdown carries examples only for items that are not personal data, otherwise "{n} examples, hidden (personal data)." |
| S42-04 | **Tags.** One list per organization, on items of every kind, never shown in InfoMapper. The dialog's "Tags" field (commas) with "One list for {organization}:" and the organization's tags as chips that add one on a click. Another letter case takes the list's spelling; a new tag joins the list on save; at most 40 characters, no comma, no leading "#". A tag no entry uses leaves the list by itself. Shown as "#Tag". The whole organization's list is suggested to every writer (names only). Renaming or merging later. |
| S42-05 | **Shown and searched.** Search also looks in the description and tags, on the ranking's last step; a query starting with "#" searches tags only. Results: the mark "Catalog" and the tags in Details. The drawer: the Catalog box after Context; a tag chip searches for that tag. Markdown of an item: "## Catalog" after Impact (who and when, description, tags, examples by S42-03), or "_No catalog entry yet._"; the results' and the table's exports gain tags in slice 44. The tile's third bullet: "Descriptions, examples and tags written in the catalog". A search, the drawer and an entry's save each within 1 s on the preview, measured after the merge. |
| S42-06 | **Nothing breaks, the module's first writes.** Without the licence InfoMapper as before; every earlier e2e test passes unchanged or is listed with its reason. AD-33 and S39-06's rules hold. The module's own tables (registered, pointing to InfoMapper's rows, never the other way) reached only through a catalog write port on both adapters with a contract test; every write through the one write path (AD-38). "May write catalog content" is one more answer of the rights function, asked by every screen and by the port. An entry whose item is deleted goes in the same change group. One migration (owner and steward columns by step 1's call); Łukasz runs it one step at a time. No Vercel, GitHub or Supabase settings. A D and an AD of their own. |
| S42-07 | CI, the Schema workflow and the full e2e run before the merge; every earlier test that changed is listed with its reason. CC reports the highest heap peak of all twelve parts; over 1,900 MB, a recut on its own `chore/` branch. |

**Manual acceptance:** Łukasz, step 7, on `dev:pg` with the demo accounts (InfoMate holds the licence), after the
migration: as Łukasz (Owner), the "Source systems" tab, CRM's details, "Open as a table" and "Open in InfoMapper"; a
table's System link; Customer's Catalog box from the seed; write an entry on an attribute with a description of several
lines, two examples and three tags (one new, one typed in another letter case, one picked from the chips); "#Core" and a
word from the description in the search; the "Catalog" mark; Markdown of the item; empty every field and save (the entry
goes); Customer.email (personal data): "Show examples", "Real value" disabled; in InfoMapper delete an attribute that has
an entry, check the catalog, Undo, check again; as Anna (Modeler) write an entry; as Kasia (Reader, guest: no catalog)
and as a Reviewer: no button; in an archived workspace: no button; as Anna in "Lighthouse Źródło programme" with its
switch on (no role): read only, then the switch off again. Long texts, Polish letters, a tag of 40 characters.

## 7. Questions for step 1

- **Q1. Source systems.** The description's column; where the kind's items, details and tab go (`items.ts`,
  `details.ts`, `KIND_TABS`, the address's `kind=`); lineage and impact as the union of its tables' (any rule needed in
  `lineage.ts`); "Open in InfoMapper": `?system=` on a canvas, or the Sources panel, whichever is less code; any earlier
  spec that counts kind tabs.
- **Q2. Pointing, cascade and undo.** How an entry points to its item so that `moduleCascade` takes it with the item and
  Undo brings it back (the proposed one foreign key per kind, or better); how catalog saves stay out of InfoMapper's undo
  history while the cascade still works (baselines' commands as precedent); InfoCube's kinds without InfoCatalog depending
  on InfoCube's tables (options: InfoCube's contribution registers the link; or InfoCube's kinds get entries in a later
  slice, said plainly); what happens to an entry when its item is restored by Undo or by a revert.
- **Q3. Tables.** The usual columns and naming (as `data-model-v2.md`); versions for the concurrency message; owner and
  steward columns now or in 43; the tags list read from the entries (no tag table) and its cost; limits as checks in SQL
  and in the local rules; the migration's name; the demo seed.
- **Q4. Personal data.** Where S40-04's rule lives today, the one function the condition, drawer, dialog and server ask,
  and where it goes; a table with a personal-data column; the hidden real examples on an item that became personal data.
- **Q5. Reading entries.** With the catalog index's read or after it (round trips, AD-41); the rights inside the adapter;
  the organization's tags across workspaces the reader does not find (names only) and how the contract test states it;
  the window's read.
- **Q6. Writing.** The write port's shape and name; `runCommand` for a module outside a workspace page; change events'
  shape; the server's refusals (rights, archive, personal data, tag rules, a stale version) and their texts.
- **Q7. Search and ranking.** The description and tags in `fields` (which bucket, the last step); "#" queries in
  `search.ts`; the Catalog mark; the address unchanged or not.
- **Q8. Risks.** The full run's part for `e2e/slice-42/` and its heap; the drawer's length with a long entry; 390 px;
  anything that changes this plan.

## 8. Decisions (proposals) and docs

Quoted in full at the closing for Łukasz's approval; proposals for step 1 to correct.

- **D-94 (new): InfoCatalog, the catalog entry** (slice 42): source systems as a kind; the entry's fields, box, dialog,
  writers and texts; examples and the personal-data rule; tags, one list per organization; search, the Catalog mark, "#"
  queries; Markdown's Catalog section; the tile's third bullet.
- **AD-44 (new): the module's own content** (A7's technical calls): the module's tables pointing to InfoMapper's rows,
  reached through a catalog write port on both adapters; the one write path; outside InfoMapper's undo history yet taken
  and restored with their item; baseline flag "out"; "may write catalog content" in the rights function; the
  organization's tag list read across its workspaces, names only.
- **Notes:** AD-33 (the extension point for the cascade, if changed), AD-38, D-91 (a new kind tab, the drawer's box),
  D-92 (the personal-data rule's place), D-93 (Markdown's new section), AD-42 (a system's lineage), D-89 (any new shared
  component).
- **Claude's technical calls to approve:** the limits (10,000 characters, 10 examples, 500 per value and note, 40 per
  tag); no tag table; the owner and steward columns now; the concurrency message; the 1 s bars.
- Docs: `decisions.md`, CLAUDE.md (the new extension use, the write port), `data-model-v2.md`,
  `inventory-prototype-vs-app.md`, `known-limitations.md`, `ideas.md`, README if needed.

## 9. Not in this slice

Owners, stewards, inheritance, catalog editors, "Organization settings…" (slice 43); completeness, the facets Tag, Owner
or steward and Completeness, the conditions on catalog layers, tags in the lineage table and in the results' and the
table's exports (slice 44); proposals and catalog notes (InfoCatalog 3); renaming or merging tags; formatting in the
description; images or files in an entry; notifications; editing in the details window; catalog content in InfoMapper,
baselines or InfoDocumenter.
