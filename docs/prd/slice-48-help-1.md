# Slice 48 – Help 1: help pages, the "?" and the bike rental example

Status: **proposed** (8 December 2026); **decisions H1–H5, the coverage map, prototype iteration 13b and the acceptance
criteria AC-1 to AC-6 accepted by Łukasz on 8 December 2026**. From Łukasz's note 14 ("Help and examples"). **The path
is an assumption: full** (CLAUDE.md, "The slice cycle"): a new kind of place in the app (an example that belongs to no
organization), new pages, a new test and a Definition of Done rule; no migration is expected, but step 1 says whether
the example's model needs one. Branch `slice/48-help-1`, from `dev`. PRD file: `docs/prd/slice-48-help-1.md`; step 1
writes `docs/prd/slice-48-acceptance.md`. Test regime: CLAUDE.md, "Testing". **The slice number is an assumption** (the
next free number after 47; step 1 confirms it).

**Files in Łukasz's Downloads folder** (The slice cycle, 3): this PRD and the prototype
`infomapper-infocatalog-prototype.html`, iteration 13b, SHA-256
`e71396aefa1aae7a6eeb9fe627728ee804dc77bbd8a4625cfc6db40705c7bc6b` (its `HELP` module, `bikeModel()` and the help CSS
are the source of the texts, the example and the look). SHA-256 of this PRD: given in the prompt.

Written from the decision rounds H1–H5 (`claude/help-examples-decision-rounds.md`), the coverage map
(`claude/help-coverage-map.md`) and the criteria (`claude/help-1-criteria.md`), none of them in the repository: this PRD
quotes what it needs. Written **without reading the code**. Facts and assumptions are marked; every assumption is checked
in step 1.

## 1. Why

InfoMapper has grown to many features and modules: mappings of three kinds, InfoCube's facts and dimensions, baselines,
InfoDocumenter, InfoCatalog. A new user, or Łukasz's colleagues, meet terms such as "Several inputs", "Unknown member" or
"Four-eyes approval" in a panel with no explanation and no example. Łukasz's note 14 asks for the app's terms as small
links to a worked example on a page of its own, and one example model the examples point to. Round H4 widened it: the
example documents **the whole of InfoMapper**, as the app's self-documentation, and **help goes with development**.

Help 1 builds the mechanism and the first 22 topics. Help 2 to 5 add the rest of the 97 topics and the example's content
(section 9).

### Decisions taken before this PRD (quoted from the rounds)

- **H1.1 Language:** English only for now; Polish and German later.
- **H1.2 The example model:** a new, small bike rental, not the demo's Retail Co.
- **H1.3 Three forms of help:** (A) a "?" next to a term in a panel: a short definition and "See example"; (B) a help
  page per topic; (C) "Open in example": a jump to the object in the example model, on its canvas (reusing slice 47's
  show function, D-98).
- **H2.3 Figures** on the help pages are drawn from the example model by InfoDocumenter's figure engine (D-82), not
  screenshots.
- **H3.1 Diagrams horizontal:** every topic canvas, and so every figure, reads left to right in one row.
- **H4.1 The example covers all of InfoMapper** (in chapters, over Help 1 to 5).
- **H4.2 Chapters:** one model, read in chapters A–L; each chapter's canvases show only what its topics need.
- **H4.3 Every slice brings its help topic and its place in the example**, checked by a test.
- **H5.1 One example, the same for everyone, in a place of its own** ("Osobne miejsce w aplikacji – takie samo dla
  wszystkich"): not a workspace of any organization, on nobody's workspace list. Replaces H1.4's sandbox per
  organization and H3.2.
- **H5.2 "Open in example" opens a new browser window** with the example's canvas and object; the person's work stays as
  it was (undo, selection, Back).
- **H5.3 One model that grows with the app;** help is divided into the chapters A–L.
- **H5.4 (Claude's technical decision, to quote at the closing):** the example is defined in the repository as a seed and
  changed only by slices, never edited in the app; every deployment shows the current version; the help figures are drawn
  from it.
- **H5.5 Read-only for everyone**, no "Make my own copy".
- **H5.6 InfoCube visible in the example to every organization**, licence or not; an organization without the licence
  still has InfoCube off in its own workspaces.
- **H5.7 One "Learn: …" project per chapter** in the example.
- **H5.8 Two kinds of "?":** a **term** next to a panel label; a **module or feature** next to its heading. "See example"
  always works, with or without a licence. The InfoCatalog tile is greyed out without its licence, its "?" still working.
- **H5.10 Four-eyes on in the example**, approvals by the made-up "Sam Reviewer" (example.com).
- **H5.13 The coverage map accepted:** 97 topics in 12 chapters; Help 1 = 22 topics and the mechanism.
- **H5.14 Help goes with development:** a Definition of Done paragraph in `CLAUDE.md` (text in section 2).

## 2. What to build

### The topics (22, texts as in prototype 13b)

*Fact:* prototype 13b's `HELP.TOPICS` holds every topic's text; this slice takes them word for word (Łukasz accepted
chapter A's texts with the prototype). Each topic has an id, a chapter, a kind and its texts:

| Kind | Topics | Sections on its page |
| --- | --- | --- |
| **guide** (chapter A, 6) | Organizations and workspaces · Projects and canvases · The panels and the object browser · Search, Back and Forward · Show on canvas and model checks · Help, the "?" and the example | Why it matters · How to use it · In the example · Open in example (the overview) |
| **term** (10) | C: Calculated attribute, Keys and foreign key copies · D: Direct copy, Transformation, Several inputs · G: Fact type and grain, Measures and additivity, A dimension's history (SCD), Role-playing dimensions, Unknown member | The problem · How to do it in InfoMapper · In the example (text and figure) · Open in example · Common mistakes |
| **module** (6) | G: InfoCube · H: InfoDocumenter · I: Baselines · J: InfoCatalog · D: Four-eyes approval · L: Data Vault 2.0 mode | What it is for · How to use it · In the example · Open in example (the overview) |

- **Where the texts live (Claude's recommendation, technical):** one Markdown file per topic in the repository (e.g.
  `docs/help/<chapter>/<topic>.md` or under `src/`, step 1 proposes), with a small front matter (id, chapter, kind,
  title, short definition, the canvas and object "Open in example" selects); the app renders them. Step 1 says how the
  app's existing Markdown rendering (slice 34) can be reused, or why not.
- **The topics still to come** (75, listed in the coverage map, section 2 of the map's chapters) appear greyed out in the
  navigation with the help slice that brings them ("Help 2" to "Help 5"), not clickable. Their titles as in prototype
  13b's `SOON`.
- **Chapter A's "Show on canvas and model checks"** names the app's "Show on canvas" (slice 47), which the prototype
  lacks.

### The help page (AC-3)

- Opened by **Help** in the top bar, by **Help and examples** in the workspace menu, and by a "?" popover's **See
  example →**. Without a topic it opens on "Organizations and workspaces".
- Over the whole app, as prototype 13b: a bar with **← Back to work**, "Help" and the chapter · topic; on the left the 12
  chapters A–L with their topics (active, or greyed out with "Help n"); the article; on the left's foot the line "The
  example opens in its own window: one model, the same for everyone, read-only." with **Open the example**.
- **← Back to work** or Esc closes it; the app behind is untouched (selection, canvas view, undo).
- The figure of a term topic is drawn from the example's seed by InfoDocumenter's figure engine (D-82, H2.3), landscape,
  one row (H3.1). *Assumption:* the engine can draw a figure from a model that is not a stored workspace; step 1 checks.
- *Assumption:* the help page is a route of its own or an overlay; step 1 proposes. It must keep the app behind exactly
  as it was (AC-3), so an overlay is the prototype's way.

### The "?" next to a term (AC-1)

- Next to the panel labels and headings listed with each term topic (prototype 13b's `TERMS`): How the value is carried
  · Reads from the logical model · Calculated from · Flags · Copy of · Fact type · Grain · Measure · Additivity · History
  · Role of … · Unknown member. **Step 1 checks every label against the app** (the app's labels may differ from the
  prototype's; the topic's text follows the app's label).
- A click shows a popover: each linked topic's title, its one-sentence definition, **See example →**. Esc or a click
  elsewhere closes it. It writes nothing; selection and undo are untouched.
- In every panel that shows such a label, for every role (readers too).

### The "?" next to a module or a feature (AC-2)

| Place | Label | Topic |
| --- | --- | --- |
| Workspace settings | Data Vault 2.0 mode | Data Vault 2.0 mode |
| Workspace settings | InfoCube | InfoCube |
| Workspace settings | InfoDocumenter | InfoDocumenter |
| Workspace settings | Four-eyes approval | Four-eyes approval |
| Workspace home | the Baselines tab | Baselines |
| The apps' page (landing) | the InfoCatalog tile | InfoCatalog |

- The same popover; "See example" opens the module's page.
- **The InfoCatalog tile without the organization's licence:** greyed out, "{organization} has no InfoCatalog
  licence.", its open button disabled, its "?" working. *Fact (handover):* KB and the demo hold the `infocatalog`
  licence; this state is checked by an automated test on a test organization only (AC-2, option 1). Step 1 says what the
  tile does today without the licence.
- *Fact (prototype):* the Documentation tab is hidden while InfoDocumenter is off, so InfoDocumenter's "?" sits in the
  settings.

### The example (AC-4, AC-5)

- **Its own place (H5.1, H5.5):** "Example – Bike rental", in no organization, on nobody's workspace list, the same for
  everyone signed in, read-only. Every edit is refused with "You can only read this workspace." (the app's reader
  message, if it has one; step 1 checks). *Assumption:* it reuses a reader's or an archived workspace's read-only mode
  (AD-09).
- **Built from a seed in the repository (H5.4)**, never stored per organization, never written. *Assumption:* the app
  can show a model that is not in the database (an in-memory store from the seed, as the local adapter loads a file);
  step 1 proposes how, and whether anything must be stored at all.
- **The seed's content in Help 1 (AC-5)** = prototype 13b's `bikeModel()`:
  - sources: `BOOKING` (`booking.dbo`): CUSTOMER, STATION, RENTAL, CODE; `FLEET` (`FLEET.xlsx`): BIKE, BIKE_MODEL;
  - concepts Customer, Rental, Fleet, Stations; entities Customer, Station, Bike Model (Dictionary), Bike, Rental (Link),
    with their attributes, keys and foreign key copies, `duration_min` calculated, `distance_km` and `status` by
    transformation;
  - InfoCube: Fact Rental (transaction), Dim Customer (SCD 2), Dim Bike (SCD 1, lookups, unknown member), Dim Station
    (two roles), Dim Date (two roles);
  - requirements BR-1 (need), BR-2 (data), BR-3 (data quality);
  - source relationships FK_RENTAL_CUSTOMER and FK_RENTAL_START_STATION;
  - canvases: the overview and one per term topic, laid out in one row (H3.1);
  - projects (H5.7): "Learn: A Getting started" (the overview), "Learn: C The logical model" (Keys and copies,
    Calculated attribute), "Learn: D Mappings" (Direct copy, Transformation, Several inputs), "Learn: G InfoCube" (Fact
    and grain, Measures, History, Role-playing dimensions, Unknown member);
  - settings: InfoCube on (H5.6), four-eyes on (H5.10), Data Vault mode off; people: the viewer as Reader, the made-up
    "Sam Reviewer" (`sam.reviewer@example.com`) as Reviewer;
  - **approvals:** every approved mapping's history shows it approved by Sam Reviewer, not its author (H5.10).
    *Assumption:* the approval history is visible in the mapping panel; otherwise in the Changes view (step 1);
  - **exactly two deliberate gaps**, each named by its topic: CUSTOMER.PHONE → Customer.phone In review; the overview's
    model check "Rental.duration_min … input not covered".
  - Made-up data only; e-mails on example.com; nothing from Retail Co or KB.
- **"Open in example" (AC-4):** opens a new browser window (`window.open`, one named window reused for the next topic)
  with the example: a term topic's canvas, its object selected and centred (slice 47's show, D-98); a guide or module
  topic: the overview in "Learn: A Getting started". The bar says "Example · the same for everyone · read-only". When the
  browser blocks the window: "The browser blocked the new window. Allow pop-ups for this page, then try again."
  *Assumption:* the app can open a canvas and an object from a URL (InfoCatalog opens an item with `item=`); step 1 says
  how.
- **The person's window is untouched** (H5.2): no workspace switch, no save, no change to undo, selection or Back.
- **"Open the example"** in the workspace menu and on the help page's side opens the example window on the overview.
- Nothing about the example is offered in the example's own window (no "Open the example" there; the prototype's
  "Reset the prototype's demo data" has no equivalent in the app).

### Help goes with development (AC-6, H5.14)

- **`CLAUDE.md` gets this paragraph** in the slice cycle's Definition of Done, word for word:

```text
Help goes with development (Definition of Done)
A slice that changes what a user sees or does updates the help in the same pull request:
- a new feature or term: its help topic, its "?" and its place in the example's seed;
- a changed feature, label or behaviour: the topics that describe it, their "?" labels and the example;
- a removed feature: its topics, its "?" and its part of the example.
The help test must pass: every label carrying a "?" exists in the app, every "Open in example" object exists in the seed.
A fix or chore updates the help only when it changes a label or a behaviour a topic describes.
Until Help 1 is merged, a slice adds its topic to the help backlog in the coverage map instead.
```

  After this slice the last sentence becomes history; step 1 proposes whether to keep it or replace it with "The topics
  still to come are listed in `docs/help/` with the slice that brings them".
- **The help test**, part of the full run: every label carrying a "?" (both kinds) exists in the app where the topic says;
  every "Open in example" object exists in the seed; every active topic has its texts; every greyed topic has its slice.
- **Proof (AC-6):** on a throwaway branch, never merged, one label carrying a "?" is changed and the test fails; the
  report shows the failure.
- **The help backlog** (until now in the coverage map, outside the repository): step 1 proposes where it lives in the
  repository from now on (e.g. `docs/help/README.md`), with the 75 topics still to come and their slices.

### Not in this slice

- Chapters B to L's content (Help 2 to 5): Weather, City Mobility Report, the four new facts, documents, a baseline,
  catalog entries, labels, the second import file; the example grows with them.
- InfoCatalog showing the example (chapter J, Help 5).
- Polish and German texts (H1.1).
- A reader's panel that looks editable (noted on 8 December, not decided).

## 3. Data model

**Expected: none.** The example is a seed in the repository, not rows of any organization (H5.4). *Assumption:* no
migration, no local file format change. Step 1 says whether the app's read path needs anything stored (e.g. a system
organization) and, if so, proposes the smallest change for Łukasz's decision; then the path, the migration steps and
Łukasz's migration sitting follow the slice cycle.

## 4. Sources

- Rounds H1–H5, the coverage map, the criteria (quoted above); prototype 13b (`HELP`, `bikeModel()`, `TERMS`, `SOON`,
  the help CSS).
- Decisions: D-38 (history places), D-72 (the found row), D-82 (the figure engine), D-98 (Show on canvas), AD-05 (roles
  per workspace), AD-06 (four-eyes), AD-09 (archived = read-only); slice 34 (Markdown); InfoCatalog's licence (slices
  39–45) and its `item=` link.
- `ideas.md`: note 14 (help and examples).

## 5. Steps

Stop after each step; wait for Łukasz. **Help 1 is large: step 1 proposes how to split the build into smaller steps**
(Łukasz, 8 December 2026: "Przygotujemy całość. Później będziemy dzielić na mniejsze kawałki"). A first proposal:

1. **Reconnaissance and check.** Copy this PRD and the prototype from Downloads into the repository (the PRD into
   `docs/prd/`, the prototype into `docs/prd/slice-48-prototype.html` until the closing) and check both with `cmp` and
   SHA-256 (stop if either differs). Answer Q1–Q10 in `slice-48-acceptance.md`: facts with file and line, where the PRD
   is wrong or costs more, a proposal for each item; the build split into steps; the path confirmed. Reproduce on the
   demo, never KB. No application code.
2. **The example** (AC-5, part of AC-4): the seed, its read-only place, the new window opened from a URL on a canvas and
   an object, "Open the example" in the workspace menu.
3. **The help page and the topics** (AC-3): the 22 topics' texts, the page, the greyed topics, the figures, "Open in
   example" from the page.
4. **The "?"** (AC-1, AC-2): terms in the panels, modules and features, the InfoCatalog tile without its licence.
5. **Help goes with development and closing** (AC-6): the help test, the throwaway-branch proof, `CLAUDE.md`, the help
   backlog in the repository; `npm run ui:check` (the help page, the popovers, the example window's bar, 1,280 to 1,920
   px, light and dark), lint, typecheck, `npm test`, the full run; the docs and decisions quoted in full (section 8); the
   manual acceptance steps. **Stop** for Łukasz's acceptance on the deployed `dev`, on KB. Merge into `dev` and tag only
   on his command.

A draft PR from step 2.

## 6. Acceptance criteria

Łukasz's criteria (accepted 8 December 2026, `claude/help-1-criteria.md`), and S48-07 as in every slice.

| ID | Criterion |
| --- | --- |
| S48-01 (AC-1) | **A "?" next to a term.** In KB, next to a panel label from the list of terms (e.g. How the value is carried in a mapping), a "?". A click shows a popover with a one-sentence definition and See example →. Esc or a click elsewhere closes it. Nothing changes in KB: the selection stays, undo still works. |
| S48-02 (AC-2) | **A "?" next to a module or a feature.** In KB a "?" in six places: in Settings next to Data Vault 2.0 mode, InfoCube, InfoDocumenter and Four-eyes approval; next to the Baselines tab; on the InfoCatalog tile. A click shows a popover saying what it is, with See example →, which opens the module's page (What it is for, How to use it, In the example). The InfoCatalog tile without a licence (greyed out, "… has no InfoCatalog licence.", its "?" working) is checked by an automated test only. |
| S48-03 (AC-3) | **The help page.** Help in the top bar, or Help and examples in the workspace menu, opens the help over the whole app on "Organizations and workspaces". On the left the 12 chapters A–L: 22 topics active, the others greyed out with "Help 2" to "Help 5" and not clickable. A term topic has The problem, How to do it in InfoMapper, In the example with a figure from the example, Open in example and Common mistakes. ← Back to work or Esc returns to KB exactly where Łukasz was. |
| S48-04 (AC-4) | **Open in example in a new window.** A new browser window with "Example – Bike rental": the topic's canvas, its object selected and centred; the bar "Example · the same for everyone · read-only"; edits refused with "You can only read this workspace.". The KB window untouched (canvas, selection, undo, Back). The next topic in the same example window. The example not on KB's workspace list. Blocked pop-ups: a message to allow them. |
| S48-05 (AC-5) | **The example's content.** Four projects (Learn: A, C, D, G); 12b's core model (6 source tables, 5 entities, the Rental star, 3 requirements); InfoCube visible to everyone; four-eyes on, approved mappings approved by Sam Reviewer; exactly two deliberate gaps, each named by its topic; the help figures match the example's canvases. |
| S48-06 (AC-6) | **Help goes with development.** CLAUDE.md on dev has the agreed paragraph; the help test is part of the full run and passes; a throwaway-branch run shows it failing on a changed label; the help backlog has its place. |
| S48-07 | **Nothing breaks.** Every earlier e2e test passes unchanged or is listed with its reason; CI and the full run before the merge, with the highest heap peak; KB untouched by CC. |

**Manual acceptance** (Łukasz, on KB, on the deployed `dev`): AC-1 (a mapping's "?", Esc, then Ctrl+Z undoes his last
change made before); AC-2 (the six places); AC-3 (select an object, open Help, look through topics, Esc: selection and
view as before); AC-4 (two topics opened in the example; try to rename an entity there; back in KB, Ctrl+Z and the
workspace list); AC-5 (the four projects, one approved mapping's approver, one figure against its canvas); AC-6 (on
GitHub, `CLAUDE.md` on `dev`; CC's report with the help test and the throwaway-branch failure).

## 7. Questions for step 1

- **Q1. The example's place.** How the app can show a model that belongs to no organization, read-only, to every
  signed-in user (an in-memory store from the seed, a reader's mode, an archived workspace's mode); what the read path,
  the rights checks and the organization switcher need; whether anything must be stored (and then the smallest change).
  The seed's format (the demo seed's?) and where it lives.
- **Q2. The window.** Opening a canvas and an object from a URL (InfoCatalog's `item=` link, slice 47's show, D-98); the
  named window reused; the person's window untouched (no session or workspace change: check what the app stores per
  user, e.g. the last workspace); blocked pop-ups.
- **Q3. Sam Reviewer and four-eyes.** How a made-up approver appears in an approval's history without an account; where
  the history is visible (the mapping panel, the Changes view).
- **Q4. The help page.** An overlay or a route; Esc and Back to work; history places (D-38: is opening help a place?);
  the app behind untouched.
- **Q5. The texts.** Markdown files per topic (recommended), their front matter, the app's Markdown rendering (slice 34)
  reused; the 22 texts taken from prototype 13b word for word; the greyed topics' list.
- **Q6. The figures.** InfoDocumenter's figure engine (D-82) drawing a canvas of the seed; caching; landscape, one row
  (H3.1); without InfoDocumenter's licence (H5.6: the help shows them to everyone).
- **Q7. The "?" places.** Every label of `TERMS` and of the module table in the app (exact text, every panel that shows
  it, InfoCube's panels); how a "?" is attached so that a renamed label is caught by the test; readers, reviewers,
  guests.
- **Q8. The InfoCatalog tile.** What the landing does today without the `infocatalog` licence; the greyed state; the test
  organization for the automated check.
- **Q9. The help test and the DoD.** The test's shape (unit over the registry and the seed, e2e over the panels, or
  both); the throwaway-branch proof; the `CLAUDE.md` paragraph's place; where the help backlog lives in the repository.
- **Q10. Risks and the split.** The full run's part for `e2e/slice-48/`; heap; anything that changes the path; the build
  split into steps (section 5's first proposal corrected).

## 8. Decisions (proposals) and docs

Quoted in full at the closing for Łukasz's approval; proposals for step 1 to correct.

- **D-100 (proposal): Help and the bike rental example** (slice 48): the help page by chapters A–L, the three kinds of
  topics, the two kinds of "?", "Open in example" in a new window, the example's own read-only place the same for
  everyone, InfoCube visible in it for everyone, the greyed topics still to come; H5.1–H5.8, H5.10, H5.13.
- **D-101 (proposal): Help goes with development** (H5.14): the Definition of Done paragraph and the help test.
- **AD-46 (proposal, technical, Claude's H5.4): the example is a seed in the repository**, never stored per organization,
  never written; every deployment shows its current version; figures drawn from it.
- **Notes:** D-82 (figures for the help), D-98 (the example's show), AD-09 (read-only), note 14 in `ideas.md` (done for
  Help 1; Help 2 to 5 listed).
- Docs: `decisions.md`, `CLAUDE.md` (the paragraph), `ideas.md` (note 14; the idea "A report entity reads attributes of
  several entities", from `claude/ideas-to-append-after-slice-47.md`, appended), `inventory-prototype-vs-app.md`,
  `known-limitations.md`, README (help and the example), `docs/help/` (the topics and the backlog).

## 9. Left for later

Help 2 (B, the rest of C and D: 24 topics; Weather, City Mobility Report), Help 3 (the rest of G: 11; the four new facts),
Help 4 (E, F, H, I: 24), Help 5 (J, K, L: 16; InfoCatalog over the example); Polish and German; everything else in
`docs/ideas.md`.
