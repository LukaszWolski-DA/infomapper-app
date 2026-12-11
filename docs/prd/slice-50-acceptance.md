# Slice 50 – Help 2a: chapter B, Sources – acceptance (step 1: reconnaissance)

Branch `slice/50-help-2a-sources`, from `dev` at `062a2d5` (contains `522c053`; the tags `slice-48` and `slice-49`
exist). The PRD `docs/prd/slice-50-help-2a-sources.md` and the accepted texts `docs/prd/help-2a-topics.md`, both copied
from Łukasz's Downloads folder on 11 December 2026 and checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `slice-50-help-2a-sources.md` | identical | `3559c3b18da653a0985693b19701f823cb426c28ce899e6819c113a1e9a7ffb0` |
| `help-2a-topics.md` | identical | `6b1b50a19beb894f67c028c4f1bd1652712fd996344401e486c6eea06c86e386` |

No application code in this step. Every label and message below was read in the code (file and line given); no screen
was opened: the example does not hold chapter B's story yet, so a screen of it would show nothing these answers need.
KB was not opened, read or measured.

## 0. Findings that block or change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| F1 | **B5 and B8 share a place**: both open *Topic: Re-import* with the table RENTAL selected. The help test refuses it ("no two topics share a place", `tests/help-topics.test.ts:91-92`), and so does the PRD (§2, Places). | B8 opens *Topic: Source systems* with RENTAL selected (B1 opens the same canvas with nothing selected: a different address). Its walk-through's step 4 (STATION_STATUS) then needs no canvas switch. Decision D-T1. |
| F2 | **BIKE.SERIAL_NO has an approved mapping, so a type change on it is not the change the file quotes.** With an approved mapping on a Business key column, the import sends the mapping back to review and raises one change of kind `business_key_changed` *for the mapping*, whose detail is `DETAIL.mappingSentBack`: «The approved mapping to Bike.serial_number went back to review: business key column changed type, varchar(16) → varchar(20).» The quoted «Business key column changed type, … Hash keys built on it change too.» is raised only when no mapping was sent back (`src/domain/import/plan.ts:650-667`, `:838`; `src/domain/source-changes/texts.ts:64-71`). | B3's step 2 quotes the real detail (§2, row 6). The story's consequence is wider: F3. |
| F3 | **The mapping sent back to review adds gaps Help 1 does not name.** (a) A third mapping In review (m_foureyes says «Two mappings still wait for Sam», `topics.ts:941`, `:947`); (b) InfoCube's model check «Approved feeds over logical attributes not yet covered» for Dim Bike.serial_number, whose approved dimensional mapping reads Bike.serial_number (`src/modules/infocube/domain/checks.ts:44-48`, `:130-131`): a new line in Learn: G's Model checks (a_show's step 5 says «The same check, as one line», `topics.ts:263`), on the canvases *Topic: Fact and grain* and *Topic: Unknown member* (Dim Bike stands there, `src/modules/infocube/data/example.ts:98`, `:102`); (c) Model consistency lines («sent back to review» with its reason) on every project showing Bike. Łukasz's rule (D-100): only a gap named on its topic's page may stay. | Decision D-B1: (a) keep the story: name the three new gaps in B3 and update a_show, m_foureyes and the gap list (recommended: it shows the consequence the topic is about); (b) choose a Business key column without an approved mapping (there is none in the example: every BK column is mapped and approved, `seed.ts:123-153`). |
| F4 | **BIKE.PURCHASED has an approved mapping** (`seed.ts:141`: PURCHASED → Bike.purchase_date). Its *Column left the source* is **high**, not normal (`plan.ts:641`), its detail «Not in the file. Was date, with 1 mapping.»; retired, the mapping becomes historical, so Bike.purchase_date is no longer mapped: a new gap (Model consistency's «every mapping reads a column that left the source», `src/domain/source-changes/consistency.ts:150-160`; `exampleGaps`' `notFed`). | Decision D-B2: (a) keep PURCHASED and name the gap (Bike.purchase_date "kept for history, no longer fed") in B3/B4 and the gap list (recommended); (b) let a column without a mapping retire instead (e.g. a new FLEET column `BIKE.COLOUR` imported on 8 December, never mapped, gone on 9 December). |
| F5 | **The seed's types differ from the file's**: BIKE.SERIAL_NO is `varchar(16)` (`seed.ts:112`), not `varchar(20)`; CUSTOMER.CREATED_BY is `varchar(30)` (`seed.ts:104`), not `varchar(50)`. | The app wins: SERIAL_NO `varchar(16)` → `varchar(20)`; CREATED_BY «Was varchar(30).» (§2). |
| F6 | **The story makes five Help 1 walk-throughs untrue** (Q5): a_panels («Two systems», `topics.ts:194`), a_projects («Four projects», `:158`), m_baselines («Three changes», `:864-866`), m_foureyes (`:941`, `:947`), a_show (`:263`, with F3). | Updated in the step that changes the seed (§7), texts in §5 for Łukasz's acceptance. |
| F7 | **The baseline is built by subtraction** (`src/compose/example-seed.ts:39-81`: today's rows minus Alex's two changes). Twenty more later changes would each need their own subtraction. | Q1: build the rows as they stood at the sign-off, take the baseline by the ordinary rule, then apply 9 December. `example-baselines.json` must come out byte for byte as today (the seed test proves it). |

## 1. Q1 – Seeding imports, re-imports and changes to resolve

**What the app stores** (`docs/data-model-v2.md` §5; `src/domain/types.ts:428-477`; `src/data/local/schema.ts:387-430`):

- `source_import`: one row per import (`channel` `file` | `query` | `ddl`, `source_label`, the eight counts including
  `changes_raised` and `changes_high`); who and when are `created_by` and `created_at`. The system panel lists them newest
  first with `importSummary` (`plan.ts:907-916`) and the date in the server's local time
  (`src/app/_panels/import/system-imports.ts:21-29`: «9 Dec 2026, 10:00» on the laptop, one hour earlier on Vercel, which
  runs in UTC; the walk-throughs quote dates only).
- `source_change`: `source_import_id`, `kind`, `severity`, `status`, the object (a CHECK says which of table, column,
  mapping is set per kind), `object_label` (`{schema}.{table}.{column}`), `detail`, and for a resolved one `resolution`,
  `resolved_by`, `resolved_at`.
- The columns' states are fields: `missing_since`, `retired_since`, `not_needed`; a rename is the same row with a new
  `name` (its mappings keep their inputs by id).
- `source_import` and `source_change` are baseline **"out"** (`src/domain/baseline/tables.ts:44-45`): Compare never lists
  them; it lists the columns' and mappings' own changes (Q5).
- **Change events are not needed**: the Changes view ("Show what it touched on the canvas") reads the import's
  `source_change` rows (`src/domain/source-changes/touched.ts:25-45`), not the change log. The seed writes no change events
  (as today, `example-seed.ts:36-38`).

**What would go wrong by hand.** Every text above is the engine's: the details (`DETAIL`), the severities, the review
reason written into the mapping (`apply.ts:266`: `status: "review", approved_by: null, approved_at: null, review_reason`),
the counts, the summary. Typed by hand they drift from the app the day the engine changes, and F2 shows the file already
did.

**Proposal (step 2):**

1. **8 December, before the sign-off:** the tables and columns stay as today, with their readable keys (every Help 1 place
   names them: `table:customer`, `column:customer.CUST_NO`, …). Two `source_import` rows are added, BOOKING's
   (`channel: "query"`, label «pasted query result») and FLEET's (`channel: "file"`, label `FLEET.csv`), at 08:00 and
   08:10 (before the rows' 09:00), by Alex, their counts **computed** by `planCounts(buildPlan(...))` on an empty system
   with the standard text the seed's rows make (BOOKING «4 new tables, 28 new columns, 2 new relationships», FLEET «2 new
   tables, 6 new columns»), never typed.
2. **The baseline** (F7): `addExampleModel` writes the model as it stood at 13:00 on 8 December (Customer.phone not yet,
   Rental.status's rule as signed off); the star; the baseline taken by `baselineContentOfRows` as any baseline is; then
   `addExampleLaterChanges` applies, in order, Alex's two model changes of 9 December 09:00 (as today) and the story below.
3. **9 December, the re-imports run through the domain's own command,** `importSources`
   (`src/domain/commands/import.ts:107`) with `importStateOf` over the in-memory rows (`workspaceModelOf`), a fixed context
   (actor Alex, `now` per import, `newId` = `exampleId("import:{system}:{n}")` so every build is the same), the review's
   fingerprint from `buildPlan` (P8), the rename accepted as the review would; its write set's rows put into the file
   without change events. BOOKING by DDL (`channel: "ddl"`, label `booking-dbo.sql (translated)`), scope «Anything in the
   imported schemas that is not in the file»; FLEET by the CSV standard, scope the same. Then `retireChange`
   (`src/domain/commands/source-change.ts:93`) settles PURCHASED's change as Alex, a few minutes later.
   This yields exactly what the app would show: STATION_NAME renamed STATION_NM (its mapping kept, no change raised:
   a direct mapping has no rule to rewrite), STATION.CAPACITY new (`new_column`, normal, «New in the source, int.»),
   CUSTOMER.CREATED_BY `missing_since` 9 December (`column_left`, normal, «Not in the file. Was varchar(30).»), the
   mapping SERIAL_NO → Bike.serial_number In review with its reason (F2), PURCHASED `column_left` high, then resolved
   «Retired: kept as historical» by Alex with `retired_since` set.
4. **9 December, the new systems** WEATHER and DOCK_FEED: written by hand with readable keys (`table:daily_weather`,
   `column:station_status.LAT`, …: B4, B6 and B8 name them), with their `source_import` rows whose counts are computed as in
   1. A first import into a new system raises no changes (`plan.ts:602`), so nothing else is needed. WIND_DIR
   `not_needed: true` (a modeller's mark after the import). The own classification **GPS data** (scope column, origin
   own, code `GPS`, definition «Latitude or longitude of a place, in decimal degrees.») and its links on LAT and LON.
5. **The notes** (`note_html`, `note_text` through `plainTextPair`) on RENTAL and RENTAL.STATUS_CD; when: D-B3.
6. **A unit test replays it:** the seed test checks the story by the domain's rules (each system's imports and counts, the
   open and resolved changes with kind, severity, detail, resolution; the columns' states; the mapping's reason), so a
   later change of the engine that changes what the example shows fails CI's `check`.

**Cost:** moderate, all in the builder (`src/data/example/seed.ts`, `src/compose/example-seed.ts`). Nothing in the
adapters, the router or the data model (PRD §3 holds: no migration, no file format, no table).

**The renamed column and the B1 comment:** RENTAL has no source comment today (`seed.ts:310`, `comment: null`), so B1's
«From the source:» would not show (`src/app/_panels/source-panels.tsx:123-134`). Proposal: BOOKING's first import brings
table comments (the SQL Server query reads `MS_Description`), e.g. RENTAL «One row per rental, written when the bike is
taken.» and CUSTOMER «Customers with an account in the booking app.»; present on both sides of the baseline, so Compare
does not list them. Decision D-B4.

## 2. Q2 – Every `[CC: check]` mark against the app

| # | Where | The file says | The app | Change to the accepted text |
| --- | --- | --- | --- | --- |
| 1 | Story | No Help 1 walk-through names STATION_NAME, CREATED_BY, PURCHASED | True: none of the 22 topics names them (`src/domain/help/topics.ts`; `help-1-topics-v2.md`). Their consequences do touch five topics (F6, Q5). | None here; §5. |
| 2 | Story | Compare lists the source changes; M3's "three lines" | Q5: 26 lines with the story as written | M3 rewritten (§5). |
| 3 | B1 step 3 | BOOKING's panel: the counts, `Changes to resolve (2)`, `Imports (2)` | Counts line «4 tables, 29 columns, 26 mapped, 1 missing from source» (`system-panel.tsx:38-45`); `Changes to resolve (2)` (`:53`); `Imports` with a count chip 2, not «Imports (2)» (`:56`, `Fold`'s `count`); newest first: the re-import of 9 December, then the query of 8 December. | «… `Changes to resolve (2)` and `Imports` (2): the re-import of 9 December, then the first import of 8 December.» |
| 4 | B2 step 1 | A source system selected: a new place kind; its arrival | The arrival exists: `?system=<id>` selects the system and opens its panel (`src/app/w/[workspaceId]/p/[projectId]/c/[canvasId]/page.tsx:401-405`; slice 7b, F15). Only the help's `HelpTarget` lacks the kind (Q3). | None. |
| 5 | B2 step 5 | `Re-import BOOKING…` not offered: read-only | True: shown only `p.editable && p.importData` (`system-panel.tsx:46`); the Sources tab's `Import sources…` likewise (`left-panel.tsx:381`). | «Not offered, and neither is `Import sources…`: the example is read-only.» |
| 6 | B3 step 2 / step 5 | FLEET: «Business key column changed type, varchar(20) → varchar(30). Hash keys built on it change too.»; BOOKING: CAPACITY «New in the source, int.», CREATED_BY «Not in the file. Was varchar(50), with 0 mappings.» | FLEET's card: `High`, `Business key column changed`, `Sheets.BIKE.SERIAL_NO`, 2026-12-09, «The approved mapping to Bike.serial_number went back to review: business key column changed type, varchar(16) → varchar(20).», impact «Feeds Bike.serial_number (in review) · On Topic: Re-import, Topic: Source systems» (`source-changes.tsx:131-166`, `:233-254`). CAPACITY «New in the source, int.» (`texts.ts:68`). CREATED_BY «Not in the file. Was varchar(30).»: with no mapping the text says nothing of mappings (`texts.ts:66`). | B3 step 2 and step 5 as in §5. |
| 7 | B3 Open | Arrival for a system | As row 4. | None. |
| 8 | B5 step 3 | No way to draw a source relationship by hand | True: only the import writes `source_relationship` (`src/domain/commands/import.ts` is the one command; `kind` has the one value `declared`). | None. |
| 9 | B6 step 2 | The groups: `General` (Business key, Personal data, Technical / audit, Load date, Record source, Effective date), `Data Vault 2.0` (Link key, Dependent child key, Driving key, Multi-active key, Hub candidate, Link candidate, Satellite source…), `This workspace` | The groups are right (`src/app/_panels/classifications.tsx:29`), but **per scope**: a column offers General = the six named, Data Vault 2.0 = Link key, Dependent child key, Driving key, Multi-active key; a table offers General = Master data, Transactions, Reference / code list, Staging, Log / audit, History (SCD2), Data Vault 2.0 = Hub candidate, Link candidate, Satellite source (`src/domain/model/classifications.ts:57-75`). Data Vault 2.0 shows only in its mode. They are toggles you press, not a list you pick from (`classifications.tsx:51-63`). `Edit the list…` is for Owners, Admins **and Modelers** (`model.edit`, `src/domain/permissions.ts:37`, `:61`). | Steps 1–3 of B6's "How" as in §5. |
| 10 | B6 Open | Arrival for a column | Exists: `?row=<column id>` selects the column's row on its table's card and shows it (`page.tsx:405-411`, `:422-423`; slice 47). | None. |
| 11 | B7 step 4 | Which InfoDocumenter sections print notes | `Source tables` (a table's note under its heading while `Table note` is ticked, the default; a column's note in the `Note` column) and `Classification register` (the notes of classified tables and columns) (`src/modules/infodocumenter/domain/sections-sources.ts:87`, `:104`, `:151`, `:170`; labels `labels.ts:82`, `:88`). | «… and printed by InfoDocumenter's `Source tables` and `Classification register` sections.» |
| 12 | B8 step 2 | RENTAL's lines | «Hub on RENTAL_NO», «Link to CUSTOMER via CUST_ID (foreign key; not marked Link key)», «Link to STATION via START_STATION_ID (foreign key; not marked Link key)», «Satellite with 6 descriptive columns», then «Hints from the classifications and the source’s keys; nothing is created.» (`src/domain/model/data-vault-reading.ts:38-74`, `:76-102`; RENTAL's columns `seed.ts:107-110`). END_STATION_ID is a foreign key column but no declared key, so no link and not in the satellite either. | Step 2 quotes the four lines. |
| 13 | B8 step 4 | STATION_STATUS: «Classify columns …» or a satellite only | A satellite only: «Satellite with 4 descriptive columns» (BIKES_DOCKED, DOCKS_FREE, LAT, LON; STATION_CD and TS are its primary key, Q4). «Classify columns …» shows only when nothing at all is read (`data-vault-reading.ts:75`). GPS data is no key, so LAT and LON stay descriptive. | «No business key, so no hub: «Satellite with 4 descriptive columns».» |

**Other differences found while checking** (no mark in the file; the app wins):

| Topic | The file | The app | Change |
| --- | --- | --- | --- |
| B1 how 2 | «Click a system's name (or its open button) for its panel» | A click on the name folds the system; only the ⋯ button beside it opens the panel, titled «Open {system}: imports and changes to resolve» (`left-panel.tsx:396-422`). A red count after the name is its open changes (`:399-407`). | «Open a system's panel with the ⋯ button beside its name; a red count after the name is its open changes to resolve.» |
| B1 how 1 | «a table's count chip says how many columns it has» | «{n} cols» for a table, «{format} file» for a file, «view» for a view (`src/app/_panels/tree-data.ts:240`). | «… a table shows its column count, a file its format.» |
| B1 how 3 | «`Add all to this canvas` adds all its tables» | `Add all to this canvas` is in a table's panel under `Feeds entities`: it places the entities the table feeds (`source-panels.tsx:189-224`). | «A table's `Feeds entities` places the entities it feeds with `Add all to this canvas`.» |
| B1 walk 2 | «BOOKING (`dbo`, four tables), FLEET (`Sheets`, two), WEATHER (one) and DOCK_FEED (one)» | The systems are listed by name: BOOKING, DOCK_FEED, FLEET, WEATHER (`src/domain/model/workspace-model.ts:83`). | Reordered. |
| B1 walk 4–5 | Click RENTAL, then DAILY_WEATHER | «From the source:» needs a comment (D-B4). DAILY_WEATHER is a file: its panel's kind line «Source file (csv) of WEATHER» (`source-panels.tsx:64-68`). | As in §5. |
| B2 how 1 | «*Three steps: source, scope, review changes. Nothing is written until you import.*» | That sentence is the dialog's screen-reader description, not shown (`import-wizard.tsx:189`); the title is «Import sources into {system}», the steps `Source`, `Scope`, `Review changes` (`:33-37`, `:186`). The editor's button in the Sources tab is `Import sources…` (`left-panel.tsx:381-386`). | «Open the wizard with `Import sources…` at the top of the Sources tab, or `Re-import {system}…` in a system's panel: «Import sources into {system}», in three steps, `Source`, `Scope` and `Review changes`; nothing is written until you import.» |
| B2 how 2 | `Database` (SQL Server, PostgreSQL, Oracle; Snowflake and Databricks later) | True: «Snowflake (later)», «Databricks (later)», disabled (`source-step.tsx:259-260`; `catalog-queries.ts`). | None. |
| B2 how 5, walk 3 | «Import.» | The button is `Import into {system}` (`import-wizard.tsx:234`). | «`Import into {system}`.» |
| B2 walk 4 | «Click WEATHER and DOCK_FEED» | As B1 how 2: their ⋯ buttons. | «Open WEATHER's and DOCK_FEED's panels.» |
| B3 how 4 | The actions | Right (`texts.ts:44-55`), plus `Decide column by column` (a table change's split, `texts.ts:51`). A Reader sees no action buttons (`source-changes.tsx:207`). | Adds `Decide column by column`; walk adds «no actions: the example is read-only». |
| B3 walk 3 | «Click the mapping it names» | The card's label opens the **column** SERIAL_NO (`source-changes.tsx:224`); its panel's `Feeds` lists the mapping. | «Click Sheets.BIKE.SERIAL_NO on the card, then its mapping under `Feeds`.» |
| B3 walk 4 | «Read the resolved history» | Folded under «1 resolved change»; the line: «Column left the source · Sheets.BIKE.PURCHASED», «Retired: kept as historical · Alex Modeller · 2026-12-09» (`source-changes.tsx:111-125`). | «Open 1 resolved change.» |
| B4 how 2 | «the tree strikes it through and its tooltip starts *Missing from source.*» | The Sources tree lists tables, not columns: a table with missing columns gets a dot and the tooltip «Some columns are missing from source. …»; a missing table is struck through with «Missing from source. …» (`left-panel.tsx:892`, `:934`). On the card the row is struck through, titled «Missing from source» (`src/canvas/CardNode.tsx:103`). | «… the card strikes the row through; in the Sources tab its table shows a dot: «Some columns are missing from source.»» |
| B4 how 3 | «Back in the source: *"Back in the source on {date}"*» | That is the resolution of its `Column left the source` change (`texts.ts:102-104`), not a line in the column's panel (which drops its «Missing from source since» mark). | «… its change to resolve settles itself: «Back in the source on {date}».» |
| B4 how 4 | «*"Retired: historical since {date}"*» | Right; the date is the day it went missing (`source-panels.tsx:44-52`). | None. |
| B4 walk 2 | CREATED_BY: *missing* | Right: missing wins over not needed in the list (`source-panels.tsx:160`); the column is still marked not needed (slice 48's G7), its panel shows both. | Adds «(it was marked not needed already; its panel shows both)». |
| B4 walk 4 | «Select DAILY_WEATHER on Topic: Source systems» | Another canvas: the step opens it. | «Open Topic: Source systems and select DAILY_WEATHER.» |
| B5 walk 4 | «Select the logical Rental» | *Topic: Re-import* has the four tables only (PRD §2.7). | D-T2. |
| B6 related | «Personal data» | No topic, active or to come, has that title; the related list's test refuses it (`tests/help-topics.test.ts:46-55`). | Replaced by «Keys and foreign key copies» (attributes' Personal data flag), or dropped. |
| B7 walk 1–3 | Step 1 «The table RENTAL», Open «the column RENTAL.STATUS_CD selected» | They disagree. | Step 1 «The column STATUS_CD of RENTAL selected», step 2 its note, step 3 «Click RENTAL's header: its note». |
| B1 related | «Mappings: Direct copy» | The topic's title is «Direct copy». | «Direct copy». |

## 3. Q3 – The new place kinds

Both arrivals exist; nothing changes on the canvas page:

- **A source system's panel:** `?system=<id>` (`page.tsx:401-405`): selected as `{ t: "element", kind: "source_system" }`,
  a history place since slice 7a; not centred (a system has no card), the details panel shows it.
- **A source column:** `?row=<column id>` (`page.tsx:406-411`, `:422-423`): the row on its table's card here, else the
  column's panel; shown and flashed by slice 47's show function.

What changes is the help's record: `HelpTarget.t` gains `system` and `column` (`src/domain/help/topics.ts:34`), and
`target()` in `src/data/example/places.ts:29-56` their cases (`system=` with the words «with BOOKING selected»; `row=` with
«with the column CUSTOMER.CUST_NO selected»). The help test's "on the topic's canvas" check
(`tests/help-topics.test.ts:109-130`) gains them: a column's table is on the canvas; a system has a table on it.

## 4. Q4 – DAILY_WEATHER and STATION_STATUS

Made up, plausible for Help 2b's Weather (a day and a district, to join on Station.district and Customer.home_district):

| WEATHER · DAILY_WEATHER (a file, `csv`; database `open-data`, schema `weather`; 21,900 rows) | Type | Flags |
| --- | --- | --- |
| OBS_DATE | date | |
| DISTRICT | varchar(40) | |
| TEMP_MIN_C | decimal(4,1) | |
| TEMP_MAX_C | decimal(4,1) | |
| PRECIP_MM | decimal(5,1) | |
| WIND_SPEED_KMH | decimal(4,1) | |
| WIND_DIR | varchar(3) | not needed |

A CSV file declares no keys, so none is marked; Help 2b may classify OBS_DATE and DISTRICT. Its import: `channel: "file"`,
label `weather-columns.csv`.

| DOCK_FEED · STATION_STATUS (a table; database `dockfeed`, schema `public`; 1,840,000 rows) | Type | Flags |
| --- | --- | --- |
| STATION_CD | varchar(6) | primary key |
| TS | timestamptz | primary key |
| BIKES_DOCKED | int | |
| DOCKS_FREE | int | |
| LAT | numeric(9,6) | GPS data |
| LON | numeric(9,6) | GPS data |

The types are what the PostgreSQL query returns (`src/app/_panels/import/catalog-queries.ts:83-87`: `int`, `timestamptz`,
`numeric` with precision and scale). Its import: `channel: "query"`, label «pasted query result».

## 5. Q5 – Compare with *Stage 1 sign-off*, and Help 1's texts

**Compare** (`src/domain/baseline/compare.ts`: seven kinds, `:16`; a source table's and a column's compared fields
`:184-213`; references by id): with the story as written, Now against the sign-off gives **26 lines**:

- attribute added: Customer.phone; mapping added: CUSTOMER.PHONE → Customer.phone (as today);
- mapping changed: into Rental.status (as today); into Bike.serial_number (status Approved → In review);
- source table added: DOCK_FEED · STATION_STATUS, WEATHER · DAILY_WEATHER;
- source table changed: BOOKING · RENTAL (note) — only if the notes come after the sign-off (D-B3);
- source column added: BOOKING · STATION.CAPACITY, the 7 of DAILY_WEATHER, the 6 of STATION_STATUS (14);
- source column changed: STATION.STATION_NM (name STATION_NAME → STATION_NM), CUSTOMER.CREATED_BY (missing no → yes),
  BIKE.SERIAL_NO (type varchar(16) → varchar(20)), BIKE.PURCHASED (missing no → yes; "retired" is no compared field),
  RENTAL.STATUS_CD (note) — the last only with D-B3 (a).

The mapping into Bike.purchase_date and into Station.station_name do not change (inputs by id; retiring changes no
mapping). With the notes on 8 December (D-B3 b): 24 lines. The filter «status» (M3's step 3) then also matches
STATION_STATUS and its six columns and RENTAL.STATUS_CD (`filterChanges` reads the label, `compare.ts:262-265`).

**Help 1's texts the story changes** (proposed wording, for Łukasz's acceptance; written in step 2 with the seed, so `dev`
never shows an untrue walk-through):

| Topic | Today | Proposed |
| --- | --- | --- |
| a_panels walk 4 (`topics.ts:194`) | «Two systems: BOOKING with CUSTOMER, STATION, RENTAL and CODE, and FLEET (an Excel file) with BIKE and BIKE_MODEL.» | «Four systems: BOOKING with CUSTOMER, STATION, RENTAL and CODE, DOCK_FEED with STATION_STATUS, FLEET (an Excel file) with BIKE and BIKE_MODEL, and WEATHER with DAILY_WEATHER.» |
| a_projects walk 3 (`:158`) | «Four projects, one per help chapter: Learn: A …, Learn: C …, Learn: D …, Learn: G InfoCube.» | «Five projects, one per help chapter: Learn: A Getting started, Learn: B Sources, Learn: C The logical model, Learn: D Mappings, Learn: G InfoCube.» |
| m_baselines walk 2–4 (`:864-866`) | «Three changes since the sign-off: …»; filter «status»; «does not show the three changes» | Step 2: «The changes since the sign-off: Alex's two in the model (Customer.phone with its mapping, and the mapping into Rental.status: «status: Approved → In review, source columns: …, rule (changed)») and what the re-imports and the new systems of 9 December brought (filter by kind `Source column`).» Step 3: filter «Rental.status» → «Only the mapping into Rental.status …». Step 4: «… so it shows none of these changes.» |
| m_foureyes intro, walk 4 (`:941`, `:947`) | «Two mappings still wait for Sam.»; «The two mappings in review are the two changes since the baseline …» | With D-B1 (a): «Three mappings still wait for Sam.»; step 4: «… The two in the model changed after the baseline Stage 1 sign-off; the third, BIKE.SERIAL_NO → Bike.serial_number, went back to review when FLEET's re-import changed its business key column's type.» |
| a_show walk 5 (`:263`) | «The same check, as one line in Model checks: Dimensions without an unknown member.» | With D-B1 (a): «The same check, as one line in Model checks: Dimensions without an unknown member, beside Approved feeds over logical attributes not yet covered (Dim Bike.serial_number, after FLEET's re-import).» Related «the example's one check» → «the example's checks». The *Topic: Role-playing dimensions* canvas (its place) has no Dim Bike, so its steps 2–4 stay. |

The unknown topic's canvas shows Dim Bike: its canvas-level model checks gain the new line; its walk-through names only
Dim Date's check and stays true.

## 6. Q6 – The help test's extension

- `tests/help-topics.test.ts`: 30 topics (8 guides, 16 terms, 6 modules; `:15-21`); 67 still to come, chapter B gone from
  `HELP_SOON` (`:57-64`; the `Help [2-5]` pattern becomes `Help (2b|[3-5])` if D-B5 renames the label); 30 places, all
  different (`:88-95`), their words in `PLACE_WORDS`; the place check for `system` and `column` (Q3); the "app's words"
  test gains B's changes (e.g. «varchar(16) → varchar(20)», «Satellite with 4 descriptive columns»).
- `tests/help-figures.test.ts`: 16 figures (B3–B8 are terms): their canvases must be one row, wider than tall (`:17-35`),
  as the PRD's two canvases are.
- `tests/help-labels-in-topics.test.ts`: every `label` B names must be in `src/`; labels built at run time get an entry in
  `BUILT` (`:14-19`): `Re-import {system}…`, `Changes to resolve (n)`, `Import sources into {system}`,
  `Import into {system}`.
- `tests/example-seed.test.ts`: the baseline's comparison (`:63-80`, 26 or 24 lines), the core counts (`:99`, 4 systems,
  8 tables), the five projects (`:117`), not needed (`:155-163`, WIND_DIR added), the deliberate gaps (`:165-180`): with
  D-B1 (a) and D-B2 (a) `checks` +1 (Dim Bike.serial_number), `consistency` the lines of BOOKING's and FLEET's open
  changes and of the mapping in review in the projects showing their tables, `notApproved` +1, `notFed` +1
  (Bike.purchase_date), `unreadColumns` +13 (CAPACITY, six of DAILY_WEATHER, six of STATION_STATUS); and the story's own
  test (Q1, 6).
- `tests/help.test.ts`: unchanged unless D-B6 adds a "?".
- An earlier spec changes: `e2e/slice-48/S48-03.spec.ts:46-48` (22 → 30 topics, 75 → 67 greyed). No other slice-48 or
  slice-49 spec names the sources, the systems' count or Compare.

## 7. Q7 – Risks, the split, the path, the full run

**The slice number:** 50 is free (no tag `slice-5*`, no branch but this one, no other PRD). Confirmed.

**The path:** no data model, no file format, no shared infrastructure (the builder and the help's record only; the
router and the adapters are untouched). By the slice cycle's rule that is the **light path's** kind of slice; the work
is large enough for the PRD's four steps, which the full path allows. Proposal: keep four steps; **full runs where the
rules ask for one** (the closing), not after steps 2 and 3, since neither touches shared infrastructure: after them the
slice's specs, the slice-48 specs (the example and the help) and CI. Decision D-T3 (the PRD plans a full run in steps 2 and
3; that is allowed, costs about 2 × 25 minutes of runners).

**The split, corrected:**

1. Reconnaissance (this).
2. **The example's additions** (Q1): the builder rebuilt as "8 December, the baseline, 9 December"; the imports, the
   re-imports through `importSources`, the retirement, WEATHER and DOCK_FEED, GPS data, the notes, the comments (D-B4), the
   project *Learn: B Sources* (between A and C) with its two canvases; `npm run example:build`; the seed test and the
   story's test; **and Help 1's five texts of §5**, since the seed makes them untrue (moved here from step 3).
3. **The 8 texts, the places, the help test:** `HelpTarget`'s two kinds, B1–B8 in `HELP_TOPICS`, chapter B out of
   `HELP_SOON`, Help 1's related topics that become links (a_panels «Importing sources», keys «Classifications», m_dv2
   «Classifications» and «The Data Vault reading of a table»), `docs/help/README.md`, S48-03, the slice's specs.
4. Closing as the PRD says.

**The full run's parts:** `e2e/slice-50` joins the last part (from `slice-47`, `e2e/parts.ts:49`), which also holds 48
and 49. Its peak is the one to watch (the heap rule: above 1,700 MB in two runs in a row, or 1,900 MB once, cut it on a
`chore/` branch).

**Risks:**

- R1: running `importSources` in the builder assumes the command needs nothing outside the rows it is given (an access
  object is built for Alex as a Modeler; four-eyes is read from the workspace). If it does, step 2 reports it before
  writing rows by hand.
- R2: the builder's order changes (F7); the baseline's content must stay byte for byte (the test).
- R3: the server's local time in the Imports list (Q1): the walk-throughs quote dates only.
- R4: `.data/ui-check` and the 12 px measurement in step 4 read the example window; the system panel's import list is
  12.5 px today (`system-panel.tsx:60`), above 12 px.

## 8. Changes to the accepted texts (summary)

All from §2 and §5: B1 how 1–3, walk 2–5, related; B2 how 1, 5, walk 3–5; B3 how 4, walk 2–5 (F2, F5, the reader);
B4 how 2–3, walk 2, 4; B5 walk 4 (D-T2); B6 how 1–3, related; B7 how 4, walk 1–3; B8 walk 2, 4 and its place (F1). Each
goes into the app with its reason in step 3's report; the texts of B3 and B4 also depend on D-B1 and D-B2.

## 9. Decisions for Łukasz

**Business:**

- **D-B1** The business key change on BIKE.SERIAL_NO (F2, F3): (a) keep it: a third mapping In review, a new InfoCube
  check on Dim Bike.serial_number, Model consistency lines; B3 names them and a_show and m_foureyes change (recommended);
  (b) drop the business key change from the story.
- **D-B2** BIKE.PURCHASED (F4): (a) keep it: its change is high, and once retired Bike.purchase_date is fed by a
  historical mapping only, a named gap (recommended); (b) retire an unmapped column instead (a new BIKE.COLOUR).
- **D-B3** The notes on RENTAL and STATUS_CD: (a) 9 December as the file says (two more Compare lines); (b) 8 December,
  before the sign-off (recommended: Compare then shows only the re-imports and the new systems besides Alex's two).
- **D-B4** Source comments from BOOKING's first import (RENTAL, CUSTOMER), so B1's «From the source:» shows
  (recommended), or B1 drops it.
- **D-B5** Chapters C and D's greyed topics say «Help 2» today; with the split: «Help 2b» (recommended), or keep «Help 2».
- **D-B6** A "?" for chapter B's terms in their panels (e.g. `Changes to resolve`, `Classifications`, `Data Vault reading`,
  `Relationships between source tables`): not in the PRD; D-101 asks a "?" for a new term. Recommended: none in this
  slice (the features are not new), noted for a later help slice; or add the four.

**Technical:**

- **D-T1** B8's place: *Topic: Source systems* with RENTAL selected (F1; recommended), or another table on *Topic:
  Re-import*.
- **D-T2** B5's step 4 needs the logical Rental: put the entity Rental last on *Topic: Re-import* (five cards in one row;
  its figure shows it; recommended), or the step opens the overview.
- **D-T3** Full runs: at the closing only (recommended), or also after steps 2 and 3 as the PRD plans.
- **D-T4** The seed's method (Q1): the re-imports through `importSources` with a fixed context, the first imports' and
  the new systems' rows written with their keys and computed counts (recommended), or every row by hand with a replay test.

## 10. Łukasz's decisions (11 December 2026)

Step 1 accepted. Every change to the accepted texts listed in §2, §5 and §8 is accepted: the app wins.

**Business (as recommended, D-B3 extended):**

- **D-B1** Keep the business key change on BIKE.SERIAL_NO, with its approved mapping back In review and the new InfoCube
  check (Approved feeds over logical attributes not yet covered: Dim Bike.serial_number); update the Help 1 topics it
  touches.
- **D-B2** Keep PURCHASED as the retired column; Bike.purchase_date then has only a historical mapping: that gap is named
  in B4 and in `docs/help/README.md`'s gap list.
- **D-B3, extended** Dated before the sign-off (8 December, before 13:00) is everything that is not a change since it: the
  two notes, the source comments (D-B4), and the two new systems WEATHER and DOCK_FEED with their imports, GPS data and
  WIND_DIR's not needed. After the sign-off (9 December) only BOOKING's and FLEET's re-imports and Alex's two mapping
  changes. Compare with Stage 1 sign-off then shows only those; step 2 reports how many lines and M3's walk-through
  follows it.
- **D-B4** Source comments on RENTAL and CUSTOMER (made up, plausible), so B1's «From the source:» shows.
- **D-B5** Chapters C and D's greyed topics read «Help 2b».
- **D-B6** No new "?" in this slice.

**Technical (Claude's):** D-T1 (B8 on *Topic: Source systems*), D-T2 (the logical Rental as the fifth card on *Topic:
Re-import*), D-T4 (the re-imports through the app's own import command, fixed ids and times, "8 December → baseline → 9
December", a test checking the story against the engine) as proposed. **D-T3 changed:** a full run after step 2 and at
the closing (the seed touches every help and example spec), none after step 3.

## 11. Step 2 (11 December 2026): the example's additions and Help 1's texts

**The builder** (`src/compose/example-seed.ts`): the rows as they stood at the sign-off (`addExampleModel`), the star, the
baseline by the ordinary rule (`baselineContentOfRows`, a copy), then what came after it (`addExampleLaterChanges`,
`src/data/example/later.ts`), the document and the catalog. `src/data/example/imports.ts` writes a system's tables back as
InfoMapper's standard (`standardText`) or a SQL Server script (`ddlText`) and records a first import with the engine's
counts (`addFirstImport`: `buildPlan` on an empty workspace, `planCounts`).

**Before the sign-off (8 December):**

| System | Import | Summary (the engine's) |
| --- | --- | --- |
| BOOKING | `query`, «pasted query result», 09:00 UTC | 4 new tables, 28 new columns, 2 new relationships |
| FLEET | `file`, `FLEET.csv`, 09:00 UTC | 2 new tables, 6 new columns |
| WEATHER | `file`, `weather-columns.csv`, 11:00 UTC | 1 new table, 7 new columns (DAILY_WEATHER, a `csv` file; WIND_DIR not needed) |
| DOCK_FEED | `query`, «pasted query result», 11:15 UTC | 1 new table, 6 new columns (STATION_STATUS; LAT, LON GPS data) |

GPS data (own, code `GPS`, «Latitude or longitude of a place, in decimal degrees.»); the comments on CUSTOMER («Customers
with an account in the booking app.») and RENTAL («One row per rental, written when the bike is taken.»); the notes on
RENTAL and RENTAL.STATUS_CD (11:30 UTC); the project *Learn: B Sources* (between A and C) with *Topic: Source systems*
(eight tables) and *Topic: Re-import* (CUSTOMER, STATION, BIKE, RENTAL, then the logical Rental).

**After it (9 December), through the app's own commands:**

| What | Summary / result |
| --- | --- |
| BOOKING's re-import, `ddl`, «booking-dbo.sql (translated)», 10:00 UTC | 1 new column, 1 renamed column, 1 missing from source, 2 to resolve |
| FLEET's re-import, `file`, `FLEET.csv`, 10:30 UTC | 1 changed column, 1 missing from source, 2 to resolve (2 high) |
| `retireChange` on BIKE.PURCHASED, 11:00 UTC | «Retired: kept as historical», by Alex |

The changes: BOOKING *Column left the source* (normal, open) dbo.CUSTOMER.CREATED_BY «Not in the file. Was varchar(30).»;
*New column to decide* (normal, open) dbo.STATION.CAPACITY «New in the source, int.»; FLEET *Business key column changed*
(high, open) Sheets.BIKE.SERIAL_NO «The approved mapping to Bike.serial_number went back to review: business key column
changed type, varchar(16) → varchar(20).»; *Column left the source* (high, resolved) Sheets.BIKE.PURCHASED «Not in the
file. Was date, with 1 mapping.». STATION_NAME renamed STATION_NM, its mapping kept; CREATED_AT moved from place 10 to 9,
as a DDL re-import places it.

**Compare with Stage 1 sign-off: 9 lines** (Added 3, Changed 6): Customer.phone; CUSTOMER.PHONE → Customer.phone;
BOOKING · STATION.CAPACITY; the mapping into Bike.serial_number (status); into Rental.status (status, source columns,
rule); CUSTOMER.CREATED_BY (missing from source: no → yes); STATION.STATION_NM (name); BIKE.PURCHASED (missing from
source); BIKE.SERIAL_NO (type varchar(16) → varchar(20)). The baseline's content gained only the before-the-sign-off
additions (the two systems, two tables, 13 columns, GPS data and its links, the comments, the notes, project B) and the
two foreign key flags below.

**Found in step 2, not in step 1:** the seed marked RENTAL.END_STATION_ID and CUSTOMER.REFERRED_BY as foreign keys,
although BOOKING declares no key on them. An import sets the flag only for a declared key (`standard.ts`, `is_foreign_key:
!!fkName`), so the DDL re-import would have changed both («foreign key: yes → no», two more Compare lines and two changed
columns). The seed now says what an import makes: no flag. Consequence: RENTAL's Data Vault reading counts END_STATION_ID
as descriptive: «Satellite with 7 descriptive columns» (was 6); M6 changed (below), and B8's step 2 will say 7.
`tests/example-story.test.ts` replays the four first imports into an empty workspace and finds exactly the seed's tables,
columns and keys.

**Help 1's texts changed** (`src/domain/help/topics.ts`):

| Topic | Now |
| --- | --- |
| a_projects walk 3 | «Five projects, one per help chapter: Learn: A Getting started, Learn: B Sources, Learn: C The logical model, Learn: D Mappings, Learn: G InfoCube.» |
| a_panels walk 4 | «Four systems: BOOKING with CUSTOMER, STATION, RENTAL and CODE, DOCK_FEED with STATION_STATUS, FLEET (an Excel file) with BIKE and BIKE_MODEL, and WEATHER with DAILY_WEATHER.» |
| a_show walk 5, related | «The same check, as one line in Model checks: Dimensions without an unknown member; and a second one since FLEET's re-import, Approved feeds over logical attributes not yet covered: Bike.serial_number → Dim Bike.serial_number.»; related «the example's unknown member check». The Role-playing canvas still shows one check (seen). |
| m_baselines walk 2, 4 | «Nine changes since the sign-off. Alex's two in the model: … And what the re-imports of 9 December brought: the mapping BIKE.SERIAL_NO → Bike.serial_number back In review, the new column STATION.CAPACITY, STATION_NAME renamed STATION_NM, CREATED_BY and PURCHASED missing from the source, and SERIAL_NO's new type.»; «… so it shows none of these changes.» Step 3 (filter «status») unchanged: it still finds Rental.status only. |
| m_foureyes intro, walk 4 | «Three mappings still wait for Sam.»; «Find the other mappings in review.» → «RENTAL.STATUS_CD → Rental.status on the canvas Topic: Transformation, Alex's other change since the baseline Stage 1 sign-off, and BIKE.SERIAL_NO → Bike.serial_number, sent back to review when FLEET's re-import changed its business key column's type. Whoever changed them cannot approve them: Alex wrote both changes and ran the import.» |
| m_dv2 walk 3 | «… and a satellite with 7 descriptive columns.» |

`docs/help/README.md`: the sources' story, project B, the new deliberate gaps (D-B1, D-B2), and a note for Help 2b's "A
relationship to itself" on REFERRED_BY's flag. D-B5 («Help 2b» on C and D) goes with chapter B leaving `HELP_SOON` in
step 3.

**Tests:** `tests/example-seed.test.ts` (Compare's nine lines, 4 systems and 8 tables, five projects, WIND_DIR not
needed, the gaps); `tests/example-story.test.ts` (new: the imports and their summaries, the changes, the columns' states,
the review reason, GPS data, notes and comments, the replay). Lint, typecheck and `npm test` (3,121 passed) pass.

**The full run** (D-T3, after step 2): [E2E run 48782197346](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48782197346)
on `ba6c72c` (contains `dev`'s head `062a2d5`), 12:25 to 12:38 UTC, 12 min 40 s wall-clock: **1,213 passed, 0 failed, 17
skipped, 0 flaky, no expected failures.** Its parts (minutes, server heap peak in MB): 1: 9.6, 1,499 · 2: 8.3, 1,657 · 3: 4.5,
1,370 · 4: 5.6, 1,452 · 5: 3.0, 1,151 · 6: 5.4, 1,477 · 7: 4.7, 1,481 · 8: 3.5, 846 · 9: 8.8, 1,214 · 10: 3.7, 1,041 ·
11: 5.5, **1,664** · 12: 4.2, 1,343 · 13: 4.7, 1,362 · 14: 3.5, 1,064 · 15: 3.3, 1,298 · 16: 5.3, 1,356 · 17: 9.5, 1,296 ·
18: 1.9, 791 · 19: 5.0, 1,612 · 20: 5.3, 1,281 · 21: 2.3, 911 · 22: 8.9, 1,348. The highest peak is part 11's 1,664 MB,
under the heap rule's 1,700 MB.

## 12. Step 2 accepted; END_STATION_ID a Link key; step 3 (11 December 2026)

**Łukasz's decision (11 December 2026):** RENTAL.END_STATION_ID is classified **Link key**, with the other classifications
before the sign-off (`seed.ts`: the flag `LK`, written at 09:00 UTC on 8 December). RENTAL's Data Vault reading then
says «Link key END_STATION_ID with no relationship known: which table does it point to?» and its satellite keeps 6
descriptive columns. Compare with Stage 1 sign-off still shows the 9 lines of §11 (the link is in the baseline's content;
`tests/example-seed.test.ts`); `tests/example-story.test.ts` checks RENTAL's, BIKE's and STATION_STATUS's readings and
the link's date. M6 (Data Vault 2.0 mode) is back at 6, with the new line: «…, «Link key END_STATION_ID with no
relationship known: which table does it point to?», and a satellite with 6 descriptive columns.»

**Step 3:** B1 to B8 in `HELP_TOPICS` (`src/domain/help/topics.ts`, between A and C), from `help-2a-topics.md` word for
word but the changes below; `HelpTarget` gains `system` (`?system=`) and `column` (`?row=`), `places.ts` their words («the
system BOOKING», «the column CUSTOMER.CUST_NO»); chapter B left `HELP_SOON` (67 still to come), C and D say «Help 2b»
(D-B5); Help 1's related topics that are active now are links (a_panels «Importing sources», keys «Classifications», m_dv2
«Classifications» and «The Data Vault reading of a table»); `docs/help/README.md` (the 30 active topics, the backlog of
67, «Help 2b» in the notes for later help slices).

**Changes to the accepted texts** (the app wins; step 1's, accepted on 11 December, and those the click-through found):

| Topic | Accepted | In the app | Why |
| --- | --- | --- | --- |
| B1 how 1 | «a table's count chip says how many columns it has» | «a table shows its column count, a file its format» | a file shows «csv file» (`tree-data.ts:240`) |
| B1 how 2 | «Click a system's name (or its open button)» | «Open a system's panel with the ⋯ button beside its name: … A red count after the name is its open changes to resolve.» | the name folds the system (`left-panel.tsx:396-422`) |
| B1 how 3 | «`Add all to this canvas` adds all its tables» | «A table's `Feeds entities` places the entities it feeds with `Add all to this canvas`.» | `source-panels.tsx:189-224` |
| B1 walk 2 | «BOOKING (`dbo`, four tables), FLEET (`Sheets`, two), WEATHER (one) and DOCK_FEED (one)» | «BOOKING (⟦booking.dbo⟧, four tables), DOCK_FEED (⟦dockfeed.public⟧, one), FLEET (⟦FLEET.xlsx.Sheets⟧, two) and WEATHER (⟦open-data.weather⟧, one). BOOKING and FLEET carry a red count …» | the tree sorts systems by name and heads a schema with its database (click-through) |
| B1 walk 3 | «Click BOOKING.» → «`Changes to resolve (2)` and `Imports (2)`, the first of 8 December and the re-import of 9 December» | «Open BOOKING's panel with its ⋯ button.» → ««4 tables, 29 columns, 26 mapped, 1 missing from source», `Changes to resolve` (2) and `Imports` (2): the re-import of 9 December, then the first import of 8 December.» | the counts line; newest first |
| B1 walk 4 | «`From the source:` and the `Note`» | ««912,400 rows · From the source: One row per rental, written when the bike is taken.», the `Note` …» | the comment is D-B4's; the row count stands before it |
| B1 walk 5 | «Click DAILY_WEATHER.» | «Click the card DAILY_WEATHER.» → ««Source file (csv) of WEATHER», and under `Feeds entities` …» | a file's kind line |
| B1 related | «Mappings: Direct copy» | «Direct copy» | the topic's title |
| B2 how 1 | «Open the wizard from the Sources tab … *"Three steps: …"*» | «An Owner, Admin or Modeler opens the wizard with `Import sources…` …: «Import sources into …», in three steps, `Source`, `Scope` and `Review changes`. Nothing is written until you import.» | the sentence is the dialog's screen-reader description (`import-wizard.tsx:189`) |
| B2 how 4 | «*"Suggestions only. Untick what does not fit …"*» | the whole sentence | `review-step.tsx:463` |
| B2 how 5, note 1 | «Import.»; «until you press Import:» | «`Import into {system}`.»; «until you press Import into.» | `import-wizard.tsx:234` |
| B2 walk 2 | «the query of 8 December, and the DDL re-import of 9 December» | newest first, with their labels «booking-dbo.sql (translated)», «pasted query result» | the panel's order and labels |
| B2 walk 4 | «Click WEATHER and DOCK_FEED.» → «a CSV file and a PostgreSQL query, both new systems» | «Open WEATHER's and DOCK_FEED's panels.» → «One import each, both on 8 December: …» | the ⋯ button; D-B3 dates them before the sign-off |
| B2 walk 5 | «Not offered: the example is read-only.» | «Not offered, and neither is `Import sources…`: …» | `left-panel.tsx:381` |
| B3 how 4 | the actions | adds `Decide column by column` | `texts.ts:51` |
| B3 walk 2 | «Business key column changed type, varchar(20) → varchar(30). Hash keys built on it change too.» | «One, `High`: … «The approved mapping to Bike.serial_number went back to review: business key column changed type, varchar(16) → varchar(20).» No action buttons: the example is read-only.» | F2, F5; a Reader gets no actions |
| B3 walk 3 | «Click the mapping it names.» → «back `In review`: Sam has to approve it again.» | «Click Sheets.BIKE.SERIAL_NO on the card, then its mapping under Feeds.» → «… back `In review`, with «Sent back to review after a source change: …» Sam has to approve it again. Until then InfoCube's model check … names Dim Bike.serial_number» | the label opens the column; the mapping panel's line (click-through); D-B1's gap named |
| B3 walk 4 | «Read the resolved history.» | «Open 1 resolved change.» → «BIKE.PURCHASED: `Column left the source`, «Retired: kept as historical», by Alex Modeller.» | the history is folded |
| B3 walk 5 | CREATED_BY «Was varchar(50), with 0 mappings.» | «Not in the file. Was varchar(30).» | F5; no mapping, no words on mappings |
| B3 rules | business key row | adds the text without a mapping («… Hash keys built on it change too.») | `texts.ts:69-70` |
| B4 how 2 | «the tree strikes it through and its tooltip starts *Missing from source.*» | «the card strikes the row through; in the Sources tab its table shows a dot: «Some columns are missing from source.»» | the tree lists tables (`left-panel.tsx:892`) |
| B4 how 3 | «*"Back in the source on {date}"*» | «… its change to resolve settles itself: «Back in the source on {date}».» | a resolution (`texts.ts:102-104`) |
| B4 walk 2 | «CREATED_BY: *missing*» | adds «(it was marked not needed already; its panel shows both)» | slice 48's G7 |
| B4 walk 3 | «PURCHASED: *retired*» | adds «… the project's Model consistency lists Bike.purchase_date under «Attributes without an active source»: kept on purpose.» | D-B2's gap named |
| B4 walk 4 | «Select DAILY_WEATHER on Topic: Source systems.» | «Open Topic: Source systems and select DAILY_WEATHER.» | another canvas |
| B5 walk 2 | «FK_RENTAL_CUSTOMER (CUST_ID → CUSTOMER) and …» | «Two: CUST_ID → dbo.CUSTOMER, named FK_RENTAL_CUSTOMER, and START_STATION_ID → dbo.STATION, named FK_RENTAL_START_STATION.» | the panel's rows (click-through) |
| B5 walk 3 | «No relationship: BOOKING does not declare that foreign key.» | adds «It is classified `Link key`, so the Data Vault reading asks which table it points to.» | Łukasz's decision of 11 December |
| B5 walk 4 | «Both station references are there, with their roles» | «`Relationships` lists both station references, «Station starts Rental» and «Station ends Rental», each with its role (Start station, End station) …» | the entity panel lists sentences (click-through); D-T2 put Rental on the canvas |
| B6 how 1–3 | «pick from the list»; the groups mixed; «(Owners and Admins, in Metadata conventions)» | «press the ones that apply»; the groups per column and per table; «… where Owners, Admins and Modelers add …» | toggles; `classifications.ts:57-75`; `model.edit` |
| B6 walk 2, 4, 5 | «*Business key*»; «*GPS data*»; «GPS data under the workspace's own list» | «`Business key` pressed»; «GPS data under `This workspace`»; «Press Edit the list….» → «Metadata conventions: GPS data among the columns' classifications, marked own, code GPS, used 2×, with its definition …» | the tab's list (click-through) |
| B6 related | «Personal data» | dropped | no such topic |
| B7 how 4 | «printed in InfoDocumenter's documents [CC: check]» | «printed by InfoDocumenter's `Source tables` and `Classification register` sections» | `sections-sources.ts` |
| B7 walk 1–3 | step 1 «The table RENTAL», step 3 «Select STATUS_CD» | step 1 «The column STATUS_CD of RENTAL», step 2 its note, step 3 «Click the card RENTAL's header.» → its note beside the source's comment | the place is the column; «D2's rule» named as «the Transformation's rule» |
| B8 walk 1 | «The table RENTAL on Topic: Re-import.» | «… on Topic: Source systems.» | D-T1 |
| B8 walk 2 | «*Hub on RENTAL_NO*, *Link to CUSTOMER …*, *Link to STATION …*, and its satellite» | the five lines, the Link key's included, «Satellite with 6 descriptive columns» | the reading; Łukasz's decision |
| B8 walk 3 | «B3's change says its hash keys change too» | «the business key whose type FLEET's re-import just changed (Re-import and changes to resolve)» | F2: the change's detail is the mapping's |
| B8 walk 4 | «*"Classify columns …"* or a satellite only» | «No business key, so no hub: «Satellite with 4 descriptive columns».» | Q4's key |

**The 30 places** (`helpPlaces`, all different; the help test checks each object on its canvas):

| Ch. | Topic | Id | Kind | Opens | Arrival |
| --- | --- | --- | --- | --- | --- |
| A | Organizations and workspaces | `a_orgs` | guide | on its workspace home | – |
| A | Projects and canvases | `a_projects` | guide | on the project home of Learn: A Getting started | – |
| A | The panels and the object browser | `a_panels` | guide | on the canvas Overview: logical model, with Rental selected | `?entity=` |
| A | Search, Back and Forward | `a_nav` | guide | on the canvas Overview: logical model, with Customer.email selected | `?row=` |
| A | Show on canvas and model checks | `a_show` | guide | on the canvas Topic: Role-playing dimensions | – |
| A | Help, the "?" and the example | `a_help` | guide | on the canvas Topic: Direct copy, with CUSTOMER.FIRST_NAME → Customer.first_name selected | `?map=` |
| B | Source systems and tables | `b_systems` | guide | on the canvas Topic: Source systems | – |
| B | Importing sources | `b_import` | guide | on the canvas Topic: Source systems, with the system BOOKING selected | `?system=` |
| B | Re-import and changes to resolve | `b_changes` | term | on the canvas Topic: Re-import, with the system FLEET selected | `?system=` |
| B | Missing, back, retired and not needed | `b_states` | term | on the canvas Topic: Re-import, with the table CUSTOMER selected | `?card=source:` |
| B | Relationships between source tables | `b_rels` | term | on the canvas Topic: Re-import, with the table RENTAL selected | `?card=source:` |
| B | Classifications | `b_class` | term | on the canvas Topic: Re-import, with the column CUSTOMER.CUST_NO selected | `?row=` |
| B | Notes on tables and columns | `b_notes` | term | on the canvas Topic: Re-import, with the column RENTAL.STATUS_CD selected | `?row=` |
| B | The Data Vault reading of a table | `b_dvread` | term | on the canvas Topic: Source systems, with the table RENTAL selected | `?card=source:` |
| C | Calculated attribute | `calc` | term | on the canvas Topic: Calculated attribute, with Rental.duration_min selected | `?row=` |
| C | Keys and foreign key copies | `keys` | term | on the canvas Topic: Keys and copies, with Bike.model_code selected | `?row=` |
| D | Direct copy | `direct` | term | on the canvas Topic: Direct copy, with CUSTOMER.EMAIL → Customer.email selected | `?map=` |
| D | Transformation | `transform` | term | on the canvas Topic: Transformation, with RENTAL.STATUS_CD → Rental.status selected | `?map=` |
| D | Several inputs | `inputs` | term | on the canvas Topic: Several inputs, with the mapping into Dim Customer.full_name selected | `?ext=` |
| G | Fact type and grain | `fact` | term | on the canvas Topic: Fact and grain, with Fact Rental selected | `?entity=` |
| G | Measures and additivity | `measures` | term | on the canvas Topic: Measures, with Fact Rental.price selected | `?row=` |
| G | A dimension's history (SCD) | `scd` | term | on the canvas Topic: History (SCD), with Dim Customer selected | `?entity=` |
| G | Role-playing dimensions | `roles` | term | on the canvas Topic: Role-playing dimensions, with the relationship Start station selected | `?rel=` |
| G | Unknown member | `unknown` | term | on the canvas Topic: Unknown member, with Dim Bike selected | `?entity=` |
| G | InfoCube | `m_infocube` | module | on the project home of Learn: G InfoCube | – |
| H | InfoDocumenter | `m_infodoc` | module | on its Documentation tab | `?tab=docs` |
| I | Baselines | `m_baselines` | module | on its Baselines tab | `?tab=baselines` |
| J | InfoCatalog | `m_infocatalog` | module | in its catalog, with Customer open | `/catalog?org=…&item=` |
| D | Four-eyes approval | `m_foureyes` | module | on the canvas Topic: Direct copy, with CUSTOMER.PHONE → Customer.phone selected | `?map=` |
| L | Data Vault 2.0 mode | `m_dv2` | module | on the canvas Topic: Direct copy, with the table CUSTOMER selected | `?card=source:` |

**The click-through** (11 December, the demo server on 127.0.0.1:3001 with the example; the browser pane opens "Open in
example" in its own tab): every B topic's place and its steps were followed; what differed from the texts is in the table
above (B1 walk 2, B3 walk 3, B5 walk 2 and 4, B6 walk 5). Seen: B2's Changes view «2 tables, 0 mappings, 0 attributes»
(STATION and CUSTOMER), the classification groups General, Data Vault 2.0 and This workspace with Business key pressed on
CUST_NO, B7's two notes and the comment, the Role-playing canvas's one check and Learn: G's two.

**Tests:** `tests/help-topics.test.ts` (30 topics: 8 guides, 16 terms, 6 modules; chapter B's order; 67 still to come
with «Help 2b» on C and D; 30 places, their words, the two new kinds on their canvas; B's app words), `help-figures.test.ts`
(16 figures), `help-labels-in-topics.test.ts` (`Import into {system}`, `Re-import {system}…` built at run time),
`help.test.ts` (the README), `example-story.test.ts` (the readings). Specs: `e2e/slice-50/S50-01` (the topics, their
sections, figures, «Help 2b», the app's words, a related link), `S50-02` (the eight places in one example window),
`S50-03` (the story read-only, nothing written), `S50-04` (M3's Compare: 9 lines and the filter; A3's four systems; A2's
five projects); S50-05 is the help test and the full run. `e2e/slice-48/S48-03` counts 30 and 67, «Help 2b».

**Runs (step 3):** lint, typecheck and `npm test` (3,122 passed) pass. The help specs on the laptop (`npm run e2e --
e2e/slice-48 e2e/slice-50`): 43 passed, 1 skipped, 1 failed: S48-01 as Marek Lis, whose first page answered 500 («SyntaxError:
Unexpected end of JSON input» on the server, a read of the reseeded e2e file); the single-file check in CI,
[run 48788412586](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48788412586) on `dcde08c`, passed it three
rounds out of three: a flake of the reseed, not the slice. `npm run ui:check -- --label s50-step3 --only
help-b-term,example-system,example-column --widths 1440 --themes light,dark` (three new screens in `scripts/ui-check.ts`:
B3 with its figure, FLEET's panel by `?system=`, CUSTOMER.CUST_NO by `?row=`): no overlaps, spills, run-together words,
controls past the edge or cut text, **no text under 12 px**; targets under 24 px 6 and 3, all spaced (the change card's
label, «1 resolved change», «Edit the list…», the table chip: existing controls).

## 13. Step 3 accepted; two rows; step 4, the closing (11 December 2026)

Step 3 accepted with its 36 text changes. **Łukasz's decision (11 December 2026), option (b):** the canvas *Topic: Source
systems* is laid out in two rows of four cards, one system's tables together where they fit (BOOKING's CUSTOMER, STATION,
RENTAL, CODE; then FLEET's BIKE and BIKE_MODEL, WEATHER's DAILY_WEATHER, DOCK_FEED's STATION_STATUS), and the help test's
one-row check names it as its only exception, with this reason: «eight tables of four systems: in one row the help's
figure is too small to read, so two rows of four, one system's tables together where they fit» (`EXAMPLE_TWO_ROW_CANVASES`,
`src/data/example/seed.ts`, read by `tests/example-seed.test.ts` and `tests/help-figures.test.ts`). **Its figure at 1,440
px:** drawn 1,436 px wide, shown 818 px (57 %), the same scale as Help 1's four-card figures (*Topic: Keys and copies*,
*Topic: Fact and grain*: 1,436 → 818 px); in one row it was drawn about 3,000 px wide (about 27 %). *Topic: Re-import*
(five cards) shows at 45 % (1,816 → 818 px).

**Docs:** a note under D-100 and one under AD-46 (`docs/decisions.md`, quoted in full in the report), `docs/help/README.md`
(the exception), `CLAUDE.md` (slice 50's line, the example's builder). Nothing for `docs/known-limitations.md`.

### Manual review (Łukasz, on `dev`'s preview after the merge)

1. In a workspace of yours, press **Help** in the top bar. Chapter B lists eight topics; C and D's greyed ones say «Help 2b».
2. For each topic of chapter B, in order: click it, read it, press **Open in example**, and in the example's window follow
   **In the example** step by step; then come back to the help.
   - **Source systems and tables:** two rows on *Topic: Source systems*; the Sources tab's four systems; BOOKING's ⋯; the
     cards RENTAL and DAILY_WEATHER.
   - **Importing sources:** BOOKING's panel; its two imports; «Show what it touched on the canvas»; WEATHER's and
     DOCK_FEED's panels; no «Re-import BOOKING…».
   - **Re-import and changes to resolve** (*Topic: Re-import*: BIKE and the logical Bike): FLEET's high change;
     Sheets.BIKE.SERIAL_NO, then its mapping (In review); «1 resolved change»; BOOKING's two normal changes (its panel by
     its ⋯ in the Sources tab).
   - **Missing, back, retired and not needed** (*Topic: Column states*): CUSTOMER (CREATED_BY missing); BIKE (PURCHASED
     retired); DAILY_WEATHER and WIND_DIR on the same canvas.
   - **Relationships between source tables** (*Topic: Source relationships*): RENTAL's two keys; END_STATION_ID; the
     logical Rental.
   - **Classifications** (*Topic: Classifications*): CUST_NO; FIRST_NAME to PHONE; STATION_STATUS.LAT on the same canvas;
     «Edit the list…».
   - **Notes on tables and columns** (*Topic: Notes*, RENTAL alone): STATUS_CD's note; RENTAL's header.
   - **The Data Vault reading of a table** (*Topic: Data Vault reading*): RENTAL's five lines; BIKE; STATION_STATUS.
   - Each term topic's figure on the help page shows only its own canvas's cards; no two are the same
     (fix/help-2a-canvases, §15).
3. Once, **Baselines** (chapter I): Open in example, **Compare…** on Stage 1 sign-off: «9 changes»; filter «status»: Rental.status
   only.

The import times in a system's `Imports` are the server's local time: one hour earlier on the preview (UTC) than on the
laptop; the walk-throughs quote dates only.

**ui:check** (`npm run ui:check -- --label s50-closing --only help-b-,example-sources,example-reimport,example-booking,example-fleet,example-column --widths 1280,1440,1920 --themes light,dark`;
the screens are new in `scripts/ui-check.ts`: chapter B's eight topics on the help page, a term's figure drawn, and the
example's *Topic: Source systems*, *Topic: Re-import* with RENTAL, BOOKING's and FLEET's panels and CUSTOMER.CUST_NO):
78 screen views, **0 overlaps, 0 text out of its control, 0 words run together, 0 controls past the edge, 0 cut text, 0
pages wider than the screen, 0 texts under 12 px**; targets under 24 px only in the example's panels (2 to 6 a view), all
spaced (WCAG 2.5.8): existing controls (a change card's label, «1 resolved change», «Edit the list…», the table chip,
«Show what it touched on the canvas»).

**The full run** (the closing): [E2E run 48793536347](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48793536347)
on `f8d662e` (contains `dev`'s head `062a2d5`), 13:35 to 13:51 UTC, 15 min 24 s wall-clock: **1,217 passed, 0 failed, 17
skipped, 0 flaky, no expected failures.** Its parts (minutes, server heap peak in MB): 1: 11.0, 1,428 · 2: 12.1, 1,442 ·
3: 4.5, 1,457 · 4: 6.2, **1,484** · 5: 4.5, 1,036 · 6: 5.3, 1,418 · 7: 6.8, 1,400 · 8: 3.7, 857 · 9: 8.4, 1,266 · 10: 3.7,
1,018 · 11: 8.1, 1,043 · 12: 6.6, 1,125 · 13: 6.2, 1,229 · 14: 3.5, 908 · 15: 3.5, 1,312 · 16: 6.2, 1,280 · 17: 6.4, 1,262 ·
18: 1.8, 700 · 19: 7.9, 1,081 · 20: 7.0, 1,268 · 21: 2.5, 715 · 22: 10.0, 1,247. The highest peak is part 4's 1,484 MB, well
under the heap rule's 1,700 MB; S48-01 passed (no fix/ branch needed). Lint, typecheck and `npm test` (3,122 passed) pass
on the same code; the commits after it change only this file (`git diff --stat f8d662e..HEAD`).

## 14. Step 4 accepted; merge (11 December 2026)

Step 4 accepted; the notes under D-100 and AD-46 (§13, quoted in the step 4 report) approved by Łukasz on 11 December
2026. On his command PR #144 merges into `dev` with a merge commit, untagged until his review on `dev`; the full run on
`f8d662e` counts (only Markdown in `docs/` changed after it). An idea from the example's check went into `docs/ideas.md`
(read-only fields that look editable).

## 15. fix/help-2a-canvases: every term topic a canvas of its own (11 December 2026)

**Finding (Łukasz's review on `dev`):** chapter B's term topics B3 to B7 showed the same figure: a term topic's figure is
the whole canvas its "Open in example" opens, and five of them opened *Topic: Re-import*. **Decision, option (a):** every
term topic gets its own canvas, as in Help 1.

**The canvases** (Learn: B Sources, in topic order, one row each, all dated before the sign-off; Compare with Stage 1
sign-off still lists nine changes): *Topic: Re-import* (BIKE, the logical Bike; B3, FLEET's panel), *Topic: Column states*
(CUSTOMER, BIKE, DAILY_WEATHER; B4, the table CUSTOMER), *Topic: Source relationships* (CUSTOMER, STATION, RENTAL, the
logical Rental; B5, the table RENTAL), *Topic: Classifications* (CUSTOMER, STATION_STATUS; B6, the column CUSTOMER.CUST_NO),
*Topic: Notes* (RENTAL; B7, the column RENTAL.STATUS_CD), *Topic: Data Vault reading* (RENTAL, BIKE, STATION_STATUS; B8,
the table RENTAL). *Topic: Source systems* stays B1's and B2's, the only two-row exception. The old *Topic: Re-import*'s
CUSTOMER, STATION and RENTAL cards and the logical Rental are gone from it.

**The text changes** (`src/domain/help/topics.ts`):

| Topic | Step | Was | Now |
| --- | --- | --- | --- |
| B3 | 5 | «Open BOOKING's panel.» | «Open BOOKING's panel with its ⋯ button in the Sources tab.» (no BOOKING table on the canvas any more) |
| B4 | 1 | «The table CUSTOMER on Topic: Re-import.» | «… on Topic: Column states.» |
| B4 | 4 | «Open Topic: Source systems and select DAILY_WEATHER.» | «Select DAILY_WEATHER.» |
| B5 | 1 | «The table RENTAL on Topic: Re-import.» | «… on Topic: Source relationships.» |
| B6 | 1 | «The column CUSTOMER.CUST_NO on Topic: Re-import.» | «… on Topic: Classifications.» |
| B6 | 4 | «Open Topic: Source systems and select STATION_STATUS.LAT.» | «Select STATION_STATUS.LAT.» |
| B7 | 1 | «The column STATUS_CD of RENTAL on Topic: Re-import.» | «… on Topic: Notes.» |
| B8 | 1 | «The table RENTAL on Topic: Source systems.» | «… on Topic: Data Vault reading.» |

The words under "Open in example" follow the canvases' names (B4 to B8).

**The help test:** `tests/help-figures.test.ts` refuses two term topics on one canvas (Help 1's ten and chapter B's six:
sixteen canvases); a figure of one card (*Topic: Notes*, RENTAL alone) is exempt from the landscape check, since one card
is taller than wide. `tests/example-story.test.ts` checks the seven canvases' cards and dates; S50-02 and S50-03 follow
the new places.

**Runs:** lint, typecheck, `npm test` (3,124 passed); ui:check of chapter B on the help page at 1,440 px light and dark
(16 views, 0 issues, 0 texts under 12 px); slice 48's and 50's specs locally (44 passed, 1 skipped). The first full run
([48818321822](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48818321822)) failed one test outside the
help, `fixes/settle-page-not-answering.spec.ts` (8,540 ms against its 6,000 ms bound); its single-file check
([48822182935](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48822182935)) passed 3 of 3: a flake. The
second full run ([48822839191](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48822839191)) on `783c289`:
**1,217 passed, 0 failed, 0 flaky, 17 skipped**, 16 min 33 s. Part 22's heap peaked at 1,742 and 1,731 MB in the two
runs: the heap rule cuts it on its own `chore/` branch.

## 16. Accepted and tagged (11 December 2026)

Łukasz reviewed Help 2a on `dev` on 11 December 2026 («Teraz jest bardzo ładnie») and accepted slice 50. On his command
the annotated tag `slice-50` (object `34cb834`) is on `54ca6e5`, the merge of fix/help-2a-canvases into `dev`, which
completes the slice: «Slice 50 - Help 2a: chapter B, Sources (8 topics, the example's sources story, one canvas per term
topic; notes under D-100 and AD-46). Accepted by Lukasz on dev on 11 December 2026.» After it, chore/e2e-part-22
(`37a5a64`) cut the full run's part 22 at `slice-48` under the heap rule (twenty-three parts).
