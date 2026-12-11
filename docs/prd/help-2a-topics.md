# Help 2a, chapter B: Sources (8 topics)

Status: **draft for Łukasz** (11 December 2026). Help 2 split by Łukasz on 11 December ("Podoba mi się ten pomysł"):
Help 2a = chapter B, Help 2b = the rest of C and D. Same form as Help 1 (`claude/help-1-topics-v2.md`, section "The form").
Written from `dev` at `522c053`; labels and messages read in the code (`src/app/_panels/import/*`, `source-panels.tsx`,
`system-panel.tsx`, `source-changes.tsx`, `src/domain/source-changes/texts.ts`, `src/domain/import/plan.ts`,
`src/domain/model/data-vault-reading.ts`). **[CC: check]** marks what CC confirms; **[seed]** what the example needs.

## The example's story for chapter B (to approve first)

The example is read-only, so nobody can run the import wizard in it. Instead the example **has already been imported and
re-imported**, and the topics read what that left behind: the systems' imports, the changes to resolve, the columns'
states. One coherent story, after the baseline *Stage 1 sign-off* (8 December, 13:00):

| When | Who | What | What it leaves in the example |
| --- | --- | --- | --- |
| 8 Dec, before the sign-off | Alex | First imports of **BOOKING** (a query on SQL Server) and **FLEET** (InfoMapper's CSV standard, from the Excel file) | Today's six tables; each system's `Imports` list starts with them |
| 9 Dec | Alex | **BOOKING re-import** (a DDL script), whole schema `dbo` | STATION.STATION_NAME renamed STATION_NM (a rename keeps its mapping); STATION gets a new column **CAPACITY** → *New column to decide*; CUSTOMER.CREATED_BY is gone → *Column left the source* (no mapping: normal), marked missing from source |
| 9 Dec | Alex | **FLEET re-import** (CSV standard) | BIKE.SERIAL_NO varchar(20) → varchar(30): *Business key column changed* (high); its approved mapping to Bike.serial_number goes back to review; BIKE.PURCHASED is gone → *Column left the source*, which Alex settles with *Retire: keep as historical* (resolved history) |
| 9 Dec | Alex | New system **WEATHER** (a CSV file, the city's open data): table DAILY_WEATHER | Seven columns; WIND_DIR **marked not needed**; all others not used yet (Help 2b's Weather entity uses them) |
| 9 Dec | Alex | New system **DOCK_FEED** (a query on PostgreSQL): table STATION_STATUS | Columns STATION_CD, TS, BIKES_DOCKED, DOCKS_FREE, LAT, LON; LAT and LON classified with the workspace's own classification **GPS data** |
| 9 Dec | Alex | Notes | A table note on RENTAL ("loaded every night at 02:00 from the booking app's replica; rentals still running have END_TS empty"); a column note on RENTAL.STATUS_CD ("three letters; see CODE, category RENTAL_STATUS") |

**Open on purpose** (each named by its topic): STATION.CAPACITY to decide, CUSTOMER.CREATED_BY left the source, the
business key change on BIKE.SERIAL_NO with its mapping back in review. **Not a gap:** RENTAL.END_STATION_ID has no
declared foreign key in BOOKING, so no source relationship; B5 explains why the app does not draw one by hand.

**Why these and not the coverage map's first idea** (EMAIL renamed, PHONE removed): CUSTOMER.EMAIL and CUSTOMER.PHONE are
the places of Help 1's D1, A4, A6, M4 and M5; changing them would break five accepted walk-throughs. STATION_NAME,
CREATED_BY and PURCHASED are cited by no Help 1 topic. [CC: check that no Help 1 walk-through names them]

**New project and canvases** [seed]: *Learn: B Sources* with *Topic: Source systems* (one card per table of the four
systems) and *Topic: Re-import* (CUSTOMER, STATION, BIKE, RENTAL with its note).

**Compare with Stage 1 sign-off** then also shows the source changes. [CC: check what Compare lists for source tables and
columns, and update M3's walk-through if its "three lines" change]

---

### B1 Source systems and tables (`b_systems`, guide)

**Lead.** A source system is where data comes from: a database, an application, a file. Its tables and columns are the
physical side of every mapping.

**Why it matters.** A logical model that does not know its sources is a wish list. Mapping each attribute to a real
column, with its real type, shows what can be built, what is missing and what changes when a source changes. InfoMapper
keeps the sources as they are described (by an import, never typed into the model by guesswork) so the description can
be checked against the source again later.

> **Rule of thumb.** One source system per thing you import from: a database, an application's export, a file. Its schemas
> and tables come with the import.

**How to use it.**
1. The object browser's `Sources` tab lists the systems, their schemas and their tables; a table's count chip says how
   many columns it has.
2. Click a system's name (or its open button) for its panel: its counts, `Re-import {system}…`, `Changes to resolve`
   and its `Imports`.
3. Drag a table onto the canvas, or click it, for a card with its columns; `Add all to this canvas` adds all its tables.
4. A table's panel: `From the source:` (the source's own comment), your `Note`, `Columns and where they go`,
   `Relationships between source tables`, `Feeds entities`.
5. A column's panel: its type, `Classifications`, your `Note`, and `Feeds`: the mappings that read it.
6. A table the import has not brought yet can be added by hand with `New source table`: a name and its columns, one per
   line (*"A name and a type; lines pasted from CREATE TABLE work too."*).

**In the example.**
1. **Open the example on this topic.** → The canvas *Topic: Source systems* in *Learn: B Sources*, nothing selected.
2. **Look at the Sources tab.** → Four systems: BOOKING (`dbo`, four tables), FLEET (`Sheets`, two), WEATHER (one) and
   DOCK_FEED (one).
3. **Click BOOKING.** → Its panel: the counts, `Changes to resolve (2)` and `Imports (2)`, the first of 8 December and the
   re-import of 9 December. [CC: check the counts]
4. **Click the card RENTAL.** → `From the source:` and the `Note` *"loaded every night at 02:00 …"*; under `Columns and
   where they go`, each column with the attribute it feeds.
5. **Click DAILY_WEATHER.** → `This table does not feed any entity yet.`: it waits for Help 2b's Weather.

**Open in example:** *Topic: Source systems*, nothing selected. [new canvas]

**Good to know.**
- **A source table is never deleted by an import.** A table or column that is gone is marked missing from source, so its
  mappings and history stay.
- **The source's comment and your note are separate.** A re-import refreshes the comment and never touches your note.

**Related topics.** Importing sources · Re-import and changes to resolve · Classifications · Mappings: Direct copy.

### B2 Importing sources (`b_import`, guide)

**Lead.** The import wizard reads a description of a source (a file, a query's result or a DDL script) and adds or
updates its tables and columns in three steps, writing nothing until you import.

**Why it matters.** Typing tables and columns by hand is slow and wrong the day the source changes. An import takes the
description from the source itself, and the same import repeated later tells you exactly what changed: new, changed,
renamed and gone columns, and which mappings they touch.

> **Rule of thumb.** Import a whole schema when you can: the wizard can then tell a column that left from one that was
> simply not in the file.

**How to use it.** (an Owner, Admin or Modeler)
1. Open the wizard from the Sources tab, or from a system's panel with `Re-import {system}…`. *"Three steps: source,
   scope, review changes. Nothing is written until you import."*
2. **Source.** `Into which system?`: `An existing system` or `A new system`. Then `Where does the description come from?`:
   - `A file`: *"CSV in InfoMapper's standard"*: one row per column, the columns' names as the standard lists them;
   - `A query on the database`: *"We give the query; you run it"*: choose the `Database` (SQL Server, PostgreSQL, Oracle;
     Snowflake and Databricks later), run the query, paste or load the result;
   - `DDL scripts`: *"CREATE TABLE scripts, translated to the standard"*: CREATE TABLE, ALTER TABLE … ADD, COMMENT ON,
     MS_Description.
3. **Scope.** `What is missing from the source?`: *"Anything in the imported schemas that is not in the file"* (for a full
   snapshot of a schema) or *"Only columns of the tables in the file"* (for a file with a few tables).
4. **Review changes.** New, changed, renamed and missing tables and columns, the mappings they touch, `Relationships
   between source tables`, `Suggested classifications` (*"Suggestions only. Untick what does not fit …"*) and `Warnings`.
   A rename is offered where a column looks moved: *"A rename keeps its mappings, classifications and notes."*
5. Import. The system's panel lists it under `Imports`, with `Show what it touched on the canvas`.

**In the example.**
1. **Open the example on this topic.** → BOOKING's panel on *Topic: Source systems*. [new place kind: a source system
   selected; CC: check its arrival]
2. **Read Imports.** → Two: the query of 8 December, and the DDL re-import of 9 December by Alex Modeller.
3. **Press Show what it touched on the canvas on the re-import.** → The Changes view: STATION and CUSTOMER marked.
4. **Click WEATHER and DOCK_FEED.** → One import each: a CSV file and a PostgreSQL query, both new systems.
5. **Look for Re-import BOOKING….** → Not offered: the example is read-only. [CC: check]

**Open in example:** BOOKING's panel on *Topic: Source systems*.

**Good to know.**
- **Nothing is written until you press Import:** leave the wizard at any step and nothing changed.
- **Your classifications and notes survive every re-import;** the source's comment is refreshed.
- **A partial file with "anything in the imported schemas" marks everything else as missing.** Use the second scope for a
  few tables.

**Related topics.** Source systems and tables · Re-import and changes to resolve · Missing, back, retired and not needed ·
Classifications.

### B3 Re-import and changes to resolve (`b_changes`, term)

**Lead.** A re-import compares the source with what the model knows and leaves a list of changes to resolve on the
system's panel: each with its severity, what it touches and the actions that settle it.

**The problem.** A source changes under the model: a column disappears, a new one arrives, a key widens. Silently applied,
the change breaks mappings that were approved and documents that were signed. Ignored, the model drifts from the source.
The app takes the change in, but makes every consequence a decision for a person.

> **Rule of thumb.** High first: a change on an approved mapping or a business key. Normal ones can wait, not forever.

**How to do it in InfoMapper.**
1. Before the import, the review step says what will be raised, e.g. *"After the import, 3 changes to resolve, 1 of them
   high. They wait on BOOKING's page until you decide …"*.
2. Open the system's panel: `Changes to resolve (n)`, high first, then oldest.
3. Each change has a kind:
   - `Column left the source` / `Table left the source`
   - `New column to decide` / `New table to decide`
   - `Mapping no longer fits the source`
   - `Business key column changed`
   - `Rule updated for a renamed column`
4. Choose an action: `Retire: keep as historical`, `Move its mappings…`, `Delete…`, `Map to an attribute…`, `Not needed`,
   `Already mapped: settle`, `Approve the mapping again`, `Leave it in review`, `Acknowledge`. A form shows what happens
   before anything does; every action is one undo step.
5. Settled changes move to the resolved history, e.g. *"Retired: kept as historical"*.

**In the example.**
1. **Open the example on this topic.** → FLEET's panel on *Topic: Re-import*.
2. **Read Changes to resolve.** → One, high: *Business key column changed* on BIKE.SERIAL_NO: *"Business key column changed
   type, varchar(20) → varchar(30). Hash keys built on it change too."*
3. **Click the mapping it names.** → SERIAL_NO → Bike.serial_number is back `In review`: Sam has to approve it again.
4. **Read the resolved history.** → BIKE.PURCHASED: *"Retired: kept as historical"*, settled by Alex.
5. **Open BOOKING's panel.** → Two normal changes: *New column to decide* STATION.CAPACITY (*"New in the source, int."*)
   and *Column left the source* CUSTOMER.CREATED_BY (*"Not in the file. Was varchar(50), with 0 mappings."*).
   [CC: check the exact details]

**Open in example:** FLEET's panel on *Topic: Re-import*. [CC: arrival for a system]

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A column with an approved mapping leaves the source | *Column left the source*, high |
| A column without one leaves | The same, normal; the column is marked missing from source |
| A business key column changes type | *Business key column changed*, high; its approved mappings go back to review: *"… went back to review: business key column changed type, … → …."* |
| A mapping's column no longer fits its attribute's type | *Mapping no longer fits the source*, high; back to review |
| A renamed column appears in a rule | *Rule updated for a renamed column*, normal |
| Four-eyes is on | *"You changed or imported these last, so someone else has to approve them."* |

**Common mistakes.**
- **Deleting what left the source.** Delete only what never mattered; retire what had mappings, so history and documents
  still explain it.
- **Approving again without reading why.** The change's detail says what moved; check the type and the rule first.
- **Leaving New column to decide open for months.** Decide: map it, or mark it not needed.

**Related topics.** Importing sources · Missing, back, retired and not needed · Four-eyes approval · The Data Vault
reading of a table.

### B4 Missing, back, retired and not needed (`b_states`, term)

**Lead.** A source column has a state besides its mappings: present, missing from source, back in the source, retired
(historical) or marked not needed.

**The problem.** "Not used" can mean four different things: not decided yet, deliberately not needed, gone from the
source, or gone and kept for history. A reviewer, an auditor or the next modeller cannot tell them apart unless the model
says which.

> **Rule of thumb.** Every unused column is a decision waiting: map it, or say it is not needed.

**How to do it in InfoMapper.**
1. In a table's panel, `Columns and where they go` shows each column's attribute, or *missing*, *retired*, *not needed*,
   or *not used*.
2. Missing from source: set by an import; the panel says *"Missing from source since {date}"*; the tree strikes it
   through and its tooltip starts *"Missing from source."*.
3. Back in the source: a later import finds it again: *"Back in the source on {date}"*.
4. Retired: a change settled with `Retire: keep as historical`: *"Retired: historical since {date}"*. *"Retiring keeps the
   history instead; in Data Vault the column stays in its satellite."*
5. Not needed: a column's panel shows `Marked not needed` and `Mark as needed`. It is never final.

**In the example.**
1. **Open the example on this topic.** → The table CUSTOMER on *Topic: Re-import*.
2. **Read Columns and where they go.** → CREATED_BY: *missing*.
3. **Select BIKE.** → PURCHASED: *retired*.
4. **Select DAILY_WEATHER on Topic: Source systems.** → WIND_DIR: *not needed*; the others *not used*, waiting for Help
   2b's Weather.
5. **Select WIND_DIR.** → `Marked not needed`; `Mark as needed` is not offered in the read-only example.

**Open in example:** *Topic: Re-import*, the table CUSTOMER selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| An import's scope covers a schema and a column is not in the file | Missing from source since that day; a change to resolve |
| The scope is only the file's tables | Columns of other tables are left alone |
| A missing column comes back | *"Back in the source on {date}"*; its mappings and notes are still there |
| A missing column is retired | *"Retired: historical since {date}"*; kept with its mappings for history |
| A column is marked not needed | Shown in the table's list; `Mark as needed` undoes it |

**Common mistakes.**
- **"Not used" left as an answer.** It says nothing; mark not needed what you decided against.
- **Retiring a column that is only renamed.** Accept the rename in the review instead: it keeps the mappings.

**Related topics.** Re-import and changes to resolve · Importing sources · Notes on tables and columns.

### B5 Relationships between source tables (`b_rels`, term)

**Lead.** The foreign keys the source declares, imported with its tables: which table's column points to which.

**The problem.** To map a logical relationship (a rental belongs to a customer) you need to know how the source joins
its tables. A foreign key declared in the source is a fact; one guessed from column names is not, and the next import
would not know it.

> **Rule of thumb.** A source relationship is what the source declares. What it does not declare, the logical model says.

**How to do it in InfoMapper.**
1. A table's panel lists `Relationships between source tables`: each by its name, from its columns to the other table.
2. They come from an import: the review step shows them under `Relationships between source tables`, new or *"No longer
   declared in the source"*.
3. *"None known. They come from foreign keys in an import."* There is no way to draw one by hand. [CC: check]
4. Where the source does not declare a key, draw the relationship in the logical model and copy the key there.
5. The Data Vault reading uses them for links: *"Link to … via …"*.

**In the example.**
1. **Open the example on this topic.** → The table RENTAL on *Topic: Re-import*.
2. **Read Relationships between source tables.** → FK_RENTAL_CUSTOMER (CUST_ID → CUSTOMER) and FK_RENTAL_START_STATION
   (START_STATION_ID → STATION).
3. **Look for END_STATION_ID.** → No relationship: BOOKING does not declare that foreign key.
4. **Select the logical Rental.** → Both station references are there, with their roles: the logical model says what the
   source does not.

**Open in example:** *Topic: Re-import*, the table RENTAL selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| An import's file declares a foreign key | It becomes a relationship between source tables |
| A later import no longer declares it | *"No longer declared in the source"*; marked missing |
| A table has none | *"None known. They come from foreign keys in an import."* |

**Common mistakes.**
- **Expecting a foreign key the source never declared.** Many sources join by convention only; model it logically.
- **Importing one table at a time.** A foreign key to a table outside the file cannot be resolved; import the schema.

**Related topics.** Source systems and tables · Keys and foreign key copies · Relationships and cardinality · The Data
Vault reading of a table.

### B6 Classifications (`b_class`, term)

**Lead.** Tags on source tables and columns with a fixed meaning: Business key, Personal data, Technical / audit and
others, and your workspace's own.

**The problem.** The same facts about a column matter to many people: privacy needs to know what is personal data, the
warehouse which column is the business key, the loading team which columns are audit fields. Written in notes, they
cannot be searched, counted or used by the app.

> **Rule of thumb.** Classify what the app or a reviewer acts on; write a note for everything else.

**How to do it in InfoMapper.**
1. In a column's or table's panel, `Classifications`: pick from the list.
2. The lists: `General` (Business key, Personal data, Technical / audit, Load date, Record source, Effective date),
   `Data Vault 2.0` (Link key, Dependent child key, Driving key, Multi-active key, Hub candidate, Link candidate,
   Satellite source…) and `This workspace` (your own). [CC: check the groups' contents]
3. `Edit the list…` (Owners and Admins, in Metadata conventions) adds the workspace's own classifications.
4. An import suggests some (`Suggested classifications`); a column's source line may say *"The file says …; your
   classifications are kept."*
5. Classifications are *"Yours: a re-import never changes them."*

**In the example.**
1. **Open the example on this topic.** → The column CUSTOMER.CUST_NO on *Topic: Re-import*. [CC: arrival for a column]
2. **Read Classifications.** → *Business key*.
3. **Select FIRST_NAME, LAST_NAME, EMAIL and PHONE.** → *Personal data*.
4. **Select STATION_STATUS.LAT on Topic: Source systems.** → *GPS data*, the workspace's own classification.
5. **Open Metadata conventions.** → GPS data under the workspace's own list, with its definition. [seed]

**Open in example:** *Topic: Re-import*, the column CUSTOMER.CUST_NO selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A re-import | Never changes your classifications |
| A Business key column changes type | *Business key column changed*, high |
| Data Vault 2.0 mode is on | The table's reading is built from the classifications |
| An own classification is removed | It leaves every column; a change raised on it settles: *"Settled: the classification … was removed"* |

**Common mistakes.**
- **Personal data left unclassified.** Privacy questions then need a person to read every column.
- **An own classification that repeats a general one.** Use the general one; the app and the Data Vault reading know it.

**Related topics.** The Data Vault reading of a table · Keys and foreign key copies · Metadata conventions · Personal
data.

### B7 Notes on tables and columns (`b_notes`, term)

**Lead.** What a modeller should know about a table or column, written beside the source's own comment and kept through
every re-import.

**The problem.** Sources come with little documentation, and what the team learns ("ended rentals only after 02:00",
"three letters, see CODE") lives in chats and heads. It is lost when people move on, and the next import cannot carry it.

> **Rule of thumb.** The source's comment says what the source says; your note says what you found out.

**How to do it in InfoMapper.**
1. In a table's panel, `Note`: *"What this table holds, who owns it, how it is loaded"*; *"Separate from the source's
   comment."*
2. In a column's panel, `Note`: *"What a modeller should know: meaning, quirks, which values to expect"*.
3. `From the source:` above it shows the source's own comment, refreshed by every import.
4. Notes are kept through re-imports, renames and retirement, and printed in InfoDocumenter's documents. [CC: check
   which sections print them]

**In the example.**
1. **Open the example on this topic.** → The table RENTAL on *Topic: Re-import*.
2. **Read Note.** → *"Loaded every night at 02:00 from the booking app's replica; rentals still running have END_TS
   empty."*
3. **Select STATUS_CD.** → Its note: *"Three letters; see CODE, category RENTAL_STATUS."*, the reason D2's rule filters
   by category.

**Open in example:** *Topic: Re-import*, the column RENTAL.STATUS_CD selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A re-import | Refreshes `From the source:`; your note stays |
| A rename accepted in the review | *"A rename keeps its mappings, classifications and notes."* |
| A column is retired | Its note stays with it |

**Common mistakes.**
- **Copying the source's comment into the note.** It is shown already, and goes stale in your copy.
- **A mapping's reasoning in the column's note.** Put it on the mapping's `Note`, where reviewers read it.

**Related topics.** Source systems and tables · Notes on a mapping · Missing, back, retired and not needed.

### B8 The Data Vault reading of a table (`b_dvread`, term)

**Lead.** In Data Vault 2.0 mode, each source table's panel reads its classifications and keys as hubs, links and
satellites: hints only, nothing is created.

**The problem.** A Data Vault is built from the sources, table by table: business keys become hubs, foreign keys links,
the rest satellites, split by personal data or change rate. Deciding it in a spreadsheet next to the model loses the link
to the source's real columns and their classifications.

> **Rule of thumb.** Classify first, read second: the reading is only as good as the business keys you marked.

**How to do it in InfoMapper.**
1. Turn on `Data Vault 2.0 mode` (see the module topic).
2. Classify the table's columns: Business key, Link key, Dependent child key, Driving key, Multi-active key, Effective
   date, Personal data, Technical / audit, Load date, Record source.
3. Read the table's `Data Vault reading`:
   - *"Hub on …"*;
   - *"Link to … via …"* (*"(foreign key; not marked Link key)"* when only the source's key says so);
   - *"Satellite with n descriptive columns; m with personal data: consider a separate satellite for …"*;
   - and the special cases (dependent child key, driving key, multi-active, effective-dated).
4. *"Hints from the classifications and the source's keys; nothing is created."*

**In the example.**
1. **Open the example on this topic.** → The table RENTAL on *Topic: Re-import*.
2. **Read Data Vault reading.** → *Hub on RENTAL_NO*, *Link to CUSTOMER via CUST_ID (foreign key; not marked Link key)*,
   *Link to STATION via START_STATION_ID …*, and its satellite. [CC: the exact lines]
3. **Select BIKE.** → *Hub on SERIAL_NO*: the business key whose type just changed; B3's change says its hash keys change
   too.
4. **Select STATION_STATUS.** → No business key: *"Classify columns (Business key, Link key…) to see what this table
   suggests."* or a satellite only. [CC: the exact reading]

**Open in example:** *Topic: Re-import*, the table RENTAL selected (M6 keeps CUSTOMER on *Topic: Direct copy*).

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A Link key has no relationship | *"Link key … with no relationship known: which table does it point to?"* |
| A table is a hub candidate without a business key | *"Marked as a hub candidate, but no column is a business key yet"* |
| Key and technical columns | Left out of the satellite's descriptive columns |
| The mode is off | No reading is shown |

**Common mistakes.**
- **A foreign key not marked Link key.** The reading still finds the link, but says so: mark it to confirm.
- **Personal data in one big satellite.** Follow the hint: a separate satellite makes deletion and access rules simple.

**Related topics.** Data Vault 2.0 mode · Classifications · Relationships between source tables · Business keys and hubs
from the logical model.
