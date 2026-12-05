# Slice 44 – InfoCatalog: responsibility and catalog editors: acceptance

Branch `slice/44-infocatalog-responsibility-and-editors`, from `dev` at `00f77b1` (PR 117's merge). PRD:
[slice-44-infocatalog-responsibility-and-editors.md](slice-44-infocatalog-responsibility-and-editors.md).

## Łukasz's decisions on step 1 (2 December 2026, 19:54)

- **His decisions:** R1 (a) (the editors' sentence without "and decide owner proposals" until InfoCatalog 3); **R2 (b),
  not (a):** a typed name takes a used spelling by the tags' folding (`foldText`: letter case and accents, so "Lukasz"
  takes "Łukasz" and "Zielinska" takes "Zielińska"), the same folding the facet groups by; R3 (a) (one dialog, two
  buttons); **R4 (c):** no third workspace in the manual acceptance: the specs cover a member without a role in a
  workspace whose switch is on, on the e2e data, and Bank X covers the archived case, so that part is dropped from the
  manual acceptance; R5 (a) (no Responsibility section for a dimensional mapping).
- **Claude's technical calls, accepted:** the Q5 corrections (the editors' change event in the workspace the person is
  on, through `runCommand` with an organization lock; the composed store passing the editors' table to the rights
  input; the editor right read again inside every catalog write; `catalog_editor` outside undo, baseline flag "out");
  the migration dropping and re-adding the entry's never-empty check; one port read returning tags, used names and
  members' names (replacing the tags' read); the condition's "where" as a field with two values; the extension point
  `ORGANIZATION_SETTINGS`. Everything else listed as "I take unless Łukasz says otherwise" stands.

## Step 1: the check against the code (2 December 2026)

No application code, no migration, no change to any data file, no online database. The facts below were read on `dev`
at `00f77b1` (**fact**, with file and line). What I inferred is marked **assumption**; a figure I estimated without
running the app's code is marked **estimate**. Read: CLAUDE.md; `docs/decisions.md` D-91 to D-95, AD-05, AD-33, AD-38,
AD-41 to AD-44 with their notes; `docs/data-model-v2.md` (`catalog_entry`, `organization_member`);
`docs/known-limitations.md`; slice 42's PRD and acceptance doc; slice 43's acceptance doc; the PRD; the new prototype's
parts the PRD names (`usedPeople`, `peopleSugg`, `spelled`, `namedUsers`, `parentOf`, `RESP_K`, `inherited`, `resp`,
`respPick`, `respHtml` L12507-12557; `orgAdmin`, `EDTXT`, `editorsView`, `editorsDlg` L12650-12674; the organization
menu's `data-orgset` L7195 and L7217; the header's "Catalog editors" L11551; the dialog's rows L11757-11773; the facet
L12090 and its values L12148; the condition L12120-12132; Markdown L12635; the seeds L12709-12716); and the code the PRD
names in its section 4 and what it leads to. `npx tsx scripts/bench-catalog.ts` ran once on the laptop for today's
figures (Q4).

### 0. The files and the number

| Check | Result |
| --- | --- |
| `dev` | `00f77b12b68dfc82e460bc41e7ee1b6e32490684` (= `origin/dev`), clean; the branch made from it |
| `docs/prd/slice-44-infocatalog-responsibility-and-editors.md` | copied from Downloads; `cmp` reports no difference; SHA-256 `bdb9aa193c2f9aa24c94e4772abe3d5917bc54a46f0cea8783914ca5db54151b`, as given |
| `docs/prototype/infomapper-prototype-with-sources.html` | was `38bc53aa3134c0e5c6e7eb61f8edfd2c1e0a743c1a7ec07961b112a85ddd86f1`, as given; replaced by `infomapper-infocatalog-prototype.html` (iteration 11); `cmp` reports no difference; SHA-256 `89096a7cf922daf579b2489a9c333d6652b0ae63c2243c29036ed59a0275442c`, as given |
| The slice number | 44 is free (`docs/prd/`, `e2e/`); D-96 and AD-45 are free in `decisions.md`; D-94's note of slice 43 already moves owners, stewards and catalog editors to slice 44 (`decisions.md:206`) |
| The migration's name | the newest is `20261202120000_infocatalog_entries.sql`; the PRD's `20261203120000_infocatalog_responsibility.sql` sorts after it and is free |

### 1. What Łukasz needs to decide before step 2

The first option is my recommendation. The details are in the sections named.

| # | Question (what Łukasz sees) | Options |
| --- | --- | --- |
| R1 | **The editors' sentence promises owner proposals** (Q6, § 7). The PRD's (and the prototype's `EDTXT`) sentence says catalog editors "decide owner proposals"; proposals come in InfoCatalog 3, so in this slice the words describe nothing the app has. | **(a)** Leave "and decide owner proposals" out until InfoCatalog 3 adds proposals (its slice puts them back): "Catalog editors write catalog content (descriptions, examples, tags, owners and stewards) in every workspace of {organization}, without a role in the workspace. …" (b) The sentence as the PRD writes it |
| R2 | **Which spelling a typed name takes** (Q2, § 3). The PRD says "another letter case takes the used spelling (the tags' rule)". The tags' rule folds accents too (`foldText`, `entry.ts:80-94`), so "Lukasz" would become "Łukasz" and "Zielinska" "Zielińska": for names of people that joins two names a person may mean apart. The prototype compares letter case only (`spelled`, L12513: `toLowerCase`). | **(a)** Letter case only, as the prototype: "finance TEAM" takes "Finance team", "Lukasz" stays "Lukasz". Search, the facet and the condition still fold accents as everywhere in the catalog. (b) The tags' rule: case and accents |
| R3 | **One dialog for the entry and the people** (Q3, § 4). The prototype has one: the Owner and Data steward fields are in the catalog entry's dialog (L11765), and the Responsibility section's "Set owner and steward" opens that dialog (`data-pfedit`, L12556). | **(a)** One dialog, two buttons: "Write a catalog entry" / "Edit catalog entry" opens it at its top; "Set owner and steward" opens it with the Owner field focused and scrolled into view. One save, one stale check, one change event. (b) A second, smaller dialog with the two fields only |
| R4 | **The manual acceptance's workspace for Anna** (Q8, § 9). "Lighthouse Źródło programme" exists only as e2e test data (`e2e/slice-39/S39-02.spec.ts` and four more), never in the demo or `pg:seed`. In the demo Anna has a role in both of InfoMate's workspaces (`seed.ts`: Retail Co – DWH a Modeler, Bank X – Risk DWH a Modeler); the only InfoMate member without a role somewhere is Piotr, in Bank X, which is archived. | **(a)** In step 7 Łukasz first creates a third InfoMate workspace on `dev:pg` without Anna (e.g. "Lighthouse Źródło programme") and turns its switch on; the steps then run as written. Piotr in Bank X covers "an archived workspace: no button" with an editor. (b) The demo step adds such a workspace (local demo only; `pg:seed` does not run demo steps, so not on `dev:pg`) |
| R5 | **A dimensional mapping's Responsibility** (Q1, § 2). The PRD names a mapping (InfoMapper's, source to logical) but not InfoCube's dimensional mapping, which has no catalog entry yet (D-94: "Catalog entries for dimensional mappings come later."). | **(a)** No Responsibility section for a dimensional mapping, as it has no catalog box; it comes with its entries. (b) Show its target attribute's, as an InfoMapper mapping does |

Everything else below is a correction or a technical call that I take unless Łukasz says otherwise.

### 2. Corrections to the PRD

1. **`catalog_editor` has no workspace, and the write path assumes one** (Q5, § 6). Every module table so far has
   `workspace_id` (`model` in `src/data/local/schema.ts:224`); `change_event.workspace_id` is `not null`
   (`20261002000000_initial_schema.sql:565`); `buildWriteSet(ctx, workspaceId, writes)` files every event under one
   workspace (`src/domain/changes.ts:129-148`); `runCommand` takes the workspace from the first event
   (`src/app/_lib/run-command.ts:94`). There **is** a precedent: the organization's password, `organization_access`,
   has no workspace and its change goes into the log of the workspace whose People tab is used
   (`changeOrganizationPassword`, `src/domain/commands/organization.ts:245-273`, "item 17"). The editors' write follows
   it (§ 6). An organization-level change event of its own would need `change_event.workspace_id` nullable: not an
   adding migration, and every reader of change events changes. Not proposed.
2. **The rights function cannot read the editors as the PRD draws it** (Q5, § 6). `catalogReadable` and
   `catalogWritable` are InfoMapper's (`src/domain/permissions.ts:258-292`), fed by both adapters from the person's
   rows (`catalogRightsOf`, `src/data/local/store.ts:30-38`; `catalogRights`, `src/data/postgres/store.ts:80-94`), and
   called inside every port read (`readable`, `read`, `organizationTags`). InfoMapper's layers never name a module's
   table (AD-33). Proposal: the composed store's schema names the table that grants catalog writing
   (`StoreSchema.catalogEditors`, set by `src/compose/tables.ts`; the default store has none); the adapters read the
   person's live rows of it by that name beside their other five tables; `CatalogRightsInput` gains `editors` (rows of
   `organization_id`, `user_id`). InfoMapper's domain already knows the catalog's rights (AD-41); it learns one more input
   without a module's name.
3. **The write's access re-read does not know an editor** (Q5, § 6). Inside the write `apply` reads again the archive,
   the workspace role and the organization role the command read (`recordingStore`, `src/app/_lib/checked-access.ts`;
   `accessChangedRefusal`). An editor without a role saves with role "none" both times: an editor whose right is taken
   between the dialog's read and the write would still write. Proposal: `CheckedAccess` gains a generic module grant
   (`{ table, organizationId, userId, held }`), recorded when the entry's state reads it and read again by both
   adapters inside the write. This is shared infrastructure (the adapters' `apply`): a full run in step 2, which the PRD
   already plans.
4. **The organization's members have no port read** (Q2, § 3; Q6, § 7). `OrganizationRepository` has
   `getMember` and `listMembershipsOfUsers` by people (`src/data/ports.ts:80-94`), never "every member of an
   organization". The dialog and the suggestions need it. Proposal in § 3 and § 7.
5. **"Has no owner" needs no new condition shape** (Q7, § 8). The PRD's "where: owner" / "where: steward" read as a field
   without values, which the parser refuses (`parseCondition`, `conditions.ts:79-96`: a field needs a value). As a field
   with two fixed values (`role: owner | steward`, as `mapping.status`, `FIXED` L64) the token is
   `no.people.role:owner`, the parser, the chips and the address stay as they are; only the query line gets its own words.
6. **The "never empty" check changes, so the migration does more than add** (Q1, § 2). Widening
   `catalog_entry_not_empty_ck` is a `drop constraint` and an `add constraint` in the new migration (the applied one is
   never edited). Nothing that exists is lost; I list it so S44-06's "only adding" is read with it.
7. **Prototype vs app on who is an organization admin.** The prototype's `orgAdmin` (L12652) is an Owner or Admin of
   one of the organization's workspaces; the PRD (and the app) read `organization_member.role`. The PRD wins: in the
   demo only Łukasz is InfoMate's owner (`seed.ts`: InfoMate's members Łukasz owner, Anna and Piotr members).
8. **The toast** differs: the prototype says "Catalog editors in {organization}: {names}." (L12672), the PRD "Saved the
   organization settings of {organization}.". The PRD's is kept.
9. **Earlier specs** (S44-06): adding a section to every source, entity, attribute, requirement and mapping item's
   Markdown does not break slice 41's and 42's Markdown checks, read one by one: S41-03 checks the Impact list by a
   pattern and the end of the text (`e2e/slice-41/S41-03.spec.ts:52-54`), S42-05 the order of Impact and Catalog and the
   end (`e2e/slice-42/S42-05.spec.ts:89-97`); Responsibility stands between them. `tests/catalog-exports.test.ts:79`
   checks a substring. The facet's chip and the condition's layer are one more each: slice 40's specs read values by
   token (`facetCount`, `S40-03.spec.ts:48-82`); the condition dialog's layer list is checked in step 5.

### 2a. Q1 – the columns (technical; R5 is Łukasz's)

- **Fact:** `catalog_entry` (`20261202120000_infocatalog_entries.sql`) and its local rules
  (`src/modules/infocatalog/data/tables.ts`: the description's length and trim, the arrays' sizes, `not_empty`);
  `CatalogEntry` (`domain/types.ts`); `saveCatalogEntry` (`entry.ts:134-177`) with `ENTRY_TEXTS` (`entry.ts:13-27`);
  `entryTargetOf` (`entry.ts:56-62`) puts InfoCube's kinds on their entity or attribute (C1 a). `requirement.owner_name`
  exists (`initial_schema.sql:321`, `types.ts:560`).
- **Proposal: the columns** `owner_text` and `steward_text`, `text`, nullable; SQL checks `char_length between 1 and
  80` and `= btrim(…)` (as the description's); the domain folds inner runs of white space to one space and trims before
  it checks (the SQL does not test inner runs: a check written by the domain alone, as the tags' elements are).
  `catalog_entry_not_empty_ck` dropped and added again with the two columns counted. The local rules mirror both; the
  module's `TableRules.defaults` gives older rows `owner_text: null, steward_text: null`, and the undo registration's
  `defaults` the same (AD-33's rule for a column added after its table had rows; no file format).
- **The save's refusals** (added to `ENTRY_TEXTS`): "A name is at most 80 characters." (either field); "{Kind} has no
  owner or steward of its own." for a mapping, a relationship, a concept, a classification, a stereotype and InfoCube's
  kinds without an entry (the dialog never sends them; the server refuses them anyway); a requirement's owner is never
  taken (the requirement's owner field is not sent; the steward is). The kinds with both: source system, table and
  column, entity, attribute, and InfoCube's fact, dimension, measure and key through the entity or attribute they use;
  a requirement the steward only.
- **Only an owner or a steward makes an entry:** the save's "empty" rule counts them (`entry.ts`, `const empty`); "Catalog
  entry removed." when every field is empty, as today.
- **R5:** a dimensional mapping has no Responsibility section (recommendation (a)).
- **Unit tests:** the limits, the folding, each kind refused or taken, an entry with only an owner, clearing both (the
  entry stays when it has a description, goes when nothing is left), a requirement's owner never written.

### 3. Q2 – the suggestions (technical; R2 is Łukasz's)

- **Fact:** `catalog.organizationTags(userId, unlocked, organizationId, table)` reads the tags of every live entry in
  the organization's live workspaces, names only, also of workspaces the person does not find, nothing for a person who
  does not read the catalog (`ports.ts:160-167`; local `store.ts:146-154`; Postgres `store.ts:179-189`); the dialog asks
  it through `catalogEntryTagsAction` (`src/app/catalog/actions.ts:113`) only for a writer of the item's workspace.
  `app_user.display_name` is the name the app shows everywhere ("Łukasz" in the demo, `seed.ts:45`; real accounts carry
  what the person typed).
- **Proposal: one port read in place of the tags' read,** `catalog.organizationSuggestions(userId, unlocked,
  organizationId, table)` → `{ tags: string[][], people: string[], members: string[] }`: the tags as today; the
  distinct `owner_text` and `steward_text` of the same live entries; the display names of the organization's members
  (`organization_member` rows, never guests, who have none). One read-only transaction, names only, under the same rule
  and contract case as the tags ("also of workspaces the person does not find"; the members' names of the whole
  organization). The action keeps its name's job: `catalogEntrySuggestionsAction`, for a writer of the item's workspace
  only (catalog editors included). `tagList` stays; `peopleList` joins members and used names, one per letter-case-folded
  name, sorted.
- **How many:** all of them (an organization has tens of members and, at KB's size with an owner on a third of the
  items, tens of distinct names; the bench in step 6 counts them). The field filters them as the person types.
- **The spelling rule (R2 a):** a typed name that equals a suggestion in another letter case takes the suggestion's
  spelling, on the server (`spelledName`, beside `parseTags`); accents are kept apart.
- **The field:** an `Input` with the browser's own `<datalist>` (the prototype's `pf-people`): no new pop-over, keyboard
  and screen reader as the browser gives them; the control guard allows it (it is the shared `Input`).

### 4. Q3 – the dialog (R3 is Łukasz's; the rest technical)

- **Fact:** `EntryDialog` and `CatalogBoxBody` (`src/modules/infocatalog/app/entry-box.tsx`), mounted by the drawer
  after Context (`item-drawer.tsx:33`, `:74`, `:202-232`); the window has no `entry` prop (read only, AD-43).
- **Proposal (R3 a):** the entry's dialog gets a row "Owner" and "Data steward" between Examples and Tags (the
  prototype's order, L11765), each an `Input` with the suggestions; below 600 px one under the other. The placeholder
  (S44-02): "Empty: inherit from {parent} ({text})", "Empty: inherit from {parent} ({text}, set on {source})", "Empty:
  inherit from {parent} (not set)", or "A person or a group" without a parent. A requirement: Owner as a read-only
  `Input` holding the requirement's owner or "Not set", with "Kept in InfoMapper, on the requirement." under it (the
  prototype's disabled `<select>` would be a native select the guard refuses). A mapping: no fields, the line "A mapping
  has no owner or steward of its own: it shows its target attribute's." The hint as the PRD writes it. "Set owner and
  steward" opens the same dialog with the Owner field focused (the steward for a requirement).
- **The window** (`/catalog/window`) shows the Responsibility section without the button; a change shows once its item
  is opened again (D-94's rule).

### 5. Q4 – inheritance and its cost (technical)

- **Fact: the read already holds every parent's entry.** `catalog.read` returns one snapshot per readable workspace in
  scope with the module tables' live rows of those workspaces (`catalogReadOf`, `src/data/catalog.ts`;
  `workspaceSnapshotOf(…, modules)`). Every parent of the two chains is in the child's own workspace (a column's table,
  a table's system, an attribute's entity, a mapping's attribute: `source_column.source_table_id`,
  `source_table.source_system_id`, `attribute.entity_id`, `mapping.attribute_id`), so every item's effective owner and
  steward come from the same read, without a second round trip.
- **Fact: the facets already make one pass over every item in scope.** `catalogSearchView` calls
  `workspaceFacetValues(snapshot, items, lineage)` per workspace (`src/compose/catalog.ts:181`;
  `facets.ts:110-178`), then `facetAnswer` counts each value over the candidates (`facets.ts:197-235`). The facet
  "Owner or steward" is one more value list per item in that pass, so the counts (inherited values included) come at no
  extra request.
- **Proposal:** `responsibilityIndex(snapshot, entries, target)` in `src/modules/infocatalog/domain/responsibility.ts`,
  pure, built once per workspace beside the lineage: maps from an item's place (`entryTargetOf`) to its entry's two
  texts, then `responsibilityOf(item)` → per role `{ text, from: "here" | "parent" | "model" | "target" | null, source }`
  walking at most two parents (column → table → system; attribute → entity; a mapping → its attribute → its entity;
  InfoCube's kinds through their entity or attribute). A requirement's owner is `owner_name` (`from: "model"`), its
  steward never inherited. The drawer, the dialog's placeholders, the results' Details, the facet, the condition and
  Markdown all read this one function.
- **The cost (estimate):** today, on the laptop, `bench-catalog.ts` at four times KB's size (10 workspaces, 21,955
  items, an entry on a third of them): the index 117 ms, a plain search 240-268 ms, a filtered search 456-540 ms (the
  page's `catalogSearchView`). A synthetic model of the same item counts (systems, tables, columns, entities,
  attributes, mappings; an owner or a steward on a third of the items, 40 names) computing both roles for every item
  and the facet's counts: **about 4 ms at KB's size (5,641 items) and 18 ms (slowest 31 ms) at four times**, about 3 to
  6 % of a filtered search. No bar is at risk (S42-05's 1 s bars are judged on the preview). Step 6 measures it on the
  app's code in the bench ("owners on a third of the items, the facet counting inherited values") as a reference
  figure.

### 6. Q5 – the catalog editors' write (technical)

- **The table** `catalog_editor`: `id`, `organization_id` (→ `organization`), `user_id` (→ `app_user`), `version`,
  `created_at`, `created_by` (who granted, when), `updated_at`, `updated_by`, `deleted_at` (taking the right away is a
  soft delete; who and when are `updated_by` and `deleted_at`); a partial unique index on `(organization_id, user_id)`
  where `deleted_at is null`; RLS on; no `workspace_id`. Registered as InfoCatalog's: the local rules (keys, the live
  unique rule), the data file's shape, **undo: "outside undo"** (as `organization_member`, `organization_access` and
  `organization_licence`, `undo.ts:86-91`; `ownSteps: false` needs undoable parents, and an organization has none),
  **baseline flag "out"**. The guard test sees it in the migration and the registry.
- **Where the write runs:** `setCatalogEditors` (InfoCatalog's domain, pure) through `runCommand`, as the organization's
  password does: the state read by `organizations.getMember` (the actor's organization role, recorded and read again
  inside the write, B3), the licence (`listLicences`), the organization's members and the live editor rows; the change
  events filed under **the workspace of the page the dialog was opened on** (the password's rule), or, when that
  workspace is archived, under the person's first live, not archived workspace of the organization by name (so the menu
  works from any page; a person with no such workspace gets "Organization settings can be changed from a workspace that
  is not archived.").
- **Rights:** the organization's owners and admins (`organization_member.role`), the organization unlocked, the licence
  live; refused otherwise with "Only the owners and admins of {organization} change its settings." A ticked person who is
  not a member (left meanwhile) is refused: "{person} is no longer a member of {organization}." (nothing saved).
- **One change group:** an insert per newly ticked person, a soft delete per unticked one; a save with nothing changed
  "Nothing to change." The dialog sends the live rows' ids and versions it opened with; any difference is refused as a
  stale version: "{person} changed the catalog editors at {time}. Reopen to see them." **Locks:** the write locks the
  organization's row (it changes who writes in every workspace): `needsOrganizationLock`
  (`count-rules.ts:106-108`) learns the tables a module marks as organization-wide (the undo class
  `{ outside: true, organizationLock: true }` or a list from the composition root), never by name.
- **The editors in the rights:** § 2, 2 and 3. A person who left the organization is no editor (the function ignores the
  row: S44-03 "stops being an editor by itself"); the row stays, and the dialog shows only members, so it is never
  shown. A licence that ends hides everything and keeps the rows.
- **The demo:** Piotr Wiśniewski an editor of InfoMate, granted by Łukasz (the demo step only, as slice 42's).
- **Unit and contract tests:** every combination of workspace role, editor, guest, archived, switch and licence for
  `catalogWritable`; the command's refusals; both adapters' writes of `catalog_editor` and the access re-read (an editor
  taken away between the read and the write is refused) in `tests/contract/writes.test.ts`; `pg:backup` and `pg:restore`
  read an organization's `organization_id` tables generically (`readOrganization`, `src/data/postgres/load.ts:327-357`;
  `organizationRows`, `scripts/lib/organization-rows.ts`), so KB's backup holds the new table with no change; its
  contract case gets one editor row.

### 7. Q6 – the settings screen (technical)

- **Fact:** the organization menu is `OrganizationSwitcher` (`src/app/_components/top-bar.tsx:156-191`): the
  organizations, then "New organization…" on the local adapter only. The shell already reads the organization's
  licences and the person's memberships (`src/app/_lib/shell.ts:92-97`, `:170`). The workspace settings' boxes come from
  `settingsBoxes` (`src/compose/settings.tsx:11`).
- **Proposal:** a dialog (the shared `Dialog`, the prototype's), not a page. **The extension point**
  `ORGANIZATION_SETTINGS` (`src/compose/organization-settings.tsx`): per module `{ key, shown({ role, licences }), title,
  load(store, organizationId, actor) → plain data, Section }`; InfoCatalog's section "Catalog editors" shown while the
  organization holds `infocatalog`. `ShellData.organizationSettings` is true when the person is the organization's owner
  or admin and some section is shown; the menu then has a separator and "Organization settings…" after the organizations
  (before "New organization…"). The dialog loads its sections through one server action when it opens. CLAUDE.md's list
  of extension points gets it.
- **The dialog:** "Organization settings: {organization}", the section "Catalog editors" with the sentence (R1), the
  members (not guests) by name, each a `Check`, the person's own row too; Cancel and Save; the toast "Saved the
  organization settings of {organization}."; refusals in the dialog, as the entry's.
- **InfoCatalog's header:** the button "Catalog editors" ("editors" below 600 px, the `hide-s` span) opens a read-only
  dialog for everyone who reads the organization's catalog; for owners and admins "Change in organization settings"
  opens `/w/{workspace}?settings=organization` (the person's first workspace of the organization where they have a role,
  by name), whose page opens the dialog once and drops the parameter before any save is sent (CLAUDE.md's rule against
  navigating after a save).
- **Playwright:** `menu-item-organization-settings`, `dialog-organization-settings`, `check-catalog-editor` (with
  `data-user`), `button-catalog-editors`, `dialog-catalog-editors`.

### 8. Q7 – facet, condition, address (technical)

- **The facet** "Owner or steward" (`owner`) after System in `FACETS` (`facets.ts:27`): each item's effective owner and
  steward (each name once per item), token `owner:{folded name}` (`foldText`, as `system:`), label the first spelling;
  counts by `facetAnswer` as the others (several values: any). The kinds that have none (concept, relationship,
  classification, stereotype, a dimensional mapping) have no value and drop out while the facet is ticked, as any item
  without a value. The query line: `owner or steward = "Finance team"` (`oneOrIn`).
- **The condition:** layer `people` ("Owner or steward") with the field `role` and the fixed values `owner` ("Owner") and
  `steward` ("Data steward"); an item's layer rows are its effective roles; the layer applies to the kinds with a
  Responsibility section (§ 2.6's rule). The query line's words: "has owner", "has no owner", "has no steward", "has no
  owner or steward". Chips green and orange as slice 40's.
- **Search:** the texts set on the item itself join `fields.other` in `withEntries` (`entry-items.ts`), the last tier;
  inherited texts are not searched.
- **Results:** "Owner: {text}" in Details after the tags when an effective owner exists (inherited too, as the PRD).
- **Address:** `f=owner:finance%20team`, `c=no.people.role:owner`. Slice 40's specs count facet values by token; the
  condition dialog's layer list is read in step 5 and any spec that counts the layers is listed with its reason.
- **Markdown** (S44-05): "## Responsibility" between Impact and Catalog (`exports.ts:95-98`), "- **Owner:** {text}
  ({where})" and "- **Data steward:** …", "Not set" when empty; escaped as other text; for every kind with the section and
  for a mapping.

### 9. Q8 – risks and the plan's changes

1. **The full run's part:** `e2e/slice-44/` joins part 12 (`slice-39` onwards, `e2e/parts.ts:33`). On slice 43's run
   part 12 peaked at 1,355 MB, the highest part was part 9 with 1,715 MB; about seven specs more add about 40 MB. No
   recut expected (S44-07's 1,900 MB line).
2. **Shared infrastructure in step 2:** the adapters' rights input, the access re-read in `apply` and the organization
   lock (§ 2, 2 and 3; § 6): the full run in step 2 is required anyway (the registry), and its report says why.
3. **The drawer's length:** one more section (two rows and a button) after the Catalog box; on 390 px the dialog's two
   fields stack. `ui:check` covers both in step 6.
4. **Slice 42's tests that assume no people:** `catalog_entry`'s local rules and the fixtures' rows gain two null
   columns through `defaults`; the contract cases of the entry write and the tags read change with the suggestions'
   read (§ 3). Listed in step 2's report.
5. **R4:** the manual acceptance's workspace for Anna does not exist on `dev:pg`.
6. **No canvas change:** no element guard, no measuring sitting.
7. **Nothing else plans differently:** the PRD's eight steps stand.

### 10. Differences between the prototype and the PRD (the PRD and the app win)

| Where | Prototype (iteration 11) | Slice 44 |
| --- | --- | --- |
| Who is an organization admin | Owner or Admin of one of its workspaces (`orgAdmin`, L12652) | `organization_member.role` owner or admin (§ 2, 7) |
| "Organization settings…" | for those admins, with or without the licence (L7195) | only with the `infocatalog` licence (S44-06) |
| The editors' sentence | "… and decide owner proposals …" | R1 |
| The save's toast | "Catalog editors in {organization}: {names}." | "Saved the organization settings of {organization}." |
| A requirement's owner in the dialog | a disabled `<select>` | a read-only `Input` (the control guard) |
| The spelling rule | letter case only | R2 (a): the same |
| Rights in the prototype | Reviewers listed in a comment (L11420) | Owners, Admins, Modelers and catalog editors (AD-44) |

### 11. The plan for steps 2 to 8

2. **The tables and the rights:** the migration (both columns, the widened check, `catalog_editor`), the local rules,
   the registry (outside undo, baseline "out", the organization lock), `StoreSchema.catalogEditors`, the rights input
   and `catalogWritable` with editors, the access re-read, the suggestions' port read on both adapters,
   `responsibility.ts`, the save with owner and steward, `setCatalogEditors`; unit and contract tests; the demo step
   (CRM, Sales Order, order_header, Customer.email, Piotr an editor). The draft PR into `dev`. A full run (the registry
   and the adapters' write: CLAUDE.md's exception).
3. **Responsibility on the screen** (S44-01, S44-02): the dialog's fields with suggestions and placeholders, the
   drawer's section with its links, the window read only; `e2e/slice-44/` (fixtures from slice 42's, seed "full" with
   the demo step).
4. **Catalog editors on the screen** (S44-03): the extension point, "Organization settings…", the dialog, its action;
   InfoCatalog's header button and its read-only dialog; `?settings=organization`.
5. **Search, facet, condition, results, Markdown** (S44-04, S44-05).
6. **The after checks:** `npm run ui:check` (the drawer's Responsibility, the dialog with suggestions, the organization
   settings dialog, the editors' list, the facet; 1,280, 1,440, 1,920 px light and dark, 390 px); the bench with owners
   on a third of the items and the facet at KB's size and four times (reference figures); a full run.
7. **Łukasz's migration and acceptance** on `dev:pg` with the demo accounts (R4 first). **Stop.**
8. **Close:** D-96, AD-45 (or notes on AD-44) and the notes the PRD lists, quoted in full; the docs; a full run on the
   final commit if anything but docs changed; merge and tag `slice-44` on Łukasz's command; then the preview
   measurement.

Each of steps 3 to 5 ends with lint, typecheck, `npm test` and the specs touched as single files.

### 12. Ideas (for `docs/ideas.md`, not in this slice)

- An organization-level change log (change events without a workspace), if more organization settings come.
- From the PRD: members without a workspace role; notifications to owners and stewards.

## Step 2: the tables and the rights (2 December 2026)

No screen changes. Everything below is on both adapters unless it says otherwise.

### What was built

- **The migration** `supabase/migrations/20261203120000_infocatalog_responsibility.sql`: `catalog_entry.owner_text` and
  `steward_text` (nullable, 1 to 80 characters, no blanks around: `catalog_entry_owner_ck`, `catalog_entry_steward_ck`);
  `catalog_entry_not_empty_ck` dropped and added again counting them; the table `catalog_editor` (`id`, `organization_id`,
  `user_id`, `version`, `created_at`/`created_by` = granted, `updated_at`/`updated_by`, `deleted_at`), the partial unique
  index `catalog_editor_live_uq` (one live row per organization and person), `catalog_editor_user_ix`, RLS on.
- **InfoCatalog's rows** (`domain/types.ts`): `CatalogEntry.owner_text`, `steward_text`; `CatalogEditor`;
  `CATALOG_EDITORS_TABLE`. **The local rules** (`data/tables.ts`): the two checks and the wider never-empty check, the
  entry's `defaults` (older rows read both as null; no file format), `catalog_editor`'s keys and live unique rule.
  **The registry** (`domain/tables.ts`): `catalog_editor` "outside undo" and baseline "out"; the entry's undo image
  `defaults`.
- **The rights** (Q5's corrections): `StoreSchema.catalogEditors` (`src/data/rows.ts`), set by the composition root
  (`localSchema`'s third argument, `STORE_SCHEMA` in `src/compose/tables.ts`); both adapters read the person's live rows of
  it into `CatalogRightsInput.editors` (`catalogRightsOf`, `catalogRights`); `catalogReadable` gives each organization
  `editor` and makes a readable, not archived workspace `writable` for an editor whatever the role
  (`src/domain/permissions.ts`); a departed person is no editor (the organization is not readable for a non-member).
- **The editor right read again inside the write:** `CheckedAccess.catalogEditor` and `AccessNow.catalogEditor`
  (`src/domain/commands/access-check.ts`, refusal "Your right to write catalog content in {organization} changed
  meanwhile, so nothing was saved."); `recordingStore` records it from `catalog.readable`
  (`src/app/_lib/checked-access.ts`), so every catalog write that reads the rights (the entry's save) compares it; both
  adapters' `accessNow` read the named table again (`src/data/local/store.ts`, `src/data/postgres/write.ts`).
- **The organization lock:** `needsOrganizationLock` (`count-rules.ts`) also takes a row of an organization's own table
  (`organization_id` and no `workspace_id`), read from the row, never by a module's name.
- **The inheritance** (`src/modules/infocatalog/domain/responsibility.ts`, pure): `responsibilityIndex(snapshot,
  entries).of(item, target)` gives the owner and the steward with `from` ("here", "parent", "model", "target") and the
  source (its entry's place and name), what the item `sets` ("both", "steward", "none"), its `parent` and the `inherited`
  values for the placeholder; null for a concept, a relationship, a classification, a stereotype and a dimensional
  mapping (R5 a). **The names** (`people.ts`): `normalName`, `peopleList` (members first, one per folded name, sorted),
  `spelledName` (R2 b: `foldText`), `peopleKindOf`, `hasResponsibility`.
- **The save** (`entry.ts`): `EntryInput.owner` and `steward` (absent: kept; empty: cleared), the 80 characters, the
  folding, R2 b's spelling, the kinds refused ("This item has no owner or steward of its own.", "A requirement's owner is
  kept in InfoMapper, on the requirement."); an entry with only an owner or a steward; `EntryState.organizationPeople`.
  The action's boundary accepts the two fields (`src/app/catalog/actions.ts`).
- **One port read for the suggestions** (replacing `organizationTags`): `catalog.organizationSuggestions` gives `{ tags,
  people, members }` (`src/data/ports.ts`), names only, every live workspace of the organization, nothing for a guest, a
  locked organization or another organization; `catalogEntryTags` and `catalogEntryTagsAction` answer `{ tags, people }`.
- **The editors' read and command:** `catalog.organizationEditors(organizationId)` (members by name with ids, sorted by
  one rule on both adapters, `byMemberName` in `src/data/order.ts`; every editor row); `setCatalogEditors`
  (`src/modules/infocatalog/domain/editors.ts`: owners and admins, the licence, the members, the live rows the dialog
  opened with, inserts and soft deletes in one group, "Nothing to change.", the toast "Saved the organization settings of
  {organization}."), `eventWorkspaceOf` (the page's workspace, else the person's first live, not archived one by name),
  `catalogEditorsState` (`src/compose/catalog.ts`). The server action comes with step 4's dialog.
- **A workspace's module table only** where the store reads by workspace: `assertWorkspaceTable` (`src/data/rows.ts`) in
  `modules.list`, `snapshot` and the catalog's reads on both adapters: `catalog_editor` is refused loudly there, never
  read as empty.
- **The demo** (demo steps only): `addResponsibilityDemo` (`src/modules/infocatalog/data/demo.ts`) through
  `addResponsibilityDemoData` and `addNewestDemoData` (`src/compose/seed.ts`): CRM's owner Piotr Wiśniewski and steward
  Anna Nowak, Sales Order's owner Finance team, order_header's steward Ewa Zielińska (ERP, outside InfoLabs),
  Customer.email's owner Łukasz (the slice 42 entries of CRM and Customer.email changed, two entries new), Piotr a catalog
  editor of InfoMate granted by Łukasz. `npm run seed`, `reset-dev-data`, `demo` and `ui:check` now call
  `addNewestDemoData`; `addLatestDemoData` stays slice 43's (its fixtures unchanged); `pg:seed` writes none of it.

### Tests added or changed

- **Added:** `tests/catalog-responsibility.test.ts` (16: both chains, nearest parent per role, the placeholder's
  inherited values, a mapping's target, a requirement's owner from the model and its steward never inherited, a measure
  inheriting from its fact's entity, no Responsibility for five kinds, a parent's change on every child, the name rules,
  the demo step); `tests/catalog-editors.test.ts` (9: who, the licence, the workspace for the events, grants and
  removals, nothing to change, a non-member, a departed person's row, the stale list, never an undo step,
  `eventWorkspaceOf`); in `src/domain/permissions-catalog.test.ts` the editors' matrix (every workspace role, editor,
  switch and archive, a guest, a departed person, no licence, a locked organization, deleted and foreign rows, two
  organizations); in `access-check.test.ts` the editor's re-read; in `count-rules.test.ts` the organization lock; in
  `tests/catalog-entry.test.ts` the owner and steward (6).
- **Contract** (local here, Postgres in CI's Schema workflow): `tests/contract/catalog.test.ts` (owners and stewards on
  the entries, three editor rows, the suggestions per reader with the rights note, the editors' writable workspaces);
  `tests/contract/writes.test.ts` (the licence, a grant, a second live row refused, an editor's save with a Reviewer role,
  the right taken away, the save then refused by the re-read, a grant again as a new row); `tests/contract/copy.test.ts`
  (the demo with slice 44's step: six entries, four with people, one editor row copied, backed up and restored);
  `tests/contract/shared.ts` (`MODULE_TABLES` are the modules' workspace tables; `catalog.organizationEditors` read per
  organization on both adapters).
- **Changed for the new fields only** (no behaviour): `tests/catalog-entry-undo.test.ts`, `catalog-entry-view.test.ts`,
  `catalog.test.ts`, `src/modules/infocatalog/domain/view.test.ts` (an `editor` flag, two null columns or an empty
  `organizationPeople`); `tests/schema/compare-schema.test.ts` (the stored tables list gains `catalog_editor`).
- **No e2e spec** in this step (no screen); no earlier spec changed.

### The checks

`npm run lint`, `npm run typecheck` and `npm test` (251 files, 2,956 tests, 18 skipped: the Postgres halves) pass on the
laptop. On GitHub, on `d59db84a0da1a501f956c6d9ae25d416b1428a81`: CI passed; Schema passed (the migration applied, the
schema check, the contract suite on Postgres with the new cases, the smoke set).

### The full run

Required by CLAUDE.md's exception: the step changes the table registry, the local adapter and the adapters' writes (the
editor right read again, the organization lock). [Run 46950549206](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46950549206)
on `d59db84a0da1a501f956c6d9ae25d416b1428a81` (from `dev`'s head `00f77b1`, nothing newer on `dev`): 1,061 passed, 0
failed, 0 flaky, 16 skipped, 0 expected failures; 17 min 24 s from start to the merged report (14 min 7 s of tests). No
earlier spec changed. The heap peak is the dev server's.

| Part | Time | Heap peak |
| --- | --- | --- |
| 1 | 10:14 | 1,431 MB |
| 2 | 12:57 | 1,215 MB |
| 3 | 13:58 | 1,268 MB |
| 4 | 9:00 | 1,830 MB |
| 5 | 6:05 | 1,519 MB |
| 6 | 5:25 | 1,614 MB |
| 7 | 8:28 | 1,364 MB |
| 8 | 7:44 | 1,311 MB |
| 9 | 6:57 | **1,868 MB** |
| 10 | 8:05 | 1,313 MB |
| 11 | 5:32 | 1,229 MB |
| 12 | 5:57 | 1,525 MB |

The highest peak, part 9's 1,868 MB, is under S44-07's 1,900 MB line but 153 MB above its peak on slice 43's run (1,715
MB), and part 4's is 1,830 MB (1,316 MB then). This step adds no spec to either part and changes no screen, so the rise
is the run-to-run spread of peaks that include garbage not yet collected (CLAUDE.md, "Heap peaks"), not a retained
growth; reported, not acted on. If a later run of this slice passes 1,900 MB, a recut on its own `chore/` branch.

## Step 3: Responsibility on the screen (2 December 2026)

### What was built

- **The view** (`src/modules/infocatalog/domain/responsibility-view.ts`, pure, built on the server in `catalogItemView`
  through `responsibilityOf`, `src/compose/catalog.ts`): per role the text, where it comes from, the source with its
  catalog item (a fact's entity opens as the fact) and the empty field's placeholder; the item's own texts; whether the
  person writes (never on a mapping). `CatalogItemView.responsibility` (null for the five kinds without, R5 a). The words
  are `RESP_TEXTS`.
- **The drawer** (`app/responsibility-box.tsx`, `item-drawer.tsx`): the section "Responsibility · a person or a group"
  ("· the target attribute's" on a mapping) after the Catalog box: Owner and Data steward, the name or "Not set", and
  "set here", "inherited from {source}" (the source a link: `DRAWER_NOTE_LINK`, a new shared look in
  `src/ui/components/drawer.tsx`; it opens the source in the drawer, "← Back" returns), "from {attribute}, the mapping's
  target", "from InfoMapper (the requirement's owner)". "Set owner and steward" for a writer; read only for everyone
  else, in an archived workspace and in the details window.
- **The dialog** (`app/entry-box.tsx`): Owner and Data steward between Examples and Tags (two columns, one below 600 px),
  each an `Input` with the organization's names as the browser's suggestions (`<datalist>`, from the port's read), its
  placeholder from the view; the PRD's hint; a requirement's Owner read only ("Kept in InfoMapper, on the
  requirement."); a mapping's line and no fields. "Set owner and steward" opens it with the Owner field focused (a
  requirement's: the steward), through Radix's `onOpenAutoFocus`. The save sends the fields it shows; R2 (b)'s spelling
  is the server's. "Catalog entry removed." counts the people too.

### Differences from the prototype (the PRD and the decisions win)

- The section stands **after** the Catalog box (the PRD); the prototype draws it before.
- The hint is the PRD's sentence; the prototype adds "Both are optional. Left empty, the item follows its {parent}; set
  here, it keeps its own." (or "Its attributes inherit…"). Not added; one line for Łukasz to decide if wanted.
- The fields have no `maxlength`: an 81st character shows the server's refusal "A name is at most 80 characters." in the
  dialog (the prototype cuts it at 80 while typing).
- A requirement's Owner is a read-only `Input`, not a disabled `<select>` (the control guard).

### Tests added or changed

- **Added:** `e2e/slice-44/S44-01.spec.ts` (8), `S44-02.spec.ts` (6), `S44-screens.spec.ts` (on demand, `SCREENS=`),
  `fixtures.ts` (`addNewestDemoData`), `helpers.ts`; in `tests/catalog-responsibility.test.ts` the view's placeholders,
  sources and kinds (2). The steward "Ewa Zielinska (ERP)" does not fold to the demo's "Ewa Zielińska (ERP, outside
  InfoLabs)", so it is saved as a **new name**, as typed; S44-01 then shows the folding with "ewa  zielinska (erp, outside
  infolabs)" and "lukasz", which take the used spellings.
- **Changed:** `e2e/slice-42/S42-02.spec.ts`'s first test: the Catalog box was asserted to be the drawer's last section;
  now Responsibility follows it, so the test asserts the box right after Context.

### Checks

`npm run lint`, `npm run typecheck`, `npm test` (2,959 tests) pass. As single files on the local e2e server, nothing else
running: `e2e/slice-44/S44-01.spec.ts` and `S44-02.spec.ts` (14 passed); `e2e/slice-42/S42-01` to `S42-05`,
`e2e/slice-41/S41-03`, `S41-05`, `e2e/slice-39/S39-04`, `S39-05` (56 passed).

## Step 4: catalog editors on the screen (2 December 2026)

Łukasz's two changes to step 3 (2 December 2026, (a) for both) are in this step: the hint's second sentence under the
people fields ("Both are optional. Left empty, the item follows its {entity, table or system}; set here, it keeps its
own.", or "Both are optional." without a parent; `RESP_TEXTS.optional`, `ResponsibilityView.parentKind`), and the
Owner and Data steward fields stop at 80 characters while typing (`maxLength`); the server's refusal stays.

### What was built

- **The extension point** `ORGANIZATION_SETTINGS` (`src/compose/organization-settings.ts`, `shownSettings`) and its
  client part `ORGANIZATION_SETTINGS_SECTIONS` (`src/compose/organization-settings-ui.tsx`); CLAUDE.md lists it.
  `ShellData.organizationSettings` (`src/app/_lib/shell.ts`): the sections the person sees (owners and admins of the
  organization, by `organization_member.role`, while it holds the `infocatalog` licence).
- **The menu** (`top-bar.tsx`): "Organization settings…" with the organization's name, after the organizations and before
  "New organization…"; `?settings=organization` on a workspace page opens the dialog once and leaves the address.
- **The dialog** (`src/app/_components/organization-settings.tsx`): "Organization settings: {organization}", every shown
  section, Cancel and Save; a refusal in the dialog (it stays open); "Nothing to change." when no section changed; the
  toast "Saved the organization settings of {organization}.".
- **InfoCatalog's section** (`src/modules/infocatalog/app/editors.tsx`, `CatalogEditorsSection`): "Catalog editors", the
  sentence (R1 a) and "Everyone in the organization reads the catalog.", the members by name (`localeCompare`, so
  "Łukasz" before "Piotr"), a `Check` each. Its actions (`src/app/catalog/actions.ts`): `catalogEditorsSettingsAction`
  (owners and admins of a licensed, unlocked organization), `saveCatalogEditorsAction` (`setCatalogEditors` through
  `runCommand`), `catalogEditorsListAction`; their readers `catalogEditorsSettings` and `catalogEditorsList`
  (`src/compose/catalog.ts`). The view types are InfoCatalog's (`domain/editors.ts`).
- **InfoCatalog's header** (`catalog-page.tsx`, `CatalogEditorsButton`): "Catalog editors" ("editors" below 600 px)
  opens the list read only for everyone who reads the catalog: the sentence, the editors' names or "No catalog editors
  yet.", the hint; owners and admins also "Change in organization settings", a link to their first live, not archived
  workspace of the organization with `?settings=organization`.

### Tests added or changed

- **Added:** `e2e/slice-44/S44-03.spec.ts` (5: the menu item for an owner and not for a member, a guest or without the
  licence; the grant, its toast and its change event in the page's workspace, then Anna writing without a role; the right
  taken from Piotr while his dialog is open, his save refused; the read-only list as Anna and as Łukasz with "Change in
  organization settings" opening the dialog; a stale save from a second page); in `tests/catalog-editors.test.ts`
  `shownSettings` (1); `S44-screens.spec.ts` gains the menu, the dialog and the list.
- **Changed:** `e2e/slice-44/S44-01.spec.ts` (step 3's 81-character case: the field now holds 80; a request with 81 is
  refused by the save's unit test "refuses a name over 80 characters", `tests/catalog-entry.test.ts`; the hint's second
  sentence); `S44-02.spec.ts` (the hint's second sentence on a table). No earlier slice's spec changed: the specs that
  count the organization menu's organizations (S8-01, S29-05) count `menu-item-organization`, and run without the licence.

### Checks

`npm run lint`, `npm run typecheck`, `npm test` (2,960 tests) pass. As single files on the local e2e server, nothing else
running: `e2e/slice-44/S44-01`, `S44-02`, `S44-03`, `e2e/slice-00/S0-02`, `e2e/slice-08/S8-01`, `S8-06`, `S8-07`,
`e2e/slice-38/S38-02`, `S38-06`, `e2e/slice-39/S39-01`, `S39-01-room`, `S39-03`, `e2e/slice-41/S41-01`,
`e2e/slice-42/S42-02`: 62 passed.

## Step 5: search, facet, condition, results and Markdown (2 December 2026)

### What was built

- **Each item's people:** `CatalogItem.people` (`{ owner, steward }`, the effective texts; absent for a kind without
  Responsibility), given in `workspaceCatalogItems` by the inheritance function (`withResponsibility`,
  `src/compose/catalog.ts`), one index per workspace, from the same read (step 1's Q4). The facet, the condition and the
  results read it.
- **Search:** the owner and steward set on the item itself join `fields.other` (`withEntries`, `entry-items.ts`), the
  last tier, folded as the rest; inherited names are not searched.
- **The facet** "Owner or steward" after System (`facets.ts`: `FacetKey` `owner`, token `owner:{folded name}` as System's,
  the label the first spelling); counts as the other facets; several values: any. The query line: `owner or steward =
  "Finance team"` (`QUERY_FACET`).
- **The condition** layer `people` ("Owner or steward") with the field `role` and the fixed values `owner` ("Owner") and
  `steward` ("Data steward"); an item's layer rows are its effective roles; null for a kind without Responsibility, so it
  drops out under "has" and "has no" alike. Chips and the query line: "Has owner", "Has no owner", "Has no steward", "Has
  no owner or steward" (`peopleWords`). Tokens `c=no.people.role:owner`, `c=no.people`. The dialog's fixed values come
  from the domain (`conditionOptionsFor`); its hint for the layer says the name counts "set on the item or inherited
  from its parent".
- **Results:** `CatalogRowView.owner`; Details shows "Owner: {name}" after the tags (`text-result-owner`).
- **Markdown:** "## Responsibility" between "## Impact" and "## Catalog" for the kinds with Responsibility and a mapping
  (`responsibilityLines`, `exports.ts`; `ItemExportInput.responsibility`): "- **Owner:** {text} ({where})", where "set
  here", "inherited from {source}", "from {attribute}, the mapping's target", "from InfoMapper"; "Not set" when empty;
  escaped as other text. The results' and the table's exports are unchanged.

### Tests added or changed

- **Added:** `e2e/slice-44/S44-04.spec.ts` (4: a name set on CRM finds CRM, not its tables and columns, folded; the facet
  counts Sales Order, its attributes and mappings under "Finance team", the kind tabs' counts, the query line, the
  address and a reload; "has no owner", "has no steward" and "has no owner or steward" with their chips, the query line
  and a reload; the Details' owner, own and inherited); `S44-05.spec.ts` (3: CRM's and a column's Markdown, a mapping's,
  a requirement's and "Not set", none for a concept); in `tests/catalog-responsibility.test.ts` 4 unit tests (the items'
  people and the searched fields, the facet's values and counts, the condition, its words and the query line, the
  Markdown's lines and escaping).
- **Changed, with the reason:**
  - `tests/catalog-facets.test.ts`: slice 40 used `owner:anna` as a token of a facet that did not exist; "Owner or
    steward" is one now, so the line reads it (`owner:anna nowak`) and an unknown facet is `tag:core`.
  - `e2e/slice-40/S40-03.spec.ts`: the facet chips were four; "Owner or steward" is the fifth, after System.
  - `e2e/slice-41/S41-03.spec.ts`: it asserted that an item's Markdown had no "## Responsibility" yet; it now asserts the
    section between Impact and Catalog ("Not set" twice on that seed).
  - S40-04 (conditions), S41-04 (the results' and table's exports) and S42-05 (Markdown's Catalog) pass unchanged.

### Checks

`npm run lint`, `npm run typecheck`, `npm test` (2,964 tests) pass. As single files on the local e2e server, nothing else
running: `e2e/slice-44/S44-01` to `S44-05`, `e2e/slice-40/S40-01` to `S40-04`, `e2e/slice-41/S41-03`, `S41-04`,
`e2e/slice-42/S42-05`, `e2e/slice-39/S39-03`, `e2e/slice-43/S43-04`: 72 passed after the two changes above (S40-03 and
S41-03 run again: 10 passed).

## Step 6: the after checks (2 December 2026)

### `npm run ui:check`

`npm run ui:check -- --label slice-44 --only catalog-resp,org-,catalog-editors,catalog-facet-owner,catalog-conditions-people,catalog-results-owner`
(`.data/ui-check/slice-44-20261202-2231/`), 12 new screens at 1,280, 1,440 and 1,920 px light and dark and 390 px
light (84 views): the drawer's Responsibility set here (Customer.segment_code with an 80-character owner in Polish
letters and a steward from outside InfoLabs, added to the check's own rich entry), inherited (a CRM column), a mapping, a
requirement; the entry dialog opened by "Set owner and steward" on a table (both hint sentences) and on the long-named
item; the organization menu with "Organization settings…"; the settings dialog; InfoCatalog's editors list; the facet
"Owner or steward" open with a value ticked; two people conditions with the query line; results with "Owner: …".

- **0 overlaps, 0 text out of its control, 0 words run together, 0 past the edge, 0 cut text, no page wider than the
  screen** in every view.
- **"Under 24 px": 3 in the settings dialog and 4 in the facet's pop-over, all spaced** (the report's "(0)": none fails
  WCAG 2.5.8): the 13 px native check boxes inside `Check`'s 24 px rows, as slice 40's facet values. Not a finding.
- **Fixed:** the two dialog screens first timed out in the check script itself: it waited for the people's `<datalist>`
  to be visible, which a `<datalist>` never is; it now waits for it attached (`scripts/ui-check.ts`). Run again
  (`slice-44-dialog-20261202-2243`): 0 in every column. No application change came out of the check.

### The bench

`npx tsx scripts/bench-catalog.ts` with `BENCH_PG` on a Postgres 18.3 cluster on 127.0.0.1 (initdb in the scratchpad,
stopped after; never `infomapper-dev`), medians of 9 after a warm-up, nothing else running. Slice 42's entries (a
third of the entities, attributes, source tables, source columns and mappings) and now owners and stewards set mostly on
parents (every source system an owner and a steward; every second entity and table entry an owner, every third a
steward; one attribute or column entry in ten an owner of its own; 40 names): at KB's size 5,421 items with
Responsibility, 3,457 with an owner, 3,260 with a steward; at four times 21,303, 13,844 and 13,188 (most inherited). The
comparison is slice 42's step 6 (the same bench with entries, no people). Reference figures, no bar.

| What | KB's size, Postgres: slice 42 → 44 | Four times, Postgres: slice 42 → 44 | Four times, local adapter: slice 42 → 44 |
| --- | --- | --- | --- |
| `catalog.read` | 108.5 → 109.6 ms | 382.4 → 377.2 ms | 71.5 → 72.4 ms |
| The index (items with entries and people) | 37.0 → 62.1 ms | 126.5 → 187.3 ms | 115.4 → 187.7 ms |
| A plain search, "customer" | 150.0 → 160.5 ms | 588.8 → 571.1 ms | 240.8 → 289.3 ms |
| A plain search, "a" | 150.5 → 159.3 ms | 565.7 → 571.6 ms | 270.7 → 282.7 ms |
| Filtered: "a", the filters open, none ticked | 224.1 → 244.4 ms | 869.5 → **890.3 ms** (slowest 1,006 ms) | 563.0 → 608.6 ms |
| "a", Owner or steward = Finance team | – → 271.7 ms | – → 880.0 ms (slowest 972 ms) | – → 579.8 ms |
| "a", has no owner | – → 270.2 ms | – → 859.7 ms (slowest 982 ms) | – → 543.6 ms |
| The drawer, Customer | 18.5 → 19.9 ms | 23.5 → 19.0 ms | 12.3 → 11.8 ms |
| The drawer, the entity with 200 attributes | 70.0 → 81.9 ms | 71.6 → 78.6 ms | 25.1 → 30.5 ms |
| The organization's suggestions (was the tags' read) | 23.0 → 25.7 ms | 90.4 → 86.1 ms | 0.9 → 1.5 ms |

**Reading them:**
- **The people cost the index, not the read:** every item's owner and steward are computed in `workspaceCatalogItems`
  (one responsibility index per workspace), +25 ms at KB's size and +61 ms at four times on Postgres. Step 1's
  estimate (4 and 18 ms for the function alone) was the function; the rest is the items copied with their people. The
  facet and the condition add nothing measurable on top of an open filter (880 and 860 against 890 ms).
- **The margin at four times KB's size on Postgres:** the filtered search's median is 890 ms, **110 ms under 1 s (11 %)**,
  and its slowest round of nine took 1,006 ms, over 1 s. With the facet ticked 880 ms (slowest 972), with "has no owner"
  860 ms (slowest 982). Slice 42's margin there was 130 ms. At KB's real size the filtered search is 244 ms (756 ms of
  margin). The preview adds the network and Vercel's function to these server-side numbers (S42-05's bars are judged
  there).
- No optimisation was made (CLAUDE.md: report, do not optimise on my own). If the preview misses the bar at four times,
  the first places are the index (the people and the entries' folding, built on every search) and reading only the
  workspaces in scope.

### The full run

Required here (the steps since step 2 changed the shared organization lock, the store's reads and the shell).
[Run 46974990085](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46974990085) on
`aa364f97be8cc943f2e30eb6661950756c1fbb18` (from `dev`'s head `00f77b1`, nothing newer on `dev`): **1,086 passed, 1
failed, 0 flaky, 16 skipped, 0 expected failures**; 25 min from start to the merged report (22 min 22 s of tests). The
heap peak is the dev server's (`child`).

| Part | Time | Heap peak |
| --- | --- | --- |
| 1 | 13:02 | 1,176 MB |
| 2 | 11:48 | 1,591 MB |
| 3 | 14:10 | 1,376 MB |
| 4 | 12:20 | 1,367 MB |
| 5 | 7:54 | 1,357 MB |
| 6 | 6:33 | 1,158 MB |
| 7 | 6:33 | 1,568 MB |
| 8 | 7:48 | 1,212 MB |
| 9 | 7:37 | **1,616 MB** |
| 10 | 9:33 | 1,118 MB |
| 11 | 4:43 | 1,288 MB |
| 12 | 9:32 | 1,452 MB |

The highest peak is part 9's 1,616 MB, under 1,900 MB (step 2's 1,868 MB was the spread): no recut.

**The failure:** `e2e/slice-12b/S12B-04.spec.ts` (part 6): after a card moved on the canvas, the project home's Undo
stayed disabled. **The single-file check** ([run 46979408497](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46979408497),
3 rounds on the same commit): 3 passed. **Its cause:** slice 12a's `moveCardUp` (`e2e/slice-12a/helpers.ts:29-38`)
waits for the card's new y in the e2e data file, then the spec opens the project home; the local adapter writes the
file before it records the undo step in memory (`applyOnce`, `src/data/local/store.ts`: `writeDb`, then
`histories.set`), so a page rendered in between has no step to undo (CLAUDE.md: "a stored row alone does not mean the
save is no longer on its way"). Not this slice's code, and the local adapter is shared infrastructure: proposed as a
`fix/` branch of its own (the helper waits until the page has no save on its way, `window.__imSavesOnTheWay`, before it
returns), not fixed here.

### The migration, ready for step 7

On the same local cluster (database `migrate44`, `INFOMAPPER_MIGRATION_URL` set in the environment): `pg:migrate`
applied every migration; the database was then set back to `dev`'s state (`catalog_editor` dropped, the two columns
dropped, the never-empty check as slice 42 wrote it, the row removed from `supabase_migrations.schema_migrations`), and
the dry run said:

```
Target: 127.0.0.1/migrate44
28 applied before, 1 to apply (dry run: nothing is applied).
  would apply 20261203120000_infocatalog_responsibility.sql
```

`pg:migrate` then applied it; `schema:check -- --existing`: "The schema matches the domain: 49 tables, 660 columns (not
in the domain yet: none); Row Level Security on every table." Nothing ran against `infomapper-dev`.

**Łukasz's commands, from the slice branch, one at a time** (in the repository, after `git switch
slice/44-infocatalog-responsibility-and-editors` and `git pull`):

1. `npm run pg:backup`: KB's rows into `.data/backups/pg/kb-<time>.json`. It says the table `catalog_editor` is not in
   the database yet and is left out, and prints the rows per table: keep that list.
2. `npm run pg:migrate -- --dry-run`: "28 applied before, 1 to apply (dry run: nothing is applied)." and only
   `would apply 20261203120000_infocatalog_responsibility.sql`. Stop if it lists anything else.
3. `npm run pg:migrate`: "Applied 20261203120000_infocatalog_responsibility.sql".
4. `npm run pg:backup`: a second file; every table's count as in step 1, and `catalog_editor 0` added.
5. Compare the two lists: KB unchanged in every table, `catalog_editor` new and empty. Then `npm run schema:check --
   --existing` (it only reads): 49 tables, 660 columns, RLS on every table.

### Checks

`npm run lint`, `npm run typecheck`: clean. `scripts/ui-check.ts` and `scripts/bench-catalog.ts` changed (the screens,
the bench's people); no application code changed in this step.

## Bringing the branch up to date with `dev` (5 December 2026)

Slice 46 was merged into `dev` meanwhile (`015ebac`, tag `slice-46`, D-97). `origin/dev` was merged into the slice
branch (a merge commit, `74cccdb`), in a worktree of its own (`../infomapper-s44`): the shared checkout was on
`slice/47-navigation-to-the-canvas` with another piece of work's untracked files, so it was left as it was.

**Conflicts:** one, in `CLAUDE.md`'s list of extension points: slice 44's "Organization settings" and slice 46's "KB small
items" were added at the same place; both kept, in slice order. `docs/decisions.md`, `ideas.md`, `known-limitations.md`
and `inventory-prototype-vs-app.md` merged without a conflict (slice 44 has not written its decisions yet: D-96 comes at
the closing, after D-97). No code conflict; `scripts/ui-check.ts` merged by itself (slice 44 calls `addNewestDemoData`,
slice 46's fixtures keep `addLatestDemoData`, which slice 44 left as it was).

**Checks on the merge:** `npm run lint`, `npm run typecheck`, `npm test` (253 files, 2,988 tests, 18 skipped) pass;
`e2e/slice-44/` and `e2e/slice-46/` as single files: 45 passed.

**The full run,** [run 47566290928](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47566290928) on
`74cccdb4496b263bf529ae9edb9e75b687d147f3` (which contains `dev`'s head `015ebac`): **1,106 passed, 0 failed, 0 flaky,
16 skipped, 0 expected failures**; 16 min 17 s from start to the merged report. S12B-04 (step 6's flake) passed.

| Part | Time | Heap peak |
| --- | --- | --- |
| 1 | 11:52 | 1,238 MB |
| 2 | 10:24 | **1,771 MB** |
| 3 | 13:09 | 1,301 MB |
| 4 | 10:57 | 1,301 MB |
| 5 | 6:35 | 1,518 MB |
| 6 | 5:40 | 1,517 MB |
| 7 | 9:54 | 1,048 MB |
| 8 | 7:10 | 1,444 MB |
| 9 | 8:05 | 1,672 MB |
| 10 | 8:22 | 1,221 MB |
| 11 | 4:57 | 1,311 MB |
| 12 | 11:09 | 1,264 MB |

The highest peak is part 2's 1,771 MB, under 1,900 MB: no recut.

### Can `dev` (slice 46, deployed) run on `infomapper-dev` after slice 44's migration?

Read from `dev`'s code (`origin/dev`, `src/data/postgres/`):

- **Reads: yes.** Every table is read with `select *` (`readTable`; only `baseline` names its columns), so `catalog_entry`'s
  rows simply carry the two new columns, which `dev`'s code passes along and never shows. `catalog_editor` is a table
  `dev`'s store does not know; nothing of `dev` reads it, and the insert order (`insertOrder`) visits only the store's
  tables.
- **Writes: yes on a fresh server, with one catch on a server that was already running.** A write checks every field of
  its rows against the database's columns, read **once per connection pool and cached** (`tableColumns`, `knownColumns`:
  "Fields no column holds, nothing was written"). A row `dev` read after the migration carries `owner_text` and
  `steward_text`; when such a row is written back (changing a catalog entry; deleting an item that has an entry, whose
  cascade writes the entry; an undo of either) by a server whose pool cached the columns **before** the migration, the
  write is refused ("Something went wrong. Nothing was saved."). A new entry is not affected (`dev`'s new row has no such
  field; the database fills null), nor is any other table. On Vercel a warm instance keeps its pool; a laptop's
  `dev:pg` keeps it until it is restarted.
- **The order:** run the migration, then merge slice 44 promptly; the merge deploys `dev` again, and every new instance
  reads the columns afresh. Between the two, avoid editing catalog entries and deleting items that have one on the
  preview, or redeploy `dev` on Vercel right after the migration; restart a running `dev:pg`. Nothing is written wrongly
  in the meantime: such a write is refused whole.

## Step 8: the closing (5 December 2026)

The docs: D-96 and AD-45 with their notes, and notes on D-91, D-93, D-94, AD-05, AD-33, AD-38 and AD-44
(`docs/decisions.md`; D-96 in the InfoCatalog group after D-95, AD-45 after AD-44); `data-model-v2.md`
(`catalog_entry`'s two columns and its check, the table `catalog_editor`); CLAUDE.md (the slice in "What this is", the
extension points' "Responsibility and catalog editors", the reads, slice 44's fixtures and helpers); `known-limitations.md`
(a server started before a migration, the browser's suggestions, a departed editor's row, the editors' change events, the
search's cost); `ideas.md` ("Left by slice 44"); `inventory-prototype-vs-app.md` (the slice's deliberate differences).
The decision rounds A3.3 to A8 the PRD names are Łukasz's own notes outside the repository: D-96 names them, nothing
else changes for them.

The full run of the code is [run 47566290928](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47566290928)
on `74cccdb`; the closing changes only Markdown files in `docs/` and the repository root (`git diff --stat
74cccdb..HEAD`), so it stands (CLAUDE.md, "Test runs").

### The manual acceptance on `dev`'s preview (Łukasz, after the migration and the merge)

**Before:** the five migration commands of step 6 from the slice branch (`pg:backup`, `pg:migrate -- --dry-run`,
`pg:migrate`, `pg:backup`, `schema:check -- --existing`), then the merge, which deploys `dev` (fresh servers: AD-38's
note). On `dev`'s preview, with the demo accounts only. `pg:seed` writes no catalog entries and no catalog editors, so
the demo there starts without owners, stewards or editors: the steps make them. InfoMate holds the InfoCatalog licence
on `infomapper-dev` (slice 39); Retail Co does not.

**As Łukasz (Owner of InfoMate and of "Retail Co – DWH"):**
1. InfoCatalog, search "CRM", open the source system CRM: the section **Responsibility · a person or a group** after
   the Catalog box, Owner and Data steward "Not set", and **Set owner and steward**.
2. Click it: the catalog entry's dialog opens at the **Owner** field (focused); the placeholder "A person or a group";
   under the fields the hint ending "Both are optional." (CRM has no parent).
3. Owner: type "Finance team", Data steward: "Ewa Zielińska (ERP)"; Save. The section: "Finance team · set here",
   "Ewa Zielińska (ERP) · set here". The toast "Catalog entry saved.".
4. Open the system again, "Set owner and steward", Owner: type "FINANCE TEAM" (another letter case): the browser
   suggests "Finance team"; save without picking it: the drawer shows "Finance team" as first written. Type "ewa
   zielinska (erp)" in Data steward and save: it shows "Ewa Zielińska (ERP)" (accents and letter case).
5. Open a table of CRM (e.g. customers): Owner "Finance team" and Data steward "Ewa Zielińska (ERP)", each "inherited from
   **CRM**"; click "CRM": the drawer opens CRM; "← Back" returns to the table.
6. In the table's dialog the placeholders say "Empty: inherit from CRM (Finance team)" and "Empty: inherit from CRM (Ewa
   Zielińska (ERP))", and the hint ends "Left empty, the item follows its system; set here, it keeps its own.". Set the
   table's own Data steward "Data office"; save: "Data office · set here", the Owner still inherited.
7. Open a column of that table: Owner "inherited from CRM", Data steward "Data office, inherited from customers" (the
   nearest parent); its dialog's Owner placeholder "Empty: inherit from customers (Finance team, set on CRM)".
8. Clear the table's Data steward (empty field, Save): the table and its column show "Ewa Zielińska (ERP), inherited from
   CRM" again.
9. Open the entity Sales Order, set its Owner "Sales controlling"; open one of its attributes: Owner "Sales controlling,
   inherited from Sales Order", Data steward "Not set".
10. Open a mapping onto that attribute: Responsibility "· the target attribute's", Owner "Sales controlling, from
    Sales Order.{attribute}, the mapping's target"; no "Set owner and steward"; "Edit catalog entry" (or "Write…") opens
    the dialog with the line "A mapping has no owner or steward of its own: it shows its target attribute's." and no
    people fields.
11. Open the requirement REQ-101: Owner "Head of CRM, from InfoMapper (the requirement's owner)"; "Set owner and
    steward" opens the dialog at the Data steward (the Owner read only, "Kept in InfoMapper, on the requirement."); set
    the steward "Anna Nowak"; save: "Anna Nowak · set here".
12. A concept, a relationship, a classification: no Responsibility section.
13. A long name: in a dialog type more than 80 characters with Polish letters into Owner: the field stops at 80; save:
    the drawer shows the 80 characters.
14. The facet: Filters, **Owner or steward**: "Finance team", "Ewa Zielińska (ERP)", "Sales controlling", "Anna Nowak"…
    with counts that include the inherited items (CRM, its tables and columns under "Finance team"); tick "Finance team":
    the query line `owner or steward = "Finance team"`; reload: kept.
15. The condition: "+ Condition", Has no, layer "Owner or steward", where "Role is… Owner": the chip "Has no owner", the
    query line "has no owner"; CRM and its tables are gone from the results; reload: kept.
16. Search "Finance team": CRM (and Sales Order's, if typed there) is found; its tables and columns are not (they only
    inherit it). The results' Details show "Owner: Finance team" under a CRM table.
17. Markdown of CRM, of a CRM column, of the mapping and of REQ-101: "## Responsibility" between "## Impact" and "##
    Catalog", e.g. "- **Owner:** Finance team (inherited from CRM)".
18. InfoMapper, the organization menu (InfoMate): **Organization settings…** with "InfoMate" beside it. The dialog
    "Organization settings: InfoMate", the section "Catalog editors" with the sentence and InfoMate's members (Anna
    Nowak, Łukasz, Piotr Wiśniewski), no one ticked. Tick **Piotr Wiśniewski**, Save: the toast "Saved the organization
    settings of InfoMate.".
19. InfoCatalog's header **Catalog editors**: "Catalog editors in InfoMate", "Piotr Wiśniewski", the hint, and **Change in
    organization settings**, which opens InfoMapper with the dialog.
20. The organization menu of Retail Co (no InfoCatalog licence): no "Organization settings…".

**As Piotr Wiśniewski (a Reviewer in "Retail Co – DWH", now a catalog editor):**
21. Open an entity of "Retail Co – DWH" in InfoCatalog: **Set owner and steward** and **Write a catalog entry** are there;
    set an Owner; save: shown "set here".
22. "Bank X – Risk DWH" (archived; switch on in the demo if it shows in the catalog): no button.
23. InfoCatalog's **Catalog editors** shows the list without "Change in organization settings".

**As Anna Nowak (a Modeler, no editor):** 24. The list read only; in "Retail Co – DWH" she writes as a Modeler anyway.

**As Kasia Zielińska (a guest in InfoMate):** 25. No InfoCatalog ("not found" at `/catalog`), no "Organization
settings…" in InfoMate's menu.

**As Łukasz, to finish:** 26. Organization settings: untick Piotr, Save; as Piotr the buttons are gone (a reload). 27. The
entries set in these steps may stay (they are the demo's) or be emptied; nothing else to undo.
