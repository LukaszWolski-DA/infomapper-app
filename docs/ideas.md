# Ideas

Ideas that came up while building a slice and are not part of its PRD (AD-25). Each one needs a decision before it
is built.

## Settings: keep the typed value on a stale-version conflict (slice 0, step 5b): done in slice 13

Today, when a save is refused because someone else changed the record meanwhile ("Someone changed this meanwhile.
Reload to see the latest version."), the field goes back to the last value this page saved, and the typed value is
lost. Better: keep the user's typed value in the field and show the current server value next to it, so the user can
choose which to keep (or copy parts of theirs) instead of retyping.

## Panels: one behaviour for a refused save in every field (slice 9, step 1, F6): done in slice 13

After a refused save most panel fields keep the refused text (the field is keyed by its stored value, which did not
change); the requirement panel shows the stored values again (its reset counter) and the workspace settings go back to
the last saved value. One behaviour for every field would be clearer: either all go back, or all keep the typed text
with the stored value beside it (the idea above). Łukasz kept today's behaviour in slice 9 (29 October 2026).

## Canvas actions on a row's save chain (slice 9, after step 2): done in slice 10a

The canvas's writes on a model row, and the panels' other writes on rows their fields save, run through `saveRow` or
`saveRows`, and actions whose rows only the server knows feed `rowSaves.answer` (`docs/prd/slice-10a-acceptance.md`).
What is still off the chain is in `docs/known-limitations.md` ("Writes still off the save chain (slice 10a)").

## The plan after slice 10a (Łukasz, 30 October 2026)

- **10b: relationships between source tables as lines on the canvas**, reusing the loop for a table that refers to
  itself. **Done in slice 10b** (D-62).
- **10c: copying an attribute to another entity.** **Done in slice 10c** (D-63), as copy and paste of one attribute at
  a time, not tied to a relationship; the copy follows its original's type and Personal data. A data model and local
  file format change (format 10), with backups of Łukasz's KB model.
- **11: an alias for entities and attributes.** **Done in slice 11** (D-64): an alias field in the entity and
  attribute panels; each canvas shows names or aliases in two dimensions, with exceptions per card; the search finds
  aliases. A data model and local file format change (format 11), with a backup of Łukasz's KB model.
- **12: the home pages,** split in two (slice 12a's PRD):
  - **12a: undo and redo on the home pages, and deleting a project.** **Done in slice 12a** (D-65): the canvas pages'
    Undo and Redo on both home pages, on the same history; pins are undo steps; "Delete this project" at the end of a
    project's home, with a preview of the canvases it takes, one undo step. No data model change.
  - **12b: the canvas tiles' thumbnails.** **Done in slice 12b** (D-29, AD-32): a sketch of each canvas's layout on
    its tile, drawn from a route through an external `<use>` with the page's colours; the frame count; each project's
    first canvas on the workspace home. No data model change.
- **13: done in slice 13** (D-66): a field keeps its draft across fresh pages and after any refusal, with the conflict
  line ("Use this", "Keep mine"), "Not saved", Escape, a closed panel's draft for the page, read-only drafts after a
  permission or the archive; choice fields show the newest stored value. No data model change. The plan after it is
  below ("The plan after slice 13").
- **13: one behaviour for a refused save in every field** (F6, above), with the typed value kept on a conflict (the
  first entry). Also keep text typed into a field while its save is on its way: the save's answer replaces the field
  (keyed by its stored value) and the typed text and focus are lost (`docs/known-limitations.md`, slice 10c).

## The plan after slice 13 (Łukasz, 1 November 2026)

- **14a: done in slice 14a** (D-66): notes and frames on slice 13's rule through the canvas's queue; a note's draft with
  its "Not saved" mark on the canvas, shown in the panels' lists; no data model change. Next: 14b. The plan was:
  saving notes and frames by slice 13's rule: their canvas queue (`useNotes`, `useFrames`, the note on
  the canvas in `NoteLayer`) keeps a refused draft with the conflict line instead of rolling it back; AD-24's rules for
  the canvas, with canvas commit counts and measurements (below, "Notes and frames on slice 13's rule").
- **14b: done in slice 14b** (D-66): the canvas's row on one chain (look, look on all canvases, names switch, rename,
  delete, the live canvas's writes), the rename's line inside the tab, the change-to-resolve actions holding their
  change's tables, the browser's warning before a page with unsaved text is left; no data model change. The plan was:
  a canvas's name in its tab, the change-to-resolve actions, and the canvas's look (`docs/known-limitations.md`,
  "Writes still off the save chain"); a warning when leaving a page with a draft not saved (`beforeunload`).
- **InfoCube, iteration 1** (`docs/prd/slice-15-infocube.md`): **15a done** (the module boundary, facts and dimensions,
  the licence and the switch; AD-33 to AD-35, D-67), **15b done** (grain, measures, SCD type, role-playing dimensions;
  D-68), **15c done** (dimensional mappings and "fed" coverage, "Create dimension from this…"; AD-36, D-69), **15d done**
  (requirements on facts and dimensions, "Fed from concepts", the bus matrix; D-70): **InfoCube iteration 1 is done.**
- **InfoMapper's canvas and menus: done in slice 16** (D-71). Then slices 17 (modelling ergonomics, D-72), 18
  (derivations, D-73) and 19 (InfoCube types, D-74), from the InfoCube backlog (`docs/prd/slice-15-infocube.md`,
  section 9) and Łukasz's testing.
- **Chore CI e2e: done** (6 November 2026): the full e2e run and the single-file check in GitHub Actions, seven parts
  side by side in about 12 minutes (`.github/workflows/e2e.yml`, `docs/prd/chore-ci-e2e-acceptance.md`); the local run
  is the fallback.
  Left for later: Playwright's own container image pinned to 1.63.0 (dependencies preinstalled) instead of
  `playwright install --with-deps`, whose Ubuntu mirror once took about 9.5 minutes in one job per run
  (`docs/known-limitations.md`); validate it with S6A-10's text drawing.
- **Chore e2e eight parts** (9 November 2026): eight parts, cut in folder order by the median folder times of five full
  runs; a new slice joins the last part, recut by the rule in CLAUDE.md. Left for later:
  - **A script for the cuts:** read the `part-<n>` artifacts of the last full runs (`gh run download`, each part's
    `e2e-memory-ci-part<n>.tests.jsonl`), sum each folder's test times, take the median per folder and print the best
    in-order cuts for the current part count (the lowest longest part), with each part's expected time.
  - **Why slice-00 to slice-02a cost about twice as much per test** as later folders (about 8 to 11 s against 4 to 5 s
    on the runner): the older helpers, sign-in per test, slice 17's concept picker in slice 1b's create helpers, or
    waits that later slices no longer need.
- **The model validator: done in slice 20** (D-75; below, "A model validator").
- **The database slice last** (AD-31).

## A field's draft: what comes later (slice 13, PRD section 9)

- **A warning when leaving a page with a draft not saved** (`beforeunload`): done in slice 14b for a reload, a closed
  tab and another site.
- **A warning on navigation inside the app** (slice 14b, O6's alternative): a link, the breadcrumbs, the project
  switcher, Back and Forward with a draft on the page ask first, with the app's own dialog (Next.js has no hook for
  it; the links and the history watcher would ask `leave-guard.ts`'s `asksToStay`). Not built: the browser's own
  warning only (O6).
- **Back right after a save keeps Forward** (slice 14b, `docs/known-limitations.md`): Back in the 50 to 150 ms after a
  save's answer reaches the page, before its page commits, loses the entry Forward led to. A fix would hold Back (the
  breadcrumbs row's button and Alt+←) until the router's pending action has committed, or report it to Next.js; the
  browser's own Back button cannot be held.
- **A field-level merge** of two texts, showing the differences, beyond "Use this" and "Keep mine".
- **Drafts kept across a reload,** in the browser's storage (slice 13 keeps them in the page's memory only, answer 7).
- **The import wizard's progress across a reload** (slice 14b, step 1 answer 5): a reload or a closed tab in the middle
  of the wizard loses the file, the choices and the review, and slice 14b's warning on leaving does not cover the wizard
  (it is not a field that saves a row). Either the wizard joins the warning while it has a file, or its state is kept for
  the tab.
- **The concept's rename in the tree with slice 13's line** (slice 14b, step 1 answer 8, decided in step 3): since
  slice 13 (F13) a refused name stays in the tree's field to try again or cancel, without the line. The tab's compact
  line (one row after the field) does not fit the left panel's narrow field ("Changed meanwhile to: …" with two buttons
  is wider than the panel); the tree would need the panels' line under the field and `NameInput` moved to `useDraft`
  for renames only (it also creates concepts), with its own specs. Worth doing with the next change to the tree.
- **One text for an empty required name** (slice 14b, step 1 answer 7): canvases, settings and requirements say "Enter a
  name.", a project says "A project needs a name." (D-59). One text everywhere would be a one-line change in
  `src/domain/commands/project.ts` and D-59's wording, with slice 9's specs.

## Aliases: what comes later (slice 11, PRD section 9)

- **Aliases for concepts, frames,** source tables or columns. Not wanted for sources (P9: a source is what it is).
- **Several aliases per object** (by language or audience), with a choice of which to show.
- **A reviewer's own local choice** of names or aliases, as the layer mode works for reviewers and readers today (they
  switch it in their browser only); in slice 11 they see the canvas as saved (F6).
- **Showing an alias outside the canvas** (breadcrumbs, panel titles), as a user setting.
- **Marking a shown name** that stands in for a missing alias.
- **Exceptions per attribute row** rather than per card.
- **Advanced search and grouping** belong to a later, separate tool, outside InfoMapper's scope for now.

## The layer switch at 30 % (slice 11, step 5)

Measure the layer switch at 30 % on slice-10c and earlier: slice 11's sitting found about 650 ms to the screen (240 ms
on the main thread), not touched by slice 11.

## A model validator (slice 10c, PRD section 9): done in slice 20

**Done in slice 20** (D-75): the model checks on the project home, the canvas and the panels, with InfoCube's facts and
feeds. Left out: a foreign key flag without a copy (below, "Model checks: what comes later").

**A model validator (slice 10c, PRD section 9).** Copies of attributes are not tied to relationships (slice 10c), so a
check across the model would report what does not fit:
- a copy of a primary key in an entity with no relationship to the original's entity;
- a relationship with no copied key on its "many" side;
- a copy whose original is deleted ("reference lost");
- a foreign key flag without a copy;
- keys copied in the wrong direction (from the "many" side to the "one" side);
- duplicate attribute names within an entity (adding and pasting allow them; 2 of 258 in Łukasz's KB on 8 November
  2026, slice 17 step 2).

The results as a list in a panel, each linking to the place; later a mark on the card rows (an element guard and a
measurement). The validator reads only; it changes nothing.

## Copies of attributes: what comes later (slice 10c, PRD section 9)

- **A mark on the card row** of a copy whose original was deleted, with the validator (above).
- **Copying several attributes at once** (a whole composite key), and Ctrl+C / Ctrl+V on a selected attribute row.
- **Pasting into another workspace.**
- **Copying with mappings,** as an option.

## The e2e answer delay for slice 10a's cases (slice 10c, step 4)

Use the e2e answer delay (slice 10c) to make the four slice 10a cases guarded by review only (delete from model, delete
a source table, delete a working label, archive) fail without the save chain. `holdAnswer` (`e2e/slice-10c/helpers.ts`)
holds a server action's answer back in the browser while the server has written it, so a second save is started before
the first one's answer arrives.

## Role names per relationship end (slice 10a, PRD section 9)

A name for each end of a relationship ("parent", "child"; "manager", "report"), shown in the panel's sentences and,
perhaps, beside the end marks. Most useful on a self-relationship, whose two ends name the same entity. A data model
change (two columns on `relationship`).

## A mark for self-relationships on a collapsed frame's block (slice 10a, PRD section 9)

A member's loop is a line inside one frame, so a collapsed frame shows nothing of it (D-61). A small mark on the
block's row of that entity, or a count, would tell that the entity relates to itself.

## The relate button opens the details panel (slice 10a, F13)

"Relate to itself" opens a hidden details panel, as it leads to the panel's fields (D-54). The relate button keeps the
panel as it is; doing the same there would make the two consistent.

## Mapping by drag: from the attribute side too (slice 1b, step 2)

The prototype also starts a mapping drag from an attribute row and drops it on a column row. The slice 1b PRD asks
only for a column dragged onto an attribute or an entity's header, so this is not built. (Auto-scroll near the canvas
edge, mentioned here before, was built in step 2 at Łukasz's request.)

**Slice 15c** (X1, Łukasz, 5 November 2026): InfoCube's dimensional mappings start a drag from an entity's row (logical
or dimensional), but a logical row dropped onto a source column stays out of 15c: it is InfoMapper's behaviour, not
InfoCube's. When it is built, it reuses 15c's row drag (the canvas extension's `rowDrag` and `drop`, `RowDrag` in `src/canvas/context.ts`) and the veil that dims what cannot take the drop.

**Done in slice 21** (D-76): a logical row dropped onto a source column maps them as the column dropped onto the row does
(D-48's choice included), InfoCube on or off; InfoMapper's drag is composed with the module's in the canvas host.

## Feeding sources: drag from the panel onto the canvas (slice 1b, step 5)

In the prototype, a feeding source (or fed entity) in the right panel can also be dragged onto the canvas and lands
where it is dropped. The slice 1b PRD asks for a click (placed beside the card) and “Add the N missing”, so dragging
from the right panel is not built; the left panel's drag onto the canvas works as before.

## “Undo” in more toasts (slice 1b, step 5)

The prototype offers “Undo” in almost every toast after a change (a new mapping, a relationship, cards placed beside
a card). The slice 1b PRD asks for it on destructive actions only (deletes, remove from canvas), so that is what is
built; Ctrl+Z and the top bar's Undo work for every change.

## Undo and redo on the project and workspace home pages (slice 1b, acceptance): done in slice 12a

**Done in slice 12a** (D-65): both home pages have the canvas pages' buttons and keys, on the same history.

Undo and redo (the top bar's buttons and Ctrl+Z, Ctrl+Shift+Z) are only on canvas pages (assumption 8 in the slice 1b
acceptance). Changes made on the project and workspace home pages (projects, canvases) are in the undo history too,
but can only be undone from a canvas. Better: the same buttons and keys on those home pages as well.

## Entity tool on a collapsed block (slice 2c, step 4)

The Entity tool creates the new entity exactly where clicked, also on a collapsed frame's block, and the new card does
not join that frame (as in the prototype; Łukasz's decision (i) in step 4). Better: the Entity tool on a collapsed
block files the new entity into the frame like a drop, and takes the concept of a concept frame.

## Labels on requirements (after slice 2c; moved to requirements step 2 in slice 4a)

Labels on requirements: `label_link` gets a `requirement_id` target (a new migration, with the “exactly one target”
check extended to it), and the requirement panel gets a Labels field. D-33 keeps labels and requirements separate today.
Slice 4a builds requirements without labels (PRD item 14); this belongs to requirements step 2, together with D-33's
promotion of a label to a requirement.

## Editing an agreed requirement sends it back to Draft (slice 4a)

As D-51 does for mappings (an approved mapping whose inputs, kind or rule change goes back to review), a change to an
Agreed requirement's content (kind, name, description, expression, severity) could send it back to Draft and clear the
agreement. Slice 4a leaves an Agreed requirement Agreed when edited (PRD item 13, `known-limitations.md`); a candidate for
requirements step 2.

## Notes in the Overview miniature (slice 3a, step 4)

The prototype's miniature (`renderMini`) draws the notes as small rectangles in their paper colour; the Overview in
the bottom-right corner shows none (slice 3a PRD, not listed; Łukasz after step 4). A candidate for slice 3b or the
minimap slice. It needs its own measurement: the miniature is drawn once per change of the cards (S1A-14), and notes
would add to what it draws and to when it draws again.

## The “Newly labeled” frame on live canvases (slice 3b, step 0)

The prototype puts cards that become required on a live canvas into a grey frame “Newly labeled” (`sys: "new"`), made
to the right of the content when missing, grown to fit and removed when empty. Slice 3b leaves it out (Łukasz's answer
to Q3: no migration for a new `frame.kind`): newly required cards land to the right of the existing content, one under
another, in no frame, and the toast lists them. A deviation from the prototype to revisit; it needs `newly_labeled` in
the CHECK on `frame.kind` (or another marker) and a rule so “Arrange into frames” does not rebuild it away.

## “Add to this canvas” on a panel without its card (slice 4a, step 3)

**Resolved in slice 4b-2** ([PRD](prd/slice-04b2-requirement-cards.md), item 16; D-34). The text below is kept as it was
written.

Since slice 4a a go-to link to an element whose card is not on the open canvas opens its panel only. The prototype's
entity and source table panels then offer “Add to this canvas” where “Remove from this canvas” would be. Slice 4a leaves
it out (not in its PRD; Łukasz after step 3); a candidate for slice 4b, which places requirement cards and can place an
element's card from its panel the same way.

## Project home: open the canvas that shows most of the requirement (slice 4a, step 4)

**Resolved in slice 4b-2** ([PRD](prd/slice-04b2-requirement-cards.md), item 23): the canvas with most of the
requirement's entities and tables, plus one for its card; the requirement is selected, so its coverage colours show.
The text below is kept as it was written.

Slice 4a opens a requirement from the project home on the project's last opened canvas, else its first (PRD item 30).
The prototype opens the canvas that shows most of the requirement's scope (its entities, tables and its card) and
lights the scope up with the lens. A candidate for slice 4b, once the lens exists (Łukasz after step 4).

## Entity-level requirements: scope, coverage and panels (slice 4a, manual acceptance)

**Resolved in slice 4b-1** ([PRD](prd/slice-04b1-coverage-focus.md), items 9–12; D-31 and D-34 changed): a link to an
entity is one item, covered when any of its attributes has an approved, type-correct mapping (close to option B,
without the business key); attribute panels have no “via entity”. Option C stays an idea (“Coverage by hierarchy”,
below). The text below is kept as it was written.

To decide with slice 4b. Łukasz's rule for the panels: an entity's panel shows all requirements (its own and its
attributes'); an attribute's panel shows only the attribute's own requirements, with no “via entity” rows. That changes
D-34 for attributes (today an attribute also lists its entity's requirements “via entity”, prototype `reqsFor`).

It is consistent only together with scope: today a link to an entity puts all its attributes in scope (D-31), so a
requirement's gaps would name attributes whose panels do not show that requirement. Options for scope and coverage:

- **A.** Keep D-31: a link to an entity puts all its attributes in scope; only the panels change (and stay
  inconsistent with the gaps, as above).
- **B.** A link to an entity means the entity as a whole: its attributes are not in scope, and the entity is covered
  e.g. through its business key's approved mappings (fits Data Vault 2.0 hubs).
- **C.** Coverage by kind, e.g. a business need is covered when its parts (the requirements below it) are covered.

Changing it changes D-31 and D-34 (`docs/decisions.md`, with Łukasz).

## Palette contrast to WCAG AA (slice 4b-1, step 6)

The grey text (`--im-ink-3`, 3.6:1 on white), the PII tag (4.4:1) and the BK tag (4.1:1) are below WCAG AA's 4.5:1 on a
plain card (`docs/known-limitations.md`, Text contrast). A candidate for the ergonomics slice: darker values for these
three, checked in both colour schemes, with the prototype's look kept as far as possible (Łukasz after step 6).

## Coverage by hierarchy (slice 4b-1, step 8)

A requirement with parts (“Broken down into REQ-102”) could be covered when its parts are covered, instead of (or as
well as) through its own links: e.g. a business need covered when its data requirements are. Today a requirement's
coverage counts only its own items (D-31). Option C of the entity-level idea above; changes D-31.

## “Link all attributes” in an entity panel (slice 4b-1, step 8): done in slice 17

**Done in slice 17** (D-72): “Link all attributes…” in an entity panel's Requirements section, one undo step.


Since slice 4b-1 a link to an entity is one item, not its attributes (D-31). An entity panel's Requirements section
could offer “Link all attributes” to link a requirement to each of the entity's attributes in one step (one undo step),
for requirements that need every attribute sourced.

## Requirement cards: what the prototype has besides (slice 4b-2, step 1)

Left out of slice 4b-2 on purpose (not in its PRD):
- a double-click on a requirement card, and the card menu's “Edit description…”, open the description editor;
- “Show its requirements (n)” in the attribute row and card menus;
- resizing a requirement card (230 px fixed, as the prototype).

## A top bar that fits narrow windows (slice 5a, step 2)

**Done in slice 6a**: the prototype's label steps and a “More” menu; nothing is cut off from 800 to 2,560 px (S6A-10).

Below about 1,100 px the canvas page's top bar has more tools than room. Since slice 5a the tools are cut off at
their right end (the details panel's button and the user indicator stay visible); before, the user indicator was cut
off. The prototype shortens its labels at 2,100 and 1,300 px and hides some tools at 1,000 px (`.lf`, `.ls`,
`.hide-l`, `.hide-s`, `.hide-m`). A later slice could do the same, or move the overflow into a “More” menu.

## No fresh page after “Show all” when only cards change (slice 6a, step 3)

`resetCanvasViewAction` asks for a fresh page after its write, as “Expand all” does. When only row filters and
collapsed cards change, the canvas already shows the result, and the card's own filter and collapse buttons write
without a fresh page. In S6A-09 that refresh made “Show all” with Focus and a filter about 90 ms slower to the screen
than the same changes through the controls at 30 % (22 ms in the dense view). The action could skip the refresh when no
frame changed.

## Per-row fading in the Changes view (slice 7b, step 1)

The prototype's Changes view dims the untouched rows inside a touched card (`body.im-chgmode .card.im-hit
.row:not(.im-hit)`). The app's fade layer (F4, AD-24) has holes per card, block and note, so slice 7b keeps touched cards
lit as a whole and marks the touched rows with the existing row classes. Per-row holes would add a subpath per row to
the veil; to be measured against Focus's switching before it is built (Łukasz, 25 October 2026).

## One file per table in the local adapter (slice 7a, step 4)

The local adapter (AD-29) writes the whole data file on every write; after three 20,000-column imports a card move
takes about 1 s (`docs/known-limitations.md`). With one file per table and the change events appended to a file of their
own rather than rewritten, a write would rewrite only the tables it touches: a card move would be well under 100 ms.
About a day with a full e2e run (the e2e helpers that read the data file whole move to the store). Only if large imports
are ever needed locally; the Supabase adapter writes only the changed rows anyway (Łukasz, 23 October 2026: option 1,
accepted as it is).

## Matching a file's own headers to the standard (slice 7a, PRD section 10)

The standard reads fixed column names and the prototype's aliases (`table_name`, `is_nullable`, `tags`…). A file
with other headers gets "The file has no “{header}” column. Name the columns as in the standard below." A step that
lets the modeller match the file's own headers to the standard's fields once, remembered per system, would spare
renaming them in Excel.

## The dbt, Snowflake and Databricks channels (slice 7a, PRD section 10)

The wizard shows "dbt project" ("catalog.json, later"), "Snowflake (later)" and "Databricks (later)" disabled, as the
prototype does. Each needs its catalog query or its file read into the standard, with the type names of that database
in D-01's table and their fractional seconds (as SQL Server's and PostgreSQL's queries got in slice 7a, step 5).

## Relationships between source tables as lines on the canvas (slice 7a, step 5): done in slice 10b

**Done in slice 10b** (D-62): grey lines with an arrow at the referenced table, the loop for a key to itself, dashed
when missing, in Everything and Relationships (no layer switch of its own; see the next entry).

The prototype's review promised "Shown later as a grey line between the table cards on a canvas" for a new
relationship; slice 7a left the sentence out. Lines between table cards for declared relationships, in the line layer
(AD-24 rule 3), with their own layer switch, would show the source's structure next to the mappings.

## Source relationships: a layer switch of their own (slice 10b, PRD section 9): closed, replaced in slice 16

Source relationship lines show in Everything and Relationships (D-62). A switch of their own would show them in the
Mappings layer while mapping: a key in `canvas.look` and a control above the canvas (which must not read layout during
a commit, CLAUDE.md).

**Closed as replaced** (slice 16, P4, D-71): the layer modes stay as they are, and a canvas tab's menu shows or hides
relationship lines by kind (between entities, between source tables) within the layers that show them.

## Source relationships: the key's name and its columns (slice 10b, PRD section 9)

- **The key's name on hover**, as a tooltip: an element per line (the element guard).
- **A click scrolling the table's panel** to "Relationships between source tables".
- **Lines anchored on the key's column rows** rather than on the cards.

## Source relationships: cardinality from the key (slice 10b, PRD section 9)

Many at the table with the key, one or optional by the columns' nullability. Not drawn now: the source says nothing
about uniqueness beyond the primary key.

## Source relationships at collapsed frames (slice 10b, PRD section 9)

A source line with a card in a collapsed frame is left out (D-62). A bundle of its own, with its count, would show that
the frame's tables join others.

## The Changes view lighting a missing source relationship (slice 10b, PRD section 9)

A missing relationship is not a change to resolve (`SOURCE_CHANGE_KINDS`), so the Changes view lights it only when both
of its tables are touched. Lighting it as a change of its own would need a kind or a rule in `touched.ts`.

## A change to resolve as its own history place (slice 7b, PRD section 9)

A change is a card on the system's and table's panels, not a place of its own: Back after acting on one returns to the
panel, not to the change. Making it a place (D-38) would let a link open one change directly, e.g. from a notification.

## Telling the others about new changes to resolve (slice 7b, PRD section 9)

An import's changes wait on the system's panel, counted in the tree and the status bar, for whoever opens them. A
notice to the other people of the workspace (the modellers who own the affected mappings) would bring them sooner.

## Resolving changes from the Changes view's bar (slice 7b, PRD section 9)

The Changes view only fades (P11). Acting on the lit changes from its bar, without opening the system's panel, would
shorten the way from seeing what a change touches to settling it.

## A requirement card placed by a drop shows at once (slice 7b, step 6)

A requirement dropped on empty canvas gets its card only when the page's refreshed server data arrives after the
action (`placeReqCards` adds no node of its own; `revalidatePath` brings it). Under load that gap was about 2 s
(S4B2-06 with 4× CPU throttling), and a second drop in it tries to place a second card, which the server refuses (one
card per requirement and canvas). Showing the card on the canvas at once (an optimistic node, kept or dropped when the
action answers) would close the gap (Łukasz, 26 October 2026).

## A panel-only write that does not redraw the canvas (slice 7c, answer F4)

A classification toggle, a note or any other write that changes nothing the canvas draws still commits the canvas three
times, as every write does: the page's refreshed server data reaches `ModelCanvas` whole. A write that knows it touches
only a panel (no card, row, line or mark reads what it changed) could refresh the panel's data alone and leave the
canvas's props as they were. Slice 7c measured the toggle against slice 7b's flag toggle (3 commits on both) instead.

## Rich text for all notes at once (slice 7c, answer F7)

The notes on mappings, source tables and source columns are plain text (`plainTextPair` into `note_html`/`note_text`),
while descriptions are rich text (AD-17, D-42). Moving all three notes to the rich-text editor together would keep them
alike; doing one alone would make the panels differ.

## Built-in classification names per documentation language (slice 7c, PRD section 9): done in slice 23

**Done in slice 23** (D-78): a workspace gets the built-in names and definitions in its documentation language (English,
Polish, German), chosen when it is created; a later change of the language renames nothing.

The 19 built-in classifications get English default names ("Business key", "Personal data", …). A workspace documented
in another language renames them by hand (P1). Default names per the workspace's documentation language would save it;
the codes the rules read stay the same.

## A `table_classifications` column in the source standard (slice 7c, PRD section 9)

The import reads column classifications only (P6); table classifications are set by hand. A `table_classifications`
column, read from the table's first row, would let a catalog export carry them too, with the same matching and warnings.

## Data Vault hints in the entity panel (slice 7c, P12)

The prototype's `dvSection` shows, in Data Vault 2.0 mode, an entity's hub or link name, its business key, its
satellites by source system and its unmapped attributes. Slice 7c built only the source table's Data Vault reading
(AD-08 lists both).

## Readings that use Link candidate and Satellite source (slice 7c, PRD section 9)

The prototype lists the table classifications Link candidate (`T_LNK`) and Satellite source (`T_SAT`) but its reading
never reads them; neither does the app's. A reading could, for example, ask about a Link candidate that has fewer than
two relationships, or name a Satellite source's parent hub.

## Own classifications with a code (slice 7c, PRD section 9): done in slice 23

**Done in slice 23** (D-78): an own classification may get a code when it is added, never changed, unique in the
import's comparison; the import matches it by its name or its code.

An import file names an own classification by its current name only; only built-in ones have a code that survives a
rename. An optional code on own classifications would let a team keep its files stable while renaming in the app.

## Data model slice

What slice 7c leaves for the data model review (PRD 7c section 9, amended by Łukasz's answers to steps 1 and 3):

- **Classifications on attributes:** whether attributes get classifications too; then `attribute.is_business_key` and
  `is_pii` become links and AD-28 a suggestion of the Business key classification.
- **One link pattern** for `requirement_link`, `label_link` and `classification_link`.
- **Baselines and export** with classifications (and notes).
- **Indexes** at enterprise scale.
- **F5:** moving the flags' data and seeding the 19 built-in rows in a real database (the migration
  `20261026200000_classifications.sql` is DDL only; the local adapter's format 8 did the data part).
- **F20:** `classification.origin` carries both "built in or own" and the group (`builtin`, `data_vault`, `own`); a
  restored or renamed built-in keeps it. Two columns may read better.
- **A system author for upgrades** (e.g. "InfoMapper upgrade"): the rows and change events slice 7c's upgrade wrote are
  signed by the workspace's creator (known limitation).

## Licences and activation codes for creating an organization (slice 8, PRD section 9)

Today anyone who reaches the start page may create an organization. A licence, or an activation code handed out with
one, could gate that step.

## Groups of people (slice 8, PRD section 9)

Groups within an organization (e.g. "Finance analysts"), added to a workspace at once with one role, instead of person
by person.

## Single sign-on (slice 8, PRD section 9; AD-04)

Signing in through the company's identity provider (SAML or OpenID Connect) instead of a password.

## Guests from other organizations (slice 8, PRD section 9; AD-01)

Slice 8 adds no new guests: an account from another organization added to a workspace becomes a member of this one too
(F8). A guest invited across organizations, with what they may see of their home organization, needs its own decision.

## An organization page (slice 8, PRD section 9; AD-09)

One page per organization: rename it, delete it, list its workspaces and people, transfer a workspace to another
organization (AD-09).

## Deleting a person's account (slice 8, PRD section 9)

Removing a person takes away their access but keeps the account, so their earlier work keeps their name. Deleting an
account (with what it means for their names in history, and for personal data) is a decision of its own.

## A public landing page (slice 8, PRD section 9)

A page before the start page with the company's promotional material. The start page itself has none (D-58).

## A configured base URL for the organization's link (slice 8, Łukasz's answer to step 5)

The "Organization access" box builds the organization's link from the request's host, which is right in development
only. With the database slice, the link (and any other absolute address the app sends, e.g. in invitation e-mails)
comes from a configured base URL (an environment variable in `.env.example`).

## Notes from slice 8's manual acceptance (Łukasz, 28 October 2026)

Seven notes from building a model by hand. The first three are small; the others need a decision or a data model
change first.

### Quick

- **Tab from Precision to Scale lost the focus (a bug): fixed** on `fix/panel-field-focus`. The panels' fields were
  keyed by their object's version, so the save on leaving one field mounted the next one anew; they are now keyed by
  their own value (`fieldKey`, `src/app/_panels/fields.tsx`) in the attribute, entity, mapping, requirement, frame,
  note, relationship and classification panels (`e2e/fixes/panel-field-focus.spec.ts`).
- **A second save in a panel within about a second is refused as a conflict.** Found with the fix above: after a field
  is saved, the panel shows the new version about 0.9 s after the action's response (the e2e dev server). A field
  left before that saves with the old version and gets "Someone changed this meanwhile. Reload to see the latest
  version." although nobody else changed anything (typing "2" in Scale and pressing Enter right after Tab). Before the
  fix the remount hid it by taking the focus. Options: the panel keeps the version each save returns, or the field
  waits for the refresh before it saves. **Done in slice 9** (step 2): one save per object at a time, each with the
  newest version known (`saveRow`, `src/ui/row-saves.ts`).
- **Renaming a project** (and its description). The prototype edits both on the project home (`renderHome`,
  `data-pf`); the app names a project only when it is created (`docs/inventory-prototype-vs-app.md`). The pattern is
  `renameCanvas`: a domain command with its change event, one undo step, a field on the home. **Done in slice 9**
  (step 3, D-59).
- **Typing the zoom** (e.g. 95 %) next to + and −. Not in the prototype, so a decision: the range (the canvas's minimum
  and maximum), Enter applies, Esc goes back. One `setViewport`, no re-render of `ModelCanvas` (AD-24). **Done in
  slice 9** (step 4, D-60).

### Later

- **Thumbnails on the project home's canvas tiles.** **Done in slice 12b** (D-29, AD-32), after measuring the home's
  load: the home already read every row a thumbnail needs. Later steps are in the entries of slice 12b below.
- **Copying an attribute to another entity.** **Done in slice 10c** (D-63): “Copy” and “Paste attribute”, one
  attribute at a time, not tied to a relationship; the copy follows its original's type and Personal data; mappings,
  requirement links and labels are not copied. Later steps are in the entries of slice 10c below.
- **An alias for entities and attributes.** **Done in slice 11** (D-64): the alias in the panels, the canvas's two
  check boxes with exceptions per card, the search; imports carry no alias. Later steps are in the entries of slice 11
  below.
- **A relationship from an entity to itself** (parent and child). **Done in slice 10a** (D-61): "Relate to itself" in
  the card header's menu, drawn as a loop.

## InfoCube: a dimensional modelling module (concept, 31 October 2026)

A colleague asked whether InfoMapper can model facts and dimensions. Agreed with Łukasz: not inside InfoMapper's LDM,
but as a separate module, InfoCube, built later, after the planned slices.

**What it is.** A module for facts and dimensions, built mostly on LDM entities and attributes, sometimes directly on
source columns. It holds its own mappings (LDM attribute → dimensional attribute, sometimes source column →
dimensional attribute) and its own description (grain, measures and their additivity, SCD types, role-playing
dimensions, perhaps bridge and junk dimensions).

**Principles.**
1. **One database, one repository.** InfoCube is an extension of InfoMapper's database and domain with its own tables,
   not a new database or repository. It shares the standard columns, soft deletes, versions (AD-12), change events and
   undo (AD-13), the save chain, the migrations and the local data file's format.
2. **One-way dependency.** InfoCube's tables point to InfoMapper's (entity, attribute, concept, requirement), never the
   other way. InfoMapper works without InfoCube.
3. **Impact analysis crosses the modules through one extension point.** When InfoMapper deletes or changes an object
   that InfoCube uses, its impact preview (D-47, slice 10c's second click) shows InfoCube's dependencies. Modules report
   their dependencies on an object; InfoMapper shows them without knowing their details.
4. **LDM is InfoCube's upstream.** Changes to LDM entities and attributes reach InfoCube as changes to resolve, as source
   imports reach mappings today (D-56). That mechanism should be generalised rather than copied.
5. **Requirements and concepts are shared**, so requirement coverage and "everything about a concept" span both layers:
   source → LDM → dimensional → requirement.

**Open question for the module's design** (decided by C-2 in slice 15: entities of the dimensional level, with
InfoCube's tables for their description). Are facts and dimensions InfoCube's own tables, or InfoMapper entities with a
layer, plus InfoCube's tables for their dimensional description? Own tables give a clean module boundary; entities with a
layer reuse panels, relationships, copied attributes (D-63), aliases (D-64) and the canvas.

**Other open points.** Reading LDM from other workspaces (an organisation-level repository) is a new concept with rights
to design; start within one workspace. Two feeds of one dimensional attribute (from LDM and from a source) are allowed,
and the model validator reports them. Stay at the logical level: technical SCD columns are a dimension's property, not
attributes, unless asked otherwise.

**What already fits.** Concepts as the link across layers; relationships (a fact → dimension relationship is many to
one); copied attributes for dimension keys in a fact (D-63); aliases as business names (D-64); requirements; the model
validator (a fact without a grain, a fact without dimension keys, a non-numeric measure); role names per relationship
end (role-playing dimensions).

**Until then.** No InfoMapper decision should close this path. When generalising changes to resolve or building the
validator, design them for reuse by modules.

**Backlog (Łukasz, 1 November 2026; `docs/prd/slice-15-infocube.md`, section 9):** junk, bridge and outrigger
dimensions; the fact type (transaction, periodic snapshot, accumulating snapshot); factless and aggregate facts;
hierarchies in dimensions.

- **Factless facts and the fact type** (Łukasz, 5 November 2026): a fact without measures is legitimate (a factless
  fact), so there is deliberately no "no measures" hint (D-68's hints, `factHints`). When the fact type is built, the
  Measures section's empty text ("None yet. Open a numeric attribute and turn on Measure.") should change for factless
  facts. **Done in slice 19** (D-74), with an explicit Factless flag.
- **Done in slice 19 (D-74):** junk dimensions (a kind), outrigger dimensions (derived from relationships between two
  dimensions), the fact type, factless and aggregate facts, and a dimension's history with Snapshot. **Still later**
  (slice 19, section 9): bridge dimensions (many-to-many with a weighting factor, so many-to-many gives no outrigger) and
  hierarchies in dimensions, slices of their own; a dimension's unknown member, with the model validator (decision 5b;
  **done in slice 22**, D-77);
  mini-dimensions and other SCD types (4–7); checking an aggregate's grain or measures against its base beyond the
  dimension hint.

## InfoMapper's canvas and menus: a slice after slice 15 (Łukasz, 6 November 2026): done in slice 16

Built in slice 16 (D-71, `docs/prd/slice-16-canvas-menus.md`), with a seventh item: no browser context menu in the
app's own surfaces.

From Łukasz's testing of slice 15c, agreed as a slice of its own after slice 15's closing. All three are InfoMapper's,
work at every model level, and need no new table.

1. **"Add attribute" in a card header's menu**, above "Link to a requirement…", as the entity panel's button: a new
   attribute with its name selected for typing, one undo step; shown to those who may edit the model. The prototype
   has it in the panel only.
2. **The canvas tabs' order from a tab's menu:** "Move left", "Move right", "Move to start", "Move to end", the items
   that would not move the tab disabled. It changes `project_canvas.sort_order` in the current project only (a
   canvas may be in several, D-28), one undo step each. Dragging tabs: later.
3. **Relationship lines shown or hidden by kind:** two switches, "Relationships between entities" (logical and
   dimensional) and "Relationships between source tables" (D-62). They filter within the layer modes that show
   relationships (Everything, Relationships); the modes stay as they are (D-22). Kept per canvas as keys in
   `canvas.look` (not undone, as the layer is not); a hidden kind is a chip in the view-state bar (D-39), cleared by
   its × or "Show all". The switch to the screen is measured on the dense canvas (lines in one SVG layer, AD-24). The
   entry "Source relationships: a layer switch of their own" (slice 10b) is decided with this item in that slice's
   step 1.
4. A right-button pan opens the toolbox on Linux and macOS (S2B-06, known limitation).
5. The top bar overflows by 1 px at 1,201 px with Linux's text drawing (S6A-10, known limitation).
6. The canvas saves its view about 150 ms late, also after its own view changes (known limitation; S5A-07, S6A-11).

The fourth observation of the same testing, the concept of a fact or a dimension, is decided in
`docs/prd/slice-15-infocube.md`, section 0, "Before 15d".

## Deleting a project: what comes later (slice 12a, PRD section 9)

- **From the workspace home:** a menu on a project's tile with "Delete project" (considered for slice 12a, not built: a
  project is deleted from its own home, as in the prototype).
- **A list of deleted projects to restore,** for when the undo history is gone (a restart, more than 50 steps later);
  the rows stay soft-deleted (`docs/known-limitations.md`, "A project's delete: its undo is all or nothing").
- **Moving a project's own canvases to another project** before deleting it, instead of deleting them with it.
- **A live notice** to people who have a deleted project open; today they learn of it on their next load or write.
- **The workspace's lifecycle** from the prototype: duplicate, transfer, export and delete (AD-09).

## Refresh a page restored from the back-forward cache (slice 12a, step 4)

Back onto a page opened by a full page load restores that whole document from the browser's back-forward cache, so a
page of a project or a canvas deleted since shows it as it was until the next action or reload
(`docs/known-limitations.md`, "Back onto a page restored from the browser's back-forward cache"). A `pageshow` listener
that sees `event.persisted` could call `router.refresh()` (or reload), so the page goes through `loadShell` as every
other arrival does (D-38). Measure first that it costs nothing on an ordinary Back within one document.

## Sign-in timeouts in full e2e runs (slice 12a's closing)

The development sign-in times out now and then in full e2e runs: after the click on a test user the top bar does not
show within 15 s (`signInAs`, `e2e/slice-00/helpers.ts`). Seen in slice 7b (S7A-04-route), slice 10a (two tests) and
slice 12a's closing (S9-08, S10C-02, 31 October 2026); each file passed 3 of 3 on its own, and the sign-in runs before
any slice's code. It costs a rerun of the failing files after most full runs. To look at: the sign-in redirect's timing
late in a long run (the traces in `.data/e2e-failures/12a-close-1/` show the sign-in's POST answered and the workspace
page requested), whether a longer wait in `signInAs` only or a sign-in that sets the session cookie directly (as the
domain helpers write test data) would end it, and whether it goes with the dev server's memory growth
(`docs/known-limitations.md`, "The e2e dev server restarts itself at its memory threshold").

**Result** (the e2e reliability chore, 1 November 2026): the cause is the dev server's memory, not the sign-in. In one
measured single run both sign-in failures came with the server's heap at 2 GB and more while the laptop paged hard; in
the run split in three parts (each heap under 1.6 GB) two full runs had none. No test sign-in was added (Łukasz, P4 A).
The chore's acceptance (`docs/prd/chore-e2e-reliability-acceptance.md`, steps 2 and 4) has the figures.

## A fourth part for the full e2e run: done in slice 14b

Done in slice 14b (`PART_STARTS`: `slice-03a`, `slice-07a`, `slice-10a`). Its closing's full run (3 November 2026):
556 passed, 3 skipped, no failure, 96 min 40 s; the parts took 25 min 27 s, 24 min 44 s, 20 min 25 s and 26 min 4 s,
their heaps peaked at 1,247, 1,331, 1,253 and 1,419 MB (38 to 44 % of the threshold). New slices fall into part 4:
watch its end heap at each closing. The entry as it was:

The full e2e run is three parts (`e2e/parts.ts`), each ending at a heap of 1.4 to 1.6 GB (the e2e reliability chore,
step 4). If a sign-in timed out again in a full run, read the memory log (`E2E_MEMORY_LOG=1`) at that test: with the
heap well above 1.5 GB, move the cuts to four parts (one more entry in `PART_STARTS`, each part about 20 minutes, a
server start of about 50 s more); at a low heap, the cause is elsewhere and more parts would not help. New slices fall
into part 3, so it grows first: watch its end heap at each closing. Slice 14a's closing (3 November 2026): part 3's
heap peaked at 1,788 MB (35 min 35 s), no sign-in timeout; parts 1 and 2 at 1,364 and 1,532 MB.

## The project home's own large parts (slice 12b, step 2)

Slice 12b's step 2 measured today's project home (`docs/prd/slice-12b-acceptance.md`, "Step 2"). Two parts of it
outweigh everything else in the document:
- **Model consistency:** 134 KB of markup for 232 lines on "Performance test" (its project home is 450 KB in all).
- **The open notes:** 275 KB with 360 notes on the 20-canvas project "Performance test – 20 canvases" (its home is
  1,095 KB).

The embedded RSC payload roughly doubles what client components receive, and TTFB grows by about 0.09 ms per KB. To
look at: folding the consistency lines by kind with a count (as its known limitation suggests), and a limit on the open
notes shown with "Show all". Measure with S12B-10 before and after.

## Canvas thumbnails: what comes later (slice 12b, PRD section 9)

- **The Overview's miniature on the shared function** (`src/domain/model/thumbnail.ts`): the Overview draws from React
  Flow's nodes, which move live during a drag (`drawnKey`), so it needs the shapes from those positions, not from the
  stored rows; and it draws lines into a collapsed frame's block, which the thumbnail leaves out.
- **A thumbnail as a link to a place on the canvas:** clicking a frame or a card in the strip opens the canvas there.
- **One file of symbols per page** (PRD P5's fallback, described only): one request with the index built once, under
  one key for all of a page's drawings, at the cost of fetching every thumbnail again after any one changes. Only if a
  real workspace's home shows the per-canvas requests delaying something measured (step 5: on 20 canvases the last
  drawing came in before FCP, cold and warm).
- **A stored thumbnail per canvas**, if a real workspace grows past step 5's bars (a data model change).

## A chore before slice 13: steadier full e2e runs (slice 12b's closing)

Slice 12b's closing lost a full run's start to `next/font/google`, and two tests to the dev server's restart at its
memory threshold, the second time after slice 12a (`docs/known-limitations.md`, "The e2e dev server restarts itself at
its memory threshold" and "The e2e server's start may miss its 120 s"). A small chore, before slice 13:
- **Memory:** more for the e2e dev server (Node's `--max-old-space-size` in the e2e `webServer` command), or the full
  run split in two (each half with its own server).
- **The font:** IBM Plex Sans hosted in the repository (`next/font/local`), so no run depends on Google Fonts; or, at
  least, a longer `webServer` start timeout for the e2e run.

Measure a full run's time and failures before and after.

**Done** in the e2e reliability chore (1 November 2026): the full run in three parts, each with its own server, and
IBM Plex hosted with the app (`docs/prd/chore-e2e-reliability-acceptance.md`).


## Why the e2e dev server's heap grows about 6 MB per test (chore e2e reliability, step 2)

In one full run on `main`'s code (1 November 2026) the server child's heap grew steadily, about 33 MB a minute or 6 MB
a test, from 224 MB to the restart threshold (3,255 MB) at test 465 of 497, in every folder
(`docs/prd/chore-e2e-reliability-acceptance.md`, step 2). The chore splits the run in three parts and does not look
into it. To check: whether the application's own structures grow (the undo history in the server's memory, the local
adapter's caches) or Turbopack's and Next.js's (the module graph, compiled pages, request caches). The next step is a
heap snapshot of the child before the threshold (for example `--heapsnapshot-near-heap-limit` or the inspector on a run
of a few folders), read by retainers.

**Looked into on 13 November 2026** (chore heap findings): React's development-only async tracking in the RSC server
keeps every rendered request, not the app's structures (`docs/known-limitations.md`, "The development server keeps every
rendered request").

## A Latin subset of IBM Plex under another family name (chore e2e reliability, step 4)

Since the chore the app hosts IBM's complete WOFF2 files, so a first visit downloads 298 KB of fonts instead of the
106 KB of Google's Latin subsets before (`docs/known-limitations.md`, "A first visit carries about 192 KB more fonts").
If that starts to matter (a slow network, a first-visit budget), subset the five files to Latin (and Latin Extended,
for names like Łukasz's) and serve them under another family name, as OFL 1.1 requires for a modified version of a
font with a Reserved Font Name ("Plex"): rename the font's internal family names, keep `LICENSE.txt` with the files and
note the change in `src/app/fonts/ibm-plex/README.md`. Measure the first visit before and after (as the chore's A/B
did). No work now (Łukasz, 1 November 2026).

## Notes and frames on slice 13's rule (slice 13, step 1 answers, F12): done in slice 14a

**Done in slice 14a** (D-66): a note's text keeps its draft on the canvas and in its panel, with the "Not saved" mark,
the panels' lists show it; a frame's name has the conflict line; the canvas's queue answers with the refusal's code.


Slice 13 leaves notes and frames on the canvas's queue (`useNotes`, `useFrames`): a note's text, edited in its panel or
on the canvas, rolls back after a refused save (`useNotes.save`, `back`), and the frame panel's fields only got the
stable key (`docs/known-limitations.md`, "A note's text rolls back after a refused save"). Bring them to D-66: a note's
text keeps its draft with the conflict line, the frame's name too. It changes canvas code (`useNotes`, `NoteLayer`), so
it needs canvas commit counts like S13-12's. A candidate for the next scope after slice 13 (Łukasz, 1 November 2026).

## Notes on the canvas: what slice 14a leaves (slice 14a, step 1 answers 7 and 11)

- **A second press on a selected note edits it,** as in the prototype (`secondPress`, prototype line 2252). The app
  starts editing a note only on a double-click (or "Edit text", "Edit on the canvas"); slice 14a's DoD and S14A-05 use
  the double-click (F11).
- **A new note's text kept after its creation is refused** (F9): today the draft note and its text go with the toast
  (`useNotes.commit`). It could stay on the canvas with its text and the "Not saved" mark and be created again when left
  (about 40 lines, one spec). A known limitation (`docs/known-limitations.md`).

## "by {person}" on a conflict line (slice 13, step 1, F20)

Slice 13's conflict line says "Changed meanwhile to: {value}" without who changed it. A row's `updated_by` names its last
writer, which may have changed another field, or be an undo, a copy following its original, an import or a change to
resolve. The field's own author is in the change events: the newest event of that row whose after-image changed that
column. Reading it needs the change events on the page (today only with four-eyes, `lastContentEditor`) or a read in the
refusal's answer, and the project home needs the workspace's people (`workspacePeople`).

## The rich-text field's "Show more" without a layout read (slice 13, step 1, F25)

`RichTextField` (`src/ui/rich-text/rich-text-field.tsx`) measures its preview in a layout effect (`scrollHeight` against
`clientHeight`) to decide whether "Show more" shows. It sits beside the canvas, which CLAUDE.md's rule "nothing above the
canvas reads layout during a commit" covers. Decide from the text (lines and characters, as slice 13's conflict line
does) or with a `ResizeObserver`, and check with a phase trace that a panel switch costs less.

## A fact's or a dimension's role in a collapsed frame's block (slice 15a, step 4, E8)

- A collapsed frame lists its cards in a block (slice 2c). A fact or a dimension shows its name there like any entity,
  without its role or the cube mark the card has. The block could show the role as the card's header does (one class on
  the row, a CSS mask, no element more; `blockHeight` and the thumbnails unchanged). Łukasz, step 4: an idea for later.

## Requirements through dimensional mappings: what comes later (slice 15d)

- **"Via dimensional mapping"** in element panels (E21, Y4): a logical entity or attribute that feeds a fact's or a
  dimension's attribute in a requirement's scope could list that requirement indirectly, and its card carry the
  marker, as the prototype's `reqsFor` does. Not built (D-34 unchanged, P30).
- **A browser figure for the index with feeds** (`__imIndexTiming` with the synthetic feeds): only Node was measured
  in slice 15d (Y7).

## InfoMapper's canvas and menus: what comes later (slice 16, PRD section 9)

- **Dragging canvas tabs** to reorder them (slice 16 moves them from the tab's menu).
- **"Add attribute" from an attribute row's menu**, inserted below that row. **Done in slice 17** (D-72): "Add
  attribute below".
- **A third switch for dimensional relationships** on their own (InfoCube); "Between entities" covers both levels.
- **From slice 15d's closing:** a mapping from a column missing from the source says "not approved" in the requirement
  panel, though the mapping is approved: a reason of its own, as "type conflict" now. **Done in slice 21** (R6, D-76):
  "column left the source".

## Modelling ergonomics: what comes later (slice 17, PRD section 8 and step 2)

- **"New concept…" inside the concept picker:** creating a concept and an entity in one step. **Done in slice 21**
  (D-76), for facts and dimensions too.
- **X1:** a logical row dragged onto a source column. **Done in slice 21** (D-76).
- **The requirement card's link handle at a constant on-screen size at low zoom** (slice 21, decision 1A): left for a
  slice that changes how the canvas is drawn anyway, as it needs a measuring sitting.
- **Choosing a new concept's colour in the concept picker** (slice 21, PRD section 9): it takes the automatic colour,
  changed afterwards in the settings' "Concept colours".
- **Multi-row selection on the canvas** for linking requirements to several rows at once.
- **Opening another canvas of the project from a search hit** (a found attribute stays on the current canvas).
- **Dragging a requirement marker** from an entity card onto another row.
- **A found column in the Sources tab** showing its row, as a found attribute does (slice 17 covers the Model and
  Cube tabs, as the prototype; step 1, Q3).
- **"Fit frame to its content" and pinned notes:** a fit that moves the frame's top-left moves the notes pinned to it
  (their place is an offset from that corner); a resize from the left or top keeps them in place since slice 17 (D-20).
- **The object browser's tree carries each attribute's id** for item 3 (slice 17, Z5): on "Performance test" (779
  attributes) the tree grew from 61,432 to 92,346 bytes of JSON. A smaller form (an index into `fields`, or ids only
  where a search needs them) if the page's payload matters later.

## Derivations: done in slice 18 (Łukasz's testing of 7 November 2026)

Done in slice 18 (D-73): a value computed from other attributes of the same entity (`net_amount = quantity * unit_price *
(1 - discount_pct)`) is a calculated attribute, counted as mapped or fed and covered through its inputs; a descriptive
value taken from a dictionary through a code (DimBuilding's `AssetCategory`, "Unbekannt") is an InfoCube lookup.

What comes later (slice 18, PRD section 10 and step 1):
- **A dimension's unknown member** (Kimball's −1 row), with InfoCube's types. **Done in slice 22** (D-77).
- **Lookups in source mappings** (decision 4a).
- **Structured expressions:** parsed rules, functions and type inference; the rule stays plain text.
- **A model check for a calculation that is also mapped** (decision 2a), in the model validator (above).
- **Suggesting a lookup** when a dictionary's attribute is dropped on a dimension.
- **Exports and documents** that list calculations and lookups (Q7), with InfoDocumenter.
- **"Fed from concepts" through a calculation's inputs** (Q8): unchanged, as their own feeds already bring their concepts.
- **The Delete key on a relationship with lookups through it** says where to delete it (its menu or its panel) and deletes
  nothing; a two-press Delete if that is too strict.

## A dimension's unknown member: done in slice 22; what comes later

Done in slice 22 (D-77): a dimension has an unknown member unless turned off, with one value per attribute (typed values
stored, defaults otherwise), a fact's Dimensions say "no match → {value}", a lookup's "When no match" takes the value as
its placeholder, and two model checks.

What comes later (slice 22, PRD section 9 and the steps):
- **Special rows besides Unknown:** Not applicable (−2) and Late arriving (−3), each with its values.
- **A date dimension's default** (for example 1900-01-01 or 19000101) and a rule per role.
- **A model check for a primary key whose unknown member value is empty:** a key of a type without a default (a Date
  key) shows "no match → NULL" until a value is typed. KB has two Date keys.
- **Generating the row** (SQL, a dbt seed) and Data Vault's ghost record; exports and documents that list it
  (InfoDocumenter).
- **Per-attribute history** (SCD per attribute) in `cube_attribute`, the table named for such settings.
- **A check comparing a lookup's no-match value with the unknown member's** (decision 4b, not taken).
- **Every primary key's value in a fact's Dimensions row** when a dimension has several (the row shows the first key's).

## Metadata conventions: what comes later (slice 23, PRD section 9; step 1, Q8)

Slice 23 (D-78) gave the conventions one place, the workspace home's "Metadata conventions" tab. Left for later, each
with what step 1 found it needs (`docs/prd/slice-23-acceptance.md`, Q8):
- **Entity stereotypes' names and definitions, and own stereotypes**: done in slice 24 (D-79, the box "Entity
  stereotypes"; `docs/prd/slice-24-acceptance.md`). What comes after it is in "Entity stereotypes: what comes later"
  below.
- **The map from physical to logical types** (decision 7). First a decision on approved mappings whose type conflict
  appears or disappears when the map changes (D-51). The rule is one module, `src/domain/model/type-check.ts`, with the
  classes as module constants (`PHYSICAL_CLASSES`, `CLASS_OF`); a workspace's map is a parameter through its callers:
  `card-data.ts`, `line-data.ts`, `model-index.ts`, `attribute-panel.tsx`, `map-column.tsx`, the requirement index
  (`requirements.ts`), `consistency.ts`, `coverage.ts`, the import's D-51 rules (`rules.ts`), `plan.ts`,
  `standard.ts`, `column-type.ts` and `logicalTypeOf` (an attribute made from a column), as `AttributeFeeds` went
  through the requirement index in slice 15d. InfoCube's `typesDiffer` compares logical types only and reads no map.
- **An organization's default conventions** (decision 8): saved from a workspace and taken over by another, matched by
  code (built-in codes, and since slice 23 own codes; an own one without a code only by name). A removed own
  classification keeps its code for good (F16), so taking over a default whose code a removed row holds must bring that
  row back, not insert a new one: restore, today for built-in ones only, would then take own ones with a code.
- **Reset built-in names and definitions to a language's defaults**, as an explicit action with a preview (decision 4
  keeps a later language change from renaming anything). The texts are in the domain (`BUILTIN_TEXTS`); the action
  would compare each built-in row with them and show what changes.
- **A check of names against the naming conventions** (they are plain text now, D-78).
- **InfoDocumenter** printing the definitions, the colours and the naming conventions (its own PRDs).

## Entity stereotypes: what comes later (slice 24, PRD sections 2 and 9)

Slice 24 (D-79) made the stereotypes the workspace's list, edited in the Metadata conventions tab. Left for later:
- **Reordering the list.** Today the built-in ones come in their fixed order (`BUILTIN_STEREOTYPE_CODES`), then own ones
  by when they were added (`byStereotypeOrder`, `src/domain/model/stereotypes.ts`); an order would be a column of
  `stereotype` and one undo step per move, as a canvas's tab order (`moveCanvas`, slice 16).
- **Hiding an unused built-in one** from the entity panel's select. Built-in rows are never deleted (the CHECK
  `stereotype_builtin_kept_ck`, and the write rule reads no model for a built-in code because of it), so hiding needs a
  column of its own, not a delete.
- **Another default stereotype for new entities.** `createEntity` writes `DEFAULT_STEREOTYPE` (`object`) for both
  levels; a workspace's default would be a workspace setting, with facts and dimensions keeping `object` (C-5).
- **Naming rules per stereotype**, checked by the model checks (D-75), once names are checked against the naming
  conventions at all (D-78's later item).
- **A colour or an icon per stereotype** on cards. Today the label is text with the definition as its title, one
  element (AD-24); a mark would follow slice 3a's rule (a CSS mask on an existing element) and the element guard.
- **Documents printing the definitions** (InfoDocumenter); the type map and an organization's default conventions carry
  the stereotypes by code (D-78's later items).

## Keep the mapping rule's draft when its panel closes (slice 20, step 1 answer 10)

InfoMapper's mapping panel keeps a typed rule across fresh pages and refusals (slice 13), but its field has no `keep`:
if the panel ever unmounted while the rule still had the focus, the text would be lost (never saved elsewhere; slice
20's Q10). InfoCube's rule has `keep`. Give InfoMapper's rule `keep` too, as a small item. **Done in slice 21** (D-76).

## Model checks for much larger models (slice 20, step 2)

The checks' marks and counts are computed again in full after each write: about 22 ms in Chromium on 23,000 attributes
(`docs/known-limitations.md`). For much larger models: compute them **deferred**, after the write's commit has been
painted (the marks of the old state stay until then), and **incrementally**, only for the entities a write touched and
their relationships' other ends. Measure first with `scripts/bench-checks-browser.ts`.

## Model checks: what comes later (slice 20, PRD section 9)

- **A foreign key flag without a copy** (R3e): left out as noise in a hand-built model.
- **"Column left the source" as a requirement gap's reason** (R6), for the slice of small items. **Done in slice 21**
  (D-76).
- **Checks read from the change log since an approval** (decision 4b): an input renamed or retyped after it.
- **Dismissing a line**, with who and why (needs data).
- **A "Show checks" view** that fades everything else, as the Changes view; next and previous line on the canvas.
- **Marks on relationship and mapping lines**; a switch to hide the marks; marks on collapsed frames' blocks.
- **Source-side and Data Vault checks**; a dimension's unknown member (slice 19, decision 5b; done in slice 22, D-77).

## InfoDocumenter: done in slices 25 to 27, and the plan (the roadmap of 12 November 2026, moved here at slice 26's close)

This is the one place for InfoDocumenter's plan (slice 26's roadmap file points here).

**Done in slice 25 (A)** (D-80): InfoDocumenter as a module with its licence and switch; documents as stored recipes
from three presets, private and shared with their rights; the form on one page; the document page laid out in A4 by
Paged.js with a title page, contents with page numbers, the running header and footer and the watermark; sections Text,
Data dictionary (logical level), Source-to-target mapping and InfoCube's Dimensional model; the labels in English,
Polish and German; the two extension points (document sections, the workspace home's module tab); the demo's three
documents.

**Done in slice 26 (B)** (D-81): the prototype's editor (sections on the left with add, remove, move, switch and
heading; the preview in the middle; the options on the right) in place of the form; the adaptive preview (Auto with a
1,000 ms threshold, Exact pages, Quick preview, "Pages out of date" and "Update pages", about 500 ms after the last
keystroke, a running layout stopped, the old pages kept, the sync, the zoom); the tree built in the browser from a
snapshot read once; every section without figures (overview, readiness, conventions, source tables with the Data Vault
reading, classification register, requirements, traceability, data quality rules, InfoCube's Bus matrix); the
dictionary's three layouts, long definitions at the end and the dimensional entities through InfoCube's contribution;
long texts under the row, after the table or as a column; the presets as the prototype's without figures; the style
(language per document, templates with IBM Plex Serif, accent, black and white, A4 and A3, portrait and landscape,
notation, keep-rows, numbering, banded rows, running header, draft mark, header and footer fields).

**Done in slice 27 (C)** (D-82): figures of canvases and frames drawn from the model by the canvas's own rules (moved
to `src/domain/canvas/`), as images with IBM Plex embedded, one blob per figure and parts as its regions; as on the
canvas or adjusted (rows, line kinds, status marks), six sizes, three orientations, captions, never drawn larger, the
smallest names' warning and the turn; requirement cards drawn, notes never; out of scope left out; the Diagrams section
(made from the scope's canvases, the legend, its notation and warning size), the Figure section, Model overview's
figures, the dictionary's concept frames, InfoCube's star diagram per fact; numbering and the list of figures; the
presets' Diagrams; the editor's snapshot with canvases, frames, labels and label links; the page outline for
documentation in a canvas's look; the editor's resizable side panels (a cookie, the separators' values).

**Done in slice 28** (D-83): the editor's side panels hidden and shown as the canvas's, with its limits and defaults, the
editor's own cookie in the canvas's format, "Fit width" following; a double-click on a section showing the options panel
and focusing its first control; the right panel's names, folds (Sharing last, Header and footer and Cover shut at first),
order (a section's options before its heading), short segment labels and long-text labels per section; hints for an
option that is ticked while nothing in the document uses it. **The one difference left between the canvas's and the
editor's panels:** the editor resizes live while a handle is dragged, the canvas moves a guide line and applies the width
on release (D-54); and the editor has no narrow screens' overlay (it stacks up to 1,100 px).

**Then (proposed order, to confirm):**
1. **Baselines** (their own InfoMapper slice; the design is the entry below), then **documents from a baseline**, the
   section "changes since a baseline" and the sign-off preset.
2. **Slice D – versions and links:** a version stores the generated file (where PDFs are made: browser or server),
   links for people outside the workspace (a new AD: access without a session, expiry, revoke), guests' restriction on
   versions and links (the export setting), logos (organization and client; needs file storage).
3. **Slice E – Markdown export: done in slice 34** (D-86): "Markdown" beside "Print / PDF", one file built at the click
   from the editor's tree, figures as Mermaid `erDiagram` blocks that Mermaid 9.4.3 to 12.3.0 parse, the PDF unchanged.
   Left for later: a set of files or a zip (e.g. for dbt), Markdown of a generated version and of a baseline (with
   baselines), the dbt channel, Word or HTML export.

**Later, noted:**
- Live label canvases in documents from a baseline (option a: freeze the labels and label links that drive them).
- A workspace transfer with baselines holding InfoCube rows (the transfer slice's question).
- Copy and transfer of documents (slice 25 step 1, F30): the author kept when a member of the target, others' private
  documents never copied, scope ids remapped, the licence checked as AD-35 says, also while the switch is off.
- Module switches and licences as one record when a third module comes (`docs/known-limitations.md`).
- Step 2 of figures: a requirement's path from source to dimensional model, a canvas with a requirement's lens,
  cross-references instead of duplicates.
- Light markup in Text ("- " lists, **bold**, _italic_, as the prototype; slice 26 keeps D-80's plain text, D11).
- A document's language back to "the workspace's" once one was chosen (slice 26, step 4: a choice in the select).
- The editor's snapshot refreshed when others change the model, without a reload (slice 26, step 2).
- The page outline remembering its paper, orientation and size while off (slice 27 stores it only while on, Q6).
- The editor's narrow screens' overlay and keyboard shortcuts for the panels' toggles (slice 28, "Not in this slice";
  the canvas has no shortcuts either).

**Follow-ups outside the slices:**
- **German words of slices 25 to 27** (the document labels, InfoCube's document words, slice 26's new ones listed in
  `docs/prd/slice-26-acceptance.md`, slice 27's in `docs/prd/slice-27-acceptance.md`, step 3: "Diagramme",
  "Abbildungsverzeichnis", "Legende", the legend's lines, "Beziehung (UML-Multiplizitäten)", "Sternschema von {n}",
  "{a} von {b} Dimensionen gezeigt; alle stehen in der Tabelle darunter", and step 2's words on a figure; slice 34's Markdown words, `md_…` in `labels.ts`, and InfoCube's "Definition"): still awaiting
  Łukasz's review, then a small `fix/` branch.
- **The model checks' texts in Polish and German** (about 40 texts in the core, `CHECK_TEXTS` and the rules' `text()`,
  and InfoCube's checks), with the German words' review; until then a Polish or German document prints them in English
  (slice 26, D3).
- **Part 8 of the full run:** its heap peaked at 2,088 MB in slice 26 (past CLAUDE.md's 2 GB); recut on
  `chore/recut-e2e-parts` (`PART_STARTS`: `slice-02b`, `slice-04b1`, `slice-07a`, `slice-08`, `slice-11`, `slice-15a`,
  `slice-20`), by the median folder times of the full runs 43496089437, 43485073406 and 43481776730. Slice 27: part 8
  peaked at 1,836 MB in step 4's run (`docs/prd/slice-27-acceptance.md`). Slice 29: part 8 peaked at 1,877 and 1,908 MB
  (runs 43964990106, 44038848793); the ninth part is `chore/ninth-e2e-part` (`PART_STARTS`: `slice-02a`, `slice-03b`,
  `slice-05a`, `slice-07b`, `slice-10a`, `slice-14a`, `slice-16`, `slice-22`), by the median folder times and heap growth
  of the full runs 43903061704, 43964990106 and 44038848793, each part's growth under about 1.5 GB.
- **KB to format 17:** only on Łukasz's command, after the backup; then a dictionary of Kanton Basel.
- **Paged.js** in `next.config.ts` (the alias) and the editor's two uses of its internals: check at each Paged.js or
  Next.js upgrade (`docs/known-limitations.md`).
- S20-01 line 67: a fixed waitForTimeout(500) after the grain is cleared; wait for what the page shows instead (A race in a test)
- Next.js upgrade: check whether a newer Next.js (its bundled React) stops the development server from keeping every rendered request (pendingOperations); a separate upgrade decision.

## Baselines: the design agreed for their slice (11 November 2026), done in slice 35

**Done in slice 35** (D-87, 24 November 2026), with step 1's changes: the content is a projection of the existing one-read snapshot (`store.snapshot`); the list's summary is three counts; KB's backup is `pg:backup` with the contents inline (KB's master is online); InfoDocumenter's documents are out of the content. The design as agreed:

Baselines: the design agreed for their slice (11 November 2026). A baseline's snapshot holds the live rows (for link
tables, both ends live) of the core, sources, classifications and their links, stereotypes, mappings, requirements and
their links, every module's tables, projects and canvases with their items and frames, plus the deleted originals that
live copies point to (id, name, entity name), and the settings dv2_mode, four_eyes, naming_conventions and infocube. It
leaves out labels, label links, project pinned labels, notes, change events, source changes, source imports, people and
access. A per-table snapshot flag in the table registry decides it, so every new table is classified. The snapshot has
its own snapshot_schema with a short pure upgrade chain that reuses the modules' row upgrades; it runs on read,
deterministically (no new ids or times), and never writes back; a slice that changes a stored shape of a snapshot table
adds its step and a fixture test. One store method makes it from one read. Locally each snapshot is its own file in a
folder per data file, written before its row, and KB's backup includes that folder; in SQL it stays jsonb, kept out of
change event images. The first baseline slice builds create (name, note), list, rename and delete: new actions
baseline.create and rename for owners, admins and modelers, baseline.delete for owners and admins; outside undo,
logged; content immutable; soft delete; read only in an archived workspace. Live label canvases are in the snapshot but
not drawn from a baseline; later, freezing the labels and label links that drive them (option a). A document from a
baseline after that slice; a workspace transfer with baselines holding InfoCube rows is a question for the transfer
slice.

## Baselines: what comes later (slice 35, PRD section 9 and the closing)

- ~~**Documents from a baseline**~~: done in slice 36 (D-88); what comes after it is the next section.
- **Restore** a baseline into the workspace (or into a new workspace): not in AD-03 yet; a decision first.
- **Comparing more:** the classification list and the stereotype list themselves (their names, codes, definitions), and
  InfoCube's own rows (a fact's grain and type, a dimension's history, the unknown member, dimensional mappings).
- **"Who changed it and when" between two baselines:** each change of a comparison with the people and times of the change
  events between the two states (the change log is there; a baseline has its taking time).
- **A history view of the change log:** a page that lists change events (the baselines' create, rename and delete among
  them); S35-02's "recorded with who and when" is shown by tests only (slice 35, answer 7).
- **Impact analysis, "what points to this renamed row":** before or after a rename, the rows that name it (mappings,
  requirement links, documents). Distinct from comparing states: since slice 35's step 5 a comparison shows a rename as
  one change, on the renamed row, and never on the rows pointing to it.
- Freezing the labels and label links that drive live label canvases (the design's option a); a workspace transfer or
  copy with baselines (the transfer slice).

## Documents from a baseline: what comes later (slice 36, PRD section 9 and the closing)

- **A "baseline gone" mark in the Documentation list** beside a document's name (step 1's P9; Łukasz's answer 8: not in
  slice 36; the meta line's "from baseline (missing)" is there).
- **The Compare dialog's filters in a document** made with "Make a document" (the filter text and the kind carried into
  its changes section).
- **A filter option in the changes section** (a text or a kind, as the Compare dialog's).
- **A version, "Generate version":** one document frozen as rendered (the prototype's button; D-81: versions later).
- Freezing labels for label canvases, so a document from a baseline could draw them (the design's option a).

## The database program: what comes later (slice 29, the walking skeleton)

- **The read fixes, a slice of their own, only if slice C's measurement on KB asks for it** (Łukasz, 17 November 2026:
  after slice B; 19 November 2026: slice C first, then the read fixes only if the measurement on KB in the `chore/`
  after slice 31's merge shows them needed, aimed at what is slow on KB; AD-31 as amended by slice 31). The thumbnail first (a whole `model.load` and five more reads for one canvas: 264 ms against 12 ms
  locally), then one read per page instead of 31 to 50 port calls and 73 to 116 statements, and the link guards' tables
  in one query each. Measured with `e2e/slice-29/S29-08-measure.spec.ts` against `docs/prd/slice-29-measurement.md`.
- **`dev` as the Production Branch of `infomapper-app-dev`** (chore/dev-branch, for slice D; done there: the `dev`
  integration branch, as a Preview). For: a stable domain without setup, Instant Rollback, no branch-scoped variables,
  no "no Production deployment" trap (`dev` always has one), and the same shape as slice D's project with `main`. Against:
  Standard Protection leaves a production domain public, so the project would need All Deployments (with Vercel
  Authentication free on every plan, Vercel's docs of 15 September 2026; the note before said Standard Protection was the
  reason to stay a Preview); the variables move from Preview to Production; "Production" would name the dev
  environment; AD-22's bootstrap rule changes. `vercel.json` would still stop the other branches.
- **Undo reads the whole workspace** (slice 30, F2): every Ctrl+Z reads every undoable table with its deleted rows
  (`loadForUndo`, about 35 statements on Postgres); for the read fixes slice, read only the rows the step's events name
  and their parents and children. Slice 30's measurement gives its figure (S30-13, Undo).
- **The lock timeout's value** (slice 30, L7): 15 s since slice 31 (AD-38's note); open: whether a large import should take
  its lock later or in parts.
- **The read fixes slice's aim** (Łukasz, 20 November 2026, on slice 31's measurement): what grows with use, Undo first.
  Undo reads the whole workspace with every soft-deleted row (`loadForUndo`): 52 ms on KB, 842 ms on the demo's
  "Retail Co – DWH" with 42,060 soft-deleted rows (27 MB per Undo); read only the step's rows. Then the people read
  over all change events (`peopleRows`), and the whole workspace read by every page and refresh (79 to 149 statements).
  Not before the switch (`docs/prd/slice-31-measurement.md`).
- **A guard in `pg:kb` after the switch** (Łukasz, 20 November 2026: the rule now, the code later): since KB online is
  the master, `pg:kb` from the local file would overwrite it with an older copy. Proposal: the copy refuses while KB
  online has change events newer than the file's newest, or once a marker says the switch is done, with an explicit
  override for a deliberate copy. Until then CLAUDE.md's rule: `pg:kb` is not run.
- **KB's backups after the switch:** Supabase's own backups (slice D), and whether `pg:backup` runs on a schedule.
- **"Explicit orders where an order means something"** (below) was done in slice 30 for the lists that are drawn or
  decide something (AD-12's note); the first project in the top bar still comes from the stored order.
- **A hotfix path into `main`** (slice D): a `hotfix/` branch from `main` into `main` with its own full run, then `main`
  merged into `dev` at once. Until production exists everything goes through `dev`.
- **`spikes/canvas-react-flow`** (optional): move its conclusions into `docs/decisions.md` (AD-24 has most of them) and
  remove the code; Vercel's import wizard detects it as a second Next.js app and offers a multi-service project.
- **`localeCompare` with no locale:** the app sorts names by the runtime's default locale (probably en-US on Vercel,
  maybe Polish on the laptop), so names with Polish letters may sort differently on the two; give the sorts one locale.
- **Explicit orders where an order means something to a person** (slice 29, F2's condition 6): the first project in the
  top bar, and other lists read in the stored order, should come from an explicit domain rule, not the order rows were
  stored in. Not now: it would reorder KB.
- **Part 9's heap peaks** (1,717 and 1,825 MB in slice 29's full runs): recut on `chore/e2e-recut` into ten parts (below,
  "Slice 34's follow-ups").
- **`overflow: clip` on `.im-canvas`** (fix/e2e-visible-clicks): `.im-canvas` is `overflow: hidden`, so a programmatic
  scroll (Playwright's scroll into view did it in e2e) can shift the whole canvas, and nothing scrolls it back. With
  `overflow: clip` it could not scroll at all. Only programmatic scrolls could shift it, and none in the app does today.

## Delete a source system with its tables, in one step (slice 30's measurement, for Łukasz to decide)

The app has no delete for a source system: its panel (`system-panel.tsx`) has its counts, "Re-import…", its changes and
its imports, and the source commands (`src/domain/commands/source.ts`) delete a table, not a system. Today a system goes
only by Undo of its import while that is still in the person's history (slice 30's measurement removed its test system
this way, 26 steps down), or by deleting its tables one by one, which leaves the system itself. The idea: "Delete
{system}…" in its panel, with its impact (tables, columns, mappings that read them, open changes to resolve) and one
undo step.

## A light, dark or system theme chosen in the app (Łukasz, 19 November 2026, for Łukasz to decide)

Today the app follows the system's or the browser's theme only: the tokens' dark values are under
`@media (prefers-color-scheme: dark)` (`src/app/globals.css`, `src/canvas/canvas.css`, Tailwind's `dark` variant), and
there is no control in the app. The idea: a choice of Light, Dark or System (the default), per person, remembered on the
server (a cookie the server reads, like the side panels', so the first paint is right), with the dark values moved under
a class or attribute on `<html>` and System keeping the media query. Things to check: the thumbnails take the page's
tokens through `<use>` (AD-32) and InfoDocumenter's printed pages stay light.

**Done in slice 32** (D-85): Light, Dark or System (the default) in the person's menu, remembered per browser in the
cookie `im-theme` that the server reads (not per person, as the idea had it: the sign-in page has no person), `data-theme`
on `<html>` from the first paint, the dark values written once under Tailwind's `dark` variant (the media query for System,
the attribute for a choice) and `color-scheme` following the choice. The thumbnails follow it with no change (AD-32);
InfoDocumenter's pages stay light. Left for later: the choice stored in the person's account (it would follow across
browsers and devices), a keyboard shortcut and a dark theme for InfoDocumenter's pages.

## A line on the invitation page when someone else is signed in (slice 33, D8, for Łukasz to decide)

Opening an invitation's link while signed in as someone else and joining signs the browser in as the invited person,
replacing the session without a word. A line on the page would say so: "You are signed in as {name}. Joining signs you
in as {e-mail} instead." Not in slice 33 (D8): the prototype has no such line.

## "Organization access" online (slice 33, seen in the screenshots)

On Postgres the People tab still shows the "Organization access" box (the organization's shared password and its link),
which only the local adapter's sign-in uses (D-58's note of slice 29). The idea: hide it online, or make its link the
start page's. Outside slice 33.

## A full page load after creating an organization (fix/blank-page-after-sign-in, D1)

The sign-in forms, Join and Set password leave their page by a full page load since fix/blank-page-after-sign-in
(`afterSessionChange`, `src/ui/after-session-change.ts`). The two forms that create an organization ("Create an
organization" on the start page, "New organization…" in the organization menu) change the session cookie too and still
move on with `router.push`, so the same race with the action's own refresh is possible there. A full load would lose
their toast ("Organization created …"), which would then have to cross the load (for example in `sessionStorage`, read
once by the next page). Local adapter only (no organization is created online); nothing was seen there. For Łukasz to
decide.

## Slice 34's follow-ups (21 November 2026)

- **The e2e recut: done on `chore/e2e-recut`** (`docs/prd/chore-e2e-recut.md`): ten parts (`PART_STARTS`: `slice-02a`,
  `slice-03a`, `slice-04b2`, `slice-07b`, `slice-09`, `slice-12a`, `slice-15b`, `slice-19`, `slice-26`), by the median
  folder times and retained heap growth of the full runs 44915828042, 44909278968 and 44897852644. Part 9 had been the
  longest (median 930 s against 729 s), and parts 5 and 6 had peaked at 1,902 and 1,937 MB.
- **The slow apt mirror in the E2E workflow** (chore e2e recut's full run 45355521101): in four of ten part jobs
  `npx playwright install --with-deps chromium` took about 6 minutes instead of 15 to 25 s, the system packages coming
  from Ubuntu's mirror at about 77 kB/s; it set the run's wall-clock (17.9 minutes instead of about 14). A `chore/` branch
  could cache the browsers (`~/.cache/ms-playwright`, keyed by Playwright's version) and install only the system packages,
  or use Playwright's container image; measured by a full run against this one.
- **S6B-04 is flaky** (slice 34, step 3's first full run, 44907819468): after Back it read the canvas's zoom as 0.449993
  for 0.45. The test waits until the card is within 2 px of the centre and then reads the zoom, which the centring may
  still be animating; the single-file check passed 3 rounds. A `fix/` branch: wait for the zoom the user sees (the
  transform equal to the zoom before) instead of reading it once, the assertion unchanged. **Done in
  fix/s6b-04-zoom-flake** (`docs/prd/fix-s6b-04-zoom-flake.md`): the test read too early (the view ends at the exact
  zoom); its poll after Back waits for the card centred and the zoom it had, the assertion unchanged.
- **The canvas's animated view moves zoom out on the way** (found in fix/s6b-04-zoom-flake, step 1): `rf.setViewport`
  and `rf.fitBounds` with `duration: 250` use d3's "smooth" fly-to (`interpolateZoom`), which zooms out and back in even
  at an unchanged zoom (on S6B-04's pan from 45 % to about 10 to 30 % and back in 250 ms); the prototype's `centerOn` pans
  straight at a constant zoom (a CSS transition). For Łukasz to decide: a `fix/` branch with `interpolate: "linear"` on
  the seven animated view changes (`ModelCanvas.tsx`, `GroupActions.ts`, `useFrames.ts`), a visible change of the
  canvas and shared infrastructure (its own full run). **Decided (b), leave it** (Łukasz, 24 November 2026, AD-24's note): it does not
  bother him; the straight pan may come back later as its own `fix/` branch.
- **The PDF's Source-to-target writes "Not mapped" into "Target type"** (found in Łukasz's acceptance of step 3): an
  unmapped attribute's row puts the word in the first short column after the target, so the PDF does not show the
  target's type there; the prototype spans the word over the source's columns. The Markdown keeps the type since slice 34
  (`DocRow.alignedCells`). For Łukasz to decide: the PDF the same way (the type kept, the word under Source column or
  spanning the source's columns), a visible change of the PDF. **Done in fix/pdf-s2t-not-mapped** (D-80's note): the
  PDF, the preview and the quick sheet keep the type with "Not mapped" under Source column, as the Markdown; the prototype
  did not span the word either (only its older baseline document does); `alignedCells` is gone.

## Slice 37's follow-ups (27 November 2026)

- **Shortcuts in icon buttons' tooltips, with a "?" sheet** (F7, A4): slice 37 keeps every title word for word (98
  assertions read one). Later: the shortcut in the tooltip ("Undo (Ctrl+Z)") and a "?" sheet listing the app's keys,
  each spec that reads such a title changed with it.
- **A drawn check box** (F9): slice 37 keeps the native one with `accent-color`, its edge at least 3:1. If that is ever
  not enough, a drawn box in `line-control` (a Radix checkbox), keeping the `input` the specs read.
- **The BK chip's contrast:** `--im-physical` on `--im-physical-soft` is 4.07:1, under WCAG AA's 4.5:1
  (`docs/known-limitations.md`). Its fix changes the physical colours (cards, chips, lines), so it goes with a decision
  on them.
- **The left panel's tabs: for Łukasz to decide** (his open point at slice 37's acceptance, 27 November 2026): they stand
  at the left at their natural width and do not spread when the panel widens. Claude's recommendation for then: spread
  them over the panel's width, text centred, never narrower than its text; the pages' tabs (the workspace home's) stay at
  the left.

## Slice 38's follow-ups (27 November 2026)

- **The prototype's sideways-scrolling toolbar on touch screens** (B2 (b)): if "More" turns out awkward there, the
  canvas toolbar could scroll with a fade, as the prototype's does, in place of "More" on a touch screen.
- **A working context on the project home** (F17): the context lives on canvas pages only; on the home it would be a
  new feature (what it labels there, how it is shown).
- **The workspace's client in "Other workspaces in …"**: the prototype shows it; the shell does not read it, so it
  would be a new read (left out at step 4).
- **`SEGMENTED_BAR_TRACK` and `SEGMENTED_BAR_BUTTON` are unused** since the layer and notation switches moved into the
  canvas toolbar (they take `SEGMENTED_TRACK` and `SEGMENTED_BUTTON`); only `tests/ui-components.test.ts` reads them.
  A later cleanup removes both with their tests.

## Slice 39's follow-ups (28 November 2026)

- **A guard in `pg:seed`** like `devTargetRefusal`: today only `pg:kb`, `pg:accounts` and `pg:licence` refuse a target
  other than infomapper-dev.
- **The database's own search** (`unaccent` and trigram indexes) when a model outgrows a read per search; not now (the
  step 1 measurement found matching and ranking a few milliseconds at four times KB's size).
- **Context kinds as kind tabs:** projects, canvases, documents and baselines found by the search, as the prototype's
  tabs have them (PRD section 9).
- **The prototype's Display menu:** how the results are drawn (the plain rows of slice 39, or blocks) and the blocks'
  dark styles.

## Slice 40's follow-ups (29 November 2026)

- **Focus on a column** could light the requirements of the attributes it feeds, as the catalog's Lineage does (D-92's
  C1, AD-42's function). Today it lights only those linked to the column (`lit.ts`).
- **A shared "Personal data" rule for tables** (any column classified PII), if InfoMapper's own screens ever want the
  mark the catalog's condition reads.
- **Lineage's and Impact's chips drawn lazily** (or only when scrolled to): the 200-attribute entity's drawer takes
  926 ms on `dev`'s preview, about half of it drawing in the browser after a 414 ms request (`slice-40-acceptance.md`,
  "After the merge").
- **The e2e parts:** part 11 (slice 40's folder joined it) peaked at 1,853 MB in step 6's full run, near the 2 GB at
  which CLAUDE.md's rule adds a part or recuts; the next slice's folder is a candidate for a twelfth part or a recut.
- **The PRD's "Left for later":** slice 41 (the lineage table, Markdown and CSV, the details window); InfoCatalog 2
  (catalog content, completeness, "Catalog editor", their facets and conditions); InfoCatalog 3 (proposals); saved
  filters; ✦ Ask; a typed query mode; the lineage tree; relationships over several steps.

## Slice 41's follow-ups (1 December 2026)

- **A "Shown on" column** in the lineage table, carrying Impact's Canvases and Documents (step 1's § 14).
- **A theme sync for every window that stays visible**, as the details window has (AD-43's `theme` message), for the
  known limitation "Another window that stays visible keeps its theme until it is shown again" (step 1's § 14).
- **Lineage's and Impact's chips drawn lazily** (slice 40's idea, still open): the details window draws the same
  sections, two columns wide, so the 200-attribute entity's cost shows there too.
- **"Not in these rows" over every row:** the server could say whether the drawer's item is in a row beyond the first 500
  (one more answer field), so the line and "Start from this item" can say where it is.
- **A guard in `pg:kb`** against overwriting the master (listed earlier, unchanged).
- **The PRD's "Left for later":** tags in Show and the exports, catalog sections in Markdown, CSV for a single item, a
  separator choice, Word, PDF or HTML exports of the catalog, the lineage tree over several steps, saved tables and
  filters, ✦ Ask, a canvas in a second window, live updates through the server (InfoCatalog 2 and 3, later decisions).

## Slice 42's follow-ups (1 December 2026)

- **Entries on dimensional mappings** (step 1's C1 a): a dimensional mapping's box says they come later; they need a
  place to point to that InfoCatalog can follow without naming InfoCube's tables.
- **An entry follows a merge** to the entity kept (today it goes with the merged entity; a known limitation).
- **Searching example values** of items that are not personal data (the prototype does; the PRD searches the description
  and the tags only, so a hidden example never makes an item found).
- **Folding a long description** in the drawer (10,000 characters is about four screens at 560 px; the drawer scrolls).
- **The search's cost with entries:** if the preview's 1 s bar is missed, fold the descriptions once per entry's version,
  or read the entries only for the workspaces in scope (step 6's bench).
- **The measuring commands by path** (slice 42's preview measurement): with `MEASURE=1` set in Git Bash, Playwright 1.63
  took no filter from a bare spec name (`… S42-measure`) and ran every spec of `e2e/slice-29`, S30-measure's writes on the
  demo included; CLAUDE.md's measuring commands could name each spec by its path (`e2e/slice-29/S42-measure.spec.ts`).
  **Done** (chore/e2e-measuring-paths, `docs/prd/chore-e2e-measuring-paths.md`): every measuring command in CLAUDE.md,
  README and the specs' own headers names its spec by its path.


## A concept's definition (Łukasz, 2 December 2026)

**Done in slice 43** (D-95; `docs/prd/slice-43-concept-definition.md`, `slice-43-acceptance.md`): the concept's ⋯ menu,
the tooltip, InfoDocumenter's Overview, dictionary and readiness check, InfoCatalog's Definition. What it left is below.

Today a concept has a name, a colour and its place in the list, and nothing says what it means. The table already has
`description_html` and `description_text` (`docs/data-model-v2.md`), but `createConcept` writes them as null and no
command, panel or prototype screen reads or writes them; entities and attributes have their definitions (D-42), a
concept does not. Questions for a decision before a prototype:
- **Where it is written and shown:** a concept frame's panel, the Model tab's concept row, the workspace home's
  "Metadata conventions" tab beside the colour, a tooltip on the frame's name.
- **Rich text or plain text** (an entity's definition is rich text, D-42; a classification's is plain text, slice 23).
- **Undo and history:** one undo step per save, as an entity's definition; a field on the save chain with D-66's draft.
- **Where it travels:** a baseline's comparison (a concept's field), InfoDocumenter (the data dictionary's concept
  headings, Model overview, the Markdown), InfoCatalog (a concept is a catalog kind with its own drawer, `details.ts`;
  the definition would be one of its texts and searched as an entity's is, beside the catalog entry's description) and
  the model checks (a concept without a definition, as the readiness section's weak-definition rule).

## Left by slice 43 (a concept's definition, D-95)

- **A concept panel on the right:** selecting a concept (its frame, its head in the Model tab) opens a panel with its
  name, colour and definition as a rich text field, as an entity's panel; today the definition is written from the
  concept's ⋯ menu only.
- **The concept in baselines' comparison:** a concept kind with its name, colour and definition, so "Changes since a
  baseline" and Compare show a changed definition (today a concept is only an entity's field there).
- **A tooltip on concept frames:** the concept's name on its frame carries the same one-line definition as the Model
  tab's head (round K1 left it out: the canvas's frames add no element without a measurement).
- **Rich text for every definition in documents:** entities, attributes and concepts printed with their formatting
  (bold, lists, colours) as the prototype prints them, instead of their plain text (K1 a); a content-tree kind for
  sanitized rich text, its HTML, CSS and Markdown, and `tests/document-markdown-bytes.test.ts`'s hashes with the reason.

## From Łukasz's work on KB (appended by slice 46, 5 December 2026)

Collected outside a slice (`docs/prd/slice-46-ideas-to-append.md`, 3 to 5 December 2026); the entries slice 46 built are
marked. Each other entry needs a decision before it is built.

### From specification to production: what a generator needs (Łukasz, 5 December 2026)

Łukasz gave KB's exported source-to-target specification (Markdown, slice 34) to another AI agent and asked it for the
dimensional model's DDL. It produced a complete skeleton (four SCD 2 dimensions, two periodic snapshot facts, unknown
members, comments with each column's source) and listed what the specification did not say, so it had to assume. Its
conclusion: the specification covers the "what" (structure, logical types, keys, lineage to the source column, rules,
grain, additivity, unknown members), not the "how". Some of its gaps are only gaps of the export: nullability is stored
on every attribute (`attribute.is_nullable`) and the dictionary prints it when its Nullable column is on; per-attribute
SCD is in "A dimension's unknown member: … what comes later" (per-attribute history in `cube_attribute`); a population
filter per entity is in "A generic code table" below (a source filter at the entity level). Three are new:

#### Physical conventions per target platform

Łukasz's principle: **the specification stays platform-agnostic** (logical types, rules in ANSI SQL or in words, no
dialect); everything platform-specific lives in one replaceable place. A box in Metadata conventions, per workspace,
with one set per target platform: the map from logical types to physical ones (`integer`, `decimal(p,s)`,
`string(n)`, `date`, `datetime`, and `boolean`, which several platforms lack: Oracle before 23ai, SQL Server's `bit`),
physical naming (case, `UPPER_SNAKE_CASE` or the model's names, prefixes such as `DIM_` and `FACT_`), surrogate key
syntax (identity, sequence, hash), constraint and index naming. The reverse of the existing "map from physical to
logical types" (slice 23, decision 7), which reads sources; this one writes targets. The naming conventions field
(D-78, plain text) is the first place it touches. Open: one active platform per workspace or several side by side;
whether a project chooses its platform.

Related, for the model checks or the mapping panel: **a rule that uses a dialect's functions** (KB had
`LPAD(TO_CHAR(…))` from Oracle) could be hinted at; the rule stays plain text (slice 18: "Structured expressions" are
later), so a hint would match known function names only.

#### Load type per entity

Per entity (logical and dimensional), how it is loaded: full or incremental, and for incremental the column or rule
that finds changed rows (KB: `RAUM.MUTATIONSDATUM`, left out of the model but a candidate for delta detection). With the
population filter (which rows belong in the entity at all, e.g. only active buildings in a snapshot), it is what a load
pattern needs besides the mappings. A handover document of KB's already tells these apart. Stored on the entity, printed
in the source-to-target specification and the dictionary.

#### A generator: DDL and dbt models from the dimensional model

From InfoCube's facts and dimensions, with the conventions above: DDL per target platform (tables, keys, the unknown
member's insert, comments from definitions) or dbt models and their YAML (columns, descriptions, tests for keys and
not-null), where dbt's adapters take care of the dialect. Every value the model lacks is named in the output as an
assumption, as the other agent did ([A1]–[A8]), never filled in silently. Needs first: physical conventions (above),
nullability as a decided value rather than a default, per-attribute SCD type, technical attributes generated by the load
(next entry), and the unknown member's row (slice 22's later item "Generating the row (SQL, a dbt seed)"). The other
agent's review also showed checks such a generator should make: a fact's primary key that includes the dimension key
defining its grain collides when that key falls back to the unknown member (−1) twice in one snapshot; a measure on the
fact's grain fed directly from a finer-grained entity (KB's `WindowArea` from Room into a floor-level fact) needs an
aggregation rule.

### Technical attributes generated by the load (Łukasz, 3 December 2026)

Some dimensional attributes come from no logical attribute: a periodic snapshot fact's `SnapshotDate` (set by the load
run), a dimension's surrogate key (a sequence or a hash, −1 for the unknown member), SCD 2's `ValidFrom`, `ValidTo` and
`IsCurrent`, load audit columns. Today they show as not fed, and the only places for their rule are the definition or a
calculation, which asks for inputs from the same entity ("Calculate {attribute} from…"); an input chosen only to hold
the rule would fake the lineage. Found in KB: `FactBuilding.SnapshotDate` and `FactFloorArea.SnapshotDate` (no date
dimension, option B), and the four SCD 2 dimensions' keys and validity columns.

Idea: a kind "Generated by the load" (or "Technical") on an attribute, with a plain-text rule and no inputs. It counts
as fed (logical: as mapped) wherever the row's square, the card's count, the filters, the coverage and the model checks
read it, with a mark of its own on the row; the documents print it with its rule (the source-to-target mapping's "Fed
from": "Generated: {rule}"). Open: whether it is InfoMapper's (any level) or InfoCube's (dimensional only); suggested
defaults for a dimension's primary key and SCD 2's validity columns; whether a calculation with no inputs becomes this
kind (D-73 lets a calculation have none, but it does not count as fed).

### Łukasz's notes from working on KB (3 to 5 December 2026)

Notes from building KB's model. Numbered as Łukasz gave them (12 added on 4 December; 1 and 6 made precise on
5 December); "to check" marks what needs a reproduction first. Proposed for one small slice ("KB small items", 5
December): the aliases in the data dictionary (below), 8, 5, 1, 6 and 12.

#### Bugs to check

1. **Switching to aliases lags at times.** **Built in slice 46 (D-97).** No fresh page after the switch: the main thread's work after the names show went from 53 to 401 ms to none (`slice-46-acceptance.md`). Łukasz, 5 December: the names do change after "Show aliases" (D-64), but now
   and then with a noticeable lag. To measure on KB's largest canvas: the time from the check box to the screen, entity
   and attribute names, with and without card exceptions, against the existing entry "The layer switch at 30 %" (slice
   11's sitting found about 650 ms to the screen at 30 % zoom, 240 ms on the main thread). Fix only if the measurement
   shows a cause in the names' switch itself.
5. **The side panels have no white background.** **Built in slice 46 (D-97).** Slice 37 had never changed them (D-89's note). To check against the design system (slices 37 and 38's surface tokens):
   a deliberate tint or a token that resolves wrongly in KB's theme. Łukasz expects white (confirmed for the slice, 5
   December).
6. **Navigation is not smooth: the side panel flashes and text gets selected.** **Built in slice 46 (D-97).** The flash after a create and the Shift+click selection; another move that flashes is reported in Łukasz's acceptance. For a moment the details panel seems to
   show and go when moving between items and windows. Łukasz, 5 December: what bothers him is the fluency of moving
   around, and text in the panels gets highlighted as if selected for copying, as in other fields. To reproduce with a
   trace: which move (a click on a card, a line, a tab, Back; a double click; a drag that starts or ends over a panel),
   whether the flash is the panel's content changing between two selections (the late-selection fixes in
   `known-limitations.md`) or the panel itself mounting again, and which text gets selected (a panel's labels and values
   after a double click or a drag across them: `user-select` on non-editable panel text, as the canvas has).
8. **The delete's second click is unreadable for a dimension's attribute.** **Built in slice 46 (D-97).** Any attribute with a long text; the button wraps. Deleting an attribute of a dimension put a
   confirming button in the side panel that was so wide its text could not be read (the armed delete that names the
   attribute's measure, key link or InfoCube rows, `armedDeleteText`). The button needs to wrap or the text to move above
   it.
11. **The "Markdown" button blocks the page for about 206 ms (INP).** **Built in slice 46 (D-97).** The dialog opens at the click; the text is made after the paint. In KB's document editor, the click on "Markdown"
    (slice 34; the small outlined button in the top bar) showed Next.js's INP warning: its event handler blocked updates
    for about 206 ms. KB's Markdown is about 120 KB. Likely cause (assumption, to measure): the click does all the work
    before the next paint: the document tree from the snapshot (with the indexes, checks and coverage), the Markdown
    with every figure as Mermaid, and the dialog with the whole text in its box. 120 KB of text alone is not the
    expensive part; the work grows with the model and the document's sections and figures. To check in a production
    build (the dev overlay measures development code, often several times slower). If it stays above 200 ms on KB: open
    the dialog at once with "Preparing Markdown…" and build the text after the paint (or in a worker, as the renderer is
    a pure function of the tree, MT4), and measure again on KB's largest document.
12. **A new column's change to resolve stays open after the column is mapped.** **Built in slice 46 (D-97).** The cause was a parked input dropped without a word; "Already mapped: settle" for changes left open. After GEDA's re-import, `CODE.KAT_ID`
    raised "New column to decide" (on GEDA_PDM2LDM, GEDA_PDM and an untitled canvas). Łukasz then mapped it by hand,
    dropping it onto the key rows of the code entities (Directorate, Storey, Strategy…) and adding it to their existing
    mappings (D-48's "add to this mapping"), as their rules filter on it (`WHERE CODE.KAT_ID = n`). The change still
    waits on GEDA's page. D-56: a change settles itself when its question is answered elsewhere, with a resolution that
    says so; mapping the column answers "new column to decide". To check: whether a reload clears it (the page's data;
    not yet confirmed by Łukasz), whether only a new mapping settles it and not an input added to an existing one, and
    which actions the change card offers then (its "map" makes a new mapping and "Not needed" would be wrong for a used
    column, so the person has no right answer left). Fix: an input added to a mapping, by any path, settles the column's
    open "new column" change.

#### Explained, with an idea

2. **German stereotype definitions in an English workspace.** The entity panel shows a stereotype's definition (D-79),
   e.g. "Ein Geschäftsobjekt mit eigener Identität und eigenem Lebenszyklus: Kunde, Produkt, Bestellung." Built-in names
   and definitions are written in the workspace's documentation language when it is created (or, for KB, by format
   16's upgrade, definitions in its language then), and a later change of the language renames nothing (D-78,
   decision 4). Assumption, to confirm in KB's settings: KB's documentation language was German then. Today's fix: edit
   the five definitions in Metadata conventions → Entity stereotypes. The idea already in `ideas.md` ("Reset built-in
   names and definitions to a language's defaults", slice 23) would do it in one step; Łukasz's case is a reason to
   build it, and to cover classifications and stereotypes together.

#### Ideas and changes

3. **A foreign key copy follows its original's name, definition and alias.** Today a copy follows only its type and
   Personal data; its name, definition and alias are its own after the paste (D-63, D-64). Łukasz: a foreign key is
   defined once, in its master entity; in the entity where it is a foreign key its name, definition and alias should be
   read-only and follow the original, so the analyst does not repeat the same work. A change to D-63: `followOriginals`'
   `FOLLOWED_COLUMNS` gain `name`, `definition_html`/`definition_text` and `alias` for copies flagged as foreign keys
   (or for every copy, to decide); role-named keys (a fact's `ShipDateKey` from Dim Date's `DateKey`) need an exception,
   e.g. a name of their own while the definition and alias follow, or "Stop following" as today.
4. **Copy selected cards to another canvas.** A selection of entity cards (a lasso or Shift+click, with their frames
   or not) placed on another canvas of the project in one step, keeping their relative layout; the model is unchanged
   (D-04: one model, many canvases). Questions: copy frames with them, and whether the target canvas opens.
7. **Import a model from Markdown.** InfoMapper publishes a Markdown template (concepts, entities, attributes with types,
   keys, definitions and aliases, relationships, perhaps requirements); someone's model, or an AI agent, fills it, and
   InfoMapper imports it to work on. Best as the reverse of slice 34's Markdown export (one format both ways, so an export
   can be edited and imported again), with a review before anything is written and one undo step, as the source import
   does (D-55). Open: matching to existing objects (by name or an id in the file), and what an import may change.
9. **Delete removes the selected card from the canvas.** **Built in slice 46 (D-97).** On a selected entity or source card the Delete key removes the
   card from the canvas, not the object from the model (deleting from the model stays in the menus and panels, D-47).
   One undo step, with the toast's Undo; several selected cards at once.
10. **Bring the mapped entity onto the canvas from the right panel.** *Done in slice 47 (D-98): a row's icon in "Comes
    from", "Feeds" and InfoCube's feed lists and the mapping panels' trace pills place the other end or show it.* It was left for a later slice (Łukasz, 5 December 2026), to be designed together with his idea "Show on canvas" in every panel. The entity panel's "Feeding sources" and the table
    panel's "Feeds entities" already place a card beside the selected one on a click, with "Add the N missing" (slice
    1b). To check with Łukasz where he looked: probably an attribute's or a column's panel, or a mapping's panel, which
    name the other end without a way to place its card. The same click there (and the right panel's drag, the slice 1b
    idea "Feeding sources: drag from the panel onto the canvas").

### Aliases in the data dictionary (Łukasz, 3 December 2026)

A data dictionary cannot print aliases today: its entity fields (Stereotype, Definition, Mapping coverage,
Requirements, Relationships) and attribute columns (Attribute, Type, Keys, Nullable, Personal data, Definition, Mapped
from, Calculation, Requirements) have no alias, and D-80 prints names as the model has them. Aliases (D-64) show only on
the canvas and in the search. Łukasz sees it as a missing function: a dictionary for the business needs the business
names. KB's model has its aliases now (5 December), so this is first in the "KB small items" slice.

**Chosen direction (option A), built in slice 46 (D-97):** an "Alias" field above each entity's table and an "Alias" column among the attribute
columns, both optional like the other fields and columns, off in existing recipes (an option added later has a
default, D-81) and on in the "Data dictionary for the business" preset (confirmed by Łukasz, 5 December). An empty alias
prints nothing. In all three dictionary layouts; labelled in English, Polish and German.

**Later (option B, not chosen now):** a document-level names switch ("Names", "Aliases", "Both" as `Alias (Name)`),
as the canvas's two check boxes, for entity headings, the source-to-target mapping and the figures too. With it, decide
what prints for an empty alias (the name, unmarked, or marked: slice 11's "Marking a shown name that stands in for a
missing alias").

### Source import: findings from KB's GEDA snapshot (3 December 2026)

Found while checking `geda_snapshot_2026-12-03.csv` before importing it into KB: Oracle, schema `GEDA`, 11 tables, 119
columns, 19 declared foreign keys. The re-import replaced a mock of GEDA built from the view `V_MIS_GEBAEUGE_GESCHOSS`.

#### A readiness check in the import's review (or in the model checks for sources, D-75's "Source-side checks")

Hints, not blockers; each linking to the table or column:
- **`*_ID` columns without a declared foreign key.** GEDA has eight: `GEBAEUDE.TECHNISIERUNGSGRAD_ID`,
  `GEBAEUDE.ERDBEBENSICHERHEIT_ID`, `STRATEGIE.TAETIGKEIT_ID`, `STRATEGIE.STRATCODE_ID`, `RAUMTYP.KLASSE_ID`,
  `RAUMTYP.FLAECHENTYP_ID`, `RAUM.CLUSTER_ID`, `CODE.ZUSATZ_ID`. Probably references to `CODE` (assumption, to confirm
  with the source's owners). A later step: an "inferred" `source_relationship.kind` beside `declared` (the column has room
  for it), drawn dashed or grey on the canvas.
- **A column the source's comment marks as no longer needed** (`GEBAEUDE.EINMIETUNG`: "Feld wird nicht mehr benötigt.").
  Suggest slice 7b's "Not needed" for it.
- **Inconsistent classifications across tables:** `TECH` on `ERFASSER` and `ERFASSUNGSDATUM` in `GEBAEUDE` and `RAUM`,
  but not on `RAUM.MUTIERER` and `MUTATIONSDATUM`, which play the same role. A hint when columns of the same name or
  pattern carry different classifications.
- **A table without a table comment** (`KATEGORIE`).
- **Personal data in audit columns:** `ERFASSER` and `MUTIERER` hold user ids (VARCHAR2(10)); suggest Personal data
  (`PII`) for such columns, as the review suggests Business key today.

#### Business key and Link key suggestions

The review suggests Business key for the only primary key column of a table with no business key (D-55). In GEDA that
is a surrogate id in every table but `GEBAEUDE` (`CODE_ID`, `DST_ID`, `GEM_ID`, `RAUM_ID`, `KATEGORIE.KAT_ID`…), while
the business keys are other columns (`GEMEINDE.BFS_NR`, `DIENSTSTELLEN.KOSTENSTELLE`, `RAUM.RAUM_NR` within its
building). In Data Vault 2.0 mode it suggests Link key for foreign keys into reference tables (`CODE.KAT_ID`,
`STRATEGIE.BEREICH_ID`, `STRATEGIE.STATUS_ID`), which are references, not links between hubs. Ideas: no BK suggestion
for a numeric `*_ID` primary key that other tables reference (or a candidate from the comments or a unique index
instead); no Link key suggestion for a foreign key into a table classified as Reference data (`T_REF`); in Data Vault
2.0 mode, a hint for a table with no business key at all.

#### A generic code table (role-playing references)

Eight foreign keys point to one generic `CODE` table (`DIREKTION_ID` twice, `KRANKENANSTALT_ID`, `STOCKWERK_ID`,
`BODENBELAG_ID`, `STOREN_ID`, `BEREICH_ID`, `STATUS_ID`), with `KATEGORIE` as its discriminator. In the logical model
each role is its own list. Ideas: recognise such a table (Reference data, `T_REF`, with a discriminator column) and
offer "one reference entity per role" when mapping; record each column's code group (the mock's comments held them:
Direktion, Stockwerk, Strategie); role names per end for source relationships; InfoCube lookups (slice 18) through the
role. KB's mappings show the need for **a source filter at the entity level**: each code entity (Directorate, Storey,
Strategy…) filters `CODE` by `KAT_ID`, today written only in its key's mapping rule, in three different styles. A
column read only in a rule's text is not an input, so `CODE.KAT_ID` showed as used by nothing until it was added as an
input to each key's mapping; an entity-level filter would name the column it reads.

#### Source comments overwritten by a re-import

A re-import replaces a column's comment (the source owns it, D-55). Replacing GEDA's mock, it dropped comments with
business content (area type codes on `RAUMTYP.FLAECHENTYP_ID`, code groups, "Zweckbestimmung"). Idea: in the review,
for a comment the import empties or replaces, offer "keep the old comment as a note" (notes are the modeller's and
never overwritten).

#### Redundant paths as a data quality rule candidate

`RAUM` refers to `GEBAEUDE` directly (`GEB_ID`) and through `GESCHOSS` (`GESCH_ID` → `GESCHOSS.GEB_ID`). A check that
finds two paths between the same tables could propose a data quality requirement
(`RAUM.GEB_ID = GESCHOSS.GEB_ID`), linked to both columns.

#### Smaller

- **Foreign key names that do not match their table** (`FK_HISTORY_BEREICH`, `FK_HISTORY_STATUS` on `STRATEGIE`):
  a hint of a renamed table, useful for lineage notes.
- **Coded values in comments** (`VERWALTUNGSVERMOEGEN`: "1=… | 2=… | 3=…"): read them as the column's allowed values
  (a domain), a candidate for a validation rule.
- **LOB columns missing after a re-import** (`GEBAEUDE.ANSICHT`, `SITUATIONSPLAN`, blob): some catalog exports leave LOB
  columns out; the review could say so when only LOB columns go missing.

### "Show on canvas" in every panel (Łukasz, 5 December 2026)

*Done in slice 47 (D-98).*

Named by Łukasz in his answers to slice 46's step 1: every panel that names a model object (an attribute's, a column's,
a mapping's, a requirement's) offers to show it on the canvas, placing its card when it is not there; to be designed
together with note 10 above.

## Left by slice 46 (KB small items, D-97)

- **The held panel names what it waits for:** while a newly made item's row is on its way, the details panel keeps the
  panel shown before (at most 3 s); a short line ("Opening new_attribute…") could say the next one is coming.
- **Parked inputs per column, not per mapping:** a mapping keeps one parked input; a second "Add to mapping" while one
  waits replaces it (and says so). Several waiting columns, each with its place in the rule, would let a rule read them
  all before one save.
- **The Delete key on a live canvas's several cards:** removing several labelled cards at once (each takes its label
  off) in one step, as the menu could too.


## Left by slice 44 (responsibility and catalog editors, D-96)

- **Members without a workspace role:** a person who belongs to an organization only to read its catalog or to be a
  catalog editor (today a member needs a role in one of its workspaces, slice 33's P7).
- **Notifications to owners and stewards** when their items change, or a proposal comes (InfoCatalog 3).
- **An organization's own change log:** organization settings (catalog editors, the password) recorded where an
  organization's owners and admins can read them, not in one workspace's log.
- **Owners, stewards and tags in the exports** of the results and the lineage table. *Done in slice 45 (D-99).*
- **A name's own suggestions control** in place of the browser's `<datalist>`, with the match highlighted and the
  members told apart from the names used.

## Left by slice 45 (completeness and filters, D-99)

- **Weights per check** and a score across checks (today every check counts one).
- **Completeness in InfoMapper's own screens** (a card's mark, the entity panel) and for more kinds (source systems,
  mappings, relationships, concepts, InfoCube's objects).
- **Managing the tag list:** renaming and merging tags across the organization's entries.
- **"Personal data covered by a rule" through the entity:** a Data quality rule linked to an entity covers none of its
  attributes today (slice 4b-1's scope rule); whether a rule on the entity should count for its personal-data attributes.
- **Saved filters** (the prototype's "Saved filters ▾").

## Łukasz's notes from working on KB, continued (5 December 2026; appended by slice 47)

Numbered after the notes of 3 to 5 December (1 to 12); Łukasz gave them as 12 and 13.

13. *Done in slice 47 (D-98).* **From a model check to the object on the canvas, and "Show on canvas" in every panel.** Łukasz: when the project
    home's model checks (D-75) list a problem, a click should select the object on the canvas at once. And as he often
    jumps between objects, the right panel should always have a **"Show on canvas"** button that moves the view to the
    object, so he sees at once what it is about.
    - *To check first:* what a check line's click does today. D-75: "Each opens what it names"; "a line without a
      canvas that shows its entities opens the project's first canvas"; slice 4a's rule that a go-to link to an element
      whose card is not on the open canvas opens its panel only. Łukasz's experience suggests the object is not
      selected or not brought into view.
    - **The idea:** a check line opens the canvas that shows the object (the one with most of it, as slice 4b-2's rule
      for requirements, item 23), selects it, centres it and flashes it (as a found attribute's row, D-72); a row-level
      object (an attribute, a column) shows its row, opening a collapsed card or a row filter as the search does.
    - **"Show on canvas"** at the top of every element panel (entity, attribute, source table, column, mapping,
      relationship, fact, dimension, requirement card): on this canvas, centre, select and flash it; not on this canvas,
      the panel's existing "Add to this canvas" stays, and the button offers the canvases that show it (the panel's
      canvas list) to open there. A move of the view only: no undo step, a place in the history (D-38) as other
      navigation.
    - Open: whether "Show on canvas" also zooms (to a readable zoom when the view is far out), and a keyboard shortcut.

14. *Done for Help 1 in slice 48 (D-100, D-101, AD-46); Help 2 to 5 follow (below, "Left by slice 48").* **Examples behind the app's terms, and an example model to learn from.** Łukasz: the app's terms (Direct copy,
    Transformation, …) as small links to a worked example on a page of its own; and a simple example model (4–5
    entities, a few sources, use cases from the database model through the LDM to InfoCube) that the examples point to.
    - **Terms that would get a link** (a first list): a mapping's kinds (Direct copy, Transformation; InfoCube's
      Lookup), a calculated attribute, a business key, a foreign key copy and "Stop following", a relationship's
      cardinality and roles, mapping statuses and four-eyes, changes to resolve, classifications (BK, PII, TECH, Link
      key…), stereotypes, a fact's type, grain, additivity (Additive, Semi-additive, Non-additive), a dimension's SCD
      type, unknown member, outrigger, junk dimension, aggregate and factless fact, coverage.
    - **The link:** a small "?" or "Example" next to the term in the panel (the segmented control's label, a section's
      title), opening the help page in a new tab (*assumption*), never a modal over the work.
    - **The example model:** the demo's "Retail Co – DWH" already has a logical model, sources and a Sales star with
      Order date and Ship date (slices 15b to 22): step 1 of such a slice checks whether it covers the use cases or a
      small new one is clearer (Łukasz suggests 4–5 entities). Each help page shows the case on that model (a
      screenshot or a live link "Open in the example workspace", read only for the reader).
    - Open: where the pages live (inside the app as static pages, or a documentation site), the languages (English,
      Polish, German, as the app's labels), who writes the texts, and how a page stays in step with the app (the
      examples drawn from the demo's seed so a changed rule shows).

## Left by slice 47 (navigation to the canvas, D-98)

- **A keyboard shortcut for "Show on canvas"**, with a shortcuts sheet (PRD section 9).
- **A canvas in a second window** to jump in while the first stays (PRD section 9). **Done** by slice 60 (D-105, AD-48):
  «Open in a new window» in a canvas tab's menu, the windows following each other's changes.
- **Dragging the other end from a panel onto the canvas** (slice 1b's "Feeding sources: drag from the panel onto the
  canvas"), beside the icon's click.
- **A flash for a line:** a shown mapping or relationship is selected, not flashed; a short pulse along its path could
  say where it is when both ends are far apart.
- **"Show on canvas" for a source system:** the canvas with most of its tables, its tables fitted (slice 42's "Open in
  InfoMapper" opens the first such canvas).

## Left by slice 48 (Help 1, D-100, D-101, AD-46)

The help slices after Help 1 (the topics still to come and the notes for them are in `docs/help/README.md`):

- **Help 2:** chapter B (Sources), the rest of C (The logical model) and D (Mappings): 24 topics; the example gains
  Weather and the City Mobility Report.
- **Help 3:** the rest of G (InfoCube): 11 topics; the example gains four new facts.
- **Help 4:** E (Requirements), F (The canvas and the working layer), H (InfoDocumenter) and I (Baselines): 24 topics;
  the example gains documents, a baseline, labels and a second import file.
- **Help 5:** J (InfoCatalog), K (People, roles and settings) and L (A Data Vault 2.0 reading): 16 topics; InfoCatalog
  over the example.
- **Later:** Polish and German texts (H1.1).
- **A reader's panels without editing hints** (noted on 8 December 2026, not decided): a reader's panels, the example's
  among them, still show hints written for those who can edit, such as "Use the Note tool…" (`docs/known-limitations.md`).

## A report entity reads attributes of several entities (Łukasz's voice, 8 December 2026; appended by slice 48)

A customer or a regulator wants one wide table mixing grains (one row per station and month: rentals, revenue,
availability, repairs, weather); in the logical model it is an Informative entity. Today 'Calculated from' takes inputs
of the same entity only and there is no logical-to-logical mapping, so such a report is mapped from source columns and
its lineage reaches the columns, not the logical entities it is built from. The idea: an attribute calculated from
attributes of other entities, through relationships, so lineage and impact analysis show the report's logical inputs.
The help example's 'City Mobility Report' (Help 2) changes with it. Not: reports built on facts and dimensions (done in
the DWH or the reporting tool).
- **InfoCatalog's type at 12 px** (slice 49, before the merge): ui:check's whole-page reading finds InfoCatalog's
  screens (the results' heads and kinds, the drawer's headings and lineage, the lineage table's small lines and chips,
  `src/ui/components/drawer.tsx`, `data-table.tsx`) at 10.5 to 11.5 px; D-102's rule was measured on slice 49's screens
  only. A later design slice brings them to 12 px and adds InfoCatalog to the rule.
  **Done** by `fix/12px-panel-and-catalog` (11 December 2026): every InfoCatalog text at 12 px, 0 under 12 px on its
  screens at 1,440 px light and dark.
- **Read-only fields that look editable** (Claude, from a check of the help's example in slice 50, 11 December 2026): In a
  read-only workspace (a Reader, a guest, the help's example) some panel fields still look editable, e.g. a source
  table's Note; they should look read-only, as the example's document controls do.
- **D-50's hint is not built** (Claude, slice 52 step 1, D-D4; 11 December 2026): D-50 decides that a combined mapping
  using columns from different source systems gets a Data Vault 2.0 hint (suggest a business rule in a later layer), but no
  code draws it. The help's example would show it on City Mobility Report.rainy_days (WEATHER's DAILY_WEATHER and
  BOOKING's STATION in one mapping). The help says nothing about it until it is built.
- Focus on a requirement follows lineage into InfoCube facts (a requirement on Rental lights Fact Rental); found in slice 55, D-S1.
- A working label's description (e.g. the ticket's title beside GDPR-3); found in slice 56, D-S4.
- New document picks at most 50 canvases and says which it left out, and a stored section over the limit builds its first 50 with a note instead of failing the document; found in slice 57, F13.
- A Data Vault reading of the logical model: hubs from entities with business keys, links from relationships, satellites by source and change rate; found in slice 59, D-K2 (Łukasz's methodology: decision rounds first).
- «Organization access» does nothing online (development sign-in only): hide the box online and refuse its action; found in slice 59, F2.

## Left by slice 61 (the model export, D-106, AD-49)

- **Additions within `model/v1`**, each an optional field, as `docs/formats/model-v1.md`'s "Left out" table lists them:
  a requirement's coverage, a mapping's type check, InfoCube's type conflicts, outriggers and the unknown member's
  defaults, a requirement's owner (if a decision allows names), `missing_since` and `retired_since`, the model checks, open
  changes to resolve. Each raises `format_revision` and gets its changelog line.
- **A dbt generator** from a `model/v1` file (sources, models, tests for keys and not-null), outside the app or as an
  InfoCube channel, after the physical conventions (the generator idea above).
- **A public address for the schema** (`$id` is `infomapper:model/v1` today), when a reader outside the app needs to
  resolve it.

## Left by slice 62 (the logical model's import, D-107, AD-50)

- **InfoCube's part in the import** (`cube:`, `ldm/v2`, round L), and a model/v1 file's sources and requirements.
- **The round trip:** re-import a changed file, see what changed and decide (the "What comes next" card, D-S15): match by
  id or name and update instead of creating `_IMP` copies.
- **Make a model/v1 file's own stereotypes** that the workspace lacks, instead of mapping them to its first.
- **A translated example** in the template and the instructions, in the workspace's documentation language (the example
  is English in every language today; step 2's call 7).
- **XMI from Enterprise Architect** through the same plan and review.
- **A public address for the template and `ldm/v1`'s schema** (`$id` is `infomapper:ldm/v1`).
- **Toasts under modal dialogs elsewhere:** the source import's refusal and `ExportDialog`'s Copy answer are toasts under
  their modal; their own `fix/` branch after slice 62's tag (Łukasz, 17 December 2026; acceptance doc §18).

## From slice 63 (naming rules, 17 December 2026)

- The «Naming rules» box warns when a key suffix cannot fit the attributes' style (`_id` under PascalCase): today the line
  simply offers no proposal.
- Naming rules for relationship roles (D-68), for source tables and columns, per stereotype (D-79's «later»), and an
  organization's default rules (D-78's «later»).
- «Fix all» for one rule's lines, one undo step; regular expressions; singular names.
- A rename that also renames the copies of an attribute (they keep their own names today) and texts that name it.
- InfoDocumenter's conventions section printing the rules in words (D-S10 b).

## Left by slice 66 (more model checks, 24 December 2026)

- **«Create dimension from this…» keeps the business key mark** of the attributes it copies. Today every new dimension gets the line
  «Dimensions without a business key» until somebody marks its key.
- **«Accepted, with a reason»**, stored on a check's line: today a deliberate exception stays a line, and the reason goes into a note.
- **The two rule checks for InfoCube's dimensional mappings:** «Rules that cannot run» and «Direct mappings that keep a rule», with
  «Remove the rule». A dimensional mapping keeps its rule after a switch in the same way.

## From slice 65 (agents read a model over MCP, 23 December 2026)

- A clean-up of the agents' call log: `agent_call` on Postgres and the local `<data file's name>.agent-calls.jsonl` only grow
  (how long to keep a call, and what removes it).
- An agent that proposes changes for review (the portfolio's «Your own AI agent»): writes nothing by itself, a person accepts.
- A person's name in «Last reads» as a link to their calls, and the whole log for owners and admins.
- A workspace's owner ending other people's access for one workspace without turning agents off for everyone.
- A clearer refusal for a revoked or expired token (Łukasz's acceptance, 23 December 2026): Claude Desktop says only «Server
  "infomapper" unavailable». `mcp-remote` 0.18.0 passes a refusal's text to the client during a session, but not when it starts:
  then it ends and the text stays in its log (tried with a stub, `docs/prd/slice-65-acceptance.md`, section 9). So a text in
  `/mcp`'s 401 helps only a chat that is already open; the first connection needs the extension below.
- «Download the extension for Claude Desktop» in the token dialog (a `.mcpb` file, a Desktop Extension): connecting without
  editing JSON, without installing Node.js and without looking for the config folder. Its own bridge could also say that a token
  is revoked or has expired. Why, from the acceptance: the config folder of Claude Desktop from the Microsoft Store is not
  `%APPDATA%\Claude` (it was `%LOCALAPPDATA%\Claude-Data\claude_pzs8sxrjxfjjc`), «Developer» was not in its Settings, and the
  file already held the app's own settings, which pasting the whole config over it would lose.

## Left by slice 69 (any AI tool, the modelling rules, 26 December 2026)

- **Claude's own connectors, with the token as a header,** after slice D (production): Claude's web app and its mobile apps
  reach a server on the internet only, so they need an address without Vercel's protection. To check then: whether a
  connector takes a header of one's own, or needs a sign-in (OAuth) from InfoMapper.
- **A workspace's own rules for agents, at levels:** general (InfoMapper's), organization, workspace, person; which level
  wins, who edits each, and how an agent says which rule it followed. Today the workspace's «Metadata conventions» are the
  one place.

## Found by the agent in the demo data (slice 70's trial with a real key, 27 December 2026)

- **Both approved rules for `customer_key` look up Dim Customer by `customer_id`,** which Dim Customer does not have. The demo's
  rules or its dimension need the attribute the lookup reads.
- **REQ-104 divides the discount by 100 and `Fact Sales.net_amount` does not.** The requirement and the rule should say the same.

## Left by slice 70 (the chat «Ask the agent», 27 December 2026)

- **Another AI provider** in the chat, OpenAI first («Coming later» stands in the dialog): a second file behind the same interface. To check then: whether its API may
  be called from a browser with a person's own key.
- **Rules at levels:** organization, workspace and project beside InfoMapper's general ones, for the chat and outside tools alike; which level wins, who
  edits each, and how an answer says which rule it followed (the same idea stands under slice 69).
- **Recording decisions:** why the model is as it is (this key and not that one, this source and not the other), written where the agent reads
  it, so it neither asks again nor advises against a decision already taken.
- **Claude Desktop against the preview:** outside tools do not reach `dev`, because Vercel's protection answers first. To look at again with production, or if Vercel
  offers a way in for one path or one tool that does not open the whole deployment.
- **Fewer tokens per question on a large model:** measure first what a question about the whole model reads and what is sent again with every step, then decide
  what to shorten (about 1 million tokens for three questions on a large model, 27 December 2026).
- **The token count under an answer frightens more than the cost justifies:** show the repeated part, which is cheaper, in the line itself and not only behind a
  click (it would change D-S4 of slice 69).
- **Findings of the agent that the app's checks do not see could become checks** (D-75, D-112):
  - a rule that looks up a dimension by an attribute the dimension does not have;
  - a mapping that can give an empty value for a key;
  - a foreign key that copies another foreign key instead of the key itself.
