# Slice 64 – Add context to a canvas, hide canvases from my tabs, one scrollbar

Status: **proposed** (18 December 2026). Three small changes to working on canvases and homes, bundled into one slice on
Łukasz's wish (15:35: "nie są duże zmiany … warto je upakować w jeden przebieg"). Decisions: «Add context» from the architect
colleague's wish and Łukasz's answers of 17 December 2026 (15:57, 16:00, 16:10) and 18 December 2026 (15:35); hiding canvases from
`claude/hide-canvas-tabs-decision-rounds.md` (H1–H5, 18 December 2026, 15:24 and 15:35); the double scrollbar reported 15:34.
Prototype iteration 22.1 holds both screens (21.1's «Add context…» and 22's hiding). Acceptance criteria AC-1 to AC-9 accepted
18 December 2026, 15:43 («Akceptuję»). **The path is an assumption: full, with one migration** (a person's hidden canvases).
Branch `slice/64-canvas-context-and-tabs` from `dev` (with the tag `slice-63`). PRD file
`docs/prd/slice-64-canvas-context-and-tabs.md`; step 1 writes `docs/prd/slice-64-acceptance.md`.

**Files in Łukasz's Downloads folder:** this PRD and the prototype iteration 22.1, `infomapper-infocatalog-prototype.html`, which
replaces `docs/prototype/infomapper-prototype-with-sources.html`. SHA-256 of both: given in the prompt.

**The laptop has 8 GB of RAM:** no e2e spec, part or dev server on the laptop; every e2e run in CI; locally lint, `npm test` and
`npm run typecheck`, one at a time; `ui:check` alone. Stop every process you started at the end of each step.

## 1. Why

- **Context on a canvas.** An architect colleague built a new canvas, dropped Bike on it and wanted its context at hand –
  sources, targets, source to target, requirements – without going to InfoCatalog all the time. Today the app has pieces (an
  entity panel's *Feeding sources* «Add all to this canvas», a table's *Feeds*, the card menu's «Show its sources», Focus on
  cards already placed) and the full lineage both ways as one domain function (AD-42) that only InfoCatalog uses.
- **Hiding canvases.** Łukasz has more and more canvases in a project; the tab strip gets crowded, and he does not need to see
  them all while he works. Nothing hides a canvas today.
- **One scrollbar.** The workspace home's Metadata conventions tab shows two vertical scrollbars on `dev` (since slice 63's
  «Naming rules» table, presumably the `overflow-x-auto` trap).

## 2. What to build

### A. Hide a canvas from my canvas tabs (prototype 22.1)

- **AC-1 The menus.** A canvas tab's menu and a project home tile's menu gain «Hide from my canvas tabs» / «Show in my canvas
  tabs». The hiding is **the person's own** (H1): stored per person in the database (every computer), colleagues still see every
  canvas; **no undo step** (a person's view state, as the layer switch and the relationship lines, D-71). Hiding the open
  canvas moves to the first visible tab (H4). The last visible canvas of a project cannot be hidden: the item is disabled with
  «Keep at least one canvas in your tabs» (H5).
- **AC-2 The project home.** Every canvas tile has an eye button (one click hides or shows it; Łukasz shows several there
  fastest). A hidden tile is faded with «Hidden from your tabs»; «{n} hidden from your tabs» beside the Canvases heading.
  **A change from the home keeps the home's scroll and focus** (prototype 22.1's lesson: the home jumped to the top).
- **AC-3 «+N hidden ▾».** At the strip's end, a list of the hidden canvases: a name opens it as a **temporary tab** (italic, a
  crossed eye, «Hidden from your tabs: shown while it is open»), which leaves the strip when another canvas opens; an eye
  button shows one again; «Show all in my tabs». A hidden canvas opened from its tile, a link, «Open in example» or «Show on
  canvas» is a temporary tab the same way (H2).
- **AC-4 Show on canvas (D-98).** Its choice of canvas prefers a visible one; a hidden canvas only when no visible canvas shows
  the object (H3). A note under D-98.

### B. «Add context…» (prototype 21.1, inside 22.1)

- **AC-5 Where.** The card menu of a logical entity, a fact, a dimension and a source table, after the existing quick items
  («Show its sources», «Show the entities it feeds» and the like stay, Łukasz 15:35), and a button in the entity panel and the
  source table panel (near «Show on canvas»). Not on a live canvas (as today's quick items: each card there needs the label
  first); not in the example's window, nor for readers who may not change the canvas (step 1 checks today's rights for
  placing cards).
- **AC-6 The dialog** «Add the context of {name}» (its answers inside it, D-107):
  - **Lineage:** Sources | Targets | Source to target | None. Default: Source to target for a logical entity, Sources for a fact or
    a dimension, Targets for a source table. Sources and targets follow mappings (a table → a logical entity) and InfoCube's
    dimensional mappings (a logical entity → a fact or dimension); one step is one hop.
  - **How far:** One step | The whole chain.
  - **Also related entities:** No (default) | By relationships – the neighbours by relationships at the object's level, one step.
  - **Also requirements:** None (default) | Linked to it | Also through its lineage (the requirements of every object the dialog
    adds, D-31's scope rule).
  - A line under the title: «Lineage follows mappings (sources and targets). Related entities and requirements are added only
    when you choose them.» (prototype 21.1's lesson: each option adds only what it names).
  - **A live preview:** «Adds {n} cards; {m} already on this canvas», then the groups Sources, Targets, Related entities,
    Requirements with counts by kind and the first 12 names; over 30 cards a warning «That is many cards for one canvas.
    Consider One step, or a new canvas for this context.»; «Add {n} cards» (disabled at 0), Cancel.
- **AC-7 Adding.** One undo step («Add the context of {name}»). Cards already on the canvas stay where they are. Sources in
  columns to the left by distance, targets to the right, related entities in rows below the object, requirement cards in a
  column after the targets, never on top of a card already there. Afterwards Focus is on for the object, it is selected, and
  the view fits the object and everything added. **The lineage comes from AD-42's one function** (`lineageIndex`,
  `lineageOf`, `impactOf`), never a second walk.

### C. One scrollbar, help, portfolio, cost

- **AC-8 One scrollbar.** The workspace home's tabs (Metadata conventions first) show the page's own vertical scrollbar only;
  a table wrapper scrolls horizontally only. A spec lists every vertical scroller with overflowing content on those tabs and
  fails on any but the page's.
- **AC-9 Help, portfolio, cost, nothing breaks.** Help: a guide «Add context to a canvas» in chapter F, with a "?" by the
  dialog's title; one sentence on hiding canvases and «+N hidden» in the canvas tabs' topic (step 1 names it). The portfolio's
  InfoMapper line. The preview's cost on Performance test and D-75's synthetic model within a bar step 1 proposes. The full
  run passes.

### Claude's technical calls (step 1 checks them)

- **Storage of the hiding:** a table such as `canvas_tab_hidden` (person, canvas, workspace; one live row per person and canvas),
  outside undo (`"outside undo"`, change events kept), baseline flag "out", never in model/v1; read with the canvas pages' and
  the homes' data. Or a column on a per-person table if one fits better (AD-18: no JSON blob). A note under AD-33 is not needed
  (no module). Step 1 decides and says why.
- **The context's plan is pure domain** (`src/domain/canvas/context.ts`, say): from the lineage index, the requirement index,
  the canvas and the options it returns the groups and distances; the placement reuses the canvas's own placing rules (the
  ones «Add all to this canvas» uses) and `placeRect()`; the write is the canvas's existing command for placing several
  cards, one change group, plus requirement cards' placing.
- **The scrollbar:** measured first (which element scrolls), then fixed where it is.

### Not in this slice

«Add context» for several selected cards (Łukasz chose the panel button only), for a requirement card or a concept; a depth
between one step and the whole chain; profiles (waiting for the colleague's list); hiding canvases for everyone; hiding
projects.

## 3. Data model

Expected: one new table for a person's hidden canvases and one migration; `pg:backup` before `pg:migrate` (Łukasz's step, one at a
time, **commands without placeholders**; CC compares the backups' counts itself, as in slice 63). Step 1 confirms the shape, the
undo class, the baseline flag, the local file's format and the example store's routing (the example's window never stores it).

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 3 and at the closing, in CI.

1. **Reconnaissance.** Copy this PRD into `docs/prd/` and the prototype over `docs/prototype/infomapper-prototype-with-sources.html`;
   check both with `cmp` and SHA-256 (stop if either differs). Answer section 6 in `slice-64-acceptance.md`. No application code.
2. **The domain and the data:** the hidden canvases' storage, migration and commands; the context plan and placement; the
   Show on canvas preference; unit tests (the plan on the demo and the example for every option, distances, no overlaps, the
   last-visible rule, the temporary tab's rule). Measure the scrollbar's cause.
3. **The screens:** the menus, the eye buttons and the home's state, «+N hidden ▾» and the temporary tab, the dialog and its
   preview, the panel buttons, the scrollbar fix and its spec; specs in CI; full run.
4. **Help, portfolio, closing:** the guide and its "?", the tabs' sentence, the portfolio, the bench for AC-9, `ui:check` alone
   (the tab strip with hidden canvases and a temporary tab, the home's tiles, the dialog at 1280 to 1920 px and 390 px), the
   docs (D-109 hiding canvases, D-110 Add context – or one decision if step 1 says so; notes under D-71, D-98, D-105, D-107;
   AD-51 if the storage needs one; the D-T list quoted in full), the closing full run, the migration commands for Łukasz one
   per line, the manual review steps. **Stop.** Merge only on Łukasz's command, after his migration; then his check on `dev`
   and the tag `slice-64`.

## 5. Acceptance criteria for the tests

| ID | Criterion |
| --- | --- |
| S64-01 | AC-1, AC-4: hide from the tab menu and the tile menu; the open canvas moves on; the last one refused; Show on canvas prefers a visible canvas; another person still sees the canvas. |
| S64-02 | AC-2, AC-3: the eye on the home keeps the scroll; the faded tile and the count; «+N hidden ▾» opens a temporary tab that leaves; Show all. |
| S64-03 | AC-5, AC-6: the menu item and the panel buttons; the dialog's defaults per kind; the preview's counts and names; the warning over 30. |
| S64-04 | AC-7: adding in one undo step, the placement without overlaps, Focus and the view; Undo removes every added card. |
| S64-05 | AC-8: no second vertical scroller on the workspace home's tabs. |
| S64-06 | AC-9: the help topic and its "?", the tabs' sentence, the portfolio. |

**Manual review** (Łukasz, on `dev` after the merge and his migration): in a test workspace with several canvases hide two from the
tab menu and the home's eyes, open one from «+N hidden», switch away, show all; sign in as the demo's second person and see all
canvases; drop an entity on a new canvas, «Add context…» with Sources only, then with requirements, Undo; check Metadata
conventions has one scrollbar.

## 6. Questions for step 1

- Q1 The hiding's storage (table or column; undo class; baseline flag; local file format; example store; reads on the canvas
  page, both homes and the tab strip without an extra round trip).
- Q2 The temporary tab: where the strip is built, how an arrival (link, help, Show on canvas, D-98) knows the canvas is hidden,
  the second window (D-105, slice 60) and the change signal (AD-48: a hiding is no model change; does the other window follow?).
- Q3 Show on canvas: `bestCanvas` (`src/domain/canvas/show.ts`) and the hidden list; the ranks.
- Q4 The context plan: AD-42's lineage function at one step and the whole chain, a fact's or dimension's sources through InfoCube's
  feeds, source tables' targets, requirements «linked to it» vs «through its lineage» (D-31), the cards already on the canvas.
- Q5 The placement: today's placing rules for «Add all to this canvas» and «Show its sources», distances as columns, related
  entities below, requirement cards, overlap avoidance, frames (does a new card join a frame it lands in?), the view's fit
  (`showBounds`, the toolbar's 70 px room).
- Q6 Rights and places: who may add cards today, live canvases, the example's window, archived workspaces; the panel buttons'
  places in the entity and table panels.
- Q7 The scrollbar: measure which elements scroll on each workspace home tab at 1280, 1440, 1920 and 390 px; the fix.
- Q8 Every difference between prototype 22.1 and the app this slice touches; the help topic's place and texts; the bar for the
  preview; risks; the path; the full run's parts and heap.
