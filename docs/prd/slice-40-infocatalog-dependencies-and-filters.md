# Slice 40 – InfoCatalog: dependencies and filters

Status: **proposed** (28 November 2026). The second slice of InfoCatalog 1 (read only). Slice 39 (entry and search,
D-91, AD-41) is merged; slice 41 (the lineage table, Markdown and CSV, the details window) follows. **Full path**
(CLAUDE.md, "The slice cycle", 2): a new domain function used by two modules, new drawer sections, new search filters
in the address, changes in InfoCatalog's search on both adapters' data. **No migration.** Branch
`slice/40-infocatalog-dependencies-and-filters`, from `dev` (`648600a` or later). PRD file:
`docs/prd/slice-40-infocatalog-dependencies-and-filters.md`; step 1 writes `docs/prd/slice-40-acceptance.md`. Test regime:
CLAUDE.md, "Testing" (the full run in eleven parts, PR 104; report the highest heap peak of all parts). The slice number
is an assumption (step 1 confirms it).

**One file in Łukasz's Downloads folder** (The slice cycle, 3): this PRD (SHA-256 given in the prompt). **The prototype
does not change:** `docs/prototype/infomapper-prototype-with-sources.html` (SHA-256
`74c70cd919af6e65eb13f560294de42f6be03fd42d0ff082e546b6d9f0029029`). This slice takes from its `PLAT` block:
`lineageOf` / `lineageHtml` (iteration 2), `impactOf` / `impactHtml` (iteration 7), the facet chips, conditions and query
line (iteration 4) in layout B's "Filters · n ▾" (iteration 5), and the CSS `pf-lin`, `pf-lay`, `pf-node`, `pf-impsum`.
Only the parts named here (section 2, "Not in this slice").

Written from the decision rounds A1 to A6 (`claude/infocatalog-decision-rounds.md`, quoted as "A3.6" etc.), the splits
and criteria agreed with Łukasz on 27–28 November 2026 (`claude/infocatalog-1-criteria.md`; neither is in the
repository, so this PRD quotes what it needs), slice 39's PRD, acceptance doc, D-91 and AD-41, and lookups in the code
on `dev` at `648600a` (marked "fact, `648600a`"). Facts and assumptions are marked; every assumption is checked in step 1.

## 1. Why

Slice 39 answers "what is it" and "what is it directly connected to". Łukasz's aim for the catalog (A3) is also **"what
is it connected to"** across layers and **"what breaks if it changes"**: from the source column through the attribute
and the entity to the requirement, the dimensional model and the documents. And he needs to **find the gaps** (an
attribute with personal data and no rule; columns nobody maps; attributes without a definition) without browsing.

Decisions taken before this PRD (Łukasz, 26–28 November 2026, on Claude's recommendations):
- **A3.6:** impact analysis in InfoCatalog 1, "from the same lineage rules as the Lineage tab (one domain function,
  guardrail 4: InfoDocumenter's traceability uses it too)"; computed on read; a stored graph only if a measurement asks
  for it, behind the port. The "has / has no" conditions are in InfoCatalog 1: the gaps without a score.
- **The second split (28 November):** slice 40 is the lineage function, the drawer's Lineage and Impact, the facets,
  the conditions and the query line; slice 41 is the lineage table, Markdown and CSV, the details window.
- **AD-41:** S39-03's 1 s bar is judged on `dev`'s preview (measured there after slice 39's merge: searches 0.84–0.86 s,
  the drawer 0.44–0.55 s; the margin is small).

## 2. What to build

### The lineage function (S40-01, S40-02, S40-05)

Fact, `648600a`: there is no cross-layer lineage function. What exists in InfoMapper's domain: the requirement index
(`src/domain/model/requirement-index.ts`, `buildRequirementIndex`: a requirement's scope and its coverage by D-31's rule at
both levels, with the modules' feeds onto dimensional attributes, `AttributeFeeds` from `requirements.ts`'
`lookupModel`); the derivations (`derivations.ts`: calculated attributes, `derivationIndex`, `throughCalculation`); Focus's
one step (`lit.ts`); the delete impact of an entity (`impact.ts`, D-47); the catalog's details (`src/domain/catalog/`).
InfoDocumenter's Traceability section (`src/modules/infodocumenter/domain/sections-requirements.ts`) builds on the
requirement index.

- **One pure function in InfoMapper's domain** (*assumption:* `src/domain/model/lineage.ts`; step 1 names it), on a
  workspace's snapshot plus the modules' feeds, giving for an item:
  - **lineage** (both directions): the sets of source tables, source columns, attributes, entities, dimensional
    attributes (InfoCube, only where it is on) and requirements and rules the item touches, and which of them are the
    item itself;
  - **impact** (downstream only): attributes fed, calculated attributes (chains too), dimensional attributes, entities,
    relationships (for an entity), requirements and rules, canvases; documents through InfoDocumenter's contribution
    (`documentsIncluding`, slice 39's C4 rule).
- **Rules (the prototype's `lineageOf` and `impactOf`, corrected to the app's model):**
  - mappings count whatever their status (draft, review, approved);
  - an entity or a concept: all its mapped attributes with their sources; a table: its mapped columns; a mapping: both
    ends; a relationship: both entities; a requirement: what it is traced to;
  - **requirements by D-31's coverage rule through the requirement index**, not the prototype's direct links, so the
    catalog and InfoDocumenter's Traceability never disagree;
  - calculated attributes are ordinary attributes in the lineage and a layer of their own in the impact.
- **InfoDocumenter's Traceability** either uses the function or is shown, by a test over the demo's documents and the
  large model, to give the same answer (step 1 decides, Q2). Generated documents byte for byte the same (slice 37's
  compare).
- **Modules' feeds:** InfoCube's dimensional mappings reach the function through the catalog's contribution
  (*assumption:* `CatalogContribution` gains the feeds, or the composition root passes `AttributeFeeds` as the
  requirement index already takes them; Q3). No module import from the domain.

### The drawer's Lineage (S40-01)

Under the characteristics: "Lineage" with the note "source → model → requirement". The layers that have something, top
to bottom with ↓ between them: Source tables, Source columns, Attributes, Entities, Dimensional attributes (only while
InfoCube is on in the workspace), Requirements and rules. Each layer: its name and count, then its items as chips (the
prototype's `pf-node` look, from the shared components); a chip opens its item in the same drawer with "← Back"; the item
itself highlighted; a data quality rule marked "DQ rule"; the first 12, then "+{n} more" (not clickable; no "Open as a
table" in this slice). Nothing: "Nothing feeds or uses it yet." For a reader without a role the chips still open items in
the drawer (the drawer is read only and within S39-02's rights).

### The drawer's Impact (S40-02)

Under Lineage: "Impact" with the note "what depends on this", for a column, a table, a mapping, an attribute, an entity and
a concept (not a requirement or a relationship). First "If it changes, **{n}** objects in **{m}** layers may be affected."
(one object / one layer in the singular), then each layer with something in it, with its count and chips: Attributes fed,
Calculated attributes, Dimensional attributes (with InfoCube on), Entities, Relationships (an entity's), Requirements and
rules, Canvases, Documents. The first 10, then "+{n} more". Chips open their item in the drawer; canvases are links only
for a person with a role (as S39-05's Context); documents by S39-04's rule (shared in the workspace or the reader's own,
never another's private one, never one from a baseline, none for a reader without a role). Nothing: "Nothing depends on it
yet." Computed on read; nothing stored.

### Facet filters (S40-03)

Layout B: under the search field one quiet line **"Filters · {n} ▾"** with the active filters as plain text (orange for
"has no"), "Clear", the scope (as now); "Filters" opens the four chips, the conditions and the query line on demand.
- **Classification:** InfoMapper's classifications used in scope (only source tables and columns carry them, C3).
- **Status:** mappings Draft, In review, Approved (fact, `MAPPING_STATUSES` = draft, review, approved); requirements
  Draft, Agreed, Implemented, Verified (fact, `REQUIREMENT_STATUSES`); columns Missing, Retired (as the marks of slice 39).
  The words as InfoMapper shows them.
- **System:** a table's or a column's own system; an attribute's or an entity's feeding systems, through the lineage.
- **Gaps:** "No definition"; "Not mapped" (an attribute neither mapped nor calculated nor fed by a dimensional mapping; a
  column nobody maps).
Each chip is a list of check boxes with live counts that respect every other filter, the kind tab and the scope. Several
values in one chip: any; different chips: all. A kind tab's count follows the filters too.

### Conditions and the query line (S40-04)

- **"+ Condition"**: Has / Has no × a layer (a mapping; a requirement or rule; a relationship; a definition; **personal
  data**) × an optional "where": a mapping's source system or status; a requirement's kind, status, priority or name; a
  relationship's other entity.
- **What counts:** for an entity its attributes' mappings and requirements; for a column the requirements of the
  attributes it feeds; personal data = an attribute's Personal data flag, an entity with such an attribute, a column
  classified as personal data (*assumption:* the classification the model marks as personal data; Q6). Requirements by
  D-31's coverage, through the lineage function.
- Each condition a chip, green for has, orange for has no, with ✕. All conditions and facets must hold.
- **The query line:** the whole filter as one readable line (`kind = attribute AND personal data AND system = CRM AND
  has no requirement(kind = "Data quality rule")`), with "Copy". Read only.

### The address (S40-03, S40-04)

The facets and conditions join the catalog's state in the address (slice 39's C7), so a reload or a link shows the same
filter; unknown values in an address are dropped, never an error (*assumption*, Q5).

### Performance (S40-05)

On a local Postgres and the local adapter, the bench (`scripts/bench-catalog.ts`) gains a search with facets and two
conditions, and the drawer with Lineage and Impact for an entity with many attributes, at KB's size and four times that.
On the preview, after the merge, `S39-measure` (extended) with the demo accounts only: a filtered search and the drawer
each within 1 s from the last keystroke or click. If either misses, the round trips are cut first (AD-41's plan) on a
`fix/` branch. *Assumption:* the function runs over the rows already read (no extra queries); facets and conditions are
computed on the server over the read, as the search is.

### Tests

- **Unit:** the lineage function per kind (both directions, InfoCube on and off, calculated chains, D-31's coverage at
  both levels, draft mappings); the impact per kind; the facets' counts; each condition and "where"; the query line's
  text; the address round trip.
- **The same answer:** Traceability via the function equals today's for the demo's documents and the large model
  (or the documents byte for byte, if Traceability moves onto it).
- **Contract:** unchanged port (if the port changes, its contract test changes with it).
- **E2E** (`e2e/slice-40/`, in part 11 or as step 1 proposes): S40-01 to S40-04 with the demo accounts (Customer's
  lineage; a column's impact up to documents; a reader without a role: no canvases as links, no documents; the facets'
  counts; "has no requirement(kind = Data quality rule)" with personal data; a reload keeps the filter; long names).
- **Earlier specs** that change are listed with the reason; none expected.

### Not in this slice

The lineage table, "Open as a table", Markdown and CSV, the details window for a second screen (slice 41); facets Tag,
Owner or steward, Completeness, catalog entry / proposal / notes, and catalog layers in conditions (InfoCatalog 2 and 3);
saved filters; ✦ Ask; a typed query mode; the lineage tree over several steps; relationships over several steps; any
change to InfoMapper's or InfoDocumenter's screens.

## 3. Data model

None. No migration, no change to the local file, no Vercel, GitHub or Supabase settings.

## 4. Sources

- Decisions: D-31 (requirement coverage), D-47 (the delete impact), D-70, D-91 and AD-41 (slice 39), AD-33, AD-19,
  D-89 (shared components), slice 15d's feeds, slice 26's Traceability.
- Code (fact, `648600a`): `src/domain/model/requirement-index.ts`, `requirements.ts` (`lookupModel`, `AttributeFeeds`),
  `derivations.ts`, `lit.ts`, `impact.ts`; `src/domain/catalog/` (`items.ts`, `details.ts`, `contribution.ts`);
  `src/compose/catalog.ts`; `src/modules/infocatalog/` (`domain/address.ts`, `domain/view.ts`, `app/catalog-page.tsx`,
  `app/item-drawer.tsx`); `src/modules/infocube/domain/catalog.ts`, `mappings.ts`;
  `src/modules/infodocumenter/domain/sections-requirements.ts`; `scripts/bench-catalog.ts`;
  `e2e/slice-29/S39-measure.spec.ts`.
- The prototype: `lineageOf`, `lineageHtml`, `impactOf`, `impactHtml`, the facets, conditions and query line.

## 5. Steps

Stop after each step; wait for Łukasz.

1. **Reconnaissance and check.** Copy this PRD from Downloads into the repository and check it with `cmp` and the
   SHA-256 (stop if it differs); confirm the prototype is `74c70cd9…9029`. Answer Q1–Q8 in `slice-40-acceptance.md`:
   every place where the PRD is wrong or costs more than it assumes, with a proposal; the plan for steps 2 to 8. No
   application code.
2. **The lineage function** (and Traceability's same answer, Q2), with its unit tests. A draft PR into `dev`. A full run.
3. **The drawer's Lineage and Impact.**
4. **Facets.**
5. **Conditions, the query line and the address.**
6. **The after checks:** `npm run ui:check` on the drawer and the filters (1,280, 1,440, 1,920 px light and dark, 390 px),
   the bench, a full run.
7. **Łukasz's acceptance** on `npm run dev:pg` with the demo accounts (section 6). **Stop** with what he saw.
8. **Close.** The docs and the decisions quoted in full for approval (section 8); one full run on the final commit. Merge
   into `dev` and tag `slice-40` only on Łukasz's command. Then the preview measurement.

Each of steps 2 to 5 ends with lint, typecheck, `npm test`, the specs touched as single files (nothing else running).

## 6. Acceptance criteria

Łukasz's criteria (28 November 2026, agreed one at a time).

| ID | Criterion |
| --- | --- |
| S40-01 | **Lineage in the drawer.** A section "Lineage · source → model → requirement" under the characteristics shows every layer the item touches, top to bottom with ↓: Source tables, Source columns, Attributes, Entities, Dimensional attributes (only while InfoCube is on in the workspace), Requirements and rules. Each layer: its count and its items as chips; each chip opens its item in the same drawer with "← Back"; the item itself highlighted; data quality rules marked "DQ rule"; the first 12 per layer, then "+{n} more". Draft and approved mappings both count. Requirements follow InfoMapper's coverage rule (D-31), as InfoDocumenter's Traceability does. An entity or a concept: all its mapped attributes with their sources and requirements; a table: its mapped columns; a mapping: both ends; a relationship: both entities; a requirement: what it is traced to. Nothing: "Nothing feeds or uses it yet." Calculated attributes are ordinary attributes here. The lineage is one function in InfoMapper's domain. |
| S40-02 | **Impact: what depends on this.** Under Lineage, "Impact · what depends on this", for a column, a table, a mapping, an attribute, an entity and a concept. "If it changes, n objects in m layers may be affected.", then each layer with something in it: attributes fed, calculated attributes (chains too), dimensional attributes (with InfoCube on), entities, relationships (for an entity), requirements and rules, canvases, documents, each with its count and chips that open their item. Canvases are links only with a role; documents by S39-04's rule. The first 10 per layer, then "+{n} more". Nothing: "Nothing depends on it yet." Downstream only; computed on read from the same function; nothing stored. |
| S40-03 | **Facet filters.** "Filters · n ▾" under the search field with the active filters as plain text and "Clear", opening four chips with live counts (respecting every other filter, the kind tab and the scope): Classification; Status (mappings, requirements, columns Missing / Retired); System (a table's or column's own; an attribute's or entity's feeding systems); Gaps ("No definition", "Not mapped"). Several values in one chip: any; different chips: all. In the address. |
| S40-04 | **Conditions across layers and the query line.** "+ Condition": Has / Has no × a mapping, a requirement or rule, a relationship, a definition, personal data × an optional "where" (a mapping's source system or status; a requirement's kind, status, priority or name; a relationship's other entity). For an entity its attributes' mappings and requirements count; for a column the requirements of the attributes it feeds; personal data is an attribute's flag, an entity with such an attribute, a column classified as personal data. Chips green (has) or orange (has no) with ✕; everything must hold. The query line shows the whole filter as one readable line with "Copy", read only. In the address. |
| S40-05 | **One lineage for everyone, nothing breaks.** One function in InfoMapper's domain on D-31's coverage; InfoCatalog uses it, and InfoDocumenter's Traceability uses it or provably gives the same answer; generated documents byte for byte the same. InfoMapper and InfoDocumenter as before; no migration, no data change, no settings. On the preview after the merge a filtered search and the drawer with Lineage and Impact each within 1 s; if not, round trips cut first on a `fix/` branch. Slice 39's module rules hold. |
| S40-06 | CI, the Schema workflow, the full run before the merge; every earlier test changed, with its reason. |

**Manual acceptance:** Łukasz, step 7, on `dev:pg` with the demo accounts (InfoMate holds the licence): as Łukasz,
Customer's lineage and impact (with InfoCube on), a column's impact up to documents, a requirement's lineage, a DQ rule
marked, "+n more" on a big entity; the facets and their counts, "Not mapped", a system; "has no requirement(kind = Data
quality rule)" with personal data, the query line and Copy, a reload and a link in a new tab; as Anna in "Lighthouse
Źródło programme" with its switch on (no role): chips open items, canvases not links, no documents; then the switch off
again. Long names and many items.

## 7. Questions for step 1

- **Q1. The function's shape.** Its name and place; its input (a snapshot, the requirement index, the derivations, the
  feeds); its output per kind; its cost at KB's size and four times (the bench).
- **Q2. Traceability.** Does InfoDocumenter's Traceability move onto the function, or a test proves the same answer?
  Which is cheaper and safer; documents byte for byte either way.
- **Q3. InfoCube's feeds.** How the dimensional mappings reach the function without a module import (the contribution, or
  `AttributeFeeds` as the requirement index takes them).
- **Q4. The prototype vs the app.** Where the prototype's direct requirement links differ from D-31's coverage (scope by
  entity, attribute, table; both levels), with examples in the demo; any kind the prototype has and the app does not.
- **Q5. Filters in the address.** Their encoding; unknown values; the length of an address with many conditions.
- **Q6. Personal data.** Which classification marks a column as personal data today (fact needed), and what an entity or
  a column "has personal data" means exactly.
- **Q7. Counts.** How the facets' live counts are computed over the read (cost, once per request), and the kind tabs'
  counts with filters.
- **Q8. Risks.** The full run's part for `e2e/slice-40/`; the drawer's height with long Lineage and Impact on 390 px;
  anything that changes this plan.

## 8. Decisions (proposals) and docs

Quoted in full at the closing for Łukasz's approval; proposals for step 1 to correct.

- **D-92 (new): InfoCatalog, dependencies and filters** (slice 40): the drawer's Lineage and Impact, the facets, the
  conditions and the query line, their texts and rules.
- **AD-42 (new, or a note on AD-41): one lineage function** in InfoMapper's domain on D-31's coverage, used by InfoCatalog
  and (or matched by) InfoDocumenter's Traceability; computed on read, nothing stored; the feeds' route.
- **Notes:** D-31 (the lineage follows it), D-91 (the drawer's new sections; the filters), AD-33 (the contribution's feeds,
  if it changes), D-89 (any new shared component).
- Docs: `decisions.md`, CLAUDE.md, `inventory-prototype-vs-app.md`, `known-limitations.md`, `ideas.md`, README if needed.

## 9. Left for later

Slice 41 (the lineage table, Markdown and CSV, the details window); InfoCatalog 2 (catalog content, completeness,
"Catalog editor", their facets and conditions); InfoCatalog 3 (proposals); saved filters; ✦ Ask; a typed query mode; the
lineage tree; relationships over several steps.
