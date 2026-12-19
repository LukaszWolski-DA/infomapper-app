# Slice 64 – Add context to a canvas, hide canvases from my tabs, one scrollbar: acceptance

Step 1 (reconnaissance), 18 December 2026, on `slice/64-canvas-context-and-tabs` from `dev` at `5ee91a0` (the tag
`slice-63` is in it). No application code. This document is the PRD (`docs/prd/slice-64-canvas-context-and-tabs.md`)
checked against the code, `docs/decisions.md` (D-31, D-34, D-71, D-97, D-98, D-100, D-105, D-107, AD-09, AD-13, AD-18,
AD-38, AD-42, AD-48), `docs/data-model-v2.md` and the prototype iteration 22.1. Nothing was run: no dev server, no browser,
no tests (the laptop's memory rule). Łukasz answers before step 2.

## 0. The files

| File | SHA-256 (expected = found) | `cmp` |
| --- | --- | --- |
| `docs/prd/slice-64-canvas-context-and-tabs.md` (from `Downloads/slice-64-canvas-context-and-tabs.md`) | `360158f710b60f4b8cf4a2f9e9590b41ed50f1fa02e7b6424b7ea18837eec063` | equal |
| `docs/prototype/infomapper-prototype-with-sources.html` (from `Downloads/infomapper-infocatalog-prototype.html`, iteration 22.1) | `ac63f8126f3bb9165c9d7c5f30202cfbdddb805e1939b07124624d034408c821` | equal |

The prototype's change against the one in `dev` is 184 lines added, none removed, in four places: the CSS (`.actx*`,
`.dtab.tmp`, `.tmpeye`, `.tb.thmore`, `.thmenu`, `.throw`, `.tile.hid`, `.thb`, `.teye`, `.thcount`), `const CTX` (about
100 lines: `up`, `down`, `walk`, `plan`, the dialog's `body()`, `place()`), two lines in `ctxFor` (the card menu) and the
hiding block (`hidList`, `writeHid`, `hideTab`, `showTab`, the `openMenu`, `renderTabs` and `renderHome` wrappers,
`openHidMenu`, `keepScroll`). No help topic, no Show on canvas change (`goTo` is unchanged), no panel button.

## 1. The findings that change the PRD

1. **AD-42's function cannot give what AC-6 and AC-7 ask for as it stands.** `lineageOf` (`lineage.ts` l. 311) returns
   flat sets to the ends, both directions merged (`entity()` l. 270–284 runs `up` and `down` on every connected attribute);
   `impactOf` (l. 406) is downstream only. There is **no distance, no one-step mode and no upstream-only set** for an
   entity. «Sources | Targets», «One step» and «columns by distance» need `lineage.ts` itself extended (one walk that
   counts steps by direction, D-T2), not a second walk elsewhere. The sets it gives today are the right ones: the walk
   does not zig-zag (from an entity it goes up its inputs and down its users, never down again from an upstream
   attribute), exactly as the prototype's `walk`.
2. **Focus does not light a context.** Focus on an entity lights one step: its column mappings with their tables and its
   relationships' ends (`entityLit`, `lit.ts` l. 111), with no InfoCube feeds and no chain. AC-7's «Focus is on for the
   object» would fade most of «The whole chain» and every fact's logical sources right after they were added (D-S5).
3. **Element cards and requirement cards are two commands, so two undo steps.** `placeManyOnCanvas`
   (`commands/canvas-item.ts` l. 227; 1–200 cards, refuses a live canvas, joins frames) and `placeRequirementCards`
   (l. 446; no frame, allowed on a live canvas). AC-7's one undo step needs one command over both (D-T5).
4. **A card placed inside an expanded frame joins it and grows it** (`joinFrames` → `dropCards`, l. 254; the prototype's
   `afterCardDrop` does the same). Today's `besideSpots` (`geometry.ts` l. 170) avoids cards, blocks, notes and
   requirement cards but not expanded frames, so a source column beside an entity in a concept frame may land inside that
   frame and join the wrong concept. `requirementCardSpots` keeps clear of frames (D-S6).
5. **The hiding has no home in the data model yet.** `data-model-v2.md` § 12 says a person's view preferences stay in the
   browser («can move to a `user_preference` table later»); the core has no per-person view state on the server. H1's
   «every computer» makes it the first: a new core table, outside undo, written by **every role** (readers write nothing
   in the core today; only `module.own_objects` is every role's), and refused in an archived workspace unless AD-09's
   `ALLOWED_WHEN_ARCHIVED` grows (D-S1, D-S2, AD-51).
6. **A canvas is in several projects (D-28).** «Hide from my canvas tabs» and «Keep at least one canvas in your tabs» are
   per project in the prototype (`visibleOf` reads the open project, «Show all» clears this project's ids) but the
   prototype stores canvas ids only, so hiding a canvas in project A hides it in B too, and may leave B with no visible
   canvas. The storage must say which (D-S3).
7. **The double scrollbar is not the `overflow-x-auto` trap** (§ 8). It is slice 63's `sr-only` label in the Naming rules
   table, absolutely positioned against the whole page because the workspace home's `<main>` is not `relative`.
8. **Readers and reviewers have no tile menu, and their tab menu holds one item.** `CanvasTiles` draws the menu for editors
   only (`project-tiles.tsx` l. 68–88); others get `CanvasWindowMenu` with «Open in a new window» alone
   (`canvas-tabs.tsx` l. 138–139, D-105). If every role may hide (D-S2), both menus change for them.
9. **The fact's «Show its sources» says something false today.** `feedingSources` (`model-index.ts` l. 101) walks column
   mappings only; a fact or a dimension has none, so its card menu shows «Sources are all on this canvas» disabled
   although its logical sources may be missing (read from the code, not run). «Add context…» covers it; D-S9 asks whether
   the slice also mends the quick item.

## 2. Q1 – The hiding's storage

**A core link table, `canvas_tab_hidden`** (proposal; D-S3 decides whether `project_id` is in it):

| Column | Type | Note |
| --- | --- | --- |
| `workspace_id` | uuid not null | AD-14: every work table has it; the example router and `pg:backup` copy by it |
| `user_id` | uuid not null → `app_user` | the person; never another's rows |
| `project_id` | uuid not null → `project` | per project (D-S3 recommendation) |
| `canvas_id` | uuid not null → `canvas` | |
| `created_at`, `created_by` | | as every link table |
| primary key | (`workspace_id`, `user_id`, `project_id`, `canvas_id`) | one row per person, project and canvas |

- **A link table** (`LINK_TABLES`, `types.ts` l. 891): a row is removed, not soft-deleted («Show in my canvas tabs»); no
  `version` (a person's own rows, no concurrency between people). RLS on, no policies (Security).
- **Outside undo** (`OUTSIDE_UNDO`, `undo.ts` l. 90–103, beside `baseline`): no undo step (H1, D-71's view state).
  `CORE_TABLES_CLASSIFIED` makes the build fail until it is classified.
- **Change events kept** (AD-13: every write writes them in the same transaction; `buildWriteSet`). They name the person
  and the canvas only. `changedAtTables` (`compose/model-export.ts` l. 83) does not list the table, so a hide never moves
  model/v1's `changed_at`; no list in the app shows change events of a table outside the model (step 2 checks the
  Changes view's and four-eyes' readers filter by table).
- **Baseline flag «out»** (`BASELINE_TABLES`); never in model/v1, ldm/v1, a document, InfoCatalog.
- **The local file:** format 19 → 20 with an empty `canvas_tab_hidden` (`DEV_DB_FORMAT`, `schema.ts` l. 113; `upgradeDb`
  in `file.ts`), as slice 63 did for `naming_rule`. The alternative, a `?? []` read without a format step (slice 35's
  `baseline`), saves the step but leaves two ways for one thing; the step is the rule since slice 33. The example seed is
  rebuilt (`example-db.json` carries `"format"` and every table).
- **The example store:** a new port `canvasTabs.hiddenOf(workspaceId, userId, projectId)` routed `"workspace"`
  (`router.ts` `ROUTES`; `tests/example-store.test.ts` fails without it); the example's empty table hides nothing, and its
  writes are refused (`touchesExample`). The example's tabs keep no menu (D-105), so nothing offers a hide there.
- **Reads without a round trip:** one more read in `loadProjectView`'s `Promise.all` (`project-view.ts` l. 30–39), which
  serves the canvas page and the project home; `ProjectView` gains `hidden: Uuid[]` beside `canvases`. **Never a filter of
  `ProjectView.canvases`**: it feeds the project's stats, labels, requirements, consistency, checks and `buildTree`, and
  the project home's `view.canvases[0]!` (l. 79, 94). The workspace home has no tabs; its tiles show a project's first
  canvas by `ownFirstCanvases` and are unchanged (a hidden canvas still draws its project's thumbnail: D-S10).
- **Not a column:** `workspace_member` would need a list (JSON outside AD-18's four places) and every write to it takes the
  organization's lock and the membership count rules (`count-rules.ts` l. 107).
- **Not a cookie:** `im-ctx.{user}.{workspace}` shows the cookie way (no write, no lock, every role, archived and example
  included, about 100 ids in 4 KB), but it is per browser, against H1. Kept as the fallback if D-S1 says so.
- **The cost the PRD does not name:** on Postgres a hide takes the workspace's lock (AD-38) like any write, so during a
  large import it may be refused «busy»; it is logged in the workspace's change events; and it is a migration with
  Łukasz's `pg:backup` and `pg:migrate`.
- **AD-51:** yes, a short one: the first per-person view state on the server (the table, outside undo, every role, the
  read in `loadProjectView`), with `data-model-v2.md` § 12 changed in the same pull request.

## 3. Q2 – The temporary tab, the arrivals, the second window

- **The strip** is `CanvasTabs` (`canvas-tabs.tsx` l. 42–164), rendered by `AppShell` on the project home and the canvas
  page with `view` and `currentCanvasId` from the route. **One rule decides the temporary tab:** the open canvas is in
  `hidden`. Every arrival (a tile, a link, a label, a consistency or check line, «Show on canvas», `from=catalog`, the
  canvas window) reaches the page by its address, so none needs its own code; «until another canvas opens» follows from
  the address. Help's «Open in example» opens the example, which hides nothing.
- **«+N hidden ▾»:** a Radix menu after the last tab, before «New canvas» (the prototype's place), counting the project's
  hidden canvases except the open one. The strip has no overflow logic today (`tabsListVariants` `density: "canvas"`), so
  nothing else moves.
- **Hiding the open canvas (H4):** the canvas stays in the project, so slice 12a's way after a delete
  (`leaveMissingCanvas`, `rememberNextCanvas`) does not fire. Slice 14b's rule forbids navigating after the answer. So the
  menu goes to the first visible tab **before** the hide is sent (as `leftRename`), and the hide is sent on the way
  (D-T7). If it is refused, the person is on another canvas with the hidden one still in the strip: nothing is lost.
- **The last visible canvas (H5):** the item is disabled with its title when the canvas is the project's last visible one
  for this person; the command refuses it again («Keep at least one canvas in your tabs.»). A project whose visible
  canvases all went otherwise (deleted by a colleague, removed from the project) reads as **every canvas visible**
  (D-T8): the strip never shows only a «+N hidden».
- **The second window (D-105, AD-48):** a hide goes through `useAction`, so the save state posts «changed» and the
  person's other windows of the same workspace refresh within about a second (`WindowSync`). A window showing the hidden
  canvas then shows it as a temporary tab; it does not move (only the window that hid it moves, H4). Another computer
  sees it on its next read; colleagues never (H1).
- **Rights:** see D-S2. Archived: `checkPermission` refuses everything but view and unarchive.

## 4. Q3 – Show on canvas

`bestCanvas(anchors, canvasesOf, canvases, current)` (`show.ts` l. 54) keeps the open canvas when it shows any anchor,
else takes the highest score, ties by rank. **Proposal (H3):** the open canvas is kept as today (also when it is a
temporary tab: the person is looking at it); otherwise the best of the canvases not hidden; a hidden canvas only when no
other shows an anchor. Pure, in `show.ts`: an optional `hidden` set, scored in two passes (D-T9). The canvas page builds
the ranked `places` (`page.tsx` l. 223–238) and gets `hidden` from `ProjectView`. The tooltip «Opens {canvas}» stays; a
hidden one opens as a temporary tab. A hidden canvas of **another** project is hidden by its own project's rows (D-S3), so
the page reads the person's rows for the whole workspace, not one project (the port's argument is the workspace; one read).
InfoCatalog's chooser (`canvasesShowing`) is not «Show on canvas» and is unchanged.

## 5. Q4 – The context plan

- **The lineage: one extension of `lineage.ts`** (AD-42, D-T2): `lineageSteps(target, "up" | "down", { oneStep })`
  answering the entities and tables reached with their distance (1, 2, …), from the same lookup and walk rules: up through
  mappings (attribute → its columns → their tables), calculation inputs (same entity: no new card, no step) and feeds
  (dimensional attribute → its logical inputs); down through calculation users (same entity) and feeds reading
  (logical → dimensional). A step is one hop between cards: table → logical entity → fact or dimension (the PRD's
  «one step is one hop»). A source table has no upstream; a fact or dimension has no downstream (cube mappings are
  logical → dimensional only). `tests/catalog-lineage.test.ts`'s idea extends: the union of every distance equals today's
  `lineageOf` sets on the whole demo and Performance test, both directions.
- **On the canvas page in the browser:** `lineage.ts` imports types only. The page holds the model and the requirement
  index with InfoCube's feeds (`usePageRequirementIndex`, `modules.tsx` l. 44–45). `lineageIndex(rx, model)` is built **when
  the dialog opens**, not with the page (nothing on a canvas page builds it today; § 10's bar measures it).
- **Defaults:** Lineage by kind as the PRD (logical entity: Source to target; fact or dimension: Sources; source table:
  Targets); How far: One step (the prototype's; the PRD names none); Also related entities: No, the row hidden for a
  source table (the prototype's; source tables' relationships are no «related entity»); Also requirements: None.
- **Related entities:** the ends of the object's live relationships, one step, self loops skipped; within a level by
  the level rules (`levels.ts`), so «at the object's level» needs no code; minus what lineage already added.
- **Requirements (D-S4):** «Linked to it» = what the object's own Requirements section lists (`RequirementIndex.of`, D-34:
  direct, via its attributes or columns, via mappings onto them), the list the section's «Add all to this canvas» places
  today (`requirements-section.tsx` l. 154). «Also through its lineage» = that, plus AD-42's `requirementsOf` (D-92's C1,
  D-31's scope) of every object the lineage adds (not related entities, as the prototype). Two rules for two words; the
  PRD says D-31's scope for the second and nothing for the first.
- **Cards already on the canvas** are left out of the count and named («{m} already on this canvas»), as the prototype;
  they keep their place and still anchor their own column (D-T4).
- **Live canvases:** not offered (§ 7).

## 6. Q5 – The placement

- **Today:** «Show its sources» and «Add all to this canvas» call `ui.placeBeside(missing, card, side)`
  (`ModelCanvas.tsx` l. 1406–1454): one column `BESIDE_GAP` 160 px beside the anchor (`besideSpots`, 16 px steps,
  `PLACE_GAP` 24, 32 px apart), then `placeCards`, fit by `showBounds` only when a card left the view. Requirement cards
  use `requirementCardSpots` (`requirement-placement.ts` l. 28). Slice 62's `ldmLayout` (`src/domain/ldm/layout.ts`) is
  the precedent of a pure plan with bounds, shown by `ui.showRect`.
- **Proposal:** a pure `contextPlan` in `src/domain/canvas/context.ts` (the PRD's name) taking the groups with distances,
  the anchor's rectangle, the cards' heights (`cardHeightOf`) and the occupied rectangles, and answering each card's spot
  and the bounds: sources in columns `x = anchor.x − d·(width + 160)`, targets `x = anchor.right + 160 + (d−1)·(width +
  160)`, each column from the anchor's top down by `besideSpots`' step and gaps; related entities in rows of three below the
  anchor (120 px under it); requirement cards in one column 120 px after the last target column (the prototype's numbers).
  It reuses `besideSpots`' clash rule and adds **expanded frames as obstacles** (D-S6). Snapped to the canvas's grid.
- **The view:** `ui.showRect(bounds)` → `showBounds`, which keeps the toolbar's 70 px (`TOOLBAR_TOP_ROOM`); always, not
  only when a card left the view (the PRD's «fits the object and everything added»).
- **Selection and Focus:** D-S5.

## 7. Q6 – Rights and places

- **Who adds:** placing cards is `canvas.edit_items` (owners, admins, modelers, `permissions.ts` l. 58). The card menu's
  quick items are hidden for others and on a live canvas (`canvas-host.tsx` l. 428–429); «Add context…» follows the same
  test. The prototype shows it to every role and refuses on Add: the app hides it (D-T10). The archived workspace refuses
  every write and hides editors' items already; the example is everyone's Reader, so nothing shows there.
- **Live canvases:** each card there needs the label question (slice 3b, `LIVE_ONE_AT_A_TIME`); the server refuses several
  cards (`canvas-item.ts` l. 238). Not offered, as the PRD says.
- **The card menu:** in `cardItems` (`canvas-host.tsx` l. 423–490), right after «Show its sources (n)» or «Show the
  entities it feeds (n)», before «Draw a relationship from here» (the prototype's place). Facts and dimensions use the same
  `cardItems` (`kind: "ent"`), so no InfoCube `cardMenu` item is needed; the plan reads InfoCube through the requirement
  index's feeds, which InfoMapper already takes (AD-33 holds).
- **The panel buttons (not in the prototype):** D-S7. The dialog anchors on the object's card on the open canvas; from a
  panel the object may not be on it.

## 8. Q7 – The scrollbar's cause (read from the code; measured by a spec in step 2)

- **The chain:** `<html class="h-full">`, `<body class="flex min-h-full flex-col">` (`layout.tsx` l. 43–44, overflow
  visible), `AppShell`'s workspace mode `div.flex.h-dvh.min-h-0.flex-col` (`app-shell.tsx` l. 79) with
  **`<main className="min-h-0 flex-1 overflow-auto">` (l. 82): the page's scroller, not positioned.** The project home's
  and the canvas page's `<main>` are `relative min-h-0 flex-1 overflow-auto` (l. 94, 113).
- **The element:** slice 63's `<label className="sr-only" …>` in every kind's row of the Naming rules table
  (`naming-rules-box.tsx` l. 157, commit `06736f8`). `sr-only` is `position: absolute` (1 × 1 px, clipped). With nothing
  positioned above it, its containing block is the initial one (the window), not `<main>`: it sits where it would flow, far
  below the window's height inside `<main>`'s scrolled content, and adds to the **window's** scrollable overflow, not
  `<main>`'s. `html` and `body` are `overflow: visible`, so the window gets a second vertical scrollbar beside `<main>`'s,
  scrolling empty space under the `h-dvh` frame. `clip-path` hides the label but not its overflow.
- **Not the wrappers:** the three `overflow-x-auto` wrappers (`conventions.tsx` l. 171, slice 23; `stereotypes-box.tsx`
  l. 84, slice 24; `naming-rules-box.tsx` l. 54, slice 63) have no height limit and nothing overflows them vertically: they
  do become `overflow-y: auto` by CSS's rule, but stay as tall as their tables. The PRD's «presumably the `overflow-x-auto`
  trap» is not the cause. The tab list (`tabsListVariants`) is `overflow-x-auto` with hidden scrollbars; harmless.
- **The other tabs:** Overview, Documentation, Baselines, People and the settings have no `sr-only` element and no
  constrained scroller (Baselines' `max-h-[66vh] overflow-auto` is inside its fixed dialog). The project home's `<main>` is
  `relative`. Only Metadata conventions shows it, at every width with a long enough tab (to be confirmed by the spec).
- **The fix (D-T11):** `relative` on the workspace mode's `<main>` (one class, as the two other modes): it contains every
  positioned descendant of every workspace home tab, now and later. The `sr-only` label stays (it names the field).
- **The spec (S64-05, in CI, step 2 then step 3):** each workspace home tab (`?tab=` overview, docs, baselines, people,
  conventions, settings; InfoCube on for more rows) and the project home, at 1280, 1440, 1920 and 390 px: (1) the window
  does not scroll (`document.scrollingElement.scrollHeight <= clientHeight`); (2) no element but `<main>` with
  `overflow-y` `auto` or `scroll` has `scrollHeight > clientHeight + 1`, leaving out elements whose scrollbar is hidden
  (`scrollbar-width: none`). Step 2 runs it before the fix (expected red on conventions: the measurement) and step 3 after.
  The PRD's «fails on any but the page's» means `<main>`; the window is checked separately (1).

## 9. Q8 – Prototype 22.1 against the app

| # | Prototype | App (proposal) |
| --- | --- | --- |
| 1 | `tabHide` lives in the workspace state `S`, so an undo of an earlier model change brings back the older hidden list (its own comment says «not in undo») | a table outside undo: an undo never touches it |
| 2 | Hidden ids per person, not per project; «Show all» clears this project's ids | per project (D-S3) |
| 3 | Hiding the open canvas: `switchDia` after the change | go to the first visible tab before the hide is sent (slice 14b) |
| 4 | Toast «“{name}” is hidden from your canvas tabs. It stays in the project; colleagues still see it.»; `showAgain` set but unused (no «Show again» button) | the same text, no button (D-S8 asks) |
| 5 | Tab and tile menus for every role (a tile menu exists for all) | the app's tile menu is editors' only; D-S2 |
| 6 | The popover's open-canvas exclusion ignores the workspace home (`!V.wsHome` missing) | the strip exists only on project pages: no case |
| 7 | `keepScroll` restores the scroll three times (now, a frame, 60 ms) | no fresh page is needed: the hide's answer updates `hidden` in place (no `router.refresh`, the home's tiles keep their DOM), and focus stays on the eye; the window refresh of another window keeps its scroll as today. A test reads `scrollTop` before and after (S64-02) |
| 8 | «Add context…» for every role, refused on Add (`permitChange`) | hidden for non-editors (§ 7) |
| 9 | No panel buttons | the PRD asks for them: D-S7 |
| 10 | Placement avoids cards only; a card in a frame joins it | D-S6 |
| 11 | Undo has no label; toast «Added {n} card(s) around {name}; Focus is on.» | undo «Add the context of {name}» (AC-7); the toast as the prototype's, with Undo, the Focus part by D-S5 |
| 12 | Focus on the object (`V.focus = true`) lights what the prototype's `relatedOf` lights | D-S5 |
| 13 | Lineage walks entities' `feeds` (column mappings) and the cube's `mTo`/`mFrom` | AD-42's walk with distances (D-T2), the same reach |
| 14 | «Also through its lineage» with Lineage «None» equals «Linked to it» | the same |
| 15 | `goTo` (Show on canvas) ignores hidden canvases | AC-4's preference (§ 4) |
| 16 | No limit but the over-30 warning | `placeManyOnCanvas` takes at most 200 cards: D-S11 |

**Help:** the canvas tabs' topic is **`a_projects` «Projects and canvases» in chapter A** («A canvas opens as a tab above
the drawing…»), not chapter F: the sentence on hiding and «+N hidden» goes there as one more `how` line. The guide «Add
context to a canvas» goes into chapter F after «A canvas in a new window» (`f_context`, a guide: one more active
topic in `docs/help/README.md`'s count), with the "?" by the dialog's title (`HELP_TERMS`, its `where` the dialog's
file). Its place in the example: the canvas «Topic: Show on canvas» or the overview with Bike selected; the example is
read only, so the guide says the dialog is not offered there (D-T12). `a_show` gets one line: a canvas hidden from your
tabs is chosen last. **Portfolio:** InfoMapper's line «Add context to a canvas; hide canvases from your tabs» and `asOf`.

## 10. The bar for the preview (AC-9)

The preview's cost is the lineage index (built once when the dialog opens) and the plan per option change. References:
`lineageIndex` for every workspace takes 7.3 ms at KB's size and 33.5 ms at four times (AD-42's bench, Node).

**Proposal**, a new `scripts/bench-canvas-context.ts` (Node, the median of 20), on Performance test and on D-75's
synthetic model (`scripts/lib/synthetic-checks.ts`: about 2,000 entities, 20,000 attributes, 3,000 mappings, 1,500
dimensional mappings) **with requirements added** from `syntheticIndexInput` (500 requirements, 3,000 links; the synthetic
model has none):

| What | Bar |
| --- | --- |
| The dialog opens: `lineageIndex` + the default plan for the busiest entity | ≤ 100 ms on the synthetic model, ≤ 30 ms on Performance test |
| One option change (the plan only, the index kept), the worst option (Source to target, the whole chain, related, through its lineage) | ≤ 16 ms (one frame) on both |
| The placement of the largest plan (≤ 200 cards) | ≤ 30 ms |

The browser in the measurement build is a reference figure, not a gate (as slice 20's). A missed bar stops the step
(The slice cycle, 6).

## 11. Risks

- **`lineage.ts` changes** under InfoCatalog's Lineage, Impact, the lineage table and the conditions: the extension must
  leave `lineageOf` and `impactOf` byte for byte (the existing tests, plus the union test of § 5).
- **One combined place command** touches the save chain's several-row saves and undo's change groups (shared
  infrastructure: the step's full run, «Test runs»' exception).
- **A new core table** touches the table registry, the local adapter, the Postgres reads, the example seed and both
  `pg:` copies (shared infrastructure; full run in step 2's commit or step 3's, said in the report). `pg:backup` copies
  by `workspace_id`, so the new table is in KB's backup once it exists; Łukasz's `pg:backup` before `pg:migrate` runs from
  `dev`'s code (it names a table the database does not have yet).
- **A hide is a write under the workspace's lock** (AD-38): during a long import a hide may be refused «busy».
- **The plain e2e seed** gets no hidden rows, so earlier specs see every tab as today.
- **The full run:** `slice-64` joins part 25 (from `slice-58`); slice 63's runs kept every part under 1,700 MB (part 2
  1,680); the heap rule applies.
- **The path:** full (one migration, the local file's format, shared infrastructure), four steps as the PRD lists.

## 12. D-S questions (business; Łukasz decides)

- **D-S1 Where the hiding lives.** (a) The database, per person, every computer (H1, the PRD; § 2's costs: a migration, a
  logged write under the workspace's lock); (b) a cookie per browser (`im-ctx`'s way: no write, any role, archived and the
  example too; lost on another computer or browser). **Recommendation: (a)**, as H1 decided; the costs are small.
- **D-S2 Who may hide.** (a) Every role, readers and reviewers too (their tab menu gets the item after «Open in a new
  window»; the project home's tiles get the eye, and a tile menu with the one item for them); (b) editors only.
  **Recommendation: (a)**: it is the person's own view, as D-71's layer switch is for every role. And in an **archived
  workspace**: (a) allowed (AD-09's list grows by this one action, «it changes nothing in the workspace»); (b) refused as
  every write. **Recommendation: (a).**
- **D-S3 Per project or per canvas.** A canvas may be in several projects (D-28). (a) Hidden per project: hiding it in
  Order management leaves it in Customer 360's tabs; «Keep at least one» per project; (b) per canvas: hidden in every
  project it is in, refused while it is the last visible canvas of any of them. **Recommendation: (a)**, the strip is a
  project's, and the rule stays simple.
- **D-S4 Which requirements.** «Linked to it»: (a) what the object's Requirements section lists (direct, via its
  attributes or columns, via mappings onto them; D-34) **(recommended)**; (b) direct links only. «Also through its
  lineage»: (a) the same, plus every requirement whose scope holds an object the lineage adds (AD-42's `requirementsOf`,
  D-31's scope as InfoCatalog's Lineage reads it) **(recommended)**; (b) only the added objects' own Requirements
  sections.
- **D-S5 Focus after adding.** Focus on the object lights one step without InfoCube's feeds, so most of a chain fades.
  (a) Select the object and turn Focus on as today (the chain faded); (b) select the object and everything added (the
  selection's «several» Focus lights them all; the details panel shows the selection, a click on the object narrows it);
  (c) select the object, Focus unchanged. **Recommendation: (b)**: what was added is what lights up; the toast says
  «Focus is on.» only when it is.
- **D-S6 Frames.** (a) The plan avoids expanded frames as it avoids cards, so an added card never joins a frame
  **(recommended)**; (b) as the prototype and today's placing: a card that lands in a frame joins it and the frame grows.
- **D-S7 The panel buttons.** Not in the prototype. (a) «Add context…» in the entity panel's and the source table panel's
  kind line after «Show on canvas», for editors, disabled with «Place it on this canvas first.» when the object has no card
  on the open canvas, and on a live canvas (`LIVE_ONE_AT_A_TIME`) **(recommended)**; (b) the panels' «Feeding sources» /
  «Feeds entities» folds' foot; (c) no panel button (the card menu only).
- **D-S8 A «Show again» in the hide's toast.** The prototype prepared it and does not show it. (a) No button: the menu,
  «+N hidden» and the home's eye show it again **(recommended)**; (b) a button «Show again» in the toast.
- **D-S9 The fact's «Show its sources».** Today it says «Sources are all on this canvas» on a fact or dimension whose
  logical sources are missing (§ 1, 9). (a) In this slice, it counts InfoCube's feeds one step (the same as «Add context»'s
  One step Sources) **(recommended: the card menu is touched anyway)**; (b) a `fix/` branch outside the slice; (c) hidden
  on facts and dimensions.
- **D-S10 The workspace home's project tile.** It draws the project's first canvas (D-29). (a) Unchanged, the first canvas
  even if the person hid it **(recommended: the thumbnail is the project's, not the person's tabs)**; (b) the first visible.
- **D-S11 Over 200 cards.** `placeManyOnCanvas` places at most 200 at once. (a) «Add» disabled with «At most 200 cards
  at once. Choose One step, or a new canvas.» **(recommended)**; (b) raise the limit for this command.

## 13. D-T proposals (technical; quoted at the closing)

- **D-T1** `canvas_tab_hidden` as § 2: a core link table (`workspace_id`, `user_id`, `project_id`, `canvas_id`, created
  columns; primary key over the four), outside undo, change events kept, baseline «out», never exported, local format 20,
  the port `canvasTabs` (`hiddenOf` for a workspace and person, every project; routed «workspace» in the example's
  router), read in `loadProjectView`'s `Promise.all` as `ProjectView.hidden`, never filtering `canvases`. The commands
  `hideCanvasTab` and `showCanvasTabs` (one or every canvas of a project) under a new action `canvas.hide_tab` (D-S2's
  roles; in `ALLOWED_WHEN_ARCHIVED` if D-S2 (a)). AD-51 records it; `data-model-v2.md` § 12 changes.
- **D-T2** The lineage with distances in `lineage.ts`: `lineageSteps(target, direction, { oneStep })` over the same lookup
  and walk (entities and tables with their distance; calculations inside an entity are no step); `lineageOf` and
  `impactOf` unchanged; a test that the union of the steps equals `lineageOf`'s sets per direction on the demo,
  Performance test and the synthetic model.
- **D-T3** The plan is pure: `contextGroups` (lineage steps, related ends, requirements by D-S4) and `contextPlan` (spots
  and bounds) in `src/domain/canvas/context.ts`; the dialog's counts and names from the groups; the first 12 names by
  distance, then by name (`compareText`).
- **D-T4** Cards already on the canvas stay; the plan leaves them out and they are named in the count.
- **D-T5** One command for both kinds of card: `placeContext` (or `placeManyOnCanvas` widened with requirement cards) in
  one change group, label «Add the context of {name}» (`writeSet.label`), refused on a live canvas, at most 200 cards; the
  canvas's queue (`enqueueGroup`), the answer's `selectMade`.
- **D-T6** The dialog's answers inside it (D-107): a refusal of the add is drawn in the dialog; only success closes it.
- **D-T7** Hiding the open canvas goes to the first visible tab before the hide is sent (slice 14b's rule); the hide's
  answer updates `hidden` without a fresh page.
- **D-T8** A project with no visible canvas for the person reads as every canvas visible (the rows stay).
- **D-T9** `bestCanvas` takes an optional `hidden` set: the open canvas kept; else the best visible; else the best hidden.
- **D-T10** «Add context…» is shown where today's quick items are (`canvas.edit_items`, not a live canvas), never in the
  example.
- **D-T11** The scrollbar: `relative` on `AppShell`'s workspace-mode `<main>`; S64-05 guards every workspace home tab and
  the project home at four widths.
- **D-T12** Help: one `how` line in `a_projects`, one in `a_show`, the guide `f_context` in chapter F with its "?" by the
  dialog's title and its place in the example; the README's counts.
- **D-T13** The bench `scripts/bench-canvas-context.ts` with § 10's bars.

## 14. Outside this slice

As the PRD lists: several selected cards, requirement cards and concepts as the object, a depth between one step and the
chain, profiles, hiding for everyone, hiding projects.

## 15. Łukasz's answers to step 1 (18 December 2026)

The PRD's corrections in step 1's report are accepted: `lineage.ts` is extended with a walk that counts steps by direction
(`lineageOf` and `impactOf` unchanged); one new command for one undo step; AD-51 for the first per-person view state on the
server; the canvas tabs' topic is `a_projects`; the scrollbar's cause as read in § 8.

- **D-S1** The database (as H1).
- **D-S2** Every role may hide and show canvases in its own tabs, in an archived workspace too (a person's view state, not
  a model change); the exception to the archive's write refusal is recorded in AD-51.
- **D-S3** Per project: a hide belongs to the person, the project and the canvas; the same canvas stays visible in the
  person's other projects.
- **D-S4** As proposed: «Linked to it» is what the object's Requirements section lists; «Also through its lineage» adds
  what InfoCatalog's Lineage shows for each added object.
- **D-S5** After adding, the object and everything added are selected, so it all lights up.
- **D-S6** The plan avoids frames.
- **D-S7** «Add context…» after «Show on canvas» in the entity and table panels, disabled with «Place it on this canvas
  first.» when the object has no card here.
- **D-S8** No «Show again» in the hide's toast.
- **D-S9** The fact's «Show its sources» is mended in this slice (InfoCube's feeds, one step), with a spec.
- **D-S10** The workspace home's project tile is unchanged.
- **D-S11** Over 200 cards, «Add» is disabled with the reason.
- **The bars** as § 10 proposes: opening ≤ 100 ms on the synthetic model and ≤ 30 ms on Performance test; an option change
  ≤ 16 ms; the placement ≤ 30 ms.

Step 2 as the PRD says: the storage and the migration (`pg:migrate` against `infomapper-dev` is Łukasz's step later), the
commands, the extended lineage walk, the context plan and placement, the `bestCanvas` preference, the scrollbar spec red
before and green after the fix, unit tests, the draft PR and a full run (shared infrastructure).

## 16. Step 2: the domain and the data (18 December 2026)

**The storage (D-S1 to D-S3, D-T1, AD-51).** `canvas_tab_hidden` (migration `20261218120000_canvas_tab_hidden.sql`, not run
against `infomapper-dev`: Łukasz's step): `id`, `workspace_id`, `user_id`, `project_id`, `canvas_id`, the standard columns;
one live row per person, project and canvas (`canvas_tab_hidden_live_ux`), the row always the person's own
(`canvas_tab_hidden_own_ck`), RLS on. A difference from § 2's proposal: **an id and a soft delete instead of a link table**
(a show soft-deletes the row, a hide inserts one), so undo's and the change events' link-table cases stay untouched; the
rows are few. Outside undo (`OUTSIDE_UNDO`), baseline «out», change events kept, never in model/v1 (`changedAtTables` does
not list it). The local file's format 20 (`upgrade-20.test.ts`), the example seed rebuilt (its format only). The port
`canvases.hiddenTabs(workspace, person)` on both adapters (routed «workspace» in the example's router by `canvases`'
rule), its case in `tests/contract/reads.test.ts` with three rows (a live one, one shown again, a colleague's).
`ProjectView` gains `hidden` (this project's, tab order), `hiddenTabs` (every project's, for «Show on canvas») and
`canHideTabs`, read in `loadProjectView`'s one `Promise.all`; `canvases` is unchanged.

**The rights (D-S2).** `canvas.hide_tab`: every role, in `ALLOWED_WHEN_ARCHIVED` (the one action besides view and
unarchive); `permissions.test.ts` checks the matrix and the archive. `canHideTabs` is false in the example (its writes are
refused anyway).

**The commands** (`src/domain/commands/canvas-tabs.ts`): `hideCanvasTab` (not found outside the project, «That canvas is
hidden from your tabs already.», «Keep at least one canvas in your tabs.» for the last visible) and `showCanvasTabs` (one,
several or «all» of the project; «Nothing is hidden from your tabs here.»). The pure rules
(`src/domain/model/canvas-tabs.ts`): `hiddenInProject` (D-T8: nothing visible reads as all visible), `isLastVisible`,
`tabStrip` (the temporary tab and «+N hidden»'s list), `nextAfterHide` (H4), `hiddenPlaces` (every project's hides by
the same rule), the texts. The actions `hideCanvasTabAction`, `showCanvasTabsAction` (`src/app/_actions/canvas-tabs.ts`).

**Show on canvas (H3, D-T9).** `RankedCanvas.hidden`; `bestCanvas` keeps the open canvas (a temporary tab too), else the
best canvas not hidden, else the best hidden one. The canvas page marks each place hidden in the project the jump opens it
in (`hiddenPlaces`); the project home's model check lines and their «Show all» read the person's hidden canvases too.

**The lineage steps (D-T2).** `stepsOf(start, "up" | "down", { oneStep })` in `lineage.ts`: the same edges as
`lineageOf`'s walk, a 0-1 breadth-first walk over attributes (a calculation inside an entity costs nothing, a mapping
or a feed one step), each entity and table with its distance; `lineageOf` and `impactOf` unchanged. Tests: the unit
model (a dimension's sources, a table's targets, InfoCube off), and on the demo (19 starts) and Performance test every
entity and table: up and down together reach exactly `lineageOf`'s entities and tables, and one step equals the chain's
distance 1.

**The plan and the placement (D-S4, D-S6, D-S11, D-T3, D-T4).** `contextGroups` (`src/domain/model/context.ts`, with the
defaults, the limits 30 and 200 and every text of the dialog) and `contextLayout` (`src/domain/canvas/context.ts`).
`tests/canvas-context.test.ts` runs every element card of every canvas of the demo and of the help's example with all 48
option combinations: each card once, never the start or a card already there, distances 1 with One step, no placed card
over a card, a requirement card or an expanded frame nor over another placed card, sources left of the object and targets
right of it, on the 8 px grid; and the demo's cases (Dim Customer's three logical sources, REQ-210 only through the
lineage, the cards on the canvas counted apart). The sweep takes about 2 s alone; it has a timeout of 60 s of its own,
since with the whole suite in parallel it passed Vitest's 5 s once.

**One undo step (D-T5).** `placeContext` (`commands/canvas-item.ts`): `placeManyOnCanvas`' and `placeRequirementCards`'
rules in one change group, its label «Add the context of {name}», the start on the canvas («Place it on this canvas
first.»), at most 200 cards; `placeContextAction`. The screens call it in step 3.

**D-S9** (the fact's «Show its sources» with InfoCube's feeds) goes with the card menu in step 3, with its spec.

**The scrollbar (AC-8, D-T11), measured.** S64-05 (`e2e/slice-64/S64-05.spec.ts`; the workspace home's six tabs with the
full demo and the project home, at 1280, 1440, 1920 and 390 px) on `cb577dc`, before the fix, run
[50323371896](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50323371896): red at every width, and only on
Metadata conventions, only because the window itself scrolled (3,209 / 900 px at 1280; 3,189 at 1440 and 1920; 4,302 / 844 at
390); no other element had a second scrollbar on any tab or the project home. § 8's reading holds. The fix on `6bbe878`:
`relative` on `AppShell`'s workspace-mode `<main>`.

**The checks.** After the fix, S64-05 on `6bbe878`, run
[50324820954](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50324820954): green at every width. Locally,
one at a time: `npm run lint` passes, `npm run typecheck` passes, `npm test` 3,414 passed and 18 skipped with one failure
(the example's sweep at Vitest's 5 s under the whole suite's load; it has 60 s of its own since `6bbe878`, then 7 of 7).

**The full run** (shared infrastructure: the table registry, the local adapter's format, the canvas page's and the homes'
reads), on `6bbe878`, run [50324844283](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50324844283):
1,317 passed, 0 failed, 17 skipped, 0 flaky; 20 min wall clock (15:18 to 15:38). The parts' times (min): 1: 12.2, 2: 8.5,
3: 4.5, 4: 6.0, 5: 4.7, 6: 8.1, 7: 5.7, 8: 3.5, 9: 6.6, 10: 4.0, 11: 7.0, 12: 4.5, 13: 6.2, 14: 5.4, 15: 3.7, 16: 6.5,
17: 9.4, 18: 2.7, 19: 5.5, 20: 5.2, 21: 2.7, 22: 3.5, 23: 8.2, 24: 2.9, 25: 6.7. Heap peaks (MB, the servers' memory logs):
2: 1,805, 19: 1,687, 7: 1,594, 1: 1,527, 23: 1,514, 9: 1,512, 25: 1,511, 4: 1,500; the others under 1,450. **Part 2 is
above 1,700 MB for the first time** (1,680 and 1,685 in slice 63's runs): the heap rule cuts it after a second full run in
a row above 1,700 MB (or at once above 1,900); step 3's run decides. The diff from the tested commit is Markdown in `docs/`
only (`git diff --stat 6bbe878..HEAD`).

## 17. Step 3: the screens (18 December 2026)

**Hiding canvases (AC-1 to AC-4).**
- **The menus.** A tab's menu has «Hide from my canvas tabs» / «Show in my canvas tabs» after «Open in a new window»; a
  tile's menu starts with it (`HideTabItem`, `canvas-menu.tsx`). For the project's last visible canvas the item is
  disabled with «Keep at least one canvas in your tabs.» as its title (H5). The item is there for every role and in an
  archived workspace (D-S2); not in the example. Readers' and reviewers' tiles now have a menu, holding this item alone
  (`CanvasWindowMenu` with `hiding`).
- **The tiles.** Each tile has an eye (`button-tile-eye`, `aria-pressed`), shown on hover, always on a hidden tile, and
  disabled on the last visible canvas. A hidden tile's thumbnail is faded, its name and line are grey, and it carries the
  badge «Hidden from your tabs». «{n} hidden from your tabs» stands beside the Canvases heading (`HiddenTabsCount`).
- **The strip.** The strip follows `tabStrip`. A hidden canvas that is open is a temporary tab: italic, a crossed eye, and
  the title «Hidden from your tabs: shown while it is open. Its menu shows it again.». «+N hidden ▾» comes before «New
  canvas» (`HiddenMenu`). A name opens the canvas as a temporary tab, the eye shows it again, and «Show all in my tabs»
  shows them all. Hiding the open canvas goes to the first visible tab before the hide is sent (D-T7).
- **One store in the browser.** `src/app/_components/hidden-tabs.ts` changes the strip, the tiles and the count at once,
  and undoes the change after a refusal. The change is tied to the stored list it was made over, so the action's fresh
  page, or another window's, takes over. The tiles keep their elements, so the home keeps its scroll and the eye keeps the
  focus (S64-02 reads both).

**«Add context…» (AC-5 to AC-7, D-S4 to D-S7, D-S11).**
- **The dialog** is `src/app/_panels/context-dialog.tsx`. The options are segmented controls, with no «Also related
  entities» row for a table, and every text is from `CONTEXT_TEXTS`.
  - The preview counts by group and kind, names the first 12, and counts the cards already here apart.
  - Over 30 cards it warns; over 200, «Add» is disabled with the reason.
  - A refusal is drawn inside the dialog, and only an add that took closes it (D-T6).
- **Where it is offered.** The card menu has «Add context…» after «Show its sources» / «Show the entities it feeds», for
  editors and not on a live canvas (`toolbox-add-context`). The entity and table panels have it after «Show on canvas»
  (`AddContextButton`), disabled with «Place it on this canvas first.» without a card here.
- **The lineage index** (`lineageIndex`) is built the first time the dialog or a fact's card menu needs it, once per
  page's index (`lineageNow` in `canvas-host.tsx`), never with the page.
- **Adding.** The canvas's `addContext` (`ModelCanvas.tsx`) places by `contextLayout`, clear of the cards, blocks,
  notes, requirement cards and expanded frames. It writes with `placeContextAction`, one undo step, and fits the view to
  the object and everything added. The toast is «Added {n} cards around {name}.» with Undo. The object and the added
  cards are selected once the fresh page has drawn them (D-S5).
- **A defect found and fixed in this step.** A multi-selection of cards not yet drawn was pruned to the object's card
  at once, by the canvas's own rule (slice 2c's `pruneMulti`). The selection now waits for the cards, for up to 5 s.
- **The fact's «Show its sources» (D-S9).** A fact or a dimension counts and places the logical entities one step up
  AD-42's lineage (InfoCube's feeds). A logical entity's sources are unchanged (column mappings).

**The panels' kind line.** With «Add context…» beside «Show on canvas» and ‹ ›, the entity and table panels' kind text
had almost no width at 1,280 px and wrapped word by word. The kind line now puts its buttons on a second row when the
text would get narrower than 7rem (`Kind`, `fields.tsx`); every panel's kind line follows the same rule, and nothing
changes where there is room.

**Specs (CI).**
- S64-01: hiding from the tab and tile menus, the open canvas moving on, the last one refused, Customer 360 and a
  colleague unaffected, and «Show on canvas» choosing the next visible canvas.
- S64-02: the eye with the scroll and the focus kept, the faded tile and the count, «+N hidden ▾», the temporary tab
  leaving, the list's eye, «Show all» and the disabled last eye.
- S64-03: the card menu's place; defaults per kind; the preview against the domain's `contextGroups` on the e2e file for
  five option sets; the panels' button, enabled and disabled; the warning with 31 linked requirements; nothing for a
  reader; the fact's «Show its sources».
- S64-04: one undo step, the columns by distance, no overlaps on the page, the selection of every card, the view, and
  Undo.
- S64-05: unchanged.

The five files passed 3 rounds of 3 in [50367244109](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50367244109).

**Earlier specs changed, and why.**

| Spec | Change | Why |
| --- | --- | --- |
| `slice-00/S0-06` | a reviewer's tile has a menu with «Hide from my canvas tabs» alone; the tab menu holds it after «Open in a new window» | D-S2: every role hides; slice 60's W3 had no tile menu for them |
| `slice-60/S60-01` | the reviewer's, reader's and archived workspace's tab menu lists both items (one separator); two test titles say so | D-S2, and AD-51's exception for an archived workspace |
| `slice-02a/S2A-13` | the reviewer's tab menu lists both items | D-S2 |
| `slice-46/S46-04` | the panel's first heading is scrolled into view before its double click | the kind line's second row puts it under the status bar at 1,280 × 770; the double click hit «Model checks» there |

**What the specs do not cover.**
- A live canvas offers no «Add context…»: this is the same test as the card menu's quick items, and the command's
  refusal has a unit test.
- More than 200 cards: `contextAddRefusal` and `placeContext` have unit tests.
- The second window following a hide: AD-48's signal is unchanged; a hide reports to the save state like any write.

**The checks.**
- Locally, one at a time: `npm run lint` passes, `npm run typecheck` passes, `npm test` 3,415 passed and 18 skipped.
- **The first full run**, on `97947db`, [50367223167](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50367223167):
  3 failures.
  - S2A-13: an earlier spec I had not found.
  - S46-04: the kind line above.
  - S58-02: `page.goto` timed out on `/catalog`; it passed 3 rounds of 3 in
    [50371375840](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50371375840), a flake.
- **After the fixes**, S46-04 passed 3 rounds of 3 in
  [50373358576](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50373358576).
- **The full run on `1760e11`**, [50373899338](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50373899338):
  1,324 passed, 0 failed, 17 skipped, 0 flaky; 16 min wall clock (20:41 to 20:57).
  - The parts' times (min): 1: 12.3, 2: 8.6, 3: 4.8, 4: 8.4, 5: 4.3, 6: 5.5, 7: 5.3, 8: 2.6, 9: 8.8, 10: 3.9, 11: 5.6,
    12: 6.8, 13: 7.3, 14: 4.5, 15: 3.5, 16: 4.4, 17: 6.6, 18: 2.7, 19: 7.5, 20: 5.4, 21: 2.2, 22: 2.6, 23: 8.1, 24: 3.8,
    25: 7.9.
  - Heap peaks (MB, the servers' memory logs): 11: 1,703, 7: 1,655, 2: 1,610, 16: 1,547, 1: 1,526, 19: 1,504, 23: 1,504,
    25: 1,483; the others under 1,400.

**The heap rule: nothing to cut.**
- Part 2 was 1,805 MB in step 2's run, 1,302 in the first full run here and 1,610 in this one: not two full runs in a
  row above 1,700.
- Part 11 is above 1,700 for the first time (1,215 in the first full run here); part 7 was 1,722, then 1,655.
- No part passed 1,900.

## 18. Step 4: help, portfolio, the bench, ui:check, the docs (18 December 2026)

**Help (AC-9, D-T12).**
- **The guide.** «Add context to a canvas» (`f_context`) comes last in chapter F. Its place is the example's overview
  with Bike selected; the example is read only, so the walk shows the place and sends the reader to their own workspace.
- **Its "?"** stands by the dialog's title (`addContext`, a prefix label «Add the context of » with the object's name).
  The dialog closes when the help page opens.
- **Two new sentences.** «Projects and canvases» (`a_projects`) has one on «Hide from my canvas tabs», the eye and «+N
  hidden ▾». «Show on canvas and model checks» (`a_show`) has one saying that a hidden canvas is chosen last.
- **No seed change.** The README's counts are updated (97 topics).

**The portfolio.** InfoMapper's Today has «Add context to a canvas: an object's sources, targets and requirements in one
step; hide canvases from your tabs»; `asOf` is 18 December 2026.

**The bench** (`scripts/bench-canvas-context.ts`, D-T13; Node, the median of 20; every bar met):

| What | Synthetic (D-75's, with 500 requirements and 3,000 links) | Performance test | Bar |
| --- | --- | --- | --- |
| The dialog opens (`lineageIndex` and the default plan) | 13.8 ms | 1.8 ms | 100 ms / 30 ms |
| An option change at the worst options | 0.3 ms | 0.4 ms | 16 ms |
| The placement of the worst plan (11 and 31 cards) among 298 | 0.4 ms | 0.6 ms | 30 ms |
| The placement of 200 cards among 300 (the limit) | 4.1 ms | 4.1 ms | 30 ms |

The worst plan is taken from the 200 busiest logical entities. The synthetic model's lineage is shallow (one mapping per
attribute), so its worst plan is 11 cards; the 200-card row measures the limit itself.

**ui:check** (run alone), report `.data/ui-check/slice-64-20261218-2122/`.
- **The screens.** `canvas-hidden-tabs` («+2 hidden ▾» open on the Sales star), `canvas-temporary-tab`,
  `dialog-add-context` (from the entity panel's button), `canvas-entity` and `canvas-source-table` (the kind line with
  both buttons), and `project-home-star` (the faded tiles and the count). Each ran at 1280, 1440 and 1920 px in light
  and dark, and at 390 px in light.
- **The data.** `hiddenTabsScreens` hides «Customer & orders» and the narrow canvas from Łukasz's tabs in Order
  management. Its first run found that my data wrote no hidden rows (a link table has no `deleted_at`); after the fix
  every screen drew.
- **The results.** No overlap, text spill, run-together words, control past the edge, cut text or text under 12 px on
  the new screens. The project home has two overlaps at every width: the eye of a hidden tile, always shown as prototype
  22.1 draws it (`.teye.on`), lies on the tile's link, as the ⋯ does when it shows. This is by design.
- **Small targets.** The «small» counts were there before slice 64 (the project home's 4, the panels' 1 and 2).

**The docs.**
- `docs/decisions.md`: D-109 (hiding canvases) and D-110 (Add context).
- AD-51 (the table, the archive's exception) with the D-T list (D-T1 to D-T15).
- Notes under D-71 (view state, readers' tile menu), D-98 (Show on canvas's preference; the kind line's second row,
  Łukasz's step 3 answer), D-105 (the tab menu's item, the other window), D-107 (the dialog's answers inside it) and
  AD-09 (the archive's one write).
- `docs/data-model-v2.md`: the table `canvas_tab_hidden` and § 12's sentence. `CLAUDE.md`: the slice's paragraph and its
  architecture entry. `docs/help/README.md`.

**Earlier specs changed in step 4, and why.**

| Spec | Change | Why |
| --- | --- | --- |
| `slice-48/S48-03`, `slice-50/S50-01`, `slice-51/S51-01`, `slice-52/S52-01`, `slice-53/S53-01`, `slice-55/S55-01`, `slice-56/S56-01`, `slice-57/S57-01`, `slice-58/S58-01`, `slice-59/S59-03` | the help page's topic buttons 97 → 98 | the guide «Add context to a canvas» |
| `slice-56/S56-01` | chapter F's titles end with «Add context to a canvas» | the same |
| `slice-60/S60-05` | «A canvas in a new window» is chapter F's second to last | the same |
| `slice-48/S48-01` | `addContext` among the keys shown outside the canvas's panels (by S64-06) | the "?" by the dialog's title |

**Unit tests changed.**
- `tests/help-topics.test.ts`: 97 topics, 35 guides, chapter F's order, 97 places, 90 distinct.
- `tests/help.test.ts`: the registry's labels and the guide-led keys.
- `tests/help-labels-in-topics.test.ts`: «Add {n} cards» built at run time.

**The checks.**
- Locally, one at a time: `npm run lint` passes, `npm run typecheck` passes, `npm test` 3,415 passed and 18 skipped.
  The run before had one failure in `tests/model-export.test.ts` («two writes of one state are the same bytes»); it
  passed alone and in the whole suite again: load in the parallel run, not reproduced.
- CI's `check`, `migrations` and `smoke` pass on the last code commit. The smoke job failed once on `e479446`, a docs
  commit, at `git` checkout (exit 128), before any test.
- The first closing full run, on `0eb0f90`,
  [50383049704](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50383049704), failed in the 12 help specs
  above, all on the new guide. Fixed on `e066a2a`. The 13 help specs, S64-06 included, passed in
  [50385760001](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50385760001).
- **The second closing run**, on `e066a2a`, [50386963862](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50386963862):
  one failure, S3B-03. The canvas scroll watch fired while a note was typed («scrolled back»). Slice 64 touches no
  notes; the spec passed 3 rounds of 3 in
  [50390657594](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50390657594), a flake.
- **The third closing run**, on `e066a2a` again,
  [50391172487](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50391172487): 1,325 passed, 0 failed, 17
  skipped, 0 flaky.

**The heap rule (applied without asking, Łukasz's rule of 11 December 2026).**
- Part 11 stayed under 1,700 MB: 1,543 and 1,282 MB in the next runs.
- **Part 25** passed 1,700 MB in two full runs in a row: 1,753 MB (on `0eb0f90`) and 1,752 MB (on `e066a2a`).
- **Part 2** did the same: 1,778 MB (on `e066a2a`) and 1,869 MB (the third run).
- Both were cut on their own branch from `dev`, `chore/e2e-part-25-heap`,
  [PR #189](https://github.com/LukaszWolski-DA/infomapper-app/pull/189):
  - part 25 at `slice-63`, where its heap grew most (1,101 to 1,543 MB);
  - part 2 at `slice-02c`, where its heap grew most over the two runs (864 to 1,469 MB and 1,146 to 1,412 MB).
- The result is twenty-seven parts. The chore's full run passed,
  [50394747384](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50394747384), and it was merged into
  `dev` as `4c458f1`. `dev` was then merged into this branch.

**The closing full run**, on `55634ed` (this branch with `dev`'s head `4c458f1`),
[50397706154](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50397706154): 1,325 passed, 0 failed, 17
skipped, 0 flaky; 16 min wall clock (23:03 to 23:18).
- The parts' times (min): 1: 10.7, 2: 4.4, 3: 4.8, 4: 4.5, 5: 5.6, 6: 3.4, 7: 6.8, 8: 4.8, 9: 3.7, 10: 6.0, 11: 2.6,
  12: 5.8, 13: 4.5, 14: 5.2, 15: 3.5, 16: 3.8, 17: 5.2, 18: 6.6, 19: 2.6, 20: 7.0, 21: 5.6, 22: 2.9, 23: 3.0, 24: 8.1,
  25: 2.9, 26: 4.3, 27: 4.1.
- Heap peaks (MB): 21: 1,661, 12: 1,645, 8: 1,542, 5: 1,532, 24: 1,512, 1: 1,499, 10: 1,496; the others under 1,460.
  No part is above 1,700 MB.

**The migration (Łukasz's step).** From this branch's checkout, one command at a time:
`pg:backup`, `pg:migrate -- --dry-run` (it lists `20261218120000_canvas_tab_hidden.sql` alone), `pg:migrate`,
`schema:check -- --existing`, `pg:backup`. Claude Code compares the two newest backups' counts before the merge.

**Dev's code with the table added.**
- **The app.** `dev`'s code without slice 64 keeps working on `infomapper-dev` with the new table: it never reads or
  writes `canvas_tab_hidden`, and it has no trigger. Its foreign keys (to the workspace, the person, the project, the
  canvas) cannot stop a delete while the table is empty, which it stays until slice 64's code runs there. The app deletes
  softly anyway; only `pg:kb -- --remove` and `pg:restore` delete rows, and after the merge they know the table.
- **The scripts.** `dev`'s `schema:check -- --existing` would name the table as one the domain does not know, so it
  runs from this branch. `dev`'s `pg:backup` and `pg:restore` copy only the tables they know, so before the merge a
  backup holds no hidden rows; there are none until slice 64's code runs there.

## 19. Approval, migration, merge and acceptance (19 December 2026)

- **Approval.** Łukasz approved D-109, D-110 and AD-51, the notes under D-71, D-98, D-105, D-107 and AD-09, and D-T1
  to D-T15, as written in `docs/decisions.md` (19 December 2026).
- **The migration.** Łukasz ran the commands on `infomapper-dev` from this branch's checkout: `pg:backup`,
  `pg:migrate -- --dry-run`, `pg:migrate`, `schema:check -- --existing`, `pg:backup`.
  - **The two backups.** Claude Code compared copies of `kb-20261219-0800.json` (before) and `kb-20261219-080045.json`
    (after) with `scripts/kb-counts.ts`, counts only, and deleted the copies. Every table's count is equal. In both files
    `canvas_tab_hidden` is an empty list: `pg:backup` writes every table it knows, also before the database has it.
  - **The migrations.** A later `pg:migrate -- --dry-run` says «31 applied before, 0 to apply».
- **The merge.** The decision texts were committed, and CI's `check` and Schema's `migrations` and `smoke` passed on
  `da9eeaf`. The closing full run on `55634ed` still counted: only this document changed after it, and `dev` had not
  moved. Then PR [#188](https://github.com/LukaszWolski-DA/infomapper-app/pull/188) was merged into `dev` as
  `9ffdde67a1b72a16ab490b63d493a9bcab5865f9`.
- **Acceptance.** Łukasz checked slice 64 on `dev` and found it fine (19 December 2026). The annotated tag `slice-64` is
  on that merge commit.
