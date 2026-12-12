# Slice 52 – Help 2c: chapter D, mappings – acceptance (step 1: reconnaissance)

Branch `slice/52-help-2c-mappings`, from `dev` at `fa8b8d4` (contains the tag `slice-51` on `ca9b2fa`). The PRD
`docs/prd/slice-52-help-2c-mappings.md` and the accepted texts `docs/prd/help-2c-topics.md`, both copied from Łukasz's
Downloads folder on 11 December 2026 (no " (1)" copies there) and checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `slice-52-help-2c-mappings.md` | identical | `1e69c1194c6d3cef15a3fcc3cdfc4797db7103f02e720b1b82510ba9893f64f6` |
| `help-2c-topics.md` | identical | `05da6e87ff9d88e7373f10afe1aba7ca6a06f984f3dd871458ed07ff1ce9d8ae` |

No application code in this step. Every label and message below was read in the code (file and line given). No screen
was opened: the example does not hold chapter D's additions yet, and a reader of it sees no edit controls. In place of
screens, a scratch probe outside the repository (the session's scratchpad, not committed) drew every canvas of the example
with the figure engine (`figureDrawing`, as the help's figures are drawn), with the two Drafts and the five canvases added
in memory, and tested every line's path against every card's rectangle. It also ran `exampleGaps` before and after. The
click-through comes with step 3, as in slices 50 and 51. KB was not opened, read or measured.

## 0. Findings that change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| F1 | **The two Drafts add a Model consistency group in four projects.** `modelConsistency` lists every mapping with a type problem, of any status, under «Type conflicts» (`src/domain/source-changes/consistency.ts:139-145`, `:64`), in every project with a card of the mapping's table or entity. With the Drafts, «Type conflicts: STATION_STATUS.LAT → Station.geo_point (Draft: numeric(9,6) into geography)» and the same for LON appear in Learn: A, B, C and D (the probe's `exampleGaps`). Severity normal (high only for an approved one, `:200`). The topics file does not mention it. | D-E2: a deliberate gap named by The type check (a how step and a rule, §2). |
| F2 | **The file's re-layout of *Topic: Informative entity* still puts a line through a card.** With the Drafts, LAT's and LON's lines from STATION_STATUS (bottom left) to Station.geo_point (top right) pass through City Mobility Report's card. The file's proposal (STATION_STATUS under Station) passes them through STATION_STATUS's own card: the curve leaves its right edge and comes back to Station's left edge (`curve`, `src/domain/canvas/geometry.ts:248-257`). | D-E3: STATION_STATUS under the report, DAILY_WEATHER under RENTAL: no line through a card, the same box (1,056 × 728) and rows [3, 2]. |
| F3 | ***Topic: Mapping notes* as listed (DAILY_WEATHER, STATION, City Mobility Report) puts three lines through STATION's card.** rainy_days' ƒ node stands on the report's left (`fNode`, `geometry.ts:265-272`, the inputs' mean); with STATION to the report's right, STATION.DISTRICT's line crosses the report instead. | D-E4: two cards, DAILY_WEATHER and City Mobility Report (STATION.DISTRICT's input is not drawn there; the panel lists all four inputs). |
| F4 | **Eight existing canvases already have a line through a card** (Łukasz's rule since slice 51, step 2): *Overview: logical model* and *Topic: Concepts* (Station's and Bike's relationships to Rental), *Topic: Source systems* and *Topic: Source relationships* (FK_RENTAL_CUSTOMER over STATION), *Topic: Aliases* (Customer rents Rental over Dock), *Topic: Transformation* (CODE's three inputs over RENTAL), *Topic: Fact and grain* (Dim Bike – Fact Rental over Dim Customer), *Topic: Unknown member* (Bike Model's feeds into Dim Bike over Bike). Five of them have a card with three neighbours in one row (Rental, RENTAL, Fact Rental, Dim Bike), which no order fixes. A reorder fixes *Topic: Aliases* (Customer, Rental, Station) and *Topic: Source systems* (first row CUSTOMER, RENTAL, STATION, CODE); *Topic: Transformation* needs two rows (RENTAL, Rental; CODE under RENTAL). All checked with the probe. | D-E5. |
| F5 | **The app's role texts say a Modeler cannot approve; the permission lets one.** `mapping.set_status` is granted to owner, admin, modeler and reviewer (`src/domain/permissions.ts:62`), and the panel's `Status` is enabled for every standing but "none" (`page.tsx:270`, `canSetStatus={shell.standing !== "none"}`). The People tab's role text says «Edits the model, canvases and notes; cannot approve.» (`src/domain/commands/people.ts:33`), the user indicator «You can edit the model and canvases. Approving is for reviewers and admins.» (`src/app/_lib/roles.ts:11`, the prototype's line 7262 the same). AD-05 lists "approve" only for reviewers. D2 how 3 and D-D5's new Four-eyes sentence («a Modeler who adds a note may still approve») rely on the permission. | D-E1. |
| F6 | **The entity panel counts no statuses.** D2 walk 6 ("select Station → the entity panel counts its attributes' mappings by status") does not hold: the entity panel lists each attribute with its inputs (`entity-panel.tsx:45`, `:171-185`); «{a} approved, {r} in review, {d} draft» is the bundle panel's (`bundle-panel.tsx:85`), shown only for lines bundled at a collapsed frame, and the example has no frames. | Step dropped (§2, row 9). |
| F7 | **Station.geo_point's definition says «No source gives it yet.»** (`src/data/example/seed.ts:124`), untrue once the Drafts read LAT and LON. | D-E7. |

## 1. Q1 – The additions, before the sign-off; Compare still nine; how they go in

**How the baseline is taken** (`src/compose/example-seed.ts:66-85`, unchanged since slice 51): `addExampleModel` writes the
rows as they stood at the sign-off, `addExampleStar` the star, `addExampleBaseline` takes the content, and only then
`addExampleLaterChanges` (`src/data/example/later.ts`) adds 9 December. **The Drafts, the Note, the five canvases and the
changed definition are written in `addExampleModel`, dated before 12:00 UTC on 8 December**, so they are in the baseline's
content and in Now alike, and Compare with Stage 1 sign-off keeps its nine lines (Compare matches rows by id; the same
rows on both sides are no change). `tests/example-seed.test.ts:63-80` proves the nine lines on every build. The 9 December
re-imports read BOOKING and FLEET only (`REIMPORTS`, `later.ts:27-30`), so DOCK_FEED's columns and the Drafts do not change
after the sign-off.

**The additions** (with §5's decisions as recommended):

| # | What | Rows | When (UTC, 8 December) |
| --- | --- | --- | --- |
| 1 | STATION_STATUS.LAT → Station.geo_point and STATION_STATUS.LON → Station.geo_point, direct copies, `Draft`, by Alex, never approved (`approved_by` null) | 2 mapping, 2 mapping_input (keys `mapping:station_status.LAT>station.geo_point`, `…LON…`) | 11:50, after DOCK_FEED's import (11:15, `EXAMPLE_SOURCES_AT.dockFeed`) |
| 2 | The Note on LAT's, the file's text | the mapping's `note_html`/`note_text` (`plainTextPair`) | with it |
| 3 | Five canvases in *Learn: D Mappings* (§4) | canvas, project_canvas, canvas_item | 09:00 (`EXAMPLE_AT`), as every canvas |
| 4 | *Topic: Informative entity* re-laid (D-E3); the canvases of D-E5 if chosen | canvas_item | unchanged |
| 5 | Station.geo_point's definition (D-E7); project D's description (§3) | attribute, project | unchanged |

**Each type check**, by the app's rule: LAT and LON are `numeric(9,6)` (`seed.ts:215`), geo_point `custom` `geography`
(`TYPE_GIVEN`, `seed.ts:184`); a custom type fits only a column whose base type has its name (`type-check.ts:128-129`), so
each Draft's line is «numeric(9,6) does not fit geography. Add a transformation rule or change the attribute's data type.»
(`type-check.ts:89-92`), word for word as the file says.

**By hand or through the app's commands** (PRD Q1): by hand, as two entries of `MAPPINGS` with status `draft` and the Note
(`addExampleMapping`, `seed.ts:437-461`, already writes a draft: version 1, no approval). One thing the helper lacks: it
dates a mapping by its entity (`ENTITY_AT[entity] ?? AT`, `seed.ts:626`), which would date the Drafts at 09:00, before
DOCK_FEED's columns existed. The rows need their own time (D-T1). The app's commands would give nothing the rows do not:
`createMapping` writes the same two rows (`src/domain/commands/mapping.ts:83-106`) and the Note is `updateMapping`'s
plain-text pair. The story test checks what the commands would guarantee: each Draft's type check message by
`checkMappingTypes`, no approval, the Note, the dates after DOCK_FEED's import and before the sign-off, each canvas's
cards and no line through a card (D-T3).

**What the additions change elsewhere**, from the probe's `exampleGaps` and the code:

| Where | Before | After |
| --- | --- | --- |
| Status bar (whole model, `stats.ts:59-70`) | «Mappings 43, drafts 0», «Type problems 0» | «Mappings 45, drafts 2», «Type problems 2» (on every canvas) |
| Workspace home's numbers (`workspaceStats`, `stats.ts:80-91`) | 43 mappings, 39 approved, 0 type problems | 45, 39, 2 |
| Station.geo_point's dot (`CardNode.tsx:97`, `:134`) | empty | orange, «2» in it, the title «from STATION_STATUS.LAT / from STATION_STATUS.LON» (`card-data.ts:196-222`) |
| "Mapped attributes on canvas" where Station is shown | geo_point unmapped | geo_point counts (any status counts, slice 18's rule, `rowCounts`) |
| Model checks | – | unchanged |
| Model consistency (`exampleGaps`) | – | + «Type conflicts» 2 lines in Learn: A, B, C and D; + in D, through *Topic: Sent back to review*, Bike.purchase_date's and BIKE.SERIAL_NO's lines |
| `notApproved` | 4 | + «STATION_STATUS.LAT → Station.geo_point: draft», «… LON …: draft» |
| `notFed` | Station.geo_point | – (none) |
| `unreadColumns` | STATION.CAPACITY, STATION_STATUS.DOCKS_FREE, LAT, LON | STATION.CAPACITY, STATION_STATUS.DOCKS_FREE |
| Requirements' coverage | – | unchanged (no requirement reads Station.geo_point) |
| The example's document | – | five more figures in its Diagrams (it draws every project's canvases, `diagramCanvases`, `infodocumenter/data/example.ts`); the Drafts are not printed (the preset prints `approved` mappings only and has no source-to-target section, `presets.ts:55-71`) |
| InfoCube | – | unchanged: no dimensional mapping reads Station.geo_point (`infocube/data/example.ts:79-81`) |

## 2. Q2 – Every `[CC: check]` mark, and the other differences

| # | Where | The file says | The app | Change to the accepted text |
| --- | --- | --- | --- | --- |
| 1 | Story | dated 8 December, Compare keeps nine | True with the rows before `addExampleBaseline` (§1). | None. |
| 2 | Story 3 | the figures differ from every other canvas's | True for all five (the probe: each holds a set of cards no other canvas has). With D-E4 *Topic: Mapping notes* has two cards. | D-E4. |
| 3 | Story 4 | *Topic: Informative entity* re-laid: STATION_STATUS under Station, DAILY_WEATHER under RENTAL | That layout passes LAT's and LON's lines through STATION_STATUS's card (F2). | D-E3. |
| 4 | D1 how 6 | the line's menu, right-click | True: a right click on a mapping line opens its menu (`CanvasModes.tsx:239-241`), with `Edit transformation rule…`, `Split into separate mappings` (more than one input), `Merge mappings…` (more than one mapping of the attribute), `Delete mapping`, for editors; above them `Draft`, `In review`, `Approved` for those who may set a status (`canvas-host.tsx:566-608`). | None; D2 how 2 may add «or right-click its line». |
| 5 | D1 walk 4 | the ƒ node on that canvas | True: avg_bikes_docked's three inputs meet in an ƒ node left of the report (the probe's SVG). With D-E3 STATION_STATUS stands under the report and its curves still meet there. | None. |
| 6 | D2 walk 1 | «Approved by Sam Reviewer · 2026-12-08», a solid line | True (`approved-by.tsx:9`; approved at `EXAMPLE_APPROVED_AT`; `canvas.css:206-210`: Draft dashed 6 4, In review dash-dotted 10 3 2 3, Approved solid). | None. |
| 7 | D2 walk 4 | «Mappings {n}, drafts 2» | «Mappings 45, drafts 2» (`status-bar.tsx:58`, the whole model). | The numbers. |
| 8 | D2 walk 5 | `Comes from`, CUSTOMER.PHONE with «In review» | True: the row's meta is the status's word, «ƒ » before it for a transformation (`attribute-panel.tsx:302`). | None. |
| 9 | D2 walk 6 | the entity panel and a bundle count by status | F6. | Step dropped. |
| 10 | D2 rules | the document filter's labels | `Mappings included`: `All`, `Not drafts`, `Approved`, with the hints «All mappings; drafts are marked.», «Approved and in review; drafts are left out.», «Approved mappings only.» (`infodocumenter/app/editor.tsx:126-135`, `:681`). | «The section's `Mappings included`: `All` (drafts marked), `Not drafts` or `Approved`». |
| 11 | D3 walk 1 | the exact line | «numeric(9,6) does not fit geography. Add a transformation rule or change the attribute's data type.» (§1). | None. |
| 12 | D3 walk 2 | «Type problems 2» | True (`status-bar.tsx:61`). | None. |
| 13 | D3 walk 3 | «varchar(6) fits string(6).» | True: Station.station_code is `logicalTypeOf(varchar(6))` = string(6) (`exampleType`, `seed.ts:396-410`). | None. |
| 14 | D3 walk 5 | «Click Customer.created_at» | A click on the row selects the attribute, not its mapping. | «Click the line from CUSTOMER.CREATED_AT.» |
| 15 | D3 walk 6 | «varchar(20) fits string(20).» | True after FLEET's re-import (Bike.serial_number `string(20)`, slice 51's D-C4). | None. |
| 16 | D3 rules | the source-to-target's column | The column `Type check` (✓ or the reason, `builders.ts:286-288`), ticked under the section's `Columns` (`section-options.tsx:107-118`, `:240`). | «… its `Columns`: `Type check` …». |
| 17 | D4 walk 4 | the line as Compare shows it | «status: Approved → In review, source columns: RENTAL.STATUS_CD → RENTAL.STATUS_CD, CODE.CATEGORY, CODE.CODE, CODE.LABEL, rule (changed)», as Baselines' walk-through quotes it (`topics.ts:1643`). | The whole line. |
| 18 | D4 walk 5 | Model consistency's place and words | The project home's `Model consistency`, the group «Mappings back in review after a source change» (`consistency.ts:66`), the line «BIKE.SERIAL_NO → Bike.serial_number» with the reason; Learn: D shows it only once *Topic: Sent back to review* holds Bike and BIKE (§4). D also shows «Type conflicts» (F1) and Bike.purchase_date. | None. |
| 19 | D5 how 2 | a Reviewer's Note is read-only | True: `readOnly={!p.editable}` (`mapping-panel.tsx:488`), `editable` only for the standing "full" (`page.tsx:169`); `updateMapping` needs `model.edit` (`mapping.ts:123`). | None. |
| 20 | D5 how 5 | both labels | InfoDocumenter: `Note` under the source-to-target's `Columns` (`section-options.tsx:116`); InfoCatalog's drawer for a mapping: `Note` with `Rule` (`src/domain/catalog/details.ts:266`). | None. |
| 21 | D5 rules | the option's name | `Columns`: `Note` (the same). | «… with `Note` ticked under `Columns`». |
| 22 | D5 rules | a Reviewer: Note read-only | Row 19. | None. |
| 23 | Help 1–2b | the dot's look | Row "Station.geo_point's dot" in §1. | §3. |

**Other differences** (no mark; the app wins):

| Topic | The file | The app | Change |
| --- | --- | --- | --- |
| D1 how 2 | `Add to mapping …` opens the panel with the column waiting | Only for a mapping without a rule; a mapping with one takes the input at once (`map-column.tsx:84-97`). The waiting note is longer: «A mapping with more than one input needs a transformation rule. Write it: it is saved with the input when you leave the field, or with Save.» (`mapping-panel.tsx:450-452`). | «For a mapping without a rule, …» and the whole note. |
| D1 how 4, D5 how 4, D1 rules | «it keeps the first mapping's Note» | The mapping whose panel you merge from keeps its id and Note (`mergeMappings`, `mapping.ts:394-423`: the first of the list, which the panel puts first, `mapping-panel.tsx:159-162`). | «… keeps the Note of the mapping you merge from (the one whose panel is open)». |
| D1 how 5, rules | `Split`: «Each input becomes a Direct copy of its own» | True, and the rule is dropped: the first keeps the mapping, its id and Note, as a direct copy without the rule (`splitMapping`, `mapping.ts:325-346`). | Adds «the rule is dropped». |
| D1 how 1 | ↑ ↓ and Enter | Also Esc (`map-column.tsx:186-200`); the foot says «Enter confirms, Esc cancels». | Optional. |
| D1 rules, last row | «its status and type check colour all its lines» | A combined mapping always has a rule (`checkMappingShape`, `mapping-rules.ts:26-36`), so it never has a type problem; its chip is always ƒ (`line-geometry.ts:52-63`). | «Its lines meet in an ƒ node; its status's dash is on all its lines.» |
| D2 how 3, D-D5 | Modelers may set a status | F5. | D-E1. |
| D3 how 4, rules | the status bar and the dot | Also Model consistency (F1). | Adds «the project home's `Model consistency` lists it under «Type conflicts»: «Draft: numeric(9,6) into geography»» and a rule «A mapping of any status has a type problem → Model consistency lists it under «Type conflicts», high when it is approved». |
| D4 how 2 | `Type conflict` | The change's title is «Mapping no longer fits the source» (`source-changes/texts.ts:13`); the others are right (`:14-15`). | `Mapping no longer fits the source`. |
| D4 walk 3 | the line from RENTAL into Rental.status | On *Topic: Sent back to review* CODE is not on the canvas: one input's curve and the ƒ node are drawn (`line-geometry.ts:52-63`); the panel shows all four inputs. | None. |
| D2 how 1 | where a new mapping starts as Draft | True for the three; also a column dropped on a card's header (a new attribute with its mapping, `map-column.tsx:7-8`) and each new mapping a Split makes. | Optional. |

Checked and right as written: D1 rules 1–4 (`mapping-rules.ts:26-36`, `mapping.ts:171`), the merge's «In review whatever the
statuses were», inputs in order and each column once, labels and requirement links moved, one undo step (`mapping.ts:394-462`),
«Merged {n} mappings into one transformation.» and «Split into {n} separate mappings.» (`mapping-panel.tsx:150`, `:165`); D1
walk 2 (`Other sources for geo_point`, `mapping-panel.tsx:496`, the item «STATION_STATUS.LON» with «Draft»), 3, 5 (the
trace's «3 inputs», `:330`), 6; D2 how 1–5, rules 1–6 and 8 (`setMappingStatus`, `mapping.ts:273-298`; the coverage's
reasons `requirements.ts:435-442`); D3 how 1–3 (`Note` green or orange, `fields.tsx:677-680`; an input's type orange with
its reason as the title, `mapping-panel.tsx:372`), rules 1–9 (`type-check.ts`; a retired input not checked,
`model-index.ts:94`; the re-import's reason «type conflict, {column} into {attribute}», `import/plan.ts:834`, sent back only
when approved, `:852`); D4 how 1, 3, 4, walk 1–2 (the stored reason «business key column changed type, varchar(16) →
varchar(20)», the panel's «Sent back to review after a source change: …», `mapping-panel.tsx:476-480`; an import that sends
a mapping back makes its runner the author, `mapping-rules.ts:84-86`), rules 1–9 (`MOVED_REASON`, `DELETED_INPUT_REASON`,
`texts.ts:134`, `:138`; `afterContentChange`, `mapping-rules.ts:17-20`); D5 how 1 (the placeholder «Why this mapping, open
questions, who decided», `mapping-panel.tsx:489`), 3, walk 2–5 (the notes and rules word for word, `seed.ts:283`,
`:300`).

## 3. Q3 – Help 1's, 2a's and 2b's texts the additions change

Written in step 2 with the seed, so `dev` never shows an untrue walk-through:

| Topic | Today (`src/domain/help/topics.ts`) | Proposed |
| --- | --- | --- |
| Attributes and data types, walk «Select Station.geo_point» (`:769`) | «… No source feeds it yet: its dot on the card is empty.» | «`custom`, ⟦geography⟧: a type the logical list does not have. Alex's two drafts from the dock feed's LAT and LON feed it, both with a type problem: its dot on the card is orange, with 2 (The type check).» |
| Four-eyes approval, rule (`:1731`) | «That does not make you the author: a reviewer may add a note and still approve.» | D-D5's text: «Someone who changes only the Note or the Status does not become the author: a Modeler who adds a note may still approve.» (with D-E1 (a)) |
| Four-eyes approval, intro (`:1720`) | «Every mapping was written by … Alex Modeller (Modeler) and approved by Sam Reviewer (Reviewer). Four mappings still wait for Sam.» | «Every mapping was written by … Alex Modeller (Modeler); Sam Reviewer (Reviewer) approves them. Four mappings wait for Sam, and two of Alex's drafts are not ready for review yet.» (D-E8) |
| Related, `soon` → `topic` (`:605` Notes on tables and columns, `:785` Attributes and data types, `:1219` Direct copy, `:1268` Transformation, `:1660` Baselines, `:1742` Four-eyes approval) | «Notes on a mapping», «The type check», «Statuses» (×4) still to come | links to `d_notes`, `d_typecheck`, `d_statuses` |
| Seed: Station.geo_point's definition (`seed.ts:124`) | «Where the station stands on the map. No source gives it yet.» | «Where the station stands on the map.» (D-E7; in the baseline too, so Compare stays at nine) |
| Seed: Learn: D's description (`seed.ts:330`) | «Direct copies, transformations and several inputs.» | «Direct copies, transformations, combined mappings, statuses, the type check, approvals and notes.» |
| Seed: `EXAMPLE_TWO_ROW_CANVASES.informative`'s reason (`seed.ts:467`) | «… STATION_STATUS and DAILY_WEATHER under the report's two sides» | «… DAILY_WEATHER under RENTAL and STATION_STATUS under the report, so the lines from LAT and LON reach Station past the report» (D-E3) |

Unchanged and still true (checked): Source systems and tables (BOOKING's «27 mapped» counts BOOKING only), Classifications'
walk (LAT's GPS data), The Data Vault reading («Satellite with 4 descriptive columns»: classifications, not mappings,
`data-vault-reading.ts:6`), Missing, back, retired and not needed, Show on canvas and model checks (Learn: G's model
checks: G shows neither Station nor STATION_STATUS), Baselines (nine lines), InfoDocumenter (its document prints approved
mappings only), InfoCatalog, the panels' guide (the status bar's words, no numbers).

**Earlier specs that change:** `e2e/slice-48/S48-03.spec.ts:46-51` (41 → 46 topics, 56 → 51 greyed, the first greyed
«Help 4»), `e2e/slice-50/S50-01.spec.ts:15-19` and `e2e/slice-51/S51-01.spec.ts:18-19` (56 → 51, «Statuses» no longer
greyed). `e2e/slice-48/helpers.ts:17-20` (`EXAMPLE.mapping(entity, attribute)` takes the first mapping of an attribute) is
ambiguous for Station.geo_point: slice 52's specs name the column too.

## 4. Q4 – The canvases and the places

Five canvases in *Learn: D Mappings*, one row each (H3.1), dated 09:00 on 8 December; every layout below was drawn by the
probe with no line through a card:

| Topic | Id | Canvas key, name | Cards (left to right, x) | Opens with |
| --- | --- | --- | --- | --- |
| D1 A combined mapping at the logical level | `d_combined` | `combined`, Topic: Combined mapping | STATION_STATUS 40, Station 420 | STATION_STATUS.LAT → Station.geo_point (`?map=`) |
| D2 Statuses | `d_statuses` | `statuses`, Topic: Statuses | CUSTOMER 40, Customer 420, Station 800, STATION_STATUS 1180 | CUSTOMER.EMAIL → Customer.email |
| D3 The type check | `d_typecheck` | `typecheck`, Topic: Type check | STATION 40, Station 420, STATION_STATUS 800 | STATION_STATUS.LAT → Station.geo_point |
| D4 An approved mapping sent back to review | `d_sentback` | `sentback`, Topic: Sent back to review | BIKE 40, Bike 420, Rental 800, RENTAL 1180 | BIKE.SERIAL_NO → Bike.serial_number |
| D5 Notes on a mapping | `d_notes` | `mapnotes`, Topic: Mapping notes | DAILY_WEATHER 40, City Mobility Report 420 (D-E4) | the mapping into City Mobility Report.rainy_days |

- The keys avoid `notes` (*Topic: Notes*, chapter B) and `transform`; the names differ from every canvas's.
- **The places differ** (`tests/help-topics.test.ts:101-103`): D1 and D3 select the same mapping on different canvases.
  Their words come from `places.ts`'s `map` case (`places.ts:31-37`: «STATION_STATUS.LAT → Station.geo_point»; the input
  of `sort_order` 0). D5's mapping reads DAILY_WEATHER.OBS_DATE first: «DAILY_WEATHER.OBS_DATE → City Mobility Report.rainy_days»,
  as slice 51 names it today.
- **No figure equals another:** each canvas holds a set of cards no other canvas holds (*Topic: Re-import* is BIKE and Bike;
  *Topic: Keys and copies* BIKE_MODEL, Bike Model, Bike, Rental; *Topic: Direct copy* CUSTOMER and Customer; *Topic:
  Context entity* DAILY_WEATHER, Weather, Station). Sizes: four cards 1,436 × 418 (*Statuses*, *Sent back*), three
  1,056 × 262, two 676 × 262 (*Combined*) and 676 × 288 (*Mapping notes*).
- ***Topic: Informative entity*** (D-E3): RENTAL 40,40, City Mobility Report 420,40, Station 800,40; DAILY_WEATHER 40,480,
  STATION_STATUS 420,480. The test's rows stay [3, 2] (`tests/example-seed.test.ts:143-152`).
- **Chapter D's order** on the help page and the project's tab order: D-E6.

## 5. Q5 – The help test's extension and the two "?"

- **The "?" (D-D3):** two keys in `HELP_TERMS` (`src/domain/help/terms.ts`): `mappingStatus` (label `Status`, topics
  `d_statuses`, `m_foureyes`) and `mappingInputs` (label `Inputs`, topics `d_combined`, `transform`), `where` only
  `src/app/_panels/mapping-panel.tsx`. Drawn with `help` on `<Field label="Status">` (`mapping-panel.tsx:465`) and on
  `<Fold title="Inputs" count={…}>` (`:354`); both take `help` (`fields.tsx:66-68`, `:859-862`) and draw the "?" only while
  the label reads as registered (`termMatches`, `terms.ts:56-59`: a whole label, no prefix). `Status` is also a label in
  other panels (requirements, InfoCube's mapping panel): the help test reads only the places that name a key
  (`tests/lib/help-labels.ts`), so they get no "?" (D-D3: not InfoCube's). The popover's Esc and outside click are
  `HelpTerm`'s.
- `src/domain/help/topics.ts`: D1–D5 in `HELP_TOPICS`, all terms with `open: { canvas, select: { t: "map", key } }`;
  chapter D leaves `HELP_SOON` (`topics.ts:1792-1799`). **The next help slices, as `HELP_SOON` names them:** E «Help 4»,
  F «Help 4», G «Help 3», H «Help 4», I «Help 4», J, K and L «Help 5». The page's first greyed topic is E's «Kinds of
  requirements», «Help 4».
- `tests/help-topics.test.ts`: 46 topics (9 guides, 31 terms, 6 modules, `:15-19`), chapter D's order (D-E6); 51 still
  to come, their slices `^Help [3-5]$`, `HELP_SOON`'s keys without D (`:60-67`); the app's words of chapter D (e.g. «Mappings
  45, drafts 2», «numeric(9,6) does not fit geography.», «Mapping no longer fits the source»).
- `tests/help-figures.test.ts`: 31 figures on 31 canvases (`:14-16`); with D-T3 a new test: no line through a card.
- `tests/help-labels-in-topics.test.ts`: labels built at run time join `BUILT` (`:14-17`): `Other sources for {attribute}`
  (`mapping-panel.tsx:496`), `Add to mapping {inputs}` (`map-column.tsx:177`).
- `tests/example-seed.test.ts`: project D's eight canvases (`:127-138`), the gaps (`:175-200`, §1's table), the two-row
  exceptions (with D-E5's choice).
- `tests/example-story.test.ts`: chapter D's checks (§1, D-T1).
- `tests/help.test.ts`: the two keys are drawn; the README lists 51 still to come.

## 6. Q6 – Risks, the split, the path, the full run

**The slice number:** 52 is free (no tag `slice-52`, no other branch or PRD). Confirmed.

**The path:** as slices 50 and 51: no data model, no file format, no shared infrastructure (the builder, the help's
record, two "?" keys). Four steps as the PRD lists; full runs after step 2 (the seed touches every help and example spec) and
at the closing, none after step 3 (D-T6).

**The split, confirmed:**

1. Reconnaissance (this).
2. **The example's additions** (§1, §4, D-E3 to D-E5, D-E7) and **Help 1's, 2a's and 2b's texts** (§3) in the same step;
   `npm run example:build`; the seed, story and figure tests; full run.
3. **The 5 texts, the places, the two "?", the help test, `docs/ideas.md`** (D-D4: D-50's hint, rainy_days as its
   example), `docs/help/README.md` (46 active, 51 to come, the story, the gaps, the notes), S48-03, S50-01, S51-01, the
   slice's specs.
4. Closing as the PRD says.

**The full run's parts:** `e2e/slice-52` joins part 23 (from `slice-48`, `e2e/parts.ts:51`, with 48 to 51; its peak in
slice 51's last run was 1,227 MB). The heap rule applies as written in `CLAUDE.md`.

**Risks:**

- R1: the Drafts' time: `addExampleMapping` dates a mapping by its entity (09:00), before DOCK_FEED's columns (11:15); the
  rows need their own time (D-T1), which the story test checks.
- R2: Model consistency grows in four projects (F1): specs that count a project home's lines in the example would change;
  none does today (`S49-04` reads only the sections' order).
- R3: re-laid canvases (D-E3, D-E5) change Help 1's, 2a's and 2b's figures; their walk-throughs name no positions (checked:
  *Topic: Informative entity*'s walk names no place, `topics.ts:1120-1130`).
- R4: the document from the baseline grows by five figures (Diagrams); its specs count no pages.
- R5: the probe's rule (a line's sampled path inside a card's rectangle, 3 px in) is a check, not the eye: step 2's screens
  confirm each re-laid canvas.

## 7. Decisions for Łukasz

**Business:**

- **D-E1** Who may approve (F5): (a) the help follows the app's permission (Owners, Admins, Modelers and Reviewers set a
  status; D2 and D-D5 as written), and the role texts that say a Modeler cannot approve go to their own `fix/` branch after
  you say which is meant (recommended); (b) Modelers should not approve: then the permission is the defect, the help says
  «Reviewers, Admins and Owners approve», and D-D5's sentence names a Reviewer who changes only the Status.
- **D-E2** The «Type conflicts» lines in Learn: A, B, C and D (F1): a deliberate gap named by The type check, with its how
  step and rule (recommended); there is no other way to have a type problem in the example.
- **D-E3** *Topic: Informative entity*: STATION_STATUS under the report, DAILY_WEATHER under RENTAL (recommended: no line
  through a card, the same box); the file's layout crosses STATION_STATUS's own card.
- **D-E4** *Topic: Mapping notes*: DAILY_WEATHER and City Mobility Report only (recommended); or STATION under them in a
  third two-row exception.
- **D-E5** The eight existing canvases with a line through a card (F4): (a) fix the two a new order fixes, *Topic: Aliases*
  (Customer, Rental, Station) and *Topic: Source systems* (first row CUSTOMER, RENTAL, STATION, CODE), and leave the other
  six, noted in `docs/help/README.md` (recommended); (b) also *Topic: Transformation* in two rows (RENTAL, Rental; CODE
  under RENTAL), a third exception; (c) leave all eight, noted; (d) the hub canvases too, in two rows each.
- **D-E6** Chapter D's order: Direct copy, Transformation, A combined mapping at the logical level, Several inputs,
  Statuses, The type check, An approved mapping sent back to review, Notes on a mapping, Four-eyes approval; the
  project's canvases in the same order (recommended); or the five new ones after Help 1's four.
- **D-E7** Station.geo_point's definition «Where the station stands on the map.» (recommended) or another of your words.
- **D-E8** Four-eyes approval's intro as in §3 (recommended), or only «Four mappings still wait for Sam.» kept.

**Technical (Claude's):**

- **D-T1** The Drafts as rows in `addExampleModel` before the baseline, at 11:50 UTC on 8 December (a time of their own
  through `addExampleMapping`'s `at`, `EXAMPLE_MODEL_AT.drafts`), checked by the story test.
- **D-T2** The canvas keys of §4 (`combined`, `statuses`, `typecheck`, `sentback`, `mapnotes`).
- **D-T3** A test that no line of a term topic's figure passes through a card (the probe's rule over the figure engine's
  drawing, in `tests/help-figures.test.ts`), with the canvases D-E5 leaves named and the reason.
- **D-T4** The "?" keys `mappingStatus` and `mappingInputs` (§5).
- **D-T5** `BUILT` gains `Other sources for {attribute}` and `Add to mapping {inputs}`.
- **D-T6** Full runs after step 2 and at the closing; slice 52's specs name a mapping by its column.

## 8. Changes to the accepted texts (summary)

From §2: D1 how 2, 4, 5, rules (merge's Note, split's rule, the last row); D2 how 3 (D-E1), walk 4 (the numbers), walk 6
(dropped), the document rule (`Mappings included`); D3 how 4 and a rule (Model consistency), walk 5 (the line), the
source-to-target rule (`Columns`); D4 how 2 (`Mapping no longer fits the source`), walk 4 (Compare's whole line); D5 how 4
(the merge's Note), the source-to-target rule (`Columns`: `Note`); the Help 1, 2a and 2b texts of §3. Each goes into the
app with its reason in step 3's report (§3's in step 2's).

## 9. Łukasz's decisions (11 December 2026, 21:54)

Step 1 accepted.

**Business:**

- **D-E1 (a)** A Modeler may approve, mappings and requirements alike, as the code's permission says
  (`mapping.set_status`); the help follows the permission and D-D5's sentence stands. **The role texts are not changed in
  this slice:** the People tab's «Edits the model, canvases and notes; cannot approve.» (`src/domain/commands/people.ts:33`)
  and the role indicator's «You can edit the model and canvases. Approving is for reviewers and admins.»
  (`src/app/_lib/roles.ts:11`) get their own `fix/` branch after this slice.
- **D-E5** All eight existing canvases with a line through a card are fixed: *Topic: Aliases* and *Topic: Source systems* by
  a new card order, the other six (*Overview: logical model*, *Topic: Source relationships*, *Topic: Concepts*, *Topic:
  Transformation*, *Topic: Fact and grain*, *Topic: Unknown member*) in two rows, each named in `EXAMPLE_TWO_ROW_CANVASES`
  with its reason. **The rule becomes: one row, unless a line would pass through a card; then two rows.** D-T3's figure test
  fails any line through a card on any canvas, with no exceptions. `docs/help/README.md`'s rule text and every help text
  that describes a changed layout are updated.
- **D-E2, D-E3, D-E4, D-E6, D-E7, D-E8** as recommended.

**Technical:** D-T1 to D-T6 as proposed (Claude's decisions, quoted at the closing).

## 10. Step 2 (11 December 2026): the example's mappings story, the layouts and Help 1's, 2a's and 2b's texts

**The builder** (`src/data/example/seed.ts`, `ids.ts`, `src/modules/infocube/data/example.ts`), every row before the
sign-off, so in the content of Stage 1 sign-off and in Now alike:

| What | In the seed |
| --- | --- |
| The Drafts (D-D1, D-T1) | STATION_STATUS.LAT → Station.geo_point and STATION_STATUS.LON → Station.geo_point, two entries of `MAPPINGS`, `draft`, by Alex, version 1, no approval; written at `EXAMPLE_MODEL_AT.drafts` (11:50 UTC, 8 December) through `MAPPING_AT` (a mapping's own time, by its key). Each type check: «numeric(9,6) does not fit geography. Add a transformation rule or change the attribute's data type.» |
| The Note | On LAT's: «First try. LAT and LON are two halves of one point: merge them into one transformation once the dock feed's coordinate system is confirmed.» |
| Station.geo_point's definition (D-E7) | «Where the station stands on the map.» |
| Learn: D Mappings (D-E6, D-T2) | Its description «Direct copies, transformations, combined mappings, statuses, the type check, approvals and notes.»; its canvases Topic: Direct copy, Transformation, Combined mapping, Several inputs, Statuses, Type check, Sent back to review, Mapping notes, the five new ones as §4 (keys `combined`, `statuses`, `typecheck`, `sentback`, `mapnotes`; Topic: Mapping notes with DAILY_WEATHER and City Mobility Report, D-E4) |
| Topic: Informative entity (D-E3) | RENTAL, City Mobility Report, Station; DAILY_WEATHER under RENTAL, STATION_STATUS under the report |
| The eight canvases (D-E5) | Topic: Aliases: Customer, Rental, Station. Topic: Source systems' first row: CUSTOMER, RENTAL, STATION, CODE. Two rows: Overview: logical model (Bike Model, Bike, Rental, Customer; Station under Rental, BR-3 under Customer); Topic: Source relationships (CUSTOMER, RENTAL, Rental; STATION under RENTAL); Topic: Concepts (Customer, Rental, Bike, Bike Model; Station under Rental); Topic: Transformation (RENTAL, Rental; CODE under RENTAL); Topic: Fact and grain (Rental, Fact Rental, Dim Customer; Dim Bike under Dim Customer); Topic: Unknown member (Bike, Dim Bike, Fact Rental; Bike Model under Bike). `EXAMPLE_TWO_ROW_CANVASES` names each with its reason. |

**The tests:** `tests/example-story.test.ts` gains chapter D (the two Drafts, their type check in the app's words, the
Note, the dates after DOCK_FEED's import and before the sign-off, geo_point's definition, the five canvases in one row) and
follows the new layouts; `tests/example-seed.test.ts` (Learn: D's eight canvases; the two-row canvases and their rows; the
gaps); `tests/help-figures.test.ts` (D-T3): **no line through a card on any of the example's 33 canvases**, read from the
figure engine's SVG by `tests/lib/figure-lines.ts` (each card's box, every relationship, mapping, dimensional mapping,
source key and trace path sampled; checked to fail on the old Topic: Aliases); `src/compose/help-figures.ts` exports
`exampleCanvasDrawing` for it (the same drawing a topic's figure uses). `npm run example:build` in the same commit.

**The gaps now** (`exampleGaps`): model checks unchanged; Model consistency + «Type conflicts: STATION_STATUS.LAT →
Station.geo_point (Draft: numeric(9,6) into geography)» and LON's in Learn: A, B, C and D, and in Learn: D Bike's two lines;
`notApproved` + the two Drafts; `notFed` − Station.geo_point; `unreadColumns` STATION.CAPACITY and STATION_STATUS.DOCKS_FREE.
**Compare with Stage 1 sign-off: 9 changes**, the same lines (`tests/example-seed.test.ts`, passed).

**Help 1's, 2a's and 2b's texts changed** (`src/domain/help/topics.ts`):

| Topic | Was | Now | Why |
| --- | --- | --- | --- |
| Attributes and data types, walk «Select Station.geo_point» | «… No source feeds it yet: its dot on the card is empty.» | «… Alex's two drafts from the dock feed's LAT and LON feed it, both with a type problem: its dot on the card is orange, with 2.» | The Drafts feed it (the dot: `CardNode.tsx:97`, `:134`) |
| Four-eyes approval, rule «A note or a status changes» | «That does not make you the author: a reviewer may add a note and still approve.» | «Someone who changes only the Note or the Status does not become the author: a Modeler who adds a note may still approve.» | D-D5, D-E1 (a Reviewer cannot write a mapping's Note) |
| Four-eyes approval, intro | «… and approved by Sam Reviewer (Reviewer). Four mappings still wait for Sam.» | «…; Sam Reviewer (Reviewer) approves them. Four mappings wait for Sam, and two of Alex's drafts are not ready for review yet.» | D-E8: the Drafts are neither approved nor waiting |

No help text describes the position of a card on a re-laid canvas (checked: `topics.ts`). The related links to chapter D's
topics come with step 3 (the topics do not exist before it). `docs/help/README.md`: the mappings' story, the layout rule
(one row unless a line would pass through a card) with the two-row canvases and the test, the gaps.

**Runs (step 2):** lint, `npm run typecheck` (the whole project) and `npm test` (3,138 passed, 18 skipped) pass. The first
full run ([48876533885](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48876533885), on `10081b6`) was
incomplete: part 14 never ran its tests (the runner could not install Chromium: `packages.microsoft.com` answered 403, three
tries), and part 1 failed one test, `e2e/fixes/settle-page-not-answering.spec.ts` (the settle fixture's own timing check:
8,542 ms against its bound of 6,000). **The second full run**
([48879485938](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48879485938), on `10081b6`, which contains
`dev`'s head `fa8b8d4`), 21:28 to 21:48 UTC: **1,221 passed, 0 failed, 17 skipped, 0 flaky, no expected failures.** Its
parts (minutes, server heap peak in MB): 1: 15.2, 1,510 · 2: 8.8, **1,670** · 3: 4.6, 1,474 · 4: 5.2, 1,505 · 5: 3.7, 1,075 ·
6: 7.0, 1,123 · 7: 5.5, 1,511 · 8: 3.3, 942 · 9: 6.0, 1,546 · 10: 2.9, 1,041 · 11: 8.1, 1,271 · 12: 4.3, 1,401 · 13: 4.7,
1,433 · 14: 5.1, 1,031 · 15: 4.6, 1,123 · 16: 6.2, 1,213 · 17: 6.5, 1,082 · 18: 2.0, 721 · 19: 7.1, 1,309 · 20: 5.2, 1,658 ·
21: 3.2, 909 · 22: 2.6, 901 · 23: 8.2, 1,262. The highest peak is part 2's 1,670 MB, under the heap rule's 1,700 MB.
**The single-file check** of the failing spec
([48879471650](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48879471650), 3 rounds): rounds 1 and 2
passed, round 3 failed the same way (8,545 ms). It failed 2 of 5 times, always at about 8.5 s; it is the e2e fixture's own
check (shared infrastructure, untouched by this slice), so it is reported, not fixed here (The slice cycle, 4): a `fix/`
branch from `dev`.

**Screens** (the demo server on 127.0.0.1:3001, as a reader of the example, 1,440 × 900; `.data/screens/s52-step2/before/`
and `after/`, git-ignored): the eight re-laid canvases and Topic: Informative entity before and after, and the five new
canvases.

## 11. Step 2 accepted; two fixes outside the slice; step 3 (11 and 12 December 2026)

Step 2 accepted by Łukasz (11 December 2026). Two text changes: none.

**fix/settle-page-not-answering** ([PR #151](https://github.com/LukaszWolski-DA/infomapper-app/pull/151), merged into
`dev` as `e017ae9`; Claude's technical decision, for Łukasz's approval at the closing): the self-check
`e2e/fixes/settle-page-not-answering.spec.ts` failed 2 of 5 CI tries at about 8.5 s, each time with «no pause: script not
running»: the 3 s wait plus the whole 5 s pause timeout. The fixture enables the Debugger on a new page without waiting,
and the spec froze its page right after making it; an enable that reaches a page already looping waits behind the loop, so
the page never paused (reproduced: 15 of 15 with the session's start delayed 50 ms; 0 of 15 with the enable awaited). The
spec now awaits `debuggerReady(page)` (`e2e/settle.ts`); the 6 s bound is unchanged. Alone 5 of 5
([48884402309](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48884402309)). Its two full runs
([48884439692](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48884439692),
[48887446838](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48887446838)) each lost parts to the runner's
Chromium install (6 and 15; 16) and the second failed S7B-01 once (3 of 3 alone,
[48890033474](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48890033474)); every part passed at least once.
Merged on Łukasz's decision of 11 December; S7B-01's one-off is in `docs/known-limitations.md`.

**chore/e2e-chromium-install** ([PR #152](https://github.com/LukaszWolski-DA/infomapper-app/pull/152), merged into `dev` as
`c00a1c1`): the 403 came from the runner image's own apt source, `/etc/apt/sources.list.d/microsoft-prod.list`
(`packages.microsoft.com`, «… is no longer signed.»), which `playwright install --with-deps` reads through `apt-get
update`; Ubuntu's mirrors answered and Playwright's browser download never began. A step before each Chromium install (the
e2e workflow's two jobs, Schema's smoke job) removes every source there that points to `packages.microsoft.com`. **Full run**
[48892350146](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48892350146) on `8e14979`: **1,221 passed, 0
failed, 17 skipped, 0 flaky; all 23 parts ran.** Parts (minutes, heap peak MB): 1: 14.0, 1,432 · 2: 8.0, 1,686 · 3: 5.6,
1,196 · 4: 8.3, 1,243 · 5: 3.8, 978 · 6: 7.6, 1,260 · 7: 5.6, 1,547 · 8: 2.5, 1,028 · 9: 7.6, 1,268 · 10: 3.6, 916 · 11:
8.2, 1,234 · 12: 4.3, 1,421 · 13: 4.8, 1,432 · 14: 3.6, 1,161 · 15: 3.3, 1,038 · 16: 4.8, 1,508 · 17: 7.6, 1,119 · 18: 1.9,
754 · 19: 5.7, 1,570 · 20: 6.2, 1,342 · 21: 3.2, 896 · 22: 3.3, 993 · 23: 8.2, 1,318. Part 2: 1,744 MB once
(48887446838), then 1,686: not two runs in a row above 1,700, so no cut.

`dev` (`c00a1c1`) merged into `slice/52-help-2c-mappings` as `b8d3eac`.

**Step 3** (`6fb1e19`; the spec fixes after the merge `c61c935`):

- **The topics** (`src/domain/help/topics.ts`): A combined mapping at the logical level (`d_combined`), Statuses
  (`d_statuses`), The type check (`d_typecheck`), An approved mapping sent back to review (`d_sentback`), Notes on a mapping
  (`d_notes`), all terms, each opening its canvas of Learn: D Mappings with its mapping selected (§4); chapter D in its
  order (D-E6): Direct copy, Transformation, A combined mapping, Several inputs, Statuses, The type check, Sent back, Notes,
  Four-eyes approval. Chapter D left `HELP_SOON`: 51 still to come, the first greyed topic chapter E's «Kinds of
  requirements», «Help 4». The related topics that pointed to chapter D are links (Notes on tables and columns, Attributes
  and data types, Direct copy, Transformation, Baselines, Four-eyes approval).
- **The "?"** (D-D3, D-T4): `mappingStatus` (`Status`: Statuses, Four-eyes approval) and `mappingInputs` (`Inputs`: A
  combined mapping, Transformation) in `src/domain/help/terms.ts`, drawn by `help` on the logical mapping panel's `Field`
  and `Fold` (`src/app/_panels/mapping-panel.tsx`); InfoCube's mapping panel has none.
- **The changes to the accepted texts**, besides §2 and §8 (accepted by Łukasz): the leads of Statuses, The type check
  and Notes on a mapping without marks (a lead is plain text, the popover's); The type check's lead without the two
  messages; Notes on a mapping without «(chapter F)»; walk steps «click the line from …» where the file said «select …'s
  mapping»; The type check's three fixes as one step's choices.
- **Tests:** `tests/help-topics.test.ts` (46 topics, 9 guides, 31 terms, 6 modules; chapter D's order; 51 still to come,
  `Help [3-5]`; the places and their words; chapter D's words), `tests/help-figures.test.ts` (31 figures; a one-row figure's
  cards compared as a set, the one-row check unchanged), `tests/help.test.ts` (the two keys; a term "?" led by a term topic
  may list a module after it), `tests/help-labels-in-topics.test.ts` (`Other sources for …`, `Add to mapping …`); the two
  relaxed rules accepted by Łukasz (Claude's technical decisions). `e2e/slice-48/S48-01` (the two "?" at Statuses' place),
  `S48-03` (counts, «Help 4», a related topic still to come: Roles), `e2e/slice-50/S50-01`, `e2e/slice-51/S51-01` (counts);
  slice 52's `S52-01` (the topics and their form), `S52-02` (each place), `S52-03` (the Drafts, the Note, the status bar,
  the two "?", nothing written), `S52-04` (Compare's nine, geo_point's dot, Learn: D's Model consistency).
- **Docs:** `docs/help/README.md` (46 active, 51 to come, chapter D's note), `docs/ideas.md` (D-50's hint, D-D4).

**Click-through** (the demo server on 127.0.0.1:3001, as a reader of the example, 1,440 × 900; each step's place opened by
its arrival; `.data/screens/s52-step3/walk/`): every walk-through step of D1 to D5 shows the topic's words: LAT's Note and
`Other sources for geo_point` with LON `Draft`; avg_bikes_docked's three inputs into an ƒ node, `Transformation`, its rule;
Rental.status's four inputs; EMAIL `Approved` with «Approved by Sam Reviewer · 2026-12-08», PHONE `In review`, LON `Draft`
with its type problem; «Mappings 45, drafts 2», «Type problems 2»; Customer.phone's `Comes from` «CUSTOMER.PHONE · In
review»; «varchar(6) fits string(6).», geo_point `custom` with two Drafts under `Comes from`, «The transformation rule
handles the conversion.» on CREATED_AT, «varchar(20) fits string(20).» on SERIAL_NO; SERIAL_NO's «Sent back to review
after a source change: …», Rental.status `In review` without a reason; Compare's nine changes with Rental.status's whole
line; Learn: D's Model consistency (7: Attributes without an active source 1, Type conflicts 2, Mappings back in review 1,
Source changes to resolve 2); rainy_days' Note and four inputs.

**Runs (step 3):** lint, `npm run typecheck` (the whole project) and `npm test` (3,138 passed, 18 skipped) pass on the
merged branch. The touched specs and slice 52's, every spec of `e2e/slice-48`, `slice-50`, `slice-51` and `slice-52` (19
files): first run ([48895195655](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48895195655)) 3 failed, all
the specs' own expectations of step 3 (S48-01's list of the registry's keys, S48-03's greyed Statuses, S52-01 not reading
Several inputs' "InfoCube" mark); fixed; second run
([48896712353](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48896712353)): **52 passed, 0 failed.** No full
run in step 3 (D-T6): the closing has one.

## 12. Step 3 accepted; step 4, the closing (12 December 2026)

Step 3 accepted by Łukasz (12 December 2026), with its two relaxed test rules (Claude's technical decisions) and its text
changes beyond step 1's list.

**ui:check** (`npm run ui:check -- --label s52-closing --only help-d-,example-d- --widths 1280,1440,1920 --themes
light,dark`; `scripts/ui-check.ts` gains chapter D's five topics on the help page and their five places in the example):
60 views, 0 overlaps, 0 text out of its control, 0 words run together, 0 controls past the edge, 0 cut text, **0 texts
under 12 px**; targets under 24 px 3 to 6 a view in the example's places, all spaced (existing controls).

**The full run** (the closing): [E2E run 48947539117](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48947539117)
on `d7b1f0f` (contains `dev`'s head `c00a1c1`), 07:33 to 07:48 UTC, 15 min 12 s wall-clock: **1,225 passed, 0 failed, 17
skipped, 0 flaky, no expected failures; all 23 parts ran.** Its parts (minutes, server heap peak in MB): 1: 9.2, 1,435 · 2:
8.4, **1,729** · 3: 4.6, 1,320 · 4: 8.0, 1,337 · 5: 3.1, 1,224 · 6: 6.2, 1,456 · 7: 4.7, 1,490 · 8: 2.6, 1,061 · 9: 8.3,
1,334 · 10: 2.6, 1,228 · 11: 6.2, 1,450 · 12: 6.0, 1,300 · 13: 4.5, 1,339 · 14: 3.5, 1,104 · 15: 5.0, 1,158 · 16: 4.2, 1,659
· 17: 7.9, 1,344 · 18: 1.8, 946 · 19: 5.5, 1,514 · 20: 5.9, 1,318 · 21: 2.2, 857 · 22: 2.4, 797 · 23: 6.2, 1,556. Part 2 is
above 1,700 MB, but the full run before it (48892350146, PR #152) had it at 1,686: not two runs in a row, so no cut. Its
last five full runs: 1,670, 1,676, 1,744, 1,686, 1,729: the next one above 1,700 cuts it (heap rule). Lint, `npm run
typecheck` and `npm test` (3,138 passed) pass on the same code.

**Docs:** `CLAUDE.md` (slice 52's line; the example's layout rule and the figure test); `docs/help/README.md` and
`docs/ideas.md` (step 3). **The notes for `docs/decisions.md` below are not committed there**: Łukasz approves them word by
word first.

### The notes for `docs/decisions.md` (for Łukasz's approval)

**Under D-100:**

> Note (slice 52, Help 2c; Łukasz's decisions D-D1 to D-D5 and D-E1 to D-E8 of 11 December 2026): chapter D's 5 topics are
> active (46 in all; 51 still to come, the first greyed chapter E's «Help 4»), in the chapter's order with Help 1's three
> and the module last: Direct copy, Transformation, A combined mapping at the logical level, Several inputs, Statuses, The
> type check, An approved mapping sent back to review, Notes on a mapping, Four-eyes approval. **The example holds the
> mappings' story, before the baseline "Stage 1 sign-off"**, so Compare with it still lists nine changes: Alex's first try
> at Station.geo_point, two Draft direct copies from DOCK_FEED, STATION_STATUS.LAT and LON, each with a type problem
> (numeric(9,6) into geography), and a Note on LAT's (merge them into one transformation once the dock feed's coordinate
> system is confirmed); Station.geo_point's definition no longer says no source gives it. **The deliberate gaps change,**
> each named on its topic's page: Station.geo_point is fed only by the two Drafts, which Model consistency lists under
> «Type conflicts» in every project that shows Station or STATION_STATUS (The type check). "Learn: D Mappings" holds one
> canvas per term topic (Topic: Combined mapping, Statuses, Type check, Sent back to review, Mapping notes), each with
> only what its walk-through selects. **A canvas's layout** (replacing H3.1's exceptions): one row, read left to right,
> unless a line would pass through a card; then two rows. Topic: Aliases and the first row of Topic: Source systems took a
> new order; Overview: logical model, Topic: Source relationships, Topic: Concepts, Topic: Transformation, Topic: Fact and
> grain and Topic: Unknown member went to two rows, each having a card with three neighbours; Topic: Informative entity was
> re-laid (DAILY_WEATHER under RENTAL, STATION_STATUS under the report); Topic: Source systems keeps its two rows for its
> figure's size. The logical mapping panel's `Status` has a "?" (Statuses, then Four-eyes approval) and its `Inputs` one (A
> combined mapping at the logical level, then Transformation); InfoCube's dimensional mapping panel has none. A Modeler may
> approve, mappings and requirements alike, as the permission says (D-E1); the help says so, and the role texts that say
> otherwise (the People tab's and the role indicator's) are a fix of their own. D-50's hint (a combined mapping that mixes
> source systems, in Data Vault 2.0 mode) is decided but not built; the help says nothing about it (`docs/ideas.md`).

**Under AD-46:**

> Note (slice 52): a mapping of the example may be written at a time of its own (`MAPPING_AT` in
> `src/data/example/seed.ts`) when it comes later than the entity it feeds; the Drafts of Station.geo_point are written
> after DOCK_FEED's import and before the sign-off, checked by `tests/example-story.test.ts`. `EXAMPLE_TWO_ROW_CANVASES`
> names every two-row canvas with its reason, under D-100's slice 52 rule. `tests/help-figures.test.ts` draws every canvas
> of the example with the figure engine, as a topic's figure is drawn (`exampleCanvasDrawing` in
> `src/compose/help-figures.ts`), and fails any line (relationship, mapping, dimensional mapping, source key, trace) that
> passes through a card's box (`tests/lib/figure-lines.ts`), with no exception.

**Claude's technical decisions** (each for Łukasz's approval):

> - **D-T1** The Drafts are hand-written rows of `addExampleModel`, before the baseline, at 11:50 UTC on 8 December
>   (`EXAMPLE_MODEL_AT.drafts`), checked by the story test with the domain's own type check.
> - **D-T2** The canvas keys `combined`, `statuses`, `typecheck`, `sentback`, `mapnotes`.
> - **D-T3** The figure test fails any line through a card on any canvas of the example, with no exception (AD-46's note).
> - **D-T4** The "?" keys `mappingStatus` and `mappingInputs`, drawn by `help` on the logical mapping panel's `Field` and
>   `Fold`.
> - **D-T5** The labels test's `BUILT` patterns `Other sources for …` and `Add to mapping …`.
> - **D-T6** Full runs after step 2 and at the closing; slice 52's specs name a mapping by its column.
> - **The help test's term "?"** (step 3): a "?" next to a panel's term is led by a term topic and may list a module's topic
>   after it (`Status`: Statuses, then Four-eyes approval).
> - **A one-row figure's cards** (step 3): compared with the canvas's cards as a set; the engine lists source tables before
>   entities, and a table may stand right of an entity so that no line crosses a card. The one-row check is unchanged.
> - **fix/settle-page-not-answering** (PR #151, merged into `dev` as `e017ae9` on 11 December): the settle self-check waits
>   for the page's Debugger before it freezes the page; merged on two full runs in which every part passed at least once,
>   its one failure S7B-01 unrelated and recorded as a one-off in `docs/known-limitations.md`.
> - **chore/e2e-chromium-install** (PR #152, merged into `dev` as `c00a1c1` on 11 December): the e2e and smoke jobs remove
>   the runner image's `packages.microsoft.com` apt source before the Chromium install.
> - **The closing:** `ui:check` gains chapter D's ten screens (`help-d-…`, `example-d-…`).

### The acceptance criteria

| ID | Criterion | Where it is shown |
| --- | --- | --- |
| S52-01 | Chapter D's 5 topics active with the accepted texts and form; every change listed with its reason | `S52-01`; `tests/help-topics.test.ts`; §2, §8, §11 |
| S52-02 | Each opens its own place; its own canvas and figure, none equal to another; every walk-through can be followed | `S52-02`; `tests/help-figures.test.ts` (31 figures, 31 canvases; no line through a card on 33 canvases); the click-through of §11; ui:check's 10 screens |
| S52-03 | The example shows the additions read-only; the `Status` and `Inputs` "?" open their topics | `S52-03` (the Drafts, the Note, the status bar, the two "?", nothing written) |
| S52-04 | Help 1's, 2a's and 2b's topics still hold; Compare shows nine changes | `S52-04`; `tests/example-seed.test.ts`; S48 to S51's specs in the full run |
| S52-05 | The help test, `npm run typecheck` and the full run pass; KB untouched | §12's runs; KB was not opened, read or measured |

### Manual review (Łukasz, on `dev` after the merge, as a reader of the example, 1,440 px)

See the PR's description, "Manual review".

## 13. The approval and the merge (12 December 2026)

Łukasz approved the notes under D-100 and AD-46, the technical decisions D-T1 to D-T6, the two step 3 test rules, the two
fixes' notes (#151, #152) and the closing's ui:check addition, all as quoted in §12 (12 December 2026). The two notes are
in `docs/decisions.md` word for word; the technical decisions stay quoted in §12. On his command PR #150 is merged into
`dev`; the tag `slice-52` waits for his acceptance on the deployed `dev`. Next: `fix/role-texts-modeler-approves` (D-E1).

## 14. Accepted and tagged (12 December 2026)

**Accepted:** Łukasz reviewed slice 52 on the deployed `dev` and accepted it on 12 December 2026. On his command the
annotated tag `slice-52` («Slice 52 – Help 2c: chapter D, mappings»; tag object `431210e`) is on `b95d9ab`, PR #150's
merge commit into `dev`, and pushed.

**After the merge:** `fix/role-texts-modeler-approves` (D-E1, PR #153, merged into `dev` as `a5e9744`): the role texts
say a Modeler approves («Edits the model, canvases and notes, and approves.», «You can edit the model and canvases, and
approve mappings and requirements.»), Four-eyes approval's help step 4, `docs/data-model-v2.md` and a note under AD-05;
its full run 48952963321: 1,225 passed, 0 failed, 0 flaky, all 23 parts ran. It is not part of the tag.

