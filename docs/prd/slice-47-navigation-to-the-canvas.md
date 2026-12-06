# Slice 47 – Navigation to the canvas

Status: **proposed** (5 December 2026); **decisions N1.1 to N1.4 and the acceptance criteria accepted by Łukasz on 5
December 2026**. From Łukasz's notes 10 and 13 and slice 46's deferred Q8 item. **Light path** (CLAUDE.md, "The slice
cycle", 2) as an assumption: no data model change, no local file format, no migration, no change to how the canvas draws
its cards and lines (only the view moves, a card flashes as a found row already does). Step 1 confirms the path.
Branch `slice/47-navigation-to-the-canvas`, from `dev`. PRD file: `docs/prd/slice-47-navigation-to-the-canvas.md`; step 1
writes `docs/prd/slice-47-acceptance.md`. Test regime: CLAUDE.md, "Testing". **The slice number is an assumption** (45 is
planned for InfoCatalog; step 1 confirms the next free number).

**Files in Łukasz's Downloads folder** (The slice cycle, 3): this PRD and `ideas-to-append-after-slice-46.md` (notes 13
and 14, collected after slice 46's hand-over; SHA-256s given in the prompt). **No prototype change** (Łukasz, 5
December): the button and the clickable other ends follow patterns the prototype has (the feeds lists' click and drag,
`placeNear`, the panels' canvas list, "Add to this canvas").

Written from the decision round N1 (`claude/navigation-decision-rounds.md`, not in the repository; this PRD quotes what
it needs), Łukasz's notes, decisions D-28, D-34, D-38, D-47, D-72, D-75, slice 1b's feeds and slice 4b-2's items 16 and
23; **without reading the code**. Facts and assumptions are marked; every assumption is checked in step 1.

## 1. Why

Łukasz jumps between objects all day: from a model check to the attribute it names, from a mapping to its source table,
from an attribute to the column that feeds it. Today a panel names the object but does not take him to it on the canvas,
a model check line does not always select what it names, and bringing a mapping's other end onto the canvas means
searching the left panel. The canvas is where he understands the model; every object should be one click away from it.

Decisions taken before this PRD (Łukasz, 5 December 2026, round N1):
- **N1.1 Not on the open canvas:** "Show on canvas" opens the canvas that shows the object (the one with most of it, as
  slice 4b-2's rule for a requirement, item 23), then selects and centres it. Not a list to pick from; not adding the
  card to the open canvas (the panel's "Add to this canvas" stays for that).
- **N1.2 Zoom:** kept, unless too small to read; then 100 %.
- **N1.3 Panels:** every element panel: entity, attribute, source table, column, mapping, relationship, fact, dimension,
  requirement.
- **N1.4 The other end:** in an attribute's, a column's and a mapping's panel a click on the other end places its card
  beside the selected one, as "Feeding sources" does; when the card is on the canvas already, the click shows it.
- **No prototype change; the acceptance criteria S47-01 to S47-07** as in section 6.

## 2. What to build

### "Show on canvas" (S47-01 to S47-03)

- **The button** at the top of every element panel (N1.3), beside the kind line or the name (*assumption*), labelled
  "Show on canvas", for everyone who can open the panel (readers and reviewers too: it moves the view, it writes nothing).
- **On the open canvas:** the view centres on the object, the object is selected (its panel stays) and flashes, as a
  found attribute's row does (D-72). A row-level object (an attribute, a column) shows its row: a collapsed card or a
  row filter that hides it is opened as the search does (D-72: one undo step, for editors; *assumption:* for readers and
  reviewers the view shows the card without changing it, step 1 says what the search does for them).
- **A mapping** shows both ends (the view fits the source row and the target row; *assumption:* the line selected); a
  **relationship** both entities; a **requirement** its card (slice 4b-2).
- **Not on the open canvas (N1.1):** the canvas that shows it best opens, then the object is shown as above.
  - *Best canvas, proposal (step 1 checks against slice 4b-2's rule and what the page knows):* an entity, fact,
    dimension or table: a canvas with its card; an attribute or a column: a canvas with its card; a mapping: a canvas
    with both ends, else one; a relationship: both entities, else one; a requirement: slice 4b-2's item 23. Among
    equals: the open project's canvases first, then the canvas opened last.
  - *Other projects (assumption):* only the open project's canvases are candidates; when none shows the object but a
    canvas of another project does (a canvas may be in several projects, D-28), that one opens, the tooltip naming the
    project.
  - The tooltip names the canvas that will open ("Opens {canvas}").
- **Nowhere:** the button is disabled with its reason ("Not on any canvas."), next to the panel's existing "Add to this
  canvas".
- **Zoom (N1.2):** kept when the object is readable at it; below a threshold, 100 %. *Assumption: 60 %; step 1 proposes
  the threshold from the canvas's own rules (the zoom where names stop being drawn or become unreadable).* Moving the
  view does not re-render the canvas's cards (AD-24: `setViewport`).

### Model checks (S47-04)

D-75: the project home lists the checks after Model consistency, the details panel has a group, and the panels have a
box; "Each opens what it names"; "a line without a canvas that shows its entities opens the project's first canvas".

- A check line's click, on the project home, in the details panel's group and in a panel's box, does what "Show on
  canvas" does for the object it names (the best canvas, selected, centred, flashed; a row's row).
- Step 1 says what a line does today and why Łukasz did not see the object selected (Q1).

### The other end (S47-05)

Slice 1b: the entity panel's "Feeding sources" and the table panel's "Feeds entities" place the other card beside the
selected one on a click (sources to the left, entities to the right), "Add the N missing" for all, and on a live canvas
one card at a time (each gets the label first, D-26).

- **The attribute panel:** the source columns its mappings read (InfoCube's dimensional attribute: the logical
  attributes that feed it; a logical attribute: also the dimensional attributes it feeds).
- **The column panel:** the attributes it feeds.
- **The mapping panel:** its source columns and its target attribute (InfoCube's dimensional mapping: its logical
  inputs and its target).
- **A click on one of them:** when its card is not on the open canvas, it is placed beside the selected card, on the
  side "Feeding sources" uses, one undo step, for those who may edit the canvas; when it is on the canvas, the click
  shows it (as "Show on canvas"). Readers and reviewers: the click shows it when on the canvas and opens its panel
  otherwise (*assumption*, as slice 4a's go-to link).
- The rows look as the feeds lists' rows (the dot for "on this canvas", the title "Click to place it next to this card"
  or "On this canvas. Click to show it.").

### History (S47-06)

Every jump (a "Show on canvas", a check line, a shown other end, another canvas opened) is a place in the browser's
history (D-38): Back returns to the canvas, view and selection before it. The jump itself is no undo step; a card placed
by N1.4, or a card opened by D-72's rule, is one.

### Not in this slice

A keyboard shortcut for "Show on canvas" (later, with a shortcuts sheet); a canvas in a second window; dragging the other
end from the panel onto the canvas (`ideas.md`, slice 1b's "Feeding sources: drag from the panel onto the canvas");
help and examples (note 14, its own slice).

## 3. Data model

**None.** No migration, no local file format, no new table or column. Placing a card writes a `canvas_item` as the feeds
lists already do.

## 4. Sources

- Decisions: D-26, D-28, D-34, D-38, D-47, D-72, D-75, AD-24; slice 1b's feeds lists; slice 4a's go-to links; slice
  4b-2's items 16 ("Add to this canvas") and 23 (the canvas with most of a requirement).
- `ideas.md`: notes 10 and 13 (10 appended by slice 46; 13 in `ideas-to-append-after-slice-46.md`), slice 46's
  follow-ups.

## 5. Steps

Stop after each step; wait for Łukasz.

1. **Reconnaissance and check.** Copy this PRD and `ideas-to-append-after-slice-46.md` from Downloads into the repository
   (the PRD into `docs/prd/`, the ideas into `docs/prd/slice-47-ideas-to-append.md` until the closing) and check both
   with `cmp` and SHA-256 (stop if either differs). Answer Q1–Q8 in `slice-47-acceptance.md`: facts with file and line,
   where the PRD is wrong or costs more, a proposal for each item; the plan for step 2; the path confirmed. Reproduce on
   the demo, never KB. No application code.
2. **Build, check and close.** The items, unit and e2e specs (a spec per criterion), `npm run ui:check` (the button and
   the other ends' rows in every panel, 1,280 to 1,920 px, light and dark), lint, typecheck, `npm test`, the full run;
   the docs and decisions quoted in full (section 8); the manual acceptance steps; the ideas file's entries appended to
   `docs/ideas.md`, note 13 marked done. **Stop** for Łukasz's acceptance (on the deployed dev after the merge, as slice
   46, if he says so). Merge into `dev` and tag only on his command.

## 6. Acceptance criteria

Łukasz's criteria (accepted 5 December 2026).

| ID | Criterion |
| --- | --- |
| S47-01 | **Show on canvas.** Every element panel (entity, attribute, source table, column, mapping, relationship, fact, dimension, requirement) has "Show on canvas". On the open canvas it centres, selects and flashes the object; an attribute or a column shows its row, opening a collapsed card or a row filter that hides it. |
| S47-02 | **Another canvas.** When the object is not on the open canvas, the button opens the canvas that shows it best, the tooltip naming it, and shows the object there. Not on any canvas: the button is disabled with its reason. |
| S47-03 | **Zoom.** The zoom stays, unless it is too small to read the object; then it becomes 100 %. |
| S47-04 | **Model checks.** A check line's click, on the project home and in the panels, works as "Show on canvas" for the object it names. |
| S47-05 | **The other end.** In an attribute's, a column's and a mapping's panel, a click on the other end places its card beside the selected one (one undo step); when the card is on the canvas already, the click shows it. |
| S47-06 | **History.** Every jump is a place in the browser's history: Back returns to the view before it. The jump itself is no undo step. |
| S47-07 | **Nothing breaks.** No data model change; every earlier e2e test passes unchanged or is listed with its reason; CI and the full run before the merge, with the highest heap peak. |

**Manual acceptance** (Łukasz, on KB): "Show on canvas" from an attribute on another canvas (the right canvas opens,
the row flashes); from a collapsed card's attribute; at 25 % zoom (100 %) and at 80 % (kept); a mapping and a
relationship; a requirement; an object on no canvas (disabled); a model check line on the project home; a mapping's
source table placed beside from its panel, then the same click showing it; Back after each jump; as a reader if a
reader account exists.

## 7. Questions for step 1

- **Q1. Model checks today.** What a check line's click does on the project home, in the details panel's group and in a
  panel's box; why Łukasz did not see the object selected; what changes.
- **Q2. The best canvas.** What the canvas page knows about the other canvases' items (the project home reads them for
  its thumbnails; does the canvas page?), the cost of finding the best canvas for each kind (a read on the click or data
  already on the page), slice 4b-2's rule reused, the tie-break, other projects (D-28).
- **Q3. Showing.** The existing pieces: D-72's found row (flash, opening a collapsed card or a row filter, its undo
  step), centring (`setViewport`), selection after a canvas opens (D-38's places), what a reader or reviewer gets; a
  mapping's and a relationship's view (fit both ends).
- **Q4. Zoom.** The threshold from the canvas's rules (where names stop being drawn), 100 % or a fit when the object is
  larger than the view at 100 % (a large card).
- **Q5. The other end.** Every panel list that names another object (attribute, column, mapping; InfoCube's dimensional
  attribute and mapping), what each row does today, the feeds lists' code reused (`placeNear`'s side and spacing), live
  canvases (D-26), rights.
- **Q6. The button.** Its place in each panel (the panels' headers differ), the label, the tooltip, the disabled
  reason; the earlier specs and `ui:check` findings it may change.
- **Q7. History.** How a jump enters D-38's history, Back across a canvas change, a jump while a save is on its way
  (slice 46's held panel).
- **Q8. Risks.** The full run's part for `e2e/slice-47/`; the canvas's commit counts on a jump (the element guard;
  no measuring sitting, as nothing is drawn differently, unless step 1 finds otherwise); anything that changes the light
  path.

## 8. Decisions (proposals) and docs

Quoted in full at the closing for Łukasz's approval; proposals for step 1 to correct.

- **D-xx (new, the next free number): Navigation to the canvas** (slice 47): "Show on canvas" in every element panel,
  the best canvas per kind and its tie-break, the zoom rule, the model checks' lines, the other end placed or shown from
  an attribute's, a column's and a mapping's panel, every jump a history place; N1.1 to N1.4.
- **Notes:** D-72 (the found row's showing reused), D-75 (a check line goes to its object), D-38 (the jumps' places),
  D-34 or slice 4b-2's note (the best canvas shared with requirements), slice 1b's feeds lists (the same click in more
  panels).
- Docs: `decisions.md`, `ideas.md` (note 13 done; note 14 kept for its own slice; the drag from the panel still later),
  `inventory-prototype-vs-app.md` (the button, which the prototype lacks), `known-limitations.md`, README if needed.

## 9. Left for later

A shortcut; a second window; dragging the other end from a panel; help and examples (note 14); everything else in
`docs/ideas.md`.
