# Slice 45 – InfoCatalog: completeness and filters

Status: **proposed** (6 December 2026); **acceptance criteria S45-01 to S45-07 accepted by Łukasz on 6 December 2026**.
The last slice of InfoCatalog 2 (slice 42: the catalog entry, D-94; slice 43: a concept's definition, D-95; slice 44:
responsibility and catalog editors, D-96, AD-45). **Light path** (CLAUDE.md, "The slice cycle", 2) as an assumption:
no migration, no local file format, no shared infrastructure; everything is computed on read inside InfoCatalog. Step 1
confirms the path. Branch `slice/45-infocatalog-completeness-and-filters`, from `dev`. PRD file:
`docs/prd/slice-45-infocatalog-completeness-and-filters.md`; step 1 writes `docs/prd/slice-45-acceptance.md`. Test
regime: CLAUDE.md, "Testing". The slice number 45 was reserved for this slice (slices 46 and 47 took the next ones).

**One file in Łukasz's Downloads folder** (The slice cycle, 3): this PRD (SHA-256 given in the prompt). **No prototype
change:** the repository's prototype is InfoCatalog's iteration 11 since slice 44 (SHA-256 `89096a7c…442c`); this slice
takes from its `PLAT` block only completeness (its checks per kind, the meter, the section of checks and the facet
Completeness), the facet Tag, the catalog-entry condition, tags in the lineage table and the exports, and Markdown's
Completeness section. Only the parts named here.

Written from round A7 (`claude/infocatalog-decision-rounds.md`, A7.1, A7.4, A7.5, A7.7; not in the repository, so this PRD
quotes what it needs), the split of 1 December 2026 (`claude/infocatalog-2-criteria.md`: this slice was planned there as
"InfoCatalog: completeness and filters"), the criteria agreed with Łukasz on 6 December 2026, slices 40 to 44's PRDs and
decisions (D-91 to D-96, AD-41 to AD-45); **without reading the code**. Facts and assumptions are marked; every
assumption is checked in step 1.

## 1. Why

InfoCatalog answers three questions about an object (A3): what it is, where it comes from, who answers for it and can I
trust it. Slices 42 and 44 added the description, examples, tags, owner and steward. What is missing is the answer to
"can I trust it": a short, honest measure of what a reader would need and what is still missing, and the filters to find
the gaps across a workspace. Łukasz's KB will show many gaps at first (no requirements yet, technical attributes not
fed); that is the point: the catalog shows where the model is not yet trustworthy.

Decisions taken before this PRD (Łukasz, 1 to 6 December 2026):
- **A7.4 (1 December):** completeness counts what is needed to trust an object; the catalog description is an extra and
  not counted. The checks per kind are in section 2. No completeness for mappings, relationships, concepts, source
  systems or InfoCube objects. Shown as in the prototype: the meter ("4/5"), the section of checks (✓ / ○, with where
  each gap is fixed) and the facet Completeness (Complete / Missing 1 / Missing 2 or more).
- **A7.1 (1 December):** catalog tags are one list per organization; in the filters they are a group of their own next
  to the classifications.
- **A7.5 (1 December):** InfoCatalog 2 holds, besides what slices 42 to 44 built, the facets Tag and Completeness, the
  conditions on the catalog layers, the lineage table's tags and Markdown's Completeness section.
- **Slice 44's "Not in this slice" (2 December):** owner, steward and tags join the results' and the lineage table's
  exports in this slice.
- **The acceptance criteria S45-01 to S45-07** (6 December): accepted as written in section 6.

## 2. What to build

### Completeness: the checks (S45-01)

One pure function in InfoCatalog's domain (*assumption:* `src/modules/infocatalog/domain/completeness.ts`), over the
item and what the catalog's read already holds (the workspace's snapshot, its entries, the people from AD-45's
`responsibilityIndex`, the lineage function, AD-42), returning per item its checks, each `{ key, met, fixHint }`, or
nothing for a kind without completeness. Computed on read, never stored (as AD-45's people).

| Kind | Checks (in this order) |
| --- | --- |
| Entity (logical) | Definition · Owner · Data steward · Every attribute fed |
| Attribute (logical) | Definition · Fed · Owner · Data steward · A rule (only when it holds personal data) |
| Source table | Description · Owner · Data steward · Used by the model |
| Source column | Description · Owner · Data steward · Used or marked not needed |
| Requirement | Owner · Data steward · Traced |

- **Definition:** the model's definition is not empty (D-42's text copy).
- **Description** of a table or a column: met by the source's comment from the import **or** by the catalog entry's
  description (A7.4).
- **Owner, Data steward:** met by the effective value, own or inherited (D-96's chains); a requirement's owner is the
  model's (`requirement.owner_name`), its steward its own.
- **Fed** (an attribute): *assumption:* the same rule as slice 40's gap "Not mapped" (S40-03): mapped, calculated by
  D-73's rule, or fed by a dimensional mapping. **Every attribute fed** (an entity): every attribute meets "Fed"; an
  entity without attributes meets it (*assumption*).
- **A rule** (an attribute holding personal data by S40-04's rule, its Personal data flag): a linked requirement whose
  kind is a data quality rule (*assumption:* the requirement kind the app calls "Data quality rule", D-31's links,
  direct or through its entity as D-31 counts them; step 1 lists the kinds and proposes). Not a check at all on an
  attribute without personal data, so such an attribute has four checks.
- **Used by the model** (a table): at least one of its columns is an input of a live mapping. **Used or marked not
  needed** (a column): an input of a live mapping, or "Not needed" (slice 7b).
- **Traced** (a requirement): it has at least one live link to the model (D-31's items).
- **The fix hints** (*assumption, the prototype's wording to check in step 1*): Definition "InfoMapper"; Description
  "the source's comment, or the catalog entry"; Owner and Data steward "the catalog entry, or its {entity, table or
  system}" (a requirement's owner "InfoMapper, on the requirement"); Fed and Every attribute fed "InfoMapper: a mapping
  or a calculation"; A rule "InfoMapper: a data quality rule linked to it"; Used "InfoMapper: a mapping"; Used or marked
  not needed "InfoMapper: a mapping, or Not needed"; Traced "InfoMapper: link it to the model".

### The meter and the section (S45-01)

- **The drawer's header:** a meter "{met}/{total}" next to the item's marks (the prototype's place), for the five kinds;
  its title lists what is missing (*assumption*).
- **The section "Completeness"** in the drawer (*assumption:* after Responsibility, before Lineage; the prototype's
  order), one row per check: ✓ met, ○ missing with its fix hint; for everyone who reads the item, in the details window
  too (AD-43); nothing to write there.
- **The results:** "{met}/{total} filled" among an item's marks **only when something is missing**; a complete item
  shows nothing more.
- A change in InfoMapper (a definition, a mapping) or in the catalog (an owner) shows on the next read, as everything
  else the catalog computes.

### The facet Completeness (S45-02)

- After "Owner or steward" (*assumption*): **Complete · Missing 1 · Missing 2 or more**, live counts that respect every
  other filter, the kind tab and the scope, as slice 40's facets; several values: any. Items of kinds without
  completeness are not counted under any value and drop out when the facet is used (*assumption*, as the prototype).
- In the address and the query line (*assumption:* `completeness = complete`, `completeness in (missing 1, missing 2 or
  more)`).

### The facet Tag and the catalog-entry condition (S45-03)

- **The facet "Tag"** right after Classification (A7.1): the organization's tags used by entries in scope, live counts,
  several values: any; in the address and the query line (`tag = "Core"`). Slice 42's tags are on every kind with an
  entry.
- **The condition layer "Catalog entry"**: Has / Has no catalog entry (an entry exists, whatever it holds), green or
  orange chips as slice 40's; the query line says `has catalog entry` / `has no catalog entry`. *Assumption:* no
  "where" on this layer.

### Exports and the lineage table (S45-04)

Slice 41 (D-93, AD-43): the results' export and the lineage table's export as CSV and Markdown; the lineage table's
"Show" picks its columns.

- **The results' export** gains Owner, Data steward and Tags (the effective owner and steward, "Not set" or empty as
  slice 41's empty values; tags joined by "; " in CSV and ", " in Markdown, *assumption*).
- **The lineage table's "Show"** gains "Tags" (per row's object, *assumption:* the tags of the object the row's main
  column names; step 1 proposes for a row that spans several objects) and its exports carry what "Show" shows, owners
  and stewards included (*assumption:* "Owner" and "Data steward" columns in "Show" too, off by default).
- Generated documents of InfoDocumenter are untouched (A7.7: catalog content never goes there).

### Markdown of an item (S45-05)

- **"## Completeness"** after "## Catalog" (*assumption*, A7.5's order: Responsibility, Catalog, Completeness): the
  meter "{met} of {total} filled" and one line per check, "- ✓ {check}" or "- ○ {check}: {fix hint}"; for the five kinds
  only; escaped as other text.

### Performance (S45-06)

Slice 44's bench: at four times KB's size on a local Postgres the filtered search's median was 890 ms, 110 ms under the
1 s bar; the people cost the index 61 ms at that size.

- Completeness runs where the people run (in the catalog's index over the read, AD-45), once per item, with no second
  read; an entity's "Every attribute fed" reads its attributes' results, not the lineage again (*assumption*).
- **The bench** (`scripts/bench-catalog.ts`) gains a search with the Completeness facet and one with the Tag facet, at
  KB's size and four times; the figures are reported against slice 44's (reference figures; the 1 s bar is judged on
  dev's preview at KB's size, S45-06).
- **If the bar is at risk** (step 1's measurement or the bench): the round trips are cut first, on a `fix/` branch
  (AD-41's plan); step 1 says what it would cut and whether completeness can be computed only for the page of results
  and the facet's counts.

### Not in this slice

Owner proposals and catalog notes (InfoCatalog 3); notifications; managing the tag list (rename, merge); completeness
for systems, mappings, relationships, concepts or InfoCube's objects; a completeness score in InfoMapper's own screens;
weights per check; saved filters.

## 3. Data model

**None.** No migration, no local file format, no new table or column; no Vercel, GitHub or Supabase settings. **Demo
seed:** unchanged unless step 1 finds the demo shows no complete item and no item with two gaps; then one demo step
(never `pg:seed`) to show all three facet values.

## 4. Sources

- Decisions: A7.1, A7.4, A7.5, A7.7; D-31, D-42, D-73, D-91 to D-96, AD-33, AD-41 to AD-45; slice 7b's "Not needed";
  S40-03 (the gap "Not mapped"), S40-04 (personal data).
- Slices 40 to 44's PRDs and acceptance docs; `scripts/bench-catalog.ts`.
- The prototype (iteration 11): the parts named at the top.

## 5. Steps

Stop after each step; wait for Łukasz.

1. **Reconnaissance and check.** Copy this PRD from Downloads into `docs/prd/` and check it with `cmp` and SHA-256 (stop
   if it differs). Answer Q1–Q8 in `slice-45-acceptance.md`: facts with file and line, where the PRD is wrong or costs
   more, a proposal for each item, which questions are Łukasz's; the bench's figures on `dev` before any change (the
   reference); the plan for step 2; the path confirmed. Reproduce on the demo; never open, write or measure KB (its
   counts only from a copy of a backup). No application code.
2. **Build, check and close.** The items; unit tests (every check per kind, the facet's counts, the condition, the
   exports' columns, Markdown's section), e2e specs (a spec per criterion), the bench after, `npm run ui:check` (the
   meter, the section, the two facets, the condition, the lineage table's "Show"; 1,280 to 1,920 px light and dark, 390
   px), lint, typecheck, `npm test`, the full run; the docs and decisions quoted in full (section 8); the manual
   acceptance steps (on the deployed dev, on KB, as Łukasz did for slices 44 and 47). **Stop.** Merge into `dev` and tag
   only on his command.

## 6. Acceptance criteria

Łukasz's criteria (accepted 6 December 2026).

| ID | Criterion |
| --- | --- |
| S45-01 | **The meter and the section of checks.** An item of the five kinds shows a meter ("4/5") next to its marks in the drawer's header, and "4/5 filled" among its marks in the results when something is missing. A section in the drawer lists the checks (✓ / ○) and says for each gap where it is filled (e.g. "InfoMapper", "the catalog entry, or its table or system"). Inherited values (owner, steward) count as met. |
| S45-02 | **The facet Completeness:** Complete / Missing 1 / Missing 2 or more, with live counts as the other facets, in the address and the query line. |
| S45-03 | **The facet Tag and the catalog layer's condition:** the facet Tag (the organization's tags in scope) and the condition "Has / Has no catalog entry". |
| S45-04 | **Exports:** owner, steward and tags in the results' and the lineage table's exports (CSV, Markdown), and tags in the lineage table's "Show". |
| S45-05 | **An item's Markdown:** the section "## Completeness" with the list of checks. |
| S45-06 | **Performance.** A search with filters (the Completeness facet included) within 1 s on the preview at KB's size. The bench at four times KB's size gives a reference figure. If the bar is at risk, the round trips are cut first, on a `fix/` branch. |
| S45-07 | **Nothing breaks.** No migration. InfoMapper and InfoDocumenter unchanged. Earlier tests pass or are listed with their reason. CI and the full run before the merge. |

**Manual acceptance** (Łukasz, on the deployed dev, on KB): an attribute with personal data (`Building.RecordedBy`):
"A rule" missing, its hint; an entity with an unfed attribute; a table and a column whose description comes from the
import's comment; a column marked Not needed counting as met; owner and steward met by inheritance from GEDA; the facet
Completeness's three values and their counts against the results; the facet Tag after setting a tag; "has no catalog
entry"; the results' CSV and Markdown with Owner, Data steward and Tags; the lineage table's "Show" with Tags; an item's
Markdown with "## Completeness"; a filtered search on KB within 1 s.

## 7. Questions for step 1

- **Q1. The checks.** Each check's facts (definition text, the source comment's field, "Not needed", the lineage
  function's "fed", D-31's links); the requirement kind for "A rule" and whether a rule linked to the entity counts;
  an entity without attributes; the fix hints' wording against the prototype.
- **Q2. Where it runs.** The function's place and inputs; whether the catalog's read holds everything (as AD-45's people
  did); the cost per item and for an entity's "Every attribute fed"; whether the search index computes it for every item
  or only what the page and the facet's counts need.
- **Q3. The drawer.** The meter's place among the marks, the section's place in the drawer and in the details window,
  390 px.
- **Q4. The facets and the condition.** The facets' order (Tag after Classification, Completeness after Owner or
  steward), kinds without completeness under the facet, the address and the query line's words, the condition layer and
  its words; the earlier specs that count facets or conditions.
- **Q5. Exports and the lineage table.** The results' export's new columns and their empty values; "Show"'s Tags,
  Owner and Data steward for a row of several objects; CSV and Markdown escaping; slice 41's specs and fixtures.
- **Q6. Markdown.** The section's place, its words, the meter's line.
- **Q7. Performance.** The bench's figures on `dev` before any change; the expected cost; what would be cut if the bar
  is at risk.
- **Q8. Risks.** The full run's part for `e2e/slice-45/` (part 12, slice-41 onwards); slice 42 to 44's specs that assume
  no completeness or no Tag facet; anything that changes the light path.

## 8. Decisions (proposals) and docs

Quoted in full at the closing for Łukasz's approval; proposals for step 1 to correct.

- **D-xx (new, the next free number): InfoCatalog, completeness and filters** (slice 45): the checks per kind and what
  meets each, the meter, the section and the results' mark, the facet Completeness, the facet Tag, the condition on the
  catalog entry, the exports' new columns and the lineage table's "Show", Markdown's Completeness section; A7.1, A7.4,
  A7.5.
- **Notes or a new AD:** completeness computed on read beside the people (AD-45), its cost and the bench's figures;
  D-91 (the two facets and the condition), D-93 (the exports and Markdown's section), D-94 (the entry's tags in a facet).
- Docs: `decisions.md`, CLAUDE.md (if a new read or helper), `inventory-prototype-vs-app.md`, `known-limitations.md`,
  `ideas.md` (what this slice leaves: weights, completeness in InfoMapper's screens, managing tags), README if needed.

## 9. Left for later

InfoCatalog 3: owner proposals and catalog notes. Managing the tag list. Completeness in InfoMapper's own screens (e.g.
a card's mark) and for more kinds. Saved filters.
