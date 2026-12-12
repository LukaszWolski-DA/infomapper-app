# Slice 53 – Help 3: chapter G, InfoCube – acceptance (step 1: reconnaissance)

Branch `slice/53-help-3-infocube`, from `dev` at `df8568c` (contains the tag `slice-52` on `b95d9ab` and the role-texts
fix `a5e9744`). The PRD `docs/prd/slice-53-help-3-infocube.md` and the accepted texts `docs/prd/help-3-topics.md`, both
copied from Łukasz's Downloads folder on 12 December 2026 (no " (1)" copies there) and checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `slice-53-help-3-infocube.md` | identical | `0597cb2f62d9c33f56abdce5e6cbcd434fbaaee3e939f4982cf2d673d5228ab2` |
| `help-3-topics.md` | identical | `529b82a569186d923ca5e1c79cf51405980761c9dfbe12c9f83306c27b42e9f7` |

No application code in this step. Every label and message below was read in the code (file and line given). **No screen
was opened**, as in slice 52's step 1: the example does not hold chapter G's additions yet, and a reader of it sees no edit
controls; the code gives every word the marks ask for. The example's gaps today were read with
`npx tsx scripts/example-gaps.ts` on `dev`. Screens (before and after, the demo server, a reader of the example) come with
step 2, the click-through with step 3. KB was not opened, read or measured.

**The slice number:** 53 is free (no tag `slice-53`, no other branch, no other PRD). Confirmed.

## 0. Findings that change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| F1 | **Station Status and Maintenance Visit as the file has them raise the model check «Relationships without a copied key».** The rule (`src/domain/model/checks.ts:318-340`, logical relationships only) asks the many side of a one-to-many relationship for a copy of the one side's **primary key** (or a foreign key of its name). Station's primary key is station_id; station_code is its business key (`src/data/example/seed.ts:96`). Station Status and Maintenance Visit with only «station_code a copy of Station.station_code» give two lines: «Station – Station Status (reports on)» and «Station – Maintenance Visit (is visited in)», in every project that shows them. Bike Repair is fine: Bike's primary key is serial_number. | D-H1 |
| F2 | **Dim Rental Flags.status reads Rental.status, which is In review since 9 December** (Alex rewrote its rule after the sign-off, `src/data/example/later.ts:121-131`). InfoCube's check «Approved feeds over logical attributes not yet covered» (`src/modules/infocube/domain/checks.ts:130-133`) fires for every approved feed with an input that is not covered: Dim Rental Flags.status, and Fact Rental.rental_flags_key if its rule reads Rental.status. Two new lines in Learn: G's `Model checks` and in the whole workspace's. | D-H2 |
| F3 | **Dim Date has no attribute for the label «Not yet».** Its attributes are date_key, calendar_date, year and month (`src/modules/infocube/data/example.ts:38`). The unknown member's defaults (`unknown-member.ts:18-21`): an integer primary key «-1», a string «Unknown», anything else empty; year and month cannot hold «Not yet». | D-H3 |
| F4 | **With D-G4 the example keeps one deliberate model check, not two.** Today: «Dimensions without an unknown member: Dim Date — used by Fact Rental» and «Approved feeds over logical attributes not yet covered: Bike.serial_number → Dim Bike.serial_number — serial_number has no approved source mapping» (`example-gaps.ts` on `dev`). Dim Date's goes. Show on canvas and model checks walks the first on *Topic: Role-playing dimensions*, which then has no check at all. The second has **no mark on a card** (`marks: []`, `checks.ts:132`): it is listed in the panel and on the project home, not drawn. | D-H4 |
| F5 | **A Reader never sees `Create dimension from this…`.** The card menu offers it only to editors while InfoCube is on (`src/modules/infocube/app/canvas-ext.tsx:134`: `editable && on && …logical`). The example is read-only for everyone (AD-46), so G1's how step 1 cannot be followed there; its walk-through reads only the result, which holds. | D-H8 |
| F6 | **The bus matrix has no address.** It is a dialog the left panel holds in its own state (`src/app/_panels/left-panel.tsx:558`, `TAB_DIALOGS["bus-matrix"]`, `src/compose/tab-dialogs.ts`); no query parameter opens it. A place needs a small arrival (§6). | D-H7, D-T6 |
| F7 | **Dim Bike is conformed too.** Fact Bike Repair uses Dim Bike, as Fact Rental does: the bus matrix shows three conformed dimensions (Dim Date in five rows, Dim Station in four, Dim Bike in two), not two as S53-03 says. | D-H9 |
| F8 | **The bus matrix's rows follow the concepts, not the order the file lists.** `busMatrix` sorts facts and dimensions by their concept's order, then the model's (`src/modules/infocube/domain/bus-matrix.ts:56-62`). The file names no concept for the new entities. | D-H6 |
| F9 | **`How the value is carried` already has a "?"**: the key `carried` (Direct copy, Transformation) is shared by both mapping panels (`src/domain/help/terms.ts:20`, `where` lists the logical and InfoCube's panel). D-G7's «Lookups, then Dimensional mappings and "fed"» needs InfoCube's panel to have a key of its own. | D-H10 |
| F10 | **Two type rules the seed must respect.** A direct dimensional copy is compared by the type's word only (`typesDiffer`, `src/modules/infocube/domain/mappings.ts:157-158`): an approved direct copy between String and Integer is a model check «Approved feeds broken by the logical model». So repair_number and visit_number read attributes of the same type (D-T2). And Bike Repair.serial_number, a copy of Bike.serial_number (string(20), `seed.ts:179`), needs REPAIR.SERIAL_NO as varchar(20), or its mapping has a type problem («Type conflicts» in Model consistency). | D-T2 |

## 1. Q1 – The additions, before the sign-off; FLEET's two imports; Compare still nine; how they go in

**How the baseline is taken** (`src/compose/example-seed.ts:105-110`, unchanged since slice 50): `addExampleModel`, then
`addExampleStar`, then `addExampleBaseline` takes the content, and only then `addExampleLaterChanges` adds 9 December. **Every
addition is written in the first two, dated before 12:00 UTC on 8 December**, so it is in Stage 1 sign-off's content and in
Now alike, and Compare keeps its nine lines (rows matched by id; `tests/example-seed.test.ts:63-80` proves the nine on every
build).

**FLEET's two imports take REPAIR and VISIT by themselves.** Both read the system's live tables from the rows: the first
import's counts are the engine's over `standardText(db, FLEET)` (`src/data/example/imports.ts:98-122`, `addFirstImport`), and
the re-import of 9 December writes its file from the same rows with only BIKE edited (`later.ts:41-43`, `standardText(db,
systemId, FLEET_EDITS)`). Two entries of `TABLES` with system FLEET (`seed.ts:208-226`) are therefore enough: the first import
says **«4 new tables, 17 new columns»** (was «2 new tables, 6 new columns», `tests/example-story.test.ts:35`), and the
re-import still says «1 changed column, 1 missing from source, 2 to resolve (2 high)» (`:39`), since REPAIR and VISIT are the
same in both files. FLEET's panel counts grow to 4 tables (no help text quotes them).

**The additions** (with §8's decisions as recommended):

| # | What | Rows | When (UTC, 8 December) |
| --- | --- | --- | --- |
| 1 | **REPAIR** (REPAIR_ID varchar(10) PK, SERIAL_NO varchar(20), REPORTED_ON date, REPAIRED_ON date, BACK_IN_FLEET_ON date, FAULT nvarchar(80), COST_EUR decimal(8,2)) and **VISIT** (VISIT_ID varchar(10) PK, STATION_CD varchar(6), VISIT_DATE date, VISIT_TYPE varchar(12)) in FLEET.xlsx's Sheets | 2 `TABLES` entries (source_table, source_column; the first import's counts by the engine) | 09:00, with FLEET's first import (`EXAMPLE_AT`) |
| 2 | **Station Status** (`Context`, concept Stations): station_id (PK, a copy of Station.station_id, D-H1), observed_at (PK), bikes_docked, docks_free; Station 1 → 0..* «reports on». Mappings from STATION_STATUS, approved: station_id a transformation from STATION_CD (⟦Look up STATION_ID in STATION by STATION_CD⟧, inputs STATION_STATUS.STATION_CD, STATION.STATION_CD, STATION.STATION_ID), observed_at ← TS, bikes_docked ← BIKES_DOCKED, docks_free ← DOCKS_FREE | entity, attributes, relationship, mappings | after DOCK_FEED's import (11:15), e.g. 11:46; approved 11:55 |
| 3 | **Bike Repair** (`Object`, concept Fleet): repair_id (PK), serial_number (FK, a copy of Bike.serial_number), reported_on, repaired_on, back_in_fleet_on, fault, cost; Bike 1 → 0..* «is repaired in»; seven direct copies from REPAIR, approved | the same | 09:00 (written with the model), approved 10:00 |
| 4 | **Maintenance Visit** (`Object`, concept Stations): visit_id (PK), station_id (FK, a copy of Station.station_id, D-H1), visit_date, visit_type; Station 1 → 0..* «is visited in»; from VISIT, station_id by the same look-up rule as Station Status's | the same | 09:00, approved 10:00 |
| 5 | **Fact Station Availability** (`Periodic`, «One row per station and hour, as the dock feed reported it»): station_key, snapshot_date_key (Dim Date «Snapshot date»), hour_of_day, bikes_docked and docks_free (`Semi-additive`, «Date») | star rows (entity, attributes, cube_entity, cube_measure, relationships, cube_key, cube_mapping) | after Station Status, e.g. 11:48; approved 11:58 |
| 6 | **Fact Bike Repair** (`Accumulating`, the file's grain): bike_key, reported_date_key, repaired_date_key, back_date_key (Dim Date «Reported», «Repaired», «Back in fleet»), repair_number, cost_eur, days_to_repair, days_out_of_fleet (all three `Additive`) | the same | 09:00, approved 10:00 |
| 7 | **Fact Maintenance Visit** (`Transaction`, `Factless fact`, the file's grain): station_key, visit_date_key («Visit date»), visit_number, visit_type; no measures | the same | 09:00, approved 10:00 |
| 8 | **Fact Rental Monthly** (`Transaction`, `Aggregate of` Fact Rental, «One row per start station and month»): start_station_key («Start station»), month_key («Month»), rentals, revenue, ride_minutes (`Additive`, rules over Rental), avg_price (`Calculated from` revenue and rentals, ⟦revenue / NULLIF(rentals, 0)⟧, `Non-additive`) | the same, `base_fact_entity_id`, an `attribute_input` per input | 09:00, approved 10:00 |
| 9 | **Dim Rental Flags** (`Junk`, `0 · keep`): rental_flags_key (PK), status (direct ← Rental.status), round_trip (⟦start_station_id = end_station_id⟧), ride_length (⟦'short' under 15 minutes, 'medium' to 60, 'long' above⟧ ← duration_min); Fact Rental gains rental_flags_key (FK) and its relationship and key | the same | 09:00, approved 10:00 |
| 10 | **The outrigger**: Dim Customer gains account_opened_date_key (FK) ⟦CONVERT(int, FORMAT(created_at, 'yyyyMMdd'))⟧ ← Customer.created_at; Dim Date 1 → 0..* Dim Customer «opened on», role «Account opened» at Dim Date's end (D-H11) | attribute, relationship, cube_mapping | 09:00, approved 10:00 |
| 11 | **Dim Date's unknown member on**: date_key ⟦-1⟧, date_label ⟦Not yet⟧ (D-H3); the milestone keys' rules say «-1 while the repair is open» | cube_entity's flag, cube_attribute | 09:00 |
| 12 | Ten canvases in *Learn: G InfoCube* (§4), the project's description | canvas, project_canvas, canvas_item, project | 09:00 |

**By hand, as the seed's other rows** (as slices 48 to 52): the star's tables have no command that would add anything the
rows do not hold, and the logical additions are the same shape as `ENTITIES`, `ATTRIBUTES`, `COPIES`, `MAPPINGS` and
`RELATIONSHIPS` already are. Two helpers need a time of their own (D-T1): `addExampleStar` writes every row at 09:00
(`std`, `example.ts:23`) and approves at 10:00, so the Station Availability rows need a per-key time after Station Status's,
as `ENTITY_AT` and `MAPPING_AT` do for the logical part (`seed.ts:80`, `:279-283`).

**The story test** (`tests/example-story.test.ts`) gains chapter G, checked by the app's own rules rather than by
re-reading the seed: each new fact's hints are none (`factHints`, `keys.ts:225`); each type's card role and title
(`cubeTitle`, `view.ts:126-146`); the outrigger (`outriggers`); the aggregate's base and no cycle (`aggregateIndex`); the
bus matrix's rows, columns and dots (`busMatrix`); the unknown members (`unknownValueOf`, no `unkval` or `nounk` line); no
model-check line besides the deliberate ones (§3); every addition before the sign-off and after its sources; FLEET's two
imports' lines.

**What the additions change elsewhere** (from the code; the numbers by the probe in step 2):

| Where | Before | After |
| --- | --- | --- |
| Model checks (`exampleGaps`) | Dim Date «no unknown member»; Bike.serial_number → Dim Bike.serial_number «input not covered» | Bike.serial_number's line stays; with D-H2 (a) + Rental.status → Dim Rental Flags.status and → Fact Rental.rental_flags_key; with D-H1 (b) + two «no copied key» lines |
| Model consistency | – | unchanged if every new mapping is approved and fits (F10); `unreadColumns` loses STATION_STATUS.DOCKS_FREE (Station Status reads it): only STATION.CAPACITY is left |
| `notFed` (dimensional) | the four surrogate keys, Dim Date's four attributes | + the new surrogate keys (rental_flags_key in Dim Rental Flags; none in the facts, whose keys are fed by rules) and Dim Date.date_label |
| Requirements' coverage | BR-1 1 of 1, BR-2 3 of 3, BR-3 1 of 1 | unchanged (they link logical objects only) |
| The example's document | – | ten more figures in Diagrams (it draws every project's canvas, `diagramCanvases`); its data dictionary lists the three new logical entities |
| Status bar and workspace home | 45 mappings, 2 drafts, 2 type problems | + the new logical mappings (Station Status 4, Bike Repair 7, Maintenance Visit 4), drafts and type problems unchanged |
| InfoCatalog's example entries | – | unchanged (`addExampleCatalog` names its four items) |

## 2. Q2 – Every `[CC: check]` and `[seed]` mark, and the other differences

| # | Where | The file says | The app | Change to the accepted text |
| --- | --- | --- | --- | --- |
| 1 | Story | all dated 8 December, Compare nine | True with the rows before `addExampleBaseline` (§1). | None. |
| 2 | Story, gaps | «none new; Dim Date leaves» | Dim Date's line goes; F1 and F2 may add lines. | §3, D-H1, D-H2. |
| 3 | G1 how 1 | where the item is; a Reader | On a logical entity's card menu, before `Delete from model…`, for editors while InfoCube is on (`canvas-ext.tsx:134`); a Reader of the example does not see it (F5). | «…(for those who edit the model; the example's readers see the result only)» (D-H8). |
| 4 | G1 walk 6 | «3 of 4 attributes fed from the logical model» | The card shows «3/4»; the bar's tooltip is «3 of 4 attributes fed from the logical model» (`CardNode.tsx:267-272`, `FED_COVERAGE`, `view.ts:263`). | «→ 3/4 on the card; its bar's tooltip: «3 of 4 attributes fed from the logical model».» |
| 5 | G1 rules | the duplicate name; the create runs | «Another entity is already called “{name}”. Rename one of them if they mean different things.» under the field (`create-dimension-dialog.tsx:85`, `duplicateNameWarning`); `Create dimension` stays enabled (only `pending` disables it). | The warning's words. |
| 6 | G1 rules | InfoCube off: no item | True (`on`, `canvas-ext.tsx:134`). | None. |
| 7 | G2 how 2 | the drag | A drag from a logical row to a dimensional one, or the other way (slice 15c, D-69). | «…, in either direction». |
| 8 | G2 walk 5 | `Fed from concepts`' rows | One row per **concept**, not entity: «Rental» with «11 attributes» (10 today + rental_flags_key), its tooltip «From Rental (mappings in any status)» (`feeds.tsx:111-150`). | «→ one row, the concept Rental, «11 attributes».» |
| 9 | G2 walk 6 | Rental.price feeds Fact Rental Monthly's revenue | True once revenue's rule reads Rental.price (§1, row 8). | None. |
| 10 | G2 rules | a direct copy whose types differ | The panel's note «The types differ: {a} → {b}. Use a transformation, or change one of the types.» (`mapping-panel.tsx:206-208`) and the warning dot in the feed lists; compared by the type's word (F10). | The note's words. |
| 11 | G2 rules | an input's attribute deleted | True: the mapping goes whole (`goesWhole`, `types.ts:102-104`). | None. |
| 12 | G2 rules | the document | The data dictionary's `Mapped from` for a dimensional attribute (`builders.ts:85`) and InfoCube's `Dimensional model` section's «Fed from» table (`document-section.ts:150-168`); the source-to-target prints source mappings only. | «The data dictionary and the Dimensional model section print the feeds». |
| 13 | G3 walk 3 | the sentence | «Each Bike row finds its Bike Model by model_code and takes model_name; when the code is empty or has no match, the value is “Unknown model”.» (`lookupSentence`, `mappings.ts:243-254`), word for word. | None. |
| 14 | G3 how 3 | one candidate is chosen | True (`mappings.ts:575-578`). | None. |
| 15 | G4 how 3 | «mapped» or «fed» | For a dimensional attribute: «Every input is fed.» / «Not yet: … is not fed.» (`calculation-section.tsx:37`, `:193-201`). | «fed». |
| 16 | G4 how 4, rule 2 | the warning | The panel: «It is also fed directly. Keep one way to get its value: the calculation or the feed.» (`:202-206`); the model check «Calculated and mapped»: «A calculated attribute takes its value from its inputs. Keep the calculation or the mapping, or say in the rule why both.» (`checks.ts:121-125`). | Both, each where it shows. |
| 17 | G4 rules | the document | The `Dimensional model` section prints «= {rule}» in the attribute's «Fed from» cell (`document-section.ts:163`). | «… prints «= {rule}» for it». |
| 18 | G5 walk 3 | `Used by` | One row per relationship, facts in the order they first relate (`usedBy`, `keys.ts:279-289`): Fact Rental as Start date, as End date; Fact Station Availability as Snapshot date; Fact Bike Repair as Reported, Repaired, Back in fleet; Fact Maintenance Visit as Visit date; Fact Rental Monthly as Month; each with «key …». | The list. |
| 19 | G5 rules | the card's title | The card's role: «Dimension · Outrigger»; its title «Dimension, outrigger of Dim Customer (InfoCube)» (`cubeTitle`, `roleTitle`, `view.ts:126-149`); the Cube tab: «SCD 0 · outrigger» (`tabMeta`). | ««Dimension · Outrigger»; the title «…, outrigger of {dimension}»». |
| 20 | G5 rules | the bus matrix | Facts × every dimension; an outrigger's relationship is no dot (dots are fact keys only, `bus-matrix.ts:66-72`); a dimension only an outrigger has an empty column, «unused». | «… a dimension reached only as an outrigger shows «unused»». |
| 21 | G6 walk 3 | the rules' words | §1, row 9. | [seed] filled. |
| 22 | G6 walk 5, rules | «Dimension · Junk»; the bus matrix «Junk dimension» | The card: «Dimension · Junk», title «Junk dimension (InfoCube)»; the Cube tab «SCD 0 · junk»; **the bus matrix shows no kind**, only the history («SCD 0») under the name (`bus-matrix.ts:80`). | «The card and the Cube tab» only. |
| 23 | G6 how 5 | `History` `Keep` (0) | The segment reads «0 · keep» (`sections.tsx:41-46`). | «`0 · keep`». |
| 24 | G7 rules | «Fact · Snapshot», «Periodic snapshot fact» | True (`FACT_TYPE_CHIP`, `FACT_TYPE_NAMES`, `view.ts:18-19`). | None. |
| 25 | G8 walk 5 | the rule [seed] | ⟦CONVERT(int, FORMAT(repaired_on, 'yyyyMMdd')); -1 while the repair is open⟧, and back_date_key's the same. | [seed] filled. |
| 26 | G8 rules | «Fact · Accumulating» | True. | None. |
| 27 | G9 walk 5 | «Fact · Factless» | True: a transaction adds no word, so «Fact · Factless»; title «Transaction fact, factless». | None. |
| 28 | G10 walk 4 | revenue's rule [seed] | ⟦Sum of price over the month's rentals that started at the station⟧, inputs Rental.price, start_time, start_station_id. | [seed] filled. |
| 29 | G10 rules | «Fact · Aggregate», «…, aggregate of {base}» | True; title «Transaction fact, aggregate of Fact Rental». | None. |
| 30 | G11 walk 1 | the place | F6; D-H7. | Per D-H7. |
| 31 | G11 walk 2 | the rows' order | By concept (F8): with D-H6 Fact Rental, Fact Rental Monthly, Fact Bike Repair, Fact Station Availability, Fact Maintenance Visit; the columns Dim Customer, Dim Date, Dim Rental Flags, Dim Bike, Dim Station. | The order. |
| 32 | G11 walk 3–5 | Dim Date, Dim Station, Dim Rental Flags | True; **and Dim Bike** in Fact Rental's and Fact Bike Repair's rows, «2 facts», conformed (F7). Each column says «{n} facts» and «conformed» (`bus-matrix-dialog.tsx:180-190`). | A step for Dim Bike (D-H9). |
| 33 | G11 walk 6 | the tooltip | «Fact Bike Repair uses Dim Date as Repaired: repaired_date_key» (`dotTitle`, `bus-matrix.ts:44-45`, `asRole`), word for word. | None. |
| 34 | G11 how 1 | the button | `Bus matrix`, its title «Facts × dimensions» (`BUS_MATRIX_TEXTS`). | None. |
| 35 | D-G7 | `Flag` and the dimensional panel carry a "?" | §5. | – |

**Other differences** (no mark; the app wins):

| Topic | The file | The app | Change |
| --- | --- | --- | --- |
| G7 how 4, walk 3 | `Not additive across` «Date» | A free text field (`semi_note`), shown in Measures as «≈ Semi-additive, Date» (`sections.tsx:247`). | None; the seed writes «Date». |
| G9 rules | «Factless fact off without measures» | That is the `Measures` field's hint, not a rule of the switch: «None yet. Open a numeric attribute and turn on Measure.» (`sections.tsx:254`). | «A fact without measures, not factless: `Measures` says …». |
| G10 how 1 | `Not an aggregate` by default | True (`NOT_AN_AGGREGATE`); the list offers the other facts minus any whose chain reaches this one (`baseChoices`, `aggregates.ts`). | Optional. |
| G11 rules | «Built … at that moment» | True: a snapshot when it opens (`bus-matrix-dialog.tsx:3-9`). | None. |

Checked and right as written: G1 how 2–5 (the dialog's title and sentence, `create-dimension-dialog.tsx:44`, `:77`; «Dim
{entity}», numbered; every attribute ticked with its type and «· PK»; the card to the right, selected and centred), walk 2–5
(«Not fed yet. Drag a logical attribute onto this row, or pick one below.», `feeds.tsx:101`; `Comes from the logical model`,
`Feeds facts and dimensions`); G2 how 1, 3–5, walk 2–4, rules 1–5; G3 how 1–5, walk 1–2, 4–5, rules 1–6 (`mappings.ts:53-56`,
`:260-265`, `unknown-member.ts:50`); G4 how 1–2, walk 2–5; G5 how 1–3 (`OUTRIGGER_SENTENCE`, `sections.tsx:79`; «from the
relationship», «outrigger»), rules 1–3 (`outriggers.ts`, «No fact uses it directly; it is reached through {dimension}.»,
`sections.tsx:410`); G6 how 2 (`DIM_KIND_SENTENCE`), rules 1, 3; G7 how 1, 5, walk 2–5 (`TYPE_HINTS`, `NO_HINTS`, «Not a
measure: a degenerate dimension or a descriptive value of the fact.»); G8 how 1, 5; G9 how 1, 4, rules 1, 3; G10 how 2–3, 5,
rules 1–5 (`AGGREGATE_TEXTS`, the `follows` rule); G11 how 2–4, rules 2–4.

## 3. Q3 – The Help 1, 2a, 2b and 2c texts the additions change; D-G4's consequence

Written in step 2 with the seed (`src/domain/help/topics.ts`), as in slice 52:

| Topic | Today | Proposed |
| --- | --- | --- |
| Getting around the example (A), walk «Switch to Sources» (`:197`) | «… FLEET (an Excel file) with BIKE and BIKE_MODEL …» | «… FLEET (an Excel file) with BIKE, BIKE_MODEL, REPAIR and VISIT …» |
| **Show on canvas and model checks** (A, `:252-275`) | opens *Topic: Role-playing dimensions*; «One check, on purpose: Dim Date, «no unknown member»»; click it, Dim Date centred; the project home: «The same check … and a second one since FLEET's re-import …» | D-H4 (a): opens *Topic: Unknown member*, nothing selected; «Model checks: one, on purpose: «input not covered», Dim Bike.serial_number's feed from Bike.serial_number, back in review since FLEET's re-import»; click it → its mapping selected; Show on canvas in Dim Bike's panel; the project home: the same line (and D-H2's if chosen). The problem's example «a dimension without an unknown member» stays (it is a kind of gap, not the example's). |
| Source systems and tables (B, `:335`) | «FLEET (⟦FLEET.xlsx.Sheets⟧, two)» | «… four)» |
| Re-import and changes to resolve (B) | – | unchanged (FLEET's one open change, its words) |
| The Data Vault reading (B) | – | unchanged (RENTAL, BIKE, STATION_STATUS: their columns and classifications do not change) |
| Fact type and grain (G, `:1639`, `:1658`) | «Dim Customer, Dim Bike, Dim Station twice and Dim Date twice» | «…, Dim Date twice and Dim Rental Flags: … from where to where, when, and how (the rental's flags)»; related `soon` → `g_accumulating` |
| Measures and additivity (G, `:1699`) | related `soon: "Aggregate fact"` | link `g_aggregate` |
| Role-playing dimensions (G, `:1773`, `:1790`) | «In Dim Station's and Dim Date's columns, Fact Rental has two dots» | true; adds «Fact Bike Repair has three in Dim Date's: Reported, Repaired, Back in fleet»; related → `g_busmatrix` |
| **Unknown member** (G, `:1815`, `:1831`) | «Select Dim Date. → No unknown member, and the model check … says so: every rental has dates. One of the example's deliberate gaps.» | «Select Dim Date. → On: date_key ⟦-1⟧, date_label ⟦Not yet⟧: an open repair's dates point to it (Accumulating snapshot fact).»; related → `g_lookups`; a related `a_show` stays («where a model check shows») |
| InfoCube (module, `:1855-1858`) | «five canvases, one per InfoCube topic»; «One fact, four dimensions; Dim Station and Dim Date with two dots each (two roles).» | «fifteen canvases, one per InfoCube topic»; «Five facts, five dimensions; Dim Date in every row, Dim Station in four, Dim Bike in two: conformed.» |
| A calculated attribute (C), Several inputs (D, `:1367`) | related `soon: "Lookups"` | link `g_lookups` |
| Seed: Learn: G's description (`seed.ts:322`) | «The Rental star: grain, measures, history, roles and the unknown member.» | «Five facts on the logical model: dimensions made and fed from it, lookups, the fact types, measures, history, roles, outriggers, a junk dimension, the unknown member and the bus matrix.» |
| Seed: `EXAMPLE_TWO_ROW_CANVASES.sources`' reason | «eight tables of four systems» | with D-H5 (a): «the eight tables the chapter's topics read, …» |
| Seed: the star's header comment, Dim Date's definition (`example.ts:30`) | «…; used twice, as start and end date.» | «…; used by every fact, and as an outrigger of Dim Customer.» |

**D-G4's consequence for the deliberate model check:** nothing new replaces Dim Date's. The example keeps the check it has
had since FLEET's re-import, «Approved feeds over logical attributes not yet covered: Bike.serial_number → Dim
Bike.serial_number» (§0 F4), and Show on canvas and model checks walks that one (D-H4). Its limit: no card mark, so the walk
selects it from the panel's list; step 2 checks what its click selects (`go: ref`, `checks.ts:132`).

Unchanged and still true (checked): Getting around's other steps; chapter B's other topics (BOOKING's counts, the changes,
the notes, the classifications; FLEET's panel counts are quoted nowhere); chapter C (no canvas of C changes, the new
entities are on G's canvases only); chapter D (its canvases hold none of the new objects; «Mappings 45, drafts 2» is quoted
in Statuses: **it changes** to the new total, D2 walk 4, as slice 52's numbers did); A dimension's history (SCD) (Dim Date
«0 · keep» still); the other modules' topics.

**Earlier specs that change:** `e2e/slice-48/S48-03.spec.ts:48`, `e2e/slice-50/S50-01.spec.ts:16`,
`e2e/slice-51/S51-01.spec.ts:18`, `e2e/slice-52/S52-01.spec.ts:16` (46 → 57 topics; still to come 51 → 40), slice 52's
specs and tests that read «Mappings 45» (`S52-03`, `tests/help-topics.test.ts`), `tests/example-story.test.ts:35` (FLEET's first import). `S50-03` (BOOKING's
counts) and `S49-06` (the demo's matrix, not the example's) stay.

## 4. Q4 – The ten canvases, their layout, the project's order

Cards 380 px apart (x 40, 420, 800, 1180; a second row at y 480), the rule since slice 52: one row unless a line would pass
through a card. Reasoned from the lines each canvas draws; step 2's figure test (no line through a card, every canvas)
decides:

| Topic | Id | Canvas key, name | Cards | Rows | Opens with |
| --- | --- | --- | --- | --- | --- |
| G1 | `g_createdim` | `createdim`, Topic: Create a dimension | Station 40, Dim Station 420 | one | Dim Station (`entity`) |
| G2 | `g_feeds` | `dimmaps`, Topic: Dimensional mappings | Rental 40, Fact Rental 420 | one | Fact Rental.price (`attr`) |
| G3 | `g_lookups` | `lookups`, Topic: Lookups | Bike 40, Dim Bike 420; Bike Model 40,480 | **two**: the lookups Bike Model → Dim Bike and the relationship Bike Model – Bike, with Bike's serial_number into Dim Bike: three cards all joined | the mapping into Dim Bike.model_name (`cmap`) |
| G4 | `g_calcmeasure` | `calcmeasure`, Topic: Calculated measure | Fact Rental Monthly 40 | one | Fact Rental Monthly.avg_price (`attr`) |
| G5 | `g_outriggers` | `outriggers`, Topic: Outriggers | Dim Customer 40, Dim Date 420 | one | Dim Date |
| G6 | `g_junk` | `junk`, Topic: Junk dimension | Dim Rental Flags 40, Fact Rental 420 | one (Rental left out: its feeds into both would cross a card; the panel names Rental) | Dim Rental Flags |
| G7 | `g_periodic` | `periodic`, Topic: Periodic snapshot | Station Status 40, Fact Station Availability 420, Dim Station 800; Dim Date 420,480 | **two**: the fact has three neighbours | Fact Station Availability |
| G8 | `g_accumulating` | `accumulating`, Topic: Accumulating snapshot | Bike Repair 40, Fact Bike Repair 420, Dim Bike 800; Dim Date 420,480 | **two**, the same reason | Fact Bike Repair |
| G9 | `g_factless` | `factless`, Topic: Factless fact | Maintenance Visit 40, Fact Maintenance Visit 420, Dim Station 800; Dim Date 420,480 | **two**, the same reason | Fact Maintenance Visit |
| G10 | `g_aggregate` | `aggregate`, Topic: Aggregate fact | Dim Station 40, Fact Rental 420, Dim Date 800; Fact Rental Monthly 420,480 | **two**: both dimensions are joined to both facts | Fact Rental Monthly |

- **The project's order** (D-G1): createdim, dimmaps, lookups, fact, measures, calcmeasure, scd, roles, unknown, outriggers,
  junk, periodic, accumulating, factless, aggregate (15 canvases). The bus matrix is a guide: no canvas (D-H7).
- **No figure equals another:** each set of cards is new; *Topic: Lookups* (Bike, Dim Bike, Bike Model) is *Topic: Unknown
  member* without Fact Rental. The places differ from every other: G2's Fact Rental.price is *Topic: Measures*' object on
  another canvas; G3's lookup is selected on *Topic: Lookups*, Unknown member's walk selects it on its own canvas.
- **Cards that grow** on existing canvases: Fact Rental (+ rental_flags_key) on *Fact and grain*, *Measures*, *Calculated
  attribute*, *History (SCD)*, *Role-playing dimensions*, *Unknown member*; Dim Customer (+ account_opened_date_key) on *Fact
  and grain*, *Several inputs*, *History (SCD)*; Dim Date (+ date_label) on *Role-playing dimensions*. Their lines' routes move
  by one row's height; the figure test checks them all again. Two of them are `EXAMPLE_TWO_ROW_CANVASES` already.
- `EXAMPLE_CANVASES` and `ExampleCanvas` (`ids.ts:73`) gain the ten keys; `tests/example-seed.test.ts` Learn: G's fifteen.

## 5. Q5 – The five "?" (D-G7)

| Label | Key | Topics | Where it is drawn | How |
| --- | --- | --- | --- | --- |
| `Fact type` | `factType` (exists) | `fact`, `g_periodic`, `g_accumulating` | `sections.tsx:185` | the key's `topics` extended |
| `Kind` (a dimension) | `dimKind` (new) | `g_junk` | `sections.tsx:348`, `<Field label="Kind">` | `help="dimKind"`; `Field` takes it |
| `Aggregate of` | `aggregateOf` (new) | `g_aggregate` | `sections.tsx:197`, `<Field label="Aggregate of">` | `help` |
| `Factless fact` | `factless` (new) | `g_factless` | `sections.tsx:191-195`, a `Flag` | **`Flag` has no `help`**; `HelpTerm` beside it, as Unknown member's since slice 48 (`sections.tsx:470-473`): a flex row with the flag and `<HelpTerm term="factless" label="Factless fact" />`. No change to `Flag`. |
| `How the value is carried` (InfoCube's panel) | `cubeCarried` (new) | `g_lookups`, `g_feeds` | `src/modules/infocube/app/mapping-panel.tsx:248` | the panel's `help="carried"` becomes `help="cubeCarried"`; `carried` keeps its topics and drops InfoCube's file from `where` (F9, D-H10) |

`Outrigger of` gets none (D-G7). The help test's rules hold: each key is led by a term topic (`tests/help.test.ts`); two keys
may share a label in different files (`Status` and `How the value is carried` already do, by file); `termMatches` reads the
whole label. `Kind` is also a label elsewhere, but the test reads only the places that name a key
(`tests/lib/help-labels.ts`). `readsFrom` (`Reads from the logical model` → Several inputs) is left as it is; adding
«Dimensional mappings and "fed"» after it is optional (not in D-G7).

## 6. Q6 – The bus matrix's place (D-G5)

**No link opens it today** (F6). Two ways:

- **(a) A link** (recommended): a generic arrival `?dialog={key}` naming a `TAB_DIALOGS` key (so InfoMapper never names the
  module), read by the left panel once, only while the parameter is in the address (slice 47's `arrivalInAddress` rule);
  closing the dialog (`← Back`, Esc) drops the parameter with `history.replaceState` so a reload does not open it again.
  The help's place gains a kind `{ canvas, dialog: "bus-matrix" }` (`HelpTarget`/`open` in `topics.ts`, `places.ts`: «on the
  canvas Topic: Fact and grain, with the Bus matrix open»). Cost: one effect in `left-panel.tsx`, the type and the place's
  words, a unit test, an e2e step in S53-02; about half a day, all in step 3. G11's walk 1 then reads «The bus matrix, on the
  whole screen, over Topic: Fact and grain».
- **(b) The fallback:** G11 opens *Topic: Fact and grain* with its Cube tab, walk 1 «Press `Bus matrix` in the Cube tab».
  No code beyond the place; the left panel's tab is not addressable either, so «with the Cube tab» is an instruction, not a
  state (the panel opens on its remembered tab).

## 7. Q7 – Risks, the split, the path, the full run

**The path:** full, without a migration, as slices 50 to 52: the seed, the help's record, four "?" keys and (D-H7 (a)) one
small arrival. No data model, no file format, no shared infrastructure.

**Split step 2** (recommended, D-H12): the additions are about three times slice 52's.

1. Reconnaissance (this).
2. **2a — sources and the logical model:** REPAIR and VISIT in FLEET's two imports, Station Status, Bike Repair and Maintenance
   Visit with their mappings and relationships (D-H1), chapter A's and B's texts (§3), the story and seed tests; the slice's
   unit tests and the help and example specs (S48 to S52), no full run.
3. **2b — the star:** the four facts, Dim Rental Flags, the outrigger, Dim Date's unknown member, the ten canvases, the
   project's order and description, chapter G's existing texts and D-H4's walk; `npm run example:build`; **full run**.
4. **3 — the 11 texts, the places, the "?", the bus matrix's place, the help test,** `docs/help/README.md` (57 active, 40 to
   come), S48-03, S50-01, S51-01, S52-01, the slice's specs; the click-through; the touched specs in CI.
5. **4 — closing** as the PRD says.

**The full run's parts:** `e2e/slice-53` joins part 23 (from `slice-48`; 1,556 MB at slice 52's closing). Part 2
(`slice-02a`) ran 1,670 to 1,744 MB in its last five runs; it reads no example and no help, so this slice does not grow it,
but its next run above 1,700 MB cuts it (heap rule, on its own `chore/` branch, reported).

**Risks:**

- R1: the times (D-T1): Station Availability after Station Status, Station Status after DOCK_FEED's import, every approval
  before 12:00; the story test checks them.
- R2: new model-check lines (F1, F2): the specs that read the example's project homes count none today (`S49-04` reads the
  sections' order); D-H1 and D-H2 decide which stay.
- R3: cards that grow (§4) move lines on six existing canvases; the figure test fails a crossing; step 2b's screens show them
  before and after.
- R4: the example's document grows by ten figures and three entities; its specs count no pages (as in slice 52).
- R5: `Fed from concepts` counts, the status bar's totals and the bus matrix's order follow the seed; the help's numbers are
  read from the built seed in step 2b, never typed from this table.
- R6: the bus matrix's arrival (D-H7 (a)) is the only code outside the help and the seed; a fallback exists.

## 8. Decisions for Łukasz

**Business:**

- **D-H1** Station Status's and Maintenance Visit's key (F1): (a) each holds **station_id, a copy of Station.station_id**
  (Station Status: part of its primary key with observed_at; Maintenance Visit: a foreign key), fed by a transformation from
  STATION_CD ⟦Look up STATION_ID in STATION by STATION_CD⟧, so no model check fires (recommended; the file's station_code
  copy is dropped, or kept beside it as a business key's copy); (b) as the file says, and two lines «Relationships without a
  copied key» become deliberate gaps, named on Periodic snapshot fact and Factless fact.
- **D-H2** Dim Rental Flags.status reads Rental.status, in review since 9 December (F2): (a) keep it; «Approved feeds over
  logical attributes not yet covered» names Dim Rental Flags.status (and Fact Rental.rental_flags_key), a deliberate gap
  Junk dimension's walk names: «approved, but Rental.status went back to review with Alex's rule on 9 December» (recommended:
  the chain from the source to the star, in the example's own story); (b) another flag in its place (e.g. a weekend flag from
  start_time), no new gap.
- **D-H3** Dim Date's «Not yet» (F3): (a) a new attribute **date_label** (String, «The date as reports print it, e.g. 8 Dec
  2026»), not fed (the calendar is generated), its unknown value ⟦Not yet⟧ (recommended); (b) date_key ⟦-1⟧ only, and the
  texts say «-1» without «Not yet».
- **D-H4** What replaces Dim Date as the deliberate check (F4): (a) Show on canvas and model checks opens *Topic: Unknown
  member* and walks «Approved feeds over logical attributes not yet covered: Bike.serial_number → Dim Bike.serial_number»,
  which the example has had since FLEET's re-import (recommended; no card mark, so its click is from the panel's list); (b)
  with D-H2 (a), walk Dim Rental Flags.status's on *Topic: Junk dimension*; (c) say there is no check on that canvas.
- **D-H5** *Topic: Source systems* (F: FLEET's two new tables): (a) leave its eight cards; its reason names «the eight
  tables the chapter's topics read» (recommended: the figure stays readable; the Sources tab lists all ten); (b) add REPAIR
  and VISIT (a third row, or rows of five).
- **D-H6** The new entities' concepts (F8): Station Status, Maintenance Visit, Fact Station Availability and Fact Maintenance
  Visit **Stations**; Bike Repair and Fact Bike Repair **Fleet**; Fact Rental Monthly and Dim Rental Flags **Rental**
  (recommended); the bus matrix's rows and G11's walk 2 follow (§2 row 31).
- **D-H7** The bus matrix's place (D-G5, §6): (a) a link that opens it over *Topic: Fact and grain* (recommended, about half
  a day in step 3); (b) the fallback.
- **D-H8** Create a dimension from an entity (F5): how step 1 adds «(for those who edit the model; the example's readers see
  only the result)»; the walk-through stays as it is (recommended).
- **D-H9** The bus matrix's walk adds Dim Bike's column («Fact Rental and Fact Bike Repair: conformed»), and S53-03 reads
  «Dim Date, Dim Station and Dim Bike conformed» (recommended).
- **D-H10** InfoCube's `How the value is carried` gets its own "?" (Lookups, then Dimensional mappings and "fed"); the logical
  panel's keeps Direct copy, then Transformation (recommended, F9).
- **D-H11** The outrigger's relationship carries the role «Account opened» at Dim Date's end, as G5's own mistake «an
  outrigger without a role» asks (recommended); or the label «opened on» only.
- **D-H12** Step 2 in two (2a sources and the logical model, 2b the star), one full run after 2b (recommended); or one step.

**Technical (Claude's):**

- **D-T1** The additions as rows of `addExampleModel` and `addExampleStar`, before the baseline; the star gets a per-key time
  (`STAR_AT`, as `ENTITY_AT`) for Fact Station Availability after Station Status (§1), approvals before 12:00; checked by the
  story test.
- **D-T2** Types (F10): REPAIR_ID and VISIT_ID varchar(10) (so repair_number and visit_number are direct String copies),
  REPAIR.SERIAL_NO varchar(20); every direct dimensional copy between attributes of one type word.
- **D-T3** The canvas keys `createdim`, `dimmaps`, `lookups`, `calcmeasure`, `outriggers`, `junk`, `periodic`,
  `accumulating`, `factless`, `aggregate` (none of them taken: `calc`, `inputs`, `measures` are), topic ids `g_createdim`,
  `g_feeds`, `g_lookups`, `g_calcmeasure`, `g_outriggers`, `g_junk`, `g_periodic`, `g_accumulating`, `g_factless`,
  `g_aggregate`, `g_busmatrix`, and §4's layouts, the two-row ones named in `EXAMPLE_TWO_ROW_CANVASES` with their reasons.
- **D-T4** The "?" keys of §5 (`dimKind`, `aggregateOf`, `factless`, `cubeCarried`; `factType` extended); `factless` drawn by
  `HelpTerm` beside the flag.
- **D-T5** The help test's counts: 57 topics (10 guides, 41 terms, 6 modules), 41 figures on 43 canvases, 40 still to come
  (`Help [4-5]`), chapter G out of `HELP_SOON`, the first greyed still chapter E's «Kinds of requirements», «Help 4».
- **D-T6** With D-H7 (a): the arrival `?dialog={TAB_DIALOGS key}` (§6), its place kind and words, a unit test and S53-02's step.
- **D-T7** Full runs after step 2b and at the closing; none after 2a or 3 (their specs in CI by the single-file check).

## 9. Łukasz's decisions (12 December 2026)

Step 1 accepted. **D-H1 to D-H12 as recommended:** D-H1 (a) Station Status and Maintenance Visit hold station_id, a copy of
Station.station_id, fed by a look-up rule from STATION_CD; D-H2 (a) Dim Rental Flags.status reads Rental.status, a
deliberate gap named on Junk dimension; D-H3 (a) Dim Date.date_label with ⟦Not yet⟧; D-H4 (a) Show on canvas and model
checks walks Bike.serial_number → Dim Bike.serial_number on *Topic: Unknown member*; D-H5 (a) *Topic: Source systems* keeps
its eight cards; D-H6 the concepts as written; D-H7 (a) a link opens the bus matrix; D-H8; D-H9; D-H10; D-H11 the role
«Account opened»; D-H12 step 2 in two (2a, 2b). **D-T1 to D-T7** are Claude's technical decisions, quoted for Łukasz's
approval at the closing.

## 10. Step 2a (12 December 2026): the sources and the logical model for chapter G

**The builder** (`src/data/example/seed.ts`, `ids.ts`), every row before the sign-off:

| What | In the seed |
| --- | --- |
| REPAIR, VISIT (D-G6, D-T2) | Two `TABLES` entries of FLEET (FLEET.xlsx, Sheets; 2,140 and 3,650 rows), columns as §1; FLEET's first import «4 new tables, 17 new columns» by the engine; the re-import of 9 December unchanged («1 changed column, 1 missing from source, 2 to resolve (2 high)») |
| Station Status | `context`, concept Stations, at `EXAMPLE_MODEL_AT.stationStatus` (11:46 UTC, after DOCK_FEED's 11:15); station_id (PK FK, copy of Station.station_id), observed_at (PK, datetime from TS), bikes_docked, docks_free; Station «reports on» it; approved 11:55 |
| Bike Repair | `object`, concept Fleet, 09:00; repair_id (PK, string(10)), serial_number (FK, copy of Bike.serial_number, string(20)), reported_on, repaired_on, back_in_fleet_on, fault, cost (decimal(8,2)); Bike «is repaired in» it; approved 10:00 |
| Maintenance Visit | `object`, concept Stations, 09:00; visit_id (PK), station_id (FK, copy), visit_date, visit_type; Station «is visited in» it; approved 10:00 |
| Mappings (D-H1) | 15, by Alex, approved by Sam; Station Status's and Maintenance Visit's station_id by ⟦Look up STATION_ID in STATION by STATION_CD⟧ (`STATION_LOOKUP_RULE`; inputs the table's STATION_CD, STATION.STATION_CD, STATION.STATION_ID), the other 13 direct copies; every type check passes |

No canvas changes in 2a: the new entities are on the canvases of step 2b.

**The gaps now** (`exampleGaps`): model checks unchanged (Dim Date's and Bike.serial_number's; D-H1's key copies raise no
«Relationships without a copied key»); Model consistency unchanged; `notApproved` and `notFed` unchanged; `unreadColumns`
STATION.CAPACITY only (DOCKS_FREE is read by Station Status). **Compare with Stage 1 sign-off: 9 changes** (the seed test).

**Texts changed** (`src/domain/help/topics.ts`):

| Topic | Was | Now | Why |
| --- | --- | --- | --- |
| Getting around the example, walk «Look at the object browser's Model tab» | «… with their seven entities» | «… with their ten entities» | three new logical entities |
| Getting around the example, walk «Switch to Sources» | «FLEET (an Excel file) with BIKE and BIKE_MODEL» | «… with BIKE, BIKE_MODEL, REPAIR and VISIT» | FLEET's new sheets |
| Source systems and tables, walk «Look at the Sources tab» | «FLEET (⟦FLEET.xlsx.Sheets⟧, two)» | «… four)» | the same |
| Statuses, walk «Read the status bar» | «Mappings 45, drafts 2» | «Mappings 60, drafts 2» | 15 new mappings (the status bar counts the whole model) |

**Tests:** `tests/example-story.test.ts` gains «the example's sources and logical entities for chapter G (slice 53)» (REPAIR
and VISIT and their columns, nothing of them missing or to resolve after the re-import; the three entities' stereotypes,
concepts and attributes; the key copies and the relationships' sentences; the 15 mappings approved, the two look-up rules,
every column of REPAIR, VISIT and STATION_STATUS read; the times) and FLEET's first import's line;
`tests/example-seed.test.ts` (10 tables, 10 logical entities, the unread columns), `tests/example-store.test.ts` (15
entities), `tests/help-topics.test.ts` («Mappings 60»); `e2e/slice-51/S51-04` (Fleet 3, Stations 5), `e2e/slice-52/S52-03`
(«Mappings 60, drafts 2»). `docs/help/README.md`: the story and the gaps.

**Runs (step 2a):** lint, `npm run typecheck` and `npm test` (3,143 passed, 18 skipped) pass. The touched and the help and
example specs, every spec of `e2e/slice-48`, `slice-50`, `slice-51` and `slice-52` (19 files), in CI
([48960693378](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48960693378), one round): **52 passed, 1
skipped, 0 failed.** No full run (D-T7). Draft PR [#155](https://github.com/LukaszWolski-DA/infomapper-app/pull/155): CI's
`check`, `migrations` and `smoke` pass.

## 11. Step 2a accepted; step 2b (12 December 2026): the star

Step 2a accepted by Łukasz (12 December 2026).

**The builder** (`src/modules/infocube/data/example.ts`, `src/data/example/seed.ts`, `ids.ts`), every row before the sign-off:

| What | In the seed |
| --- | --- |
| Fact Station Availability | `periodic`, Stations, «One row per station and hour, as the dock feed reported it»; station_key, snapshot_date_key (Dim Date «Snapshot date»), hour_of_day, bikes_docked and docks_free (`Semi-additive`, «Date»); fed from Station Status; written at 11:48 UTC (`EXAMPLE_MODEL_AT.availability`, after Station Status), approved 11:58 (`STAR_AT`, D-T1) |
| Fact Bike Repair | `accumulating`, Fleet; bike_key (Dim Bike), reported_date_key, repaired_date_key, back_date_key (Dim Date «Reported», «Repaired», «Back in fleet»), repair_number, cost_eur, days_to_repair, days_out_of_fleet (`Additive`); the milestone keys' rules end «-1 while the repair is open» / «-1 until the bike is back in the fleet» |
| Fact Maintenance Visit | `transaction`, `Factless fact`, Stations; station_key, visit_date_key («Visit date»), visit_number, visit_type; no measures |
| Fact Rental Monthly | `transaction`, `Aggregate of` Fact Rental, Rental; start_station_key («Start station»), month_key («Month»), rentals, revenue, ride_minutes (`Additive`, rules over Rental), avg_price (`Calculated from` revenue and rentals, ⟦revenue / NULLIF(rentals, 0)⟧, `Non-additive`) |
| Dim Rental Flags | `junk`, `0 · keep`, Rental; rental_flags_key, status (direct ← Rental.status, D-H2), round_trip, ride_length; Fact Rental gains rental_flags_key (after bike_key) with its relationship and key |
| The outrigger | Dim Date 1 → 0..* Dim Customer «opened on», role «Account opened» at Dim Date's end (D-H11); Dim Customer.account_opened_date_key ⟦CONVERT(int, FORMAT(created_at, 'yyyyMMdd'))⟧ |
| Dim Date | its unknown member on; date_key ⟦-1⟧, date_label ⟦Not yet⟧ (new attribute, D-H3); its definition «… used by every fact, and as an outrigger of Dim Customer.» |
| Ten canvases (D-T3) | in Learn: G in D-G1's order (Create a dimension, Dimensional mappings, Lookups, Fact and grain, Measures, Calculated measure, History (SCD), Role-playing dimensions, Unknown member, Outriggers, Junk dimension, Periodic snapshot, Accumulating snapshot, Factless fact, Aggregate fact), §4's layouts; Topic: Lookups, Periodic snapshot, Accumulating snapshot, Factless fact and Aggregate fact in `EXAMPLE_TWO_ROW_CANVASES` with their reasons; Learn: G's description «Five facts on the logical model: …» |

27 new dimensional mappings (46 in all), all approved by Sam. The model's order is by creation, so Fact Station Availability
(written last) is the last fact everywhere: in the Cube tab, in Dim Date's `Used by` and in the bus matrix.

**The figure test** (`tests/help-figures.test.ts`): **no line through a card on any of the 43 canvases**; each term topic's
figure is its canvas.

**The bus matrix as a reader sees it** (the demo server, `.data/screens/s53-step2b/after/bus-matrix.png`): rows Fact Rental
(«One row per rental»), Fact Rental Monthly, Fact Bike Repair, Fact Maintenance Visit, Fact Station Availability, each with
its grain; columns Dim Customer (SCD 2, 1 fact), Dim Date (SCD 0, 5 facts, conformed), Dim Rental Flags (SCD 0, 1 fact), Dim
Bike (SCD 1, 2 facts, conformed), Dim Station (SCD 1, 4 facts, conformed); Fact Rental two dots in Dim Date's and Dim Station's
columns, Fact Bike Repair three in Dim Date's; every dot filled (a key carries it).

**The gaps now** (`exampleGaps`):

| Where | Before 2b | After |
| --- | --- | --- |
| Model checks | «Dimensions without an unknown member: Dim Date»; Bike.serial_number → Dim Bike.serial_number «not yet covered» | Dim Date's gone; Bike.serial_number's stays; + Rental.status → Dim Rental Flags.status and Rental.status + … → Fact Rental.rental_flags_key, «not yet covered» (D-H2) |
| Model consistency | Learn: G: Bike.purchase_date, BIKE.SERIAL_NO | + the two Drafts' «Type conflicts» in Learn: G (it shows Station since Topic: Create a dimension) |
| `notFed` | 7 | + Dim Date.date_label, Dim Rental Flags.rental_flags_key |
| Requirements, `notApproved`, `unreadColumns` | – | unchanged |

**Texts changed** (`src/domain/help/topics.ts`):

| Topic | Was | Now | Why |
| --- | --- | --- | --- |
| Show on canvas and model checks: its place | the canvas Topic: Role-playing dimensions | the canvas Topic: Unknown member | D-H4: Dim Date's check is gone |
| …, walk «Read Model checks» | «One check, on purpose: Dim Date, «no unknown member».» | «Two, on purpose, both «input not covered»: Bike.serial_number → Dim Bike.serial_number, and the feed of Fact Rental.rental_flags_key, which reads Rental.status.» | the canvas holds Dim Bike and Fact Rental (screen) |
| …, walk «Click it» / «Press Show on canvas» | Dim Date selected and centred; Show on canvas in Dim Date's panel | «Click Bike.serial_number → Dim Bike.serial_number.» → its dimensional mapping selected and shown, with why it covers nothing yet; Show on canvas in its panel | the check selects the mapping (`go: ref`, `checks.ts:115`) |
| …, walk «Open the project home of Learn: G» | Dim Date's line and Bike.serial_number's | one group, «Approved feeds over logical attributes not yet covered», Bike.serial_number's feed and the two over Rental.status | D-H2 |
| …, related `unknown` | «the example's unknown member check» | «the row a missing key finds» | no unknown member check any more |
| Fact type and grain, walk «Read Dimensions» | «Dim Customer, Dim Bike, Dim Station twice and Dim Date twice: … from where to where, and when.» | «…, Dim Date twice and Dim Rental Flags: … from where to where, when, and how it went (its flags).» | D-G3 |
| Unknown member, walk «Select Dim Date» | «No unknown member, and the model check … says so: every rental has dates. One of the example's deliberate gaps.» | «On: date_key ⟦-1⟧, date_label ⟦Not yet⟧. A repair still in the workshop has no repaired date yet: its row points to this one (Accumulating snapshot fact).» | D-G4, D-H3 |
| InfoCube, walk 1 | «… five canvases, one per InfoCube topic.» | «… fifteen canvases …» | ten new canvases |
| InfoCube, walk «Open Topic: Fact and grain and the Cube tab» | «Fact Rental with Dim Customer, Dim Bike, Dim Station and Dim Date.» | «Five facts, Fact Rental with its aggregate, a periodic, an accumulating and a factless one, and five dimensions.» | the star |
| InfoCube, walk «Open the Bus matrix» | «One fact, four dimensions; Dim Station and Dim Date with two dots each (two roles).» | «Five facts, five dimensions; Dim Date in every row, Dim Station in four, Dim Bike in two: conformed. Dim Customer and Dim Rental Flags serve Fact Rental only.» | the matrix as a reader sees it |

Unchanged and still true (checked on the screens): Measures and additivity, A dimension's history (SCD), Role-playing
dimensions (Fact Rental's two dots per role), Getting around, chapters B, C and D. The related links to chapter G's topics
come with step 3.

**Tests:** `tests/example-story.test.ts` gains «the example's star for chapter G (slice 53)» (every fact's grain and no hint,
the cards' roles and titles, the outrigger and the aggregate, Dim Date's users, the bus matrix's rows, columns and dot titles,
the measures, the unknown member, the times and approvals); `tests/example-seed.test.ts` (the star of 10, Learn: G's fifteen
canvases, the two-row canvases and their rows, the gaps), `tests/example-store.test.ts` (20 entities, 10 InfoCube rows),
`tests/help-figures.test.ts` (43 canvases), `tests/help-topics.test.ts` (Show on canvas's place); `e2e/slice-48/S48-03`
and `FH-02` (Show on canvas's place and its «input not covered»). `docs/help/README.md`: the star's story, the two-row
canvases, the gaps.

**Runs (step 2b):** lint, `npm run typecheck` and `npm test` (3,150 passed, 18 skipped) pass. **Full run**
[48964168737](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48964168737) on `432987b` (contains `dev`'s
head `df8568c`), 10:37 to 10:56 UTC: **1,225 passed, 0 failed, 0 flaky, 17 skipped, no expected failures; all 23 parts
ran.** Its parts (minutes, server heap peak in MB): 1: 11.9, 1,447 · 2: 11.8, 1,320 · 3: 4.8, 1,257 · 4: 6.4, 1,511 · 5: 4.5,
1,037 · 6: 6.9, 1,326 · 7: 5.6, **1,632** · 8: 3.6, 900 · 9: 5.8, 1,542 · 10: 2.6, 1,016 · 11: 8.3, 1,350 · 12: 6.0, 1,155 ·
13: 6.6, 1,252 · 14: 3.5, 1,208 · 15: 3.3, 1,262 · 16: 5.7, 1,367 · 17: 7.0, 1,295 · 18: 1.9, 833 · 19: 8.1, 1,137 · 20: 5.1,
1,161 · 21: 3.2, 1,016 · 22: 3.4, 904 · 23: 6.2, 1,477. No part above 1,700 MB: no cut (part 2, at 1,729 in slice 52's
closing run, is at 1,320).

**Screens** (the demo server on 127.0.0.1:3001, a reader of the example, 1,440 × 900; `.data/screens/s53-step2b/before/` and
`after/`, git-ignored): the seven canvases whose cards grew (Fact and grain, Measures, Calculated attribute, History (SCD),
Role-playing dimensions, Unknown member, Several inputs) and Learn: G's home before and after, the ten new canvases, the
Cube tab and the bus matrix.

## 12. Step 2b accepted; step 3 (12 December 2026): the topics, the places, the "?", the bus matrix's link

Step 2b accepted by Łukasz (12 December 2026), with the entities' creation order (Fact Station Availability last) and
Learn: G's two «Type conflicts» lines as they are.

**The topics** (`src/domain/help/topics.ts`): chapter G in D-G1's order: InfoCube (the module, moved to the chapter's
head), Create a dimension from an entity (`g_createdim`), Dimensional mappings and "fed" (`g_feeds`), Lookups
(`g_lookups`), Fact type and grain, Measures and additivity, A calculated measure (`g_calcmeasure`), A dimension's history
(SCD), Role-playing dimensions, Unknown member, Outriggers (`g_outriggers`), Junk dimension (`g_junk`), Periodic snapshot
fact (`g_periodic`), Accumulating snapshot fact (`g_accumulating`), Factless fact (`g_factless`), Aggregate fact
(`g_aggregate`), The bus matrix (`g_busmatrix`, a guide). Each term opens its canvas of Learn: G with its object selected
(§4). Chapter G left `HELP_SOON`: 57 topics (10 guides, 41 terms, 6 modules), 40 still to come, the first greyed chapter E's
«Kinds of requirements», «Help 4». The `soon:` links became topics: Fact type and grain → Accumulating snapshot fact,
Measures and additivity → Aggregate fact, Role-playing dimensions → The bus matrix, Unknown member and Several inputs →
Lookups; InfoCube's module relates to The bus matrix.

**Changes to the accepted texts beyond §2** (the app wins; the click-through below):

| Topic | The file | Now | Why |
| --- | --- | --- | --- |
| G1, G2 lead | marks in the lead (`Create dimension from this…`, «{n} of {m} …») | plain text | a lead is plain text (the "?" popover's), as slice 52 |
| G1 how 1 | «open the header's menu» | «open its menu … offered to those who edit the model while InfoCube is on (a reader of the example sees only the result)» | D-H8; the item is the card menu's, editors only |
| G1 walk 3 | «Not fed yet…» | the hint whole | the app's words |
| G2 rules | «`Direct copy` or `Lookup` with more than one input: refused» | two rows: a second input added to a direct copy or a lookup makes it a transformation («It reads … too, so it is a transformation now. Describe the rule.»); choosing `Direct copy` or `Lookup` with more than one input is refused, each with its message | `addCubeMappingInput` turns it into a transformation; `updateCubeMapping` refuses (`mappings.ts:483`, `:563-564`) |
| G2 walk 6 | «Fact Rental.price, and, since Help 3, Fact Rental Monthly's revenue» | «Fact Rental Monthly.revenue, by a rule (ƒ), and Fact Rental.price» | the panel's order and its ƒ |
| G3 walk 4 | «Click Dim Bike.bike_type» | «Click the line into Dim Bike.bike_type» | a row's click selects the attribute; the relationship and `When no match` are the mapping's |
| G4 how 3–4, rules | «mapped», one warning | «fed»; the panel's warning and the model check, each in its words | §2 rows 15–16 |
| G5 how 2 | the relationship | «… with a role (Account opened)» | D-H11 |
| G5 walk 2, 3 | the list [CC] | «the card's role reads «Dimension · Outrigger»»; `Used by` in the model's order, Fact Station Availability last | the screen; the model's order by creation (step 2b) |
| G5 walk 5 | «Fed from Customer.created_at by a rule» | «`Comes from the logical model`: Customer.created_at, by a rule» | the panel's words |
| G6 walk 4 (new) | – | «Read Model checks … Two «input not covered», on purpose: … read Rental.status, which went back to review with Alex's rule of 9 December …» | D-H2's deliberate gap, named on its topic |
| G6 rules | «The card and the bus matrix: «Junk dimension»» | «The card and the Cube tab»: «Dimension · Junk», title «Junk dimension», the Cube tab's «junk» | the bus matrix shows no kind (§2 row 22) |
| G8 how 4 | «(D-G4)» | without the decision's name | a help text names no decision |
| G8 walk 5 | «Click repaired_date_key's rule» | «Click the line into repaired_date_key» and the rule as the seed writes it | the rule is the mapping's |
| G9 rules | «`Factless fact` off without measures» | «A fact without measures, not factless: `Measures` says …» | the hint is the field's (§2) |
| G11 | rules in a table | folded into «Good to know» and how 4 («No facts or dimensions yet.») | a guide has no rules (the help's form) |
| G11 walk 1–2 | «Five facts: Fact Rental, Fact Station Availability, Fact Bike Repair, Fact Maintenance Visit, Fact Rental Monthly» | «… Fact Rental, Fact Rental Monthly, Fact Bike Repair, Fact Maintenance Visit, Fact Station Availability», over Topic: Fact and grain | by concept, then the model's order (§2 row 31, step 2b) |
| G11 walk 5 (new), 8 (new) | – | Dim Bike's column (D-H9); «Press `← Back`» | D-H9; the way back |
| Related topics | the file's | each with a reason, by id | the help's form |

**The "?"** (`src/domain/help/terms.ts`, D-G7, D-H10, D-T4):

| Label | Key | Topics | Drawn |
| --- | --- | --- | --- |
| `Fact type` | `factType` | Fact type and grain, Periodic snapshot fact, Accumulating snapshot fact | a fact's panel, `Field`'s `help` (existing) |
| `Factless fact` | `factless` (new) | Factless fact | `HelpTerm` beside the flag, as Unknown member's (`FACTLESS_LABEL`, `sections.tsx`) |
| `Aggregate of` | `aggregateOf` (new) | Aggregate fact | `Field`'s `help` |
| `Kind` (a dimension) | `dimKind` (new) | Junk dimension | `Field`'s `help` |
| `How the value is carried` (InfoCube) | `cubeCarried` (new) | Lookups, Dimensional mappings and "fed" | the dimensional mapping panel's `Field`; `carried` keeps the logical panel only |

**The bus matrix's link** (D-H7, D-T6): `src/ui/tab-dialog-arrival.ts` (`dialogArrival`, `withoutDialog`, unit test) read
once by the left panel when it mounts (`left-panel.tsx`): `?dialog={key}` opens a dialog a tab of this page offers (a
`TAB_DIALOGS` key among the tabs' actions; InfoMapper never names the module), a frame later; the parameter leaves the
address at once (`history.replaceState`), so a reload or Back does not open it again. **A bad link** (an unknown key, an
empty one, or InfoCube off so no tab offers it) opens nothing and the parameter is dropped as well. The place:
`HelpOpen`'s `dialog`, «on the canvas Topic: Fact and grain, with the Bus matrix open» (`places.ts`).

**Tests:** `tests/help-topics.test.ts` (57 topics, 10, 41, 6; chapter G's order; 40 still to come, `Help [4-5]`; the
places and their words; the bus matrix's href; chapter G's words), `tests/help.test.ts` (the four new keys, the
`cubeCarried` label), `tests/help-figures.test.ts` (41 figures), `src/ui/tab-dialog-arrival.test.ts`; `e2e/slice-48/S48-01`
(the new keys at their places; Several inputs shows `cubeCarried`), `S48-03`, `e2e/slice-50/S50-01`, `e2e/slice-51/S51-01`,
`e2e/slice-52/S52-01` (counts); slice 53's `S53-01` (the topics, their order and form), `S53-02` (each place, the bus matrix
over Topic: Fact and grain, a bad link, a reload), `S53-03` (the matrix, the types, the five "?", nothing written),
`S53-04` (Compare's nine, Show on canvas's checks, Learn: G's model checks). The seed's Dim Station definition («used by
four facts, by Fact Rental twice, as start and as end»), rebuilt. `docs/help/README.md`: 57 active, 40 to come, chapter
G's note.

**Click-through** (the demo server on 127.0.0.1:3001, a reader of the example, 1,440 × 900; each step's place by its
arrival; `.data/screens/s53-step3/walk/`): every walk-through step of the eleven topics and of Show on canvas and model
checks shows the topic's words: Dim Station's 3/4 and «Not fed yet …» on station_key, Station.station_name feeding Dim
Station.station_name; Rental.price `Approved` into Fact Rental.price, start_date_key's and customer_key's rules, `Fed from
concepts` «Rental · 11 attributes», Rental.price feeding Fact Rental Monthly.revenue (ƒ) and Fact Rental.price; the lookup's
sentence word for word, bike_type's «Unknown», Dim Bike's unknown member; avg_price «Every input is fed.», revenue and
rentals ƒ `Approved`; Dim Date «Dimension · Outrigger», `Outrigger of` Dim Customer «from the relationship», its eight `Used
by` rows, Dim Customer's `Outriggers`, account_opened_date_key from Customer.created_at; Dim Rental Flags «Dimension · Junk»,
its three feeds, the two «input not covered» checks on its canvas, Fact Rental's `Dimensions` with Dim Rental Flags; Fact
Station Availability `Periodic snapshot`, bikes_docked «Σ~ Semi-additive, Date», hour_of_day «Not a measure: …», «Nothing to
check …», Station Status `Context` from STATION_STATUS; Fact Bike Repair `Accumulating snapshot`, Dim Date as Reported,
Repaired, Back in fleet, repaired_date_key's rule «…; -1 while the repair is open»; Fact Maintenance Visit «It records …»,
«None: a factless fact. Count its rows.»; Fact Rental Monthly «It summarises Fact Rental at a coarser grain …», Dim Station
as Start station and Dim Date as Month, revenue's three inputs, Fact Rental's `Aggregated by`; the bus matrix opened by the
link (rows and columns as step 2b, Fact Bike Repair's dots' titles), `← Back` to the canvas, no dialog after a reload,
nothing on `?dialog=nothing`; Show on canvas's two checks and the click selecting the mapping into Dim Bike.serial_number;
each of the five "?" opening its topics. Two fixes from it: G2 walk 6's order, Dim Station's definition.

**Runs (step 3):** lint, `npm run typecheck` and `npm test` (3,153 passed, 18 skipped) pass. The specs of slices 48 and 50
to 53 (23 files) in CI ([48969576871](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48969576871), one
round, on `91eeebb`): 54 passed, 1 skipped, **3 failed**: S48-01's three people, the spec's own order (it opens the last
place's Unknown member "?", and the new Lookups place had been put last); fixed by keeping Unknown member's place last
(`fbeb266`). S48-01 alone, three rounds side by side
([48970930812](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48970930812)): **6 passed in each round.**
No full run (D-T7): the closing has one.

## 13. Step 3 accepted; step 4, the closing (12 December 2026)

Step 3 accepted by Łukasz (12 December 2026), with the text changes of §12 as listed.

**S48-01's order** (Claude's technical decision, Łukasz's instruction): the spec opens Unknown member's "?" at its own place,
found by its topic (`helpPlace(helpTopic("unknown"))`), not at whichever place came last; the places are in the chapters'
order again, Lookups before Fact type and grain as D-G1 puts it (`9aeb8e2`). Alone, three rounds side by side
([48971531349](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48971531349)): **6 passed in each round.**

**ui:check** (`npm run ui:check -- --label s53-closing --only help-g-,example-g- --widths 1280,1440,1920 --themes
light,dark`; `scripts/ui-check.ts` gains chapter G's eleven topics on the help page and their eleven places in the
example, the bus matrix by its link): 132 views, **0 overlaps, 0 text out of its control, 0 words run together, 0 controls
past the edge, 0 cut text, 0 texts under 12 px**; targets under 24 px: 2 in each example place (the left panel's «Only what
this project uses» and «Only on this canvas» check boxes, 13 px) and 5 in the bus matrix (its dots), **all spaced** (0 not
spaced), existing controls.

**The full runs** (the closing):

- [48974105108](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48974105108) on `0d7dd83` (contains `dev`'s
  head `df8568c`): 1,226 passed, **4 failed**, 0 flaky, 17 skipped. The four were step 3's: S19-01, S19-02 and S19-06 (as
  Kasia and as Piotr) read two buttons named «Factless fact» in `field-cube-factless`, the toggle and the new "?" («Help:
  Factless fact»), and S19-06 found the "?" not disabled. **Fixed in the app** (`5a86094`): the toggle's group holds the
  toggle alone and the "?" stands beside it, as Unknown member's does since slice 48; no spec changed. S19-01, S19-02,
  S19-06, S53-03 and S48-01, three rounds side by side
  ([48976706613](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48976706613)): **14 passed in each round.**
- [48976716887](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48976716887) on `5a86094` (contains
  `dev`'s head), 12:55 to 13:12 UTC, 16 min 46 s: **1,230 passed, 0 failed, 0 flaky, 17 skipped, no expected failures;
  all 23 parts ran.** Its parts (minutes, server heap peak in MB): 1: 9.9, 1,499 · 2: 9.3, **1,701** · 3: 5.9, 1,247 · 4:
  6.5, 1,343 · 5: 3.2, 833 · 6: 5.5, 1,456 · 7: 5.7, 1,564 · 8: 2.5, 922 · 9: 6.8, 1,414 · 10: 2.6, 1,063 · 11: 8.2, 1,178
  · 12: 4.3, 1,351 · 13: 4.7, 1,368 · 14: 3.6, 1,124 · 15: 3.3, 1,297 · 16: 4.1, 1,613 · 17: 9.4, 1,389 · 18: 2.6, 805 ·
  19: 8.0, 1,232 · 20: 6.1, 1,341 · 21: 3.3, 934 · 22: 3.3, 929 · 23: 8.3, 1,513. Part 2 is 1 MB above 1,700, but the full
  run before it (48974105108) had it at 1,484: not two runs in a row, so no cut (heap rule); the next run above 1,700
  cuts it.

Lint, `npm run typecheck` and `npm test` (3,153 passed, 18 skipped) pass on the same code.

**Docs:** `CLAUDE.md` (slice 53's line; the example's `STAR_AT` and InfoCube's checks in the story test; a help place that
opens a tab dialog; twelve two-row canvases for their lines); `docs/help/README.md` (57 active, 40 to come, chapter G's
story and note, step 3). **The notes for `docs/decisions.md` below are not committed there**: Łukasz approves them word by
word first.

### The notes for `docs/decisions.md` (for Łukasz's approval)

**Under D-100:**

> Note (slice 53, Help 3; Łukasz's decisions D-G1 to D-G7 and D-H1 to D-H12 of 12 December 2026): chapter G's 11 topics
> are active (57 in all; 40 still to come, the first greyed chapter E's «Help 4»), in the chapter's order with the module
> first and Help 1's five slotted in: InfoCube, Create a dimension from an entity, Dimensional mappings and "fed", Lookups,
> Fact type and grain, Measures and additivity, A calculated measure, A dimension's history (SCD), Role-playing
> dimensions, Unknown member, Outriggers, Junk dimension, Periodic snapshot fact, Accumulating snapshot fact, Factless
> fact, Aggregate fact, The bus matrix (a guide). **The example holds chapter G's story, before the baseline "Stage 1
> sign-off"**, so Compare with it still lists nine changes: FLEET.xlsx's sheets REPAIR and VISIT, in FLEET's first import
> and the same in its re-import; three logical entities, Station Status (Context, from STATION_STATUS), Bike Repair and
> Maintenance Visit (Objects, from REPAIR and VISIT), each mapped and approved, Station Status's and Maintenance Visit's
> station_id a copy of Station.station_id found by its code; on them Fact Station Availability (a periodic snapshot, its
> levels semi-additive across Date), Fact Bike Repair (an accumulating snapshot, Dim Date as Reported, Repaired and Back in
> fleet), Fact Maintenance Visit (factless) and Fact Rental Monthly (an aggregate of Fact Rental, avg_price calculated from
> revenue and rentals); Dim Rental Flags, a junk dimension of Rental's status, round trip and ride length, with Fact
> Rental's rental_flags_key; Dim Date an outrigger of Dim Customer (account_opened_date_key, the role «Account opened»);
> Dim Date's unknown member on (date_key -1, date_label «Not yet»), which an open repair's dates point to. Every feed is
> approved by Sam. The bus matrix shows five facts, Dim Date, Dim Station and Dim Bike conformed. **The deliberate gaps
> change,** each named on its topic's page: Dim Date's missing unknown member is gone; Dim Rental Flags.status and Fact
> Rental.rental_flags_key read Rental.status, back in review since Alex's rule of 9 December, so «Approved feeds over
> logical attributes not yet covered» lists them (Junk dimension); Show on canvas and model checks walks Bike.serial_number's
> feed on Topic: Unknown member instead of Dim Date. "Learn: G InfoCube" holds one canvas per term topic, fifteen in the
> chapter's order; Topic: Lookups, Periodic snapshot, Accumulating snapshot, Factless fact and Aggregate fact are in two
> rows, a line would otherwise pass through a card. The "?" of a fact's `Factless fact` and `Aggregate of` and of a
> dimension's `Kind` (Factless fact, Aggregate fact, Junk dimension); `Fact type` lists Fact type and grain, then Periodic
> snapshot fact and Accumulating snapshot fact; InfoCube's dimensional mapping panel's `How the value is carried` has a "?"
> of its own (Lookups, then Dimensional mappings and "fed"), the logical mapping panel's keeps Direct copy and
> Transformation; `Outrigger of` has none. The bus matrix's topic opens the matrix itself, over Topic: Fact and grain. A
> reader of the example does not see `Create dimension from this…`; the topic says so. Bridges, a Month dimension and
> generated SQL are not in the example.

**Under AD-46:**

> Note (slice 53): a fact or a dimension of the example may be written at a time of its own (`STAR_AT` in
> `src/modules/infocube/data/example.ts`) when it comes later than the entities it reads; Fact Station Availability is
> written after Station Status, which follows DOCK_FEED's import. The story test checks the star with InfoCube's own rules
> (`factHints`, `cubeTitle`, `busMatrix`, `usedBy`, `unknownValueOf`). A help place may open a module's tab dialog over its
> canvas: `HelpOpen`'s `dialog` becomes `?dialog={key}`, a `TAB_DIALOGS` key that a tab of the page offers, read once by
> the left panel (`src/ui/tab-dialog-arrival.ts`) and taken out of the address at once; a key no tab offers opens nothing.

**Claude's technical decisions** (each for Łukasz's approval):

> - **D-T1** The additions are hand-written rows of `addExampleModel` and `addExampleStar`, before the baseline: Station
>   Status at 11:46 UTC (`EXAMPLE_MODEL_AT.stationStatus`), after DOCK_FEED's import, approved at 11:55; Fact Station
>   Availability at 11:48, approved at 11:58 (`STAR_AT`); the rest at 09:00 and 10:00 with the model; checked by the story
>   test.
> - **D-T2** Types: REPAIR_ID and VISIT_ID varchar(10), so repair_number and visit_number are direct String copies;
>   REPAIR.SERIAL_NO varchar(20), as Bike.serial_number; every direct dimensional copy between attributes of one type word.
> - **D-T3** The canvas keys `createdim`, `dimmaps`, `lookups`, `calcmeasure`, `outriggers`, `junk`, `periodic`,
>   `accumulating`, `factless`, `aggregate`; the topic ids `g_createdim`, `g_feeds`, `g_lookups`, `g_calcmeasure`,
>   `g_outriggers`, `g_junk`, `g_periodic`, `g_accumulating`, `g_factless`, `g_aggregate`, `g_busmatrix`; the layouts of
>   §4, the five two-row canvases in `EXAMPLE_TWO_ROW_CANVASES` with their reasons.
> - **D-T4** The "?" keys `factless` (drawn by `HelpTerm` beside the flag, its label the constant `FACTLESS_LABEL`),
>   `aggregateOf`, `dimKind` and `cubeCarried`; `factType` extended; `carried` drawn by the logical mapping panel only.
> - **D-T5** The help test's counts: 57 topics (10 guides, 41 terms, 6 modules), 41 figures on 43 canvases, 40 still to
>   come (`Help 4` and `Help 5`), chapter G out of `HELP_SOON`.
> - **D-T6** The arrival `?dialog={key}` (`dialogArrival`, `withoutDialog`), read once when the left panel mounts (kept in a
>   ref, so React's development mode's second run keeps it), the dialog opened a frame later, the parameter taken out of
>   the address; `HelpOpen`'s `dialog` and its words «with the Bus matrix open»; its unit test and S53-02.
> - **D-T7** Full runs after step 2b and at the closing; none after 2a or 3, their specs in CI by the single-file check.
> - **S48-01's order** (step 4): the spec opens Unknown member's "?" at the place it finds by its topic, so the places'
>   order no longer matters; the places in the chapters' order.
> - **The Factless fact toggle's group** (the closing's first full run): `field-cube-factless` holds the toggle alone and
>   its "?" stands beside the group, as Unknown member's, so the toggle stays the only button of that name there.
> - **The closing:** `ui:check` gains chapter G's 22 screens (`help-g-…`, `example-g-…`).

### The acceptance criteria

| ID | Criterion | Where it is shown |
| --- | --- | --- |
| S53-01 | Chapter G's 11 topics active with the accepted texts and form, in D-G1's order; every change listed with its reason | `S53-01`; `tests/help-topics.test.ts`; §2, §12 |
| S53-02 | Each opens its own place; its own canvas and figure, none equal to another, no line through a card; every walk-through can be followed | `S53-02` (each place, the bus matrix's link, a bad link, a reload); `tests/help-figures.test.ts` (41 figures; no line through a card on 43 canvases); the click-through of §12; ui:check's 22 screens |
| S53-03 | The example shows the additions read-only; the bus matrix shows five facts with Dim Date, Dim Station and Dim Bike conformed; the new "?" open their topics | `S53-03` (the matrix, the types, the five "?", nothing written); `tests/example-story.test.ts` |
| S53-04 | Help 1's, 2a's, 2b's and 2c's topics still hold (as changed and listed); Compare shows nine changes | `S53-04`; `tests/example-seed.test.ts`; S48 to S52's specs in the full run |
| S53-05 | The help test, `npm run typecheck` and the full run pass; KB untouched | §13's runs; KB was not opened, read or measured |

### Manual review (Łukasz, on `dev` after the merge, as a reader of the example, 1,440 px)

See the PR's description, "Manual review".

## 14. The approval (12 December 2026)

Łukasz approved the notes under D-100 and AD-46, the technical decisions D-T1 to D-T7, S48-01's order fix, the Factless
fact toggle's group and the closing's ui:check addition, all as quoted in §13, with one change in the D-100 note: «The "?"
of a fact's `Factless fact` and `Aggregate of` and of a dimension's `Kind` (Factless fact, Aggregate fact, Junk
dimension);» became «A fact's `Factless fact` and `Aggregate of` and a dimension's `Kind` each have a "?" (Factless fact,
Aggregate fact, Junk dimension);». The two notes are in `docs/decisions.md` word for word; the technical decisions stay
quoted in §13. On his command PR #155 is merged into `dev`; the tag `slice-53` waits for his acceptance on the deployed
`dev`.

## 15. Accepted and tagged (12 December 2026)

**Accepted:** Łukasz reviewed slice 53 on the deployed `dev` and accepted it on 12 December 2026. On his command the
annotated tag `slice-53` («Slice 53 – Help 3: chapter G, InfoCube»; tag object `59c347f`) is on `f985c84`, PR #155's
merge commit into `dev`, and pushed.
