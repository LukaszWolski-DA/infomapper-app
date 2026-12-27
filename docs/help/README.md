# Help and the example

InfoMapper's help (slice 48, Help 1; D-100, D-101, AD-46) explains the app's terms, features and modules with one worked
example, the bike rental "Example – Bike rental". This file says how the help is built and how a slice changes it, and
holds the **help backlog**: the topics still to come, with the help slice that brings them, and the notes collected on
the way. Help goes with development: `CLAUDE.md`'s Definition of Done says what a slice updates.

## How the help is built

- **The topics** are TypeScript records in `src/domain/help/topics.ts`, plain text, English only (H1.1):
  - `HELP_TOPICS`: the active topics (the richer form since fix/help-1-content, `docs/prd/help-1-topics-v2.md`). Each has
    an id, a chapter (A–L, `HELP_CHAPTERS`), a kind and its texts: the lead (`short`, one or two sentences without
    marks, also the popover's text); `problem` (Why it matters for a guide, The problem for a term, What it is for for a
    module) with its `callout` (a box: "Rule of thumb.", "When to switch it on." …); `how`, the numbered steps (a step
    may list its choices under it); "In the example": an optional `exampleIntro`, a term's figure, and `walk`, the
    numbered walk-through, each step "do this" with "you see this" set apart; `rules` (terms and modules: When → What
    the app does, with its real messages); `notes` (Common mistakes, or Good to know for a guide, each with its bold
    lead-in); `related` (an active topic by its id, or one still to come by its `HELP_SOON` title, each with a one-line
    reason); and `open`: where "Open in example" goes, the example's canvas by its key and, for a term, the object
    selected there by its seed key.
  - **Marks in the texts** (`src/domain/help/inline.ts`): `` `label` `` for an exact label of the app, `«message»` for an
    exact message, `⟦code⟧` for a rule, a formula or a value as written. The page draws them apart and escapes
    everything; the help test fails a mark that is not closed, empty or inside another. Every walk-through is clicked
    through in the example before it is accepted: the app wins.
  - `HELP_SOON`: the topics still to come, by chapter, each chapter with its help slice. The page shows them greyed,
    not clickable, with their help slice. **Since slice 59 (Help 5b) it is empty:** every chapter A to L has its topics;
    the page and the related links keep the code for a later topic still to come (Help 1: 22 topics; Help 2a, slice 50: chapter B's 8; Help 2b,
    slice 51: chapter C's 11; Help 2c, slice 52: chapter D's 5; Help 3, slice 53: chapter G's 11; Help 4a, slice 55:
    chapter E's 6 and I's 2; Help 4b, slice 56: chapter F's 9; Help 4c, slice 57: chapter H's 7, guides whose places are
    the example's documents, `?section=` selecting a section in the editor; Help 5a, slice 58: chapter J's 7, guides whose
    places are the example's catalog: an item of any kind open, a query, or the lineage table from an item; Help 5b, slice
    59: chapter K's 4, guides whose places are the example's workspace home, its People and Settings tabs and its
    overview canvas).
- **The "?"** is one registry, `src/domain/help/terms.ts`: `HELP_TERMS` (a "?" next to a panel's label) and
  `HELP_MODULES` (next to a module's or a feature's heading, a check box or a tab), joined in `HELP_LABELS`. Each key has
  its label as the app shows it (`prefix` when only its start is fixed: "Role of …", "Baselines (…)"), the topics its
  popover lists and the files that draw it (`where`). A panel draws the "?" with `help="key"` on `Field` or `Fold`,
  or with `<HelpTerm term="key" label=… />` beside the label, and only while the label reads as registered: a renamed
  label loses its "?" instead of explaining the wrong thing. The popover (`src/ui/help-term.tsx`) shows each topic's
  title and definition with "See example →", which opens the help page on that topic; Esc or a click elsewhere closes
  it; it writes nothing.
- **The example** is a seed in the repository, never stored per organization and never written (AD-46):
  - built by `src/compose/example-seed.ts` from InfoMapper's part (`src/data/example/seed.ts`), InfoCube's
    (`src/modules/infocube/data/example.ts`), the baseline "Stage 1 sign-off" (`addExampleBaseline`), InfoDocumenter's
    documents (`src/modules/infodocumenter/data/example.ts`: the dictionary, the specification, the sign-off package) and InfoCatalog's entries
    (`src/modules/infocatalog/data/example.ts`), with fixed ids and times (`src/data/example/ids.ts`: `exampleId(key)`);
  - committed as `src/data/example/example-db.json` and, for the baseline's content, `example-baselines.json` by
    `npm run example:build` (run it in the same commit as a change of the seed; the help test fails otherwise); `npx tsx scripts/example-gaps.ts` prints every gap the app's own rules
    find in it;
  - served read-only in every mode, the local adapter and Postgres alike, by `src/data/example/store.ts` through the
    router in front of the adapter (`src/data/example/router.ts`): every signed-in person is its Reader, every write is
    refused, its undo history is empty, and it is on nobody's workspace list. Every deployment shows the version it was
    built with. InfoCube is on in it for everyone, licence or not; so are InfoDocumenter (its three shared documents, read
    only), Data Vault 2.0 mode and InfoCatalog: the example's catalog opens by its address (`/catalog?org=…`) in the
    example's window for everyone signed in, read-only, and is on nobody's list of catalogs.
  - Since fix/help-1-content its story: Alex took the baseline "Stage 1 sign-off" after Sam's approvals, then added
    Customer.phone with its mapping and rewrote Rental.status's rule with CODE's columns as inputs; both In review.
  - Since slice 50 (Help 2a) its sources' story: before the sign-off, BOOKING's and FLEET's first imports (8 December),
    the new systems WEATHER (DAILY_WEATHER, a CSV file, WIND_DIR not needed) and DOCK_FEED (STATION_STATUS, LAT and LON
    classified with the workspace's own GPS data), the source comments on CUSTOMER and RENTAL and the notes on RENTAL and
    RENTAL.STATUS_CD; after it (9 December), BOOKING's re-import by a DDL script (STATION_NAME renamed STATION_NM,
    STATION.CAPACITY new, CUSTOMER.CREATED_BY gone) and FLEET's by the standard (BIKE.SERIAL_NO varchar(16) →
    varchar(20), its mapping back In review; BIKE.PURCHASED gone and retired by Alex). The re-imports and the retirement
    run through the app's own commands in the builder (`src/data/example/later.ts`); the first imports' counts are the
    engine's (`src/data/example/imports.ts`); `tests/example-story.test.ts` checks the story.
  - Since slice 51 (Help 2b) its logical model's story, all before the sign-off: a definition on every concept, entity
    and attribute; lengths, precision and scale from each attribute's mapped column (`logicalTypeOf`), Bike.serial_number
    `string(20)`, Station.geo_point `custom` `geography`; the aliases Rider, Dock and Ride time (min), shown on "Topic:
    Aliases"; Customer refers Customer (Referrer, Referred customer) with Customer.referred_by fed from
    CUSTOMER.REFERRED_BY; Weather (Context) from DAILY_WEATHER; City Mobility Report (Informative) with station_id and
    station_code copied from Station and its figures mapped from RENTAL, STATION_STATUS, DAILY_WEATHER and STATION by
    rules; the naming conventions. Hand-written rows, checked by `tests/example-story.test.ts` with the domain's rules.
  - Since slice 52 (Help 2c) its mappings' story, before the sign-off: Alex's first try at Station.geo_point, two direct
    copies from DOCK_FEED, STATION_STATUS.LAT and LON, both `Draft` and each with a type problem (numeric(9,6) into
    geography), the Note on LAT's (merge them once the dock feed's coordinate system is confirmed), at 11:50 UTC on 8
    December; Station.geo_point's definition no longer says no source gives it. Hand-written rows, checked by
    `tests/example-story.test.ts`.
  - Since slice 53 (Help 3, step 2a) what chapter G's facts are built on, before the sign-off: FLEET.xlsx's sheets REPAIR
    and VISIT, in FLEET's first import and the same in its re-import; Station Status (Context, from STATION_STATUS,
    11:46 UTC), Bike Repair (Object, from REPAIR) and Maintenance Visit (Object, from VISIT), every column mapped and
    approved, Station Status's and Maintenance Visit's station_id a copy of Station.station_id found by its code
    (⟦Look up STATION_ID in STATION by STATION_CD⟧), Bike Repair.serial_number a copy of Bike's; Station reports on Station
    Status, Bike is repaired in Bike Repair, Station is visited in Maintenance Visit. Hand-written rows, checked by
    `tests/example-story.test.ts`.
  - Since slice 53 (Help 3, step 2b) the star's story for chapter G, before the sign-off: Fact Station Availability
    (periodic, from Station Status, 11:48 UTC), Fact Bike Repair (accumulating, Dim Date as Reported, Repaired and Back in
    fleet), Fact Maintenance Visit (factless), Fact Rental Monthly (an aggregate of Fact Rental, avg_price calculated from
    revenue and rentals), Dim Rental Flags (junk: status, round_trip, ride_length; Fact Rental's rental_flags_key), Dim
    Date as an outrigger of Dim Customer (account_opened_date_key, the role «Account opened»), Dim Date's unknown member
    on (date_key -1, date_label «Not yet»); every feed approved by Sam. The bus matrix: five facts, Dim Date, Dim Station
    and Dim Bike conformed. Checked by `tests/example-story.test.ts` with InfoCube's own rules.
  - Its projects are one "Learn: …" project per chapter (Help 1: A, C, D and G; Help 2a: B), each canvas laid out in one row, left
    to right (H3.1), **unless a line would pass through a card; then in two rows** (Łukasz, 11 December 2026, slice 52's
    D-E5). Each two-row canvas is named with its reason in `EXAMPLE_TWO_ROW_CANVASES` (`src/data/example/seed.ts`, which the
    tests read): "Topic: Source systems", two rows of four (in one row its figure is too small to read); "Topic: Informative
    entity" (slice 51; since slice 52 DAILY_WEATHER under RENTAL and STATION_STATUS under the report); and since slice 52
    "Overview: logical model", "Topic: Source relationships", "Topic: Concepts", "Topic: Transformation", "Topic: Fact and
    grain" and "Topic: Unknown member", each with a card that has three neighbours (Rental, RENTAL, Fact Rental, Dim Bike);
    since slice 53 "Topic: Lookups" (Bike, Dim Bike and Bike Model each joined to the other two), "Topic: Periodic
    snapshot", "Topic: Accumulating snapshot", "Topic: Factless fact" (each fact with three neighbours, Dim Date under it)
    and "Topic: Aggregate fact" (Fact Rental Monthly under Fact Rental).
    "Topic: Aliases" (Customer, Rental, Station) and "Topic: Source systems"' first row (CUSTOMER, RENTAL, STATION, CODE)
    took a new order instead. `tests/help-figures.test.ts` fails any line through a card on any canvas of the example
    (`tests/lib/figure-lines.ts`), with no exception.
    **Every term topic opens a canvas of its own** (fix/help-2a-canvases, Łukasz's option (a), 11 December 2026): a term's
    figure is the whole canvas its "Open in example" opens, so a canvas holds only what its topic is about and no two
    term topics share one (`tests/help-figures.test.ts`); a guide or a module may open a term's canvas, since it draws no
    figure. Chapter B's are "Topic: Re-import", "Topic: Column states", "Topic: Source relationships", "Topic:
    Classifications", "Topic: Notes" and "Topic: Data Vault reading"; "Topic: Source systems" is B1's and B2's. Chapter C's
    (slice 51) are "Topic: Concepts", "Topic: Entities and stereotypes", "Topic: Attributes", "Topic: Copy and paste",
    "Topic: Aliases" (it shows aliases), "Topic: Relationships", "Topic: Roles", "Topic: Self relationship", "Topic:
    Context entity" and "Topic: Informative entity", with Help 1's "Topic: Keys and copies" and "Topic: Calculated
    attribute" in the chapter's order; Metadata conventions (a guide) opens the workspace home's `?tab=conventions`. Its two made-up people are Alex Modeller (Modeler, the mappings' author) and Sam Reviewer
    (Reviewer, their approver; four-eyes is on), both on example.com.
  - **Deliberate gaps:** only a gap a topic names may stay in the seed (Dim Date without an unknown member until slice 53;
    since slice 53 Dim Rental Flags.status and Fact Rental.rental_flags_key, approved feeds over Rental.status, back in
    review since 9 December, «Approved feeds over logical attributes not yet covered» (Junk dimension); Dim Date.date_label
    and Dim Rental Flags.rental_flags_key not fed, made by the warehouse; Learn: G shows Station since Topic: Create a
    dimension, so the two Drafts' «Types that do not fit» lines too (Model consistency's «Type conflicts» until slice 66);
    `CUSTOMER.PHONE → Customer.phone` and `RENTAL.STATUS_CD → Rental.status` In review, the dimensions' surrogate keys
    and Dim Date's calendar not fed; the CODE table's columns are read since fix/help-1-content, as the status rule's
    inputs; since slice 50: `BIKE.SERIAL_NO → Bike.serial_number` In review after FLEET's re-import, with InfoCube's
    check "Approved feeds over logical attributes not yet covered" on Dim Bike.serial_number and a Model consistency line
    in each project showing Bike; Bike.purchase_date fed only by a historical mapping (BIKE.PURCHASED retired), a Model
    consistency line too; BOOKING's and FLEET's open changes to resolve; STATION.CAPACITY not read by a mapping yet (LAT and
    LON are read since slice 52, DOCKS_FREE since slice 53); since slice 51: `DAILY_WEATHER.OBS_DATE + … →
    City Mobility Report.rainy_days` In review; since slice 52: Station.geo_point fed only by two Drafts with a type problem,
    `STATION_STATUS.LAT → Station.geo_point` and `STATION_STATUS.LON → Station.geo_point`, also the model check
    «Types that do not fit» in every project that shows Station (The type check); since slice 55:
    BR-7 «3 of 4 covered», City Mobility Report.rainy_days In review (Breaking a need down, Coverage and its reasons), and
    BR-8 «0 of 1 covered», Bike.purchase_date «column left the source» (Coverage and its reasons); since slice 56: Learn: F
    Canvas's Model consistency lines (it shows Bike and Station), BIKE inside the BOOKING frame on Topic: Frames, listed
    under `Doesn't belong here` (Frames, D-F3), and Alex's open note on Rental (Notes); since slice 57: the
    specification's figure Topic: Statuses, whose names come out at 5.5 pt, under the document's 6 pt (Figures, walk 2;
    the dictionary's and the sign-off package's Overview figures are set to «75 %, in parts», D-S9 (b))); every other gap
    the app finds is fixed in the seed.
    `tests/example-seed.test.ts` checks that the gaps are exactly these (chapter F's two under `exampleGaps`' `canvas`,
    read by the frames' own rule, `isMisplaced`, and the notes' status; chapter H's under `documents`, each document built
    as its page builds it and read from the editor's line under each figure, `figureSummary`).
- **The figures:** a term topic shows its canvas under "In the example", drawn by InfoDocumenter's figure engine (D-82)
  from the example's seed (`src/compose/help-figures.ts`), served by `/help/figure/{topic}`, prerendered once per build,
  and drawn by the page with IBM Plex embedded (`src/app/_components/help-figure.tsx`). A guide and a module have none.
- **The page and the window:** the help page (`src/app/_components/help-page.tsx`, its state in `src/ui/help-store.ts`)
  lies over the whole app and is never a route: "Help" in the top bar, "Help and examples" in the workspace menu and the
  popovers' "See example →" open it; "← Back to work", Esc and the browser's Back close it, and the page behind keeps its
  selection, view and undo. "Open in example" and "Open the example" open the example in one named window of its own
  (`src/ui/example-window.ts`), on the topic's own place (`src/data/example/places.ts`): a canvas with its object
  selected and centred by slice 47's arrivals or nothing selected, the workspace home on a tab, a project's home, or the
  example's catalog with an item open; "Open the example" opens the overview. The person's own window does not change. The example's bar says "Example · the same for
  everyone · read-only".

## How a slice changes the help

`CLAUDE.md`'s Definition of Done, "Help goes with development", says what. In practice:

1. **A new term or feature:** write its topic in `HELP_TOPICS` (move its title out of `HELP_SOON` if it is listed there),
   add its "?" key to `HELP_TERMS` or `HELP_MODULES` with its `where`, draw it with `help` or `HelpTerm`, and give it
   its place in the example's seed (a canvas, the object its "Open in example" selects); `npm run example:build`.
2. **A changed label or behaviour:** change the topics that describe it, the registry's label and the seed.
3. **A removed feature:** remove its topics, its keys and its part of the seed.
4. Update this file's backlog.

**The help test** must pass (`npm test`, in CI's required `check` on every push):

- `tests/help.test.ts`: every "?" in `src/`, read from the source with TypeScript's AST (`tests/lib/help-labels.ts`),
  names a registered key and sits on a label that still reads as the registry says (literals, constants, calls,
  conditionals and the tuples a `.map` reads), in a file the registry names; a `HelpTerm` shows its label beside it;
  every key is drawn; every topic a key names exists; this file lists every topic still to come (none since slice 59).
- `tests/help-topics.test.ts`: the 100 topics with their sections by kind, their marks, their related topics, the
  chapters (since slice 57 a topic may be listed in a second chapter too, `also`: Documents from a baseline and changes
  since it, in H and I), nothing still to come (since slice 59); every topic's place built from the seed, no two the same (named exceptions: Creating a baseline opens the Baselines tab, as the module Baselines does, since slice 55; Documents and
  presets the Documentation tab, as the module InfoDocumenter does, since slice 57; The catalog entry the example's
  catalog with Customer open, as the module InfoCatalog does, since slice 58; Archiving a workspace the workspace home, as
  Organizations and workspaces does, since slice 59), a catalog place read back through
  InfoCatalog's own address (`stateOf`) to its item, query and table, the item one the catalog shows, its
  words, its object on its canvas.
- `tests/help-labels-in-topics.test.ts`: every `label` a topic names is in `src/` (an allow-list for labels built at
  run time).
- `tests/example-seed.test.ts`: the committed seed is what the builder makes, its content, exactly the deliberate gaps.
- `tests/help-figures.test.ts`: every term's figure is drawn from its canvas.

A renamed label fails like this (slice 48's proof, on a throwaway branch):

```text
src/app/_panels/mapping-panel.tsx:430 <Field> carried: the label "How the value is moved" shows "How the value is
moved", not "How the value is carried" as the help registry (src/domain/help/terms.ts) says. Rename it in the registry
and its topics too, or put the label back.
```

## The active topics (100: Help 1's 22, Help 2a's 8, Help 2b's 11, Help 2c's 5, Help 3's 11, Help 4a's 8, Help 4b's 9, Help 4c's 7, Help 5a's 7, Help 5b's 4, slice 60's 1, slice 61's 1, slice 62's 1, slice 63's 1, slice 64's 1, slice 65's 1, slice 66's 1, slice 70's 1)

| Chapter | Topic | Kind | Id |
| --- | --- | --- | --- |
| A. Getting started | Organizations and workspaces | guide | `a_orgs` |
| A. Getting started | Projects and canvases | guide | `a_projects` |
| A. Getting started | The panels and the object browser | guide | `a_panels` |
| A. Getting started | Search, Back and Forward | guide | `a_nav` |
| A. Getting started | Show on canvas and model checks | guide | `a_show` |
| A. Getting started | Not finished yet | guide | `a_unfinished` |
| A. Getting started | Export the model | guide | `a_export` |
| A. Getting started | Help, the "?" and the example | guide | `a_help` |
| D. Mappings | Direct copy | term | `direct` |
| D. Mappings | Transformation | term | `transform` |
| D. Mappings | Several inputs | term | `inputs` |
| D. Mappings | A combined mapping at the logical level | term | `d_combined` |
| D. Mappings | Statuses | term | `d_statuses` |
| D. Mappings | The type check | term | `d_typecheck` |
| D. Mappings | An approved mapping sent back to review | term | `d_sentback` |
| D. Mappings | Notes on a mapping | term | `d_notes` |
| C. The logical model | Calculated attribute | term | `calc` |
| C. The logical model | Keys and foreign key copies | term | `keys` |
| G. InfoCube | Fact type and grain | term | `fact` |
| G. InfoCube | Measures and additivity | term | `measures` |
| G. InfoCube | A dimension's history (SCD) | term | `scd` |
| G. InfoCube | Role-playing dimensions | term | `roles` |
| G. InfoCube | Unknown member | term | `unknown` |
| G. InfoCube | InfoCube | module | `m_infocube` |
| H. InfoDocumenter | InfoDocumenter | module | `m_infodoc` |
| J. InfoCatalog | InfoCatalog | module | `m_infocatalog` |
| J. InfoCatalog | The catalog entry | guide | `j_entry` |
| J. InfoCatalog | Search and filters | guide | `j_search` |
| J. InfoCatalog | Dependencies and lineage | guide | `j_lineage` |
| J. InfoCatalog | The lineage table and its export | guide | `j_table` |
| J. InfoCatalog | Owner, steward and editors | guide | `j_people` |
| J. InfoCatalog | Completeness | guide | `j_completeness` |
| J. InfoCatalog | A concept's definition | guide | `j_concept` |
| D. Mappings | Four-eyes approval | module | `m_foureyes` |
| K. People, roles and settings | Roles | guide | `k_roles` |
| K. People, roles and settings | Archiving a workspace | guide | `k_archive` |
| K. People, roles and settings | Settings | guide | `k_settings` |
| K. People, roles and settings | Theme | guide | `k_theme` |
| K. People, roles and settings | Asking the agent | guide | `k_agent` |
| K. People, roles and settings | Connecting your own AI tool (MCP) | guide | `k_mcp` |
| L. A Data Vault 2.0 reading | Data Vault 2.0 mode | module | `m_dv2` |
| I. Baselines | Baselines | module | `m_baselines` |
| B. Sources | Source systems and tables | guide | `b_systems` |
| B. Sources | Importing sources | guide | `b_import` |
| B. Sources | Re-import and changes to resolve | term | `b_changes` |
| B. Sources | Missing, back, retired and not needed | term | `b_states` |
| B. Sources | Relationships between source tables | term | `b_rels` |
| B. Sources | Classifications | term | `b_class` |
| B. Sources | Notes on tables and columns | term | `b_notes` |
| B. Sources | The Data Vault reading of a table | term | `b_dvread` |
| C. The logical model | Concepts and colours | term | `c_concepts` |
| C. The logical model | Entities and stereotypes | term | `c_entities` |
| C. The logical model | Attributes and data types | term | `c_attrs` |
| C. The logical model | Copy and paste an attribute | term | `c_copy` |
| C. The logical model | Aliases | term | `c_aliases` |
| C. The logical model | Relationships and cardinality | term | `c_rels` |
| C. The logical model | Relationship roles | term | `c_roles` |
| C. The logical model | A relationship to itself | term | `c_self` |
| C. The logical model | A Context entity | term | `c_context` |
| C. The logical model | An Informative entity (a report) | term | `c_informative` |
| C. The logical model | Metadata conventions | guide | `c_conventions` |
| C. The logical model | Naming rules | guide | `c_naming` |
| C. The logical model | Import a model from a file | guide | `c_import_model` |
| G. InfoCube | Create a dimension from an entity | term | `g_createdim` |
| G. InfoCube | Dimensional mappings and "fed" | term | `g_feeds` |
| G. InfoCube | Lookups | term | `g_lookups` |
| G. InfoCube | A calculated measure | term | `g_calcmeasure` |
| G. InfoCube | Outriggers | term | `g_outriggers` |
| G. InfoCube | Junk dimension | term | `g_junk` |
| G. InfoCube | Periodic snapshot fact | term | `g_periodic` |
| G. InfoCube | Accumulating snapshot fact | term | `g_accumulating` |
| G. InfoCube | Factless fact | term | `g_factless` |
| G. InfoCube | Aggregate fact | term | `g_aggregate` |
| G. InfoCube | The bus matrix | guide | `g_busmatrix` |
| E. Requirements | Kinds of requirements | term | `e_kinds` |
| E. Requirements | Breaking a need down | term | `e_breakdown` |
| E. Requirements | Linking to elements | term | `e_linking` |
| E. Requirements | Coverage and its reasons | term | `e_coverage` |
| E. Requirements | Requirement cards and traces | term | `e_cards` |
| E. Requirements | Focus on a requirement | term | `e_focus` |
| I. Baselines | Creating a baseline | guide | `i_create` |
| I. Baselines | Compare with now | guide | `i_compare` |
| F. The canvas and the working layer | Frames | term | `f_frames` |
| F. The canvas and the working layer | Notes | term | `f_notes` |
| F. The canvas and the working layer | Labels and pins | term | `f_labels` |
| F. The canvas and the working layer | Live canvases and the working context | term | `f_live` |
| F. The canvas and the working layer | Focus and the layers | term | `f_focus` |
| F. The canvas and the working layer | The Changes view | term | `f_changes` |
| F. The canvas and the working layer | Names or aliases on a canvas | term | `f_names` |
| F. The canvas and the working layer | IE and UML notation | term | `f_notation` |
| F. The canvas and the working layer | The page outline | term | `f_outline` |
| F. The canvas and the working layer | A canvas in a new window | guide | `f_window` |
| F. The canvas and the working layer | Add context to a canvas | guide | `f_context` |
| H. InfoDocumenter | Documents and presets | guide | `h_documents` |
| H. InfoDocumenter | Sections | guide | `h_sections` |
| H. InfoDocumenter | Figures | guide | `h_figures` |
| H. InfoDocumenter | The document's language | guide | `h_language` |
| H. InfoDocumenter | Print and PDF | guide | `h_print` |
| H. InfoDocumenter | Markdown export | guide | `h_markdown` |
| H. InfoDocumenter | Documents from a baseline and changes since it | guide | `h_baseline_docs` |

## The help backlog

### The topics still to come (0)

None: every chapter A to L has its topics (Help 5b, slice 59). Four titles left the list without a topic: «Guests from
another organization» (an invitation makes a member; guests from other organizations come later, AD-01, D-S1),
«Organization access» (development sign-in only, D-S2), «Business keys and hubs from the logical model» (not built: the
Data Vault reading reads sources, D-K2, `docs/ideas.md`) and «Link candidates and satellites by source» (chapter B's «The
Data Vault reading of a table», D-K2).

### Notes for later help slices

- **Done in slice 67 (Primary keys are never empty, Link as a copy of…, D-113):** no new topic, no new "?" and no seed change;
  four topics say more: Keys and foreign key copies (the primary key's rule, `Link as a copy of…`), Copy and paste an
  attribute (the two other ways a copy comes about), Not finished yet (`Turn off for all`, and why Model checks may then
  show new lines), Import a model from a file (the correction and its warning).
- **Done in slice 66 (More model checks, Not finished yet, D-S9):** chapter A's guide «Not finished yet» (`a_unfinished`),
  after «Show on canvas and model checks», on the project home of Learn: C, whose one line is the example's new deliberate
  gap: Weather.wind_speed_kmh has no definition. The "?" (`unfinished`) beside the section's title, outside the fold's
  button. The new checks are in «Show on canvas and model checks» (High and Normal), The type check, Direct copy (`Remove
  the rule`), Transformation, Keys and foreign key copies, Create a dimension, Dimensional mappings and Connecting Claude
  Desktop. Naming rules needed no new sentence.
- **Done in slice 64 (Add context, hiding canvases, D-T12):** chapter F's guide «Add context to a canvas» (`f_context`),
  last in the chapter, on the example's overview with Bike selected: the example is read only, so the walk shows the place
  and sends the reader to their own workspace for the dialog. Its "?" by the dialog's title (`addContext`, a prefix label
  «Add the context of » with the object's name); the dialog closes when the help page opens. One `how` line on «Hide from
  my canvas tabs», the eye and «+N hidden ▾» in «Projects and canvases» (`a_projects`, where the canvas tabs are
  described), and one in «Show on canvas and model checks» (`a_show`): a hidden canvas is chosen last. No seed change.
- **Done in slice 63 (Naming rules, AC-8):** chapter C's guide «Naming rules» (`c_naming`), after «Metadata
  conventions», on the example's same tab (the box is there); its "?" by the box's title (`namingRules`, a term led by its
  guide). The example's seed has the preset «Data warehouse», which its conventions' text describes, and every name
  follows it; it has no business key line (every column classified BK feeds a business key or a copy), as «Show on canvas
  and model checks» says. One sentence on Shift+click, Ctrl+click (Cmd+click) and the lasso in «The panels and the object
  browser».
- **Done in slice 62 (Import a model from a file, AC-7):** chapter C's guide «Import a model from a file»
  (`c_import_model`), last in the chapter, on the example's canvas Topic: Concepts without a selection: the example is
  read-only, so the walk shows the Model tab without the button and sends the reader to their own workspace (and to the
  example's own model/v1 export, which imports too). The "?" by the dialog's title (`modelImport`, a prefix label «Import
  a model onto » with the canvas's name); the dialog closes when the help page opens. No seed change.
- **Done in slice 61 (Export the model, D-S9):** chapter A's guide «Export the model» (`a_export`), after «Show on canvas
  and model checks», on the example's workspace home (shared with Organizations and workspaces: the button is on its
  Overview), its walk-through exporting the live model and the baseline Stage 1 sign-off; the "?" by the dialog's title
  (`modelExport`, a prefix label «Export the model of » with the workspace's name). The dialog closes when the help page
  opens, so its «See example →» is not hidden behind a modal dialog. No seed change.
- **Done in slice 60 (A canvas in a new window, D-S10):** chapter F's guide «A canvas in a new window» (`f_window`), last in
  the chapter, on the example's overview canvas (shared with Theme): the example is a window of its own, its tabs have no
  menu, so the walk shows that and sends the reader to their own workspace's tab menu. The item and its toasts are the
  app's (`src/ui/canvas-window.ts`); no "?" and no seed change.
- **Done in Help 5b (slice 59):** chapter K's four guides (Roles, Archiving a workspace, Settings, Theme) on the example's
  People tab, its workspace home (shared with Organizations and workspaces), its Settings tab and its overview canvas; the
  example adds no people, owner, guest or archive (D-K4): steps it cannot show say «in your own workspace: …». Chapter L
  keeps its module topic, Data Vault 2.0 mode. The "?" of the People table's `Role` and Settings' `Documentation
  language`. Nothing is still to come.
- **Done in Help 5a (slice 58):** chapter J's seven guides (The catalog entry, Search and filters, Dependencies and
  lineage, The lineage table and its export, Owner, steward and editors, Completeness, A concept's definition), each
  opening the example's catalog: an item of any kind (an entity, a column, a table, a concept), «email» searched, or the
  lineage table from Customer. The example's catalog gained an entry on FLEET (owner and steward, inherited by its tables
  and columns) and one on Customer.email; the concepts' definitions are slice 51's; the example has no catalog editor
  (the example's catalog does not show «Catalog editors»). The "?" of the drawer's `Lineage`, `Responsibility` and
  `Completeness`, with the help page on the catalog's page and its details window. «Proposals from InfoCatalog to
  InfoMapper» left the list (D-J2): the feature does not exist yet; its topic comes with InfoCatalog 3.
- **Done in Help 4b (slice 56):** chapter F's nine terms (Frames, Notes, Labels and pins, Live canvases and the working
  context, Focus and the layers, The Changes view, Names or aliases on a canvas, IE and UML notation, The page outline),
  each on a canvas of its own in Learn: F Canvas (Topic: Focus and the layers in two rows), F4's the live canvas GDPR-3
  made by the app's own `openLiveCanvas`. The example's frames (BIKE in BOOKING on purpose, Later collapsed), notes,
  labels BIKE-12 and GDPR-3 (pinned), aliases with Customer's card an exception, and the page outline. A frame and a
  note are a place's object (`?frame=`, `?note=`). The "?" of a frame's `Stands for`, a note's `Attached to` (a
  `HelpTerm` inside the `Section`) and an element's `Labels`. «The page outline and a canvas in a new window» became
  «The page outline» (D-F2); a canvas in a new window got its own guide in slice 60 (`f_window`).
- **Done in Help 4a (slice 55):** chapter E's six terms (Kinds of requirements, Breaking a need down, Linking to elements,
  Coverage and its reasons, Requirement cards and traces, Focus on a requirement), each on a canvas of its own in Learn: E
  Requirements (three in two rows: a requirement card's trace is a line too), and chapter I's two guides: Creating a
  baseline opens the Baselines tab (the module Baselines' place too, the one shared place), Compare with now opens Stage 1
  sign-off's Compare by `?tab=baselines&dialog=compare:{baselineId}` (slice 53's `?dialog=` rules, read by the Baselines
  tab). The example's requirements BR-4 to BR-8 and the baseline Hand-over to developers. The "?" of a requirement's
  `Kind`, `Part of` and `Coverage` (a `HelpTerm` inside the `Section`) and of an element's `Requirements` section. A
  requirement is a place's object (`?req=`). Focus on a requirement about the logical model does not reach the star.
- **Done in Help 3 (slice 53):** chapter G's 11 topics in D-G1's order (InfoCube, Create a dimension, Dimensional mappings
  and "fed", Lookups, Fact type and grain, Measures, A calculated measure, History, Role-playing dimensions, Unknown
  member, Outriggers, Junk dimension, the three other fact types, Aggregate fact, The bus matrix), each term on a canvas
  of its own in Learn: G InfoCube; The bus matrix (a guide) opens the matrix itself over Topic: Fact and grain, by
  `?dialog=bus-matrix` (a module's tab dialog that a tab of the page offers; any other key opens nothing). The "?" of
  `Factless fact`, `Aggregate of`, a dimension's `Kind` and InfoCube's `How the value is carried` (Lookups, then
  Dimensional mappings and "fed"); `Fact type` lists the two snapshots after Fact type and grain. Bridges, a Month
  dimension and generated SQL are not in the example.
- **Done in Help 2c (slice 52):** chapter D's five topics, each on a canvas of its own in Learn: D Mappings (Topic:
  Combined mapping, Statuses, Type check, Sent back to review, Mapping notes), the "?" of the mapping panel's `Status`
  (Statuses, then Four-eyes approval) and `Inputs` (A combined mapping, then Transformation); InfoCube's dimensional
  mapping panel has none (chapter G). D-50's hint (a combined mapping that mixes source systems, in Data Vault 2.0 mode) is
  decided but not built: the help says nothing about it (`docs/ideas.md`).

- **Done in Help 2b (slice 51):** CUSTOMER.REFERRED_BY feeds Customer.referred_by (the self relationship's key) and
  is no longer Not needed; it still carries no source foreign key flag, as BOOKING declares none. "Role at the right end"
  and "Role at the top end" have their "?" (`roleAtEnd`, A relationship to itself); "Role of …" lists Relationship roles
  first, then Role-playing dimensions.
- **"An Informative entity (a report)"** (Help 2b): the example's "City Mobility Report" changes with the idea "A report
  entity reads attributes of several entities" (`docs/ideas.md`), if it is built: its figures would then be calculated
  from Rental and Weather, and the topic's limit goes.
- **Slice 49 (D-102, D-103)** changed three guides of Help 1: "Projects and canvases" (one path at the top: a project
  from its tile on the workspace home), "The panels and the object browser" (the tabs' "More ▾", the fold toggle and
  Alt+click, the panel's head) and "Search, Back and Forward" (the details panel's ‹ ›, apart from the browser's Back).
  The Baselines tab's "?" is a 16 px icon 4 px after its label; its registry entry is unchanged.
- **Later:** Polish and German texts (H1.1); InfoCatalog over the example (Help 5a, done); the example grows with each help slice
  (Help 2b, done: Weather and the City Mobility Report; Help 3, done: the four new facts; Help 4a, done: BR-4 to BR-8
  and the baseline Hand-over to developers; Help 4b, done: labels, a live canvas, notes, frames, names and the page outline; Help 4c, done: the specification from the live model and the sign-off package in Polish from the hand-over (the second import file not in it); Help 5a, done: FLEET's and Customer.email's catalog entries). Help 1's own additions (fix/help-1-content): Business key flags,
  Data Vault 2.0 mode, the baseline and its two later changes, one document, three catalog entries.

- **Done in slice 65 (Connecting Claude Desktop):** chapter K's guide «Connecting Claude Desktop (MCP)» (`k_mcp`), last in the
  chapter, with the "?" of the dialog «Access tokens» and of the Settings box «Agent access (read)». It is the one topic a
  server may not offer: while `INFOMAPPER_AGENT_READ` is not on, `helpPlaces` (`src/data/index.ts`) gives it no place, and
  the help lists only topics with a place, among the related ones too. No other topic's text names it.
- **Done in slice 69 (Connecting your own AI tool):** the same guide, general now: «Connecting your own AI tool (MCP)», for any
  tool that supports MCP over HTTP with a header, with Claude Desktop, Claude Code and VS Code as examples, and the modelling
  rules every tool gets. The two "?" and the box's link lead to it as before.
- **Done in slice 70 (Asking the agent):** chapter K's guide «Asking the agent» (`k_agent`), before «Connecting your own AI tool
  (MCP)»; its place is the example's overview with Rental.price selected. A server offers the two only while
  `INFOMAPPER_AGENT_READ` is on (`AGENT_HELP_TOPICS`). Its "?" stand beside the chat's heading «Agent» and the title «Provider
  and key». The chat's page has no help page and nothing may lead out of it, so there the pop-over has no "See example →" and
  says where the topic is (`HelpTerm`'s `inPlace`). The "?" of the Settings box «Agent access (read)» lists both topics.
