# Slice 44 – InfoCatalog: responsibility and catalog editors

Status: **proposed** (2 December 2026). The second slice of InfoCatalog 2 (slice 42: the catalog entry, D-94, AD-44;
slice 43 in between: a concept's definition, D-95). **Full path** (CLAUDE.md, "The slice cycle", 2): the module's second
table, an organization-level right and its first organization-level write, a new extension point into InfoMapper's
organization menu. **One migration.** Branch `slice/44-infocatalog-responsibility-and-editors`, from `dev` (`00f77b1` or
later). PRD file: `docs/prd/slice-44-infocatalog-responsibility-and-editors.md`; step 1 writes
`docs/prd/slice-44-acceptance.md`. Test regime: CLAUDE.md, "Testing" (twelve parts; report the highest heap peak). The
slice number is an assumption (step 1 confirms it).

**Two files in Łukasz's Downloads folder** (The slice cycle, 3): this PRD and the prototype
`infomapper-infocatalog-prototype.html` (SHA-256s given in the prompt). **The prototype changes:** iteration 11 (accepted by
Łukasz on 2 December 2026) replaces the repository's `docs/prototype/infomapper-prototype-with-sources.html`
(`38bc53aa…86f1` → `89096a7cf922daf579b2489a9c333d6652b0ae63c2243c29036ed59a0275442c`; the repository keeps its own file
name). This slice takes from its `PLAT` block: responsibility (`parentOf`, `RESP_K`, `inherited`, `resp`, `respPick` as
iteration 11's text field with `pf-people`, `respHtml`), the people suggestions (`usedPeople`, `peopleSugg`, `spelled`),
the catalog editors (`orgAdmin`, `EDTXT`, `editorsView`, `editorsDlg`, the organization menu's `data-orgset`), the facet
"Owner or steward" and the condition's owner or steward layer, Markdown's Responsibility lines (`objMd`), the seeds
`up9`'s CRM people and `up11`; the CSS `pf-resp`, `pf-who`, `pf-from`, `pf-eds`, `pf-edlist`. Only the parts named here.

Written from rounds A7 and A8 (`claude/infocatalog-decision-rounds.md`), the criteria agreed with Łukasz on 2 December
2026 (`claude/infocatalog-2-criteria.md`, S44-01 to S44-07; neither in the repository, so this PRD quotes what it needs),
slice 42's PRD, acceptance doc, D-94 and AD-44, and lookups in the code on `dev` at `00f77b1` (marked "fact, `00f77b1`").
Facts and assumptions are marked; every assumption is checked in step 1.

## 1. Why

Slice 42 lets the catalog describe an item; it cannot yet say **who answers for it**. A3's third question ("who answers
for it and can I trust it") needs an owner and a data steward, set once on a source system or an entity and inherited
by what is under it. And a business data steward must be able to write catalog content without a modelling role:
the catalog editor (A4.1), granted per organization.

Decisions taken before this PRD (Łukasz, 26 November – 2 December 2026):
- **A3.3, A7.2:** owner and steward inherited in two chains: source system → table → column, entity → attribute; the
  detail says where a value comes from; a mapping shows its target attribute's; a requirement's owner stays the model's
  (A3.4), its steward is set directly.
- **A4.1, A7.3:** "Catalog editor", a right at the organization's level, granted by its owners and admins in the
  organization's settings; InfoCatalog shows the list read only.
- **A8 (2 December):** owner and steward are **optional free text**, a person or a group, inside or outside InfoLabs
  ("Finance team"); suggestions while typing from the organization's members and the names already used; another letter
  case takes the used spelling; no contacts list, no accounts, no rights for a name. A person is a member of an
  organization only through a role in one of its workspaces (fact, slice 33's P7): a catalog editor is a member;
  members without a workspace role are a later idea.
- **AD-44's C5 (a):** the owner and steward columns come in this slice's migration.

## 2. What to build

### Owner and steward (S44-01)

Fact, `00f77b1`: `catalog_entry` (migration `20261202120000_infocatalog_entries.sql`) has description, examples and tags
and a check that an entry is never empty; `saveCatalogEntry` is pure (`src/modules/infocatalog/domain/entry.ts`), run by
`saveCatalogEntryAction` through `runCommand`; the drawer's box is `src/modules/infocatalog/app/entry-box.tsx`, built on
the server (`entry-view.ts`, `catalogBoxView`); the tags' list comes from `catalog.organizationTags`.

- **Two columns** on `catalog_entry`: `owner_text` and `steward_text` (*assumption: the names*), nullable text, 1–80
  characters, no surrounding blanks, inner runs of spaces folded to one; the "never empty" check counts them, so an
  entry with only an owner or a steward is valid.
- **Kinds:** a source system, table and column, an entity, an attribute: both; a requirement: the steward only (its
  owner is `requirement.owner_name`, shown "from InfoMapper"); InfoCube's kinds through the entry they use (C1 a). A
  mapping, a relationship, a concept, a classification, a stereotype: none of their own; the save refuses them there.
- **The dialog** (slice 42's, one more row): "Owner" and "Data steward", text fields with suggestions while typing; the
  empty field's placeholder says what it would inherit (S44-02); a requirement's owner shown read only, "Kept in
  InfoMapper, on the requirement."; for a mapping the line "A mapping has no owner or steward of its own: it shows its
  target attribute's." The hint: "Optional: a person or a group, inside or outside InfoLabs, e.g. “Finance team”. Names
  already used in {organization} are suggested."
- **Suggestions** (*assumption, Q2*): one port read beside `organizationTags`, the organization's members' names (not
  guests) and the distinct owner and steward texts of its live entries, names only, for a writer of the item's workspace
  (as the tags, including workspaces the writer does not find: the same rights note as AD-44). On save a text that
  matches a suggestion in another letter case takes the suggestion's spelling (the tags' rule).
- **The drawer:** a section **"Responsibility"** after the Catalog box: Owner and Data steward, each the effective text
  and where it comes from (S44-02) or "Not set"; for a writer (`catalogWritable`) "Set owner and steward" opening the
  same dialog; read only otherwise and in the details window (AD-43). Slice 42's "Write a catalog entry" / "Edit
  catalog entry" stays for the description, examples and tags (*assumption:* one dialog with every field; the two buttons
  open it at different places; step 1 may propose one button, Q3).
- **The owner proposal** of InfoCatalog 3 will take the same free text (nothing built now).

### Inheritance (S44-02)

- **Computed on read** (Claude's call), never copied: a pure function in InfoCatalog's domain (*assumption:*
  `src/modules/infocatalog/domain/responsibility.ts`) takes the item, its parents' entries and the model's links (a
  column's table, a table's system, an attribute's entity; a mapping's target attribute; InfoCube's entity or attribute)
  and returns per role `{ text, from: "here" | "parent" | "model" | "target", source }`, the nearest parent holding a
  value, each role on its own. A requirement's steward is never inherited.
- **Shown:** "set here"; "inherited from {source}" as a link opening the source in the drawer; "from InfoMapper (the
  requirement's owner)"; "from {attribute}, the mapping's target". The dialog's placeholder: "Empty: inherit from
  {parent} ({text})", "…, set on {source}" when it comes from further up, "Empty: inherit from {parent} (not set)", or
  "A person or a group" without a parent.
- *Where it runs (Q4):* the entries arrive with the catalog's read (AD-44); the function needs the parents' entries of
  the same workspace: step 1 says whether the read already holds them (it reads the workspace's entries) and whether a
  child's inherited value can be computed for every item in a search without a second round trip (the facet counts
  inherited values).

### Catalog editors (S44-03)

Fact, `00f77b1`: `organization_member.role` is `owner`, `admin` or `member` (`ORGANIZATION_ROLES`,
`src/domain/types.ts:12`); InfoMapper's organization menu is in `src/app/_components/top-bar.tsx` (the switcher,
L161-174: switch and "New organization"); there is no organization settings screen; organization-level writes exist for
creating an organization (`src/domain/commands/organization.ts`); `catalogWritable` (`src/domain/permissions.ts:258`)
answers from `catalogReadable`'s `writable` per workspace; modules join the workspace settings through
`src/compose/settings.tsx` (InfoCatalog's `settings-box.tsx`).

- **A table** `catalog_editor` (*assumption: the name*), InfoCatalog's own: the usual columns, `organization_id`,
  `user_id` (foreign keys to InfoMapper's `organization` and `app_user`), who granted it and when, `deleted_at`; one live
  row per organization and person. In the table registry, baseline flag "out" (it is no workspace content). Undo:
  *assumption:* none (an organization setting, not a model change; as `ownSteps: false` or outside undo: Q5).
- **The rights:** `catalogWritable` adds a third input, the organization's catalog editors: a member of the
  organization (an `organization_member` row, not a guest) who is a catalog editor may write catalog content in every
  live, not archived workspace of the organization that they find in the catalog (S39-02), whatever their role there.
  A person who is no longer a member is no editor (the row may stay; the function ignores it). Unit tests: every
  combination of workspace role, editor, guest, archived, switch, licence.
- **"Organization settings…"** in InfoMapper's organization menu, for the organization's owners and admins (their
  `organization_member.role`), **only while the organization holds the InfoCatalog licence** (S44-06: the screen holds
  only catalog editors for now). *Assumption (Q6):* a dialog from the shared Dialog component (the prototype's), title
  "Organization settings: {organization}", one section "Catalog editors": the sentence "Catalog editors write catalog
  content (descriptions, examples, tags, owners and stewards) in every workspace of {organization} and decide owner
  proposals, without a role in the workspace. The Owners, Admins and Modelers of a workspace do it there anyway.
  Everyone in the organization reads the catalog."; the organization's members (not guests), sorted by name, each with a
  check box; Cancel and Save; the toast "Saved the organization settings of {organization}.". It enters InfoMapper
  through **a named extension point** (*assumption:* an "organization settings" contribution in `src/compose/`, as the
  workspace settings' boxes; CLAUDE.md's list gets it).
- **The write:** an organization-level command (*assumption:* `setCatalogEditors` in InfoCatalog's domain, run through
  `runCommand` or the organization commands' path, Q5): the actor's organization role read again in the write, the
  licence checked, a change event with the actor (where an organization-level change event lives: Q5).
- **InfoCatalog's header:** "Catalog editors" (already the prototype's button) opens the list read only for everyone:
  the sentence, the editors' names (or "No catalog editors yet."), the hint "Granted by the organization's owners and
  admins in InfoMapper: the organization menu, Organization settings."; for owners and admins also "Change in
  organization settings", which opens InfoMapper on the organization with the dialog. On 390 px the button reads
  "editors" (the prototype's `hide-s`).

### Searched and filtered by people (S44-04)

Fact, `00f77b1`: slice 40's facets are in `src/modules/infocatalog/domain/facets.ts` (Classification, Status, System,
Gaps), conditions in `conditions.ts`, both in the address (`address.ts`) and the query line; slice 42 added the entry's
description and tags as searched fields on the last tier (`withEntries`).

- **Search:** the owner and steward texts **set on the item itself** join the searched fields on the last tier
  (inherited values are not searched).
- **The facet "Owner or steward"** after System: every effective text in scope (own and inherited, owner and steward
  together), live counts as the other facets, several values: any; in the address and the query line (`owner or
  steward = "Finance team"`).
- **The condition** layer "owner or steward" with an optional "where: owner" / "where: steward": Has / Has no by the
  effective value (`has no owner`, `has no steward`, `has no owner or steward`); green / orange chips as slice 40's.
- **Results:** the effective owner in the Details column when set ("Owner: Finance team"), after the tags.

### Markdown (S44-05)

- An item's Markdown gets **"## Responsibility"** between "## Impact" and "## Catalog" for the kinds that have it and
  for a mapping: "- **Owner:** {text} ({where})" and "- **Data steward:** {text} ({where})", where = "set here",
  "inherited from {source}", "from InfoMapper", "from {attribute}, the mapping's target"; "Not set" when empty. Escaped
  as other text.
- The results' and the lineage table's exports are unchanged (owner, steward and tags join them in slice 45).

### Not in this slice

Completeness, the facets Tag and Completeness, conditions on the other catalog layers, tags and people in the results'
and the table's exports (slice 45); proposals and notes (InfoCatalog 3); a contacts list; members without a workspace
role or organization-level invitations; other organization settings; notifications to owners or stewards; a concept's
owner.

## 3. Data model

**One migration** (*assumption:* `supabase/migrations/20261203120000_infocatalog_responsibility.sql`; step 1 names it),
only adding, mirrored in the local adapter's rules and the data file's shape, in the table registry with the guard test:

- `catalog_entry`: `owner_text`, `steward_text` (nullable text, 1–80 characters, no surrounding blanks); the "never
  empty" check widened to count them.
- `catalog_editor`: the usual columns; `organization_id`, `user_id`; granted by and at; `deleted_at`; a partial unique
  index (one live row per organization and person); RLS on; baseline flag "out".
- `data-model-v2.md` documents both; `decisions.md` the D and the AD (or notes on AD-44).

**Łukasz's part:** the migration one step at a time on `infomapper-dev` just before his acceptance (`pg:backup` from the
slice branch, dry run, `pg:migrate`, `pg:backup`, `schema:check -- --existing`; KB's counts unchanged). No Vercel, GitHub
or Supabase settings. **Demo seed** (demo steps only, as slice 42's and 43's): CRM's owner "Piotr Wiśniewski" and steward
"Anna Nowak", Sales Order's owner "Finance team", order_header's steward "Ewa Zielińska (ERP, outside InfoLabs)",
Customer.email's own owner "Łukasz"; Piotr Wiśniewski (a Reviewer) a catalog editor of InfoMate.

## 4. Sources

- Decisions: A3.3, A3.4, A4.1, A7.2, A7.3, A8; D-91 to D-95, AD-33, AD-38, AD-41, AD-44 (C1 a, C2 a, C5 a); slice 33's
  P7 (members only through a workspace role).
- Code (fact, `00f77b1`): `src/modules/infocatalog/` (`domain/entry.ts`, `entry-view.ts`, `entry-items.ts`, `facets.ts`,
  `conditions.ts`, `address.ts`, `exports.ts`, `search.ts`; `app/entry-box.tsx`, `item-drawer.tsx`, `catalog-page.tsx`,
  `filters.tsx`, `conditions.tsx`, `settings-box.tsx`; `data/tables.ts`, `demo.ts`); `src/domain/permissions.ts`;
  `src/domain/commands/organization.ts`, `undo.ts`, `module-cascade.ts`; `src/app/_components/top-bar.tsx`;
  `src/compose/settings.tsx`, `tables.ts`, `catalog.ts`; `src/data/catalog.ts`; `tests/table-registry.test.ts`.
- The prototype: the parts named at the top.

## 5. Steps

Stop after each step; wait for Łukasz.

1. **Reconnaissance and check.** Copy this PRD and the prototype from Downloads, check them with `cmp` and SHA-256 (stop
   if either differs). Answer Q1–Q8 in `slice-44-acceptance.md` (facts with file and line, where the PRD is wrong or
   costs more, a proposal; which questions are Łukasz's), the plan for steps 2 to 8. No application code.
2. **The tables and the rights** (migration, local rules, registry, `catalogWritable` with editors, the inheritance
   function, the suggestions read, the save with owner and steward, the editors' command), unit and contract tests, the
   demo seed. A draft PR. A full run (the registry and the rights change: CLAUDE.md's rule).
3. **Responsibility on the screen** (S44-01, S44-02): the dialog's fields with suggestions, the drawer's section, the
   window read only.
4. **Catalog editors on the screen** (S44-03): "Organization settings…", the dialog, the extension point; InfoCatalog's
   read-only list.
5. **Search, facet, condition, results, Markdown** (S44-04, S44-05).
6. **The after checks:** `npm run ui:check` (the drawer's Responsibility, the dialog with suggestions, the organization
   settings dialog, the editors' list, the facet; 1,280, 1,440, 1,920 px light and dark, 390 px); the bench with owners
   on a third of the items and the facet counting inherited values at KB's size and four times; a full run.
7. **Łukasz's migration and acceptance** on `dev:pg` with the demo accounts (section 6). **Stop.**
8. **Close.** The docs and the decisions quoted in full (section 8); a full run on the final commit if anything but docs
   changed; merge and tag `slice-44` only on Łukasz's command; then the preview measurement.

Each of steps 3 to 5 ends with lint, typecheck, `npm test`, the specs touched as single files (nothing else running).

## 6. Acceptance criteria

Łukasz's criteria (2 December 2026, agreed one at a time).

| ID | Criterion |
| --- | --- |
| S44-01 | **Owner and steward.** A catalog entry gains an optional Owner and an optional Data steward, each a short free text (at most 80 characters): a person or a group, inside or outside InfoLabs. Set on a source system, table and column, an entity, an attribute and, for its steward only, a requirement (a requirement's owner stays the model's, shown "from InfoMapper", not editable here). A mapping, a relationship, a concept and a classification have none of their own. In the dialog both are text fields with suggestions while typing (the organization's members and the names its entries already use); another letter case takes the used spelling. Left empty, the item follows its parent. In the drawer a section "Responsibility" after the Catalog box with Owner and Data steward, where each comes from, or "Not set". Writers (S42-02 plus catalog editors) see "Set owner and steward"; everyone else reads it. Only an owner or a steward makes an entry. The owner proposal (InfoCatalog 3) takes the same free text. A name is only text: a renamed or departed account does not change it. |
| S44-02 | **Inheritance and where it comes from.** Two chains: source system → table → column, entity → attribute. An item without its own owner (or steward) takes its nearest parent's; each role on its own. The drawer: "set here"; "inherited from {parent}" as a link to the nearest parent holding it; "from InfoMapper" for a requirement's owner. A mapping shows its target attribute's, "from {attribute}, the mapping's target", read only. InfoCube's kinds show the entry they use. The empty field's placeholder says what it would inherit. A requirement's steward is never inherited. A change on a parent shows at once on every child that inherits. |
| S44-03 | **Catalog editors and "Organization settings…".** The organization menu gets "Organization settings…" for the organization's owners and admins; "Organization settings: {organization}" with "Catalog editors": a sentence, the organization's members (not guests) with a check box each, Save and Cancel. A catalog editor writes catalog content in every workspace of the organization they find in the catalog, without a role there; never in an archived workspace. InfoCatalog's "Catalog editors" opens the list read only for everyone, with "Change in organization settings" for owners and admins. Someone who leaves the organization stops being an editor by itself. Granting and taking is recorded (who, when). |
| S44-04 | **Searched and filtered by people.** Search matches an owner's or steward's name set on the item itself, on the last tier. The facet "Owner or steward" lists every name in scope with live counts, inherited values counted; several names: any. The condition "Has / Has no owner or steward" (optional "where: owner" or "steward") answers by the effective value. Results show the effective owner in Details when set. All in the address and the query line. |
| S44-05 | **Markdown.** An item's Markdown gets "## Responsibility" between "## Impact" and "## Catalog" with Owner and Data steward and where each comes from, or "Not set". The results' and the table's exports unchanged (owner, steward and tags join them together in slice 45). |
| S44-06 | **Nothing breaks, the migration.** Without the licence InfoMapper as before (no "Organization settings…" while it holds only catalog editors); every earlier e2e test passes unchanged or is listed with its reason. AD-33, AD-44 and S39-06 hold: owner and steward two nullable text columns on `catalog_entry`; catalog editors InfoCatalog's own table; "may write catalog content" adds them in the rights function; a non-member is no editor; the settings item through a named extension point; the one write path with change events (step 1 says how for an organization-level write). One migration, only adding; Łukasz runs it one step at a time. No settings. A D and an AD (or notes on AD-44). |
| S44-07 | CI, the Schema workflow and the full e2e run before the merge; every earlier test that changed is listed with its reason; the highest heap peak of all twelve parts; over 1,900 MB, a recut on its own `chore/` branch. |

**Manual acceptance:** Łukasz, step 7, after the migration, on `dev:pg` with the demo accounts: as Łukasz (Owner of
InfoMate): CRM's Responsibility, "Set owner and steward", an owner "Finance team" typed in another letter case taking a
used spelling, a steward from outside ("Ewa Zielińska (ERP)"); a CRM table and a column showing "inherited from CRM" as a
link; a table setting its own steward; an attribute inheriting from its entity; a mapping showing its target's; a
requirement's owner "from InfoMapper" and its own steward; clearing a field (back to inherited); Organization settings…:
make Piotr a catalog editor; the facet "Owner or steward" and "has no owner"; a search by a name set on an item;
Markdown's Responsibility; as Piotr (Reviewer, now an editor) set an owner in Retail Co – DWH; as Anna in "Lighthouse
Źródło programme" with its switch on: read only unless made an editor (then she writes there); Kasia (a guest): no
catalog; an archived workspace: no button; then Piotr's right taken away and the switch off again. Long names and Polish
letters.

## 7. Questions for step 1

- **Q1. Columns.** Names, checks (length, blanks, folding), the "never empty" check widened, the local adapter's rules,
  the save's refusals ("A name is at most 80 characters.", kinds without people).
- **Q2. Suggestions.** The port read (one with the tags or its own), its rights note in the contract test, members'
  names (account names; "Łukasz" vs a full name), how many, the spelling rule.
- **Q3. The dialog.** One dialog for the entry and the people, two buttons or one; the placeholder's wording; the
  requirement's and the mapping's lines; the window read only.
- **Q4. Inheritance and cost.** The function's place and inputs; whether the catalog's read already holds every parent
  entry; the facet counting inherited values over a whole scope (KB and four times) without another round trip; the
  bench.
- **Q5. Catalog editors' write.** Where an organization-level write runs (runCommand needs a workspace? the organization
  commands' path), its change event, undo (none, or `ownSteps: false`), the rights re-read, the licence check; the
  table's registry entry and baseline flag.
- **Q6. The settings screen.** A dialog or a page; the extension point's shape and name in `src/compose/`; the menu item
  only with the licence and only for owners and admins; Playwright's way in.
- **Q7. Facet, condition, address.** The facet's place, values and counts; the condition's layer and "where"; the query
  line's words; the address; the earlier specs that count facets or conditions.
- **Q8. Risks.** The full run's part for `e2e/slice-44/`; the drawer's length; 390 px; slice 42's tests that assume no
  people; anything that changes this plan.

## 8. Decisions (proposals) and docs

Quoted in full at the closing for Łukasz's approval; proposals for step 1 to correct.

- **D-96 (new): InfoCatalog, responsibility and catalog editors** (slice 44): owner and steward as free text, their
  kinds, the dialog's fields and suggestions, inheritance and its texts, the Responsibility section, "Organization
  settings…" and the catalog editors, the read-only list, the facet, the condition, the results' Details, Markdown's
  section; A8.
- **AD-45 (new) or notes on AD-44:** the catalog editors' table and the organization-level write; `catalogWritable`'s
  third input; the organization settings extension point; inheritance computed on read.
- **Notes:** A3.3 (now free text, A8), D-94 (owner and steward added; its "slice 43" read as 44, as D-95's note says),
  D-91 (the facet, the condition, the Details), D-93 (Markdown's new section), AD-33 (the new extension point), AD-38
  (the organization-level write), AD-05 (catalog editors write without a workspace role; InfoMapper unchanged).
- **Claude's technical calls to approve:** inheritance on read; the 80 characters; the spelling rule; the suggestions'
  read across the organization; the menu item only with the licence; the editors' undo; the demo seed.
- Docs: `decisions.md`, CLAUDE.md (the extension point, the module's second table), `data-model-v2.md`,
  `inventory-prototype-vs-app.md`, `known-limitations.md`, `ideas.md` (members without a workspace role; notifications to
  owners), README if needed.

## 9. Left for later

Slice 45 (completeness, the facets Tag and Completeness, the catalog layers' conditions, tags and people in the
exports); InfoCatalog 3 (proposals, notes); organization-level invitations; a contacts list; notifications.
