# Slice 51 – Help 2b: chapter C, the logical model – acceptance (step 1: reconnaissance)

Branch `slice/51-help-2b-logical-model`, from `dev` at `0912ddc` (contains `37a5a64`; the tags `slice-48`, `slice-49` and
`slice-50` exist). The PRD `docs/prd/slice-51-help-2b-logical-model.md` and the accepted texts `docs/prd/help-2b-topics.md`,
both copied from Łukasz's Downloads folder on 11 December 2026 and checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `slice-51-help-2b-logical-model.md` | identical | `8daa10313f2e2540a50b89b071276d56515d094dd0d21504cafe5ea631fde893` |
| `help-2b-topics.md` | identical | `d10a1283760bbfc1caec84822bb534ad4fa46d41e9cdf4963a1185fc1dcc53e8` |

No application code in this step. Every label and message below was read in the code (file and line given). No screen
was opened: the example does not hold chapter C's additions yet, and what a reader sees in it (no ⋯ menus, greyed check
boxes) is read from the code; the click-through comes with step 3, as in slice 50. KB was not opened, read or measured.

## 0. Findings that change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| F1 | **The example already has definitions.** The story's "finding first" says no concept, entity or attribute has one. In fact all four concepts (`src/data/example/seed.ts:62-67`, stored as `description_html`, the column a concept's definition is written to, `src/domain/commands/concept.ts:133`), all five entities (`seed.ts:69-75`) and two attributes (Customer.email, Rental.duration_min, `seed.ts:90-93`) have one, all in the baseline. Two accepted walk-throughs quote different words: C1 step 4 (Customer: «People who hold an account and rent bikes …»; today «People who rent bikes: their account and contact data.») and C2 step 4 (Rental: «One hire of one bike by one customer, …»; today «One ride of one customer on one bike, from a start station to an end station.»). True: **no string has a length and no decimal a precision** (`seed.ts:255-258`). | D-C1. The other ~23 attribute definitions are written in step 2 and listed in its report for acceptance. |
| F2 | **A relationship Station 1 → 0..* City Mobility Report without a copy of Station's primary key is a model check line.** «Relationships without a copied key: Station – City Mobility Report (is reported in)» (`src/domain/model/checks.ts:327-340`, `:136-139`): the rule wants a copy of `station_id` on the many side; a copy of the business key `station_code` does not count (only primary keys, `:333`). A gap no topic names (D-100's rule). The self relationship is not checked (`:322`, «self relationships are not checked»). | D-C2. |
| F3 | **A mapping always reads at least one column** (`createMapping` takes one `sourceColumnId`, `src/domain/commands/mapping.ts:48`; the last input cannot be removed, `:199`). City Mobility Report.permit_number with «a made-up constant rule» has no column to read, so it would be an unmapped attribute: a gap (`notFed`, `src/compose/example-gaps.ts`) no topic names. The same holds for CMR.station_code: a copy is not a mapping; unmapped it is a gap too. | D-C3 (permit_number); station_code mapped from STATION.STATION_CD by direct copy (D-T2). |
| F4 | **Bike.serial_number cannot take its column's length.** BIKE.SERIAL_NO is `varchar(16)` at the sign-off and `varchar(20)` after FLEET's re-import (slice 50). With `string(16)` the re-import makes the mapping a type problem («varchar(20) does not fit string(16): values can be longer than 16 characters.», `src/domain/model/type-check.ts:111-113`): a new Model consistency group «Type conflicts» in every project showing Bike (`src/domain/source-changes/consistency.ts:143-147`) and the status bar's «Type problems 1»; the re-import's plan may change too, which B3 quotes. | D-C4: `string(20)` (fits before and after). |
| F5 | **Mapping Weather and City Mobility Report changes Help 2a's and Help 1's texts** (Q3): DAILY_WEATHER feeds an entity, six columns are read, a fourth mapping waits for Sam (rainy_days), the Model tab holds seven entities. | Updated in step 2 with the seed (§3). |
| F6 | **Several accepted walk-throughs ask for something the place's canvas or a reader does not have** (C1 step 4: a reader has no ⋯ menu; C3 step 5: no CUSTOMER card on *Topic: Attributes*; C6 step 3: no Bike Model card on *Topic: Relationships*; C7 step 3: a logical relationship's panel shows no key; C9 step 4: panels show no values). | §2, the text changes; D-C5 for the canvases' cards. |
| F7 | **Two related topics in the file do not exist** under those titles, which the help test refuses (`tests/help-topics.test.ts:46-55`): «Canvases and frames (Help 4)» (C5) and «Direct copy (the type check)» (C3). Chapter F holds «Names or aliases on a canvas» (Help 4), which overlaps C5. | §2; D-C10. |

## 1. Q1 – The seed's additions, before the sign-off

**How the baseline is taken** (`src/compose/example-seed.ts:66-85`): `addExampleModel` writes the rows as they stood at the
sign-off, `addExampleStar` the star, `addExampleBaseline` takes the content by the ordinary rule
(`baselineContentOfRows`), and only then `addExampleLaterChanges` adds 9 December. **Everything chapter C adds is written
in `addExampleModel` (or a function called before the baseline), dated before 12:00 UTC on 8 December**, so it is in the
baseline's content and in Now alike: Compare with Stage 1 sign-off keeps its nine lines (`tests/example-seed.test.ts:63-80`
proves it), and `example-baselines.json` is rebuilt with the additions inside.

**The additions** (with the decisions of §5 as recommended):

| # | What | Rows | When (UTC, 8 December) |
| --- | --- | --- | --- |
| 1 | Definitions: the ~23 attributes without one; Customer concept and Rental entity per D-C1; Weather, City Mobility Report and their attributes | `definition_html`/`_text` by `plainTextPair`, as today | with their rows |
| 2 | Lengths, precision, scale on every logical attribute with a source: a direct copy takes `logicalTypeOf(column)` (the app's own rule for "a column dropped on an entity card's header", `src/domain/commands/attribute.ts:391-434`, `type-check.ts:189-215`), so every type check says «… fits …»; a transform's target is given its own (Rental.distance_km `decimal(9,3)`, Rental.status `string(60)` as CODE.LABEL, Bike Model.bike_type `string(10)`); Bike.serial_number `string(20)` (D-C4); a copy takes its original's (`FOLLOWED_COLUMNS`) | the attribute rows | `EXAMPLE_AT` (09:00), as the rows |
| 3 | Station.geo_point `custom`, `custom_type: "geography"`, no mapping (a deliberate gap, named in C3) | 1 attribute | 09:00 |
| 4 | Aliases Customer *Rider*, Station *Dock*, Rental.duration_min *Ride time (min)*; the canvas *Topic: Aliases* with `entity_names` and `attribute_names` = `alias` (D-64) | entity, attribute, canvas | 09:00 |
| 5 | Customer refers Customer: `from_role` *Referrer* (the right end, 0..1), `to_role` *Referred customer* (the top end, 0..*); Customer.referred_by a copy of customer_id (`copied_from_attribute_id`, `is_foreign_key`, integer); CUSTOMER.REFERRED_BY mapped by direct copy, approved by Sam, and its Not needed mark cleared (the README's note, slice 48's G7). REFERRED_BY stays without the source's foreign key flag: BOOKING declares no key on it (slice 50, step 2), and declaring one would change BOOKING's first import («2 new relationships») and B5. | relationship, attribute, mapping, column | 09:00, approved 10:00 |
| 6 | Weather (Context, concept Stations): obs_date and district (both Primary key), temp_min_c, temp_max_c, precip_mm, wind_speed_kmh, each a direct copy from DAILY_WEATHER, approved by Sam; no relationship | entity, 6 attributes, 6 mappings | 11:40, approved 11:55 (after WEATHER's import, 11:00) |
| 7 | City Mobility Report (Informative, concept Stations): station_id (copy of Station.station_id, Foreign key, D-C2), station_code (copy of Station.station_code, mapped from STATION.STATION_CD), month (RENTAL.START_TS), rentals (RENTAL.START_STATION_ID, START_TS), revenue (RENTAL.START_STATION_ID, START_TS, PRICE), avg_bikes_docked (STATION_STATUS.STATION_CD, TS, BIKES_DOCKED), rainy_days (DAILY_WEATHER.OBS_DATE, DISTRICT, PRECIP_MM, STATION.DISTRICT; In review), permit_number per D-C3; Station 1..1 → 0..* «is reported in»; transformations with rules, every column an input | entity, 7–8 attributes, mappings, relationship | 11:45, approved 11:55 |
| 8 | Naming conventions (`workspace.naming_conventions`, D-C9) | workspace | 09:00 |
| 9 | Ten canvases in *Learn: C The logical model* (§4) | canvas, project_canvas, canvas_item | 09:00 |

**By hand or through the app's commands** (PRD Q1): the copies, the self relationship and the mappings are rows written by
hand in `addExampleModel`, as Help 1's copies and relationships are (`seed.ts:350-355`, `:465-480`); the app's commands
would each need a context and a write set before the baseline and give nothing the rows do not, since no change is raised.
What the commands guarantee is checked instead by `tests/example-story.test.ts`, with the domain's own rules: every copy's
followed columns equal its original's (`followOriginals` writes nothing), a copy of a primary key is flagged Foreign key
and of another attribute not, every mapping's type check passes (`checkMappingTypes`), the relationship sentences
(`relationshipSentences`), the dates before the sign-off and each canvas's cards. D-T1.

**What stays as it is:** the re-imports of 9 December (`src/data/example/later.ts`) touch none of the additions; with
D-C4 the story test's replay and FLEET's change stay the same (step 2 confirms it by the test, R1).

## 2. Q2 – Every `[CC: check]` mark, and the other differences

| # | Where | The file says | The app | Change to the accepted text |
| --- | --- | --- | --- | --- |
| 1 | Story | the date rule keeps Compare at nine | True when the additions are written before `addExampleBaseline` (§1). | None. |
| 2 | Story | lengths change some type check lines; CC lists them | §3. | None here. |
| 3 | C1 how 1 | «In the `Model` tab, `+` adds a concept (*"Concept name, then Enter"*)» | `+` on a concept's head is `New entity in {concept}` (`left-panel.tsx:285`); a concept is added with the button `New concept` at the foot of the Model tab, whose field says «Concept name, then Enter» (`:353-366`); editors only. | «At the foot of the `Model` tab, `New concept` (*"Concept name, then Enter"*); the `+` on a concept's head adds an entity to it.» |
| 4 | C1 rules | a concept deleted: «the dialog says where they go» | «{concept} holds {n} entities: …. Entities are not deleted with a concept; move them first.», a `Move them to` drop-down and the button «Move {n} and delete {concept}»; the only concept holding entities: «It is the only concept and holds …. Create another concept to move them to first.» (`delete-concept-dialog.tsx:52-90`) | What: «Entities are not deleted with a concept; move them first.» and `Move them to`. |
| 5 | C1 rules | «An entity has no concept: it stands under its own head» | Not possible: `entity.concept_id` is required (`src/domain/types.ts:213`); outside a concept frame a new entity's concept is chosen in a picker (D-72), which can make a new one (D-76). | Row replaced: «A new entity is made outside a concept frame → The app asks for its concept, «Concept for the new entity», and can create one.» (`concept-pick.ts:31`). |
| 6 | C2 rules | an entity deleted: «the delete dialog lists what goes with it» | «Delete {name} from the model?», a table «What / What happens»: attributes, mappings, relationships «deleted», canvases «removed from …», requirements, copies, projects (`delete-entity-dialog.tsx:56-80`). | «… lists what goes with it: its attributes, mappings and relationships, and the canvases it leaves.» |
| 7 | C3 walk 5 | «Click the line from CUSTOMER.EMAIL» → the real line | «varchar(120) fits string(120).» (`type-check.ts:100-115`). *Topic: Attributes* has no CUSTOMER card (F6). | «Under `Comes from`, open CUSTOMER.EMAIL's mapping.» → «The type check compares the lengths: «varchar(120) fits string(120).»» |
| 8 | C3 rules | `custom`: «the type check cannot compare it» | It compares names: a column whose type is the custom type's name fits, any other does not, e.g. «varchar(40) does not fit geography. Add a transformation rule or change the attribute's data type.» (`type-check.ts:128-129`; test `type-check.test.ts:48`). | «`custom` is chosen → The type check fits only a column whose type has that name, e.g. ⟦geography⟧» |
| 9 | C5 how 3 | a card shows its alias or its name on its own (the card's menu) | True: the entity card's menu has the segments `Entity name` and `Attribute names`, each `Name` · `Alias` (`canvas-host.tsx:67-71`, `:463-468`). | «… the card's menu: `Entity name` and `Attribute names`, `Name` or `Alias`.» |
| 10 | C5 notes | «Documents print names» | The data dictionary prints an `Alias` field and column (slice 46, D-97), on in the preset «Data dictionary for the business»; the column only where an attribute has an alias (`builders.ts:148`). | Mistake rewritten: «**Aliases on the canvas only, a document for the business without them.** Turn on the data dictionary's `Alias`: it prints both.» |
| 11 | C6 rules | deleted: «Relationship deleted»; the foreign key copy stays | True (`deleteRelationship` writes only the relationship, `relationship.ts:165`; toast «Relationship deleted», `relationship-panel.tsx:56`). The copy then shows in Model checks: «Keys copied without a relationship» (`checks.ts:132-135`). | Adds «… and Model checks lists it under «Keys copied without a relationship».» |
| 12 | C6 rules | an entity deleted: relationships go, «listed in the dialog» | Counted, not listed: «{n} relationships · deleted» (`delete-entity-dialog.tsx:61`). | «… counted in the dialog» |
| 13 | C8 walk 3 | the real sentences | «Each Customer refers zero or more Customer as Referred customer.» and «Each Customer belongs to zero or one Customer as Referrer.» (`relationship-sentences.ts:16-21`, with §1 row 5). | Both quoted. |
| 14 | C9 rules | mapped attributes count for coverage | True: D-31's rule (`lookupModel.coverageOf`); no requirement links Weather in the example. | None. |

**Other differences** (no mark; the app wins):

| Topic | The file | The app | Change |
| --- | --- | --- | --- |
| C1 walk 4 | «Open Customer's Concept options and Edit definition…» | A reader has no ⋯ menu (`left-panel.tsx:278`, `editable &&`); the head's tooltip is «{concept}: {definition}» (`tree-data.ts:400-403`). | «Point at Customer's head in the Model tab.» → «Its tooltip: «Customer: …»» |
| C1 walk 5 | «Select Bike Model» | on *Topic: Concepts* with D-C5 | None (D-C5). |
| C2 rules | an own stereotype removed: «its entities keep no stereotype» | They take the one you choose: «{n} entities have this stereotype. Choose the one they get instead:», «Remove and move {n} entities», «One undo step brings back the stereotype and every entity's.» (`stereotypes-box.tsx:42-48`). | What: «You choose the stereotype its entities get; «One undo step brings back …»» |
| C3 how 1 | «in the entity's panel (`Add attribute` in the card's menu, or drag a source column onto the card)» | `Add attribute` in the entity panel (`entity-panel.tsx:240`) and the card header's menu (`canvas-host.tsx:454`); a column dropped on the card's header makes an attribute named after it, with its type and length (`attribute.ts:391-434`). | «`Add attribute` in the entity's panel or its card's menu, or drop a source column on the card's header: the new attribute takes the column's name, type and length.» |
| C3 how 3 | «(*"The type's name, e.g. uuid."*)» | «The type’s name, e.g. uuid.», a hint under the field (`attribute-panel.tsx:234`). | The app's apostrophe. |
| C3 walk 4 | «Select Station.geo_point on Topic: Context entity» | With D-C5 Station is on *Topic: Attributes*. | «Select Station.geo_point.» |
| C4 how 2, rules | `Paste attribute "…"`; «This attribute follows …. Use "Stop following" …» | `Paste attribute “{name}”` (`canvas-host.tsx:455`); «This attribute follows {path}. Use “Stop following” to change it.» (`copies.ts:158`). | The app's quotes. |
| C4 how 4 | — | A paste also copies the alias and the definition (`attribute.ts:299`, `:311`). | Optional addition to step 4: «It takes the original's alias and definition, which you may change.» |
| C5 how 2 | «`Names or aliases` in the toolbar» | The toolbar's button `Names ▾` (`NamesMenu.tsx`), its group named «Names or aliases» (`NamesSwitch.tsx:53`). | «`Names ▾` in the canvas toolbar: …» |
| C5 walk 4 | «turn Entity aliases off → Not offered: …» | The check boxes are greyed with the tooltip «Only editors change what this canvas shows» (`NamesSwitch.tsx:21`, `:33-42`). | «Greyed; the tooltip says «Only editors change what this canvas shows».» |
| C5 related | «Canvases and frames (Help 4)» | No such title (F7); «Names or aliases on a canvas» (F, Help 4) and «Frames» (F, Help 4) exist. | «Names or aliases on a canvas» (D-C10). |
| C3 related | «Direct copy (the type check)» | «Direct copy» and «The type check» (D, still to come) are two topics. | Both. |
| C6 walk 3 | «Select Bike Model classifies Bike» | Bike Model is not on *Topic: Relationships* as proposed (F6). | D-C5 (add it). |
| C6 how 2 | the cardinality «at each end» | Fields `At the {entity} end` with `0..1`, `Exactly 1`, `0..*`, `1..*` (`relationship-panel.tsx:21-27`, `:124-147`). | «`At the {entity} end`: …» |
| C7 walk 3 | «*End station*, and its key Rental.end_station_id» | A logical relationship's panel shows no key (only InfoCube's section, `PANEL_SECTIONS.relationship`). | «*End station*; its key is Rental.end_station_id (Keys and foreign key copies).» |
| C7 rules | «Role at the right end», «Role at the top end» | Labels (`roleLabel`, `relationship-panel.tsx:34`). | As `label` marks. |
| C8 how 1, rules | «Pick a different entity, or use "Relate to itself" in the card's menu.» | «Pick a different entity, or use “Relate to itself” in the card's menu.» (`canvas-host.tsx:282`). | The app's quotes. |
| C9 walk 4 | «Select Station.district → The same district values» | Panels show no values. | «Station.district and Weather.district are both `string(40)`, district names: rentals meet the weather through the start station's district and the day, as Weather's definition says; there is no key relationship.» |
| C10 walk 3 | «*"count of rentals starting at the station in the month"*» | The story gives the rule as «count of RENTAL rows whose START_STATION_ID is the station and START_TS in the month». | One rule, quoted as the seed stores it (D-C11). |
| C10 title | «An Informative entity: a report» | `HELP_SOON` and the README say «An Informative entity (a report)» (`topics.ts:1370`). | D-C7. |
| C11 how | — | The tab's four boxes in this order: `Classifications`, `Entity stereotypes`, `Concept colours`, `Naming conventions` (`conventions.tsx:93-130`); the naming box's hint: «… nothing checks names against them yet.» (`:44`). | None (the order matches). |
| C11 good to know | the language renames nothing | True: `updateWorkspaceSettings` writes only the workspace's row (`src/domain/commands/workspace.ts:85`). | None. |

Checked and right as written: C1 how 2 (the menu's items, `Rename` with «Dbl-click», `left-panel.tsx:309-323`), how 4;
C1 walk 2's colours (`seed.ts:63-66`); C2 how 2 and its five definitions word for word (`stereotypes.ts:37-41`), the head
«Entity · {stereotype}» (`entity-panel.tsx:100`), the definition under the fields (`:146-150`), the tree's stereotype
name (`tree-data.ts:171-192`); C3 how 2 (`types.ts:184-197`), 4, 5, 6 (`attribute-panel.tsx:160-176`), the rule «Follows
…» (`:240`); C4 how 3 (`attribute.ts:307-308`: a primary key's copy is flagged Foreign key, no copy keeps Business key);
C5 how 1 and rules; C6 how 1 («Draw a relationship from this entity», `CardNode.tsx:230`), 3, rule 1 («is related
to»); C7 how 2–3 and walk 4; C8 how 1–3 and «no line on the overview» (`Overview.tsx:40`); C11 how 2–5 (placeholders
`conventions.tsx:336`, `stereotypes-box.tsx:247`).

## 3. Q3 – Help 1's and Help 2a's texts the additions change

Written in step 2 with the seed, so `dev` never shows an untrue walk-through:

| Topic | Today (`src/domain/help/topics.ts`) | Proposed |
| --- | --- | --- |
| direct how 4, walk 2 (`:761`, `:767`) | «varchar(120) fits string.» | «varchar(120) fits string(120).» |
| a_panels walk 4 (`:194`) | «Four concepts, Customer, Rental, Fleet and Stations, with their five entities» | «… with their seven entities» |
| b_systems walk 5 (`:336`) | «… under `Feeds entities` «This table does not feed any entity yet.»: it waits for Help 2b's Weather.» | «… under `Feeds entities`, Weather: each of its six attributes is a direct copy of a column.» (exact words from the panel in step 2) |
| b_states walk 4 (`:466`) | «WIND_DIR: not needed; the others not used, waiting for Help 2b's Weather.» | «WIND_DIR: not needed; the others go to Weather's attributes.» |
| m_foureyes intro, walk 4 (`:1287`, `:1292`) | «Three mappings still wait for Sam.»; the two in review named | «Four mappings …»; walk 4 adds «and City Mobility Report.rainy_days on Topic: Informative entity, whose rule the booking team must confirm.» |
| Related (`:136`, `:205`, `:521`, `:569`, `:741`) | «Metadata conventions», «Attributes and data types», «Relationships and cardinality» still to come | links to the active topics |

Unchanged and still true: m_baselines (nine lines; the filter «status» still finds Rental.status only: no addition is a
change since the sign-off), m_infodoc (the document from the baseline then also prints the new entities, the aliases in
its dictionary's `Alias` column and the lengths; its walk-through names none of them), m_infocatalog, a_show (no new
model check with D-C2 (a)), B3 (with D-C4). Seed texts outside the topics: project C's description («Keys, foreign key
copies and calculated attributes.», `seed.ts:209`) becomes «Concepts, entities, attributes, keys, copies, aliases,
relationships and conventions.»; project A's («two sources, five entities», `:207`) is already outdated since slice 50 and
is corrected in the same commit (it names no walk-through).

Earlier specs that change: `e2e/slice-48/S48-03.spec.ts:47-51` (30 → 41 topics, 67 → 56 greyed, the first greyed one
«Help 2c»), `e2e/slice-50/S50-01` (C and D's «Help 2b» → D's «Help 2c»), `e2e/slice-50/S50-03.spec.ts:50` (DAILY_WEATHER's
«This table does not feed any entity yet.»).

## 4. Q4 – The canvases and the places

Ten canvases in *Learn: C The logical model*, one row each (H3.1), dated 09:00 on 8 December; the canvas keys avoid
`relationships` (*Topic: Source relationships*) and `roles` (*Topic: Role-playing dimensions*), which are taken:

| Topic | Id | Kind | Canvas key, name | Cards (left to right) | Opens with |
| --- | --- | --- | --- | --- | --- |
| C1 Concepts and colours | `c_concepts` | term | `concepts`, Topic: Concepts | Customer, Rental, Bike Model, Bike, Station (D-C5) | nothing selected |
| C2 Entities and stereotypes | `c_entities` | term | `entities`, Topic: Entities and stereotypes | Customer, Rental, Bike Model, Weather, City Mobility Report | entity Customer (`?entity=`) |
| C3 Attributes and data types | `c_attrs` | term | `attributes`, Topic: Attributes | Customer, Rental, Station (D-C5) | Customer.email (`?row=`) |
| C4 Copy and paste an attribute | `c_copy` | term | `copy`, Topic: Copy and paste | Station, City Mobility Report | City Mobility Report.station_code (`?row=`) |
| C5 Aliases | `c_aliases` | term | `aliases`, Topic: Aliases | Customer, Station, Rental, aliases shown | entity Customer |
| C6 Relationships and cardinality | `c_rels` | term | `lrels`, Topic: Relationships | Customer, Rental, Bike, Bike Model, Station (D-C5) | Customer rents Rental (`?rel=`) |
| C7 Relationship roles | `c_roles` | term | `lroles`, Topic: Roles | Station, Rental | Station starts Rental |
| C8 A relationship to itself | `c_self` | term | `self`, Topic: Self relationship | Customer | Customer refers Customer |
| C9 A Context entity | `c_context` | term | `context`, Topic: Context entity | Weather, Station, DAILY_WEATHER | entity Weather |
| C10 An Informative entity | `c_informative` | term | `informative`, Topic: Informative entity | City Mobility Report, Station, RENTAL, STATION_STATUS, DAILY_WEATHER | entity City Mobility Report |
| C11 Metadata conventions | `c_conventions` | guide | – | – | the workspace home on `?tab=conventions` |

- Every place differs from every other (the help test, `tests/help-topics.test.ts:101-103`); C7's relationship is the
  logical `relationship:start` on its own canvas, G's Role-playing place the dimensional one.
- **C11 is a new kind of home tab:** `HelpOpen`'s `home` gains `"conventions"` (`topics.ts:100`) and `places.ts`'s
  `HOME_TABS` its query and words, «on its Metadata conventions tab» (`places.ts:70`). The tab is shown to every member,
  readers included (`CORE_HOME_TABS`, `src/ui/home-tabs.ts:12`; D-78).
- **The words of a relationship without a role** are «the relationship rents» today (`places.ts:47-50`: its role, else
  its verb). Proposal: «the relationship Customer rents Rental» when there is no role (D-T5); Help 1's and 2a's words
  keep their roles («the relationship Start station»).
- Figure sizes: five cards in a row are drawn as *Topic: Re-import* was in slice 50 (about 45 % at 1,440 px); C8's one
  card is exempt from the landscape check (`help-figures.test.ts:38`). The self relationship's loop and the alias tint
  are drawn by the figure engine as on the canvas (`figure.ts:237`, `applyNames`); step 2 looks at both.
- **Chapter C's order** on the help page and the project's tab order: D-C8.

## 5. Q5 – The help test's extension

- `src/domain/help/topics.ts`: C1–C11 in `HELP_TOPICS`; chapter C leaves `HELP_SOON`; D's slice «Help 2c».
- `tests/help-topics.test.ts`: 41 topics (9 guides, 26 terms, 6 modules, `:15-17`); 56 still to come, D's «Help 2c»
  (`:58-65`); 41 places, their words, C11's `?tab=conventions` (`:108-122`); the app's words of chapter C (e.g.
  «varchar(120) fits string(120).», «Each Customer refers zero or more Customer as Referred customer.»).
- `tests/help-figures.test.ts`: 26 figures on 26 canvases (`:13-14`, `:45-50`).
- `tests/help-labels-in-topics.test.ts`: labels built at run time join `BUILT` (`:14-19`): `New entity in {concept}`,
  `Paste attribute “…”`, `Role of {entity}`, `Role at the right end` and `Role at the top end` (from `roleLabel`),
  `At the {entity} end`, `Entity · {stereotype}`.
- `tests/example-seed.test.ts`: seven logical entities (`:110`), the canvases and projects (`:127-145`), Not needed only
  CREATED_BY and WIND_DIR (`:172`), the gaps (`:175-200`): `notFed` + Station.geo_point (and permit_number with D-C3 (b));
  `notApproved` + «DAILY_WEATHER.OBS_DATE + … → City Mobility Report.rainy_days: review»; `unreadColumns` − DAILY_WEATHER's
  six, − STATION_STATUS.BIKES_DOCKED, STATION_CD, TS; `checks` and `consistency` unchanged (D-C2 (a), D-C4).
- `tests/example-story.test.ts`: chapter C's checks of §1 (D-T1).
- `tests/help.test.ts`: only with D-C6.

## 6. Q6 – Risks, the split, the path, the full run

**The slice number:** 51 is free (no tag `slice-51`, no other branch or PRD). Confirmed.

**The path:** as slice 50: no data model, no file format, no shared infrastructure (the builder, the help's record, one
case in `places.ts`). Four steps as the PRD lists; full runs after step 2 (the seed touches every help and example spec)
and at the closing, none after step 3 (D-T6, the rule slice 50 settled with D-T3).

**The split, confirmed with one move:**

1. Reconnaissance (this).
2. **The example's additions** (§1) and **Help 1's and 2a's texts** (§3) in the same step; `npm run example:build`; the
   seed and story tests; the three earlier specs of §3 that read the seed (S50-03); full run.
3. **The 11 texts, the places, the help test:** C1–C11 with the changes of §2, `HelpOpen`'s `conventions`, the related
   links, `HELP_SOON` (C out, D «Help 2c»), `docs/help/README.md` (41 active, 56 to come, the gaps, the notes for Help 2b
   moved or closed), S48-03 and S50-01, the slice's specs, D-C6's "?" if chosen.
4. Closing as the PRD says.

**The full run's parts:** `e2e/slice-51` joins part 23 (from `slice-48`, `e2e/parts.ts:51`, with 48, 49 and 50). Watch its
heap (the rule: above 1,700 MB in two runs in a row, or 1,900 MB once, cut on a `chore/` branch, without asking).

**Risks:**

- R1: lengths and the re-imports: with D-C4 every type check fits before and after 9 December; the story test's replay
  and Compare's nine lines prove it in step 2.
- R2: copies and originals drift if typed by hand: the story test compares their followed columns (D-T1).
- R3: the document from the baseline grows (two entities, aliases, lengths); its specs (`e2e/slice-48`) count no pages.
- R4: InfoCatalog's example reads the same model: Customer's lineage gains referred_by (still «From the table CUSTOMER …
  to Customer and Dim Customer»).
- R5: five-card figures are small (45 %), as *Topic: Re-import* was; no two-row exception is proposed.

## 7. Decisions for Łukasz

**Business:**

- **D-C1** The definitions (F1): (a) keep the existing ones, but write Customer's concept and Rental's entity in the
  accepted texts' words, so C1 and C2 quote the example; add the ~23 attributes' and the new entities' (recommended); (b)
  keep all existing ones and quote them in C1 and C2.
- **D-C2** Station → City Mobility Report's key (F2): (a) City Mobility Report also holds station_id, a copy of Station's
  primary key (Foreign key), besides station_code, a copy of the business key (recommended: no new check line, and C4's
  contrast "a key's copy is flagged, a business key's is not" stands on one entity); (b) station_code only, and C10 names
  the check line «Relationships without a copied key» as a deliberate gap (a_show changes too).
- **D-C3** permit_number (F3): (a) leave it out (recommended: no walk-through reads it); (b) keep it unmapped, a gap C10
  names; (c) a transformation reading STATION.STATION_CD with a made-up rule.
- **D-C4** Bike.serial_number's length (F4): `string(20)` before the sign-off, room for both column types (recommended);
  or no length.
- **D-C5** Cards added to the file's canvases so the walk-throughs can be followed: Station on *Topic: Attributes* (C3
  step 4), Bike Model on *Topic: Relationships* (C6 step 3), DAILY_WEATHER on *Topic: Context entity*, and *Topic: Concepts*
  as five cards (Customer, Rental, Bike Model, Bike, Station) rather than every entity of the four concepts (seven cards
  are too small to read) (recommended); or the walk-throughs drop the steps.
- **D-C6** A "?" for chapter C (D-101 asks one for a new term; slice 50 chose none, D-B6): (a) the existing `Role of …`
  "?" lists Relationship roles first, then Role-playing dimensions, and a new key for `Role at the right end` and `Role at
  the top end` explains A relationship to itself (the README's note; recommended); (b) none in this slice.
- **D-C7** C10's title: «An Informative entity (a report)», as `HELP_SOON` and the README list it (recommended), or «An
  Informative entity: a report».
- **D-C8** Chapter C's order with Help 1's two: Concepts and colours, Entities and stereotypes, Attributes and data types,
  Keys and foreign key copies, Copy and paste an attribute, Calculated attribute, Aliases, Relationships and cardinality,
  Relationship roles, A relationship to itself, A Context entity, An Informative entity, Metadata conventions; the
  project's canvases in the same order (recommended); or C1–C11 first, then Help 1's two.
- **D-C9** The naming conventions as the example names things: «Entities: singular, Title Case. Attributes: snake_case;
  units as a suffix (_km, _kmh, _min, _c, _mm). Keys: _id; business keys _number or _code.» (recommended: the example has
  wind_speed_kmh, station_code, model_code), or the file's words.
- **D-C10** «Names or aliases on a canvas» (F, Help 4) overlaps C5: keep it for Help 4, C5 links to it (recommended), or
  drop it from the backlog.
- **D-C11** One rule for rentals, as the seed stores it and C10 quotes it: «Count of RENTAL rows whose START_STATION_ID is
  the station and whose START_TS falls in the month.» (recommended), or the walk-through's shorter words.

**Technical (Claude's):**

- **D-T1** The additions as rows in `addExampleModel` before the baseline, checked by the story test with the domain's
  rules (§1).
- **D-T2** Lengths from `logicalTypeOf` of each direct copy's column; CMR.station_code also mapped from STATION.STATION_CD.
- **D-T3** Times: the core rows at 09:00 (approvals 10:00), Weather at 11:40 and City Mobility Report at 11:45 (after
  their sources' imports), Sam's approvals at 11:55; all before the sign-off at 12:00 UTC.
- **D-T4** The canvas keys of §4.
- **D-T5** A relationship without a role is named «the relationship {from} {verb} {to}» under "Open in example".
- **D-T6** Full runs after step 2 and at the closing.

## 8. Changes to the accepted texts (summary)

From §2 and §3: C1 how 1, rules 1 and 3, walk 4; C2 rules 2 and 3; C3 how 1 and 3, walk 4 and 5, rule 3, related; C4 how
2, rules 2 (quotes), optionally how 4; C5 how 2–3, walk 4, the documents mistake, related; C6 how 2, rules 2–3, walk 3
(D-C5); C7 walk 3, rules (marks); C8 how 1 and rule (quotes), walk 3; C9 walk 4; C10 walk 3 (D-C11), title (D-C7); and the
Help 1 and 2a texts of §3. Each goes into the app with its reason in step 3's report (§3's in step 2's).

## 9. Łukasz's decisions (11 December 2026)

Step 1 accepted. Every change to the accepted texts listed in §2, §3 and §8 is accepted: the app wins.

**Business (as recommended):**

- **D-C1** Keep the existing definitions; rewrite only Customer's concept and Rental's entity in the accepted texts'
  words, and add the missing ones.
- **D-C2** City Mobility Report also gets station_id, a foreign-key copy of Station.station_id, besides station_code; no
  model check on that relationship.
- **D-C3** permit_number is left out, and removed from C10's texts.
- **D-C4** Bike.serial_number is `string(20)`.
- **D-C5** The cards listed in §4 are added so every step can be followed (five on *Topic: Concepts*).
- **D-C6** The "?" on `Role of …` lists Relationship roles first, then Role-playing dimensions; a new "?" for `Role at the
  right end` and `Role at the top end` explains A relationship to itself.
- **D-C7** C10's title «An Informative entity (a report)». **D-C8** Chapter C's order with Keys and Calculated slotted
  in (§7). **D-C9** The naming conventions in the example's own names. **D-C10** «Names or aliases on a canvas» stays for
  Help 4. **D-C11** One rule for rentals, as the seed stores it.

**Technical (Claude's, as proposed):** D-T1 (hand-written rows before the baseline, checked by the story test with the
domain's rules), D-T2 (lengths from each mapped column by `logicalTypeOf`), D-T3 (fixed times before the sign-off, 13:00
in Warsaw, 12:00 UTC), D-T4 (canvas keys `lrels` and `lroles`), D-T5 (a relationship without a role named by its
sentence), D-T6 (full runs after step 2 and at the closing); C11 opens `?tab=conventions`, a new place type.

## 10. Step 2 (11 December 2026): the example's logical model and Help 1's and 2a's texts

**The builder** (`src/data/example/seed.ts`, `ids.ts`): every addition is a row of `addExampleModel`, written before the
baseline is taken, so it is in the content of Stage 1 sign-off and in Now alike.

| What | In the seed |
| --- | --- |
| Definitions (D-C1) | Every logical attribute (`ATTRIBUTE_DEFINITIONS`, 45); Customer's concept «People who hold an account and rent bikes: their account, contact data and who referred them.»; Rental's entity «One hire of one bike by one customer, from taking it at a station to returning it.»; Weather's and City Mobility Report's. The other concepts and entities keep theirs. |
| Types (D-T2, D-C4) | `exampleType`: given by hand (`TYPE_GIVEN`: Bike.serial_number `string(20)`, Customer.phone `string(20)` (its mapping comes after the sign-off, so the rule cannot find it), Bike Model.bike_type `string(10)`, Rental.distance_km `decimal(9,3)`, Rental.status `string(60)`, the report's revenue `decimal(12,2)` and avg_bikes_docked `decimal(6,1)`, Station.geo_point `custom` `geography`), else a copy's original's, else `logicalTypeOf` of the direct copy's column. Every string has a length, every decimal a precision. |
| Aliases (C5) | Customer *Rider*, Station *Dock*, Rental.duration_min *Ride time (min)*; *Topic: Aliases* shows aliases in both dimensions (`EXAMPLE_ALIAS_CANVAS`). |
| Customer refers Customer (C8) | Referrer at the right end (0..1), Referred customer at the top end (0..*); Customer.referred_by, a copy of customer_id, Foreign key, mapped from CUSTOMER.REFERRED_BY (approved), whose Not needed mark is gone. |
| Weather (C9) | Context, concept Stations, written at 11:40 UTC: obs_date and district (Primary key) and four measures, each a direct copy of its DAILY_WEATHER column, approved by Sam at 11:55. |
| City Mobility Report (C10, D-C2, D-C3, D-C11) | Informative, concept Stations, 11:45 UTC: station_id (Primary key, Foreign key, a copy of Station.station_id, mapped from RENTAL.START_STATION_ID), station_code (a copy of Station.station_code, mapped from STATION.STATION_CD), month (Primary key, from RENTAL.START_TS), rentals, revenue, avg_bikes_docked and rainy_days by rules (`REPORT_RULES`), every column an input; rainy_days In review with a note; no permit_number; Station 1..1 «is reported in» 0..* City Mobility Report. |
| Naming conventions (D-C9) | `EXAMPLE_NAMING_CONVENTIONS`: «- Entities: singular, Title Case (Bike Model) / - Attributes: snake_case; units as a suffix (_km, _kmh, _min, _c, _mm) / - Keys: _id; business keys: _number or _code» |
| Canvases (D-C5, D-C8, D-T4) | *Learn: C The logical model* in the chapter's order: Topic: Concepts (Customer, Rental, Bike Model, Bike, Station), Entities and stereotypes (Customer, Rental, Bike Model, Weather, City Mobility Report), Attributes (Customer, Rental, Station), Keys and copies, Copy and paste (Station, City Mobility Report), Calculated attribute, Aliases (Customer, Station, Rental), Relationships (Bike Model, Bike, Rental, Customer; keys `lrels`), Roles (Station, Rental; `lroles`), Self relationship (Customer), Context entity (DAILY_WEATHER, Weather, Station), Informative entity (RENTAL, STATION_STATUS, DAILY_WEATHER, City Mobility Report, Station). Project C's description and project A's are updated. |

**What step 1 got wrong or left out:**

- *Topic: Relationships* holds Bike Model, Bike, Rental and Customer, **not Station**: with Station it would have the same
  five cards as *Topic: Concepts*, and two term topics would show the same figure (fix/help-2a-canvases' rule). C6's
  walk-through selects only Customer rents Rental, Bike Model classifies Bike and Bike is ridden in Rental. Decision below.
- City Mobility Report.station_id needs a mapping too (unmapped it is a gap): RENTAL.START_STATION_ID by direct copy.
  month is a Primary key with station_id (the report's grain).
- Customer.phone's length is given by hand (its mapping is written after the sign-off).

**The gaps now** (`tests/example-seed.test.ts`): model checks and model consistency unchanged; `notApproved` + the mapping
into City Mobility Report.rainy_days; `notFed` + Station.geo_point; `unreadColumns` STATION.CAPACITY and STATION_STATUS's
DOCKS_FREE, LAT, LON (DAILY_WEATHER's six and STATION_STATUS's three others are read now); Not needed only CREATED_BY and
WIND_DIR. **Compare with Stage 1 sign-off: 9 changes**, the same lines as before (seen in the example).

**Help 1's and 2a's texts changed** (`src/domain/help/topics.ts`):

| Topic | Was | Now |
| --- | --- | --- |
| Direct copy, how 4 and walk 2 | «varchar(120) fits string.» | «varchar(120) fits string(120).» |
| Source systems and tables, walk 3 | «4 tables, 29 columns, 26 mapped, 1 missing from source» | «… 27 mapped …» (REFERRED_BY is read; found by the full run's S50-03, missed in step 1) |
| The panels and the object browser, walk 4 | «… with their five entities» | «… with their seven entities» |
| Source systems and tables, walk 5 | «… under `Feeds entities` «This table does not feed any entity yet.»: it waits for Help 2b's Weather.» | «… under `Feeds entities` Weather with 6 mappings and City Mobility Report with 1.» |
| Missing, back, retired and not needed, walk 4 | «WIND_DIR: not needed; the others not used, waiting for Help 2b's Weather.» | «WIND_DIR: not needed; each of the others goes to Weather, and OBS_DATE, DISTRICT and PRECIP_MM also to City Mobility Report.rainy_days.» |
| Four-eyes approval, intro and walk 4 | «Three mappings still wait for Sam.»; «… Alex wrote both changes and ran the import.» | «Four mappings …»; adds «and the mapping into City Mobility Report.rainy_days on the canvas Topic: Informative entity, whose join the booking team has to confirm. … Alex wrote them all and ran the import.» |

The related links to chapter C's topics come with step 3 (the topics do not exist before it). `docs/help/README.md`: the
logical model's story and the gaps.

**Tests:** `tests/example-story.test.ts` gains chapter C (definitions; lengths; every mapping's type check passes; copies
in step with their originals, a key's copy a foreign key; the four sentences; Weather's and the report's sources; aliases
and conventions; dates before the sign-off; each canvas's cards in one row; one entity of each stereotype);
`tests/example-seed.test.ts` (seven logical entities, project C's twelve canvases, Not needed, the gaps);
`tests/example-store.test.ts` (12 entities); `e2e/slice-50/S50-03` (DAILY_WEATHER feeds Weather and the report).

**Runs (step 2):** lint, typecheck and `npm test` (3,132 passed) pass. The first full run
([48839578972](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48839578972), on `d97f8f2`) failed one test,
S50-03: BOOKING's panel counts «27 mapped» since REFERRED_BY is read, which Help 2a's walk-through quoted as 26 (fixed in
`d784092`, the table above). **The second full run**
([48842652564](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48842652564)) on `d784092` (contains `dev`'s
head `0912ddc`), 18:01 to 18:16 UTC, 15 min 15 s wall-clock: **1,217 passed, 0 failed, 17 skipped, 0 flaky, no expected
failures.** Its parts (minutes, server heap peak in MB): 1: 11.5, 1,384 · 2: 8.4, **1,671** · 3: 4.5, 1,510 · 4: 6.3,
1,403 · 5: 4.5, 1,013 · 6: 5.0, 1,357 · 7: 5.9, 1,631 · 8: 2.5, 924 · 9: 6.1, 1,568 · 10: 2.6, 1,054 · 11: 5.6, 1,613 ·
12: 4.4, 1,236 · 13: 5.8, 1,269 · 14: 5.2, 1,084 · 15: 3.2, 1,218 · 16: 6.0, 1,298 · 17: 8.7, 1,411 · 18: 2.4, 670 · 19:
5.6, 1,590 · 20: 7.3, 1,313 · 21: 2.3, 745 · 22: 2.5, 879 · 23: 5.4, 1,227. The highest peak is part 2's 1,671 MB, under the
heap rule's 1,700 MB.

**Screens** (the demo server on 127.0.0.1:3001, as a reader of the example, 1,600 × 900; `.data/screens/s51-step2/`,
git-ignored): Topic: Entities and stereotypes with Customer (Object), Rental (Link), Bike Model (Dictionary), Weather
(Context), City Mobility Report (Informative); Customer refers Customer with its two sentences and the roles at the right
and top ends; City Mobility Report's panel with its seven attributes and their sources, and the mapping into rainy_days
(four inputs, Transformation, In review, its note); Weather's panel (Entity · Context, six attributes from DAILY_WEATHER);
Compare with Stage 1 sign-off, «9 changes», the same nine lines as before.

## 11. Step 2 accepted; step 3 (11 December 2026)

**Łukasz's decisions on step 2 (19:26):** *Topic: Relationships* stays without Station. *Topic: Informative entity* must
not keep lines crossing cards.

**Topic: Informative entity, two rows.** City Mobility Report is linked to four cards (RENTAL, STATION_STATUS,
DAILY_WEATHER by mappings, Station by its relationship), and a row gives a card two neighbours: in one row two of its
lines must pass through a card (a mapping curve leaves and enters on the facing sides, `curve` in
`src/domain/canvas/geometry.ts`). So the canvas is the second named two-row exception (`EXAMPLE_TWO_ROW_CANVASES`, with its
reason): RENTAL, City Mobility Report and Station in the first row, STATION_STATUS under RENTAL and DAILY_WEATHER under
Station, each curve in the gap between two columns. Before and after at 1,440 px: `.data/screens/s51-step3/
informative-before.png` and `informative-after.png` (no line through a card after). The tests read the exception
(`tests/example-seed.test.ts`: rows of 3 and 2; `tests/help-figures.test.ts`; `tests/example-story.test.ts`).

**Step 3:** C1–C11 in `HELP_TOPICS` (`src/domain/help/topics.ts`) in the chapter's order with Help 1's Keys and
Calculated (D-C8); C11's place `?tab=conventions` (`HelpOpen`'s `home: "conventions"`, `places.ts`); a relationship without
a role is named by its sentence under "Open in example" (D-T5: «the relationship Customer rents Rental»); the "?" of D-C6
(`terms.ts`: `roleOf` lists `c_roles` then `roles`; `roleAtEnd`, «Role at the », for `c_self`, drawn by the relationship
panel's role fields on a relationship to itself); chapter C out of `HELP_SOON`, D «Help 2c»; Help 1's and 2a's related
topics that point to chapter C are links (a_orgs and b_class → Metadata conventions, a_panels → Attributes and data types,
b_rels and keys → Relationships and cardinality); `docs/help/README.md` (41 active, 56 to come, chapter C's canvases, the
second two-row exception, the notes for Help 2b closed).

**Changes to the accepted texts** (`help-2b-topics.md`), besides those accepted in step 1 (§2) and step 2 (§10):

| Topic | Accepted | In the app | Why |
| --- | --- | --- | --- |
| C1 Open, walk 1 | «Topic: Concepts, nothing selected» | «… Customer selected» | the help test's rule since Help 1: a term opens its canvas with its object selected |
| C1 how 2 | the menu's items in one line | a list; `Rename` «(or a double-click on its head)» | the menu shows «Rename Dbl-click» |
| C1 walk 2, 3 | «Four colours: blue Customer, …»; «each with its entities and count» | adds which cards carry each colour; «their count» | the canvas holds five cards (D-C5) |
| C1 walk 4 | step 1's change (the tooltip) | «Its tooltip is its definition: «Customer: People who hold an account …»» | click-through |
| C2 how 3, 4 | *italic* quotes | «» marks; the head «Entity · {stereotype}» | the help's marks |
| C3 walk 2 | «flags *Personal data*» | «in `Flags`, `Personal data`» | the flags are toggles |
| C3 walk 4 | «on Topic: Context entity» | on the same canvas; «its dot on the card is empty» | D-C5; click-through |
| C3 walk 5 | step 1's change | «Select Customer.email again and open CUSTOMER.EMAIL under `Comes from`.» | the attribute's panel lists its mapping |
| C3 rules 1–2 | «the status bar counts a type problem»; «type, length, precision and scale» | «… counts it under Type problems»; adds Personal data | the status bar's words; `FOLLOWED_COLUMNS` |
| C4 lead | `Copy` and `Paste attribute "…"` marked | plain words | a lead has no marks (the "?" popover shows it as is) |
| C4 how 4 | `Copied from` and `Copies` | adds «The copy takes the original's alias and definition, which you may change.» | step 1's optional addition, `pasteAttribute` |
| C4 walk 2 | «*"Follows …"*» | «Follows Station.station_code.» | the panel |
| C4 walk 4 | «Compare with Rental.customer_id» | «Select City Mobility Report.station_id.» → a key's copy flagged `Foreign key`, station_code not; its panel asks «Is station_code a business key too?», since STATION.STATION_CD is one in the source: not in the report | D-C2 put the key's copy on the same canvas; the click-through showed the question |
| C5 how 2–4, walk 4 | step 1's changes | `Names`; the card menu's segments; «ticked and greyed» | click-through |
| C6 walk 3 | «A Dictionary on the "one" end.» | adds «Each Bike belongs to exactly one Bike Model.» | the panel |
| C7 how 2 | «*Role of Station*: *Start station*» | «(e.g. Role of Station: Start station)» | the label pattern is `Role of {entity}` |
| C8 how 3 | «and the cardinality of each end» | «… the cardinality `At the right end` and `At the top end`» | the panel's labels |
| C8 walk 2 | «*Referrer* and *Referred customer*; 0..1 and 0..*» | «Referrer at the right end, 0..1; Referred customer at the top end, 0..*.» | which end holds which |
| C8 rules | «no line on the overview» | «no line on the Overview's miniature» | the miniature panel is "Overview" |
| C9 walk 3 | «WIND_DIR is not needed» | «on its card WIND_DIR feeds nothing: it is marked not needed» | the entity panel lists only Weather's attributes |
| C10 walk 3 | «Select rentals.» → the rule | «Select rentals, then its mapping under `Comes from`.» → «Two inputs, …, and the rule ⟦Count of RENTAL rows …⟧, `Approved`.» | the attribute's panel shows the inputs and the status, the mapping's the rule; D-C11 |
| C10 walk 4, 5 | «From DAILY_WEATHER»; «A copy of Station.station_code» | the four inputs named; «…, mapped from STATION.STATION_CD.» | the panel |
| C10 how 2 | «copy the key (C4)» | «(Copy and paste an attribute)» | topic titles, not numbers |
| C11 how 2, 5 | «for source tables and for source columns»; «plain text for the team» | the tab's order (columns first); «documents print it, nothing checks names against it yet» | the tab and its hint |
| C11 walk 2, 4 | «used twice»; «*"Entities: singular, Title Case. …"*» | «used 2×»; «- Entities: singular, Title Case (Bike Model)», then … | the tab; D-C9's text |

**Help 1's and 2a's texts changed in step 3:** only the related links above (their texts are unchanged).

**The click-through** (11 December, the demo server on 127.0.0.1:3001 with the example, as Marek Lis, a reader; a script
followed every step of C1–C11 and printed what the screen shows): every step matches the texts above. Two steps the
accepted text had wrong were changed (C4 walk 4, the business key question; C10 walk 3, the rule is on the mapping), and
both are in the table.

**Tests:** `tests/help-topics.test.ts` (41 topics: 9 guides, 26 terms, 6 modules; chapter C's order; 56 still to come,
D «Help 2c»; 41 places and their words, C11's `?tab=conventions`; chapter C's app words), `help-figures.test.ts` (26
figures; Topic: Aliases drawn with its aliases; the two-row exceptions), `help-labels-in-topics.test.ts` (four labels
built at run time), `help.test.ts` (the "?" `roleAtEnd`; `tests/lib/help-labels.ts` reads a key given as a conditional of
two literals), `example-seed.test.ts` and `example-story.test.ts` (the second two-row canvas). Specs: `e2e/slice-51`
S51-01 (the topics, their sections and figures, the order, «Help 2c», the app's words, a related link), S51-02 (the
eleven places in one example window), S51-03 (the additions read-only, the "?" of both role labels, nothing written),
S51-04 (Compare's nine lines, four concepts with seven entities, DAILY_WEATHER feeds Weather); S51-05 is the help test
and the full run. Earlier specs: S48-03 (41 and 56, «Help 2c»), S48-01 (the `roleAtEnd` place), S50-01.

**Runs (step 3):** lint, typecheck and `npm test` (3,132 passed) pass. The help specs on the laptop (`npm run e2e --
e2e/slice-48 e2e/slice-50 e2e/slice-51`): 45 passed, 1 skipped, 3 failed: S48-01's registry check (the new key's place
missing in the spec) and S51-02 (an alias is an input's value, not the panel's text), both fixed; and S48-03 «the figure in
the example window too» (the help topic not found in the example's window), which passed on the rerun with the two fixed
specs (13 passed): watched in the closing full run. `npm run ui:check -- --label s51-step3 --only
help-c-,example-c-,example-conventions --widths 1280,1440 --themes light,dark` (22 new screens: chapter C's eleven topics
on the help page and their ten places and the Metadata conventions tab in the example): 88 views, 0 overlaps, 0 text out
of its control, 0 words run together, 0 controls past the edge, 0 cut text, **0 texts under 12 px**; targets under 24 px
2 or 3 a view in the example's places, all spaced (existing controls).

## 12. Step 3 accepted; step 4, the closing (11 December 2026)

Step 3 accepted with the second two-row exception and the text changes of §11 (Łukasz reviews the wording on `dev`; any
wording he dislikes is fixed before the tag).

**ui:check at 1,920 px** (`npm run ui:check -- --label s51-closing --only help-c-,example-c-,example-conventions --widths
1920 --themes light,dark`, the 22 screens of step 3): 44 views, 0 overlaps, 0 text out of its control, 0 words run
together, 0 controls past the edge, 0 cut text, **0 texts under 12 px**; targets under 24 px 2 or 3 a view in the
example's places (existing controls), all spaced. With step 3's 1,280 and 1,440 px: 132 views, no finding.

**The full run** (the closing): [E2E run 48854944681](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48854944681)
on `fd9c2ef` (contains `dev`'s head `0912ddc`), 19:08 to 19:24 UTC, 15 min 20 s wall-clock: **1,221 passed, 0 failed, 17
skipped, 0 flaky, no expected failures.** S48-03 «the figure in the example window too», which timed out once on the
laptop in step 3, passed. Its parts (minutes, server heap peak in MB): 1: 9.6, 1,435 · 2: 12.1, 1,404 · 3: 4.3, 1,230 · 4:
5.5, 1,382 · 5: 3.7, 1,045 · 6: 6.4, 1,168 · 7: 6.2, 1,344 · 8: 2.4, 895 · 9: 5.6, 1,480 · 10: 3.0, 950 · 11: 5.3,
**1,664** · 12: 4.2, 1,366 · 13: 7.1, 1,288 · 14: 3.6, 1,267 · 15: 5.0, 1,127 · 16: 6.2, 1,354 · 17: 8.0, 1,273 · 18: 1.9,
927 · 19: 5.7, 1,574 · 20: 6.8, 1,246 · 21: 3.2, 842 · 22: 2.6, 972 · 23: 8.4, 1,264. The highest peak is part 11's 1,664
MB, under the heap rule's 1,700 MB: no part needs cutting. Part 23 (slices 48 to 51) took 8.4 minutes, not the longest
(part 2's 12.1): the recut rule does not apply. Lint, typecheck and `npm test` (3,132 passed) pass on the same code; the
commits after it change only Markdown in `docs/` and the root (`git diff --stat fd9c2ef..HEAD`).

**Docs:** a note under D-100 (chapter C's content, the second two-row exception with its reason, one canvas per term
topic, Topic: Relationships without Station) and one under AD-46 (hand-written rows checked by the domain's rules, the
types from the mapped columns, `EXAMPLE_TWO_ROW_CANVASES`), quoted in the step 4 report for Łukasz's approval;
`docs/help/README.md` (step 3); `CLAUDE.md` (slice 51's line, the example's two-row canvases and types). Nothing for
`docs/known-limitations.md`.

### The acceptance criteria

| ID | Criterion | Evidence |
| --- | --- | --- |
| S51-01 | Chapter C's 11 topics active with the accepted texts and form; every change listed with its reason | `e2e/slice-51/S51-01`; `tests/help-topics.test.ts`; the changes in §2, §10 and §11 |
| S51-02 | Each opens its own place; each term topic its own canvas and figure; every walk-through can be followed | `S51-02` (the eleven places in one example window); `tests/help-figures.test.ts` (26 figures, 26 canvases); the click-through of §11; ui:check's 22 screens |
| S51-03 | The example shows the additions read-only | `S51-03` (stereotypes, lengths, the custom type, aliases, Customer refers Customer and its "?", Weather, City Mobility Report and rainy_days In review, the naming conventions, nothing written); `tests/example-story.test.ts` |
| S51-04 | Help 1's and 2a's topics still hold; Compare shows nine changes | `S51-04`; `S50-03`, `S50-04`, `S48-03`; `tests/example-seed.test.ts` (Compare's nine lines, the gaps) |
| S51-05 | Nothing breaks: the help test and the full run pass; KB untouched by CC | the help test in `npm test` (CI's `check`); run 48854944681; KB was never opened, read, written or measured |

### Manual review (Łukasz, on `dev` after the merge)

In PR #148's description: Help → chapter C, each new topic → Open in example → its walk-through; then Baselines →
Compare… on Stage 1 sign-off: «9 changes».

## 13. The merge, the second full run and the tag (11 December 2026)

**Before the merge** (Łukasz's command): `npm run typecheck` failed on PR #148's head on `e2e/slice-51/S51-03.spec.ts`
(the stereotype pairs read as possibly undefined). The error had broken CI's `check` and `smoke` since step 3's `fd9c2ef`:
step 3's report said "typecheck passes" from a narrower `tsc` call that left out `e2e/`. Fixed in `a40b2bc` (`as const`),
with `CLAUDE.md`'s rule: a report's "typecheck passes" means `npm run typecheck` on the whole project. Lint, typecheck and
`npm test` (3,132 passed) pass on `a40b2bc`; the own-model guard failed once in the first suite run, under load right after
lint, and passed alone and in the full rerun. CI's `check`, `smoke` and `migrations` pass on it.

**The second full run**, on the fixed head: [E2E run 48863299150](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48863299150)
on `a40b2bc` (contains `dev`'s head `0912ddc`), 19:55 to 20:12 UTC, 17 min wall-clock: **1,221 passed, 0 failed, 17
skipped, 0 flaky, no expected failures.** Its parts (minutes, server heap peak in MB): 1: 11.5, 1,383 · 2: 8.2, **1,685** ·
3: 4.5, 1,323 · 4: 5.7, 1,358 · 5: 3.2, 1,034 · 6: 6.3, 1,481 · 7: 7.0, 1,487 · 8: 3.7, 923 · 9: 5.7, 1,482 · 10: 2.6,
1,141 · 11: 7.2, 1,315 · 12: 4.5, 1,260 · 13: 4.5, 1,421 · 14: 4.8, 994 · 15: 3.3, 1,309 · 16: 5.0, 1,407 · 17: 8.2, 1,461 ·
18: 1.9, 776 · 19: 8.0, 1,266 · 20: 6.0, 1,346 · 21: 2.3, 910 · 22: 3.3, 930 · 23: 5.5, 1,577. The highest peak is part 2's
1,685 MB, under the heap rule's 1,700 MB.

**The merge:** on Łukasz's command (the notes under D-100 and AD-46 approved as written), PR #148 merged into `dev` with a
merge commit, `ca9b2fa`; Vercel's `dev` preview deployed it («Deployment has completed»).

**Accepted and tagged:** Łukasz reviewed slice 51 on `dev` and accepted it on 11 December 2026. On his command the annotated
tag `slice-51` (object `a18e0e1`) is on `ca9b2fa`: «Slice 51: Help 2b, chapter C, the logical model (11 topics, the
example's logical model, one canvas per term topic, Topic: Informative entity the second two-row canvas; notes under D-100
and AD-46). Accepted by Lukasz on dev on 11 December 2026.»
