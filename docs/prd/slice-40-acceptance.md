# Slice 40 – InfoCatalog: dependencies and filters: acceptance

Branch `slice/40-infocatalog-dependencies-and-filters`, from `dev` at `648600a`. PRD:
[slice-40-infocatalog-dependencies-and-filters.md](slice-40-infocatalog-dependencies-and-filters.md).

## Step 1: the check against the code (28 November 2026)

No application code, no migration, no change to any data file. The facts below were read on `dev` at `648600a`
(**fact**, with file and line). What I inferred is marked **assumption**. Read: CLAUDE.md; `docs/decisions.md` D-31,
D-47, D-70, D-89, D-91, AD-19, AD-33 and AD-41 with their notes; slice 39's PRD and acceptance doc; the PRD; the
prototype's `PLAT` block (`lineageOf` and `lineageHtml` L11646-11674, `impactOf` and `impactHtml` L12509-12550, the
facets, conditions and query line L12053-12213, the `pf-` CSS L1694-1707, L1746, L1818-1832, L1918, L2172-2173); the
code the PRD names and what it leads to; the demo seed (`src/data/local/seed-model.ts`, `seed-requirements.ts`,
`src/modules/infocube/data/sales-star.ts`).

### 0. The files and the number

| Check | Result |
| --- | --- |
| `docs/prd/slice-40-infocatalog-dependencies-and-filters.md` | copied from Downloads; `cmp` reports no difference; SHA-256 `e0d19bdc0bb1b522d348d38210535dfac8631c737c03017c95669573fd3b29c8`, as given |
| `docs/prototype/infomapper-prototype-with-sources.html` | unchanged; SHA-256 `74c70cd919af6e65eb13f560294de42f6be03fd42d0ff082e546b6d9f0029029`, as given |
| The slice number | 40 is free: no `slice-40` file in `docs/prd/` before this step, no `slice/40…` branch local or remote, and no `slice-40` tag (the last tag is `slice-39`). `docs/inventory-prototype-vs-app.md:39,652-655` and D-91's last sentence already name slice 40 for this work |
| The checkout | `dev` at `648600a` (= `origin/dev`), clean |

### 1. What Łukasz needs to decide before step 2

The first option is my recommendation. The details are in the sections named.

| # | Question | Options |
| --- | --- | --- |
| C1 | **Which requirements an item "has"** (Q4, § 4). The PRD says "D-31's coverage rule". D-31 decides whether a requirement is *covered*. It does not decide which requirements *concern* an item. The code answers that question with the requirement's **scope** (`scopeOfLinks`, `requirements.ts:323-391`): the entities, attributes, mappings, tables and columns of its links, plus, through D-70 and D-73, the logical attributes that feed a dimensional item and the inputs of a calculated one, at any depth. Traceability's rows read that scope (`sections-requirements.ts:112-116`), as do Focus (`lit.ts:197-220`) and the delete impact (`impact.ts:90-93`). | **(a)** A requirement concerns an item when its scope holds the item, by Focus's rule (`containsTest`, `lit.ts:197-220`: an entity, attribute, table or column in it; a mapping, or its attribute; a relationship with either entity), **plus** a column or a table that a mapping (any status) reads into a scope attribute. The PRD asks for that last part ("for a column the requirements of the attributes it feeds"), and Focus on the requirement already lights those columns (`requirementFocusLit`, `lit.ts:88-98`). Coverage is not a filter: an uncovered requirement still concerns its items. (b) Focus's rule alone: a column then has only the requirements linked to it or to a mapping that reads it, and `customers.email_addr` would have none in the demo. |
| C2 | **How far Lineage reaches** (Q1, § 3). The prototype takes one step along mappings (L11648-11662). The app also has calculations and dimensional mappings. | **(a)** The item's paths, followed both ways to their ends along mappings, calculation inputs and dimensional mappings: up to every source column and table, and down to every attribute it feeds (calculated or dimensional), with their entities. Requirements by C1 on every attribute and entity reached. This matches the PRD's "source → model → requirement" and Traceability's scope, which follows calculations and feeds at any depth. (b) The prototype's single step plus the item's own requirements. Then Order Line.quantity's Lineage would not show the fact attribute it feeds. |
| C3 | **Dimensional attributes have no catalog item** (§ 4). InfoCube's kinds are fact, dimension, measure, key and dimensional mapping (`infocube/domain/catalog.ts:16-22`). An ordinary dimension attribute, such as Dim Customer.segment_code or Dim Date.month (both REQ-210's items), is none of these. So a Lineage chip for it has nothing to open. | **(a)** A chip opens the attribute's own item when it is a measure or a key. Otherwise it opens its fact or dimension, and the chip reads "{Dim}.{attribute}". InfoCube's contribution resolves the reference, so InfoCatalog names no module. No new kind and no new tab. (b) A new kind "Dimensional attribute" with its own tab. That would change D-91's tab list and S39-03's tab assertion (`S39-03.spec.ts:118` with InfoCube off is unaffected; the star's tabs would change). |
| C4 | **The drawer's existing "Requirements" group** (§ 3). Slice 39's group lists **direct links only** (`details.ts:107-114`, for entity, attribute, table, column and mapping). Next to Lineage's "Requirements and rules" (C1) it would disagree. Example: Customer.segment_code's group is empty, while its Lineage shows REQ-210. | **(a)** Keep the group as the direct links and rename it "Linked requirements (n)". Lineage gives what reaches the item. D-91's "a traced item's 'Requirements'" gets a note. No earlier spec asserts the group's title (`e2e/slice-39/S39-04.spec.ts` filters Attributes, Mappings, Columns and Declared foreign keys only). (b) Drop the group: Lineage replaces it. (c) Leave it as it is. |
| C5 | **Lineage and Impact for the other kinds** (§ 3). The PRD names Impact for column, table, mapping, attribute, entity and concept, and Lineage for those plus relationship and requirement. It says nothing for InfoCube's kinds, classifications or stereotypes. | **(a)** InfoCube's kinds as InfoMapper's: a fact or a dimension as an entity, a measure or a key as an attribute (Lineage and Impact), a dimensional mapping as a mapping (both ends). Classifications and stereotypes get neither section: they are lists, not paths. (b) Lineage and Impact for InfoMapper's kinds only in this slice. |
| C6 | **"No definition"** (§ 6). In the catalog, a table's and a column's definition is the source's comment or InfoMapper's note (`items.ts:180,199`). Most source columns have neither. | **(a)** "No definition" applies to the kinds whose definition the modeller writes: concepts, entities, attributes, relationships (their description), requirements, classifications and stereotypes, and InfoCube's kinds. Not to tables, columns or mappings. (b) Every kind with a definition field, as the prototype does (L12055, `hasOk` L11466-11475). Then the gap would list nearly every column. |
| C7 | **Facet values across workspaces and in the address** (Q5, § 7). Each workspace has its own 19 built-in classifications and its own source systems (`classifications.ts:53-58`, `seed-model.ts:291-292`). With "Whole organization" in scope, "CRM" or "Personal data" occurs once per workspace. | **(a)** A value is what the person sees, folded: a built-in classification by its code (`PII`), an own one by its folded name, a system by its folded name, a status by its key (`mapping.review`, `requirement.agreed`, `column.missing`), a requirement by its key, an entity by its folded name. The address carries those words, never ids. A link then works across workspaces and reads plainly, as the query line does. (b) Ids in the address. Shorter, but a value means one workspace only. |
| C8 | **Full runs** (§ 9). "Test runs"' exception asks for a full run in a step that touches shared infrastructure. No step here touches undo, the save chain, the canvas's layers, the table registry or the local adapter. Step 2 adds a pure function and changes nothing visible. | **(a)** Full runs in steps 6 and 8, as the rule asks for a merge. Steps 2 to 5 run their specs and the specs they touch. (b) As the PRD: steps 2, 6 and 8. |

Everything else below is a correction or a proposal that I take unless Łukasz says otherwise.

### 2. Corrections to the PRD

1. **"Requirements by D-31's coverage rule"** is the scope, not the coverage (C1). The PRD's sentences in S40-01, S40-04
   and S40-05 then read "by the requirement's scope (D-31, D-70, D-73), as Traceability and Focus read it".
2. **The function does not give canvases and documents.** InfoMapper's domain cannot name InfoDocumenter (AD-33).
   `lineage.ts` gives the model objects. The catalog's composition (`src/compose/catalog.ts`) adds the canvases with
   `canvasesShowing` (`src/domain/catalog/canvases.ts`) and the documents through the contribution.
3. **Documents in Impact need a contribution taking several anchors.** Today's `documentsIncluding(state, item, viewer)`
   (`infodocumenter/domain/catalog.ts:34-43`) takes one `CatalogItem` and reads its `anchors` (`scopeIncludes`, `:21-32`).
   Impact's documents are those that include the item or any entity or table it affects. I propose
   `documentsIncludingAnchors(state, { entities, tables }, viewer)` beside it, sharing `scopeIncludes`'s rule, under the
   same rights (`canSee`, live source only, none without a role). The rule is unchanged, so Context keeps its answer.
4. **Impact's requirements: the affected entities would pull in far too much.** The prototype adds every requirement
   linked to any affected entity (L12529). By C1, an entity is in the scope of every requirement on any of its
   attributes, so a change to one column would list every requirement of the whole entity. I propose: the requirements
   whose scope holds an affected attribute (C1), plus those with an affected entity **as an item** (`entityItems`).
   Under D-31 an entity item's coverage depends on its attributes, so a change can affect it. Example: a change to
   `customers.email_addr` affects REQ-102, REQ-103 and REQ-105 (through Customer.email) and REQ-101 (Customer is its
   item), and nothing else.
5. **When Lineage is "nothing".** The prototype shows the empty text when the layers hold at most one node (L11666).
   In the app an unmapped attribute always has its entity too. I propose "Nothing feeds or uses it yet." when no
   mapping, calculation, dimensional mapping or requirement touches the item. The item's own entity or table alone does
   not count.
6. **A condition on a kind it cannot apply to** (§ 6). In the prototype "has no X" passes for every item that has no X
   layer at all (`nb` returns `[]`, L12071-12087). With kind "All", "has no requirement" would then list every
   classification and stereotype. I propose that a condition keeps only the kinds where its layer can exist: mapping on
   attributes, entities, concepts, columns, tables and InfoCube's kinds; requirement on every kind but requirements,
   classifications and stereotypes; relationship on entities, attributes and concepts; definition as C6; personal data
   as Q6. Other kinds drop out under both "has" and "has no".
7. **"Not mapped"** (§ 6): an attribute that does not count as mapped by the one rule (`rowCounts`/`countsAsMapped`,
   `derivations.ts:171,178`; CLAUDE.md "Derivations", F1), which also counts a feed for a dimensional attribute; a column
   no live mapping reads. **Proposal:** a column marked "not needed" (`source_column.not_needed`, `types.ts:328`) or
   retired is not a gap. Any mapping status counts, as everywhere else.
8. **System facet:** the PRD names tables, columns, attributes and entities. I add mappings (their input columns'
   systems) and InfoCube's kinds (through their feeds). Concepts and requirements get none, as in the PRD.
9. **The facets' texts** are the prototype's, since the PRD gives none: "Find a value" with more than 7 values, "Nothing
   to pick in these results.", the hint "Ticked values: any of them", values sorted by count, then by label (L12171-12178);
   a classification shown as "Personal data (PII)" when its name differs from its code (L12123). The condition dialog
   is "Add a condition" / "Change the condition" with "Cancel" and "Add" / "Apply", its hint "Keeps the items that have
   …" / "… have no …" (L12185-12204). Copy shows the toast "Query copied." (L12444). Not taken: "Saved filters ▾" and
   "Save…" (the PRD's "saved filters" are out), the conditions on catalog entries, proposals, notes and owners, and the
   mapping's "Kind" (Transformation / Direct copy) and the relationship's "Name" as a "where" (the PRD lists neither).
10. **The kind tabs with filters.** D-91 disables a tab with no result. With filters, the active tab may drop to 0:
    it stays enabled and shows "Nothing found", so a click on it still goes back to All.
11. **The port and the read do not change** (fact). The catalog's read already takes everything the function needs:
    `attribute_input` (`src/domain/catalog/read.ts:15-38`), InfoCube's `cube_mapping` and `cube_mapping_input`
    (`CUBE_CATALOG_TABLES`, `infocube/domain/catalog.ts:14`) and `document_definition` (`CATALOG_TABLES`,
    `compose/catalog.ts:26`). No extra statement, no contract change.
12. **The drawer already builds the document state** (fact, `compose/catalog.ts:46-51`): the requirement index with
    InfoCube's feeds, the lookup and the derivations, for "Documents that include it". Lineage and Impact reuse it, so
    the drawer builds no second index. Today it is built only for a reader with a role. For a reader without one it is
    built too, and the documents stay empty.
13. **S40-05's "slice 39's module rules hold"**: the function is InfoMapper's domain. InfoCube's feeds reach it as
    `AttributeFeeds` (Q3). InfoCatalog reads the lineage through `src/compose/catalog.ts`. No new lint rule is needed.
14. **The step-2 full run** is not required by the rule (C8).

### 3. Q1 – the function's shape

**Place and name:** `src/domain/model/lineage.ts`, beside `requirement-index.ts`, `derivations.ts` and `lit.ts`, whose
rules it reads.

**Input** (built once per workspace):
- `lookup` (`ModelLookup`, `requirements.ts:166-193`: attributes, mappings and their inputs, columns, tables, feeds,
  calculation inputs, `isDimensional`);
- the requirement index (`RequirementIndex`, `requirement-index.ts:25-47`, with the feeds);
- `derivations` (`DerivationIndex`, `derivations.ts:21-34`: `inputsOf`, `usersOf`);
- the relationships and the concepts;
- `AttributeFeeds` (Q3).

`DocumentState` already holds the first three and the feeds (`state.ts:69-94`). The drawer passes its parts (§ 2.12).
A filtered search builds them per workspace with `buildRequirementIndex` and `derivationIndex`.

**Output:** `lineageIndex(input)` returns:
- `lineageOf(target)`: `{ tables, columns, attributes, entities, dimensional, requirements, self }`, each an ordered id
  list (the model's order, as `attributeOrder`);
- `impactOf(target)`: `{ attributes, calculated, dimensional, entities, relationships, requirements }`, or `null` for a
  requirement or a relationship;
- `requirementsOf(target)`: C1, for the conditions;
- `systemsOf(target)`: for the facet.

A target is `{ kind, id }` with the kinds entity, attribute, source_table, source_column, mapping, feed (a dimensional
mapping), relationship, concept and requirement. A fact or dimension is an entity, and a measure or key an attribute.
The reverse of C1 (requirement → the items whose scope holds them) is built once from every requirement's scope
(**assumption:** O(Σ scope sizes), a few thousand entries at KB's size), so no question scans all requirements, unlike
`impact.ts:90-93` and `lit.ts:227-242` do today.

**Cost** (fact, measured today): `npx tsx scripts/bench-requirement-index.ts` builds the index for 500 requirements and
5,000 attributes in a median 29.5 ms (with 1,500 feeds 29.0 ms; with 500 calculations 32.2 ms). "Performance test" has
12 requirements and 779 attributes (slice 39, step 1). **Assumption:** a workspace of KB's size builds the index and
the lineage in a few milliseconds, and four times KB (8 such workspaces) in under 50 ms on the server. Step 2's bench
says so or not, before any screen is built. Each target's lineage then walks only what it reaches.

### 4. Q2, Q3, Q4 – Traceability, InfoCube's feeds, the prototype against the app

**Q2. Traceability does not move; a test proves the same answer.** Traceability works per requirement: its rows are
`state.requirements.scope(r.id).attributes`, filtered to the document's entities (fact, `sections-requirements.ts:112-116`).
The lineage function reads the same `scope` (C1). So for every requirement *r* and attribute *a*, *a* is in *r*'s
Traceability rows (before the document's own filter) exactly when *r* is in `requirementsOf(a)`. A unit test checks that
pair by pair over the demo (with the star), "Performance test" and its requirement cards
(`seed-large-requirement-cards.ts`). Moving Traceability onto the function would change no output but would touch a
section whose documents must stay byte for byte (slice 37's compare, `scripts/document-texts.ts`). So the test is
cheaper and safer, and the documents are compared once in step 6 anyway.

**Q3. InfoCube's feeds:** as the requirement index takes them, `AttributeFeeds` (`requirements.ts:110-121`). The
composition root already builds them from a snapshot with InfoCube's `cubeDocumentFeeds`
(`infocube/domain/document-section.ts:111-114`, called by `documentStateFor`, `compose/documents.ts:63`). I propose a
contribution field `feeds?: (snapshot) => AttributeFeeds` (InfoCube's is `cubeDocumentFeeds`), so `src/compose/catalog.ts`
asks the contributions and InfoCatalog never names InfoCube. Dimensional layers show only while `workspace.infocube` is
on (D-91's rule; C-7 leaves no live dimensional rows when it is off). AD-33's note gains the field.

**Q4. Where the prototype's links and the app's scope differ.** The prototype links requirements to entities and
attributes only (`reqLinks {reqId, t, id}`, `t` "entity" or "attr"). An item collects:
- the requirements linked to anything in its lineage;
- the requirements linked to its entity (L11663);
- for an entity, a concept or a relationship, those linked to any of its attributes.

The app uses C1 over the demo (the seed with the star, `addFullDemoData`):

| Item | Prototype's rule | The app (C1) | Why |
| --- | --- | --- | --- |
| Customer.email | REQ-101, 102, 103, 105 | REQ-102, 103, 105 | REQ-101 links the entity Customer only. D-31: "an entity link does not bring its attributes" (`requirements.ts:336-338`) |
| Column `customers.email_addr` (and `web_users.email`, a draft mapping) | REQ-101, 102, 103, 105 | REQ-102, 103, 105 | the same; the column reaches Customer.email by its mapping |
| Customer.segment_code (no source mapping) | REQ-101 | **REQ-210** | Dim Customer.segment_code ← Customer.segment_code (approved, `sales-star.ts:85`), so REQ-210's scope brings it as `feeding` (`requirements.ts:378-386`); REQ-101 as above |
| Order Line.quantity | REQ-104 | REQ-104, **REQ-210** | REQ-210 links Fact Sales.net_amount. It is calculated from Fact Sales.quantity (`sales-star.ts:321-324`), which is fed from Order Line.quantity (`:80`). The scope follows calculation inputs and then their feeds (`requirements.ts:369-386`) |
| Entity Customer | REQ-101 to 105 | REQ-101 to 105, **REQ-210** | Customer.segment_code is in REQ-210's scope, so Customer is in its entities |
| Relationship Customer places Sales Order | REQ-101 to 105 | REQ-101 to 105, REQ-104, REQ-210 | either entity in scope (`lit.ts:212-215`). The prototype collects only the two entities' own attributes' links, and REQ-104's Order.total_amount would be one of them too (**assumption:** the prototype's seed has REQ-104 on the same attribute) |
| Dim Date.month (unfed) | no Lineage (no dimensional layer) | REQ-210, with no source | the dimensional level is a layer of its own here |

Kinds the app has and the prototype lacks:
- requirement links to mappings, tables and columns ("Performance test": REQ-110 and REQ-111 on columns, REQ-112 on a
  mapping, a table and its columns, `seed-large-requirement-cards.ts:79-81`);
- calculated attributes in Lineage (the prototype has them in Impact only, L12514);
- dimensional attributes as a Lineage layer;
- InfoCube's five kinds as items;
- classifications and stereotypes as items;
- a column's "missing" and "retired".

Kinds the prototype has and the app does not: catalog entries, tags, owners and stewards, completeness, proposals and
notes (InfoCatalog 2 and 3, out of this slice).

### 5. Q5 – filters in the address

**The encoding** (C7 (a)): `f` and `c` repeated, after slice 39's parameters (`address.ts:35-42`):
- `f=class:PII`, `f=class:~customer master` (an own classification by its folded name);
- `f=status:mapping.review`, `f=status:requirement.agreed`, `f=status:column.missing`;
- `f=system:crm`;
- `f=gap:nodef`, `f=gap:unmapped`;
- `c=no.requirement` or `c=has.mapping`, with an optional where and its values:
  `c=no.requirement.kind:dq_rule|business_rule`, `c=has.mapping.system:crm`, `c=has.relationship.other:customer`.

**Unknown values:** a malformed one is dropped while the address is read (`stateOf`, `address.ts:15-25`, as slice 39
drops a bad `scope`). A well-formed value that names nothing in the read is dropped from the answer's state. The page
then writes the cleaned address with `history.replaceState`, as it does today (`catalog-page.tsx:79-86`). Never an
error.

**Length:** at most 20 facet values and 10 conditions of at most 10 values each, each value at most 80 characters, so
under 4 KB with `q`'s 200 (**assumption:** Vercel's limit on a request line is 14 KB). Anything past those caps is
dropped as unknown.

**The query line** is built from the same state, never from the address text. Its format follows the prototype
(L12125-12139): `kind = attribute AND class = PII AND system = CRM AND has no requirement(kind = "Data quality rule")`,
a value quoted only when it holds more than letters, digits, `#`, `.` and `-`.

### 6. Q6 – personal data

**Fact:**
- an attribute's flag `attribute.is_pii` (`types.ts:234`), the catalog's "Personal data" mark (`items.ts:148`);
- a column's personal data is the built-in classification with the code `PII` ("Personal data", scope column,
  `classifications.ts:58`). The rules read built-in codes only (`classificationIndex(...).has(id, "PII")`,
  `classifications.ts:279-305`; built-in by `origin`, slice 23), and the catalog's column mark already reads it
  (`items.ts:114-115,201`);
- a table carries no personal-data mark today (`items.ts:182`).

**What "has personal data" means** (proposal):

| Item | Has personal data when |
| --- | --- |
| Attribute, measure, key | its own flag |
| Entity, fact, dimension | any of its live attributes has the flag |
| Concept | any of its entities has an attribute with the flag |
| Source column | it carries the built-in `PII` classification |
| Source table | any of its columns carries it |
| Mapping, dimensional mapping | its target attribute has the flag, or one of its inputs (column or attribute) has personal data |
| Requirement, relationship, classification, stereotype | the condition does not apply (§ 2.6) |

The Classification facet shows `PII` as "Personal data (PII)" (§ 2.9).

### 7. Q7 – counts

All on the server, over the one read, as the search is (C1 of slice 39), in `catalogSearchView`
(`compose/catalog.ts:73-86`):
1. The items that match the text and the scope, once (today's index, `search.ts:61-90`).
2. **Only when a filter is set or the Filters panel is open:** each workspace's lineage index (§ 3) and each item's
   values. These are its classifications, status, systems and gaps, plus whether each condition holds. All are
   computed once per item. An unfiltered search does nothing new, so slice 39's measured margin (0.84–0.86 s on the
   preview) is not spent. The action's input gains `panel: boolean`.
3. A facet's counts: the items that pass the kind tab, every condition and every **other** facet, tallied by value,
   each item once per value (the prototype's `facetCounts`, L12122). That is O(items × facets), four facets.
4. The kind tabs' counts: the items that pass the text, the scope and every filter, per tab.
5. The first 200 as today.

**Assumption:** at four times KB (about 22,000 items, slice 39's step 1) steps 2 to 4 add tens of milliseconds on the
server. Step 4's bench says so, and the preview's bar is judged after the merge (S40-05).

### 8. Q8 – risks

- **The part:** `e2e/slice-40/` joins part 11 (`slice-30` to `slice-39`, 10:06 in the recut's run), by the recut rule.
  Part 2 is the longest at 13:05 (`docs/prd/chore-e2e-recut-parts.md:78-91`). **Assumption:** 6 to 8 specs, 2 to 3
  minutes, so part 11 stays under part 2. Part 11's heap peak was 1,366 MB.
- **The drawer on 390 px:** the drawer is the full width there (`w-[min(560px,100vw)]`, `src/ui/components/drawer.tsx:58`)
  and scrolls as one unit below the 48 px bar. Lineage and Impact add up to 6 + 8 layers of at most 12 and 10 chips.
  Under 600 px a layer's heading stacks above its chips, as the prototype does (L1746). `ui:check` at 390 px checks
  that nothing overlaps and no chip leaves the drawer (`overflow-wrap: anywhere` on a chip, L1699).
- **The chips are a look that does not exist yet:** `chipVariants` (D-89) is the nearest. Step 3 adds a node variant
  to `src/ui/components` (physical, logical, requirement and dashed edges, the current item), and the guard needs no
  change. The prototype's colour variables map to the app's tokens (fact: `--im-physical`, `--im-logical`,
  `--im-req` and their `-soft` values are in `src/app/globals.css`).
- **The margin on the preview is small** (AD-41: 0.84–0.86 s with the 150 ms wait). § 7 keeps an unfiltered search as
  it is. A filtered search and the drawer are judged after the merge. If they miss, the round trips are cut first on a
  `fix/` branch (the PRD).
- **The filters row above the results** is a new element above nothing heavy: the catalog has no canvas, so CLAUDE.md's
  rule against layout reads during a commit does not apply. The fold of "Filters · n" takes no measured width.
- **Nothing changes in InfoMapper's or InfoDocumenter's screens** (the PRD). § 2.3's new contribution function and
  § 2.12's state for a no-role reader are server code only, and the documents stay byte for byte the same.

### 9. Earlier specs and tests each step changes

| Step | Earlier specs or tests that change | Why |
| --- | --- | --- |
| 2 | none | a new pure function and its tests; nothing on a screen |
| 3 | `e2e/slice-39/S39-04.spec.ts` only if a case reads the old "Requirements" group's title (none found today); with C4 (b) the cases that count the drawer's groups | C4 |
| 4 | none | the filters appear only when opened; `catalog-page`'s unfiltered results are unchanged |
| 5 | none changed: slice 39's address cases are in `src/modules/infocatalog/domain/view.test.ts` (fact: the only test that imports `stateOf` or `addressOf`); they stay, and new ones are added | the new parameters |
| 6 | `scripts/bench-catalog.ts` and `e2e/slice-29/S39-measure.spec.ts` extended (the PRD); `scripts/ui-check.ts`' screen list gains the drawer with Lineage and Impact and the open filters | measurements and screens, not specs of the full run |

With C3 (b) instead, InfoCube's tab list and its catalog unit tests would change too.

### 10. The plan for steps 2 to 8

Each step ends with lint, typecheck, `npm test`, the touched specs as single files (nothing else running), and the
report.

2. **The lineage function.** `src/domain/model/lineage.ts` (§ 3: lineage, impact, the requirements by C1 with their
   reverse index, systems), its unit tests per kind (both directions, InfoCube on and off, calculated chains, draft
   mappings, the demo's Q4 table as cases), the Traceability equivalence test (Q2). The bench `scripts/bench-catalog.ts`
   gains the lineage index's build at KB's size and four times (a reference figure). The contribution's `feeds` (Q3).
   Draft PR into `dev`. No full run (C8 (a)).
3. **The drawer's Lineage and Impact.** The node chips in `src/ui/components`; the two sections in `item-drawer.tsx`
   after Characteristics; chips opening their items with "← Back" (C3's resolution of dimensional attributes); "DQ rule";
   12 and 10 then "+{n} more"; the empty texts; canvases (links only with a role) and documents (§ 2.3) in Impact;
   C4's group; `e2e/slice-40/S40-01.spec.ts` and `S40-02.spec.ts`.
4. **Facets.** "Filters · n ▾", the four chips with their pop-overs and live counts (§ 7), the kind tabs' counts,
   "Clear"; `S40-03.spec.ts`.
5. **Conditions, the query line and the address.** "+ Condition" with its dialog, the chips (green, orange, ✕), the
   query line with Copy, the address (§ 5); `S40-04.spec.ts` (with "has no requirement(kind = Data quality rule)" and
   personal data, a reload, a link in a new tab).
5a. **The `ui:check` false positive** (Łukasz, 28 November 2026; found in step 3): on its own `fix/` branch from `dev`,
   after step 5 and before step 6. The check learns that the drawer covers the page under it where its scrim shows
   (under 1,100 px), **and that an open pop-over (a facet chip's list, Radix's `[data-radix-popper-content-wrapper]`)
   covers the page under it** (Łukasz, 28 November 2026, after step 4), **and that a text cut with an ellipsis inside
   its clip is not "words run together" with the control beside it when the visible gap is at least the rule's minimum**
   (Łukasz, 29 November 2026, after step 5). Its own PR into `dev`; Łukasz gives the merge
   command; then this branch takes `dev`.
6. **The after checks.** `npm run ui:check` on the drawer and the filters (1,280, 1,440 and 1,920 px light and dark,
   390 px); the generated documents against `.data/ui-check/documents-before` (slice 37's compare); the bench on the
   local adapter and a local Postgres (a filtered search with facets and two conditions, the drawer for an entity with
   many attributes, KB's size and four times); a full run.
7. **Łukasz's acceptance** on `dev:pg` with the demo accounts (PRD § 6). No migration and no licence are needed:
   InfoMate holds `infocatalog` on `infomapper-dev` since slice 39's step 7a. **Stop** with what he saw.
**After the merge, the filtered search's cost** (Łukasz, 28 November 2026, after step 4's bench): the preview measurement
with the demo accounts includes a filtered search (`S39-measure`, extended); Łukasz checks a filtered search by hand on
KB on the preview; if either misses the 1 s bar, a `fix/` branch cuts the costs step 4 found (the items' facet values,
the counts; step 5 adds the items' layers for the conditions). No optimisation in the slice.

8. **Close.** D-92, AD-42 (or AD-41's note) and the notes (D-31, D-91, AD-33, D-89) quoted in full; CLAUDE.md (the
   lineage function, the contribution's `feeds` and `documentsIncludingAnchors`, the address), `inventory-prototype-vs-app.md`,
   `known-limitations.md`, `ideas.md`; one full run on the final commit. Merge and tag `slice-40` only on Łukasz's
   command. Then `S39-measure` (extended) on `dev`'s preview with the demo accounts only.

**For the manual acceptance (PRD § 6), the demo's expected answers** (**assumption**, from Q4 and § 6, checked by step
2's tests):
- "has no requirement(kind = Data quality rule)" with Personal data, kind Attributes, in Retail Co – DWH, keeps
  Customer.first_name, last_name and birth_date, and Customer Address.street. Customer.email has REQ-103.
- The same on Source columns keeps `fname`, `lname`, `dob` and `street_line1`. `email_addr` and `web_users.email`
  reach REQ-103.

### 11. Ideas (for `docs/ideas.md`, not in this slice)

- Focus on a column could light the requirements of the attributes it feeds, as C1 (a) does in the catalog. Today it
  lights only those linked to the column (`lit.ts:206`).
- A shared "Personal data" rule for tables (any column), if InfoMapper's own screens ever want the mark the catalog
  gets in § 6.

### Łukasz's answers (28 November 2026)

- **C1 to C8: option (a) each**, as recommended.
  - **Łukasz's own:** C1 (a requirement concerns an item when its scope holds it, by Focus's rule, plus a column or a
    table that a mapping reads into a scope attribute), C2 (Lineage follows mappings, calculations and dimensional
    mappings to their ends, both ways), C3 (a dimension attribute's chip opens its own measure or key, else its fact or
    dimension, resolved by InfoCube's contribution; no new kind or tab), C4 (the direct links' group becomes "Linked
    requirements (n)") and C6 ("No definition" only for the kinds whose definition the modeller writes).
  - **Claude's technical calls**, quoted for Łukasz's approval at the closing: C5 (InfoCube's kinds as InfoMapper's;
    no Lineage or Impact for classifications and stereotypes), C7 (filter values in the address as codes and folded
    names, never ids) and C8 (full runs in steps 6 and 8 only).
- **The corrections in section 2 are accepted**, including: Traceability stays as it is and a test proves the same
  answer; the port and the read do not change.
- **The PRD's "requirements by D-31's coverage rule"** is read everywhere as the requirement's scope (C1).

## Step 2: the lineage function (28 November 2026)

No screen. The PRD's "requirements by D-31's coverage rule" is read as the scope (C1).

**What was built:**
- **`src/domain/model/lineage.ts`**, `lineageIndex(requirementIndex, { entities, relationships, sourceTables })`, built
  once per workspace. It answers four questions for an item:
  - `lineageOf(target)`: the tables, columns, logical attributes, entities, dimensional attributes and requirements; the
    mappings and feeds it followed; the item itself (`self`); and `touched` (§ 2.5).
  - `impactOf(target)`: attributes fed, calculated, dimensional, entities, relationships and requirements (§ 2.4); `null`
    for a requirement or a relationship.
  - `requirementsOf(target)`: C1.
  - `systemsOf(target)`: for step 4's facet.

  A target is an entity, attribute, source table, source column, mapping, feed, relationship, concept or requirement.
  - **The reverse of the scope** is one map from each scope member to its requirements, built once from
    `RequirementIndex.scope`. Focus's rule adds a mapping whose attribute is in scope; C1 adds the columns and tables
    that mapping reads.
  - **The paths (C2)** follow mappings, calculation inputs and feeds both ways. Calculation users and fed targets come
    from the lookup, reversed once.
- **The contribution** (`src/domain/catalog/contribution.ts`) gains three optional fields:
  - `feeds(snapshot)`: InfoCube's `cubeCatalogFeeds`, `cubeRequirementFeeds` over its rows; none while InfoCube is off;
  - `lineage(snapshot)`: `LineageKinds`, with `target(item)` and `ref(node)`. InfoMapper's own are
    `coreLineageKinds` (`src/domain/catalog/lineage.ts`) and InfoCube's are `cubeLineageKinds`. A dimension attribute
    opens its measure or key, else its fact or dimension (C3). Classifications and stereotypes have no target (C5).
  - `documentsIncludingAnchors(state, anchors, viewer)`: InfoDocumenter's. It uses `documentsIncluding`'s rights and
    entity and table rule (`scopeIncludesAnchors`, shared with `scopeIncludes`).
- **The composition** (`src/compose/catalog.ts`):
  - `catalogFeeds`;
  - `catalogLineage(snapshot, requirements?)`: the index, an item's target and a node's ref. A document state's index
    may be passed in, so the drawer builds no second one (§ 2.12);
  - `catalogAnchorDocuments`.
- **Traceability, the drawer and the catalog's search are unchanged.**

**Deviations from the plan, with their reasons:**
1. **The contribution needs an item → target mapping too**, not only the feeds and a node's reference. InfoCube's
   measure and key items are keyed by their `cube_measure` and `cube_key` rows (`infocube/domain/catalog.ts:76-114`),
   not by their attribute. So `lineage(snapshot)` gives both directions.
2. **The function's input is the requirement index and three model lists**, not § 3's five parts. The index's lookup
   already holds the calculation inputs and the feeds (`calculationInputs`, `feedsOf`), so `derivations` and the feeds
   are not passed again.
3. **A calculated attribute of a fact or a dimension is in the "Dimensional attributes" layer**, not in "Calculated
   attributes". Each layer is one level: "Calculated attributes" holds logical ones only (demo: Fact Sales.net_amount
   is dimensional).
4. **No demo document holds a Traceability section.** So Q2's test builds Traceability (`buildTrace`, the matrix
   layout) over three sets of input and compares every (requirement, attribute) pair with the lineage's
   `requirementsOf`:
   - the whole demo model;
   - each of the demo's documents' own scopes, with "only in scope" on and off;
   - "Performance test" with its requirement cards.

   All three are equal.
5. **`systemsOf` reads the sources upstream directly**, memoised per attribute, instead of a whole lineage per item.
   The bench's first run gave 294.8 ms for every item at four times KB; after the change it is 34.6 ms. A unit test
   checks that the answer equals the lineage's tables' systems for every item.
6. **The bench's lineage figures are the local adapter's only.** The function is pure over the read, which is the same
   on both adapters (the port is unchanged). No `BENCH_PG` run was made in this step.

**Łukasz (28 November 2026):** the six deviations are accepted. They are Claude's technical calls, quoted at the
closing.

**Tests:**
- `src/domain/model/lineage.test.ts`, 26 tests: each kind's lineage and impact, InfoCube on and off, calculated chains,
  draft and in-review mappings, C1 at both levels, § 2.4, § 2.5, and the systems;
- `tests/catalog-lineage.test.ts`, 17 tests: Q4's demo table through `catalogLineage`, the demo's lineage and impact,
  C3 and C5 (every reference opens an item the catalog has), InfoCube off, the documents over several anchors equal
  to the union of `documentsIncluding`, and Q2 on the demo and the large model.

Lint and typecheck pass. `npm test`: 229 files passed and 2 skipped; 2,731 tests passed and 18 skipped (the contract
suites without a database). No spec changed. No full run (C8).

**The bench** (`npx tsx scripts/bench-catalog.ts`, local adapter, medians of 9 after a warm-up; reference figures, no
bar):

| What | KB's size (4 workspaces, 5,626 items) | Four times (10 workspaces, 21,904 items) |
| --- | --- | --- |
| The lineage's build for every workspace (requirement index with the feeds, lineage index, kinds) | 7.3 ms | 33.5 ms |
| One entity's Lineage and Impact (200 attributes) | 0.4 ms | 0.4 ms |
| Every item's requirements and systems (a filtered search's worst case) | 9.8 ms | 34.6 ms |
| For comparison, slice 39's page search "customer" (`catalogSearchView`, unchanged) | 38.2 ms | 148.7 ms |

## Step 3: the drawer's Lineage and Impact (28 November 2026)

PR 105's CI passed on step 2's commit `5e95748` (`check`, `migrations`, `smoke`) before this step's code.

**What was built:**
- **The drawer's view** (`src/modules/infocatalog/domain/lineage-view.ts`, pure, built on the server by
  `catalogItemView`):
  - `lineageViews` gives Lineage's layers (Source tables, Source columns, Attributes, Entities, Dimensional attributes
    while InfoCube is on, Requirements and rules) and Impact's layers (Attributes fed, Calculated attributes,
    Dimensional attributes, Entities, Relationships, Requirements and rules, Canvases, Documents), with the summary's
    total. Each layer has its count, its first 12 (Lineage) or 10 (Impact) nodes and how many more.
  - Each node has its name and the item it opens (`ref`), the item itself marked current, and "DQ rule".
  - The names are the prototype's: "{system} · {table}", "{table}.{column}", "{Entity}.{attribute}" (a dimension
    attribute's "{Dim}.{attribute}", C3), "{key} {name}", "{from} {label} {to}".
  - The texts: "Lineage" with "source → model → requirement"; "Impact" with "what depends on this"; "If it changes,
    {n} objects in {m} layers may be affected." (one object, one layer); "Nothing feeds or uses it yet."; "Nothing
    depends on it yet.".
- **`catalogItemView`** builds the document state once (§ 2.12). Its requirement index feeds the lineage
  (`catalogLineage(snapshot, state.requirements)`), and the state serves Context's documents and Impact's
  (`catalogAnchorDocuments`). Impact's canvases come from `canvasesShowing` over the item's own anchors and the
  affected entities.
- **The drawer** (`item-drawer.tsx`): Lineage and Impact come after Characteristics and before the connected items.
  - Each layer is a grid: its name and count in 124 px, its nodes beside it; under 600 px the name stands above them.
    Lineage has ↓ between its layers.
  - A node with an item is a button that opens it in the same drawer ("← Back" as before).
  - A canvas is a link with `from=catalog` for a reader with a role, else a plain name. A document is a link.
- **The look** is new shared parts in `src/ui/components/drawer.tsx` (D-89): `lineageNodeVariants` (physical,
  logical, requirement and dashed context edges; `current`; at least 24 px tall), `LINEAGE_LAYER`,
  `LINEAGE_LAYER_NAME`, `LINEAGE_ARROW`, `LINEAGE_MORE` and `LINEAGE_DQ`, from the prototype's `pf-lay`, `pf-node`,
  `pf-arr`, `pf-more` and `pf-dq`.
- **C4:** the direct links' group is "Linked requirements (n)" (`details.ts`).

**Deviations, with their reasons:**
1. **Earlier tests that changed:**
   - `e2e/slice-39/S39-04.spec.ts:56-58` asserted "no Lineage or Impact sections" (slice 39's rule). It now asserts
     that both sections are there.
   - `tests/catalog-drawer.test.ts:70` reads the group "Linked requirements" (C4).

   Step 1's table expected neither change: I had not found S39-04's assertion.
2. **Order inside a layer:**
   - Requirements are in the Requirements tab's order (by kind, then key: the requirement index's), not by key. So
     REQ-210, a data requirement, stands before REQ-103, a DQ rule.
   - Columns are sorted by their table, then their ordinal (`lineage.ts`). Before, they came in the order the rows
     were stored, which put `web_users.email` before `customers.fname`.
3. **One node per canvas in Impact**, even when the canvas is in two projects. The link opens it in the first project
   that shows it, as Context's order does.
4. **A relationship node opens only on the logical level.** A fact's or a dimension's relationships have no catalog item
   (slice 39, C2), so their nodes are plain names.
5. **The e2e fixtures** are new (`e2e/slice-40/fixtures.ts`): `seed` "full" by default (the demo with the star and the
   documents, `addSeedDemoData`), so that REQ-210's chain and Impact's documents are there.
6. **Two `ui:check` screens added** to `scripts/ui-check.ts`: `catalog-drawer-lineage` (Customer) and
   `catalog-drawer-impact` (`customers.email_addr`), each scrolled to its section in the drawer.

**Łukasz (28 November 2026):** the six deviations are accepted, including the two earlier tests changed with their
reasons. They are Claude's technical calls, quoted at the closing. CI passed on `6bfb7d5` (`check`, `migrations`,
`smoke`).

**Tests:**
- Unit: `tests/catalog-lineage-view.test.ts`, 11 tests: the layers' order and names, C3's nodes, DQ, C5, the limits on
  the big entity, Impact's layers, a reader without a role, the summary's forms. Lint and typecheck pass. `npm test`:
  230 files passed and 2 skipped; 2,742 tests passed and 18 skipped.
- e2e, as single files on the local adapter:
  - `e2e/slice-40/S40-01.spec.ts`, 7 tests: Customer; REQ-210 through the star; a requirement and a column; the big
    entity's "+{n} more"; nothing; a reader without a role; long names at 1,280 and 390 px.
  - `S40-02.spec.ts`, 5 tests: a column up to the canvases and the documents; Customer with InfoCube on; Order
    Line.quantity; a reader without a role; no Impact for a requirement, a relationship or a classification, and
    "Nothing depends on it yet.".
  - The touched earlier specs `S39-03`, `S39-04` and `S39-05`.

  All 29 passed in one run. A first run of S40-01 failed 2 tests on order (deviation 2); after the fix all 7 passed.
  No full run (C8).

**`npm run ui:check -- --label s40-step3 --only catalog-drawer --widths 1280,1920,390`**
(`.data/ui-check/s40-step3-20261128-2138/`): the four drawer screens at 1,280 and 1,920 px, light and dark, and 390 px
light. 0 overlaps, 0 text out of its control, 0 controls past the edge, 0 small targets and 0 cut text everywhere.
**One "words run together"** at 390 px on `catalog-drawer-lineage`: the node `customers.fname` against the kind tab
"Attributes" of the search page under the drawer. At 390 px the drawer covers the whole page, but the check knows only
the canvas's overlay side panel as something that covers (CLAUDE.md, "The check script"). So it is a false positive of
the check, not of the drawer. The rule is shared infrastructure: I propose a `fix/` branch (the drawer as a cover where
its scrim shows), not this slice. The screenshots show the layers, the ↓, the DQ tag and the dashed canvases and
documents in both themes.

**The drawer's bench** (`npx tsx scripts/bench-catalog.ts`, local adapter, medians of 9; reference figures):

| What | KB's size | Four times |
| --- | --- | --- |
| The drawer with Lineage and Impact, Customer (`catalogItemView`: one workspace's read, the details, the document state, Lineage, Impact) | 4.2 ms | 8.5 ms |
| The same, "Performance test"'s entity with 200 attributes | 15.1 ms | 23.5 ms |
| One entity's Lineage and Impact alone (200 attributes) | 0.4 ms | 0.4 ms |

## Step 4: the facets (28 November 2026)

PR 105's CI passed on step 3's commit `6bfb7d5` before this step's code. The `ui:check` fix is in the plan as step 5a
(§ 10; Łukasz's prompt called the plan § 12).

**What was built:**
- **The facets** (`src/modules/infocatalog/domain/facets.ts`, pure):
  - `workspaceFacetValues` gives each item's values:
    - Classification: a table's or a column's, a built-in one by its code, an own one by its folded name; "Personal
      data (PII)" when a name differs from its code.
    - Status: mappings, dimensional mappings and requirements, under their group's name; source columns Missing and
      Retired.
    - System: a table's or a column's own, else through the lineage's `systemsOf`, for attributes, entities, mappings
      and InfoCube's kinds (§ 2.8).
    - Gaps: "No definition" for C6's kinds. "Not mapped" for an attribute, measure or key that does not count as mapped
      or fed by the one rule (`countsAsMapped` with any mapping or feed), and for a column no mapping reads that is
      neither "not needed" nor retired.
  - `parseFilter` and `filtersOf` read the address's tokens (C7): `class:PII`, `class:~{name}`,
    `status:mapping.review`, `system:{name}`, `gap:nodef`. They are normalised; malformed ones are dropped; at most 20.
  - `facetAnswer` applies any within a facet and all across facets. A facet's counts take every other facet, the text,
    the kind tab and the scope. A value no item in scope has is dropped.
- **The search** (`search.ts`): `searchCatalog` takes the filter (`keep`), so the kind tabs' counts follow it;
  `textMatches` gives what the facets count over.
- **The server** (`catalogSearchView`): the facets only while the filters are open or one is set (§ 7). An unfiltered
  search runs as in slice 39. The action takes `filters` and `panel`.
- **The page** (`app/filters.tsx`, `catalog-page.tsx`):
  - "Filters · {n} ▾" under the search field, the values ticked as plain text joined by " · ", and "Clear" (a status
    reads "Mappings: In review").
  - "Filters" opens the four chips. Each chip is the shared filter chip, "Name" or "Name: v1, v2 +n", opening a Radix
    pop-over in `MENU_CONTENT`. Inside: its name, "Find a value" past 7 values, `Check` rows with their counts in bold
    (Status under its groups), "Nothing to pick in these results.", "Ticked values: any of them" and "Clear".
  - The address holds `f=` once per value. An answer whose filters the server cleaned writes its address again, and
    so does a first page whose address held such values.
  - `<main>` has `data-filters` for the specs.

**Deviations, with their reasons:**
1. **A value's longest text is 200 characters**, not § 5's 80. A source system's long name (S40-03's) is longer than 80,
   and its value was dropped as malformed. 200 is the search field's own limit (`QUERY_MAX`).
2. **Status is grouped in its pop-over** ("Mappings", "Requirements", "Dimensional mappings", "Source columns"). Mappings
   and requirements both have "Draft". The summary line says the group too.
3. **"Clear" on the line clears the filters only**, not the text or the kind tab (the prototype's clears all three).
   The PRD names the filters.
4. **The filters' line has a row of its own under 600 px**, above the scope's select. At 390 px its text was squeezed
   beside the select (seen in `ui:check`'s first run).
5. **An earlier unit test changed:** `src/modules/infocatalog/domain/view.test.ts`, whose states and addresses now have
   `filters: []` (the state's new field). Its assertions are unchanged.
6. **The filters' open state is the page's own**, not in the address. A reload or a link shows the values ticked in
   the line, with the chips shut.

**Łukasz (28 November 2026):** deviations 1 to 6 are accepted, including `view.test.ts`' change. They are Claude's
technical calls, quoted at the closing. Step 5a's fix also treats an open pop-over as a cover. The filtered search's
cost is checked after the merge: the preview measurement with the demo accounts includes a filtered search, Łukasz
checks one by hand on KB on the preview, and if either misses the 1 s bar a `fix/` branch cuts the items' values and
the counts; no optimisation now (§ 10).

**Tests:**
- Unit: `tests/catalog-facets.test.ts`, 11 tests: each kind's values, "Not mapped" without a column marked not needed,
  the tokens and the address, any and all, the counts, the tabs' counts, a value dropped. Lint and typecheck pass.
  `npm test`: 231 files passed and 2 skipped; 2,753 tests passed and 18 skipped.
- e2e, as single files: `e2e/slice-40/S40-03.spec.ts`, 5 tests:
  - each chip with its values and counts, a tick, the line, the chip and the tab's count;
  - a second chip's counts after the first, any within a chip, all across chips, and Clear;
  - a reload, a link in a new tab, unknown and malformed values dropped;
  - a scope change keeping "No definition" and dropping CRM;
  - long names at 1,280 and 390 px.

  The touched specs S39-01, S39-03, S39-04, S39-05, S40-01 and S40-02 ran as files: 41 passed. A first run of S40-03
  failed on the long name (deviation 1); after the fix all 5 passed. No full run (C8).

**`npm run ui:check -- --label s40-step4 --only catalog-filters --widths 1280,1920,390`**
(`.data/ui-check/s40-step4-20261128-2221/`), two new screens:
- `catalog-filters-open`: the filters open with Personal data and CRM ticked. 0 findings at every width and theme.
- `catalog-filters-popover`: System's pop-over open. 1 overlap and 2 targets under 24 px at 1,280 and 1,920 px; at
  390 px 0 overlaps and 2 small targets, 1 of them not spaced.
  - The overlap is the pop-over's WEB box against the kind tab "Dimensional mappings" under the pop-over.
  - The small targets are the pop-over's two 13 px check boxes. Their `Check` rows are the 24 px targets (D-89), and
    each box is "not spaced" only because of a control of the page under the pop-over.

  Both have the cause of step 3's finding: the check counts as covering only the canvas's overlay panel and dialogs,
  not the drawer or a pop-over. **I propose that step 5a's fix also counts a Radix pop-over
  (`[data-radix-popper-content-wrapper]`) as a cover**, for Łukasz to decide. The screenshots show the pop-over in both
  themes and the line on its own row at 390 px.

**The bench** (`npx tsx scripts/bench-catalog.ts`, local adapter, medians of 9; reference figures, no bar):

| What | KB's size (5,626 items) | Four times (21,904 items) |
| --- | --- | --- |
| The page's search "a", unfiltered (unchanged path) | 36.3 ms | 135.0 ms |
| The page's search "a", the filters open, none ticked | 94.4 ms | 289.2 ms |
| The page's search "a", Personal data and two gaps | 82.2 ms | 375.4 ms |
| The page's search "customer", Personal data and two gaps | 60.0 ms | 241.4 ms |
| Split: every item's facet values, each workspace's lineage built | 26.8 ms | 81.5 ms |
| Split: the facets' counts and the filter over every item | 13.6 ms | 61.4 ms |
| Split: the text match for "a" | 0.9 ms | 2.8 ms |

A filtered search costs about 60 ms more than an unfiltered one at KB's size, and 110 to 240 ms more at four times. The
split shows where: the values (the lineage built per workspace and every item's systems) and the counts (four passes
over every candidate). I did not optimise further (CLAUDE.md, The slice cycle, 6). On the preview a search was 0.84–0.86
s with 0.43–0.60 s on the server (AD-41), so at four times KB a filtered search could pass 1 s. S40-05's bar is
judged on the preview after the merge with the demo, which is far smaller; at KB's size the 60 ms leaves the margin.

## Step 5: the conditions, the query line and the address (28 November 2026)

PR 105's CI passed on step 4's commit `e76a0a6` (`check`, `migrations`, `smoke`) before this step's commit.

**What was built:**
- **The conditions** (`src/modules/infocatalog/domain/conditions.ts`, pure):
  - **The layers:** Has or Has no × a layer (Mapping; Requirement or rule; Relationship; Definition; Personal data) ×
    an optional "where":
    - a mapping's source system or status;
    - a requirement's kind, status, priority or name (by its key);
    - a relationship's other entity ("Related entity").
  - **`workspaceItemLayers`:** what each item has in each layer, or null where the layer does not apply (§ 2.6):
    - an entity's (a fact's, a dimension's) mappings are its attributes' (source mappings and InfoCube's feeds), and a
      concept's are its entities';
    - a column's and a table's mappings are those that read them;
    - requirements are the lineage's `requirementsOf` (C1), so an entity has its attributes' and a column those of the
      attributes it feeds;
    - relationships are an entity's (an attribute's through its entity) by their other end;
    - a definition counts only on C6's kinds;
    - personal data is as § 6's table, the column's by the built-in `PII` classification.

    Every value is any of the condition's; every condition and every facet must hold.
  - **The tokens** (C7): `c={has|no}.{layer}[.{field}:{v1}|{v2}]`, fixed values by key, names folded. A malformed one is
    dropped; at most 10 conditions of 10 values. A named value no item in scope has is dropped, and so is a condition
    whose every value went.
  - **The words:** `conditionLabel` ("Has no requirement or rule: kind Data quality rule"), and `queryLine`, the
    prototype's form. An example: `kind = attribute AND workspace = "Retail Co – DWH" AND has personal data AND has no
    requirement(kind = "Data quality rule")`. Several values read `in (…)`; a value is quoted unless it is one word.
- **The server** (`catalogSearchView`): the conditions next to the facets. The facets' counts take the conditions too.
  Each workspace's lineage is built once for both. While the filters are open the answer brings the dialog's named
  values (`conditionOptions`) and the query line.
- **The page** (`app/conditions.tsx`):
  - **The chips:** under the facet chips, each condition a chip of two buttons, its text (which opens "Change the
    condition") and ✕. Green with `--im-map` for "has", orange with `--im-warn` for "has no", at most 420 px, cut with
    its full text as its title. "+ Condition" is a dashed chip.
  - **The dialog:** the shared `Dialog`, "Add a condition" or "Change the condition", with the `Segmented` Has / Has no,
    "Layer" and "Where" (`Select` in a `Field`; "Any {layer}", "{field} is…"), the values as `Check` rows ("No values
    in these results."), the prototype's hint, Cancel and Add / Apply.
  - **The query line:** "Query", the line in `<code>`, and "Copy" ("Query copied."; the text itself in the toast if the
    clipboard refuses).
  - **The filters' line** counts and says the conditions too, a "has no" one in orange. "Clear" clears the facets and
    the conditions. The address holds `c=`, cleaned like `f=`. `<main>` has `data-conditions`.
- **The shared look** (`src/ui/components/chip.tsx`, D-89): `conditionChipVariants`, `CONDITION_EDIT`,
  `CONDITION_REMOVE` and `ADD_CONDITION`.

**Deviations, with their reasons:**
1. **A dimensional attribute's "mapping" is its dimensional mapping (feed),** its system its sources' and its status the
   feed's. InfoCube's kinds count as InfoMapper's (C5), and a fact's attributes have no source mapping (AD-36).
2. **The query line writes "has personal data"** where the PRD's example has a bare "personal data". Personal data is a
   condition here, and every condition reads "has …" or "has no …" (the prototype's form). A facet's value is written
   as `class = "Personal data (PII)"`, and the gaps as "has no definition" and "is not mapped".
3. **The query line and the dialog's values come only while the filters are open,** as the prototype draws them.
   Opening the filters also builds every item's layers for the dialog's values, so the open filters cost more than in
   step 4 (bench below).
4. **Earlier tests changed mechanically:** `view.test.ts`, the bench and the page's organization switch build states
   with `conditions: []` (the state's new field). No assertion changed.

**Łukasz (29 November 2026):** deviations 1 to 4 are accepted. They are Claude's technical calls, quoted at the
closing. Step 5a's fix also treats a text cut with an ellipsis inside its clip as apart from the control beside it, when
the visible gap is at least the rule's minimum (the cut chip at 390 px).

**Tests:**
- Unit: `tests/catalog-conditions.test.ts`, 12 tests:
  - the tokens and the address;
  - § 10's expected answers: attributes Customer.first_name, last_name, birth_date and Customer Address.street; columns
    fname, lname, dob and street_line1; Customer and Customer Address as entities;
  - each layer, and a column through C1;
  - the kinds a condition cannot apply to, under "has" and "has no";
  - dropped values, the label and the query line.

  Lint and typecheck pass. `npm test`: 232 files passed and 2 skipped; 2,765 tests passed and 18 skipped.
- e2e, as single files: `e2e/slice-40/S40-04.spec.ts`, 6 tests:
  - personal data with "has no requirement(kind = Data quality rule)" on attributes: the chips' colours read against
    the tokens, the orange line, the query line and Copy with the clipboard;
  - a column through C1, a chip changed to "has", ✕;
  - an entity with its attributes' requirements, and the facets with a condition;
  - a kind a condition cannot apply to (classifications and requirements to 0);
  - a reload, a link in a new tab, unknown values dropped;
  - a long requirement name at 1,280 and 390 px.

  The touched specs S40-01, S40-02, S40-03, S39-01, S39-03, S39-04 and S39-05 ran as files: 46 passed. A first run of
  S40-04 failed one test: it expected "No definition" offered when the condition had already left only Customer, which
  has a definition. A facet lists only values with items, as step 4 built it, so the spec was wrong. It now checks that
  Gaps says "Nothing to pick in these results." No full run (C8).

**`npm run ui:check -- --label s40-step5 --only catalog-conditions --widths 1280,1920,390`**
(`.data/ui-check/s40-step5-20261128-2247/`), two new screens:
- `catalog-conditions-open`: the filters open with "Has personal data" and "Has no requirement or rule: kind Data
  quality rule, Business rule", and the query line. 0 findings at 1,280 and 1,920 px in both themes.
  - At 390 px, **one "words run together"**: the second chip's cut text against its ✕. The check measures a text cut
    with "…" by its whole width, past its clip. The screenshot shows the "…", 10 px of padding and the ✕'s edge. I read
    it as the check's artifact, not a defect; it may go into step 5a's fix if Łukasz wants.
- `catalog-conditions-dialog`: the dialog open with Requirement or rule, Kind, Data quality rule ticked. 0 overlaps;
  5 check boxes under 24 px, every one spaced (WCAG 2.5.8's exception; their `Check` rows are the targets).

**The bench** (`npx tsx scripts/bench-catalog.ts`, local adapter, medians of 9; reference figures, no bar):

| What | KB's size (5,626 items) | Four times (21,904 items) |
| --- | --- | --- |
| The page's search "a", unfiltered (unchanged path) | 47.2 ms | 137.4 ms |
| The filters open, none ticked (now with the conditions' layers) | 129.5 ms | 377.0 ms |
| "a", Personal data and two gaps | 103.6 ms | 372.2 ms |
| "a", two conditions (has personal data, has no requirement(kind = DQ rule)) | 91.5 ms | 339.5 ms |
| "customer", two conditions | 74.4 ms | 299.2 ms |
| "a", a facet and two conditions | 81.9 ms | 337.6 ms |
| Split: every item's facet values | 25.1 ms | 70.7 ms |
| Split: every item's layers for the conditions | 44.2 ms | 111.1 ms |

A search with two conditions costs about 45 ms more than an unfiltered one at KB's size, and about 160 to 200 ms more
at four times. The new part is every item's layers (111 ms at four times). It joins the costs to check after the merge
(§ 10: the preview's filtered search, Łukasz's KB by hand, a `fix/` if either misses 1 s). No optimisation now.

## Step 5a: ui:check's covers (29 November 2026)

PR 105's CI passed on `686ab7c`. `fix/ui-check-cover` (PR 106) taught `npm run ui:check` that a drawer while its scrim
shows and an open pop-over cover the page under them, and that a text cut inside its clip ends at the clip's content box.
Łukasz merged it into `dev` as `85c6b9bcc73fad11d67be86c5e0189eb7796952a` (no tag); this branch took `dev` in
`9c593e3`.

## Step 6: the after checks (29 November 2026)

**`npm run ui:check -- --label s40-step6 --only catalog-drawer-lineage,catalog-drawer-impact,catalog-filters,catalog-conditions --widths 1280,1440,1920,390`**
(`.data/ui-check/s40-step6-20261129-0841/`): six screens (the drawer's Lineage and Impact, the filters open, a chip's
list, the conditions open, the condition dialog), 42 views. No overlap, no text out of its control, no words run
together, nothing past the edge, no text cut without an ellipsis, no page wider than the screen. Left, all within WCAG
2.5.8's spacing exception: the chip's list's 2 check boxes and the dialog's 5, 13 × 13 px and spaced; at 390 px the kind
tabs' row scrolls with its fade, as in slice 39.

**The bench** (`npx tsx scripts/bench-catalog.ts`, local adapter, medians of 9, nothing else running; reference
figures, no bar):

| What | KB's size (5,626 items) | Four times (21,904 items) |
| --- | --- | --- |
| The page's search "a", unfiltered | 37.3 ms | 145.0 ms |
| "a", the filters open, none ticked | 108.1 ms | 425.9 ms |
| "a", Personal data and a gap (two facets) | 110.4 ms | 395.2 ms |
| "a", two conditions | 88.6 ms | 353.6 ms |
| "a", a facet and two conditions | 84.0 ms | 349.9 ms |
| The drawer with Lineage and Impact, Customer | 3.9 ms | 9.2 ms |
| The drawer, the entity with 200 attributes | 17.4 ms | 17.4 ms |
| Split: every item's facet values | 20.8 ms | 75.1 ms |
| Split: the facets' counts and the filter | 15.7 ms | 64.6 ms |
| Split: every item's layers for the conditions | 37.7 ms | 117.1 ms |

A first run while `ui:check`'s server ran beside it gave about 1.5 times these; it is not counted. The local Postgres
side of § 10's bench is not run in this step (no `dev:pg`, Łukasz); the round trips are judged on the preview after the
merge (§ 10).

**The full run:** [E2E run 46239133767](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/46239133767) on
`9c593e3c25cab9b5f4d4b261aa23ee5ca2bf999d`, 15 min 47 s wall-clock: 988 passed, 16 skipped, 0 failed, 0 flaky, no
expected failures.

| Part | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Time (min) | 12.8 | 10.1 | 12.4 | 9.0 | 11.5 | 6.3 | 6.7 | 9.4 | 4.2 | 6.9 | 8.9 |
| Heap peak (MB) | 1,216 | 1,672 | 1,254 | 1,348 | 1,353 | 1,423 | 1,520 | 1,548 | 1,635 | 1,168 | 1,853 |

The highest heap peak is part 11's, 1,853 MB (slice 40's specs joined it), against the runner's restart threshold of
6,431 MB, and near the 2 GB at which CLAUDE.md's rule adds a part or recuts. The last part is not the longest (part 1,
12.8 min), so the recut rule does not apply.

## Step 7: Łukasz's acceptance (29 November 2026)

On `npm run dev:pg` with the demo accounts, from this branch at `79820d2`, following the list in step 6's report.
**Passed.** He checked:
- as Łukasz: Customer's Lineage (with "DQ rule") and Impact, a chip and "← Back", `customers.email_addr`'s Impact,
  REQ-103's Lineage, the big entity's "+n more", the four facets, the two conditions with their results on attributes
  and on source columns, the query line and Copy, a reload, a link in a new tab, and the switch of "Lighthouse Źródło
  programme" on and then off;
- as Anna, without a role, in Lighthouse Źródło programme: the no-role line, chips opening their items, canvases as
  plain text, no documents;
- the narrow window.

**His notes:**
1. Filtering is slow on `dev:pg`. As expected: it is judged on `dev`'s preview after the merge (§ 10).
2. Signing in at `127.0.0.1:3000` fails silently. Next.js blocks its development resources from that origin
   ("Blocked cross-origin request to Next.js dev resource /_next/hmr from 127.0.0.1"), so the page is never hydrated
   and the form only reloads. `localhost:3000` works. It gets its own `fix/` branch after the merge (`allowedDevOrigins`,
   development only); noted in `docs/known-limitations.md` now.

His test entity in Lighthouse Źródło programme stays in the demo data on `infomapper-dev`, with the switch off.

## Step 8: the closing (29 November 2026)

**Decisions** (`docs/decisions.md`), quoted in full in the report for Łukasz's approval:
- **D-92** InfoCatalog: dependencies and filters, with its note of the calls Łukasz made (C1, C2, C3, C4, C6, § 2's
  corrections, the cost judged after the merge, step 5a on its own branch, step 7's acceptance);
- **AD-42** One lineage function, with its note of Claude's technical calls for Łukasz's approval (C5, C7, C8 and the
  accepted deviations of steps 2, 3, 4, 5 and 5a);
- notes on **D-31** (the catalog reads a requirement's scope, not its coverage), **D-91** (the drawer's new sections,
  "Linked requirements", the filters), **AD-33** (the contribution's `feeds`, `lineage` and `documentsIncludingAnchors`)
  and **D-89** (the drawer's lineage parts, the conditions' chips, and the check script's covers, fix/ui-check-cover).

**Other docs:** CLAUDE.md (the slice's summary, the lineage function and the filters under InfoCatalog's extension
points, slice 40's e2e helpers), `docs/inventory-prototype-vs-app.md` (the rows built, the ones for later, slice 40's
deliberate differences), `docs/known-limitations.md` (the sign-in at `127.0.0.1:3000`, a filtered search's cost, Focus on
a column against the catalog's Lineage), `docs/ideas.md` (slice 40's follow-ups), `README.md` (the slice's paragraph and
its acceptance link).

**The full run** on this commit: its result is in the closing report (the acceptance doc is not changed after it, so the
run is on the final commit).

## After the merge: the measurement on `dev`'s preview (29 November 2026)

**How:** `e2e/slice-29/S40-measure.spec.ts` (new, `MEASURE=1` only, beside S39-measure and timed the same way) against
`dev`'s preview at `bb6bfe2` (the merge), through the Protection Bypass for Automation that `playwright.pg.config.ts`
sends, from the laptop's headless Chromium: `MEASURE=1 PG_BASE_URL=<dev's preview> npx playwright test --config
playwright.pg.config.ts S40-measure`. The demo accounts only (`lukasz@infomate.pl`, `anna.nowak@infomate.pl`), the whole
InfoMate organization in scope; nothing written, no switch or Vercel variable changed (the filters and conditions are
the page's address). 2 tries discarded, then 7 counted. "Shown" is from the last keystroke (which includes the search's
150 ms wait) or the click until the answer is on the screen: the rows of the words typed (with the Filters open, their
chips too); in the drawer, the item with its Lineage and Impact.

| What | Shown, median (fastest–slowest) | The action's request, median | Over 1 s | Slice 39 on the preview, shown | 1 s bar |
| --- | --- | --- | --- | --- | --- |
| Łukasz: "customer", plain | **853 ms** (843–866) | 431 ms | 0 of 7 | 859 ms | met |
| Łukasz: "a", plain | **860 ms** (855–877) | 400 ms | 0 of 7 | 862 ms | met |
| Łukasz: "a", the Filters open | **864 ms** (858–885) | 446 ms | 0 of 7 | – | met |
| Łukasz: "a", one facet (Classification: Personal data) | **853 ms** (835–854) | 459 ms | 0 of 7 | – | met |
| Łukasz: "a", two conditions (has personal data, has no requirement(kind = Data quality rule)) | **850 ms** (842–859) | 581 ms | 0 of 7 | – | met |
| Łukasz: the drawer, Customer | **432 ms** (404–445) | 329 ms | 0 of 7 | 440 ms (an item, Customer, without Lineage and Impact) | met |
| Łukasz: the drawer, Performance test's Wide Customer Profile (200 attributes) | **926 ms** (906–936) | 414 ms | 0 of 7 | – | met |
| Anna: "customer", plain | **844 ms** (843–1,375) | 484 ms | 1 of 7 | 845 ms | met |
| Anna: "a", plain | **850 ms** (839–862) | 400 ms | 0 of 7 | 849 ms | met |
| Anna: "a", the Filters open | **866 ms** (855–876) | 434 ms | 0 of 7 | – | met |
| Anna: "a", one facet | **838 ms** (833–843) | 465 ms | 0 of 7 | – | met |
| Anna: "a", two conditions | **846 ms** (832–862) | 500 ms | 0 of 7 | – | met |

**Verdict: the preview meets S40-05's 1 s bar.** Every filtered search's median is 838 to 866 ms, the same as a plain
search's (844 to 860 ms) and as slice 39's (839 to 862 ms): the filters' extra server work (on the local bench 50 to
70 ms more than a plain search at KB's size) disappears into the request's 400 to 580 ms, which the round trips dominate;
two conditions add the most, about 100 to 180 ms to the request, and still answer in under 0.9 s. The drawer with
Lineage and Impact answers Customer in 432 ms, as slice 39's drawer without them (440 ms). **The narrowest figure is the
200-attribute entity's drawer, 926 ms:** its request is 414 ms, so about 0.5 s is spent in the browser after the answer,
drawing a drawer with 50 attributes in its group and the lineage's layers (Customer's takes about 0.1 s); it meets the
bar with 74 ms to spare and was not diagnosed further. 1 of the 84 counted tries was over 1 s (Anna's "customer",
1,375 ms), read as the preview's occasional slow answer, as in slice 39. No `fix/` is needed. Łukasz's own check of a
filtered search on KB is still to come (§ 10).
