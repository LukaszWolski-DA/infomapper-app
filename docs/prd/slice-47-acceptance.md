# Slice 47 – Navigation to the canvas: acceptance

Branch `slice/47-navigation-to-the-canvas`, from `dev` at `015ebac` (PR 119's merge, tag `slice-46`). PRD:
[slice-47-navigation-to-the-canvas.md](slice-47-navigation-to-the-canvas.md); the entries for `docs/ideas.md`:
[slice-47-ideas-to-append.md](slice-47-ideas-to-append.md) (appended at the closing).

## Łukasz's decisions on step 1 (5 December 2026)

- **A1:** "selected but not seen" is the cause. One shared show function, used by "Show on canvas", every model check
  line and every arrival on a canvas.
- **A2:** for readers and reviewers a hidden row's card opens in the browser only: nothing saved, no refusal.
- **A3:** the threshold is 70 %; below it 100 %; an object that does not fit at 100 % is fitted at up to 100 %.
- **A4:** an icon per row (place or show, its tooltip saying which); the row's click stays as it is. In both mapping
  panels the trace pills place or show.
- **A5:** D-38 changes for jumps only: a jump's history entry carries the view, so Back returns to the view before the
  jump. Ordinary pans and zooms stay out of the history. If this costs much more than the rest of the slice, Łukasz is
  told before it is built, and D-38 stays.
- **A6:** a requirement whose card is not on the open canvas but whose scope is: its scope's cards fitted on this canvas.
- **A7:** the button in the dimensional mapping panel too; not in the source system panel.
- The decision is **D-98**. Before step 2, `origin/dev` (slice 44, `060e3ba`, tag `slice-44`) was merged into the branch
  (`55c7283`, a merge, no conflicts).

### The acceptance criteria as amended (S47-03, S47-05, S47-06)

The PRD's section 6 stays as handed over; these three replace its rows.

| ID | Criterion |
| --- | --- |
| S47-03 | **Zoom.** The zoom stays when it is 70 % or more; below 70 % it becomes 100 %. An object that does not fit the view at 100 % (a mapping's or a relationship's ends far apart, a tall card) is fitted at up to 100 %. |
| S47-05 | **The other end.** In an attribute's and a column's panel (and InfoCube's feed lists), each row naming the other end has an icon that places its card beside the selected one (one undo step) or, when the card is on the canvas already, shows it; the icon's tooltip says which, and the row's own click stays as it was. In both mapping panels the trace pills place or show the end they name. Readers and reviewers: the icon shows the card when it is on the canvas and opens its panel otherwise. |
| S47-06 | **History.** Every jump is a place in the browser's history: Back after a jump returns to the selection and the view (position and zoom) before it, on the same canvas or across canvases. Ordinary pans and zooms are not places. The jump itself is no undo step. |

## Step 1: the check against the code (5 December 2026)

No application code, no migration, no change to any committed data file, no online database. Facts were read on `dev` at
`015ebac` (**fact**, with file and line); what I inferred is marked **assumption**. KB was never opened, written or
measured.

The reproduction ran on a demo file of my own, `.data/preview-47.json` (git-ignored; `npm run demo -- --reset` with
`INFOMAPPER_DEMO_DB`, the dev server on 127.0.0.1:3001, an 800 × 600 px browser pane), as Łukasz.

### 0. The files, the number and the path

| Check | Result |
| --- | --- |
| `docs/prd/slice-47-navigation-to-the-canvas.md` | copied from Downloads; `cmp` reports no difference; SHA-256 `857560ae7b225fa563e2d5e929f8bb3349d7dfe4a87d056cdca1b87f4c71a34d` (14,212 bytes), as the prompt gives |
| `docs/prd/slice-47-ideas-to-append.md` | copied from `ideas-to-append-after-slice-46.md`; `cmp` reports no difference; SHA-256 `a7ec5459dda8ac442aafdd5a972d3108e0d4afcf3d2c6ce3d57c4b2e0222f9c0` (4,094 bytes), as the prompt gives |
| Slice numbers taken or planned | 46 merged and tagged (`slice-46`); 44 on its branch `slice/44-infocatalog-responsibility-and-editors` (not merged, D-96 and AD-45); 45 planned for InfoCatalog (`decisions.md:212`) |
| **47** | **free**: no `docs/prd/slice-47-*` before this one, no `e2e/slice-47`, no branch or tag of that number locally or on `origin`. **Confirmed.** |
| The decision number | D-97 is slice 46's; D-96 is slice 44's. This slice's is **D-98**, or the next free one when it closes if slice 45 closes first |
| The path | **light holds** (section 9): no data model change, no file format, no migration; nothing on "Test runs"' list of shared infrastructure is changed. The page's payload gets one more map (requirement cards per canvas, Q2), and the canvas gets one show function that reuses its existing pieces. Step 2 has its full run anyway |

### 1. What Łukasz needs to decide before step 2

| # | Question | My proposal |
| --- | --- | --- |
| A1 | Q1: the root cause of note 13 | the check line **does** select its object; it is not seen because the view keeps a zoom where rows are not drawn (below 40 %), nothing flashes, and a collapsed card or row filter is not opened (section 2). The fix is the show function below, used by every check line |
| A2 | Q3: readers and reviewers on a hidden row | **open the card in the browser only** (not stored, gone on reload, as a reader's layer switch, slice 16), rather than today's refused save with its toast (section 4) |
| A3 | Q4: the zoom threshold | **70 %** (a row's 12.5 px text drawn at 8.75 px); below it 100 %; at 100 % an object larger than the view (a mapping's two ends far apart, a tall card) is fitted at up to 100 % |
| A4 | Q5: the other end's click in "Comes from" and "Feeds" | keep the row's click (it opens the mapping) and add **one icon per row**, as the Requirements section's "Place card", that places or shows the other end's card; in the mapping panels the **trace pills** themselves place or show (section 6) |
| A5 | Q7: Back after a jump that changed the zoom | D-38 says pan and zoom are not places: Back selects the earlier item and centres it only when off screen, **at the zoom it finds**. Keep D-38 (my proposal), or let a jump's place carry the view it left so Back restores it (a change to D-38) |
| A6 | Q2: a requirement whose card is not on the open canvas but whose scope is | **its scope's cards fitted** on this canvas, the requirement selected (coverage colours), rather than opening another canvas with its card |
| A7 | N1.3: the source system panel and InfoCube's dimensional mapping panel | the button in the **dimensional mapping** panel too (it is "a mapping"); **not** in the source system panel (a system is not a card; "Open in InfoMapper" of slice 42 already finds the canvas with its tables) |

### 2. Corrections to the PRD

1. **Facts and dimensions have no panels of their own.** They are the entity panel with InfoCube's sections
   (`entity-panel.tsx:96-115`, `PANEL_SECTIONS.entity`, `src/compose/panels.ts:30-34`). One button serves entity, fact
   and dimension. The InfoCube dimensional mapping has its own panel (`src/modules/infocube/app/mapping-panel.tsx:158`),
   which the PRD's list does not name (A7).
2. **"On canvases" already does N1.1 for entities and tables.** The entity and source table panels have the fold "On
   canvases" (slice 2a, `on-canvases.tsx:14-48`; `entity-panel.tsx:311`, `source-panels.tsx:231`): every canvas showing
   the element, a click opens it with `?card=entity:{id}` and the card selected and centred, with the toast "Switched to
   the project {name}." across projects. The PRD's "the panel's canvas list" exists only there; the attribute, column,
   mapping, relationship and requirement panels have none. "Show on canvas" is the one-click form of it, picking the
   canvas itself.
3. **The page already knows where everything is drawn** (Q2): the canvas page reads every canvas item of the workspace
   (`c/[canvasId]/page.tsx:103`, `:134-135`) and sends `canvasesOf` (entity or table id → canvas ids) and `places`
   (each canvas's name, address and "this canvas" / "open" / "in {project}", `:194-211`). No read on the click is needed.
   Only requirement cards are missing from `canvasesOf` (its key is `entity_id ?? source_table_id`).
4. **The arrival from a check line already selects** (Q1; reproduced): the project home's first check line on "Order
   management", Customer.last_order_id, opened "Customer & orders" at `?row=` with the attribute panel showing and the
   row selected; the view kept the canvas's zoom, 39 %, where rows are not drawn (`LOD_ZOOM` 0.4,
   `src/domain/canvas/geometry.ts:19`), so on the canvas nothing marked it. Note 13's "not selected" is "not seen".
5. **The canvas chosen today is the first, not the best:** `canvasOf` in `homeChecks` (`src/app/_lib/project-checks.ts:63-67`)
   takes the first canvas in project order with the line's first entity. D-75 says the same ("the project's first canvas
   that shows its object"). The best canvas changes it only where several canvases show the object.
6. **"Flashes" exists for a row only.** D-72's flash is `flashRow` (`CanvasProvider`, 700 ms) drawn as one rectangle over
   the row in `HoverOverlay.tsx:58-65` (`canvas.css:334-335`, `.moved`); nothing flashes a card, a line or a requirement
   card. Step 2 adds the card's flash as the same rectangle over the card's header (one element in the overlay while it
   runs, no element on the card), and a line is shown by its selection only (as D-38 does).
7. **The zoom is never changed today** by any showing: `centerOnRect` keeps `transform[2]` (`ModelCanvas.tsx:1043-1051`)
   and bypasses `showBounds`, so it centres in the whole pane and ignores the toolbar's 70 px (slice 38's rule "every
   bringing into view goes through `showBounds`"). The new show goes through `showBounds`.

### 3. Q1. Model checks today

| Where | What a click does (fact) | What is missing |
| --- | --- | --- |
| Project home | a link to `canvasOf(entities)` with `?entity=`, `?row=`, `?rel=` or `?ext=` (`project-checks.ts:45-50`, `:77`; `project-checks.tsx:22`). The canvas page turns it into a selection (`arrivalSelection`, `checkArrivalOf`, `page.tsx:386-430`), and `ModelCanvas` selects it and centres a card once the view is set (`ModelCanvas.tsx:1094-1118`) | the zoom (A1, A3); no flash; a collapsed card or a filtered row stays hidden (`showRow` is not called); a relationship or dimensional mapping centres one end only; an entity with no card on the chosen canvas opens its panel only |
| Details panel's "Model checks" group | `CanvasChecks.open` (`overview-panel.tsx:232-244`): `goEntity` (select and centre), `goAttribute` (select the row, centre its card), a relationship or `ext` selected and its first end centred | the zoom, the flash, the hidden row |
| A panel's box | `ChecksBox.go` (`checks-box.tsx:28-32`): the object's own line is not clickable; another entity `goEntity`; another attribute `goAttribute`, which **selects without centring** (`inspector.tsx:173-176`); a relationship or `ext` **selected without centring** | everything above, plus the centring |

**Proposal:** one show function on the canvas (`ui.show(target)`, section 5) that every check line calls: the home's link
keeps its address (an arrival), whose effect calls the same function; the group and the box call it directly. The
home's canvas is the best one (Q2's rule, on the server where the home already has every item, `homeChecks`'s `where`).

### 4. Q3. Showing: the pieces there are

- **The found row** (D-72): `ui.showRow` (`ModelCanvas.tsx:2179-2193`): a collapsed card or a hiding filter opens through
  `change` (one undo step "Show row", `updateCanvasItem`, `canvas-item.ts:287-328`), the row is selected and flashed.
  **For a reader or a reviewer** the card opens in the browser, the save is refused (`canvas.edit_items`,
  `permissions.ts:58`), `change` puts it back and shows the refusal as a toast (`ModelCanvas.tsx:893-895`); the flash
  then finds no row (`HoverOverlay.tsx:52-53`). This is the left panel's search for them today too (**fact** from the
  code; **assumption** that it shows so, not reproduced with a reader). A2's proposal: no write for them, the patch
  kept in the browser only.
- **Centring:** `centerOn` / `centerOnRect` (zoom kept, 250 ms; a card in a collapsed frame centres the frame's block).
  `showPlace` (D-38, `ModelCanvas.tsx:2014-2075`) centres cards, rows, frames, notes and requirement cards only when
  entirely off screen, and selects mappings, relationships and `ext` lines without moving the view.
- **A mapping and a relationship:** nothing fits two ends today. Proposal: the bounds of the target entity's card and
  every input table's card on this canvas (a relationship: both entities' cards), through `showBounds`, the line selected.
  A dimensional mapping: its ends from InfoCube's `extEntities` (as `checkArrivalOf` does).
- **A collapsed frame:** its block is shown, the card stays inside (as D-72 and slice 2c). Proposal: unchanged.

### 5. Q2 and Q4. The best canvas and the zoom

**The best canvas (proposal, all from the page's `canvasesOf` and `places`):**

| Kind | Candidates | Score |
| --- | --- | --- |
| entity, fact, dimension, source table | canvases with its card | equal |
| attribute, column | canvases with its entity's or table's card | equal |
| mapping (and dimensional mapping) | canvases with any end's card | the number of its ends' cards there (target entity + input tables) |
| relationship | canvases with either entity's card | 2 for both, 1 for one |
| requirement | slice 4b-2's item 23 (`projectRequirements`, `stats.ts:190-218`): +1 per scope entity or table, +1 for its card | as there |

Ties: **the open project's canvases first, in the project's order** (item 23's tie-break; the PRD's "the canvas opened
last" is not known on the canvas page for other canvases, only the project home's last-opened cookie), then other
projects' canvases as "On canvases" orders them, the toast "Switched to the project {name}." as there. The requirement
rule needs the requirement cards per canvas on the page (one map more in the payload; its scope is already in the
browser's requirement index). The open canvas wins whenever it shows the object at all (N1.1 says "not on the open
canvas"), even if another scores higher.

The tooltip: "Show it on this canvas" when here, "Opens {canvas}" or "Opens {canvas} in {project}", and disabled "Not
on any canvas." (the PRD's text).

**The zoom (Q4):** names stop being drawn nowhere (the header stays below 40 %), rows stop at 40 % (`LOD_ZOOM`). The
smallest text the object needs: a row 12.5 px, a card's name 14 px (`canvas.css:47`, `:56`). At 60 % (the PRD's
assumption) a row is 7.5 px; at 70 % 8.75 px. **Proposal: 70 % for every kind; below it 100 %; when the object at 100 %
does not fit the view's room (`placeRect()`, the toolbar's 70 px left), `showBounds` fits it at up to 100 %.** Łukasz's
manual steps (25 % becomes 100 %, 80 % kept) hold either way.

### 6. Q5. The other end

| Panel | List | A row's click today (fact) | Proposal |
| --- | --- | --- | --- |
| entity | "Feeding sources" | place the table beside, left (`placeBeside`, `ModelCanvas.tsx:1366-1416`; `besideSpots`, 160 px, `geometry.ts:164-183`), or show it | unchanged (the model) |
| source table | "Feeds entities" | the same, right (`source-panels.tsx:188-227`) | unchanged |
| attribute | "Comes from" (`attribute-panel.tsx:292-321`) | a row per mapping, its input columns; a click selects the mapping | the row keeps its click; **an icon** places the mapping's input tables beside the entity's card, left, or shows them when here |
| column | "Feeds" (`source-panels.tsx:347-364`) | a row per mapping, its target; a click selects the mapping | the row keeps its click; an icon places the target's entity beside the table, right, or shows it |
| mapping | the trace pills (`mapping-panel.tsx:303-323`) | `goColumn` / `goAttribute`: the row selected when its card is here, else its panel only | **the pill** places the missing end's card beside the other end's card (a table left, an entity right; with neither end here, a free spot, `ui.place`) or shows it |
| dimensional attribute | InfoCube's "Comes from the logical model" (`feeds.tsx:37`, `FeedList`) | selects the dimensional mapping | an icon places the logical entity left of the fact's or dimension's card, or shows it |
| logical attribute | InfoCube's "Feeds facts and dimensions" (`FeedList`) | selects the dimensional mapping | an icon places the fact or dimension right, or shows it |
| dimensional mapping | its trace pills (`mapping-panel.tsx:173`, `:183`) | `goAttribute` | as InfoMapper's pills |

Why an icon, not the row (A4): the row's click opening the mapping is slice 1b's and 4a's behaviour, used by earlier
specs; a mapping may read columns of several tables. The Requirements section already has the pattern (a row opens,
its icon "Place card" places, `requirements-section.tsx:45`, `:113-117`). The icon's title: "Place it next to this
card" / "On this canvas. Click to show it." The dot of "on this canvas" as the feeds lists.

**Rights and live canvases:** a row's place is refused for readers and reviewers by the server only today
(`placeCardsAction`, `_actions/canvas-item.ts:93-115`); proposal: the icon for them shows the card when here and opens
its panel otherwise (the PRD's assumption, slice 4a's go-to rule), never a refused write. On a live canvas
`placeBeside` already places one card at a time, asking for the label first (D-26, `ModelCanvas.tsx:1376-1380`): one
icon is one card, except a mapping reading two tables, which on a live canvas places the first and says
`LIVE_ONE_AT_A_TIME`.

### 7. Q6. The button

Every panel's head is a kind line (`Kind`) followed by the checks box and the name. **Proposal:** "Show on canvas" as a
small quiet button (`Button`, `size: "sm"`, `variant: "quiet"`, an icon and the text) **at the right end of the kind
line**, in one shared component `ShowOnCanvas` (`src/app/_panels/`), which InfoCube's mapping panel imports (a module may
import InfoMapper's layers). The panels: entity (and fact, dimension), attribute, source table, column, mapping,
relationship, requirement, dimensional mapping. Disabled with `title` and a visible reason? The PRD says "disabled with
its reason": the title "Not on any canvas." on a disabled button is not read by every screen reader; proposal: the
button's `aria-describedby` points to a hidden text, and the panel's existing "Add to this canvas" stays where it is.

Earlier specs and `ui:check`: the kind line gets a control, so `ui:check` must show it at 1,280 to 1,920 px and 390 px
with a long kind line ("Source table of {system chip}", "Attribute of {entity chip}"): the chip may need to shrink first
(the chip's name cut, `ROW_NAME_WINS`' rule). Specs that read the kind line's text by `textContent` would read the
button's text too; step 2 lists those it finds.

### 8. Q7. History

- A jump on the open canvas is a selection: `SelectionHistory` pushes one entry without an address
  (`SelectionHistory.tsx:82-108`); the view's move and zoom are not recorded (D-38). The card opened by D-72's rule is an
  undo step "Show row"; the jump is none. A jump that selects what is already selected pushes nothing (the same place).
- A jump to another canvas is a page (`router.push` with an arrival query, as "On canvases" does): a history entry of its
  own, the arrival saved into it without a push (`SelectionHistory.tsx:59`, the `ARRIVAL` list). Back returns to the
  earlier canvas at its remembered view with its selection (D-38's places).
- **Back does not return the view** (A5): after a jump that zoomed 39 % → 100 %, Back selects the earlier item and
  centres it only if off screen, at 100 %. S47-06's "Back returns to the view before it" contradicts D-38 for the zoom.
- **A save on its way:** leaving by `router.push` keeps `rowSaves` and the canvas's queue running (one page script), the
  leave guard counts them, and a draft leaves with its page (slice 14b, `useDraft`'s unmount). Slice 46's held panel
  (`HELD_MS`) concerns a create's selection, not a jump. **Proposal:** a spec types in a field and clicks "Show on canvas"
  to another canvas; the text is stored.

### 9. Q8. Risks and the path

- **e2e:** `e2e/slice-47/` joins the last part (from `slice-39`, `e2e/parts.ts:33`), by the recut rule.
- **Commits on a jump:** `showBounds` sets the viewport (no `ModelCanvas` render); a selection renders as every click does;
  a card's flash is one overlay element for 700 ms; `showRow`'s patch re-renders that card. Nothing is drawn differently,
  so no measuring sitting and no element guard sitting (AD-24, Testing's "When to measure"); step 2 checks
  `__imCanvasCommits` for one jump on the open canvas (at most the selection's commits, as a click).
- **Earlier specs likely to change** (step 2 confirms): slice 20's arrivals and the box's lines (a position after the
  zoom change, the box now centring), slice 4a's go-to specs using the mapping's pills (`S4A-06`, `S4A-11`), slice 17's
  found-row specs if the reader path changes, slice 15c's feed lists only if their row's click changed (it does not).
- **The path stays light:** no table, column, file format or token; the shared infrastructure on "Test runs"' list (undo
  and change groups, the save chain, the canvas's layers, the table registry, the local adapter) is used, not changed.
  The card's flash is drawn in the existing overlay.

### 10. The plan for step 2

1. The show function in `ModelCanvas` (`ui.show`): kinds, `showRow`, the zoom rule, `showBounds`, the flash (row, card),
   the reader's browser-only opening (A2); unit tests for the zoom rule and the bounds.
2. The best canvas (pure, `src/domain/canvas/` or `src/app/_lib/`): per kind from `canvasesOf`, `places` and the
   requirement cards; unit tests; the page's payload gets the requirement cards per canvas.
3. `ShowOnCanvas` in the eight panels; the arrival handled by the same function (`?card=`, `?row=`, `?entity=`, `?rel=`,
   `?ext=`, `?map=`, `?req=`).
4. The model checks: home (best canvas), group and box through `ui.show`.
5. The other end: icons and pills (A4), rights, live canvases.
6. Specs S47-01 to S47-07, the earlier ones changed with their reasons, `ui:check`, lint, typecheck, `npm test`, the
   full run; the docs and D-98 quoted in full; the ideas appended (note 13 done, note 14 kept).

## Step 2: build, check and close (5 December 2026)

Branch at `07cbbe4` (contains `dev`'s `060e3ba`); draft PR #120 into `dev`.

### What changed

- **The rules** (pure, `src/domain/canvas/show.ts`, unit tests `show.test.ts`): `showViewport` (A3: kept from 70 %, else
  100 %, fitted at up to it in the room below the toolbar; a single tall card shows its top part), `bestCanvas` (the most
  anchors, the open canvas kept, ties by rank), `unionRect`.
- **The canvas's one show function** (`ModelCanvas`: `show`, `openRow`, `setView`; `CanvasHandle.show`, `ShowTarget`):
  used by "Show on canvas", the model check lines and every arrival (`arrivalShow`, `arrivalFallback` from the canvas
  page; the older focus effects wait for it). D-72's `showRow` shares `openRow`: for reviewers and readers a hidden row's
  card opens in the browser only (A2), so the left panel's search no longer shows them a refusal either. A card's flash
  (`flashBox`, `card-shown`) beside the row's (`row-moved`).
- **Jumps in the history** (A5, `src/canvas/jump-history.ts`, `SelectionHistory`, `Place.view`): a jump pushes its
  entry even when the selection stays the same; the entry it leaves and its own carry their views; Back and Forward
  restore them. Its cost was small (a field on a place, one recorder, `showPlace(sel, view)`), so it was built as
  decided.
- **The panels** (`src/app/_panels/show-on-canvas.tsx`): `ShowOnCanvas` in `Kind`'s new `action` slot of the entity,
  attribute, table, column, mapping, relationship, requirement and InfoCube's dimensional mapping panels; `useShowJump`
  (the best canvas from `canvasesOf` and `places`, now with requirement cards and a `rank`); the model check lines in the
  details panel's group and a panel's box jump through it; the project home's lines open the best project canvas
  (`project-checks.ts`). The other ends (A4): `useOtherEnd` and `OtherEndButton` in `Li`'s new `aside` slot ("Comes
  from", "Feeds", InfoCube's two feed lists) and on both mapping panels' trace pills; `CanvasHost.extEnds`.

### Checks

| Check | Result |
| --- | --- |
| `npm run lint` | clean |
| `npm run typecheck` | clean |
| `npm test` | 254 files, 2,999 tests passed, 18 skipped (11 new in `show.test.ts`) |
| `e2e/slice-47` (local, 28 tests) | 28 passed (S47-01 to S47-07) |
| Earlier specs the slice touches (local: slices 4a, 4b-2, 6b, 7b, 15c, 17, 20, 39) | 145 passed, 3 failed and fixed: **S7B-04** found the column panel's "Feeds" row by a name the new icon repeated (`Show Customer.created_at`): the icon is now named by its tooltip, the spec unchanged; **S20-07** clicked Customer's card after `?rel=`, which the arrival now shows at 100 % (A1): the spec fits the canvas first (no history place, so its Back and Forward steps are unchanged); **S20-Q10** failed at sign-in while the dev server recompiled my edits mid-run, and passed on its own after |
| `ui:check` (`--label slice-47`, 12 panel screens: the eight panels with the button, the column and relationship panels and a column on no canvas added to the script, 1,280 / 1,440 / 1,920 light and dark, 390 light; 84 views) | 0 overlaps, 0 text out of its control, 0 words run together, 0 past the edge, 0 cut text, 0 targets under 24 px without their spacing (`.data/ui-check/slice-47-20261205-2339/`) |
| **The full run** | [`47587199671`](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47587199671) on `3d66f72` (contains `dev`'s `060e3ba`): **1,134 passed, 16 skipped, 0 failed, 0 flaky, no expected failures**; wall-clock 17 min 43 s (00:20:11 to 00:37:54 UTC, 6 December); the parts' times 6.9 (11), 5.7 (6), 6.7 (5), 6.9 (10), 8.8 (8), 9.4 (4), 9.6 (7), 9.9 (12), 10.4 (1), 11.1 (3), 10.9 (9), 14.6 (2) min; heap peaks 1,321 / 1,223 / 1,261 / **1,847** / 1,444 / 1,627 / 1,188 / 1,337 / 1,333 / 1,232 / 1,249 / 1,837 MB (parts 1 to 12); the highest, part 4's 1,847 MB, and part 12's 1,837 MB are near the 2 GB mark of the recut rule. The later commits change only Markdown in `docs/` and the root (`git diff --stat 3d66f72..HEAD`). The first full run (`47578569258`, `07cbbe4`) had 2 failures: S47-06 (the race above) and S20-07 (a fit below 40 %, fixed by selecting Customer from the Model tab) |

The CSS warning the dev server prints on `globals.css` (`@container (width < N)`, a `@max-[N]` token Tailwind finds in
a file outside `src/`) is not this slice's: no file of `src/` contains the token; it is reported, not fixed (The slice
cycle, 4).

### A race found by S47-06 on CI, its cause and the fixes (bugs of the app, reported)

S47-06's Back after a jump to another canvas passed locally every time and failed on GitHub's runners (1 of 3, then 3 of
3 single-file rounds and the first full run, `47578569258`): the details panel showed nothing after Back. A diagnosis
spec (temporary, removed) logged every selection, every place applied and the documents across a reload. The facts:

1. **The cause (before this slice too):** Next.js draws a page again for Back from its cached tree, whose search
   parameters are the ones the page was first opened with (`?row=…`), while the address has lost them (the arrival's
   `replaceState`). The canvas acted on that stale arrival again: it selected, rewrote the address in the middle of
   the traversal, and Next.js then loaded the page anew (a `navigate` document, `beforeunload` logged), which starts
   without a selection (D-38). Any arrival address (`?card=` from "On canvases", `?row=` and `?map=` from the project
   home, `?req=`, `?note=`, `?label=`), a move to another page and Back could hit it; slice 47 made it common, as every
   cross-canvas jump arrives with an address. **Fix:** an arrival acts only while its query is in the address
   (`arrivalInAddress` in `ModelCanvas.tsx`, its effects; `SelectionHistory`'s "gone" toast the same way).
2. **Two smaller races on the way:** a page drawn for Back rendered while the canvas it replaced still reported ready,
   so its place could be applied before the canvas registered and be lost (`SelectionHistory` now reads ready when it
   applies and waits a frame for the canvas); and a Back pressed before a page recorded its arrival's selection could
   write that place onto the earlier entry (`SelectionHistory` records only while the address is its own page's).
3. **A wrong turn, reverted:** reading the address during `SelectionHistory`'s render broke slice 6b's Back (during a
   navigation's render the address is still the previous page's); it is read in effects only.

The single-file check after the fixes (`47586667204`: S47-06, S47-02, S6B-01-console, S6B-05, S20-07, three rounds):
every test passed in every round.

### Manual acceptance (Łukasz, on KB online after the merge, or on `dev:pg` with the demo accounts)

1. An attribute whose entity is on another canvas: its panel's "Show on canvas" says "Opens {canvas}"; the click opens
   that canvas, the row selected, in the middle, flashed.
2. An attribute of a collapsed card: the card opens (one Undo step "Show row"), the row flashes.
3. At 25 % zoom the button takes the view to 100 %; at 80 % the zoom stays.
4. A mapping and a relationship: both ends in view; a requirement: its card, or its scope's cards on this canvas.
5. An object on no canvas: the button disabled, its tooltip "Not on any canvas.".
6. A model check line on the project home: the canvas that shows most of its entities, the object shown; the same from
   the status bar's group and a panel's box.
7. A mapping's source table from the attribute panel's "Comes from" icon: placed left of the entity's card; the icon then
   says "On this canvas. Click to show it." and shows it; the same from the mapping panel's pill.
8. Back after each jump: the selection and the view before it; Forward: the jump's view.
9. As a reader (a demo account on `dev:pg`): a collapsed card opens in the browser only, no refusal; the icon of an end
   not on the canvas opens its panel.
