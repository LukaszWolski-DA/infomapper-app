# Help 5a, chapter J: InfoCatalog (7 topics)

Status: **draft for Łukasz** (16 December 2026). Help 5 is split (Claude, 16 December): **5a = J InfoCatalog (this file)**,
5b = K People, roles and settings + L Data Vault 2.0. Same form as Help 1 to 4c. Written from `dev` at `6ecc36d` (after
fix #169). Labels read in the code: `src/modules/infocatalog/app/` (`catalog-page.tsx`, `filters.tsx`, `conditions.tsx`,
`item-drawer.tsx`, `lineage-table.tsx`, `exports.tsx`, `entry-box.tsx`, `responsibility-box.tsx`, `completeness-box.tsx`,
`editors.tsx`), `domain/facets.ts`, `domain/responsibility-view.ts`, `domain/completeness.ts`; `src/domain/catalog/`;
`src/app/_panels/left-panel.tsx` and `tree-data.ts` (a concept's definition); decisions D-91 to D-96, D-99. **[CC: check]**
marks what CC confirms; **[seed]** what the example needs. Decisions are numbered **D-J**.

## Findings from the code (facts)

1. **The planned topic «Proposals from InfoCatalog to InfoMapper» is not built.** Proposals are InfoCatalog 3, an idea in
   `docs/ideas.md`. As with «a canvas in a new window» (D-F2), it leaves the still-to-come list; its topic comes with the slice
   that builds it (D-J2). Chapter J has **7** new topics, not 8.
2. **The example's catalog today:** entries on three entities (Customer, Rental, Station), each with a description, two
   made-up examples, tags (#customer #personal-data, #rental, #station), Owner «Operations team», Data steward «Sam Reviewer».
   **No catalog editor.** **No concept has a definition** (Customer, Rental, Fleet, Stations). The workspace is shown in
   InfoCatalog. A help place opens the example's catalog with an entity that has an entry open (`places.ts:130`).
3. **Search:** «What are you looking for?», `Where to search` (the organization or one workspace), `Kinds` tabs with counts,
   «Nothing found», «Browse all …», the first 200, five ranking tiers; «#» searches tags (D-91, D-94).
4. **Filters and conditions** (D-92): `Filters · {n} ▾` with the facets Classification, Tag, Status, System, Owner or steward,
   Completeness, Gaps («Ticked values: any of them»); `Add a condition`: `Has` / `Has no`, a `Layer`, `Where` (e.g. a
   requirement's priority or status); the `Query` line with `Copy` («Query copied.»); all of it in the address (`f=`, `c=`).
5. **The drawer:** Characteristics, the Catalog box («written in InfoCatalog»), Responsibility, Context («Canvases that show
   it», «Documents that include it»), Lineage, Impact, Completeness; `Open in InfoMapper`, `Open in a window` / «Details window ↗»
   (a second screen, D-93), `Previous item` / `Next item`.
6. **The lineage table** (D-93): the tab `Lineage table`; `Start from` (`This item`, «Everything in the scope»), `Quick picks`,
   `Columns · n ▾`, `Show ▾` (Tags, Owner and steward, Personal data, …), `Related to` («The entity and the entities related to
   it directly»), «Filter the rows», three-state sort, gaps as breaks; the first 500 rows; `Markdown` and `Download .csv`.
7. **Responsibility** (D-96): Owner and Data steward («· a person or a group»), «set here» or «inherited from» along system →
   table → column and entity → attribute; a mapping shows its target attribute's; a requirement's owner «from InfoMapper (the
   requirement's owner)»; `Set owner and steward`. **Catalog editors**: granted in InfoMapper's «Organization settings…» by
   owners and admins, write catalog content in every workspace they find; InfoCatalog's read-only «Catalog editors».
8. **Completeness** (D-99): a meter and «{met}/{total} filled»; the checks by kind (Definition, Description, Owner, Data steward,
   «Fed (mapped or calculated)», «Every attribute fed», «Personal data covered by a rule», «Used by the model», «Used, or marked
   not needed», «Traced to the model»), each missing one with where to fix it («InfoMapper: a mapping or a calculation», «the
   catalog entry», …); the facet Completeness.
9. **A concept's definition** (D-95): InfoMapper's Model tab, a concept's ⋯ menu «Write a definition…» / «Edit definition…» (for
   those who may rename it), the shared rich text dialog, one undo step; the browser's tooltip on the concept's name; InfoCatalog
   shows it as the concept's «Definition»; InfoDocumenter prints it (Model overview, the dictionary's concept headings); Model
   readiness's first check «Concepts without a definition».
10. **The example's readers** do not write in the catalog (no `Edit catalog entry`, no `Set owner and steward`). [CC: check]

## The example's story for chapter J (to approve first)

| # | Addition | Why (topic) |
| --- | --- | --- |
| 1 | **Definitions of the four concepts** (Customer, Rental, Fleet, Stations), one or two sentences each, by Alex, before the sign-off [seed: Claude's drafts below]. | J7 a concept's definition; the dictionary's and the sign-off package's Model overview print them |
| 2 | **A catalog entry on the source system FLEET**: Owner «Fleet maintenance team», Data steward «Alex Modeller», no description. Its tables and columns inherit both. | J5 inheritance along system → table → column |
| 3 | **A catalog entry on the attribute Customer.email**: a description («The address the rider signed up with; also where receipts go.»), tag #personal-data; no examples (personal data's examples are hidden from readers anyway). | J1 an attribute's entry; the personal-data rule; J6 a complete attribute |
| 4 | **Sam Reviewer a catalog editor** of the example's organization. | J5 the read-only «Catalog editors» |
| 5 | Bike, Bike Model and the other entities **keep no entry**: their completeness shows what is missing and where to fix it. Named on J6 as the catalog's natural state, not a model gap. | J6 |
| 6 | **No new project or canvas**: chapter J's topics are guides whose places are catalog addresses (D-J1). | |

Concept definitions (drafts, [seed]):
- **Customer** — «People and companies who ride with us or may ride: their accounts, how to reach them and who referred them.»
- **Rental** — «Everything about a ride: when and where it starts and ends, what it costs, and what we plan from rides.»
- **Fleet** — «The bikes, their models, their repairs and their visits to the workshop.»
- **Stations** — «The docking stations, how many bikes stand at each over the day, and the weather around them.»

Dates: before the sign-off where the baseline holds them (concept definitions); catalog entries and editors are not in a baseline.
Compare *Stage 1 sign-off* with Now still nine changes, *Hand-over to developers* with Now «No changes.». [CC: confirm, incl.
whether a concept's definition is one of Compare's kinds]

**Texts that change** [CC: list them all]: the InfoCatalog module topic (its related «The catalog entry», «Dependencies and
lineage» become links); InfoDocumenter topics that print the Model overview (concept definitions now shown); Model readiness's
first check in the dictionary («Concepts without a definition» now passes) [CC: which document has Model readiness]; the
portfolio's Help line.

---

### J1 The catalog entry (`j_entry`, guide)

**Lead.** A catalog entry is what InfoCatalog adds to a model item for the people who use the data: a description in practice,
examples and tags. The model's own name and definition stay as the modeller keeps them.

**The problem.** A definition says what a thing is; people also need to know how it is used, what a typical value looks like
and what it is called in the business. The modeller should not have to write that, and readers should not have to edit the
model to add it.

> **Rule of thumb.** The definition says what it is; the catalog entry says how people use it.

**How to do it in InfoMapper.**
1. In InfoCatalog, open an item: the drawer shows its Characteristics and the Catalog box («written in InfoCatalog»).
2. `Edit catalog entry`: `Description` («What it means in practice, how people use it, known quirks…»), `Examples` (`Value`,
   `Note`, up to 10), `Tags (comma between them)`, up to 20. `Save`: «Catalog entry saved.»
3. Who writes: the workspace's Owners, Admins and Modelers, and the organization's catalog editors.
4. Personal data: examples are refused as real values and hidden from readers who may not see them. [CC: the exact rule]
5. The entry is never shown in InfoMapper, a baseline or a document.

**In the example.**
1. **Open the example on this topic.** → The example's catalog, Customer open.
2. **Read the Catalog box.** → «Someone with an account in the booking app, whether they have ridden yet or not.», tags
   #customer #personal-data.
3. **Open `Show examples`.** → Two made-up customers. [CC: the control's name]
4. **Open the attribute email** (from Customer's attributes). → Its own entry: the description and #personal-data; no examples.
5. **Look for `Edit catalog entry`.** → Not there for the example's readers (for those who edit the catalog; the example's
   readers see the result only).

**Open in example:** the catalog, Customer.

**Good to know.**
- **The definition in two places.** The model's definition is shown above the entry; do not copy it into the description.
- **Tags across workspaces.** One tag list per organization: the dialog suggests tags already used.
- **Undo.** An entry follows its model item when it is deleted and comes back with it, but saving an entry is no undo step.

**Related topics.** InfoCatalog · Owner, steward and editors · Completeness · Search and filters.

---

### J2 Search and filters (`j_search`, guide)

**Lead.** InfoCatalog searches every word of names, definitions, descriptions and tags across the workspaces you may read, then
narrows the results by facets and conditions.

**The problem.** "Where do we keep the customer's e-mail?" has answers in several workspaces, in entities, attributes and source
columns. A search across all of them, narrowed by "personal data" or "has no owner", answers it without knowing where to look.

> **Rule of thumb.** Search wide, then filter; copy the query when you want to send someone the same list.

**How to do it in InfoMapper.**
1. Type in «What are you looking for?»; `Where to search`: the organization or one workspace.
2. The `Kinds` tabs with their counts; a word starting with «#» searches tags.
3. `Filters · {n} ▾`: Classification, Tag, Status, System, Owner or steward, Completeness, Gaps; ticked values in one facet mean
   any of them.
4. `Add a condition`: keep the items that `Has` or `Has no` an object of one layer (e.g. «has no mapping»), with `Where` for a
   requirement's priority or status.
5. The `Query` line says it in words; `Copy` («Query copied.»). Everything is in the address, so a link brings the same list.

**In the example.**
1. **Open the example on this topic.** → The catalog with «email» searched. [CC: a place with a query]
2. **Read the results.** → Customer.email and the source column CUSTOMER.EMAIL, in two kinds. [CC: and others]
3. **Open `Filters` → Classification → Personal data.** → Only the items marked personal data.
4. **`Add a condition`: `Has no` → Mapping.** → The column or attribute not yet mapped, if any. [CC: the example's answer]
5. **Press `Copy` beside the Query.** → «Query copied.»

**Open in example:** the catalog, «email».

**Good to know.**
- **Accents and case.** Folded: «Zürich» finds «zurich».
- **Up to 200 results.** Narrow with a kind or a filter when the list is cut.
- **Guests.** People from another organization do not search its catalog.

**Related topics.** The catalog entry · Dependencies and lineage · Completeness.

---

### J3 Dependencies and lineage (`j_lineage`, guide)

**Lead.** Lineage shows where an item's data comes from and what it serves; Impact shows what depends on it.

**The problem.** Before a source column changes, someone must know which attributes, facts, requirements, canvases and documents
it reaches. Before a report is trusted, someone must know which columns feed it. The model holds the answer; lineage reads it.

> **Rule of thumb.** Lineage before you trust a value; Impact before you change one.

**How to do it in InfoMapper.**
1. Open an item; its drawer's `Lineage`: from the source column to the attribute and the requirement, both ways, along mappings,
   calculations and dimensional mappings.
2. `Impact`: what depends on the item, with the canvases and documents that show it (`Context`).
3. Click any node to move to it; `← Back` returns.
4. `Open in InfoMapper` opens the item on a canvas that shows it («← Back to InfoCatalog» returns).
5. `Open as a table`: the same paths as rows (The lineage table and its export).

**In the example.**
1. **Open the example on this topic.** → The catalog, the source column RENTAL.PRICE open. [CC: a place for a column]
2. **Read `Lineage`.** → RENTAL.PRICE → Rental.price → Fact Rental's price and revenue → BR-4 and BR-1. [CC: the real chain]
3. **Read `Impact`.** → Everything above, with the canvases and documents that show it.
4. **Click Rental.price.** → The attribute's own lineage: its mapping, its requirements.
5. **Press `Open in InfoMapper`.** → The example's canvas with Rental.price selected.

**Open in example:** the catalog, RENTAL.PRICE.

**Good to know.**
- **A requirement concerns an item** by Focus's rule, and also through a column a mapping reads into its scope.
- **Calculated attributes** reach their inputs only within their entity (the calculated attribute's limit, chapter C).

**Related topics.** The lineage table and its export · Focus on a requirement · Calculated attribute.

---

### J4 The lineage table and its export (`j_table`, guide)

**Lead.** The lineage table lists every path from a source column to the model and its requirements as rows you can sort,
filter and export.

**The problem.** A drawer answers for one item; an audit or a migration needs every path at once, in a spreadsheet. The table is
that list, built from the same lineage.

> **Rule of thumb.** Start from one entity, add the columns your reader needs, then export.

**How to do it in InfoMapper.**
1. The tab `Lineage table`, or `Open as a table` in a drawer.
2. `Start from`: `This item` or «Everything in the scope»; `Quick picks`; `Related to` adds the entities related to it directly.
3. `Columns · n ▾` and `Show ▾` (Tags, Owner and steward, Personal data, …); «Filter the rows»; sort by a column's header.
4. Gaps show as breaks between the source and the model.
5. `Markdown` (copy or `Download .md`) and `Download .csv` (semicolons) of the table as it stands. Every setting is in the
   address.

**In the example.**
1. **Open the example on this topic.** → The lineage table starting from Customer. [CC: a place with tab and start]
2. **Read the rows.** → One per path, from CUSTOMER's columns to Customer's attributes and the requirements.
3. **Open `Show ▾` → Owner and steward.** → Two columns: Operations team, Sam Reviewer.
4. **Tick `Related to`.** → Rental's paths join (Customer rents). [CC: check]
5. **Press `Download .csv`.** → A file with the same rows.

**Open in example:** the lineage table, Customer.

**Good to know.**
- **500 rows drawn.** The export holds all of them.
- **The CSV** uses semicolons and a byte order mark, so Excel opens it in columns.

**Related topics.** Dependencies and lineage · Search and filters · Markdown export.

---

### J5 Owner, steward and editors (`j_people`, guide)

**Lead.** An owner answers for an item, a data steward looks after its quality; catalog editors may write the catalog in every
workspace of the organization.

**The problem.** A reader with a question needs someone to ask. Setting an owner on every column is too much work; setting it
once on the system, and letting tables and columns inherit it, is enough.

> **Rule of thumb.** Set owners high (a system, an entity) and override low only where someone else answers.

**How to do it in InfoMapper.**
1. In an item's drawer, `Responsibility`: Owner and Data steward, each «set here» or «inherited from» a link.
2. `Set owner and steward` (free text, a person or a group, up to 80 characters; the organization's names are suggested).
3. Inheritance: system → table → column, entity → attribute. A mapping shows its target attribute's; a requirement's owner is
   kept in InfoMapper.
4. Catalog editors: owners and admins grant them in InfoMapper's «Organization settings…»; InfoCatalog lists them read-only
   («Catalog editors»).

**In the example.**
1. **Open the example on this topic.** → The catalog, the table BIKE open. [CC: a place for a table]
2. **Read `Responsibility`.** → Owner Fleet maintenance team, Data steward Alex Modeller, both «inherited from FLEET».
3. **Open FLEET.** → Both «set here».
4. **Open Customer.** → Operations team and Sam Reviewer, «set here»; its attributes inherit them.
5. **Open «Catalog editors».** → Sam Reviewer.

**Open in example:** the catalog, BIKE.

**Good to know.**
- **Free text.** A name is not an account: write a team where people change.
- **Facet and condition.** «Owner or steward» filters by name; «has no owner or steward» finds the gaps.
- **Editors without a role.** A catalog editor writes the catalog in a workspace where they have no role, never the model.

**Related topics.** The catalog entry · Completeness · Roles (chapter K).

---

### J6 Completeness (`j_completeness`, guide)

**Lead.** Completeness counts what an item's metadata has and lacks, by kind, and says where to fill each gap.

**The problem.** A catalog half filled is worse than none: readers stop trusting it. A meter per item, and a filter for "missing
two or more", shows the team what to fill first.

> **Rule of thumb.** Fill what readers open most; filter by Completeness to find it.

**How to do it in InfoMapper.**
1. A drawer's meter among its marks; its section `Completeness`: «Filled: …», «Missing: …», each with where to fix it.
2. In the results, «{met}/{total} filled» while something is missing.
3. The facet Completeness: complete, one missing, two or more missing.
4. The checks differ by kind: an entity's definition, description, owner, steward and «Every attribute fed»; a column's «Used,
   or marked not needed»; a requirement's «Traced to the model»; personal data's «Personal data covered by a rule».

**In the example.**
1. **Open the example on this topic.** → The catalog, Bike open.
2. **Read `Completeness`.** → Missing: Description, Owner, Data steward, each with «the catalog entry»; Filled: Definition, Every
   attribute fed. [CC: the real lists]
3. **Open Customer.** → «Every check is met». [CC: the words, and whether «Personal data covered by a rule» holds]
4. **Filter Completeness → two or more missing.** → The entities without an entry.

**Open in example:** the catalog, Bike.

**Good to know.**
- **Computed on read.** Nothing to save: fill the gap and the meter follows.
- **The example's gaps.** Bike and the other entities without an entry are the catalog's natural state, not a model error.

**Related topics.** The catalog entry · Owner, steward and editors · Model checks.

---

### J7 A concept's definition (`j_concept`, guide)

**Lead.** A concept has its own definition, written in InfoMapper; InfoCatalog and InfoDocumenter show it.

**The problem.** A concept groups entities under one business idea; without a sentence saying what that idea is, each reader
guesses its borders. One definition, kept in the model, is shown wherever the concept appears.

> **Rule of thumb.** Define the concept by its borders: what belongs in it and what does not.

**How to do it in InfoMapper.**
1. In InfoMapper's Model tab, a concept's ⋯ menu: «Write a definition…» (or «Edit definition…»), for those who may rename it.
2. Write in the rich text dialog; saving is one undo step.
3. The concept's name shows the definition's first line as a tooltip.
4. InfoCatalog shows it as the concept's «Definition»; InfoDocumenter prints it in the Model overview and under the dictionary's
   concept headings; Model readiness's first check counts concepts without one.

**In the example.**
1. **Open the example on this topic.** → The catalog, the concept Customer open. [CC: a place for a concept]
2. **Read «Definition».** → «People and companies who ride with us or may ride …»
3. **Press `Open in InfoMapper`.** → The example's Model tab, Customer; hover its name: the same first line. [CC: where it opens]
4. **Open the ⋯ menu.** → No «Edit definition…» for readers (for those who edit the model; the example's readers see the result
   only).

**Open in example:** the catalog, the concept Customer.

**Good to know.**
- **The tooltip** shows one line, at most 239 characters.
- **Older documents** read the readiness check as ticked where the entity check is, until their next save.

**Related topics.** Concepts and colours · InfoCatalog · Model overview in Sections.

---

## Decisions for Łukasz

| # | Question | Claude's recommendation |
| --- | --- | --- |
| D-J1 | Chapter J's topics are **guides** (no canvas, no figure, no Learn: J project); their places are catalog addresses. | Yes: as chapter H. |
| D-J2 | «Proposals from InfoCatalog to InfoMapper» leaves the still-to-come list: not built (InfoCatalog 3); its topic comes with that slice. Chapter J has 7 new topics. | Yes, as D-F2. |
| D-J3 | The story: the four concepts' definitions (drafts above), FLEET's entry (owner and steward inherited down), Customer.email's entry, Sam a catalog editor; the other entities keep no entry. | Yes. |
| D-J4 | A help place may open the catalog with a query, filters, the lineage table and any item kind (a column, a table, a system, a concept). | Yes. [CC: the cost; fallback: the walk types the query] |
| D-J5 | New "?": a drawer's `Lineage` (Dependencies and lineage), `Responsibility` (Owner, steward and editors), `Completeness` (Completeness). | Yes. [CC: each heading can carry one] |
| D-J6 | The portfolio: Help «chapters A to I» → «chapters A to J»; the Designed line names K and L; «Proposals» stays a roadmap line. | Yes (D-104). |
