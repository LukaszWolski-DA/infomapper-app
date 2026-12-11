# Slice 50 – Help 2a: chapter B, Sources (8 topics)

Status: **proposed** (11 December 2026); the example's story and the 8 topics accepted by Łukasz on 11 December 2026
("Akceptuję!"). Help 2 was split by Łukasz the same day: Help 2a = chapter B (this slice), Help 2b = the rest of C and D.
**The path is an assumption: full, without a migration** (the example is a seed, AD-46; Help 1's mechanism is on `dev`).
Branch `slice/50-help-2a-sources`, from `dev` (at `522c053` or later; tags `slice-48`, `slice-49`). PRD file:
`docs/prd/slice-50-help-2a-sources.md`; step 1 writes `docs/prd/slice-50-acceptance.md`. **The slice number is an
assumption** (the next free after 49; step 1 confirms it).

**Files in Łukasz's Downloads folder:** this PRD and `help-2a-topics.md` (the example's story for chapter B and the 8
topics' texts, accepted). SHA-256 of both: given in the prompt.

## 1. Why

Help 1 made the mechanism and the first 22 topics; chapter B (Sources) is greyed with "Help 2". Sources are where every
mapping starts, and the part of a modeller's day with the most consequences: imports, re-imports, changes to resolve,
columns that leave. This slice makes chapter B's 8 topics active, each with its own place in the example, and gives the
example the history those topics read.

## 2. What to build

### The topics (texts as in `help-2a-topics.md`, word for word)

- The 8 topics B1–B8 in Help 1's record and page (the form of `docs/prd/help-1-topics-v2.md`: lead, why / problem with a
  callout, steps, walk-through with "You see", rules for terms, common mistakes or good to know, related topics).
- `[CC: check]` marks: confirm each against the app; the app wins; list every change to the accepted text with its reason.
- Chapter B's topics leave `HELP_SOON`; related topics in Help 1 that point to them become links (e.g. "Importing
  sources", "Classifications", "Notes on a mapping" stays greyed if it is Help 2b's).
- The help backlog in `docs/help/README.md` updated.

### The example's additions (the file's section "The example's story for chapter B")

1. BOOKING's first import (8 December, a query on SQL Server) and FLEET's (8 December, InfoMapper's CSV standard) as
   imports in each system's `Imports`, so today's tables have their history.
2. BOOKING's re-import (9 December, DDL script, whole schema `dbo`, by Alex Modeller): STATION.STATION_NAME renamed
   STATION_NM (the rename keeps its mapping), new column STATION.CAPACITY (*New column to decide*, open), CUSTOMER.CREATED_BY
   gone (*Column left the source*, normal, open; the column missing from source).
3. FLEET's re-import (9 December, CSV standard, by Alex): BIKE.SERIAL_NO varchar(20) → varchar(30) (*Business key column
   changed*, high, open; its approved mapping to Bike.serial_number back In review), BIKE.PURCHASED gone and settled by Alex
   with *Retire: keep as historical* (resolved history).
4. New system WEATHER (9 December, a CSV file): table DAILY_WEATHER with seven columns (step 1 proposes them: a day, a
   station or city area, temperature min/max, precipitation, wind speed, wind direction); WIND_DIR marked not needed.
5. New system DOCK_FEED (9 December, a query on PostgreSQL): table STATION_STATUS (STATION_CD, TS, BIKES_DOCKED, DOCKS_FREE,
   LAT, LON); the workspace's own classification **GPS data** (with a definition) on LAT and LON.
6. Notes: on the table RENTAL and on the column RENTAL.STATUS_CD, as written in the file.
7. A project **Learn: B Sources** with the canvases *Topic: Source systems* (a card per table of the four systems) and
   *Topic: Re-import* (CUSTOMER, STATION, BIKE, RENTAL).
8. Everything consistent with the baseline *Stage 1 sign-off* (8 December 13:00): the re-imports and the new systems
   come after it; Compare with Now shows them. Help 1's topics and walk-throughs must stay true (the file names only
   columns no Help 1 topic cites); if Compare's lines in M3 change, M3's walk-through is updated.
9. Made-up data only; the example stays read-only and the same for everyone.

### Places ("Open in example")

As listed under each topic. New kinds if the app has no arrival yet: **a source system's panel** (B2, B3) and **a source
column selected** (B6, B7); a table selected uses `card=source:`. The help test checks every place (no two topics share
one).

### Not in this slice

Help 2b (the rest of C and D, Weather and City Mobility Report as logical entities); any change to how imports work.

## 3. Data model

None expected: seed and code only. If seeding imports, changes to resolve or their history needs anything beyond the seed
and `example-baselines.json`, step 1 proposes the smallest change for Łukasz's decision.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2.

1. **Reconnaissance.** Copy the two files from Downloads into `docs/prd/` and check them with `cmp` and SHA-256 (stop if
   either differs). Answer in `slice-50-acceptance.md`: how imports, re-imports and changes to resolve (open and
   resolved) are seeded consistently (Q1); every `[CC: check]` with the app's real text (Q2); the new place kinds (Q3);
   DAILY_WEATHER's columns (Q4); Compare and Help 1's walk-throughs after the additions (Q5); the help test (Q6); the
   split and the path (Q7). Screens on the demo and the example only. No application code.
2. **The example's additions** (seed, project, canvases); full run.
3. **The 8 texts, the places, the help test**; full run.
4. **Closing:** `ui:check` of the help page and the example's new places (1,280 to 1,920 px, light and dark, the 12 px
   measurement), the full run, docs (a note under D-100 for the example's chapter B content), the manual review steps.
   **Stop.** Merge into `dev` only on Łukasz's command; his review on `dev`; then the tag `slice-50`.

## 5. Acceptance criteria (proposed with this PRD)

| ID | Criterion |
| --- | --- |
| S50-01 | Chapter B's 8 topics are active on the help page with the accepted texts and form; the report lists every change from the accepted text with its reason. |
| S50-02 | Each opens its own place in the example; the walk-through can be followed click by click and says what the example really shows. |
| S50-03 | The example shows the story read-only: each system's imports, BOOKING's two and FLEET's one open changes to resolve, FLEET's resolved retirement, the column states (missing, retired, not needed), WEATHER and DOCK_FEED, GPS data, the two notes. |
| S50-04 | Help 1's 22 topics and their walk-throughs still hold (the help test and a click-through of M3). |
| S50-05 | Nothing breaks: the help test and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge): Help → chapter B, each topic → Open in example → its walk-through;
then M3 once.

## 6. Questions for step 1

- Q1 Seeding imports, re-imports and changes to resolve (open, resolved, with their imports, dates, authors) so the app
  shows them as if imported; the missing, retired and not-needed states; the renamed column.
- Q2 Every `[CC: check]` mark: the app's real text.
- Q3 The new place kinds (a system's panel, a column selected).
- Q4 DAILY_WEATHER's columns and types (made-up, plausible for Help 2b's Weather entity).
- Q5 What Compare with Stage 1 sign-off then shows, and which Help 1 texts change.
- Q6 The help test's extension, if any.
- Q7 Risks, the split, the path, the full run's parts.
