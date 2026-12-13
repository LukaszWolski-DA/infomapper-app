# Slice 56 – Help 4b: chapter F, the canvas and the working layer – acceptance (step 1: reconnaissance)

Branch `slice/56-help-4b-canvas`, from `dev` at `5d64449` (contains the tag `slice-55` on `5760021`). The PRD
`docs/prd/slice-56-help-4b-canvas.md` and the accepted texts `docs/prd/help-4b-topics.md`, both copied from Łukasz's
Downloads folder on 12 December 2026 (no " (1)" copies there) and checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `slice-56-help-4b-canvas.md` | identical | `7c5a97be8c1073babf5e2253ac5ee9cad9d4f7721bb3a5aed3f994c3e13aa801` |
| `help-4b-topics.md` | identical | `627f906a9884c1f7fd46c69ed6781696331d272cf87099078233e736db338370` |

No application code in this step. Every label and message below was read in the code (file and line given). **No screen
was opened**: the example holds no frame, note or label yet, and the code gives the words the marks ask for. Screens (the
demo server, a reader of the example) come with step 2, the click-through with step 3. KB was not opened, read or measured.

**The slice number:** 56 is free (no tag, branch or PRD `slice-56` before this one). Confirmed. **`HELP_SOON` after this
slice** (`src/domain/help/topics.ts:2839-2899`): F leaves it; **H «Help 4c»**; **J, K and L «Help 5»**. 23 topics still to
come; the first greyed is chapter H's «Documents and presets», «Help 4c».

## 0. Findings that change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| F1 | **A term topic must select an object.** `tests/help-topics.test.ts:46` («a term opens its canvas with its object selected»). The PRD lets F4, F6 and F9 open with none. | D-T5: each selects one (F4 Customer.email, F6 the table BIKE, F9 Bike) |
| F2 | **Frame and note arrivals exist, help places for them do not.** The canvas page reads `?frame=` (`src/app/w/[workspaceId]/p/[projectId]/c/[canvasId]/page.tsx:185-188`) and `?note=` (`:184`, the project home's links, `p/[projectId]/page.tsx:103`); `HelpTarget` (`topics.ts:39-43`) and `target()` (`src/data/example/places.ts:30-73`) have neither. | D-T5: `t: "frame"` and `t: "note"`, no new arrival |
| F3 | **The Changes view has no address.** Its state is the store `changesOn` (`src/canvas/changes-view.ts:19`), set by the toolbar, the bar's select and the system panel's «Show what it touched on the canvas» (`src/app/_panels/system-panel.tsx:69-75`); `ChangesDriver` clears it when the canvas changes (`src/canvas/Changes.tsx:43-50`). The page reads no `changes` parameter. | D-S1 |
| F4 | **One import's Changes view lights its resolved changes too.** `touched.ts:3`, `:28`: «All open changes» takes `isOpen` only; one import takes every change it raised, «open or resolved». FLEET's import therefore lights BIKE with PURCHASED's resolved retirement as well as SERIAL_NO. F6 walk 4 and its rule «[CC: and under its import]» do not hold as written. | Text (§2) |
| F5 | **The page outline is not in the tab menu.** It is in the details panel's `Canvas look` fold with nothing selected (`src/app/_panels/overview-panel.tsx:184-192`), shown to editors only and only while InfoDocumenter is on. The tab menu holds background, grid, «Use this look on all canvases» and «Relationship lines», editors only (`canvas-tabs.tsx:118`, `canvas-menu.tsx:198`). | Text (§2) |
| F6 | **«Use this look on all canvases» copies background and grid only**, to every canvas of the workspace, not the outline, the layer or the hidden kinds (`src/domain/commands/canvas.ts:484-505`). | Text (§2) |
| F7 | **The outline draws as many pages as the cards need.** `outlinePages` (`src/domain/document/page.ts:149-157`) lays a grid over the cards' box; page 1 says «{paper} {orientation} at {pt} pt · fits on one page» or «… · needs {n} pages: move cards into page 1 to keep it whole», the others «page {n}» (`:163-166`). With the cards inside page 1 there is **one** page: F9 walk 3 («the pages after page 1 stay empty») cannot be seen. | Text (§2) |
| F8 | **The notation is per browser, for every canvas and every workspace**, in `localStorage` `infomapper:notation` (`src/canvas/CanvasProvider.tsx:17`, `:65`, `:79-82`); any role switches it, readers included; not an undo step. The example's window shares the browser's storage: a reader who presses `UML` there finds UML in their own work too. | D-S2 |
| F9 | **Focus lights cards, and an attribute's Focus does not follow relationships.** `targetLit` (`src/domain/model/lit.ts:133-149`) lights the attribute's entity and its mappings with their tables. On F5's canvas Focus on Rental.start_station_id lights **Rental and RENTAL**; Station, Bike and Customer fade. F5 walk 4 («Station and RENTAL.START_STATION_ID stay») does not hold. | Text (§2) |
| F10 | **`Show all` shows only with two removable chips** (`src/app/_components/view-state-bar.tsx:154`). After F5 walk 4 there is one chip («Focus»): walk 5's `Show all` is not there. | Text (§2): walk 4 keeps `Rels` on |
| F11 | **The label panel's sentence counts in the order entities, attributes, tables, columns, mappings** (`SENTENCE`, `src/app/_panels/label-panel.tsx:25-31`, joined with «, »): GDPR-3 reads «Marks 2 attributes, 2 columns, 2 mappings.» Its folds are in another order: Entities, Attributes, Mappings, Tables, Columns (`:126-130`). | Text (§2) |
| F12 | **The example has one attribute alias**, Rental.duration_min «Ride time (min)» (`src/data/example/seed.ts:94-95`); entity aliases Customer «Rider», Station «Dock». F7's exception on Rental's rows takes away the only attribute alias, and walk 2 («Rental's row «Ride time (min)»») contradicts walk 4 (Rental shows names). *Topic: Aliases* (`seed.ts:536`) already shows Customer, Rental and Station with aliases. | D-S3 |
| F13 | **Topic: Frames' free area has no lines to bundle.** Weather is related to nothing (`seed.ts:80`, `RELATIONSHIPS` `:372-384`); DAILY_WEATHER feeds Weather and City Mobility Report, neither elsewhere on the canvas. A collapsed *Later* is one block listing its two cards, with no bundle. | Text (§2) |
| F14 | **The example's document draws every live canvas** (`src/modules/infodocumenter/data/example.ts:29`, `:51`, `diagramCanvases`) and is built on *Stage 1 sign-off*; a live canvas from a baseline is a «label» figure, not drawn (`src/domain/document/figure.ts:198`). The nine new canvases join its Diagrams section, the live canvas GDPR-3 as a figure that says it is not drawn. | D-T7 |
| F15 | **The figure test counts a box per card** (`tests/help-figures.test.ts:77`); a collapsed frame draws one block for its cards (`figure.ts:245-251`, `:625`). *Later* (two cards) gives one box less. The names check reads aliases only for `aliases` (`:37-38`). | D-T6 |
| F16 | **A live canvas is made by `openLiveCanvas`** (`src/domain/commands/live.ts:348-405`), which also **arranges its cards into concept and system frames** (`:394-403`). GDPR-3's canvas will hold a *Customer* concept frame and a *BOOKING* system frame. `src/data/local/seed-large.ts:286-322` (`addLiveCanvas`) calls it with a fixed context: the example can do the same. | D-T2 |
| F17 | **The canvas key `notes` is taken** (chapter B's *Topic: Notes*, Notes on tables and columns, `ids.ts:90`). F2's canvas needs another key and name. | D-T4 |
| F18 | **The «Labeled» filter is a choice on entity cards only** (`LIVE_ENTITY_FILTER_ORDER`, `src/canvas/CardNode.tsx:31-37`); the sync gives a context source card `row_filter: "labeled"` too (`src/domain/model/live.ts:107`). Whether CUSTOMER's card then shows only EMAIL and PHONE is read on the screen in step 2. | Step 2 screen |

## 1. Q1 – The additions in the seed; Compare; how they go in

**What a baseline holds** (`src/domain/baseline/tables.ts:33-42`): project, canvas, project_canvas, canvas_item and frame are
«in»; label, label_link, project_pinned_label and note «out». **Compare** compares only entity, attribute, mapping,
relationship, requirement, source table and source column (`ITEM_KINDS`, `src/domain/baseline/compare.ts:16`). So the
additions, all written in `addExampleModel` before 12:00 UTC on 8 December, change both baselines' contents
(`example-baselines.json` is rebuilt) but no Compare line: *Stage 1 sign-off* → Now keeps nine, *Hand-over* → Now «No
changes…» (`tests/example-seed.test.ts:74-91`), the rows' summaries 10/59/8 and 10/60/8 (`:92-95`) stay.

| # | Addition | Rows (table: columns, `src/domain/types.ts`) | When (UTC, 8 Dec) |
| --- | --- | --- | --- |
| 1 | Labels GDPR-3 and BIKE-12 | `label` (`name`, `name_key`, `:713`). **A label has no description** (only `name`): the quoted sentence cannot be stored. | 10:00, by Alex |
| 2 | GDPR-3 on Customer.email, Customer.phone, their two mappings, CUSTOMER.EMAIL and PHONE; BIKE-12 on Bike.purchase_date | `label_link` (exactly one target, `schema.ts:563-580`) | 10:00 |
| 3 | GDPR-3 pinned to *Learn: F Canvas* | `project_pinned_label` (`project_id`, `label_id`, `:729`) | – (no time column) |
| 4 | The live canvas GDPR-3 | through `openLiveCanvas` (F16): `canvas.live_label_id`, cards with `live_level` and `row_filter`, its frames | 10:05 |
| 5 | The note on Rental (Open, Alex) and Sam's free note (Resolved) | `note` (`body_html`, `body_text`, `color`, `status`, `resolved_at/by`, `pin_canvas_item_id`, `x`, `y` as the pin's offset, `:746-760`) | 10:10; Sam's resolved 10:40 |
| 6 | Three frames on *Topic: Frames*, *Later* collapsed | `frame` (`kind`, `concept_id` / `source_system_id`, `color`, box, `collapsed`, `:692-705`); cards' `frame_id` | 10:15 |
| 7 | *Topic: Names on a canvas*: aliases and one exception (D-S3) | `canvas.entity_names`, `attribute_names`; `canvas_item.entity_names` | 09:00 |
| 8 | *Topic: Page outline*: `look.pageOutline` `{ paper: "A4", orientation: "landscape", pt: 7 }` | `canvas.look` (`:605-630`) | 09:00 |
| 9 | *Learn: F Canvas* between E and G, its nine canvases | project, canvas, project_canvas, canvas_item | 09:00 |

The free note's text «Station names checked with the operations team.» is about Station: it stands free next to Station's card.
GDPR-3's sentence: **D-S4**. `addExampleModel`'s order: labels and links after the mappings they mark, the live canvas after
them, notes after the cards they pin to.

**The story test** (`tests/example-story.test.ts`) gains chapter F, by the app's own rules: the label links' targets; the live
canvas equal to what `openLiveCanvas` makes from the label now (so a later change of the live rules shows here);
`liveMembership` (Customer and CUSTOMER context, their relevant rows); the frames' members and `Doesn't belong here` (BIKE
alone); `namesControl` on *Topic: Names on a canvas*; `outlinePages` giving one page on *Topic: Page outline*; every row
before 12:00 on 8 December and after what it points to.

**Deliberate gaps** (`tests/example-seed.test.ts:241-286`, `scripts/example-gaps.ts`): labels, notes and frames feed no gap
(`exampleGaps`). Model consistency is per project, so *Learn: F Canvas* gets the lines its canvases' cards carry (BIKE's
missing PURCHASED and SERIAL_NO's change, STATION.CAPACITY, CUSTOMER.CREATED_BY): read and listed in step 2. The two
deliberate gaps of the story (BIKE in BOOKING's frame, the open note) are named in `docs/help/README.md`'s list; the seed test
gains them as rows (they are no app check).

## 2. Q2 – Every `[CC: check]` and `[seed]` mark, and the other differences

| # | Where | The file says | The app | Change to the accepted text |
| --- | --- | --- | --- | --- |
| 1 | Story [CC: confirm] | labels and notes not in a baseline; frames and canvases are, Compare does not compare them | True (§1). | None. |
| 2 | Story, gaps [CC: list] | BIKE in BOOKING, the open note | §1. | None. |
| 3 | Help 1–4a [CC: list] | – | §3. | – |
| 4 | F1 walk 4 [CC: the numbers] | Fleet «{m} of {n} attributes mapped.» | `${mapped} of ${attributes} attributes mapped.` (`frame-panel.tsx:90-95`); the numbers from the built seed in step 2. | The numbers. |
| 5 | F1 walk 5 | «its lines to the other cards are bundled» | No line leaves *Later* (F13). | «→ A collapsed free area: one block listing Weather and DAILY_WEATHER. `Expand frame` opens it in your window only.» |
| 6 | F1 rules [CC: the question's words] | «Asks whether to move it» | A bar over the canvas: «{name} is now inside the {to} frame, but belongs to the {from} concept. Move it to {to} in the model?», `Move to {to}` / `Keep in {from}` (`src/domain/canvas/frame-data.ts:163-167`; several: `:173-177`). | «Asks «… Move it to {concept} in the model?»: `Move to {concept}` or `Keep in {concept}`; kept, the frame marks it under `Doesn't belong here`» |
| 7 | F1 how 4 | `Move to {concept}` | True, editors only (`frame-panel.tsx:200-202`); a table's row «system {name}» (`:208`). | D-S5's note on the button. |
| 8 | F1 how 5, rules | Fit, Delete | Fit and Delete for editors; Expand/Collapse and Zoom for every role, a reader's collapse in their tab only (`frame-panel.tsx:219-238`; `src/canvas/useFrames.ts:17-21`). | D-S5's note on how 1–5. |
| 9 | F2 walk 2 [CC: the date's form] | «Created 8 Dec 2026 by Alex …» | «Created {d Mon yyyy} by {name}.» (`noteDate`, `src/canvas/note-data.ts:88-92`, en-GB) followed by « Notes belong to this canvas and to your working layer, not to the model.» (`note-panel.tsx:31`, `:138-140`). The panel's head: «Note on this canvas»; the note's header «on Rental». | «→ «on Rental», «Ask Finance: …», `Open`, «Created 8 Dec 2026 by Alex Modeller.»» |
| 10 | F2 walk 3 [CC: reword for readers] | «Drag Rental's card. → You cannot here…» | Readers have no drag. The tether is a dashed line with a dot on the card (`note-data.ts:94-106`, `canvas.css:483-485`). | «**Look at the dashed line from the note to Rental's card.** → The note is pinned: it follows the card when an editor moves it.» |
| 11 | F2 how 3 | the ✓ marks it resolved | ✓ «Mark as resolved» / ↺ «Reopen», for those who may write notes: editors **and reviewers** (`NoteLayer.tsx:163-174`; `canNote`, canvas page `:176`). | «… (editors and reviewers; readers read notes)». |
| 12 | F2 walk 4–5 | the green note; «Notes on this canvas»: one open; untick | Overview's fold «Notes on this canvas» with the open count (`overview-panel.tsx:96`), «Show resolved notes on the canvas» per person and browser (`:114-121`; `CanvasProvider.tsx:19`), chip «Resolved notes hidden» (`view-state-bar.tsx:101`). | Walk 5 «→ `Notes on this canvas` (1); untick …: Sam's note goes, the chip «Resolved notes hidden» says so.» (The seed sets the free note green.) |
| 13 | F3 how 1–2 | `Labels`: type, pick, Create | True, editors (`labels-field.tsx:152`, `:202`); its hint «Working labels for tickets and change requests. Kept apart from the model definition.» (`:209`). A reader sees the chips only, «None» without one (`:172`). | D-S5's note. |
| 14 | F3 walk 3 [CC: the counts and their order] | «Marks 2 attributes, 2 mappings, 2 columns.» | «Marks 2 attributes, 2 columns, 2 mappings. Labels belong to your working context, not to the model.» (F11). | The sentence. |
| 15 | F3 walk 5 [CC: where the example's home is] | the project's home | `Labels in this project` on *Learn: F Canvas*'s home: pinned first, then by items, then by name (`src/domain/model/labels.ts:151-189`); a reader sees a plain ★ titled «Pinned to this project» (`project-labels.tsx:48-52`). BIKE-12 is listed only if a canvas of the project shows Bike (*Topic: Labels* does, §4). | «**Open the project home with the path's project menu.** → `Labels in this project`: ★ GDPR-3 (pinned), then BIKE-12.» |
| 16 | F4 how 1 | `Open as live canvas` | For those who may make canvases; a reader sees `Go to its live canvas` in the label's panel and `Open live canvas` on the home, once it exists (`label-panel.tsx:119-122`; `project-labels.tsx:71`). | D-S5's note. |
| 17 | F4 walk 3 [CC: check] | Customer: «context only», dashed, email and phone bold, the rest hidden by `Labeled` | «context only» on the card, its title «Context: the entity itself is not labeled GDPR-3, only some of its attributes are» (`card-data.ts:289-290`); a dashed outline (`canvas.css:87-93`); labeled rows bold (`.row.lab`, `:94`); `row_filter: "labeled"` from the sync (`live.ts:107`). | None for Customer. CUSTOMER (walk 4): step 2's screen (F18). |
| 18 | F4 walk 4 | the two mapping lines lit | Unlabeled mappings fade by colour (`ctxline`, `canvas.css:236-240`); the two labeled ones are drawn normally. Also: the canvas has a Customer concept frame and a BOOKING system frame (F16). | «→ … EMAIL and PHONE bold; their two mapping lines drawn, the others faded. `openLiveCanvas` put each card in its concept's or system's frame.» |
| 19 | F4 walk 5, rules | no working context for readers | True: `WorkingContextButton` returns null without `canLabel` (`working-context.tsx:112`, `:140`). Its texts as the file quotes (`:82`, `:92`, `:74`). | None. |
| 20 | F5 how 1, 3 | `All`/`Maps`/`Rels`; `Focus` | True (`LayerSwitch.tsx:14-16`, title the full name); `Focus` is an icon, title «Fade everything not connected to the selection» (`Focus.tsx:124-125`); in More below 595 px of the toolbar (`more-breakpoints.ts:25`). | How 3 «… `Focus` in the canvas toolbar (in More when the canvas is narrow)». |
| 21 | F5 how 2 | the tab menu's «Relationship lines» | Editors only: readers have no tab menu (`canvas-tabs.tsx:118`). | «… (editors; a chip's × shows a kind again in your browser)». |
| 22 | F5 walk 2–3 | chips | «Mappings only» / «Relationships only», title «The other lines are hidden» (`view-state-bar.tsx:70-71`). | None. |
| 23 | F5 walk 4–5 | Station stays lit; `Show all` | F9, F10. | Walk 4 «**Keep `Rels`, press `Focus`.** → Rental and RENTAL stay; Station, Bike and Customer fade: Focus follows the attribute's mappings, not its relationships. Two chips: «Relationships only» and «Focus».» Walk 5 «**Press `Show all`.** → «Showing everything on this canvas.»: back to `All`, nothing faded.» |
| 24 | F5 rules | `Show all` turns off … | Focus, the Changes view, the layer and hidden kinds, hidden resolved notes, the tool, filters, collapsed cards and frames (`view-state-bar.tsx:118-127`); a live canvas's `Labeled` stays (`:111`); it shows with two chips or more (F10). | Add «(shown when two or more things hide or fade)». |
| 25 | F6 walk 1 [CC: can a place turn the view on] | – | No (F3). | D-S1. |
| 26 | F6 walk 2 [CC: the counts] | «All open changes»: CUSTOMER, STATION and BIKE | Counts «{t} table(s), {m} mapping(s), {a} attribute(s)» (`Changes.tsx:75`, `:107`). The numbers from step 2's screen. | The numbers. |
| 27 | F6 walk 3 | «Choose BOOKING's re-import of 9 December» | The option reads «Import into BOOKING, {date, time}, booking-dbo.sql (translated)» (`src/canvas/changes-import.ts:18`); the chip «Changes: import into BOOKING, {date}» (`:19`). | «Choose `Import into BOOKING, 9 Dec 2026, …`» |
| 28 | F6 walk 4, rules [CC] | «PURCHASED's retirement is resolved, so it is not lit» | **Lit** under FLEET's import (F4); not lit under «All open changes». | Walk 4 «→ BIKE: SERIAL_NO's business key changed and PURCHASED's retirement, resolved: one import's view shows everything it raised.» Rule «A resolved change: not lit under «All open changes»; lit under the import that raised it». |
| 29 | F6 how 3 | «Click a lit table to open it and its changes on the system's panel» | A click selects the table (its panel); the changes are on the system's panel. | «Click a lit table to open its panel; its changes are under its system's `Changes to resolve`.» (confirmed on the screen in step 3) |
| 30 | F7 walk 2–4 [CC: check the states] | Entity ticked, Attribute between, Rental's rows tinted | `namesControl` (`src/domain/model/aliases.ts:33-40`): a box is **between** while any card has an exception in its dimension, else ticked for aliases; disabled for readers, title «Only editors change what this canvas shows» (`NamesSwitch.tsx:21`, `:33`, `:42`). Tint: `alt` on the header (entity) or the rows (attributes) (`CardNode.tsx:200`, `:289`). F12. | D-S3. |
| 31 | F7 how 3 | a card's header menu | «Entity name» / «Attribute names», `Name` / `Alias`, editors, entity cards (`canvas-host.tsx:463-467`). | Names them. |
| 32 | F8 how 2 [CC: per person or per workspace] | – | Per browser, every canvas and workspace, any role (F8). | «The setting is your browser's, for every canvas (D-22); readers switch it too.» |
| 33 | F8 walk 3–4 [CC: the marks] | «1» and «0..*»; the loop «0..1» | `multText` (`src/domain/canvas/geometry.ts:347`); Customer–Rental 1..1 to 0..n: «1», «0..*»; the referral 0..1 to 0..n (`seed.ts:379`): «0..1» and «0..*». | Walk 4 «→ «0..1» at the Referrer's end, «0..*» at the referred customer's.» |
| 34 | F8 rules | «Changes every canvas; not an undo step» | True; in this browser (F8). | «… in this browser». |
| 35 | F9 how 1 | the tab menu's «Canvas look» | The details panel's `Canvas look` with nothing selected (F5): «Page outline for documentation» `Off`/`A4`/`A3`, `Portrait`/`Landscape`, «Smallest names» `6 pt`/`7 pt`/`8 pt`, the hint as quoted (`look.tsx:191-225`). | «With nothing selected, the details panel's `Canvas look` → «Page outline for documentation» … (editors, with InfoDocumenter on)». |
| 36 | F9 walk 2–4 [CC: further pages] | empty further pages; the tab menu | F7; a reader has no `Canvas look`. | Walk 2 «→ One A4 page in landscape behind the cards, «A4 landscape at 7 pt · fits on one page».» Walk 3 «**Read what a canvas too wide would show.** → Here nothing: one page. A card outside page 1 adds pages, and page 1 says how many: «needs {n} pages: move cards into page 1 to keep it whole».» (the wording of `page.ts:163-166` checked in step 3). Walk 4 «**Click empty canvas.** → No `Canvas look` for readers: an editor set the outline.» |
| 37 | F9 rules [CC] | «Use this look on all canvases: copies it» | Copies background and grid only (F6). | «Use this look on all canvases: copies the background and the grid, not the outline». |

**Other differences** (no mark; the app wins):

| Topic | The file | The app | Change |
| --- | --- | --- | --- |
| F1 how 1 | «Press the Frame tool (A) and drag» | True (`MoreTools.tsx`, «Frame tool (A)»). | D-S5's note. |
| F2 how 4 | the canvas's panel lists notes | A fold with the open count; «All {n} notes are resolved.» (`overview-panel.tsx:96`, `:111`). | None. |
| F3 rules | «Deleted the label {name}.» | True; «; the working context is off.» and « Its live canvas became a normal canvas.» added when they apply (`label-panel.tsx:80`). | None. |
| F4 lead, how 2 | «labeled rows bold» | True (row 17). | None. |
| F5 rules | «A hidden line kind: … reviewers' and readers' ×» | True (`look.tsx:9-10`). | None. |
| F6 how 1 | `Changes` | An icon, title «Show only what source changes touch» (`changes-view.ts:16`); in More below 595 px. | «… (in More when the canvas is narrow)». |
| Related topics | titles | `c_concepts`, `b_systems`, `d_notes`, `b_notes`, `c_aliases`, `c_rels`, `c_roles`, `e_focus`, `a_show`, `b_changes`, `b_states`, `a_projects`, `b_classify` exist; «Figures (chapter H)» stays `soon`. | The ids. |

## 3. Q3 – The Help 1 to 4a texts the additions change (the sweep)

| Topic | Today | Proposed |
| --- | --- | --- |
| Projects and canvases (A), walk 3 (`topics.ts:166`) | «Six projects, one per help chapter with canvases: … Learn: E Requirements, Learn: G InfoCube.» | «Seven projects, …, Learn: E Requirements, Learn: F Canvas, Learn: G InfoCube.» |
| Projects and canvases, related (`:178`) | `soon: "Frames"` | `f_frames` |
| Show on canvas and model checks (A), related (`:281`) | `soon: "Focus and the layers"` | `f_focus` |
| Aliases (C), related (`:957`) | `soon: "Names or aliases on a canvas"` | `f_names` |
| Focus on a requirement (E), related (`:1862`) | `soon: "Focus and the layers"` («chapter F») | `f_focus`, the reason without «(chapter F)» |
| InfoDocumenter (H, module), walk (`:2624`) | eight sections | unchanged (section names, not figures); D-T7 decides the Diagrams' figures |
| The panels and the object browser (A) | «then its notes and frames» | unchanged (true; the overview canvas gains none) |
| Getting around, Statuses, chapters B, C, D, E, G and the others | counts of entities, tables, mappings, requirements, baselines | unchanged: labels, notes and frames count in none; *Learn: F*'s consistency lines are read in step 2 and any text that counts the projects' lines is checked then |

`HELP_SOON`: F goes. `docs/help/README.md`: 74 active (Help 4b's 9), 23 still to come, F's backlog list removed, the
«Later» line («Help 4b and 4c: labels, notes, documents, the second import file» → Help 4c's part), the deliberate gaps.

**Earlier specs and tests I expect to change:**

- Topic counts (65 → 74, 32 → 23; the first greyed is now chapter H's «Documents and presets», «Help 4c»):
  `e2e/slice-48/S48-03.spec.ts:45-53`, `e2e/slice-50/S50-01.spec.ts:16-17`, `e2e/slice-51/S51-01.spec.ts:18-19`,
  `e2e/slice-52/S52-01.spec.ts:16-18` and `e2e/slice-53/S53-01.spec.ts:16-18` (their «Help 4» still matches «Help 4c»),
  `e2e/slice-55/S55-01.spec.ts:17-21` (first greyed «Frames» → «Documents and presets»).
- Projects: `e2e/slice-50/S50-04.spec.ts` (six → seven projects, as slice 55 met).
- The registry and figures as three people: `e2e/slice-48/S48-01.spec.ts` (its places name each "?" key's panel: the
  three new keys) and `e2e/slice-48/S48-03-figures.spec.ts` (card names: a collapsed block, aliases) – met by slice 55 only
  at the closing; this time checked in step 3.
- The portfolio: `e2e/slice-54/S54-02.spec.ts:32-33`; its unit test if it quotes the line.
- Unit tests: `tests/help-topics.test.ts` (74; 12 guides, 56 terms, 6 modules; 74 places, the soon list `["H Help 4c", "J
  Help 5", "K Help 5", "L Help 5"]`, 23; the new kinds' words), `tests/help-figures.test.ts` (56 figures, 58 canvases, F15),
  `tests/help.test.ts` (three keys), `tests/example-seed.test.ts` (projects `:146-172`, two-row list `:180-211`, rows, the
  baselines' file), `tests/example-story.test.ts` (chapter F; `:350-361`'s one-row checks), `tests/example-store.test.ts`
  (if the live canvas or pins are read there), `scripts/ui-check.ts`'s screens (step 4).

## 4. Q4 – The nine canvases, the project, the figure test

*Learn: F Canvas* («Frames, notes, labels and live canvases, Focus and the layers, the Changes view, names or aliases,
notation and the page outline.») between E and G in `PROJECTS` (`seed.ts:487-498`), `EXAMPLE_PROJECTS` a, b, c, d, e, f, g.
Cards 380 px apart (the rule since slice 52), one row unless a line would cross a card; step 2's figure test decides and
reports every change.

| Topic | Id | Key, name | Cards (left to right) | Rows | Opens with |
| --- | --- | --- | --- | --- | --- |
| F1 | `f_frames` | `frames`, Topic: Frames | frame *Fleet*: Bike Model, Bike · frame *BOOKING*: BIKE, CUSTOMER, RENTAL · *Later* (collapsed): Weather, DAILY_WEATHER | one (BIKE next to Bike, so its mapping lines cross no card) | the frame BOOKING (`frame`) |
| F2 | `f_notes` | `canvasnotes`, Topic: Canvas notes | Rental, Station; Alex's note pinned to Rental, Sam's free beside Station | one | the note on Rental (`note`) |
| F3 | `f_labels` | `labels`, Topic: Labels | CUSTOMER, Customer, Bike | one | Customer.email |
| F4 | `f_live` | `gdpr3`, GDPR-3 (the label's name, as `openLiveCanvas` names it) | made by `openLiveCanvas`: Customer and CUSTOMER as context, in their frames | as arranged (listed with its reason if two) | Customer.email |
| F5 | `f_focus` | `layers`, Topic: Focus and the layers | RENTAL, Rental, Station; Customer, Bike under | **two**: Rental has four neighbours | Rental.start_station_id |
| F6 | `f_changes` | `changes`, Topic: Changes view | CUSTOMER, Customer, STATION, Station, BIKE, Bike (pairs side by side; no relationship between the pairs) | one | the table BIKE |
| F7 | `f_names` | `names`, Topic: Names on a canvas | per D-S3 | one | Customer |
| F8 | `f_notation` | `notation`, Topic: Notation | Customer, Rental (and Customer's loop) | one | Customer rents Rental |
| F9 | `f_outline` | `outline`, Topic: Page outline | Bike Model, Bike (inside page 1 at 7 pt) | one | Bike |

- **The figure test and frames, notes:** notes are never drawn (`figure.ts:6`); an expanded frame is a plain `<rect x y>`,
  not a box (`tests/lib/figure-lines.ts:16-21`); a collapsed frame is one box (F15, D-T6). Frames hold no lines, so they
  cannot be crossed. A frame is drawn only if it holds a drawn card (`figure.ts:242-244`).
- **No figure equals another:** each set of cards is new but F7's (D-S3) and F3's beside *Overview*; F2's (Rental, Station)
  differs from every earlier canvas by its cards.
- **Existing canvases do not change**; Customer, Bike and the mappings gain only label links, which the figures do not draw.

## 5. Q5 – The three "?" (D-F5)

| Label | Key | Topic | Where it is drawn | How |
| --- | --- | --- | --- | --- |
| `Stands for` | `standsFor` | `f_frames` | `src/app/_panels/frame-panel.tsx:114`, `<Field label="Stands for">` | `help` |
| `Attached to` | `attachedTo` | `f_notes` | `src/app/_panels/note-panel.tsx:89`, `<Section>Attached to</Section>` | `Section` has no `help`: a `HelpTerm` beside the text inside it, as slice 55's `Coverage` (`requirement-panel.tsx:210-215`) |
| `Labels` | `labels` | `f_labels` | `src/app/_panels/labels-field.tsx:107`, `<Field label="Labels">`, in the entity, attribute, mapping, table and column panels (`item-labels.tsx:11`) | `help` |

All three are drawn for readers too (read-only panels), so the example shows them.

## 6. Q6 – The places

- **A frame and a note** (F2): `HelpTarget` gains `t: "frame"` (`?frame={id}`) and `t: "note"` (`?note={id}`); their words
  «with the frame BOOKING selected», «with the note on Rental selected». No new arrival. Step 3 checks that both arrivals
  centre their object in the example's window as the others do (`?frame=` came with slice 49 for ‹ ›).
- **The live canvas** opens like any canvas: `canvasPlace` takes its `project_canvas` link (`places.ts:86-91`).
- **The Changes view** (F3): D-S1.
- **A term selects an object** (F1): D-T5.

## 7. Q7 – D-F2: «a canvas in a new window»

Promised only in `HELP_SOON` (`topics.ts:2852`) and `docs/help/README.md:258`; both go with chapter F. Elsewhere it is named
as not built (`docs/ideas.md:1267`, `:1639`; `docs/inventory-prototype-vs-app.md:38`, `:645`) and in the portfolio as
InfoMapper's «A canvas in its own window», `designed` (`src/domain/portfolio/portfolio.ts:185`): a roadmap line, no help
promise; it stays. The help's other «new window» is the example's own window (`topics.ts:297`, `:299`), unrelated.

## 8. Q8 – Risks, the path, the full run

**The path:** full, without a migration: the seed, the help's record, three "?" keys, two place kinds; with D-S1 (a) one
small arrival. No data model, no file format, no shared infrastructure.

**Steps** as the PRD lists them: 2 (the additions with Help 1–4a's texts; **full run**), 3 (texts, places, "?", help test,
portfolio; the click-through; the touched specs locally and by the single-file check, not after the closing as in slice 55),
4 (closing; **full run**).

**The full run's parts:** `e2e/slice-56` joins part 23 (from `slice-48`; 1,569 MB in slice 55's last run). Parts 2 and 11
were 1,672 and 1,667 MB in slice 55's step 2 and 1,524 and 1,422 MB at its closing: no part above 1,700 MB twice in a row,
so no cut now; the heap rule applies as written.

**Risks:**

- R1 `openLiveCanvas` in the seed: its arrangement and frames come from the live rules; the story test pins them so a change
  of the rules shows. A live canvas must stay in step with its label: no later step may change the links.
- R2 the figure test: F15's two changes are to the test, not the rule (no exception for lines through cards).
- R3 the example's document grows by nine figures (D-T7).
- R4 `example-baselines.json` grows by the canvases, cards and frames in both contents (slice 55: 1,306 KB); step 2 reports the
  server function's size again.
- R5 the notation switch from the example's window reaches the person's own canvases (F8, D-S2).
- R6 the arrivals `?frame=` and `?note=` have not been used from a help place yet.

## 9. Decisions for Łukasz

**Business:**

- **D-S1** The Changes view on F6 (F3): (a) a place that turns it on: the canvas reads `?changes=open` once while it is in the
  address (slice 53's `dialogArrival` rule) and sets the view, dropping the parameter; about half a day in step 3, one e2e
  step; (b) the fallback, walk 2 «Press `Changes`» (no code). **Recommended: (b)**: the walk's first press is the lesson, and
  the PRD names it as the fallback.
- **D-S2** The notation in the example's window (F8): (a) accept it, and say it in F8's rules: «The switch is your browser's:
  press `IE` again before you go back to your work.» (walk 5 already does) (recommended); (b) the example's window keeps its
  own notation (code outside the help; not in this slice's scope).
- **D-S3** *Topic: Names on a canvas* (F12): (a) Customer, Rental and Station with aliases in both dimensions and **Customer's
  card an exception in the entity dimension** (it shows «Customer», its header tinted): `Entity aliases` between,
  `Attribute aliases` ticked; Station «Dock», Rental's row «Ride time (min)»; walk 2–5 rewritten to that, walk 5 «Read
  Customer's panel → name Customer, `Alias` Rider: the card is an exception» (recommended: the exception is visible, the
  attribute alias stays, and the figure differs from *Topic: Aliases* by Customer's card); (b) as accepted, Rental's rows the
  exception: then no attribute alias shows and walk 2 changes; (c) a second attribute alias in the seed.
- **D-S4** GDPR-3's sentence «Mask personal data outside production» (§1): a label has only a name. (a) drop it from the
  texts; the ticket's words stay in F3's lead (recommended); (b) name the label «GDPR-3 Mask personal data» (long chips).
- **D-S5** Steps a reader cannot follow (Frame tool, Move to, Fit, Delete; Note tool, Pin, ✓; the Labels field; Open as live
  canvas; the working context; Relationship lines; the names' check boxes; Canvas look): «(for those who edit the model; the
  example's readers see the result only)» on each how-step, as slice 55's D-S2 (recommended); the walks only read.
- **D-S6** The texts §2 corrects (rows 4–37 and «Other differences»): as written there (recommended; the app wins).

**Technical (Claude's proposals, approved at the closing):**

- **D-T1** The additions as rows of `addExampleModel` with times of their own (§1), before the baseline; labels by key
  `label:GDPR-3`, `label:BIKE-12`; links by their target's key; Sam's resolution `resolved_by` Sam.
- **D-T2** The live canvas made by `openLiveCanvas` with a fixed context (`exampleId`), as `addLiveCanvas` in
  `seed-large.ts`, so its cards, levels, filters and frames are the app's own.
- **D-T3** Frames and the outline written by hand (`EXAMPLE_FRAMES`, the canvas's `look`), the frames' boxes around their
  cards with the app's padding (`frame-data.ts`).
- **D-T4** The project key `f`; canvas keys `frames`, `canvasnotes`, `labels`, `gdpr3`, `layers`, `changes`, `names`,
  `notation`, `outline`; topic ids `f_frames`, `f_notes`, `f_labels`, `f_live`, `f_focus`, `f_changes`, `f_names`,
  `f_notation`, `f_outline`; two-row canvases in `EXAMPLE_TWO_ROW_CANVASES` with their reasons.
- **D-T5** `HelpTarget`'s `frame` and `note`; every term selects an object (F4 and F6 and F9 as §4), so the test's rule stays.
- **D-T6** The figure test: a collapsed frame's cards count as its one box; the shown names read each canvas's mode and a
  card's exception (`cardShownNames`), not only `aliases`.
- **D-T7** The example's document leaves out the live canvas (a «label» figure from a baseline, not drawn): `diagramCanvases`
  is given every canvas but `live_label_id` ones in `src/modules/infodocumenter/data/example.ts`. The eight other new
  canvases join its Diagrams as Learn: E's did.
- **D-T8** The "?" keys `standsFor`, `attachedTo` (a `HelpTerm` inside the `Section`), `labels`.
- **D-T9** The help test's counts: 74 topics (12 guides, 56 terms, 6 modules), 56 figures, 58 canvases, 23 still to come;
  `HELP_SOON` H «Help 4c», J, K and L «Help 5».
- **D-T10** Full runs after step 2 and at the closing; step 3's touched specs (§3's list) in CI by the single-file check.

## 10. Łukasz's decisions (12 December 2026)

Step 1 accepted. Quoted word for word:

- D-S1 (b): F6's walk says «Press Changes»; no link turns the view on.
- D-S2: accepted; F8 says that switching the notation in the example's window also switches it in your own work (it is stored per browser).
- D-S3: Customer's card is the exception (entity names) on Topic: Names on a canvas.
- D-S4: drop GDPR-3's sentence; the label is its name only.
- D-S5: yes, slice 55's note on every step a reader cannot do.
- D-S6: take §2's corrections as written, with one change from Claude: the collapsed free area Later holds Station Status and STATION_STATUS instead of Weather and DAILY_WEATHER, so its block shows bundled relationships and mappings (Station Status's relationship to Station and the mappings from STATION_STATUS cross its edge). If that puts a line through a card or breaks another topic's figure, say so and propose another pair whose lines cross the frame's edge.

D-T1 to D-T10 stay proposals, quoted for Łukasz's approval at the closing.

## 11. Step 2 (12 December 2026): the example's additions

**What changed** (`dd1a19b`):

- `src/data/example/working-layer.ts` (new): `addExampleWorkingLayer` (8 December, before the sign-off: the frames on
  Topic: Frames by `frameAround`, the two notes, BIKE-12) and `addExampleLiveCanvas` (9 December 11:30–11:35: GDPR-3, its
  links, its pin to Learn: F Canvas, its live canvas by `openLiveCanvas` with a fixed context, its tab put after Topic:
  Labels). **One change from the story's dates:** GDPR-3, its links and its live canvas are of 9 December, not 8: GDPR-3 marks
  Customer.phone and its mapping, which Alex added after the sign-off (`EXAMPLE_CHANGED_AT`, 9 December 09:00). Labels are
  no baseline content and Compare compares no canvas, so nothing changes in Compare; *Stage 1 sign-off* holds Learn: F's
  eight other canvases, *Hand-over* all nine.
- `src/data/example/ids.ts`: project `f`, the eight canvas keys, `EXAMPLE_CANVAS_AT`, `EXAMPLE_LIVE_CANVAS` (`gdpr3`).
- `src/data/example/seed.ts`: Learn: F Canvas between E and G with its layouts; `EXAMPLE_ALIAS_CANVASES` (Topic: Aliases
  and Topic: Names on a canvas), `EXAMPLE_NAME_EXCEPTIONS` (Customer «name», D-S3), `EXAMPLE_OUTLINE` (A4, landscape,
  7 pt); `layers` in `EXAMPLE_TWO_ROW_CANVASES`.
- `src/compose/example-seed.ts` calls both; `src/modules/infodocumenter/data/example.ts` leaves the live canvas out of the
  document's Diagrams (D-T7).
- `src/compose/example-gaps.ts` and `scripts/example-gaps.ts`: a section `canvas` (a card in a frame it does not belong
  to, by `isMisplaced`; an open note): «Topic: Frames: BIKE in the frame BOOKING», «Topic: Canvas notes: open note «Ask
  Finance: …»». Learn: F Canvas's Model consistency lines: Bike.purchase_date, the two Drafts' type conflicts,
  BIKE.SERIAL_NO (it shows Bike and Station).
- Tests: `tests/example-seed.test.ts` (seven projects, `layers` [3, 2], the gaps), `tests/example-story.test.ts` (aliases
  on two canvases; a chapter F block: the frames and `Doesn't belong here` = BIKE, the notes, the labels' counts in the
  panel's order, the pin, the live canvas by `liveMembership`, Learn: F's order and dates, `namesControl` mixed/alias, one
  outline page, Focus on Rental.start_station_id lighting Rental and RENTAL only), `tests/help-figures.test.ts` (58
  canvases; D-T6).
- Help: Projects and canvases, walk 3; `docs/help/README.md` (the gaps, the «Later» line). Specs: S50-04 and S55-04
  (seven projects).

**The figure test:** no line through a card on all 58 canvases. **Two rows:** only *Topic: Focus and the layers*
(Rental has four neighbours: RENTAL, Station, Customer and Bike; RENTAL, Rental and Station in the first row, Customer under
Rental, Bike under Station), set so by reasoning and not tried in one row. The live canvas GDPR-3 is one row as
`openLiveCanvas` arranges it (Customer's concept frame and BOOKING's frame side by side). *Topic: Frames* is one row of
seven boxes (Bike Model, Bike | BIKE, CUSTOMER, RENTAL | Station | Later's block).

**Later's block** (D-S6, as Łukasz changed it): «Free area · collapsed», listing Station Status and STATION_STATUS; it bundles
**Station Status's relationship to Station** («reports on», drawn as a bundle with the pill «1 relationship») and the **two
Draft mappings STATION_STATUS.LAT and LON → Station.geo_point**, one mapping bundle with the count 2 (draft, with the type
warning). STATION_STATUS's mappings into Station Status stay inside the block. No line through a card; no other topic's
figure changed.

**Compare:** *Stage 1 sign-off* → Now nine changes, *Hand-over* → Now none (`tests/example-seed.test.ts`, S50-04,
S55-04).

**The server function's size** (`next build`, the files a route's `.js.nft.json` traces): the canvas page **14.15 MB before,
14.25 MB after** (+0.10 MB; `example-baselines.json` 1,338 → 1,416 KB, `example-db.json` 667 → 719 KB); the workspace home
14.11 → 14.21 MB. (Slice 55 reported 13.45 MB for the same page with a narrower count; this step's two numbers are by one
script, `.data`-free, on `5d64449` and `dd1a19b`.)

**Checks:** `npm run lint`, `npm run typecheck`, `npm test` (3,174 passed, 18 skipped) pass. Locally part 23 (`slice-48`
to `slice-55`: S48-01, S48-03, S48-03-figures, S50-01 to S55-04, every spec §3 lists): 87 passed, 1 skipped. The full run on
`dd1a19b` ([run 49030437810](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49030437810)), 21:48–22:05 UTC
(17 min): **1,247 passed, 0 failed, 0 flaky, 17 skipped, 0 expected failures.** Parts (time, server heap peak in MB): 1 14:25
1,497 · 2 8:04 1,649 · 3 4:20 1,277 · 4 6:57 1,292 · 5 3:14 1,093 · 6 5:19 1,391 · 7 4:45 1,659 · 8 2:34 1,008 · 9 6:50
1,458 · 10 2:33 1,092 · 11 5:40 1,258 · 12 4:18 1,373 · 13 6:51 1,240 · 14 4:02 1,185 · 15 5:08 1,137 · 16 4:04 1,432 · 17
10:09 1,309 · 18 2:10 921 · 19 7:14 1,422 · 20 5:30 1,309 · 21 2:15 797 · 22 2:13 787 · 23 9:17 1,642. No part above
1,700 MB: no cut.

## 12. Step 2 accepted; step 3 (13 December 2026): the topics, the places, the "?", the portfolio

Step 2 accepted by Claude for Łukasz (12 December 2026), the GDPR-3 date (9 December) accepted.

**The one-row check of *Topic: Focus and the layers*:** drawn in one row by the figure engine in every one of the 120 orders
of its five cards (RENTAL, Rental, Station, Customer, Bike), at least **2 lines pass through cards** (best: Customer, RENTAL,
Rental, Station, Bike). It stays in two rows; `EXAMPLE_TWO_ROW_CANVASES.layers` gives that count as its reason.

**What changed:**

- `src/domain/help/topics.ts`: F1 to F9 after chapter E (`f_frames`, `f_notes`, `f_labels`, `f_live`, `f_focus`,
  `f_changes`, `f_names`, `f_notation`, `f_outline`), the accepted texts with the changes below; `HelpTarget`'s `frame` and
  `note` (D-T5); chapter F out of `HELP_SOON` (23 still to come, H «Help 4c» first); the four `soon` links now topics
  (Projects and canvases → `f_frames`, Show on canvas and model checks → `f_focus`, Aliases → `f_names`, Focus on a
  requirement → `f_focus`, its reason without «(chapter F)»). «The page outline and a canvas in a new window» is gone from
  the help (D-F2): no text of the help or `docs/help/README.md` promises a canvas in a new window.
- `src/data/example/places.ts`: `?frame=` («with the frame BOOKING selected») and `?note=` («with the note on Rental
  selected»).
- The "?" (D-T8): `standsFor` (`frame-panel.tsx`, `Field`'s `help`), `labels` (`labels-field.tsx`, `Field`'s `help`, in the
  entity, attribute, mapping, table and column panels), `attachedTo` (`note-panel.tsx`, a `HelpTerm` beside the text inside
  the `Section`, as slice 55's `Coverage`).
- `src/domain/portfolio/portfolio.ts`: «Help, chapters A to G and I, with a live example»; «Help for documents, InfoCatalog,
  people and Data Vault (chapters H, J, K and L)», Designed; `asOf` «13 December 2026» (today; set again at the merge if the
  day differs).
- `docs/help/README.md`: 74 active (Help 4b's 9 in the table), 23 still to come, F's list gone, «Done in Help 4b».
- Tests: `tests/help-topics.test.ts` (74 topics: 12 guides, 56 terms, 6 modules; chapter F's order; 23 still to come, no
  «new window»; 74 places, 73 different; the frame's and the note's addresses; their words), `tests/help.test.ts` (the three
  keys), `tests/help-figures.test.ts` (56 figures), `tests/help-labels-in-topics.test.ts` (`Move to {concept}` and `Keep in
  {concept}`, built in `conceptAsk`). Specs: `S48-01` (the three "?" in their places), `S48-03`, `S50-01` to `S53-01`,
  `S55-01` (74 topics, 23 to come, the first greyed chapter H's «Documents and presets», «Help 4c»), `S54-02`, `S55-04` (the
  portfolio's lines). New: `e2e/slice-56` (S56-01 to S56-04).

**The texts, as changed from the accepted ones** (`help-4b-topics.md`; the reason is §2's row or the click-through):

| Topic | Change | Reason |
| --- | --- | --- |
| F1 how 1, 4, 5 | «(for those who edit the model; the example's readers see the result only)» on the Frame tool; `Move to {concept}`, `Fit frame to its content` and `Delete frame` for those who edit the model, `Expand frame` and `Zoom to frame` everyone's | D-S5, §2 rows 7–8 |
| F1 how 3, 4 | «{u} of {c} columns used.» beside the attributes' count; a table's row «system {name}» | §2 row 7, the panel |
| F1 walk 4 | «Click the frame Fleet's name.» → «`Concept` Fleet: Bike Model and Bike, «6 of 6 attributes mapped.»» | §2 row 4; a frame is selected by its name |
| F1 walk 5 | Later holds Station Status and STATION_STATUS: its counts «4 of 4 attributes mapped. 6 of 6 columns used. 2 type problems. 2 draft mappings.», its bundles («1 relationship» to Station, STATION_STATUS's two Drafts into Station.geo_point with the count 2) | D-S6 as Łukasz changed it, §11 |
| F1 rules, the move | «Asks «… Move it to {concept} in the model?»: `Move to {concept}` or `Keep in {concept}`; kept, the frame lists it under `Doesn't belong here`» | §2 row 6 |
| F1 related | `c_concepts`, `b_systems`, `f_notes`, `f_focus` | the ids |
| F2 how 1, 3 | «(for editors and reviewers; the example's readers see the result only)»: D-S5's note in its true form, since reviewers write notes too | D-S5, §2 row 11 |
| F2 walk 2 | «Created 8 Dec 2026 by Alex Modeller.» | §2 row 9 |
| F2 walk 3 | «Look at the dashed line from the note to Rental's card. → The note is pinned: it follows the card when an editor moves it.» | §2 row 10 |
| F2 walk 5 | ««Notes on this canvas» (1): one open. Untick …: Sam's note goes, and the chip «Resolved notes hidden» says so.» | §2 row 12 |
| F2 rules, who writes | «(editors and reviewers)» | §2 row 11 |
| F3 how 1, 3 | D-S5's note; `Open as live canvas` «(or `Go to its live canvas`)» | D-S5, §2 row 16 |
| F3 walk 3 | «Marks 2 attributes, 2 columns, 2 mappings.»: the items named | §2 row 14, F11 |
| F3 walk 5 | «Open the project home with the path's project menu. → ★ GDPR-3 (pinned, 6 items), then BIKE-12 (1 item).» | §2 row 15, the screen |
| F4 how 1 | the toast in full, D-S5's note | §2 row 16 |
| F4 walk 1, 4 | «… Customer.email selected»; «… their two mapping lines drawn. The app put each card in its concept's or system's frame when it made the canvas.» | D-T5 (a term selects), §2 row 18, F16 |
| F5 how 2–4 | the hidden kinds for editors; `Focus` in the toolbar (in More when narrow); `Show all` shown with two or more things | §2 rows 20, 21, 24 |
| F5 walk 3–5 | «Keep `Rels`, press `Focus`. → Rental and RENTAL stay; Station, Bike and Customer fade …»; `Show all` back to `All` | F9, F10, §2 row 23 |
| F6 how 1–3 | More; the import's option «Import into {system}, {date and time}, {file}»; a lit table's panel lists its changes under «To resolve» | §2 rows 27, 29, the click-through |
| F6 walk 1–4 | the table BIKE selected; «3 tables, 1 mapping, 1 attribute», Customer and Station faded; BOOKING's «2 tables, 0 mappings, 0 attributes»; FLEET's «1 table, 2 mappings, 2 attributes» with PURCHASED's resolved retirement lit | D-S1 (b), D-T5, §2 rows 26–28, F4, the screen |
| F6 rules, notes | a resolved change lit under its import; ««All open changes» shows open changes only.» | F4 |
| F7 how 3 | «Entity name» or «Attribute names», `Name` or `Alias`; D-S5's note | §2 row 31 |
| F7 walk 2–4 | «Customer, Rental and Dock; Rental's row «Ride time (min)».»; «Entity aliases» between, «Attribute aliases» ticked, both greyed; Customer's header tinted, it shows its name | D-S3, the screen |
| F8 how 2, walk 5, rules | the setting is the browser's, readers switch it too; set in the example's window, it is the notation your own canvases open in next (a canvas already open keeps its own until it is opened again); press `IE` again before you go back | D-S2, the click-through (below) |
| F8 walk 1, 4 | «the relationship Customer rents Rental»; «0..1» at the Referrer's end, «0..*» at the referred customer's | the place's words, §2 row 33 |
| F9 how 1, 2 | the details panel's `Canvas look` with nothing selected, with InfoDocumenter on, D-S5's note; `6 pt`, `7 pt`, `8 pt` | §2 row 35, F5 |
| F9 walk 1–4 | Bike selected; «A4 landscape at 7 pt · fits on one page»; walk 3 «Read what a canvas too wide would show»; walk 4 «Click empty canvas. → No `Canvas look` for readers» | D-T5, §2 row 36, F7 |
| F9 rules | «Use this look on all canvases: copies the background and the grid, not the outline» | §2 row 37, F6 |
| F9, F8 related | «Figures» stays `soon` (chapter H); `f_frames`, `a_projects`; `c_rels`, `c_roles` | the ids |

**The click-through** (the demo server on `.data/demo-db.json`, a reader of the example, the pane at 1,440 × 900 with both
side panels): every step of the nine walk-throughs showed what it says. Where it took more than the words:

| Topic, step | What it took | Proposal |
| --- | --- | --- |
| F1 5 | The frame's arrival keeps the canvas at 13–21 %; Later's block is about 60 × 30 px there, and one click landed on Station beside it; the next, on the block's middle, selected Later. `Expand frame` drew its two cards in this tab only. | Leave, or «Click the block Later (zoom in if it is small).» |
| F6 2 | Changes sits in More when the canvas is narrow; with the object browser hidden it is in the toolbar. | Leave (how 1 says so). |
| F6 3–4 | The options carry the browser's local time: «Import into BOOKING, 9 Dec 2026, 11:00, booking-dbo.sql (translated)», «Import into FLEET, 9 Dec 2026, 11:30, FLEET.csv» in Warsaw. | The texts quote the date only. |
| F8 5 (D-S2) | `UML` pressed in the example: a canvas of my own work opened afterwards in another tab showed UML («1», «0..*», «1..*»); `IE` pressed again in the example: that already open tab still showed UML until it opened a canvas again. | The texts say so (how 2, walk 5). |

**Checks:** `npm run typecheck`, `npm run lint`, `npm test` (3,174 passed, 18 skipped) pass. Part 23 locally (`slice-48` to
`slice-56`, every touched spec and S56-01 to S56-04): 88 passed, 3 failed, 1 skipped on the first try. Two were my own
specs' mistakes, fixed: S56-01 looked for «…» where the help page draws “…”, S56-03 named the label chip's button by its
title (its name is the label's). The third was **S48-03-figures «the figure in the example window too»**, timed out in the
example window's help after the three long figure tests, as once in slice 55's closing; alone it passed. Then
`e2e/slice-56` and S48-03-figures together: 9 passed, 1 skipped, S56-03 failed on my outline check (the label is the page's
`::before`, so it reads `data-label` now); S56-03 alone: passed. No full run in this step.

## 13. Step 3 accepted; step 4, the closing (13 December 2026)

Step 3 accepted by Claude for Łukasz (13 December 2026). Łukasz's answers, quoted word for word:

- F1, walk step 5: change it to «Click the block Later (zoom in if it is small).» Record it in the acceptance file, quoted word for word.
- S48-03-figures «the figure in the example window too» has now failed twice when run after the long figure tests (slice 55's closing, this slice's step 3). Do not fix it in this slice. Record it in docs/known-limitations.md as recurring, with both occurrences; it gets its own `fix/` branch after this slice's tag.

**As written:** F1 walk 5 «Click the block Later (zoom in if it is small).»; `docs/known-limitations.md`, «Help and the
example»: «S48-03-figures «the figure in the example window too» times out after the long figure tests (recurring)».

### The technical decisions for Łukasz's approval (D-T1 to D-T10, as built)

- **D-T1** The additions as rows of the example's seed with times of their own (`EXAMPLE_CANVAS_AT`), by
  `src/data/example/working-layer.ts`: on 8 December, before the sign-off, the frames (10:15), the notes (Alex's at 10:10;
  Sam's written at 10:10 and resolved by him at 10:40, version 2) and BIKE-12 (10:20), `addExampleWorkingLayer`, called after
  `addExampleStar`; on 9 December, after Customer.phone (09:00) and before the hand-over (12:00), GDPR-3 and its six links
  (11:30), its pin to Learn: F Canvas and its live canvas (11:35), `addExampleLiveCanvas`, called after
  `addExampleLaterChanges`. Labels by key (`label:GDPR-3`, `label:BIKE-12`), a label is its name only (D-S4); links by their
  targets' keys.
- **D-T2** The live canvas made by `openLiveCanvas` (`src/domain/commands/live.ts`) with a fixed context: Alex, 11:35, its
  first id `exampleId("canvas:gdpr3")` (checked), the others `live:gdpr3:{n}`, its inserts put into the file as
  `addLiveCanvas` in `seed-large.ts` does; its cards, levels, row filters and its two frames (Customer, BOOKING) are the
  live rules' own; its tab moved after Topic: Labels (the project's links numbered again).
- **D-T3** Frames written by hand (`EXAMPLE_FRAMES`: Fleet, BOOKING with BIKE, Later collapsed and grey,
  `FREE_FRAME_COLORS[0]`), each box `frameAround` its cards with their heights by `cardHeightFor`; the outline as the canvas's
  `look.pageOutline` (`EXAMPLE_OUTLINE`: A4, landscape, 7 pt); the names as the canvas's modes (`EXAMPLE_ALIAS_CANVASES`) and
  a card's exception (`EXAMPLE_NAME_EXCEPTIONS`: Customer «name»). The example's document leaves the live canvas out of its
  Diagrams (`src/modules/infodocumenter/data/example.ts`; it is drawn from Stage 1 sign-off, which holds neither the label nor
  the canvas).
- **D-T4** The project key `f` (between E and G); the canvas keys `frames`, `canvasnotes`, `labels`, `layers`, `changes`,
  `names`, `notation`, `outline` and the live canvas's `gdpr3` (`EXAMPLE_LIVE_CANVAS`); the topic ids `f_frames`, `f_notes`,
  `f_labels`, `f_live`, `f_focus`, `f_changes`, `f_names`, `f_notation`, `f_outline`; `layers` in `EXAMPLE_TWO_ROW_CANVASES`
  (at least 2 lines through cards in one row, all 120 orders tried).
- **D-T5** `HelpTarget`'s `frame` (`?frame=`, «with the frame {name} selected») and `note` (`?note=`, «with the note on
  {card} selected»), the canvas page's existing arrivals; every term topic selects an object (F4 Customer.email, F6 the table
  BIKE, F9 Bike), so the help test's rule stays.
- **D-T6** The figure test: a collapsed frame's cards count as its one block in the box count; each entity card's shown name
  is read by its canvas's names and its own exception (`cardShownNames`), not only on Topic: Aliases.
- **D-T7** The example's gaps report (`exampleGaps`) gains `canvas`: a card in a frame it does not belong to (`isMisplaced`)
  and an open note; `scripts/example-gaps.ts` prints it, `tests/example-seed.test.ts` checks it.
- **D-T8** The "?" keys `standsFor` (`Field`'s `help` in `frame-panel.tsx`), `attachedTo` (a `HelpTerm` beside the text
  inside the `Section` in `note-panel.tsx`) and `labels` (`Field`'s `help` in `labels-field.tsx`); `Move to {concept}` and
  `Keep in {concept}` in the topics' labels test's `BUILT`.
- **D-T9** The help test's counts: 74 topics (12 guides, 56 terms, 6 modules), 56 figures, 58 canvases, 23 still to come;
  `HELP_SOON` H «Help 4c», J, K and L «Help 5»; 74 places, 73 different (the one shared place of slice 55).
- **D-T10** Full runs after step 2 and at the closing; none after step 3 (its specs locally, part 23).

### The notes for `docs/decisions.md` (as written)

Under **D-100**, «Note (slice 56, Help 4b; …)»; under **AD-46**, «Note (slice 56): …»; both quoted in full in the report and
in the file. `docs/ideas.md`: «A working label's description (e.g. the ticket's title beside GDPR-3); found in slice 56, D-S4.»

### The closing's checks

**ui:check** (`npm run ui:check -- --label s56-closing --only help-f-,example-f- --widths 1280,1440,1920 --themes
light,dark`; `scripts/ui-check.ts` gains chapter F's nine topics on the help page and their nine places in the example):
108 views, **0 overlaps, 0 text out of its control, 0 words run together, 0 controls past the edge, 0 cut text, 0 texts under
12 px**; targets under 24 px, **all spaced** (0 not spaced), all existing controls: the left panel's «Only what this project
uses» and «Only on this canvas» (13 px), a frame's collapse button (22 × 20 px), the label chip's name (43 × 16 px), the
note's five colour swatches (26 × 20 px), and the links «Edit the list…», «Sheets.BIKE.SERIAL_NO», «Station.station_id».
Learn: F's nine canvas tabs scroll at 1,280 px without a fade, as Learn: G's fifteen do (no new finding).

`npm run typecheck`, lint and `npm test` (3,174 passed, 18 skipped) pass.

**The full run** on `5299f84` (contains `dev`'s head `5d64449`;
[run 49072357140](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49072357140)), 05:35–05:52 UTC (17
min): **1,251 passed, 0 failed, 0 flaky, 17 skipped, no expected failures; all 23 parts ran.** Its parts (minutes:seconds,
server heap peak in MB): 1 14:06 1,499 · 2 8:12 1,656 · 3 6:01 1,190 · 4 6:15 1,361 · 5 3:11 1,063 · 6 6:16 1,433 · 7 7:01
1,418 · 8 3:38 908 · 9 8:15 1,230 · 10 3:26 1,082 · 11 7:24 1,502 · 12 5:33 1,231 · 13 5:18 1,400 · 14 5:23 999 · 15 3:15
1,171 · 16 4:13 1,493 · 17 6:12 1,429 · 18 2:26 817 · 19 8:10 1,195 · 20 6:07 1,405 · 21 2:13 835 · 22 3:31 890 · 23 8:50
1,662. No part above 1,700 MB: no cut. A later commit that touches only Markdown in `docs/` keeps this run valid.

**The acceptance criteria:**

| ID | Shown by |
| --- | --- |
| S56-01 | `S56-01` (the 9 topics in their order, their sections, the app's words, the links); `tests/help-topics.test.ts`; §12's list of changes |
| S56-02 | `S56-02` (each place, the frame's and the note's arrivals); `tests/help-figures.test.ts` (56 figures, no line through a card on 58 canvases); the click-through of §12 |
| S56-03 | `S56-03` (frames, notes, labels, the live canvas, names, the outline, the three "?", nothing written); `tests/example-story.test.ts`, `tests/example-seed.test.ts` |
| S56-04 | `S56-04`, `S50-04`, `S55-04`, `S54-02` (nine changes, none since the hand-over; seven projects; the portfolio) |
| S56-05 | the help test, `npm run typecheck`, the full run above; KB not opened, read, written or measured |

## 14. The approval (13 December 2026)

Łukasz approves D-T1 to D-T10 and the notes under D-100 and AD-46 as written (13 December 2026), and gives the command to
merge. It is still 13 December in Europe/Warsaw (06:55), so the portfolio's `asOf` («13 December 2026») stays as it is. The
merge into `dev` is a merge commit; the tag `slice-56` waits for Łukasz's review on `dev`.

## 15. Accepted and tagged (13 December 2026)

**Accepted:** Łukasz checked the manual review steps on `dev` and accepted slice 56 on 13 December 2026. The PR
[#161](https://github.com/LukaszWolski-DA/infomapper-app/pull/161) was merged into `dev` with the merge commit `4424ae5`
(its `check`, `migrations` and `smoke` passed; CI and Schema passed on the merge commit; Vercel's preview of `dev` ready at
06:02 UTC). On his command the annotated tag `slice-56` («Slice 56 – Help 4b: chapter F, the canvas and the working layer
(9 topics, 74 active)», tag object `70fa0a7`) points to `4424ae5`.
