# Help 4b, chapter F: the canvas and the working layer (9 topics)

Status: **draft for Łukasz** (12 December 2026, evening). Help 4 is split (Claude, 12 December 16:51): 4a = E and I (slice 55,
merged), **4b = F Canvas and the working layer (this file)**, 4c = H InfoDocumenter. Same form as Help 1
(`claude/help-1-topics-v2.md`, "The form"), 2a–2c, 3 and 4a; one canvas per term topic; no line through a card (D-E5).
Written from `dev` at `5760021` (slice 55 merged). Labels and messages read in the code: `src/app/_panels/frame-panel.tsx`,
`note-panel.tsx`, `notes-here.tsx`, `note-row.tsx`, `label-panel.tsx`, `labels-field.tsx`, `overview-panel.tsx`,
`bundle-panel.tsx`; `src/app/_components/working-context.tsx`, `live-canvas.tsx`, `view-state-bar.tsx`; the project home's
`project-labels.tsx` and `project-notes.tsx`; `src/canvas/` (`FrameLayer`, `NoteLayer`, `useNotes`, `LayerSwitch`, `Focus`,
`Changes`, `changes-view`, `NotationSwitch`, `NamesMenu`, `NamesSwitch`, `MoreTools`, `look.tsx`, `PageOutline`); the tab menu
`canvas-menu.tsx`; decisions D-12, D-19 to D-26, D-29, D-39, D-62, D-64, D-71, D-82, D-90, D-98. **[CC: check]** marks what CC
confirms; **[seed]** what the example needs.

## Findings from the code (facts)

1. **Frames** (Frame tool, A: «drag on the canvas to draw a frame»). The panel: «Frame on this canvas», `Name`, `Stands for`
   `Free area` / `Concept` / `Source system` with its explanation («A free area only organises this canvas. It says nothing about
   the model.», «Mirrors a concept in the model. Dropping an entity from another concept here asks whether to move it.»,
   «Mirrors a source system. Tables from other systems are flagged.»), a free area's `Colour`, `In this frame` with its counts
   («{m} of {n} attributes mapped.», «{u} of {c} columns used.», type problems, draft mappings), `Doesn't belong here` (an entity
   of another concept with `Move to {concept}`; a table «system {name}»), `Collapse frame` / `Expand frame`, `Zoom to frame`,
   `Fit frame to its content`, `Delete frame` («Deleting a frame keeps everything inside it on the canvas.»). No nested frames
   (D-23). A collapsed frame is one block; its lines are bundled («Bundled relationships», «Bundled mappings»). Reviewers and
   readers collapse and expand in their own tab only.
2. **Notes** belong to the canvas (D-20), unlike the model's notes on columns and mappings (chapters B and D). Note tool (N):
   «click on the canvas, a card or a frame's name». Free notes join the frame they are dropped in; pinned notes follow their card
   or frame with a dashed tether. The panel: «Note on this canvas», `Text`, `Status` `Open` / `Resolved`, `Colour` (Yellow, Blue,
   Green, Pink, Grey), `Attached to` with `Unpin` or `Pin to` («Choose a card or frame…»), «Created {date} by {name}.». An empty
   new note disappears. The canvas panel's «Notes on this canvas», «All {n} notes are resolved.» and «Show resolved notes on the
   canvas» (a per-person preference in the browser, D-21); the project home's «Open notes». Readers see notes read-only.
3. **Labels** are working labels for tickets and change requests, kept apart from the model (D-08): the `Labels` field on
   entities, attributes, mappings, tables and columns («Add a label, e.g. CR-23», «Create “{name}”»). The label panel: «Working
   label», «Marks 2 entities, 3 attributes, 1 mapping.» or «Not used anywhere yet.», «Labels belong to your working context, not
   to the model.», `Open as live canvas` / `Go to its live canvas`, `Delete label` («Deleting takes the label off every item. The
   model is untouched.»). **Pins:** the project home's «Labels in this project», the star pins a label to the project («Pinned to
   this project»), one undo step (D-29).
4. **Live canvases** (D-25): a canvas that follows a label: «Live canvas for {name}. It follows the label: what you label appears
   here, what you unlabel disappears.». Fully labeled items show whole; others as context: a dashed outline, a light header,
   «context only», their relevant rows (the `Labeled` filter); unlabeled mappings fade by colour. The view-state bar's first chip
   is «Live: {name}», without ×, «This canvas follows the label». Deleting the label: «Its live canvas became a normal canvas.»
5. **The working context** (D-26): «Working on {label}: everything you create or change in the model gets this label. Layout
   changes don't.»; «Working context switched off.»; only Owners, Admins and Modelers; a preference per person and workspace in
   the browser. Deletions, tables, columns and concepts are not labeled; an import labels nothing. **The example's readers have
   no switch.**
6. **Focus and the layers:** the toolbar's `All` / `Maps` / `Rels` (titles Everything, Mappings, Relationships; group «What to
   show»): saved per canvas for editors, in the browser only for reviewers and readers. `Focus` («Fade everything not connected
   to the selection»; chip «Everything not connected to the selection is faded»), momentary, outside undo (D-22). The tab menu's
   «Relationship lines»: «Between entities», «Between source tables» (D-71; chips «Entity relationships hidden», «Source
   relationships hidden»). The view-state bar (D-39) and `Show all` («Showing everything on this canvas.»). With both side panels
   open Focus may sit in `More` (slice 38).
7. **The Changes view** (slice 7b): the toolbar's `Changes` («Show only what source changes touch»); its bar: «Changes», «Which
   changes»: «All open changes» or one import, the counts «{t} tables, {m} mappings, {a} attributes» or «Nothing on record»,
   `Close`; its chip «Changes: {which}» («Everything source changes do not touch is faded»). Focus and the Changes view exclude
   each other.
8. **Names or aliases** (D-64): `Names ▾` («Names or aliases on this canvas»): «Entity aliases», «Attribute aliases»; checked
   shows aliases, indeterminate when a card has an exception; a card's header menu makes an exception (header tinted, or its rows).
   One undo step; editors only: «Only editors change what this canvas shows». The example has aliases: Customer «Rider», Station
   «Dock», Rental.duration_min «Ride time (min)».
9. **Notation:** `IE` / `UML` («Crow's foot (Information Engineering)», «UML multiplicity, as in Enterprise Architect»; group
   «Relationship notation»), **one setting for every canvas** (D-22), in `More` on a narrow canvas. [CC: check whether it is a
   per-person preference the example's readers can switch]
10. **The page outline** (slice 27, D-82): the tab menu's «Canvas look» → «Page outline for documentation»: `Off`, `A4`, `A3`;
    `Portrait` / `Landscape`; «Smallest names» 6, 7, 8 pt; «Keep the cards inside page 1 and this canvas prints whole, with
    attribute names at least {n} pt.». Shown while InfoDocumenter is on; part of the canvas's look (saved, not an undo step).
    Readers have no tab menu, so they see an outline only when the canvas has one.
11. **A canvas in a new window is not built** (D-98: "Not in this slice: … a canvas in a second window"; `docs/ideas.md`). The
    topic «The page outline and a canvas in a new window» can describe only the outline (D-F2).
12. **The example has no frames, notes or labels today** (`frame`, `note`, `label` 0 rows); InfoDocumenter is on; three source
    changes are open (CUSTOMER.CREATED_BY left the source, STATION.CAPACITY new, BIKE.SERIAL_NO's business key changed), one
    resolved (BIKE.PURCHASED).

## The example's story for chapter F (to approve first)

Everything is dated **8 December, before the sign-off**, by Alex unless named, so Compare keeps its nine lines and the hand-over
«No changes.» (labels and notes are not in a baseline; frames and canvases are, but Compare does not compare them). [CC: confirm]

| # | Addition | Why (topic) |
| --- | --- | --- |
| 1 | **Two labels.** *GDPR-3* «Mask personal data outside production» on Customer.email, Customer.phone, the mappings into them and the columns CUSTOMER.EMAIL and PHONE; *BIKE-12* on Bike.purchase_date. GDPR-3 pinned to the project *Learn: F Canvas*. | F3 labels and pins; F4 a live canvas with whole and context cards |
| 2 | **A live canvas** *GDPR-3* in *Learn: F Canvas*: Customer and CUSTOMER as context cards with their two labeled rows bold, the two mappings lit. | F4 |
| 3 | **Notes.** On Rental's card, pinned and Open: «Ask Finance: does a cancelled rental still count in revenue?» (Alex). A free note, Resolved: «Station names checked with the operations team.» (Sam). | F2 open and resolved, pinned and free |
| 4 | **Frames** on *Topic: Frames*: a concept frame *Fleet* (Bike, Bike Model); a source-system frame *BOOKING* (CUSTOMER, RENTAL) holding BIKE from FLEET on purpose, so it shows «Doesn't belong here»; a free area *Later* (grey) collapsed into a block around Weather and DAILY_WEATHER, its lines bundled. | F1 the three kinds, a flagged table, a collapsed frame (D-F3) |
| 5 | **Names:** *Topic: Names on a canvas* shows entity and attribute aliases (Rider, Dock, Ride time (min)); Rental's card is an exception showing names. | F7 |
| 6 | **The page outline** on *Topic: Page outline*: A4, Landscape, 7 pt, the cards inside page 1. | F9 |
| 7 | **Nine canvases** in a new project *Learn: F Canvas* (between E and G), one per term topic (the live canvas is F4's). One row unless a line would cross a card. | one canvas per term topic (D-F4) |

**Deliberate gaps added** (each named on its topic): BIKE inside the BOOKING frame («Doesn't belong here»); the open note on
Rental. [CC: list every gap and count that changes]

**Help 1–4a and slice 54 stay true; texts that change** [CC: list them all]: «Projects and canvases» (seven projects, Learn:
F's nine canvases); every `soon:` of chapter F («Frames», «Focus and the layers» in E6's related topics, …) becomes a link; the
portfolio's Help line (D-F6).

---

### F1 Frames (`f_frames`, term)

**Lead.** A frame groups cards on a canvas. It can stand for a concept, a source system, or nothing but this canvas's layout.

**The problem.** A canvas with forty cards is read as forty boxes. Grouped by concept or by source system, it reads as a few
areas with a name each, and a card that sits in the wrong area stands out at once.

> **Rule of thumb.** Frame by concept on logical canvases, by source system on source canvases; use a free area only for "later"
> or "open".

**How to do it in InfoMapper.**
1. Press the Frame tool (A) and drag on the canvas.
2. In the frame's panel, give it a `Name` and choose what it `Stands for`: `Free area`, `Concept` or `Source system`, then the
   concept or the system (a free area gets a `Colour`).
3. Drag cards into it. `In this frame` lists them with their counts («{m} of {n} attributes mapped.»).
4. `Doesn't belong here` lists cards that do not match: an entity of another concept (`Move to {concept}`), a table of another
   system.
5. `Collapse frame` turns it into one block with its lines bundled; `Expand frame`, `Zoom to frame`, `Fit frame to its content`.
   `Delete frame` keeps the cards on the canvas.

**In the example.**
1. **Open the example on this topic.** → *Topic: Frames*, the frame BOOKING selected.
2. **Read `Stands for`.** → `Source system`, BOOKING: «Mirrors a source system. Tables from other systems are flagged.»
3. **Read `Doesn't belong here`.** → BIKE, «system FLEET»: it was dropped in the wrong frame.
4. **Click the frame Fleet.** → `Concept` Fleet: Bike and Bike Model, «{m} of {n} attributes mapped.» [CC: the numbers]
5. **Click the block Later.** → A collapsed free area; its lines to the other cards are bundled. `Expand frame` opens it in your
   window only.

**Open in example:** *Topic: Frames*, BOOKING.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| An entity of another concept is dropped into a concept frame | Asks whether to move it to the frame's concept [CC: the question's words] |
| A table of another system is in a source-system frame | Listed under `Doesn't belong here` |
| A frame is drawn, resized or fitted | Notes are never moved or claimed (D-20) |
| A frame is deleted | Its cards stay on the canvas |
| A reviewer or reader collapses a frame | In their own tab only, nothing saved |
| A frame inside a frame | Not possible (D-23) |

**Common mistakes.**
- **A free area named after a concept.** It says nothing about the model; choose `Concept` and the frame checks its cards.
- **Collapsing to hide a problem.** The block still counts its type problems and drafts; read its panel.
- **Moving an entity by dragging it into a frame.** The frame asks first; the concept is the model's, the frame only mirrors it.

**Related topics.** Concepts and colours · Source systems and tables · Notes · Focus and the layers.

---

### F2 Notes (`f_notes`, term)

**Lead.** A note on a canvas is a sticky note for the people working on it: a question, an observation, a to-do. It belongs to
the canvas, not to the model.

**The problem.** Questions raised in a workshop get lost in e-mails. Written on the canvas, next to the card they are about,
they are seen by the next person who opens it, and they can be ticked off when answered.

> **Rule of thumb.** A note for a question about the layout or the work; a model note (on a column or a mapping) for what the
> model must remember.

**How to do it in InfoMapper.**
1. Press the Note tool (N) and click on the canvas (a free note), a card or a frame's name (a pinned note). Write; Ctrl+Enter or
   a click outside saves it. An empty note disappears.
2. In its panel: `Text`, `Status` `Open` / `Resolved`, `Colour`, and `Attached to` with `Unpin` or `Pin to`.
3. The ✓ on the note marks it resolved (↺ reopens).
4. With nothing selected, the canvas's panel lists «Notes on this canvas»; «Show resolved notes on the canvas» hides or shows
   the resolved ones, for you only.
5. The project home lists «Open notes» of all its canvases.

**In the example.**
1. **Open the example on this topic.** → *Topic: Notes*, the note on Rental selected.
2. **Read the note.** → «on Rental», «Ask Finance: does a cancelled rental still count in revenue?», Open, «Created 8 Dec 2026
   by Alex …». [CC: the date's form]
3. **Drag Rental's card.** → You cannot here, but the dashed tether shows the note follows its card. [CC: reword for readers]
4. **Click the green note.** → A free note, Resolved, by Sam.
5. **Click empty canvas.** → «Notes on this canvas»: one open; untick «Show resolved notes on the canvas»: Sam's note goes.

**Open in example:** *Topic: Notes*, the note on Rental.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A new note stays empty | It disappears, no undo step (D-21) |
| A free note is dropped in a frame | It joins the frame |
| A note's card or frame leaves the canvas | The note stays as a free note at its place |
| Duplicate layout | Copies no notes |
| Who writes | Anyone who may write notes edits any note; its panel names who wrote it |
| Readers | See notes read-only |

**Common mistakes.**
- **A decision kept in a note.** Notes are not in a baseline or a document; write the decision into the model (a definition, a
  mapping's rule).
- **Notes never resolved.** The project home's «Open notes» grows into noise; resolve what is answered.
- **A canvas note for a column's quirk.** Use the column's own note (Notes on tables and columns): it follows the column
  everywhere.

**Related topics.** Notes on tables and columns · Notes on a mapping · Frames · Labels and pins.

---

### F3 Labels and pins (`f_labels`, term)

**Lead.** A working label marks model items for a ticket or a change request: GDPR-3, CR-23. It is kept apart from the model,
and a project can pin the labels it works on.

**The problem.** "Which attributes did the GDPR change touch?" is asked months later. A label put on every item the ticket
touched answers it in one click, without changing the model's own structure.

> **Rule of thumb.** One label per ticket; put it on the most precise item: the attribute, the mapping, the column.

**How to do it in InfoMapper.**
1. In an entity's, attribute's, mapping's, table's or column's panel, `Labels`: type a name, pick it or «Create “{name}”».
2. A chip's name opens the label; its × takes it off this item.
3. The label's panel: «Marks {counts}.», the items by kind as links, `Open as live canvas`, `Delete label` (the model is
   untouched).
4. On the project home, «Labels in this project»: the star pins a label to the project («Pinned to this project»).

**In the example.**
1. **Open the example on this topic.** → *Topic: Labels*, Customer.email selected.
2. **Read `Labels`.** → GDPR-3.
3. **Click GDPR-3.** → «Working label», «Marks 2 attributes, 2 mappings, 2 columns.» [CC: the counts and their order]
4. **Click Bike.purchase_date.** → BIKE-12.
5. **Open the project's home.** → «Labels in this project»: GDPR-3 pinned, BIKE-12 after it. [CC: where the example's home is]

**Open in example:** *Topic: Labels*, Customer.email.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A label's name exists | Picked, not created again; names are unique |
| A label is deleted | Taken off every item; «Deleted the label {name}.» with Undo; a live canvas becomes a normal canvas |
| Pin or unpin on a project | One undo step |
| A baseline or a document | Labels are not in them |

**Common mistakes.**
- **Labels as a classification.** Personal data and business keys are classifications (chapter B); labels are for work in
  progress.
- **Labelling the entity for a change of one attribute.** The live canvas then shows the whole card as changed.
- **Never deleting finished labels.** Pin the current ones; delete a label when its ticket is closed and nobody will ask again.

**Related topics.** Live canvases and the working context · Classifications · Notes.

---

### F4 Live canvases and the working context (`f_live`, term)

**Lead.** A live canvas follows a label: what you label appears on it, what you unlabel disappears. The working context labels
everything you change while it is on.

**The problem.** A change request touches a few attributes in five entities and two source tables. Drawing a canvas for it by
hand goes stale the day after. A live canvas is drawn from the label, and the working context makes sure nothing changed for the
ticket is forgotten.

> **Rule of thumb.** Switch the working context on before you start a ticket; open its live canvas to review it.

**How to do it in InfoMapper.**
1. In the label's panel (or on the project home), `Open as live canvas`: «Live canvas for {name}. It follows the label …».
2. Read it: fully labeled items whole; others as context cards (dashed outline, light header, «context only») with their
   labeled rows bold; unlabeled mappings faded.
3. The view-state bar starts with «Live: {name}», without ×: «This canvas follows the label».
4. Owners, Admins and Modelers: `Working context` in the top bar, choose the label. «Working on {label}: everything you create or
   change in the model gets this label. Layout changes don't.»
5. Switch it off when the ticket is done: «Working context switched off.»

**In the example.**
1. **Open the example on this topic.** → The live canvas *GDPR-3*.
2. **Read the chip.** → «Live: GDPR-3».
3. **Read Customer's card.** → «context only», dashed: email and phone bold, the other rows hidden by the `Labeled` filter.
   [CC: check]
4. **Read CUSTOMER's card.** → The same for EMAIL and PHONE; the two mapping lines lit.
5. **Look for Working context.** → Not there: the example's readers cannot change the model.

**Open in example:** the live canvas *GDPR-3*.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The working context is on | Every model change gets the label in the same undo step; layout changes do not |
| Not labeled by the context | Deletions, source tables, columns, concepts, imports; undo and redo |
| The context's label is deleted | The context switches off with a toast |
| On a live canvas | The `Labeled` filter is not counted as filtered and «Show all» keeps it |
| Who has the switch | Owners, Admins and Modelers; per person and workspace, in the browser |

**Common mistakes.**
- **Forgetting the context on.** The next ticket's changes get the old label; the top bar says which label is on.
- **Expecting an import to be labeled.** It never is; label the columns by hand.
- **Arranging a live canvas as a working canvas.** It is drawn from the label; arrange its cards, but add items by labelling them.

**Related topics.** Labels and pins · Focus and the layers · Re-import and changes to resolve.

---

### F5 Focus and the layers (`f_focus`, term)

**Lead.** The layers choose which lines a canvas shows; Focus fades everything not connected to what you select. Both change
the view, never the model.

**The problem.** A canvas with every relationship and every mapping drawn is a web. To talk about how sources feed the model,
the relationships are in the way; to talk about the model's structure, the mappings are. And "what does this touch?" needs the
rest out of sight for a moment.

> **Rule of thumb.** Pick the layer for the conversation; Focus for one question; `Show all` before you leave.

**How to do it in InfoMapper.**
1. In the canvas toolbar, `All`, `Maps` or `Rels`: everything, mappings only, relationships only. Editors save it with the canvas;
   reviewers and readers switch it in their browser.
2. The tab menu's «Relationship lines»: «Between entities», «Between source tables» hide a kind of line on this canvas.
3. Select a card, a row, a line or a requirement and press `Focus`: what is not connected fades.
4. The view-state bar names everything that hides or fades: each chip has its ×; `Show all` removes them.
5. On a narrow canvas Focus and the switches move into `More`.

**In the example.**
1. **Open the example on this topic.** → *Topic: Focus and the layers*, Rental.start_station_id selected.
2. **Press `Maps`.** → Only the mapping lines from RENTAL; the chip «Mappings only».
3. **Press `Rels`.** → Only the relationships between Rental, Station, Bike and Customer.
4. **Press `All`, then `Focus`.** → Station and RENTAL.START_STATION_ID stay; Bike and Customer fade; the chip «Focus».
5. **Press `Show all`.** → «Showing everything on this canvas.»

**Open in example:** *Topic: Focus and the layers*, Rental.start_station_id.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| Focus | Momentary: off after a reload or another canvas, outside undo |
| Focus and the Changes view | Exclude each other |
| The layer | Saved per canvas for editors; in the browser for reviewers and readers |
| A hidden line kind | A chip in every layer; reviewers' and readers' × shows it in their browser |
| `Show all` | Turns off Focus, the Changes view, the layer, filters, collapsed cards and frames, hidden notes, the tool; one undo step for what is saved |

**Common mistakes.**
- **"A mapping is missing."** The layer is `Rels`; read the chips.
- **Leaving Focus on.** New cards appear faded; press `Show all`.
- **Hiding lines to tidy a canvas for good.** Use a second canvas; hidden kinds are easy to forget.

**Related topics.** Focus on a requirement · The Changes view · Show on canvas and model checks.

---

### F6 The Changes view (`f_changes`, term)

**Lead.** The Changes view fades everything the open source changes do not touch, so a re-import's consequences show on the
canvas.

**The problem.** After a re-import the system's panel lists changes to resolve, but the modeller thinks in cards: which entities
and mappings are affected? The Changes view answers on the canvas.

> **Rule of thumb.** Open the Changes view after every re-import, before you resolve anything.

**How to do it in InfoMapper.**
1. In the canvas toolbar, `Changes` («Show only what source changes touch»).
2. The bar: «Which changes»: «All open changes» or one import; the counts «{t} tables, {m} mappings, {a} attributes», or «Nothing
   on record».
3. Click a lit table to open it and its changes on the system's panel.
4. `Close` (or the chip's ×, or `Show all`) ends it. Turning Focus on ends it too.

**In the example.**
1. **Open the example on this topic.** → *Topic: Changes view*. [CC: can a place turn the view on]
2. **Press `Changes`.** → «All open changes»: CUSTOMER, STATION and BIKE lit with what they feed. [CC: the counts]
3. **Choose BOOKING's re-import of 9 December.** → Only CUSTOMER and STATION: CREATED_BY left the source, CAPACITY is new.
4. **Choose FLEET's re-import.** → BIKE: SERIAL_NO's business key changed. PURCHASED's retirement is resolved, so it is not lit.
   [CC: check]
5. **Press `Focus`.** → The Changes view ends: they exclude each other.

**Open in example:** *Topic: Changes view*.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The view is on | Momentary, like Focus: off after a reload or another canvas, outside undo |
| A resolved change | Not lit under «All open changes» [CC: and under its import] |
| Nothing on this canvas is touched | «Nothing on record» |
| The view's chip | «Changes: {which}» |

**Common mistakes.**
- **Resolving from the list without looking.** A changed column may feed a requirement; look at the lit mappings first.
- **Reading a faded card as unchanged forever.** The view shows open changes only.

**Related topics.** Re-import and changes to resolve · Missing, back, retired and not needed · Focus and the layers.

---

### F7 Names or aliases on a canvas (`f_names`, term)

**Lead.** A canvas shows entities' and attributes' names or their aliases, each set separately, with exceptions per card.

**The problem.** The same model is reviewed with the business, who say "Rider", and with developers, who say "Customer". Two
canvases with the same cards can each speak its audience's language without renaming anything.

> **Rule of thumb.** Names on working canvases; aliases on canvases you show to the business.

**How to do it in InfoMapper.**
1. `Names ▾` in the canvas toolbar: «Entity aliases», «Attribute aliases».
2. Ticked shows aliases; a card without an alias shows its name. A mark between means a card has an exception.
3. A card's header menu makes it an exception in either dimension; its header (or its rows) is tinted.
4. Clicking a check box clears the exceptions of that dimension: one undo step, and undo brings them back.
5. Only editors change it: «Only editors change what this canvas shows».

**In the example.**
1. **Open the example on this topic.** → *Topic: Names on a canvas*, Customer selected.
2. **Read the cards.** → Rider, Dock; Rental's row «Ride time (min)».
3. **Open `Names ▾`.** → «Entity aliases» ticked, «Attribute aliases» between: Rental is an exception. [CC: check the states]
4. **Read Rental's card.** → Its rows tinted: names, duration_min.
5. **Read Customer's panel.** → The name stays Customer; `Alias` Rider. Outside the canvas the name is shown.

**Open in example:** *Topic: Names on a canvas*, Customer.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| No alias | The name is shown |
| A check box is clicked | Sets the canvas's mode and clears that dimension's exceptions; one undo step |
| Table and requirement cards | Unchanged |
| Everything outside the canvas | Shows the name; the object browser's search finds aliases too |

**Common mistakes.**
- **Aliases as a second naming convention.** The name is primary; an alias is free text for one audience.
- **Exceptions everywhere.** Then make a second canvas.

**Related topics.** Aliases · Projects and canvases · IE and UML notation.

---

### F8 IE and UML notation (`f_notation`, term)

**Lead.** Relationships are drawn in crow's foot (Information Engineering) or as UML multiplicities, as in Enterprise Architect.

**The problem.** Database people read crow's feet; people from UML tools read "0..1" and "1..*". The same relationship drawn in
the reader's notation needs no explanation.

> **Rule of thumb.** Pick the notation of the people you review with.

**How to do it in InfoMapper.**
1. `IE` / `UML` in the canvas toolbar (in `More` on a narrow canvas).
2. The setting is one for every canvas (D-22). [CC: per person or per workspace]
3. A relationship's cardinality is the model's; the notation only draws it.
4. InfoDocumenter's figures take the document's own notation.

**In the example.**
1. **Open the example on this topic.** → *Topic: Notation*, the relationship Customer – Rental selected.
2. **Read the line.** → `IE`: one Customer, zero or many Rentals.
3. **Press `UML`.** → «1» and «0..*».
4. **Read Customer's loop.** → «referred by»: «0..1» at one end. [CC: the marks]
5. **Press `IE` again.**

**Open in example:** *Topic: Notation*, Customer – Rental.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The switch | Changes every canvas; not an undo step |
| Source relationships | No cardinality marks in either notation (D-62) |
| A document | Its own notation, set in its style |

**Common mistakes.**
- **Changing cardinality to fix how a line looks.** The notation draws the same cardinality differently.

**Related topics.** Relationships and cardinality · Relationship roles · Figures (chapter H).

---

### F9 The page outline (`f_outline`, term)

**Lead.** A canvas can show the outline of printed pages, so a figure in a document fits a page with readable names.

**The problem.** A canvas drawn freely prints at 4 pt on A4. Laying it out against the page from the start keeps the document's
figure readable without a second drawing.

> **Rule of thumb.** Turn the outline on for every canvas that goes into a document.

**How to do it in InfoMapper.**
1. A canvas tab's menu, «Canvas look» → «Page outline for documentation»: `A4` or `A3` (with InfoDocumenter on).
2. `Portrait` or `Landscape`, and «Smallest names» 6, 7 or 8 pt.
3. «Keep the cards inside page 1 and this canvas prints whole, with attribute names at least {n} pt.»
4. It is part of the canvas's look: saved, not an undo step.

**In the example.**
1. **Open the example on this topic.** → *Topic: Page outline*.
2. **Read the outline.** → One A4 page in landscape behind the cards.
3. **Zoom out.** → The pages after page 1 stay empty: the canvas prints whole. [CC: how further pages show]
4. **Look for the tab menu.** → Not there for readers: the outline was set by an editor.

**Open in example:** *Topic: Page outline*.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| InfoDocumenter is off | The control is not shown |
| The outline | Drawn behind the frames; notes are not counted |
| Use this look on all canvases | Copies it [CC: check] |

**Common mistakes.**
- **Cards over the page's edge.** The figure is cut or shrunk below the smallest size.
- **The outline as a frame.** It holds nothing; frames still group.

**Related topics.** Figures (chapter H) · Frames · Projects and canvases.

---

## Decisions for Łukasz

| # | Question | Claude's recommendation |
| --- | --- | --- |
| D-F1 | The story: labels GDPR-3 (on Customer's email and phone, their mappings and columns; pinned to the project) and BIKE-12; a live canvas GDPR-3; an open pinned note on Rental and a resolved free note; three frames (concept Fleet, source system BOOKING with BIKE in it, a collapsed free area); a canvas with aliases and an exception; a canvas with the page outline; all dated before the sign-off. | Yes: every element of the working layer, and each visible to a reader. |
| D-F2 | The topic «The page outline and a canvas in a new window» becomes **«The page outline»**: a canvas in a new window is not built. Its topic comes with the slice that builds it (help goes with development). | Yes. |
| D-F3 | BIKE inside the BOOKING frame on purpose, so `Doesn't belong here` shows; named on Frames' page as a deliberate gap. | Yes. |
| D-F4 | Nine canvases in a new project *Learn: F Canvas* between E and G; F4's canvas is the live canvas GDPR-3. | Yes. |
| D-F5 | New "?": a frame's `Stands for` (Frames), a note's `Attached to` (Notes), an element's `Labels` (Labels and pins). | Yes, three. [CC: check each label can carry one] |
| D-F6 | The portfolio: Help «chapters A to E, G and I» → «chapters A to G and I»; the Designed line names H, J, K and L. | Yes (D-104). |
