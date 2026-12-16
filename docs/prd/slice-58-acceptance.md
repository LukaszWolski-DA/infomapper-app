# Slice 58 – Help 5a: chapter J, InfoCatalog – acceptance (step 1: reconnaissance)

Branch `slice/58-help-5a-infocatalog`, from `dev` at `6ecc36d` (contains the tag `slice-57`; `dev`'s head and
`origin/dev` the same commit). The PRD `docs/prd/slice-58-help-5a-infocatalog.md` and the accepted texts
`docs/prd/help-5a-topics.md`, both copied from Łukasz's Downloads folder on 16 December 2026 (no " (1)" copies there) and
checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `slice-58-help-5a-infocatalog.md` | identical | `dfbb6bd8cf997640c5c8918d98acd29e92db0c4f666dcddb0ab9e052eec3dcf0` |
| `help-5a-topics.md` | identical | `aa0cb1d22f2cf09eb02fef00be8923e06964e6362582592a1f988caefd8cae76` |

No application code in this step. Every label and message below was read in the code (file and line given). **The
catalog's answers on the example** (the search for «email», the conditions, the facets, RENTAL.PRICE's lineage, the
responsibility and completeness of Bike, BIKE, FLEET, Customer and Customer.email, the lineage table) were computed by the
app's own server functions (`catalogSearchView`, `catalogItemView`, `catalogTableView`, `src/compose/catalog.ts`) over the
committed example only, in a throw-away Vitest file with a scratch data file (so nothing read `.data/dev-db.json`); the file
was deleted before the commit. **No screen was opened, no dev server and no e2e ran.** KB was not opened, read or
measured.

**The slice number:** 58 is free (no tag, branch or PRD `slice-58` before this one). Confirmed. **`HELP_SOON` after this
slice** (`src/domain/help/topics.ts:3463-3496`): J leaves it; **K (6) and L (2), «Help 5b»** (today «Help 5»): 8 topics
still to come; the first greyed is chapter K's «Roles».

## 0. Findings that change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| F1 | **The example's four concepts already have definitions.** A concept's definition (D-95) is `concept.description_html` / `description_text` (`setConceptDefinition`, `src/domain/commands/concept.ts:132-133`); the seed has written them since slice 51 (D-C1): `CONCEPTS` (`src/data/example/seed.ts:64-69`, written at `:772-775`), e.g. Customer «People who hold an account and rent bikes: their account, contact data and who referred them.» They are in both baselines (`concept` is «in», `src/domain/baseline/tables.ts:12`; both contents in `example-baselines.json` hold the four), checked by `tests/example-story.test.ts:220` («gives every concept … a definition … (D-C1)»), quoted by chapter C's «Concepts and colours» walk 4 (`topics.ts:694`), shown by InfoCatalog as the concept's «Definition» (`src/domain/catalog/details.ts:182`), printed by InfoDocumenter's Model overview (`sections-model.ts:70`), and Model readiness's «Concepts without a definition» already passes (`readiness.ts:62`). The topics file's finding 2 and the story's row 1 («No concept has a definition») are wrong. | D-S1 |
| F2 | **«Catalog editors» is never shown in the example's catalog, and the example has nobody who may grant it.** The page leaves the button out for the help's example (`{!helpExample && <CatalogEditorsButton …/>}`, `src/modules/infocatalog/app/catalog-page.tsx:613`); the router sends `catalog.organizationEditors` and `catalog.readable` to the adapter, never to the example (`src/data/example/router.ts:38`), and `catalogEditorsList` needs the organization among the adapter's readable ones (`src/compose/catalog.ts:779-787`). Granting is for the organization's owners and admins (`domain/editors.ts:5`, `:23`); the example organization's two people are both `member` (`organization_member` in the seed). Sam as a catalog editor (story row 4) would be invisible and granted by nobody allowed to. | D-S2 |
| F3 | **An entity's completeness has no Description check.** «The catalog entry's description is an extra and not counted» for entities and attributes; it fills only a table's or a column's Description (`src/modules/infocatalog/domain/completeness.ts:3-5`). An entity's checks: Definition, Owner, Data steward, Every attribute fed. Bike today: **2 of 4 filled**, missing Owner and Data steward («the catalog entry»), filled Definition and Every attribute fed. | §2 rows 22–23 |
| F4 | **Customer.email is complete without an entry**: 5 of 5 (Definition; Fed; Owner and Data steward inherited from Customer; «Personal data covered by a rule» through BR-3). Its entry (story row 3) adds a description (searched, shown) but no check. | D-S3 |
| F5 | **The Classification facet is a column's classification only.** «email» with `Personal data (PII)` ticked keeps one item, the column CUSTOMER.EMAIL; the attribute Customer.email carries the Personal data flag, not the classification (`facets.ts:151`, `items.ts:126-127`). **«Has no mapping» on «email» answers «Nothing found»**: everything about «email» is mapped. | D-S4 |
| F6 | **`Related to` is a choice of an entity («any entity» or one), not a tick**, and it narrows the table's start (`app/lineage-table.tsx:70-74`, `domain/lineage-table.ts:327-328`). From Customer (start «This item») it adds nothing; from «Everything in the scope» with `Related to` Customer it gives Customer's and Rental's paths (24 rows, `Model → requirements`). The table's default columns are `Model → requirements` (Entity, Attribute, Requirement or rule), not the source; `Show ▾`'s «Owner and steward» writes «Owner: … · Steward: …» in the item cells, it adds no column (`lineage-table.ts:77-82`, `:475-477`). | D-S5 |
| F7 | **A help place opens the catalog only on an entity with an entry.** `helpPlace` reads `catalog_entry` by `entity_id` and throws without one (`src/data/example/places.ts:130-135`); `HelpOpen`'s catalog form is `{ kind: "entity", key }` only (`topics.ts:116`); the help test requires the entry (`tests/help-topics.test.ts:234`, `:264`). | Q4, D-T2 |
| F8 | **The catalog page has no help page mounted.** `HelpPage` is mounted by `AppShell`, the start page (`landing.tsx:70`) and `/infolabs`, not by `/catalog` or `/catalog/window` (`src/compose/catalog-pages.tsx`, `src/app/catalog/`): a "?" in the drawer would open its popover, but «See example →» (`openHelp`, `src/ui/help-term.tsx:86`) would open nothing. | Q5, D-T3 |
| F9 | **A concept's `Open in InfoMapper` opens a canvas, not the Model tab.** `openHref` takes the home's tab, else the first canvas that shows the item (`app/item-drawer.tsx:43-48`): for Customer the concept, *Learn: D Mappings › Topic: Direct copy* with Customer's card shown (`?card=entity:…`). A reader sees no ⋯ on a concept's head (`{editable && …}`, `src/app/_panels/left-panel.tsx:279`); its tooltip is «Customer: {definition}» (`tree-data.ts:400-402`). | §2 rows 26–28 |
| F10 | **Documents list only live documents in an item's Context.** RENTAL.PRICE's and Customer's «Documents that include it» show *Source-to-target specification for ETL* only (the two others are made from baselines). Nothing to change; J3's walk says «the documents that show it» without naming them. | Note |

## 1. Q1 – The additions in the seed; baselines and Compare; the story test; the documents

**What goes in** (`addExampleCatalog`, `src/modules/infocatalog/data/example.ts:47-79`, run after both baselines and the
documents, `src/compose/example-seed.ts:104-106`):

| # | Addition | Row | Written | Effect in the catalog (computed) |
| --- | --- | --- | --- | --- |
| 1 | Concept definitions | none: they exist (F1) | – | D-S1 |
| 2 | FLEET's entry | `catalog_entry` with `source_system_id` FLEET; `owner_text` «Fleet maintenance team», `steward_text` «Alex Modeller»; no description, examples or tags | Alex, `EXAMPLE_AT` (8 December 09:00 UTC), as the other entries | FLEET «set here»; its tables BIKE, BIKE_MODEL, REPAIR, VISIT and their columns «inherited from FLEET» (link). BIKE: 1 of 4 → **3 of 4** (Description still missing: «the import’s comment, or the catalog entry»); FLEET's columns gain Owner and Data steward the same way. FLEET itself has no completeness (a system is not among `COMPLETENESS_KINDS`, `completeness.ts:22`). |
| 3 | Customer.email's entry | `catalog_entry` with `attribute_id`; description «The address the rider signed up with; also where receipts go.», tags `personal-data`, no examples; owner and steward empty (inherited from Customer) | Alex, `EXAMPLE_AT` | Its Catalog box shows the description and #personal-data; a search for «receipts» finds it (the last tier); completeness unchanged at 5 of 5 (F4). |
| 4 | Sam a catalog editor | `catalog_editor` (`organization_id`, `user_id`) | – | Invisible (F2); D-S2 |

**Baselines and Compare:** `catalog_entry` and `catalog_editor` are baseline «out» (CLAUDE.md, slices 42 and 44), and
Compare's kinds are entity, attribute, mapping, relationship, requirement, source table and source column (`ITEM_KINDS`,
`src/domain/baseline/compare.ts:16`): **a concept is not one of Compare's kinds**, and a concept's definition is baseline
content (F1). With D-S1 (a) no model row changes: `example-baselines.json` stays byte for byte, *Stage 1 sign-off* → Now
keeps nine changes and *Hand-over to developers* → Now «No changes…» (`tests/example-seed.test.ts:64-96`). With D-S1 (b)
both baselines' contents change (the four concepts' texts), Compare still nine and none (a concept is no kind).

**The documents:** unchanged by (a). The dictionary's and the sign-off package's Model overview already print the four
definitions under each concept (`conceptDefinitionParagraphs`, `sections-model.ts:70`; the dictionary from *Stage 1
sign-off*, the sign-off package from the hand-over), and the sign-off package's Model readiness lists no concept under
«Concepts without a definition». Catalog entries are never in a document (D-94).

**The story test** (`tests/example-story.test.ts`) gains «the example's catalog for chapter J (slice 58)», by the app's
own functions over the example's snapshot: the five entries (three entities, FLEET, Customer.email), all made up, before
nothing they describe is gone; inheritance by `responsibilityIndex` (BIKE and BIKE.SERIAL from FLEET, Customer.email from
Customer); completeness by `completenessIndex` (Bike 2 of 4 missing Owner and Data steward, BIKE 3 of 4, Customer 4 of 4,
Customer.email 5 of 5); the search's answers J2 quotes (`searchCatalog` over `catalogIndexOf`: «email» five items in four
kinds); RENTAL.PRICE's lineage as J3 quotes (`catalogLineage`); and no `catalog_editor` (D-S2 (a)). **The seed test**
(`tests/example-seed.test.ts:47-54`) lists five entries. **Deliberate gaps** (`scripts/example-gaps.ts`): catalog rows
feed no gap; none added.

## 2. Q2 – Every `[CC: check]` and `[seed]` mark, and the other differences

| # | Where | The file says | The app (and the example's answer) | Change to the accepted text |
| --- | --- | --- | --- | --- |
| 1 | Findings 2 [seed] | no concept has a definition; no editor | F1, F2. | Findings 2: «The four concepts have definitions since chapter C (slice 51).» |
| 2 | Findings 10 [CC: check] | readers do not write in the catalog | True: the example's catalog is `writable: false` for everyone (`exampleCatalogReadable`, `src/data/example/store.ts:90`); no `Write a catalog entry`/`Edit catalog entry` (`BOX_TEXTS`, `domain/entry-view.ts:14-15`), no `Set owner and steward` (`RESP_TEXTS.button`, `responsibility-view.ts:22`). | None. |
| 3 | Story row 1, concept drafts [seed] | Claude's four drafts | D-C1's four exist (F1). | Per D-S1. |
| 4 | Story row 4 | Sam a catalog editor | F2. | Per D-S2. |
| 5 | Story, Compare [CC: confirm] | nine and «No changes.» | True (§1); a concept is no kind of Compare. | None. |
| 6 | J1 how 2 | `Edit catalog entry` | Without an entry the button is «Write a catalog entry», with one «Edit catalog entry»; the dialog «Catalog entry: {name}», `Description`, `Examples` (`Value`, `Note`, «+ Add an example», «Made up»), «Tags (comma between them)», `Save`, «Catalog entry saved.» (`app/entry-box.tsx:33-49`). Up to 10 examples, 20 tags (D-94). | «`Write a catalog entry` (or `Edit catalog entry`)»; «`Examples` (`Value`, `Note`, `Made up`; «+ Add an example», up to 10)». |
| 7 | J1 how 3 | who writes | `catalogWritable`: the workspace's Owners, Admins and Modelers and the organization's catalog editors; never in an archived workspace (D-94, D-96). | Add «, never in an archived workspace». |
| 8 | J1 how 4 [CC: the exact rule] | examples refused as real values | On a personal-data item every example must be marked `Made up`: «Personal data: made-up values only.» (`domain/entry.ts:25`, `:166-167`); the dialog says «Personal data: made-up values only. InfoCatalog cannot check that a value is made up: marking it 'Made up' is your statement.» (`entry-box.tsx:45`); a reader of such an item gets its made-up examples only, a writer every one (`entry-view.ts:68-73`). Personal data is the item's Personal data flag (an attribute), any attribute's (an entity, a concept), the classification PII (a column) (`personal-data.ts:4-8`). | «Personal data: every example must be marked `Made up` («Personal data: made-up values only.»); readers see only the made-up ones.» |
| 9 | J1 walk 2 | Customer's Catalog box | «Someone with an account in the booking app, whether they have ridden yet or not.» (and a second line), tags #customer #personal-data (`data/example.ts:17-24`). | None. |
| 10 | J1 walk 3 [CC: the control's name] | `Show examples` | «Show examples» / «Hide examples» under «Examples» (`entry-view.ts:16-18`, `entry-box.tsx:106-121`); both of Customer's are made up, so a reader sees both. | None. |
| 11 | J1 walk 4 | open email from Customer's attributes | The drawer's group «Attributes (9)», the link «email» (`details.ts`); its entry with D-S3 (a). | «→ Its own entry: «The address the rider signed up with; also where receipts go.», #personal-data, no examples.» |
| 12 | J1 good to know | «The definition in two places … shown above the entry» | The drawer shows «Definition» first, then Characteristics, Lineage, Impact, the groups, Context, then the Catalog box (`item-drawer.tsx:192-320`). | «… The model's definition is shown at the drawer's top; the entry comes after Context …» |
| 13 | J2 how 1 | «What are you looking for?» | That is the empty page's box (`catalog-page.tsx:747`); the field's placeholder is «Search entities, attributes, sources, mappings, requirements, relationships…» (`:84`), its name «Search the catalog»; `Where to search` (`:674`). | «Type in the search field; `Where to search`: …» |
| 14 | J2 how 3 | facets | `Filters · {n} ▾` (`filters.tsx:46`), «Ticked values: any of them» (`:22`); the facets Classification, Tag, Status, System, Owner or steward, Completeness, Gaps (`facets.ts`). | None. |
| 15 | J2 how 4 | `Add a condition` | The button is «+ Condition» (`conditions.tsx:3-5`); its dialog «Add a condition», `Has` / `Has no`, `Layer`, `Where` (`:107-134`); the layers Mapping, Requirement or rule, Relationship, Definition, Personal data, Owner or steward, Catalog entry (`domain/conditions.ts`). | «`+ Condition`: `Has` or `Has no`, a `Layer` …» |
| 16 | J2 walk 1 [CC: a place with a query] | the catalog with «email» | Possible: `?org=…&q=email` (Q4). | None. |
| 17 | J2 walk 2 [CC: and others] | the attribute and the column | **Five results in four kinds**: the attribute email (Customer · string(120)), the column EMAIL (BOOKING / booking.dbo.CUSTOMER · varchar(120)), the mapping «CUSTOMER.EMAIL → Customer.email», BR-3 «Customer email has a valid format» and BR-5 «Personal data masked outside production»; the tabs All 5, Attributes 1, Source columns 1, Mappings 1, Requirements 2. | «→ Five results: the attribute email, the column CUSTOMER.EMAIL, their mapping and the rules BR-3 and BR-5; the `Kinds` tabs count them.» |
| 18 | J2 walk 3 | Personal data | F5: one result, the column. The value's name «Personal data (PII)». | Per D-S4. |
| 19 | J2 walk 4 [CC: the example's answer] | «Has no» mapping | «Nothing found» (F5). | Per D-S4. |
| 20 | J2 walk 5 | Copy | «Query copied.» (`catalog-page.tsx:524`); the line reads e.g. `text ~ "email" AND has requirement`. | None. |
| 21 | J3 walk 1 [CC: a place for a column] | RENTAL.PRICE | Possible: `item=source_column:{ws}:{id}` (Q4). | None. |
| 22 | J3 walk 2 [CC: the real chain] | RENTAL.PRICE → Rental.price → Fact Rental … → BR-4 and BR-1 | `Lineage` («source → model → requirement», `lineage-view.ts:20`): Source tables BOOKING · RENTAL ↓ Source columns RENTAL.PRICE ↓ Attributes Rental.price, City Mobility Report.revenue ↓ Entities City Mobility Report, Fact Rental, Fact Rental Monthly, Rental ↓ Dimensional attributes Fact Rental.price, .price_per_km, Fact Rental Monthly.revenue, .avg_price ↓ Requirements and rules BR-2, BR-7, BR-4. | «→ BOOKING · RENTAL → RENTAL.PRICE → Rental.price and City Mobility Report.revenue → Fact Rental's price and price_per_km, Fact Rental Monthly's revenue and avg_price → BR-2, BR-4 and BR-7.» |
| 23 | J3 walk 3 | Impact | `Impact` («what depends on this»): Attributes fed 2, Dimensional attributes 4, Entities 4, Requirements and rules 5 (BR-1, BR-6, BR-2, BR-7, BR-4), Canvases 38, Documents 1. | «→ The same attributes and entities, five requirements (BR-1 and BR-6 too, through what the attributes feed), the canvases and the document that show them.» |
| 24 | J3 walk 4–5 | click Rental.price; `Open in InfoMapper` | A chip opens the item in the drawer, «← Back» returns. Rental.price's `Open in InfoMapper`: *Learn: D Mappings › Topic: Transformation* with Rental.price's row (`?row=`, the first canvas that shows it). | Walk 5 «→ The canvas Topic: Transformation, with Rental.price selected.» |
| 25 | J4 walk 1 [CC: a place with tab and start] | the table from Customer | Possible: `?tab=lineage&start=entity:{ws}:{id}` (Q4); its default columns `Model → requirements`: 10 rows, Customer's attributes and BR-3, BR-5 («(whole entity)» for BR-5). | Per D-S5. |
| 26 | J4 walk 3–4 [CC: check] | Show → Owner and steward: two columns; tick `Related to` | F6. | Per D-S5. |
| 27 | J4 how 5, walk 5 | `Markdown`, `Download .csv` | Above the table «Markdown» and «CSV», each opening the export dialog with Copy and «Download .md» / «Download .csv» (`app/exports.tsx:84-117`). | «`Markdown` or `CSV` above the table, then `Download .md` or `Download .csv`»; walk 5 «Press `CSV`, then `Download .csv`.» |
| 28 | J5 walk 1 [CC: a place for a table] | BIKE | Possible: `item=source_table:…` (Q4). | None. |
| 29 | J5 walk 2 | «inherited from FLEET» | Each role a line: «Owner Fleet maintenance team · inherited from FLEET» with FLEET a link (`responsibility-box.tsx:47-55`, `RESP_TEXTS.inheritedFrom`). | None. |
| 30 | J5 walk 4 | Customer | «Operations team», «Sam Reviewer», each «set here»; email shows both «inherited from Customer». | None. |
| 31 | J5 walk 5 | «Catalog editors» → Sam | F2. | Per D-S2. |
| 32 | J5 how 2 | up to 80 characters | True (D-96; «A name is at most 80 characters.», `entry.ts:30`); the hint «Optional: a person or a group, inside or outside InfoLabs, e.g. “Finance team”. Names already used in {organization} are suggested.» (`responsibility-view.ts:23`). | None. |
| 33 | J5 how 3 | a requirement's owner | «from InfoMapper (the requirement's owner)», «Kept in InfoMapper, on the requirement.»; a mapping «· the target attribute's» (`responsibility-view.ts:13`, `:19`, `:24`). | None. |
| 34 | J6 how 1 | «Filled: …», «Missing: …» | The section «Completeness · of the metadata», «{met} of {total} filled», then one row per check: ✓ met, ○ missing with where to fill it (`completeness-box.tsx:31-60`); «Filled:»/«Missing:» are screen-reader words only. | «… its section `Completeness`: «2 of 4 filled», each check ✓ or ○ with where to fill it.» |
| 35 | J6 how 3 | complete, one missing, two or more | «Complete», «Missing 1», «Missing 2 or more» (`completeness.ts:175`). | Quote them. |
| 36 | J6 how 4 | an entity's description | F3: an entity has Definition, Owner, Data steward, Every attribute fed; a table and a column Description too. | «an entity's definition, owner, steward and «Every attribute fed»; a table's or a column's description …» |
| 37 | J6 walk 2 [CC: the real lists] | Bike: Missing Description, Owner, Data steward | F3: «2 of 4 filled»: ✓ Definition, ○ Owner «the catalog entry», ○ Data steward «the catalog entry», ✓ Every attribute fed. | «→ «2 of 4 filled»: Owner and Data steward missing, each «the catalog entry»; Definition and Every attribute fed met.» |
| 38 | J6 walk 3 [CC: the words; the PII check] | «Every check is met» | No such text: «4 of 4 filled», four ✓, and no meter in the results (shown only while something is missing). «Personal data covered by a rule» is an attribute's check, not an entity's: Customer.email has it, met through BR-3. | «→ «4 of 4 filled». Open email: «5 of 5 filled», «Personal data covered by a rule» met by BR-3.» |
| 39 | J6 walk 4 | Completeness → two or more | `Missing 2 or more` with the `Entities` tab: seven, Bike, Bike Model, Bike Repair, City Mobility Report, Maintenance Visit, Station Status, Weather, each «2/4 filled». | «Tick `Missing 2 or more`, then the `Entities` tab → Seven entities without owner and steward, Bike among them.» |
| 40 | J7 walk 1 [CC: a place for a concept] | the concept Customer | Possible: `item=concept:…` (Q4); its drawer: Definition, Characteristics «Entities 1», Lineage, Impact, «Entities (1)», Context, Catalog; no Responsibility, no Completeness (a concept has neither). | None. |
| 41 | J7 walk 2 | «People and companies who ride with us …» | Per D-S1: (a) «People who hold an account and rent bikes: …» | Per D-S1. |
| 42 | J7 walk 3 [CC: where it opens] | the Model tab, Customer | F9: the canvas Topic: Direct copy, Customer's card shown. | «→ The canvas Topic: Direct copy with Customer's card. In the `Model` tab, point at Customer's head: «Customer: People who hold an account …».» |
| 43 | J7 walk 4 | the ⋯ menu shows no «Edit definition…» | F9: no ⋯ at all for readers. | «**Look for the ⋯ on Customer's head.** → Not there for readers (…)» |
| 44 | J7 how 1 | the ⋯ menu | The button «Concept options» on the head's hover, «Write a definition…» / «Edit definition…» (`left-panel.tsx:296-319`). | None. |
| 45 | J7 good to know | 239 characters | True (`CONCEPT_TIP_MAX`, D-95). | None. |
| 46 | D-J4 [CC: the cost] | places | Q4. | – |
| 47 | D-J5 [CC: each heading] | three "?" | Q5: all three can carry one, with the help page mounted (F8). | – |

**Other differences** (no mark; the app wins):

| Topic | The file | The app | Change |
| --- | --- | --- | --- |
| J2 good to know | «Up to 200 results» | True; «Browse all {kind}» on the empty page (`catalog-page.tsx:765-770`). | None. |
| J3 how 3 | «Click any node» | A chip of a layer; «+{n} more» opens the table (`item-drawer.tsx:209-240`). | None. |
| J3 how 5 | `Open as a table` | True (`OPEN_AS_TABLE`, `item-drawer.tsx:39`). | None. |
| J4 how 2 | `Start from`: `This item` or «Everything in the scope» | Also «Search results: “{q}” ({n})» (`table-view.ts:104`, `lineage-table.tsx:101-103`); `Quick picks`: «Model → requirements», «Source → model», «Full path», «Entities and relationships», «Requirements → sources» (`lineage-table.ts:60-65`). | Name the picks. |
| J4 how 3 | `Show ▾` | «Data types», «Statuses» (on by default), «Classifications», «Tags», «Owner and steward», and «Only rows with a gap» (`lineage-table.ts:74`, `:83`). | Name them. |
| J5 how 4 | «Organization settings…» | True; InfoCatalog's read-only list says «Granted by the organization's owners and admins in InfoMapper: the organization menu, Organization settings.» (`editors.ts:40`). | None. |
| Related | ids | `m_infocatalog`, `a_show` (Show on canvas and model checks), `c_concepts`, `calc`, `e_focus`, `h_markdown`, `h_sections`; «Roles (chapter K)» stays `soon` («Help 5b»). | The ids. |

## 3. Q3 – The Help 1 to 4c texts and document texts the additions change (the sweep)

| Topic | Today | Proposed |
| --- | --- | --- |
| Search, Back and Forward `a_nav`, related (`topics.ts:255`) | `soon: "Dependencies and lineage"` | `j_lineage` |
| Concepts and colours `c_concepts`, related (`:710`) | `soon: "A concept's definition"` | `j_concept` |
| An Informative entity (a report) `c_informative`, related (`:1156`) | `soon: "Dependencies and lineage"` | `j_lineage` |
| InfoCatalog `m_infocatalog`, related (`:3416-3417`) | `soon` «Dependencies and lineage», «The catalog entry» | `j_lineage`, `j_entry` |
| `a_orgs` (`:150`), `m_foureyes` (`:1619`) «Roles»; `c_conventions` (`:1190`) «Settings»; `b_dvread` (`:668`) | `soon` | unchanged (K, L: «Help 5b») |
| Chapters B–I, the documents | – | unchanged: catalog rows are in no baseline, document, canvas or model check; with D-S1 (a) no concept text changes |

**Visible elsewhere, no text to change:** FLEET's tables and columns gain an owner and a steward (their completeness 1 of 4
→ 3 of 4 for BIKE), the facet «Owner or steward» gains «Fleet maintenance team» and «Alex Modeller», the tag
#personal-data gains Customer.email. No help text counts them.

`HELP_SOON`: J goes; K and L read «Help 5b». `docs/help/README.md`: 88 active (Help 5a's 7), 8 still to come, J's backlog
list and the note «Help 5, chapter J, "Proposals…"» (`:282`, `:335-336`) removed, «Later: … Help 5: more catalog entries»
(`:344`) brought up to date.

**Earlier specs and tests I expect to change:**

- Topic counts (81 → 88 topics, 82 → **89** navigation buttons, 16 → **8** still to come, the first greyed «Roles», «Help
  5b»): `e2e/slice-48/S48-03.spec.ts:48-54` (the line on «Proposals from InfoCatalog to InfoMapper» goes; `:76` «Roles»
  still contains «Help 5»), `e2e/slice-50/S50-01.spec.ts:16-17`, `e2e/slice-51/S51-01.spec.ts:18-19`,
  `e2e/slice-52/S52-01.spec.ts:16-18`, `e2e/slice-53/S53-01.spec.ts:16-18`, `e2e/slice-55/S55-01.spec.ts:18-21`,
  `e2e/slice-56/S56-01.spec.ts:18-20`, `e2e/slice-57/S57-01.spec.ts:17-20` (the first greyed «The catalog entry» → «Roles»).
- The portfolio's lines: `e2e/slice-54/S54-02.spec.ts:32-33`, `e2e/slice-55/S55-04.spec.ts:31-32`,
  `e2e/slice-56/S56-04.spec.ts:24-25`, `e2e/slice-57/S57-04.spec.ts:31-32`.
- The "?" registry as the specs read it: `e2e/slice-48/S48-01.spec.ts` (three new keys, drawn in the catalog's drawer).
- `e2e/slice-48/FH-02.spec.ts:37-43` (the example's catalog, Customer): unchanged (`m_infocatalog`'s place stays).
- Unit tests: `tests/help-topics.test.ts` (88: 26 guides, 56 terms, 6 modules; chapter J's order; places 88, `SHARED` with
  `j_entry: "m_infocatalog"`, 85 distinct; the catalog places' rule `:229-234` and the throw `:264` replaced by D-T2's; the
  words `:326`; the soon list `["K Help 5b", "L Help 5b"]`, 8), `tests/help.test.ts` (three keys), `tests/example-seed.test.ts:47-54`
  (five entries), `tests/example-story.test.ts` (chapter J), `tests/example-store.test.ts:95` (`catalog_entry` 3 → 5),
  the portfolio's unit test (its shape only), `tests/help-figures.test.ts` (unchanged: guides draw no figure).
- Not changed: InfoCatalog's own specs (slices 39–45: the demo), `tests/catalog-*.test.ts`, the documents' tests
  (`tests/document-markdown-bytes.test.ts`, `scripts/document-texts.ts`).

## 4. Q4 – The places (D-J4): what a help place needs, the cost, the help test

**What the catalog already reads from its address** (`domain/address.ts:22-36`, `table-address.ts:45-79`): `q`, `scope`,
`kind`, `f`, `c`, `item` (`{kind}:{workspace}:{id}`, any kind the catalog shows: `entity`, `attribute`, `concept`,
`source_system`, `source_table`, `source_column`, …), `tab=lineage`, `start`, `cols`, `show`, `rel`, `lf`, `sort`. The
page opens on the server from it (`src/app/catalog/page.tsx`); the example's organization is read through
`catalogReadableFor`'s `asked` (`compose/catalog.ts:171-174`). **Nothing in the catalog changes.**

**What changes in the help:** `HelpOpen`'s catalog form becomes `{ catalog: { item?: { kind, key }, q?: string, table?: {
start: { kind, key } } } }` (`topics.ts:116`), and `helpPlace` (`places.ts:130-135`) writes the address itself: the data
layer may not import InfoCatalog's `addressOf` (a module, AD-33), so it writes `org`, `q`, `tab=lineage`, `start` and
`item` by the same rules. No place needs `f`, `c` or the table's other settings: every walk presses them (YAGNI, AD-25).
Words: «in its catalog, with {name} open» (an entity: today's), «… with the column RENTAL.PRICE open», «… the table BIKE»,
«… the concept Customer», «in its catalog, with «email» searched», «in its catalog's lineage table, from Customer».

| Topic | Id | Place (D-S6) | Address |
| --- | --- | --- | --- |
| The catalog entry | `j_entry` | Customer (shared with `m_infocatalog`) | `item=entity:…` |
| Search and filters | `j_search` | «email» | `q=email` |
| Dependencies and lineage | `j_lineage` | the column RENTAL.PRICE | `item=source_column:…` |
| The lineage table and its export | `j_table` | the lineage table from Customer | `tab=lineage&start=entity:…` |
| Owner, steward and editors | `j_people` | the table BIKE | `item=source_table:…` |
| Completeness | `j_completeness` | Bike | `item=entity:…` |
| A concept's definition | `j_concept` | the concept Customer | `item=concept:…` |

**The help test** (`tests/help-topics.test.ts`): a catalog place's item exists in the seed and is an item the catalog
shows (the test runs `workspaceCatalogItems` over the example's snapshot, `src/compose/catalog.ts:73`: the test may
import the composition, the data layer may not); the address reads back through InfoCatalog's `stateOf` to the same item,
query, tab and start (a round trip, so `places.ts`' hand-written address cannot drift from the catalog's); the «has an
entry» rule (`:234`, `:264`) goes. **Cost:** about two hours with the test; no e2e beyond S58-02's walk.

## 5. Q5 – The three "?" (D-J5)

| Label | Key | Topic | Where it is drawn | How |
| --- | --- | --- | --- | --- |
| `Lineage` | `lineage` | `j_lineage` | `app/item-drawer.tsx:209-212`, `<Section title="Lineage" …>` (an `h4` with its note «source → model → requirement» and the action «Open as a table») | the drawer's own `Section` (`:438-457`) gains `help?: HelpTermKey`, drawing `HelpTerm` after the title inside the `h4`, as slice 55's `Coverage` |
| `Responsibility` | `responsibility` | `j_people` | `item-drawer.tsx:324`, `title={RESP_TEXTS.title}` (`responsibility-view.ts:11`) | the same |
| `Completeness` | `completeness` | `j_completeness` | `item-drawer.tsx:331`, `title={COMPLETENESS_TEXTS.title}` (`completeness.ts:50`) | the same |

The help test's reader takes `help=` on any element and reads `title` (`tests/lib/help-labels.ts:39`), following a
constant of another file: no change there. **What it takes beyond the prop (F8):** `HelpPage` mounted on the catalog's
page (`catalog-pages.tsx`, with `helpPlaces()` and `example` as the page already knows it) and on the details window
(`/catalog/window`), as the start page does (`landing.tsx:70`); else «See example →» opens nothing. A module's `app` part
may import `src/ui/help-term.tsx` (the landing does). The drawer is the same in the example's catalog, any licensed
catalog and the window, so the "?" shows everywhere a drawer shows these sections. About two hours with S58-03's steps.

## 6. Q6 – What a reader of the example may do in its catalog

Everyone signed in reads the example's catalog, read-only (`writable: false`, `editor: false`; `store.ts:90`): search,
`Where to search`, the `Kinds` tabs, `Filters`, «+ Condition», the query line's `Copy` («Query copied.»), the drawer and
its chips, «← Back», «Previous item» / «Next item», `Open as a table`, the lineage table and every setting, `Markdown`
and `CSV` of the results, the table and an item (`GET /catalog/export` reads the example through `catalogReadableFor`'s
`asked`, `src/app/catalog/export/route.ts:25`), «Open in a window» (`/catalog/window`, `window/page.tsx:21`; a popup
blocker may stop it, D-93's toast), `Open in InfoMapper` (the reader has a role: the example's Reader). **Not:** `Write a
catalog entry` / `Edit catalog entry`, `Set owner and steward`, «Catalog editors» (F2).

## 7. Q7 – D-J2: «Proposals from InfoCatalog to InfoMapper»

Promised in three places only: `HELP_SOON.J` (`topics.ts:3474`), `docs/help/README.md:282` and its note `:335-336`, and the
spec `e2e/slice-48/S48-03.spec.ts:54`. No topic text and no "?" names it. All three go with J's list. The portfolio's
roadmap line «Proposals and notes to the modeller» (`src/domain/portfolio/portfolio.ts:247`, idea) stays (D-J6), as does
`docs/ideas.md`'s entry.

## 8. Q8 – Risks, the path, the full run

**The path:** full, without a migration: the seed (two entries), the help's record (seven guides, `HELP_SOON`, the
related links), the catalog place's form (`HelpOpen`, `helpPlace`), three "?" keys with the drawer's `Section` prop and
`HelpPage` on the catalog's two pages, the portfolio. No data model, no file format, no shared infrastructure.

**Steps** as the PRD lists them: 2 (the additions with §3's texts; **full run**), 3 (texts, places, "?", help test,
portfolio; the click-through on `dev`'s preview after the merge unless the laptop is free, said so; the touched specs by
the single-file check in CI), 4 (closing; `ui:check` of chapter J's topics and the catalog places alone; **full run**).

**The full run's parts:** `e2e/slice-58` joins part 24 (from `slice-54`, `e2e/parts.ts:53`). Its specs open the example's
catalog (InfoCatalog's server reads of 336 items) and the help page; if part 24 passes 1,700 MB in two full runs in a row,
or 1,900 MB once, the heap rule cuts it on its own `chore/` branch (CLAUDE.md, heap rules).

**The walk-throughs within 8 GB:** the answers above come from the app's functions over the committed example (§0); the
click-through runs on `dev`'s preview after the merge (or the laptop only with nothing else running); S58-02's spec walks
each topic in CI.

**Risks:**

- R1 D-S1 (b) would rewrite both committed baselines and C1's quoted tooltip; (a) avoids it.
- R2 `HelpPage` on `/catalog`: the catalog page is outside `AppShell` under the platform bar; Esc and Back must reach the
  help page before the drawer (the help store's capture-phase Esc, `src/ui/help-store.ts`). S58-03 presses Esc once with
  the help page and the drawer open.
- R3 The catalog place's hand-written address (`places.ts` may not import the module): held by the round-trip test (Q4).
- R4 FLEET's entry changes what InfoCatalog's facets and the lineage table's «Owner and steward» show in the example; the
  example is no fixture of InfoCatalog's own specs (they use the demo), so none of them change.
- R5 A guide's walk on the catalog depends on server answers (search, table) that may take a moment on CI: the specs
  wait for `<main>`'s `data-query`, `data-tab` and `data-table` (slices 39 and 41), never a time.

## 9. Decisions for Łukasz

**Business:**

- **D-S1** The concepts' definitions (F1). (a) keep slice 51's four (D-C1), already in the model, both baselines, the
  documents and C1's walk; drop the story's row 1; J7 walk 2 quotes «People who hold an account and rent bikes: their
  account, contact data and who referred them.» (recommended: they are accepted and quoted words; nothing else changes);
  (b) replace them by the drafts: both baselines' contents, the documents' Model overview and C1's walk 4 change.
- **D-S2** Sam as a catalog editor (F2). (a) leave it out: no editor in the example; J5's how-step 4 keeps the words with
  the reader's note, walk 5 goes (recommended: the PRD keeps InfoCatalog unchanged, and granting needs an owner or admin
  the example does not have); (b) build it: the router sends the example's editors to the example, the page shows
  «Catalog editors» there, and Alex becomes the example organization's owner (who grants it): changes to InfoCatalog's
  page and the router, about half a day with their tests.
- **D-S3** The two entries as accepted: FLEET's (owner and steward only) and Customer.email's (a description and
  #personal-data, no examples). J6 names Customer.email as complete through inheritance and BR-3, not through its entry
  (F4) (recommended).
- **D-S4** J2's walk 3–4 (F5). (a) walk 3 «→ One result: the column CUSTOMER.EMAIL; the attribute carries the Personal
  data flag, not the classification.»; walk 4 «Press `Clear`, then `+ Condition`: `Has` → `Requirement or rule`.» → «The
  attribute, the column and their mapping: what BR-3 is about.»; a «Good to know» note: «`Has no` → `Mapping` with the
  `Source columns` tab finds what nothing reads yet: WIND_DIR, CAPACITY and CREATED_BY in the example.»
  (recommended); (b) walk 4 «`Has no` → `Mapping`» → «Nothing found: every item about «email» is mapped.»
- **D-S5** J4's walk (F6): 1 «Open the example on this topic.» → «The lineage table from Customer, `Model → requirements`:
  ten rows, Customer's attributes with BR-3 and BR-5.»; 2 «Press `Full path`.» → «The source table and column and the
  mapping join each row.»; 3 «`Show ▾` → `Owner and steward`.» → «Owner: Operations team · Steward: Sam Reviewer in
  Customer's and its attributes' cells.»; 4 «`Start from` «Everything in the scope», `Related to` Customer.» → «Customer's
  and Rental's paths: Customer rents Rental.»; 5 «Press `CSV`, then `Download .csv`.» → «A file with the same rows»
  (recommended).
- **D-S6** The places of §4 (J1 shares Customer with the module topic, as `i_create` shares the Baselines tab); no place
  sets filters or conditions (recommended).
- **D-S7** Steps a reader cannot do (`Write a catalog entry` / `Edit catalog entry`, `Set owner and steward`, granting
  catalog editors, a concept's ⋯ menu): «(for those who edit the catalog; the example's readers see the result only)» on
  the catalog's, «(for those who edit the model; …)» on the concept's, as slices 55 and 57's D-S7 (recommended).
- **D-S8** The texts of §2 (rows 1–47 and «Other differences») and §3 corrected as written (recommended; the app wins).

**Technical (Claude's proposals, approved at the closing):**

- **D-T1** The two entries in `addExampleCatalog` (`src/modules/infocatalog/data/example.ts`): `EXAMPLE_ENTRIES` keyed by
  the item (`entity`, `attribute`, `source_system`), ids `infocatalog:entry:system:FLEET` and
  `infocatalog:entry:attribute:customer.email` beside the three as they are (their ids unchanged), by Alex at
  `EXAMPLE_AT`, after the baselines as today; no concept row changes (D-S1 (a)); no `catalog_editor` (D-S2 (a)).
- **D-T2** `HelpOpen`'s catalog form `{ catalog: { item?, q?, table? } }` and `helpPlace`'s address and words (Q4); the help
  test's round trip through `stateOf` and its check through `workspaceCatalogItems`.
- **D-T3** The "?" keys `lineage`, `responsibility`, `completeness` (`where`: `src/modules/infocatalog/app/item-drawer.tsx`);
  the drawer's `Section` gains `help`; `HelpPage` on `/catalog` and `/catalog/window`.
- **D-T4** The topic ids `j_entry`, `j_search`, `j_lineage`, `j_table`, `j_people`, `j_completeness`, `j_concept`, guides
  (no `rules`; «Good to know» as `HelpNote`s), after `m_infocatalog` in the chapter's order; no new project or canvas
  (D-J1).
- **D-T5** `HELP_SOON`: J removed, K and L «Help 5b»; `docs/help/README.md` (88 active, 8 to come); «Proposals» gone from
  the list and the notes (D-J2).
- **D-T6** The help test: 88 topics (26 guides, 56 terms, 6 modules), 89 navigation buttons, 8 still to come, `SHARED`
  `{ i_create: "m_baselines", h_documents: "m_infodoc", j_entry: "m_infocatalog" }`, 85 distinct places; 56 figures and 58
  canvases unchanged.
- **D-T7** The story test's chapter J (§1) by the app's own functions (`responsibilityIndex`, `completenessIndex`,
  `catalogLineage`, the search).
- **D-T8** Full runs after step 2 and at the closing; step 3's touched specs (§3's list) by the single-file check.

**The portfolio (D-J6, D-104):** `src/domain/portfolio/portfolio.ts:156` «Help, chapters A to I, with a live example» →
«Help, chapters A to J, with a live example»; `:161` «Help for InfoCatalog, people and Data Vault (chapters J, K and L)» →
«Help for people, roles and settings and Data Vault (chapters K and L)», still designed; `asOf` (`:77`) the merge day.

## 10. Łukasz's decisions (16 December 2026)

Step 1 accepted. Quoted word for word:

- D-S1: keep slice 51's concept definitions; Claude's drafts are dropped. J7 quotes the existing definitions.
- D-S2: Sam is not made a catalog editor; J5 describes catalog editors in words, with no walk step reading the list.
- D-S3: add FLEET's and Customer.email's entries as accepted.
- D-S4: J2 walk 4 becomes Has → Requirement or rule, with a Good to know note on finding columns nothing reads.
- D-S5: J4's walk rebuilt as you propose (Full path, Owner and steward, «Everything in the scope» with Related to Customer, CSV).
- D-S6: the seven places as you list them.
- D-S7: the reader's note on steps a reader cannot do.
- D-S8: the corrected texts as written.

D-T1 to D-T8 stay proposals, quoted for Łukasz's approval at the closing.

## 11. Step 2 (16 December 2026): the example's additions

**The seed** (D-T1, D-S3): `EXAMPLE_ENTRIES` (`src/modules/infocatalog/data/example.ts`) names each entry's item by its
column and seed key; the three entities' entries keep their ids; two more, by Alex at `EXAMPLE_AT`, after the baselines as
before:

- `infocatalog:entry:system:FLEET`: owner «Fleet maintenance team», steward «Alex Modeller», no description, examples or
  tags (`EXAMPLE_FLEET_PEOPLE`).
- `infocatalog:entry:attribute:customer.email`: «The address the rider signed up with; also where receipts go.»,
  #personal-data, no examples, owner and steward empty (inherited from Customer).

No concept row changes (D-S1) and no `catalog_editor` (D-S2). `npm run example:build` rewrote `example-db.json` (the two
rows added, nothing else); `example-baselines.json` is unchanged byte for byte, so *Stage 1 sign-off* → Now keeps nine
changes and *Hand-over to developers* → Now «No changes…» (`tests/example-seed.test.ts`, passing).

**What the example's catalog now shows** (read by `catalogItemView` in the story test):

| Item | Responsibility | Completeness |
| --- | --- | --- |
| FLEET (system) | Owner «Fleet maintenance team», Data steward «Alex Modeller», both «set here» | none (a system has none) |
| BIKE (table) | both «inherited from FLEET» (a link) | 3 of 4: Description missing («the import’s comment, or the catalog entry») |
| BIKE.SERIAL_NO (column) | both inherited from FLEET | – |
| Customer.email (attribute) | Operations team, Sam Reviewer, «inherited from Customer» | 5 of 5 (unchanged) |

Customer.email's Catalog box: the description and #personal-data, no examples; a search for «receipts» finds it.

**The tests:** `tests/example-story.test.ts` «the example's catalog for chapter J (slice 58)» (seven cases: the five entries
and no editor; the concept's Definition; FLEET's inheritance and BIKE's 3 of 4; Customer.email; Bike 2 of 4, Customer 4 of
4, the seven entities missing two or more; J2's searches; RENTAL.PRICE's lineage), through the server's own reads over
the example with a scratch file behind the router (as `tests/catalog-export-route.test.ts` does);
`tests/example-seed.test.ts` (five entries); `tests/example-store.test.ts` (`catalog_entry` 5).

**The deliberate gaps:** unchanged (catalog rows feed none; `tests/example-seed.test.ts`' «exactly the deliberate gaps»
passes).

**The sweep (Help 1 to 4c):** no text changes in this step. The two entries change nothing a topic of chapters A to I
says, and the concepts' definitions are unchanged (D-S1). The five related links of §3 (`a_nav`, `c_concepts`,
`c_informative`, `m_infocatalog` twice) point to chapter J's topics, so they become links in step 3 with those topics (the
help test refuses a link to a topic that does not exist yet).

**Checks on the laptop, one at a time:** `npm run lint`, `npm test` (275 files, 3,194 tests passed, 18 skipped), `npm run
typecheck`: all pass.

**CI on `60f7337`** (draft PR #170 into `dev`; the branch contains `dev`'s head `6ecc36d`):

- The full run [49752113758](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49752113758): 24 parts,
  all green; **1,259 passed, 0 failed, 17 skipped, 0 flaky**; 17 min 23 s wall-clock. Parts (time, the server's heap
  peak): 1 10.2 min 1,402 MB · 2 10.1 1,455 · 3 4.6 1,212 · 4 5.3 1,458 · 5 4.4 1,041 · 6 5.4 1,409 · 7 4.7 1,505 · 8 2.5
  909 · 9 8.2 1,272 · 10 2.5 1,083 · 11 5.5 1,631 · 12 4.2 1,389 · 13 4.9 1,394 · 14 3.6 1,191 · 15 5.0 1,316 · 16 4.4
  1,569 · 17 7.2 1,293 · 18 2.1 742 · 19 7.2 1,318 · 20 5.3 1,478 · 21 2.2 837 · 22 3.1 964 · 23 9.2 1,518 · 24 2.6 1,300.
  No part above 1,700 MB: no cut.
- The single-file check [49752119045](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49752119045):
  `e2e/slice-48/FH-02.spec.ts` (the example's catalog, Customer), three rounds, all green.

## 12. Step 3 (16 December 2026): the seven topics, the places, the "?", the portfolio

**What was built:**

- **The topics** (`src/domain/help/topics.ts`, D-T4): `j_entry`, `j_search`, `j_lineage`, `j_table`, `j_people`,
  `j_completeness`, `j_concept`, guides after `m_infocatalog` (88 topics: 26 guides, 56 terms, 6 modules). `HELP_SOON`
  holds K and L, «Help 5b»; «Proposals from InfoCatalog to InfoMapper» is gone from it, from `docs/help/README.md` and from
  `e2e/slice-48/S48-03.spec.ts` (D-J2). The five related links of §3 are links (`a_nav`, `c_concepts`, `c_informative`,
  `m_infocatalog` twice).
- **The places** (D-S6, D-T2): `HelpOpen`'s `{ catalog: { item?, q?, table? } }` (`HelpCatalogPlace`, any of six kinds);
  `helpPlace` writes the catalog's address (`src/data/example/places.ts`, `catalogPlace`); `m_infocatalog`'s address is
  unchanged. `tests/help-topics.test.ts` reads every catalog place back through InfoCatalog's `stateOf` and checks its item
  against `workspaceCatalogItems` over the example; 88 places, 85 distinct (`j_entry` shares `m_infocatalog`'s).
- **The "?"** (D-T3): `lineage`, `responsibility`, `completeness` in `HELP_TERMS`, drawn by the drawer's `Section`'s new
  `help` (`src/modules/infocatalog/app/item-drawer.tsx`); `HelpPage` on `/catalog` (`CatalogPage`, `CatalogHome` gives the
  places) and on `/catalog/window` (`WindowPage`, the example's when its organization is). The help store's Esc and Back
  come first (its window listeners in the capture phase).
- **The portfolio** (D-J6): «Help, chapters A to J, with a live example»; «Help for people, roles and settings and Data
  Vault (chapters K and L)», designed; `asOf` «16 December 2026» (set again on the merge day if it is later).
- **Specs:** `e2e/slice-58/S58-01` to `S58-04` (S58-05 is the full run at the closing); the earlier specs of §3's list
  (counts 89 and 8, the first greyed «Roles», «Help 5b», the portfolio's two lines, S48-01's keys).

**Every change from the accepted text** (`help-5a-topics.md`), with its reason:

| Topic | Accepted | Now | Reason |
| --- | --- | --- | --- |
| J1 how 2 | `Edit catalog entry`; `Examples` (`Value`, `Note`, up to 10) | `Write a catalog entry` (or `Edit catalog entry`); `Examples` (`Value`, `Note`, `Made up`; «+ Add an example», up to 10); the reader's note | §2 row 6; D-S7 |
| J1 how 3 | who writes | adds «never in an archived workspace» | §2 row 7 |
| J1 how 4 | [CC: the exact rule] | «every example must be marked `Made up` («Personal data: made-up values only.»); readers see only the made-up ones» | §2 row 8 |
| J1 walk 3 | «Open `Show examples`.» | «Press `Show examples`.» | it is a button |
| J1 walk 4 | «Its own entry: the description and #personal-data» | quotes the description | §2 row 11 |
| J1 walk 5 | «(for those who edit the catalog; …)» | the same, D-S7's words | D-S7 |
| J1 note 1 | «shown above the entry» | «shown at the drawer's top; the entry comes after Context» | §2 row 12 |
| J2 problem | "…", "personal data", "has no owner" in straight quotes | «…» | the help's marks |
| J2 how 1 | «What are you looking for?» | the field's placeholder | §2 row 13 |
| J2 how 3 | ticked values in one facet mean any of them | «Ticked values: any of them» | the app's words |
| J2 how 4 | `Add a condition`: `Has` / `Has no` → «has no mapping» | `+ Condition`, the seven layers | §2 row 15 |
| J2 walk 2 | the attribute and the column [and others] | five results, four kinds | §2 row 17 |
| J2 walk 3 | «Only the items marked personal data.» | one result, the column; the attribute's flag is no classification | D-S4, F5 |
| J2 walk 4 | `Has no` → Mapping | `Clear`, `+ Condition`: `Has` → `Requirement or rule` → three, «what BR-3 is about» | D-S4 (checked: each of the three names BR-3 only) |
| J2 note 4 | – | «Finding gaps.» WIND_DIR, CAPACITY, CREATED_BY | D-S4 |
| J3 how 1–3 | `Lineage`, `Impact`, «Click any node» | their notes («source → model → requirement», «what depends on this»), «Click any chip» | the app's words |
| J3 walk 2 | → BR-4 and BR-1 | → BR-2, BR-4 and BR-7 | §2 row 22 |
| J3 walk 3 | «Everything above, …» | five requirements, BR-1 and BR-6 through what the attributes feed | §2 row 23 |
| J3 walk 4 | «its mapping, its requirements» | «its source column, the facts it feeds and its requirements BR-2 and BR-4» | click-through: the drawer has no mapping chip |
| J3 walk 5 | «The example's canvas with Rental.price selected.» | «The canvas Topic: Transformation, with Rental.price selected.» | §2 row 24 |
| J4 how 2–3, 5 | `Start from` two values; `Show ▾` (Tags, Owner and steward, Personal data, …); `Markdown` and `Download .csv` | three starts, the five quick picks, `Related to`'s words; Show's six; `Markdown` or `CSV`, then the download | Other differences; §2 row 27 (Show has no «Personal data») |
| J4 walk | five steps of the accepted file | D-S5's five; walk 3 also names the mappings' cells and BR-5's «Owner: IT security» | D-S5; click-through |
| J5 how 2 | `Set owner and steward` … | adds the reader's note | D-S7 |
| J5 how 3 | «a requirement's owner is kept in InfoMapper» | with the app's words («· the target attribute's», «from InfoMapper (the requirement's owner)») | §2 row 33 |
| J5 how 4 | the read-only «Catalog editors» | adds «The example's organization has none.» | D-S2 |
| J5 walk 3 | «Open FLEET.» | «Click FLEET.» (the link in «inherited from») | click-through |
| J5 walk 4 | «Open Customer.» | «Search «customer» and open the entity Customer.» | click-through: the drawer has no way there |
| J5 walk 5 | «Open «Catalog editors».» → Sam | removed | D-S2 |
| J6 how 1 | «Filled: …», «Missing: …» | «{met} of {total} filled», ✓ or ○ with where to fill it | §2 row 34 |
| J6 how 3 | complete, one missing, two or more missing | «Complete», «Missing 1», «Missing 2 or more» | §2 row 35 |
| J6 how 4 | an entity's description | an entity's four; a table's or a column's description; an attribute's | F3, §2 row 36 |
| J6 walk 2 | Missing: Description, Owner, Data steward | «2 of 4 filled»: Owner and Data steward | F3, §2 row 37 |
| J6 walk 3 | – | «Open the table BIKE (from Bike's `Lineage`).» → «3 of 4 filled», only Description, owner and steward from FLEET | the prompt of step 3; D-S3 |
| J6 walk 4 | «Open Customer.» → «Every check is met» | «Search «customer» and open the entity Customer.» → «4 of 4 filled»; email «5 of 5», the rule met by BR-3 | §2 row 38; click-through |
| J6 walk 5 | «Filter Completeness → two or more missing.» | «Open `Filters` → Completeness, tick `Missing 2 or more`, then the `Entities` tab.» → seven entities | §2 row 39; click-through |
| J7 how 1 | the ⋯ menu | `Concept options`, with the model's reader note | §2 row 44, D-S7 |
| J7 walk 2 | Claude's draft | «People who hold an account and rent bikes: their account, contact data and who referred them.» | D-S1 |
| J7 walk 3 | the Model tab, Customer | «The canvas Topic: Direct copy, with Customer selected.» then the tooltip in the `Model` tab | F9, §2 row 42; click-through |
| J7 walk 4 | «Open the ⋯ menu.» → no «Edit definition…» | «Look for the ⋯ on Customer's head.» → not there for readers | F9, §2 row 43 |
| Every topic | Related topics by title | by id; J5's «Roles (chapter K)» `soon`, «Help 5b» | the record's form |

**The click-through** (16 December 2026, `npm run demo -- --reset` on `.data/preview-58.json`, port 3001, as Marek Lis, a
Reader of the example; never `.data/dev-db.json`; nothing else running; free memory 2,723 MB before, 2,337 MB after the
server stopped; no node process left). Every place opened its item, query or table; every step of the seven walks did what
it says, with these exceptions, all fixed in the texts above except the first:

- **J2 walk 5** (`Copy` → «Query copied.»): the browser pane refuses the clipboard, so the app showed its fallback (the
  query itself in the toast, `catalog-page.tsx:525-528`). Not a defect: `e2e/slice-40/S40-04.spec.ts` checks «Query
  copied.» with the clipboard allowed.
- **J4 walk 5** (`Download .csv`): the dialog opened with «28 rows, semicolons …», «lineage-all.csv» and `Download .csv`;
  the button was not pressed (no file downloaded on the laptop).
- J3 walk 4, J4 walk 3, J5 walks 3–4, J6 walks 4–5, J7 walk 3: words corrected (the table above).

Also seen: each drawer section's "?" opens its topic's popover, «See example →» opens the help page (J. InfoCatalog · …),
Esc closes the help and leaves the drawer, a second Esc closes the drawer; the same three "?" and the help page in the
details window (`/catalog/window`); no «Catalog editors» button in the example's catalog.

**Checks on the laptop, one at a time** (on `0825a01`): `npm run lint`, `npm test` (275 files, 3,195 tests passed, 18
skipped), `npm run typecheck`: all pass; after the click-through's text corrections `npm test` again (3,195 passed).

## 13. Step 4 (16 December 2026): the closing

**`ui:check`** (`npm run ui:check -- --label slice-58 --only help-j,example-j,example-catalog --widths 1280,1440,1920
--themes light,dark`, alone on the laptop; free memory 2,577 MB before, 2,482 MB after; its own server on 127.0.0.1:3400
and `.data/ui-check-db.json`, never the development file): **17 screens × 6 views = 102, every one clean**: 0 overlaps, 0
text out of its control, 0 words run together, 0 past the edge, 0 targets under 24 px, 0 cut text, 0 pages wider than the
screen, **0 text under 12 px** (report `.data/ui-check/slice-58-20261216-1049/report.md`). The screens, new in
`scripts/ui-check.ts`: chapter J's seven topics on the help page (`help-j-*`); the example's catalog with Customer, the
column RENTAL.PRICE, the table BIKE, Bike and the concept Customer open (the drawer's three "?"), «email» searched, the
lineage table from Customer (`example-j-*`, `example-catalog`); a "?" pop-over and the help page over the catalog
(`example-catalog-help-term`, `-help-page`); the details window (`example-catalog-window`).

**`npm run typecheck`** on the whole project: passes (below, with the commit). **The full run:** on the closing commit,
reported below.

**The docs:** a note under D-100 (chapter J's content) and one under AD-46 (the seed's changes, the catalog place, the
story test), in `docs/decisions.md`, quoted in the pull request's report for Łukasz's approval.

**The technical decisions, for Łukasz's approval** (Claude's proposals D-T1 to D-T8 as built):

- **D-T1** The example's catalog entries name their item by its column and seed key (`EXAMPLE_ENTRIES`,
  `src/modules/infocatalog/data/example.ts`); the three entities' entries keep their ids (`infocatalog:entry:{entity}`),
  FLEET's (`infocatalog:entry:system:FLEET`: owner «Fleet maintenance team», steward «Alex Modeller», no description,
  examples or tags) and Customer.email's (`infocatalog:entry:attribute:customer.email`: «The address the rider signed up
  with; also where receipts go.», #personal-data, no examples, owner and steward inherited) are new, by Alex at
  `EXAMPLE_AT`, written after the baselines; no concept row changes (D-S1), no `catalog_editor` (D-S2).
- **D-T2** `HelpOpen`'s catalog form `{ catalog: HelpCatalogPlace }` (`item?` of six kinds, `q?`, `table?: { start }`);
  `helpPlace` writes the catalog's address (`catalogPlace`, `src/data/example/places.ts`) and its words («in its catalog,
  with … open», «with «email» searched», «in its catalog's lineage table, from …»); the help test reads every catalog place
  back through InfoCatalog's `stateOf` and finds its item among `workspaceCatalogItems` over the example; a catalog place
  no longer needs an entry.
- **D-T3** The "?" keys `lineage`, `responsibility` and `completeness` (`HELP_TERMS`, drawn in
  `src/modules/infocatalog/app/item-drawer.tsx`), led by guides; the drawer's `Section` gains `help`, a `HelpTerm` after
  the heading's text; `HelpPage` on `/catalog` (`CatalogPage`'s `helpPlaces`, given by `CatalogHome`) and on
  `/catalog/window` (`WindowPage`'s `helpPlaces` and `example`, given by `CatalogWindow`).
- **D-T4** The topic ids `j_entry`, `j_search`, `j_lineage`, `j_table`, `j_people`, `j_completeness`, `j_concept`, guides
  (no `rules`; «Good to know» as `HelpNote`s), after `m_infocatalog` in the chapter's order; no new project or canvas
  (D-J1).
- **D-T5** `HELP_SOON` holds K and L, «Help 5b»; «Proposals from InfoCatalog to InfoMapper» is gone from it and from
  `docs/help/README.md` (88 active, 8 to come) (D-J2).
- **D-T6** The help test: 88 topics (26 guides, 56 terms, 6 modules), chapter J's order, 89 navigation buttons, 8 still
  to come (`["K Help 5b", "L Help 5b"]`), `SHARED` `{ i_create: "m_baselines", h_documents: "m_infodoc", j_entry:
  "m_infocatalog" }`, 85 distinct places; nine "?" keys led by guides; figures and canvases unchanged.
- **D-T7** The story test's chapter J (`tests/example-story.test.ts`): the five entries and no editor, the concept's
  Definition, FLEET's inheritance and BIKE's 3 of 4, Customer.email, Bike 2 of 4 and Customer 4 of 4 and the seven entities
  missing two or more, J2's searches, RENTAL.PRICE's lineage, read through the catalog's own server reads
  (`catalogSearchView`, `catalogItemView`) over the example with a scratch data file behind the router.
- **D-T8** Full runs after step 2 and at the closing; step 3's touched specs and `e2e/slice-58` by the single-file check;
  `ui:check`'s chapter J screens (`help-j-*`, `example-j-*`, `example-catalog-*`).

**The full run on `2e42906`** (contains `dev`'s head `6ecc36d`) [49769390602](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49769390602):
24 parts, all green; **1,265 passed, 0 failed, 17 skipped, 0 flaky**; 21 min 48 s wall-clock. Parts (time, the server's
heap peak): 1 14.7 min 1,457 MB · 2 8.2 1,636 · 3 4.5 1,200 · 4 5.5 1,339 · 5 4.1 1,115 · 6 5.4 1,428 · 7 7.3 1,272 · 8 2.5
1,018 · 9 8.3 1,268 · 10 3.9 933 · 11 5.6 1,648 · 12 6.1 1,301 · 13 4.7 1,341 · 14 3.6 1,292 · 15 3.4 1,196 · 16 4.2 1,588 ·
17 9.8 1,028 · 18 2.6 719 · 19 5.6 1,649 · 20 5.5 1,403 · 21 2.2 884 · 22 2.4 997 · 23 8.3 1,498 · 24 3.8 1,413 (with
`e2e/slice-58`). No part above 1,700 MB: no cut. A later commit that touches only Markdown in `docs/` keeps the run valid.

## 14. Łukasz's approval and the merge (16 December 2026)

Łukasz approves D-T1 to D-T8 and the notes under D-100 and AD-46 as written (16 December 2026), and gives the command to
merge. The portfolio's date stays «16 December 2026» (the merge day). The merge into `dev` is a merge commit; the tag
`slice-58` waits for Łukasz's manual review on `dev`.

## 15. Łukasz's acceptance and the tag (16 December 2026)

Łukasz checked the manual review steps on `dev` (the PR's list: chapter J's walk-throughs, the three "?" in the catalog
and in the details window, Query → Copy and Download .csv, BIKE's «inherited from FLEET», the portfolio's Help line) and
accepts the slice (16 December 2026). The annotated tag `slice-58` («Slice 58 – Help 5a: chapter J, InfoCatalog (7
topics, 88 active)», object `d20c959`) is on the slice's merge commit into `dev`,
`df45e4ee8267f41e7abde96702a995b045750bb8` (PR #170).
