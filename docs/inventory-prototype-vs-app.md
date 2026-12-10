# Inventory: what the prototype has that the app does not (24 October 2026, updated at slice 37's close)

Written at slice 7a's close. It compares the reference prototype `docs/prototype/infomapper-prototype-with-sources.html`
(the reference since 22 October 2026) with the app on `slice/07a-source-import`; at slice 7b's close (25 October 2026)
every item planned for 7b was removed, as slice 7b delivered it (`docs/prd/slice-07b-acceptance.md`); at slice 7c's close
(27 October 2026) every item planned for 7c was removed, as slice 7c delivered it (`docs/prd/slice-07c-acceptance.md`); at
slice 8's close (28 October 2026) "New organization" and the People tab's changes were updated, as slice 8 delivered
them in their development form (`docs/prd/slice-08-acceptance.md`). At slice 10a's close (30 October 2026) its deliberate differences were added (`docs/prd/slice-10a-acceptance.md`); at slice 10b's close (30 October 2026) relationships between source tables on the canvas moved from "Still missing" to the deliberate differences (`docs/prd/slice-10b-acceptance.md`); at slice 10c's close (30 October 2026) copying an attribute was added to them (`docs/prd/slice-10c-acceptance.md`). At slice 12a's close (31 October 2026) deleting a project and Undo on the home pages were marked done, with their deliberate differences (`docs/prd/slice-12a-acceptance.md`). At slice 12b's close (1 November 2026) the canvas tiles' thumbnails and frame count were marked done, with their deliberate differences (`docs/prd/slice-12b-acceptance.md`). At slice 13's close (2 November 2026) the saving of fields was added to the deliberate differences (`docs/prd/slice-13-acceptance.md`). At slice 14a's close (3 November 2026) notes and frames joined them (`docs/prd/slice-14a-acceptance.md`); at slice 14b's close (3 November 2026) the canvas's rename in its tab and the warning on leaving a page (`docs/prd/slice-14b-acceptance.md`). At slice 15a's close (4 November 2026) the section InfoCube was added: the prototype was replaced in slice 15 by its version with the InfoCube module (`docs/prd/slice-15-infocube.md`, section 1), and 15a delivered its first part (`docs/prd/slice-15-acceptance.md`); at slice 15b's close (5 November 2026) the fact's and dimension's descriptions and role-playing dimensions were marked present, with their deliberate differences; at slice 15c's close (5 November 2026) dimensional mappings and "fed" coverage were marked present, with their deliberate differences. At slice 16's close (6 November 2026) the prototype was replaced by its version with the canvas menus (`docs/prd/slice-16-canvas-menus.md`), and its items 1 to 3 and 7 were marked present, with their deliberate differences (`docs/prd/slice-16-acceptance.md`). At slice 17's close (8 November 2026) the prototype was replaced by its version with the modelling ergonomics (`docs/prd/slice-17-modelling-ergonomics.md`), and its five items were marked present, with their deliberate differences (`docs/prd/slice-17-acceptance.md`, P1 to P12). At slice 18's close (8 November 2026) the prototype was replaced by its version with derivations (`docs/prd/slice-18-derivations.md`): calculated attributes and lookups were marked present, with their deliberate differences (`docs/prd/slice-18-acceptance.md`, P1 to P13). At slice 23's close (10 November 2026) the prototype was replaced by its version with the Metadata conventions tab (`docs/prd/slice-23-metadata-conventions.md`): the tab, Settings' "Model conventions" box and the language at a workspace's creation were marked present, with their deliberate differences (`docs/prd/slice-23-acceptance.md`). At slice 27's close (15 November 2026) the prototype was replaced by its version with the editor's resizable side panels (`docs/prd/slice-27-infodocumenter-figures.md`): InfoDocumenter's figures, the star diagram, the list of figures, the smallest names, the canvas's page outline and the resizable side panels were marked present, with their deliberate differences (`docs/prd/slice-27-acceptance.md`). The earlier inventory (15 October 2026,
against `infomapper-model-prototype.html` at slice 4b-1's start) is in git history. At slice 35's close (24 November 2026) the prototype was replaced by its version with the Baselines tab (`docs/prd/slice-35-baselines.md`; 990,528 bytes): baselines were marked present, with their deliberate differences (`docs/prd/slice-35-acceptance.md`, sections 4 and 10); documents from a baseline stay planned (slice 36). At slice 36's close (25 November 2026) documents from a baseline were marked present, with their deliberate differences (`docs/prd/slice-36-acceptance.md`, section 10); the prototype is unchanged. At slice 39's close (28 November 2026) InfoCatalog's entry and search were marked present, with their deliberate differences, and what slice 40 and InfoCatalog 2 and 3 bring was listed (`docs/prd/slice-39-acceptance.md`; the prototype unchanged, SHA-256 `74c70cd9…9029`). At slice 42's close (1 December 2026) the prototype was replaced by its iteration 9 (SHA-256 `9aee8a46…f7fa`, `docs/prd/slice-42-acceptance.md`): source systems as a kind and the catalog entry (description, examples, tags) were marked present, with their deliberate differences; owners and stewards, completeness and proposals stay planned.

**How it was checked**
- **The new prototype is the old one plus the source importer.** Slice 7a's step 1 compared the two files hunk by hunk
  (`docs/prd/slice-07a-acceptance.md`, "Differences between the old and the new prototype outside the importer"):
  the module `IMP` and its CSS, and changes in the main prototype listed there. Nothing else changed.
- **Items of the earlier inventory** were updated from what the slices since then delivered (4b-1, 4b-2, 5a, 6a, 6b,
  7a; their acceptance docs) and checked again in the app's source (`src/`) by their wording, test id or command.
- **The importer's items** come from PRD 7a's sections 8 and 9 and the decisions of steps 1–7, checked against the code.
- Items marked **(uncertain)** were not settled by reading the code.

**What the "Planned" column means:** **Database:** the database
slice, last (AD-31), with real sign-in (AD-04). **Decision only:** a decision in `docs/decisions.md` describes it, but no
slice has it yet. **Idea:** in `docs/ideas.md`. **–:** nothing found that plans it.

**Out of scope here:** what the app has beyond the prototype, and the deliberate differences recorded in acceptance
docs (some are repeated below where they explain an item).

## Summary

| Area | Missing in the app | Planned |
| --- | --- | --- |
| Panels and navigation | "Show its requirements (n)" in the row and card menus; editing a requirement's description from its card | idea |
| Model | Data Vault 2.0 hints in the entity panel | idea (P12 of slice 7c; AD-08) |
| Mappings | suggested mappings; re-pointing a mapping to another attribute | – |
| Sources | only ideas: slice 7c's ideas (see Sources) | idea |
| Labels and notes | rich text in notes | known limitation |
| Projects and workspace | workspace export, export and delete, duplicate, transfer | – |
| Settings and roles | inviting people by e-mail (slice 8 adds them at once instead) | database (AD-04) |
| The look and the layout (slices 37 and 38) | "Proposals"; a canvas in a second window | InfoCatalog 3; the look **done** (slice 37, D-89), the layout **done** (slice 38, D-90); "All apps" **done** (slice 39, D-91) |
| InfoCatalog | proposals; ✦ Ask | InfoCatalog 3; completeness, the facets Tag and Completeness, the condition "Catalog entry", tags, owners and stewards in the exports **done** (slice 45, D-99); owners, stewards and catalog editors **done** (slice 44, D-96); entry and search **done** (slice 39, D-91); lineage and impact, facets and the query line **done** (slice 40, D-92); the lineage table, Markdown and CSV and the details window **done** (slice 41, D-93); source systems and the catalog entry (description, examples, tags) **done** (slice 42, D-94) |
| InfoDocumenter | logos, versions, links | idea (slice D); documents from a baseline and changes since a baseline **done** (slice 36, D-88) |

## Canvas

Nothing missing since slice 7b, which brought the Changes view (a fade with its bar and chip, D-39), the new,
changed and retired row marks.

**Present since the earlier inventory:** requirement markers, coverage colours and Focus (4b-1); requirement cards and
trace lines (4b-2); showing, hiding and resizing the side panels (5a); the view-state bar and the narrow top bar (6a);
a missing column's row and mapping line marks (7a); a zoom typed in the top bar (9, D-60); "Add attribute" in an entity
card header's menu, a canvas tab's Move left, Move right, Move to start and Move to end, the tab menu's "Relationship
lines" with the chips "Entity relationships hidden" and "Source relationships hidden", and no browser context menu in
the app's own surfaces (16, D-71); the concept picker for a new entity, fact or dimension, the requirement picker with
several links at once and "Link all attributes…", a requirement card's link drag, a found attribute's row, a frame
resized from every edge and corner, and "Add attribute below" (17, D-72); calculated attributes ("Calculated from", the
row's "=" and square, counted as mapped or fed and covered through their inputs, Focus and the delete's second click) and
InfoCube's lookups (the kind, its relationship, its value for no match, the chip "L") (18, D-73); the model checks: the project home's section and its stats' link, the card
marks, the status bar's count, the details panel's group and the panels' box (20, D-75); a dimension's unknown member: the
panel's section with the flag and a value per attribute, a fact's Dimensions' "no match → {value}", a lookup's
placeholder and the two checks (22, D-77).

**Deliberate differences:**
- **Slice 22 (D-77):**
  - Eight attribute types, not six: Datetime follows Date's rule with its own sentence, and a Custom type takes any
    value; both default to empty.
  - Readers, reviewers and an archived workspace see the values in read-only fields (the text can be selected); the
    prototype disables them.
  - A value keeps its draft (D-66): after a refused save the field shows the conflict line or "Not saved", and the page
    asks before it is left; the prototype saves at once.
  - A value whose attribute is deleted goes with it in the same undo step; the prototype drops it when it builds its
    index.
  - The two groups stand among InfoCube's by severity (High first): feeds, unknown member values, fact hints, dimensions
    without an unknown member, not yet covered.
- **Slice 20 (D-75):**
  - A copy of a copy counts by the key at the end of its chain, and a foreign key with the primary key's name counts as
    its copy for "no copied key"; the prototype reads only a copy's first link.
  - `lost` is checked at both levels; the prototype checks the logical level only.
  - The type conflict is the app's rule (Integer → Decimal and a lookup can conflict); the prototype's `cmTypeIssue`
    accepts the first and skips the second.
  - "Not yet covered" follows D-31's rule with calculations, with two more reasons (an approved mapping with a type
    conflict, a calculation's input); the prototype's `srcOk` is the direct rule.
  - The row's "!" is the type's `::after`, put before a measure's Σ; the prototype's is `::before`.
  - The details panel's group has D-35's filter; a mark's title is set on hover; the name keeps its own title.
  - A line without a canvas that shows its entities opens the project's first canvas.
  - The demo is a seed step (`checksDemo`); the prototype's "Copy of" field stands in for D-63's copies, which the app
    has.
- **Slice 19 (D-74):**
  - Many-to-many between two dimensions gives no outrigger; the prototype makes the `from` end one.
  - Undo refuses a cycle of aggregates or a base that is a deleted fact; the prototype reads such a base as none.
  - A long role chip is cut with "…" (the concept text first), its full text in the title; the prototype's is never cut.
  - "Aggregate of" offers the facts in the model's order of entities (the Cube tab's), not InfoCube's row order.
  - The panel's Role has the card's title, "(InfoCube)" included; the prototype's panel title has none.
  - The demo is a seed step, not applied on every load (`cubeDemoV5`, `cubeDemoV6`).
- **Slice 18 (D-73):**
  - Every count follows a calculation, the Mapped filter included; the prototype's filter reads source mappings only.
  - A feed reading a calculated logical attribute counts through that calculation, and a calculation's inputs join a
    requirement's scope at any depth; the prototype's are one level, and its feeds read only directly mapped inputs.
  - Deleting a relationship with lookups through it asks a second click and sends an approved lookup back to review; the
    prototype deletes it at once and leaves the lookup's status.
  - Focus on an attribute lights its inputs' and users' mappings and lines, not their rows (the app's Focus is
    card-level).
  - A dimensional line has no title; the lookup's relationship is in its panel.
  - "Not calculated. Mark it when …" is for editors; readers and reviewers see the section only when it has content.
  - An input's delete names the calculations on its second click; the prototype asks in a dialog.
  - A lookup's relationship or value, once changed, sends an approved lookup back to review (D-51), as the prototype does
    not.
  - The section's state says "Every input is mapped." or "Not yet: …"; the prototype says "Covered: …" and "Not covered
    yet: …" ("covered" is D-31's word).
- **Slice 17 (D-72):**
  - The Cube tab's New fact and New dimension always open the concept picker; the prototype takes a concept frame's
    concept when the free spot it picks lies in one.
  - The menus' item says "Link to requirements…", as the panel's button; the prototype's menus keep "Link to a
    requirement…". The panel's buttons are for those who may edit, as the select was.
  - A found row's card is opened as one undo step "Show row", and a row filter is reset only when it hides the row; the
    prototype resets any filter, outside undo.
  - A resize from the left or top keeps notes pinned to the frame in place (D-20); the prototype moves them with the
    frame's corner. The frame's minimum stays 160 × 96 (the prototype's is 240 × 160).
  - The link drag lights its target with the left panel's drop mark and hint ("Link to {name}"); a linked target says
    "{key} is already linked to {name}.". The handle is one element (a mask), drawn at full detail only. A requirement
    card has no double-click.
- **Slice 16 (D-71):**
  - "Add attribute" stands directly before "Paste attribute", not before "Link to a requirement…", which the app's card
    menu does not have.
  - The move items and the relationship switches are also in the project home tile's menu, the same menu as the tab's.
  - The switches are `canvas.look` keys, present only while a kind is hidden; the prototype keeps `hideRels` beside the
    layer.
  - Inside the canvas the prototype cancels every right click; the app's text fields there (a note's editor, the Changes
    select, the toolbox's search) keep the browser's menu, as item 7's rule says.
  - The prototype draws source relationships simplified (no self loop, no live canvas, no context cards); the app's
    lines follow D-62.
  - The chips have titles ("Lines between entities are hidden on this canvas", "Lines between source tables are hidden
    on this canvas").
- **Slice 11 (D-64):** entities and attributes have an alias, edited in their panels; the prototype has none. A canvas
  shows names or aliases in two dimensions, set by "Entity aliases" and "Attribute aliases" in the top bar after the
  layer switch (in "More" up to 1,300 px), with exceptions per card from its header's menu ("Entity name" and "Attribute
  names" segments after "Rows") and a tint on cards with an exception. The object browser's search also finds aliases,
  naming the alias in the row's hint.
- **Slice 10c (D-63):** an attribute can be copied and pasted into any entity, its own included (“Copy” in its row's
  menu, “Paste attribute “…”” in a card header's menu); the copy follows its original's data type and Personal data,
  read-only in its panel, which names its original and lists an original's copies. The prototype has neither.
- **Slice 10c:** deleting an attribute that has copies asks for a second click naming them, as one with mappings does
  since slice 1b; the prototype deletes an attribute at once.
- **Slice 10b (D-62):** relationships between source tables are drawn on canvases, where the prototype only promised
  it ("Shown later as a grey line…"): a grey line between the table cards, lighter and thinner than a relationship
  between entities, with an arrow at the referenced table and no cardinality marks or label, painted below the other
  lines. A key from a table to itself is slice 10a's loop. A relationship the source no longer declares is dashed (its
  arrow solid); the prototype marks it only in the panel. A click selects the table with the key; no line menu.
- **Slice 10a:** a relationship from an entity to itself is drawn as a loop at its card's top right corner, from the
  right edge to the top edge; the prototype has no such shape. The miniature leaves it out (D-61).
- **Slice 10a:** canvas writes on a model row (a line's status, split, swap and delete, an attribute's move and delete,
  a column dropped on a mapping, the frame panel's "move to the frame's concept", and the panels' other writes on rows
  their fields save) carry the newest version known and wait for each other per row (`saveRow`, `saveRows`); the
  prototype has no versions.
- **Slice 9:** the zoom value between − and + is a field, where the prototype shows text (`#zoomv`): a typed zoom applies
  on Enter or on leaving the field, clamped to 10–300 % (D-60).
- **Slice 7a:** a missing column's row is muted by colour, not by opacity, and a line segment by its stroke opacity
  (AD-24: no opacity on repeated elements); on a combined mapping only the missing input's segment is marked (F29).
- **Slice 6a** (view-state bar): no lens chip; no role or archived chip; chips that do not fit fold into "+{n}"; the
  top bar's "More" menu (`docs/prd/slice-06a-acceptance.md`).

## Panels and navigation

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| "Show its requirements (n)" | places the cards of an element's requirements next to it, from the attribute row and card menus | `ctxFor` (`reqsFor`) | idea ("Requirement cards: what the prototype has besides") |
| A requirement card's "Edit description…" and double-click | open the description editor from the card | `ctxFor` (requirement card) | idea (same entry) |

**Present since the earlier inventory:** back and forward with Alt+←/→ (6b; differences in its acceptance doc); a
source system's panel as a selection and a history place (7a).

**Slice 32, the person's menu's "Theme" section (D-85):** present, as the prototype (`THEMES`, `setTheme`, `seg-theme`):
the heading "Theme" and Light, Dark and System in one row between "Workspace home" and "Sign out", the menu staying open
on a choice. Deliberate differences from the prototype:
- **Remembered:** the prototype keeps the choice in memory and loses it on a reload; the app keeps it in the browser's
  cookie `im-theme`, which the server reads, so the first paint shows it.
- **Radio items, not buttons:** the three choices are the menu's radio items (`menuitemradio` with `aria-checked`), not
  buttons with `aria-pressed`, so the menu's keyboard reaches them (Radix keeps plain buttons out of a menu's keyboard
  order). They look like the prototype's segmented row.
- **The keys along the row are ↓ and ↑, not ← and →:** the row is part of the menu's vertical order (Light, Dark, System,
  then "Sign out"); in a Radix menu ← and → open and close submenus. Enter or Space chooses.
- **`color-scheme`:** the prototype sets none; the app's native controls, lists and scroll bars follow the theme.

**Slice 13, deliberate differences from the prototype (PRD section 8, D-66):** the prototype is a one-person app with
no save conflicts, drafts across saves or refusals. In the app every text field keeps its draft across fresh pages and
after a refusal: a conflict shows the other value under the field (in a rich-text field inside its editor) with "Use
this" and "Keep mine"; a cut or unchanged field shows "Not saved"; a permission or archive refusal leaves the draft
readable to copy; Escape in a text field puts the stored value back (the prototype's inspector fields have no Escape).
Fields look as before apart from these marks.

**Slice 14a, deliberate differences from the prototype (PRD section 8, D-66):** notes and frames follow slice 13's
rule. A note's text keeps its draft on the canvas and in its panel; a note with a refused draft shows a "Not saved"
button in its header, which opens its panel with the conflict line, and the panels' lists of notes show the draft with
"Not saved"; a frame's name has the line in its panel. The prototype has none of these. Also different: the prototype
starts editing a note on a second press of a selected note (`secondPress`); the app on a double-click (`docs/ideas.md`).

**Slice 14b, deliberate differences from the prototype (PRD section 8, D-66):** the prototype has no save conflicts and
no warning on leaving. A refused rename of a canvas keeps the typed name in its tab's field with slice 13's line in a
compact form inside the tab, on one row after the field ("Changed meanwhile to: …", "Use this", "Keep mine"), or "Not
saved"; an empty canvas name goes back with "Enter a name." (the prototype keeps the old name silently). A page with
unsaved text asks the browser to warn before it is reloaded or closed, with the browser's own text; navigation inside
the app gives no warning.

## Model

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| Data Vault 2.0 hints | the entity panel's hub or link name, business key, satellites by source system, unmapped attributes | `dvSection` (`settings.dv2`) | idea ("Data Vault hints in the entity panel"; not part of 7c, P12) |
| Mixed-systems hint for combined mappings | a combined mapping across source systems suggests a business rule in a later layer (D-50) | **(uncertain)**: no function of its own found | decision only |
| A concept's definition | "Write a definition…" / "Edit definition…" in the concept's ⋯ menu, the tooltip on its name, the Overview's and the dictionary's text, Model readiness's "Concepts without a definition", InfoCatalog's Definition | the concept menu (`data-cm="def"`), `richTarget`'s `con`, `conTip`, `dcondef`, `conDef`, `PLAT` | **done** (slice 43, D-95) |

**Deliberate differences in slice 43** (D-95, `docs/prd/slice-43-acceptance.md`, step 1's § 8):
- **Documents** print a concept's definition as plain text paragraphs, as the app prints every definition since slice 25
  (K1 a); the prototype prints its HTML (`plain` → `richOrText`), entities' too.
- **InfoCatalog** reads a concept's definition as an entity's (K3 a): one line under its result, its paragraphs in the
  drawer and in Markdown; the prototype flattens a concept's everywhere (`plainLine`), since it stores HTML only for
  concepts.
- **A save after someone else's** keeps the text in the dialog with D-66's line; the prototype has no conflict.
- **Existing documents** read the new readiness check ticked where "Entities without a definition" is, until their
  options are next saved (K2 a); the prototype's check list is code, so every document has it.

**Deliberate differences (slice 10a, D-61):**
- An entity can be related to itself; the prototype refuses it (`createRel`). "Relate to itself" in the card header's
  menu creates one with the ends 0..1 → 0..n; a relationship between two entities keeps the prototype's 1..1 → 0..N.
- The relate button clicked on the same card still refuses, and its text names that item: "Pick a different entity, or
  use “Relate to itself” in the card's menu." (the prototype: "Pick a different entity to relate to.").
- A self-relationship's panel keeps the prototype's title, "{entity} and {entity}", but names its end fields after the
  loop: "At the right end" and "At the top end" (the prototype's "At the {entity} end" would show twice).
- Swap on a self-relationship with equal cardinalities is refused with "Nothing to change.".

**Not a gap:** the new prototype's attribute panel has a "Length" field for String attributes; the app has type
parameters (AD-27).

## Mappings

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| Suggested mappings | the "Suggestions" mode: candidates drawn as dotted lines, accept one, reject one or accept all strong matches | `#tSug`, `suggestions`, `insSuggest` | – |
| Re-pointing a mapping | changing a mapping's attribute in its panel | the inspector's `change` handler (`map.attr`) | – |

**Present:** as before (drag to map, combined mappings, split and merge, statuses, rules, the type check); since 7a the
type check knows the Oracle and PostgreSQL names, `max` lengths and `rowversion`, and an import sends an approved mapping
back to review with its reason, shown under its status (D-51).

## Sources

Slice 7a brought the importer (`IMP`): the wizard with its three steps and four channels (dbt disabled, as the
prototype), the engine, missing and back statuses, the import history, relationships between source tables, the Sources
tab's marks, the table, column and system panels' sections listed in PRD 7a item 33–39. Slice 7b brought the changes
to resolve with their actions, counts and history, the review's two callouts, retired and not needed, and model
consistency on the project home (D-56).

Slice 7c brought classifications and notes on tables and columns, the workspace's classification list, the import
reading every classification and suggesting some, and the Data Vault reading of a source table (D-57).

**Still missing (ideas only):**

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| Readings that use Link candidate and Satellite source | the prototype lists both table classifications; its reading reads neither | `DEFAULT_CLASSES` | idea |

Beyond the prototype, slice 7c's other ideas are in `docs/ideas.md`: a panel-only write that does not redraw the canvas,
rich text for all notes at once, a `table_classifications` column in the source standard (and, under Model, the entity
panel's Data Vault hints). Built-in names per documentation language and own classifications with a code came in slice
23 (below).

**Present since slice 23 (D-78):** the workspace home's "Metadata conventions" tab (prototype `CONV`), between People and
Settings, for every member: the classification list with definitions, codes (built-in and own), uses, Remove and
Restore; the concepts' colours (moved from Settings); the naming conventions; "Edit the list…" in the table and column
panels opens it (`data-imx-opencls`); a new workspace's built-in names and definitions in its documentation language.

**Deliberate differences (slice 23, step 1 answers):**
- a "Documentation language" select where a workspace is created (the top bar's "New workspace", the start page's and
  the organization menu's organization forms); the prototype's new workspace takes a name only (F1);
- Settings' "Model conventions" box has the sentence and the button to the tab only, without the prototype's chips of
  stereotypes, classifications and the type map (F12);
- a restore refused while the name is taken says the app's "Rename {other} first: {name} is taken.", not the
  prototype's toast (F6);
- removing one that is used or that a rule reads shows D-57's form in a small dialog, not the browser's `confirm`; any
  other is removed at once with Undo (F7);
- codes are unique in the import's comparison and against the names of their scope; a removed own one keeps its code
  (F3, F4, F16); the prototype frees a removed own one's code and compares codes exactly;
- an existing workspace kept its names when slice 23 was installed and got only the definitions in its language; the
  prototype's seeding also renames (F2);
- the hint names no language (F13); a taken name shows under the field, not as a toast (F19);
- the naming conventions are a workspace setting outside undo (F11).

**Present since slice 24 (D-79):** the tab's "Entity stereotypes" box (prototype `stSection`, `stRemove`) between
Classifications and Concept colours: the five built-in ones renamed and defined, own ones added with a code proposed from
the name and removed (an unused one at once with Undo, a used one through the dialog that moves its entities), the uses
of logical entities; the workspace's names on the entity card's label (the definition as its title), in the Model tab
and in the entity panel's select (each option's definition as its title, the chosen one's under it); Settings' sentence
names the stereotypes.

**Deliberate differences (slice 24, step 1 answers):**
- entities, the list and every rule keep codes; the prototype keys built-in ones by their English names (PRD section 4);
- a removed own stereotype is a soft-deleted row whose code stays taken (F4), where the prototype drops it and keeps
  its code in `stCodes`;
- a name is compared with every code, removed ones included, in a rename as in an add (F5); the prototype's rename
  compares only with the live list;
- a taken name or a bad or taken code shows under its field (F8), not as a toast or the browser's validity bubble;
- a definition saved or cleared has the classifications' toasts (F9); the prototype has none;
- the code field's proposal starts again after a successful Add (F6);
- an older file's code outside the five becomes an own stereotype with one log line (F19); existing workspaces got the
  English names with definitions in their language (F18);
- not in the app, left as is: the baseline view's heading and the entity panel's Data Vault hint for `Link` (the app has
  neither).

**Deliberate differences (slice 7a, PRD section 8 and `docs/prd/slice-07a-acceptance.md`):**
- mappings have inputs (AD-26): conflicts, business key changes and rule rewrites are judged per input;
- the server builds the plan again and writes only what the review showed; otherwise the review refreshes (P8);
- no sample links in the app (P10); the samples are test files in `src/domain/import/samples/`;
- the column's comment is the source's and read-only, "From the source:", as on tables (slice 7c, P9; it was editable in
  7a, answer 8); the review shows every overwrite;
- a real date, time and person on each import; a size limit of 30,000 column rows per import (a limit of the local
  adapter);
- types keep their parameters (fractional seconds as precision; `datetime2` read as `datetime2(7)`, `timestamp` as
  `timestamp(6)`; `max` as -1); SQL Server's `timestamp` is `rowversion` in the query and DDL channels;
- the catalog queries return fractional seconds; the prototype's queries do not;
- names that differ only in case leave their table out of the import with a reason;
- a relationship is matched by name, then by what it joins;
- after an import the system's panel opens with the Sources tab (an action that leads to details on purpose);
- no "Reset the prototype's demo data" link (prototype only; `npm run reset-dev-data`);
- "New source table" stays below "Import sources…" (answer 14).

**Deliberate differences (slice 7c, PRD section 8 and `docs/prd/slice-07c-acceptance.md`):**
- built-in classifications can be renamed, removed and restored (P1); the rules read their fixed codes, so a renamed one
  keeps working and a removed one is absent; the prototype fixes them;
- Effective date is a general classification, not a Data Vault one (P2);
- the built-in `PII` is named "Personal data" (the app's label since slice 1a); a file's "PII" and "Personal data" both
  match (answer F14);
- classifications are rows and links (AD-15, AD-18), not code arrays on the objects;
- removing a classification in use, or a built-in one a rule reads, shows its uses and what stops first, and is one
  undo step (D-47); the prototype asks with `confirm()`;
- notes are plain text, saved as a mapping's note (answer F7), as in the prototype; hand-typed column comments moved
  into notes when slice 7c was installed, listed in the upgrade's report (P9, Q4);
- only source rows carry the BK badge, read from the classifications; the PII badge stays on attribute rows (answer
  F2), as in the prototype;
- Data Vault values in a file are read and marked in the review while the mode is off (P5); the prototype reads them
  silently;
- switching Data Vault 2.0 mode off says how many Data Vault classifications stay stored; the settings text names the
  table panels' reading, not entity panel hints (answers F16, F17);
- the import's warnings come once per value and table (answer F13); a table classification named on a column is warned
  about and ignored;
- the Business key suggestion also checks the table's stored columns (answer F12); the suggestions' ticks are part of
  what the review showed (slice 7a, P8);
- a column whose file names other classifications shows under "all changes" with "The file says …" and counts as no
  change; its table reads "same" (answers to step 5);
- the Data Vault reading also leaves out retired and not needed columns, and says "with personal data" where the
  prototype says "PII";
- every write follows the app's roles, archive and change log; the prototype has one permission check.

## Requirements

Nothing missing since slice 7b (the review's coverage callout).

**Present since the earlier inventory:** markers, colours and Focus (4b-1); requirement cards, traces, "Place its card",
"Add all to this canvas" and dragging a requirement onto an element or the canvas (4b-2); an approved mapping from a
column missing from source covers no requirement (7a, D-31), as in the new prototype.

## Labels and notes

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| Rich text in notes | "Edit with formatting…" on a note | the note menu in `ctxFor`; `openRichFor` | known limitation "Notes stay plain text" |

**Present:** labels and their marks, the label panel, pins, live canvases, the working context (an import labels
nothing, D-26), notes, and their chips in the view-state bar (6a).

## Projects and workspace

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| Workspace export | the whole workspace as one JSON file | `data-wa="export"` | – |
| Export and delete a workspace | delete after showing the full export (Owner only) | `data-wa="delete"` | – |
| Duplicate a workspace | a copy of the workspace | `data-wa="dup"` | – **(uncertain** what the copy includes) |
| Transfer to another organization | hand the model over (Owner only) | `data-wa="transfer"` | – |
| Delete a project | "Delete this project" at the end of the project home, two clicks; "Deleted the project {name}…" | `renderHome` (`data-hdel`) | **done** (slice 12a, D-65) |
| Undo and Redo on the home pages | the top bar's `#tUndo`, `#tRedo` on both home pages | `mutate`, `doUndo`, `doRedo` | **done** (slice 12a, D-65) |
| A project's name and description on its home | editable fields | `renderHome` (`data-pf`) | **done** (slice 9, D-59) |
| Thumbnails on the canvas tiles | a sketch of each canvas's layout in its tile's strip; "Empty canvas" | `thumb`, `renderHome` | **done** (slice 12b, D-29, AD-32) |
| A canvas tile's frame count | "{n} cards, {m} frames. Also in …" | `renderHome` | **done** (slice 12b, D-29) |
| A project tile's thumbnail on the workspace home | the project's first canvas | `renderWsHome` (`thumb(cs[0])`) | **done** (slice 12b, P8) |

**Present (slice 35, D-87):** the Baselines tab (the intro, the New baseline box, the list with its counts, Compare…,
Rename, Delete baseline) and the Compare dialog (Compared with, Filter, Kind; Added, Changed, Removed). The deliberate
differences (`docs/prd/slice-35-acceptance.md`, section 10):
- the workspace home is a page of its own, without the canvas's side panels, so the tab is wider;
- "Create baseline" and Save are in the app's primary colour (the prototype's mapping green);
- "New document from it" and "Make a document" came with slice 36 (D-88);
- the counts are logical entities, source-to-logical mappings and requirements, as the Overview (the prototype counts
  facts and dimensions too);
- the demo's "Stage 1 sign-off" is today's demo minus four items, so Compare shows 4 changes (the prototype's predates its
  star and shows 57) and 5 requirements (the prototype's 4: REQ-210 is the star's);
- People (n) counts members (the prototype counts a pending invitee);
- the times are the browser's, nothing in their place until it is known (the prototype's are fixed texts);
- "Comparing…" while the server compares (the prototype compares in the page);
- references are compared by id and shown by name: a rename is one change (the prototype compares names, so a rename
  changes every row that names it);
- long unbroken names break anywhere in the dialogs and the list (the prototype lets them run on).

**Present:** workspaces, projects and canvases as in the earlier inventory; the empty workspace's next steps name
importing sources (7a); "New organization…" in the organization menu (slice 8, item 9), with a password, the first
workspace's name and a summary; the new workspace keeps "First project" and "First canvas" (F6) and has no concept
"General".

**Slice 12a, deliberate differences from the prototype (PRD section 8):** after a project's delete the app shows the
workspace home (D-38), the prototype another project's home; the app's preview names the canvases deleted and staying,
the prototype's text is general; the undo toast names the step ("Undone: Delete project …"), the prototype says
"Undone"; a page of a deleted project leads to the workspace home with a toast; the server refuses the last project,
also under concurrent writes and undo. The home pages show only Undo and Redo of the canvas's top bar; the prototype
keeps the whole bar. The delete section is left out for reviewers, readers and an archived workspace; the prototype
draws it for everyone and refuses the change. The armed button disarms after 4 s or on blur (`ConfirmDelete`).

**Slice 12b, deliberate differences from the prototype (PRD section 8):**
- **Card heights:** a thumbnail's cards take the heights the canvas gives them: the row filter, a live canvas's
  context cards with their relevant rows, a collapsed frame's block. The prototype counts every row.
- **Notes:** a free note in a collapsed frame is not drawn, as on the canvas, and notes are drawn 80 high (the
  prototype fits its bounds to 90).
- **"Empty canvas"** is HTML text in the strip, not SVG text.
- **Corners:** none are rounded; at this size they would be under a pixel.
- **How it is drawn:** from its own address through an external `<use>`, so it follows dark mode through the page's
  tokens (AD-32).

## Settings and roles

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| Inviting people | an e-mail and a role, a link to copy (`PPL.link`), pending invitations with New link and Revoke | the People tab, `data-wa="invite"`, `data-inv` | **present** since slice 33 (AD-40); guests from other organizations: idea (AD-01); e-mail: slice D |
| Passwords | "Change password…" in the person's menu; "Password reset link" by a person; the pages a link opens (`PPL.join`, `PPL.reset`) | the person's menu `data-um="pw"`, `data-pr` | **present** online since slice 33 (AD-40, D1, D4) |

**Present:** the People tab, settings (four-eyes, Data Vault 2.0 mode), archived and read-only workspaces; importing
and re-importing only for owners, admins and modelers in a workspace that is not archived (7a, item 40). Since slice 8,
in the development form (D-58): "Add a person" (name, e-mail, role, a summary; the account at once, reached through the
organization's link and password), the role select and Remove per member for owners and admins, and the "Organization
access" box (the link, changing the password). Since slice 33 (AD-40) "Invite person" replaced "Add a person" on both
adapters: a link copied by the inviter, "Pending invitations" (expired marked, New link, Revoke), the pages
`/invite/<token>` and `/reset/<token>` outside the app shell, and online "Change password…" and "Password reset link". Since slice 21 (D-76): "Concept colours" (prototype `data-ccol`), for
those who may edit the model, one undo step per change; since slice 23 (D-78) in the Metadata conventions tab, and the
settings' "Model conventions" box points there (its sentence and button; the prototype's chips are a deliberate
difference, see Sources). Still missing from the settings: the prototype's "Statuses" and "Requirement templates"
lines.

**Deliberate differences (slice 8, PRD section 8):** a start page with signing in and creating an organization; Remove asks first and says when the person leaves the organization;
the last owner keeps the role, only an owner gives or takes Owner, an admin cannot change or remove an owner, and nobody
changes their own row (F12); every people change follows the app's roles, archive and change log.

**Deliberate differences (slice 33, acceptance doc section 4):** the link pages are pages outside the app shell, not
dialogs over the app; a refused link's page has no button; the pending table and its buttons only for Owners and Admins;
the role select offers Owner to owners only; a bad e-mail is the field's message, not a toast; "Sign in and join" refuses
with the sign-in's text ("The e-mail address or the password is wrong."); the dialogs and pages show one error line (D9);
a person without an Auth account sees "Set a password for your account to join." (D5, not in the prototype); a refused
reset link has its own message (not in the prototype).

## InfoCube

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| A role in a collapsed frame's block | the block lists a fact or dimension without its role | the frame's block | idea |

**Present (slice 15a):** the InfoCube box in the workspace settings (the licence line, the check box for owners and
admins with the licence, the turn-off refusal in place); the Cube tab with New fact and New dimension, facts and then
dimensions by concept with "grain set"/"no grain" and "SCD {n}"; the Model tab with logical entities only; "New fact
here" and "New dimension here" in the canvas's toolbox; a card's role with the cube mark and a fact's edge; the entity
panel's Role; relationships only within a level, with the dimension at a fact's relationship's one end; paste within a
level; a source column maps only to a logical attribute (B-6's toast); the delete preview's InfoCube rows; the Sales star
in the demo data (`npm run demo`).

**Present (slice 15d):** requirements on facts, dimensions and their attributes, their scope through dimensional
mappings to the logical attributes and their sources, coverage by D-31's rule at both levels, the lens's feeding rows
and Focus on a requirement's own dimensional lines; the requirement panel's reasons ("not fed", "logical feed not
covered", "type conflict"); the bus matrix from the Cube tab (facts with their grain, dimensions with their SCD type,
one dot per relationship, conformed and unused); "Fed from concepts" in a fact's and a dimension's panel; REQ-210 in
the Sales star.

**Deliberate differences (slice 15d, PRD section 8):** selecting a requirement colours its scope without fading, and
only Focus fades (P27); a linked fact or dimension brings no attributes, and so no feeds, into the scope (P28); Focus on
a requirement lights only its own dimensional mappings, every other Focus every dimensional line between two lit cards
(P29); no requirement "via" a dimensional mapping in element panels and no marker on the feeding logical cards (P30);
the bus matrix opens a name or a dot by the app's go-to rule without a toast and lists facts and dimensions in the Cube
tab's order (P31); the panel's reasons for an item, also "type conflict" at the logical level (option A); "Fed from
concepts" (not in the prototype); the bus matrix for every role, read when it opens.

**Present (slice 15c):** dimensional mappings on the canvas (lines from logical rows to dimensional rows in the target's
colour, dashed until Approved, a diamond at the target, ƒ on a transformation; hover, Focus, the line's menu, Delete,
Back and Forward); the drag in both directions with the veil, onto a row or a dimensional header, and its refusals; the
mapping's panel (the trace, inputs with Add and ×, the target, the kind, the rule, the status, the note, Delete); "Comes
from the logical model" and "Feeds facts and dimensions" in the attribute panel; "Attributes and their logical feed" in
the entity panel; "fed" coverage on the card, its rows' dots, the Mapped filter, the Overview ("{n} of {m} fed") and the
homes' thumbnails; the delete previews and the attribute's second click with dimensional mappings; "Create dimension
from this…" with its dialog; the Sales star's 20 dimensional mappings.

**Deliberate differences (slice 15c, PRD section 8):** reviewers approve with four-eyes (O9); D-51's first rule sends an
approved mapping back to review (O12); Q-5 by the command in one undo step; dimming with the fading veil; an approval is
logged; a plain-text note; "Edit transformation rule…" says "It is a transformation now. Describe the rule." (P20); the
attribute's delete names dimensional mappings on its second click and its toast counts both kinds (R4, P10);
re-pointing the target is content for D-51 and refused onto an identical mapping; no "Map from a column…" or "Add a
source column" on a dimensional attribute; a dimensional card's Mapped filter reads its feeds; "Create dimension from
this…" makes plain attributes, its card in the canvas's free spot beside the original, InfoMapper's duplicate-name
warning; no tooltip on a dimensional line; Focus lights every dimensional line between two lit cards; one toast with the
panel's text and D-51's notice; the undo steps' names.

**Present (slice 15b):** a fact's section (Grain, Measures, Dimensions one row per relationship with its key and "Add
key", Hints that open what they name); a dimension's section (the SCD type with its sentence, Used by); a fact's
attribute's Carries and Measure (Additivity, "Not additive across", the type hint); the Σ marks on a card's rows; a role
per end of every relationship in its panel, its sentences and its line's pill; a fact – dimension relationship's "Key in
{fact}" and "Add key"; an attribute's delete naming its measure and key link; the Sales star's Order date and Ship date.

**Deliberate differences (slice 15b, PRD section 8):** a key is linked only to an existing foreign key; a measure on a
foreign key is allowed with a warning; a new measure's additivity follows its type; leaving semi-additive clears the
note; an inactive key link is kept and ignored (R3); no one-time link by name (R6); the attribute's delete names
InfoCube's rows on its second click, not in a dialog (R4); the Σ marks have no title and are a `::before` on the type
(R5); the sections are folds; a relationship to itself labels its roles by its ends (R2); parallel relationships and
loops 20 px apart, source relationships 16 px (R7).

**Deliberate differences (slice 15a, PRD section 8):** no "Prototype: grant / end licence" button (a script grants a
licence in development); InfoCube is turned off only while the workspace has no facts or dimensions, and while it is off
nothing creates or brings one back, so there is no read-only mode, hatch or off note (C-7 as changed on 4 November
2026); the box's text and the "off" toast say so; the role titles have no "is off here: read-only"; each fact is listed
once in a dimension's delete preview; paste within one level only (the prototype has no paste).

## InfoDocumenter

The prototype is slice 35's (`docs/prd/slice-35-baselines.md`; 990,528 bytes: slice 34's with the Baselines tab). What
it has that the app does not:

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| Logos | the organization's and the client's, on the title page and in the header; "Also in the page header" | the editor's Document panel, InfoDocumenter's box | idea (slice D) |
| Versions and links | "Generate version", the versions list, links for people outside the workspace, the recipient's view | the Documentation tab, the editor's top bar | idea (slice D) |
| Documents from a baseline | a document's source a baseline; "Changes since a baseline"; the sign-off preset; "New document from it" and "Make a document" | the Documentation tab, the Baselines tab | **done** (slice 36, D-88) |
| Settings for links and guests | "Modelers may share links", "Guests may generate versions, print and share links" | InfoDocumenter's box | idea (slice D) |
| Light markup in Text | "- " lists, **bold**, _italic_ | the Text section | idea (D-81: plain text for now) |

**Present (slices 25 and 26, D-80, D-81):** InfoDocumenter's box in Settings; the Documentation tab with New document and
its three presets (the prototype's without figures and baselines); the editor (the sections with add, remove, move, the
switch and the heading; the preview in Auto, Exact pages and Quick preview with "Pages out of date" and "Update pages";
the zoom; Print / PDF; the sync; every section's options; the style and the header and footer fields); the document
page laid out by Paged.js in the style's paper and orientation; the sections Text, Model overview, Data dictionary
(three layouts, long definitions at the end, the dimensional entities), Source-to-target mapping, Source tables (with
the Data Vault reading), Classification register, Requirements and coverage, Model readiness, Conventions and notation,
Traceability, Data quality rules, InfoCube's Dimensional model and Bus matrix; long texts under the row, after the
table or as a column; the labels in English, Polish and German; a document's own language. **Since slice 27 (D-82):**
figures of canvases and frames (views, rows, line kinds, status marks, six sizes, three orientations, parts, captions),
the Diagrams and Figure sections, Model overview's figures, the dictionary's concept-frame figure, the star diagram in
the Dimensional model, the legend, numbering and the list of figures, the smallest names, the presets' Diagrams, the
canvas's page outline in Canvas look, and the editor's resizable side panels. **Since slice 28 (D-83):** the editor's
side panels hidden and shown, with the canvas's limits and defaults, and "Fit width" following them.

**Since slice 36 (D-88):** a document's source (the live model or a baseline, "Model state" with its hint, the note above
the preview), the content as the source of tables and figures, the footer's and the draft mark's texts, "Changes since a
baseline", the sign-off preset, "New document from it" and "Make a document", Markdown's front matter, a gone baseline,
the delete dialog's documents' line, and the Documentation list's "created {time}" with the same name newest first. Its
deliberate differences (`docs/prd/slice-36-acceptance.md`, section 10): the draft mark of a baseline document names the
baseline; a changes section in a baseline document compares with the document's own state (the prototype's with the live
model); a gone chosen baseline says so; the gone baseline's page keeps the running header; the switch reads "“Draft”
mark"; the list's "created {time}" and its order are the app's (Łukasz's B5.1); no "Generate version".

**Deliberate differences** (slice 25's D1 to D13 where slice 26 keeps them; slice 26's step 1 D1 to D11 and steps 2 to
4):
- **The editor is a page in the shell**, not a full-screen overlay; the name saves when it is left (D-66), and the
  preview reads its draft as it is typed.
- **"Who sees this document"** is shown to everyone; only its author makes a shared document private (slice 25, step
  4b). A section is removed without a question, as in the prototype; documents are outside undo.
- **The double-click** on a section (no rename in the list, as the prototype) shows a hidden options panel, as the
  prototype's, scrolled to its top, and gives the focus to the section's first control of any kind, a check box or a
  segment button included (slice 28, D-83; the prototype focuses the first text field or select, else Heading; slice 26
  went to Heading).
- **The preview:** a running layout is stopped, not thrown away; the busy text says "Laying out pages…" while any layout
  runs; the old pages give way at once when the paper, the orientation or the look changes.
- **The quick sheet's footer** prints the footer fields (D8), not a fixed line.
- **The model checks' texts** are in English in Polish and German documents (D3); the requirements' kinds, statuses and
  priorities are translated (the prototype prints them in English).
- **Readiness's "attributes with no mapping or feed"** counts by the app's fed rule (any status, or through a
  calculation), not by the document's mapping filter.
- **The Overview** has no "what is on no canvas" (D4).
- **The register's choices:** a built-in classification is stored by its code and an own one by its id (an own one may
  have no code, D-78).
- **The style:** the draft mark prints black in black and white; the title page's height comes from the page size; the
  language, once chosen, does not go back to the workspace's; "Model levels" shows only while InfoCube is on.
- **Text is plain** (D-80, D11); the cover's fields stay in "Cover".
- **Figures (slice 27, D-82):** notes are never drawn (the prototype draws them); requirement cards are drawn as SVG
  cards, not HTML; out of scope is left out (as the prototype); "As on the canvas" ignores the canvas's layer switch;
  "Dimensional" is offered only while InfoCube is on; a figure is never drawn larger (the smallest names warn and turn
  "as large as fits", nothing else); Diagrams' "Warn when names are smaller than" is read by the figures' lines (the
  prototype reads nothing); Diagrams' figures are made with the section from the scope's canvases, canvases in no project
  too with no project ticked; the legend's relationship line has its own wording with UML; the words on a figure are in
  the document's language; the star's cards have the canvas's heights, not an estimate; the quick sheet shows no page
  numbers in the contents and the list of figures; the figures carry IBM Plex embedded (an `<img>` sees no page fonts).
- **The page outline (slice 27):** stored in the canvas's look, changed by those who change the look; turned off it
  forgets its paper, orientation and size; it counts what a figure draws, never notes (the prototype counts notes); it
  follows a card on its drop.
- **The editor's side panels (slice 27):** their widths in a cookie per person the server reads (the prototype's
  `localStorage`), so a page opens with them; each handle is a separator with its width as its value. **Slice 28:** the
  hidden flags are in the same cookie, in the canvas's format, so a hidden panel is drawn from the first paint (the
  prototype keeps them in `localStorage`); a hidden panel is 0 wide and inert (the prototype hides it with
  `visibility`); "Fit width" scales the laid-out pages (the prototype draws the preview again 200 ms after a change);
  the toggles' names are their titles, as the canvas's (the prototype: "Sections panel", "Options panel"); the right
  toggle is after "Print / PDF" (no "Generate version" yet).
- **The Markdown (slice 34, D-86; present):** "Markdown" between "Print / PDF" and the save pair, enabled as Print /
  PDF (the prototype's `can.exp()` and its title: the app has no export right, D-80); the app's dialog component (the
  prototype: a native `<dialog>`); Copy toasts "Markdown copied." only once the browser took the text, else "The browser
  did not allow copying. Select the text and copy it." (the prototype toasts either way); the text is built from the
  document's content tree (the prototype walks the rendered HTML), so each figure is its own `erDiagram` block in syntax
  Mermaid 9.4.3 to 12.3.0 parse, with its lists under it (the prototype draws the model's first 12 logical entities in
  every block); the front matter's `language` is a code and `generated` has its offset (the prototype: "English",
  "2026-11-21 08:05"); the file name transliterates Polish and German letters (the prototype turns "Słownik danych"
  into `s-ownik-danych.md`); the nine rules of Łukasz's review of the prototype's sample hold (the sample breaks them).
- **The editor's right panel (slice 28, D-83; the review's findings 1 to 12; the prototype is not changed for them):**
  every field, select, text area and group is named from its label (the prototype's labels are not tied to their
  controls); the Document panel folds Scope, Style, Header and footer, Cover and Sharing, in that order, with Header and
  footer and Cover shut at first (the prototype: plain headings, Sharing between Scope and Style); a section's own
  options come before Heading and "Start on a new page" (the prototype puts them first); short segment labels with the
  full sentence in the hint (Mappings included, the long texts, the dictionary's Layout, Model overview's figures); each
  section's long-text label names its own long texts (the prototype: one label, "definitions, descriptions, rules,
  notes", everywhere); "For each table" above Source tables' table options; a figure's view and orientation on one row,
  its size on its own, and the star's size as wide as its row; "Nothing by default" as the header's right placeholder
  (the prototype: "empty"); hints under an option that is ticked while nothing in the document uses it (Source-to-target's
  Note, Source tables' table note and classifications, the dictionary's concept frames, the style's List of figures).

## The look and the layout (slice 37, D-89; slice 38, D-90)

Slice 37 takes the prototype's look of 26 November 2026 (the design system's tokens, controls and targets) and none of
its layout. **Done:** white pages, panels, navigation row and the canvas tabs' strip; `--ink-3`, `--map`, `--warn`,
`--line` and `--line-control` at the prototype's values (the canvas's cards keep their own edge, `--im-card-line`, A1);
controls with radius 8, fields 32 px on pages and in the inspector and 28 px in toolbars, icon buttons 28 px in panels and
24 px in dense rows, `.btn.sm` 28 px; the left panel's tabs at natural width; the status bar's check, the path's
buttons, folds, swatches and `.flag` at their sizes; InfoDocumenter's section actions on hover, on the selected section
and on focus, 28 px, dimmed at 30 %, and the `dseg` look (a wider track shared by its buttons).

**Done in slice 38 (the layout, D-90):**
- the canvas toolbar (`#ctb`) over the canvas, centred, with "Names ▾" and "More" by its own room; the fits and
  placements leave it 70 px; the Changes bar under it;
- the slim top bar (the path with 240 or 280 px switchers, the working context's label at least 40 px at every width,
  Undo, Redo, the save pair, the account) and the phone's top bar (the toggles, the path, the account);
- InfoDocumenter's bar in one 48 px row (`.de-top`), under the app's top bar;
- the homes without side panels, the project home in two columns, both 1,320 px wide, "Other projects" and "Other
  workspaces in …"; list rows where the name wins; the canvas tabs' fade on the phone.

**Deliberate differences in slice 38:** "More" in place of the prototype's sideways-scrolling toolbar (the toolbar
scrolls only below 313 px of room, B2); "Names ▾", which the prototype does not have (DS3.1, B1); the Changes bar, the
app's own, under the toolbar; InfoDocumenter's bar under the app's top bar, not in its place (DS3.3), with the save
pair (D-84); "Generate version" not built (not in the app); one lifecycle card in the prototype's grid of four (the
others are not built); no panels' toggles on the homes (the panels there would be placeholders, B4); the switchers'
titles start with the full name; "Other workspaces in …" without the client (a new read).

**Not built, later:** the "Proposals" tab (InfoCatalog 3); a canvas in a second window. "All apps" (`#tApps`) is built
in slice 39 (D-91, InfoCatalog below).

**Deliberate differences:** the dark values are written under Tailwind's `@variant dark`, not under
`@media (prefers-color-scheme)` (D-85); the small button's text is 12 px, not 13 px (its width kept, S33-05, S6A-10);
native check boxes (F9; native selects until slice 49, AD-47); titles without shortcuts (A4, `docs/ideas.md`); from 1,001 to 1,300 px the top bar's
tools were 7 px apart in slice 37 (8 px again since slice 38).

## Design 3 (slice 49, D-102, D-103, AD-47)

Slice 49 takes the prototype's Design 3 (`docs/prd/slice-49-design-3.md`) where the PRD asks for it. **Done:**
- one drop-down for every list (`Select`: a ticked choice, groups, a description per option, a concept's square, search
  from 10 options by the options' own names), segments for fixed choices of 2–4, no native `<select>` (AD-47);
- the details panel's density (28 px fields, 13 px section heads with a hairline, counts as chips), its head (the kind
  line and the stored name under it), its ‹ › (D-103);
- the left panel's tabs in one row with "More ▾", the trees' heads, 16 px indents, names before extras, one fold toggle
  and Alt+click;
- one path at the top, ending where you are; the row under it without crumbs;
- the homes: headings, Settings in one column, the project home with Canvases first and the checks as compact groups;
- the bus matrix on the whole screen with upright heads, sticky axes and a crosshair;
- no text under 12 px, measured by `npm run ui:check` (D-102).

**Deliberate differences:**
- the tabs have "More ▾" only, not the prototype's switch "Two rows · More ▾" (the PRD);
- the row under the top bar keeps the canvas's view chips beside Back and Forward (the PRD said Back and Forward only;
  the chips have no other place);
- the panel's ‹ › history lives in the browser's local storage per workspace and person, not in memory (D-103);
- the checks' open groups are kept for the tab (`sessionStorage`), not in memory (T6);
- segments for every fixed choice of 2–4, not only the documentation languages; Orientation and Rows stay drop-downs (B4);
- the drop-down's list has no key-help foot, and the canvas tabs' count is 12 px, not 11.5 (no text under 12 px);
- Settings' Modules hold InfoCatalog's box too (B10);
- the bus matrix's "Used by" keeps the app's words, upright in its 32 px column; the SCD type follows the name on the
  same upright line (two lines did not fit 32 px);
- the drag grip "⋮⋮" stays 11 px, the one agreed exception to the 12 px rule.

## InfoCatalog (slice 39, D-91)

The prototype's `PLAT` block and its `pf-` CSS (the sign-in card, `landing()`, `catalog()`, the Search tab, the drawer).
Slice 39 built the entry and search (`docs/prd/slice-39-acceptance.md`): the landing zone with the licence, "All apps",
who reads what and the workspace's switch, search across every layer with the kind tabs, the details drawer with the
keyboard and "← Back", the item's address, Context (canvases and documents), Open in InfoMapper and "← Back to
InfoCatalog".

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| Lineage and Impact | the drawer's sections: where an item comes from and what it feeds | the drawer | built, slice 40 (D-92) |
| Facets, "has / has no", the query line | filters beside the search | the Search tab's filters row | built, slice 40 (D-92) |
| Saved filters | "Saved filters ▾" and "Save…" | the filters row | later |
| Conditions on catalog content, proposals, notes and owners; a mapping's kind and a relationship's name as a "where" | more condition layers and fields | the condition dialog | InfoCatalog 2 and 3, later |
| The lineage table, Markdown and CSV | the results as a lineage table; an export | the Search tab, the summary's buttons | built, slice 41 (D-93) |
| "Open in a window" | the drawer's item in a second window | the drawer's header | built, slice 41 (D-93, AD-43) |
| Tags in Show and the exports, a CSV separator choice, saved tables | the table's and the exports' catalog content | the lineage table, the export dialog | tags, owners and stewards in Show and the exports built, slice 45 (D-99); a CSV separator choice and saved tables later; the item's "## Catalog" in Markdown built, slice 42 (D-94) |
| The Display menu | how results are drawn (rows, blocks), dark styles of the blocks | the Search tab | idea |
| Context kinds as tabs | projects, canvases, documents and baselines as kind tabs | the kind tabs | idea |
| Catalog content | descriptions, examples and tags, the Catalog box and its dialog, the mark "Catalog", "#" searches, the tile's third bullet | the drawer, the results, the landing tile | built, slice 42 (D-94) |
| Source systems as a kind | the "Source systems" kind tab, a system's details | the kind tabs, the drawer | built, slice 42 (D-94) |
| Completeness, notes | the rest of the catalog's content (owners, stewards and "Catalog editors" done in slice 44) | the drawer, the dialog | completeness built, slice 45 (D-99); notes InfoCatalog 3 |
| Proposals | proposals to the modeller; InfoMapper's Proposals tab and inspector box | the drawer, InfoMapper's tabs | InfoCatalog 3 |
| ✦ Ask | a question to an AI model | the search field | a separate decision (AD-41) |
| The sign-in card | "One account for InfoMapper and InfoCatalog" | the sign-in page | – (the sign-in page is unchanged) |

**Deliberate differences in slice 39:** who reads what is the PRD's, not the prototype's (the prototype lists only the
member's workspaces and falls back to "Reader"): a member without a role reads a workspace whose switch is on, and sees
"You have no role in {workspace}. Ask its owner for access: {owners}." in place of "Open in InfoMapper"; "All apps" stays
in the top bar at every width, before the organization switcher (the prototype moves it to the navigation row below
1,360 px, C6); the InfoCatalog tile's third bullet is "Where each item is used, on canvases and in documents"; the
documents are in the drawer's Context (the prototype has them in Impact); a kind tab with no result is disabled, not
hidden; "{n} more: narrow the search" below the first 200 (the prototype: "{n} results, the first 200 shown"); case and
accents are folded ("zrodlo" finds "źródło"; the prototype folds neither); an item's address the person may not read is
the app's not-found page; "{n} results" without the Markdown button; a classification or a stereotype opens the Metadata
conventions tab.

**Deliberate differences in slice 40** (D-92, `docs/prd/slice-40-acceptance.md`):
- **How far Lineage reaches:** to the ends, both ways, along mappings, calculation inputs and dimensional mappings
  (C2); the prototype takes one step along mappings.
- **Which requirements:** a requirement's scope, as Traceability and Focus read it, plus a column or a table a mapping
  reads into a scope attribute (C1). Impact lists the requirements of an affected attribute or with an affected entity as
  an item, not every requirement of an affected entity (the prototype's L12529).
- **Documents** stay in Context and are in Impact too, with the canvases; the prototype has them in Impact only.
- **The empty Lineage** is "Nothing feeds or uses it yet." when no mapping, calculation, dimensional mapping or
  requirement touches the item; the prototype shows it at one node or fewer.
- **InfoCube's kinds** have Lineage and Impact as InfoMapper's (C5); a dimensional attribute that is no measure or key
  reads "{Dim}.{attribute}" and opens its fact or dimension (C3). Classifications and stereotypes have neither.
- **The drawer's "Requirements"** group is "Linked requirements (n)", the direct links (C4).
- **Facets:** "No definition" only on the kinds whose definition the modeller writes (C6), not on tables, columns and
  mappings; "Not mapped" leaves out a column marked not needed or retired; Status grouped by what it is of; System on
  mappings and InfoCube's kinds too; "Clear" clears the filters and the conditions, not the text or the kind tab.
- **Conditions** keep only the kinds where their layer can exist, under "has" and "has no" (the prototype's "has no"
  passes every item without the layer); the query line writes "has personal data".
- **The address** holds the filters and the conditions (`f=`, `c=`) as codes and folded names (C7); the prototype keeps
  them in the page.

**Deliberate differences in slice 41** (D-93, AD-43, `docs/prd/slice-41-acceptance.md`):
- **The rows** follow AD-42's function and D-92's C1, not the prototype's direct links (`reqLinks`): a requirement stands
  on the attributes its scope concerns (through a mapping, a calculation or a feed too), a mapping of several columns
  gives a row per column, a calculated attribute's rows come through its inputs (C2), and the dimensional level is only in
  the Dimensional attribute column (C4). A start from an item adds its untouched attributes or columns as gap rows (C1).
- **A gap** is a break from the source to the model (Source table, Source column, Mapping, Entity, Attribute); the
  prototype counts any ticked column that is empty.
- **The Workspace column** shows only while the rows span more than one workspace; the scope's labels are the search's.
- **"Filter the rows"** keeps a row when every word is in some cell, folded; the prototype looks for the whole text in one
  cell. **"Related to"** is the page's picker with a filter, not a native select.
- **The tab takes the context** (the drawer's item, the search) when it changed, and follows the drawer's item ("Column
  added: {Column}", the highlighted rows, "{name} is not in these rows."); ↑ ↓ and j k walk a column; the drawer has
  "Previous item" and "Next item"; a table cell puts the item on "← Back"'s trail; the start item's name is a link. The
  prototype has none of these.
- **A name in a cell** never breaks inside a word (spaces, `.`, `/` and `_` only), each column at least 96 px.
- **The exports** are made on the server (the table, the results, an item), streamed by `GET /catalog/export`; the
  front matter's keys are snake case (D-86), with `only_gaps` and `rows`; CSV has the formula guard; the item's Markdown
  has "## Characteristics" and, since slice 42, "## Catalog"; a mapping reads "Direct copy" or "Transformation" everywhere.
- **The details window** is named per tab and joined by a channel per tab (the prototype's one name would let two tabs
  steer one window); "Details window ↗" in the summary lines brings it forward; every link into InfoMapper acts in the
  main window; the window's "Open as a table" and "+{n} more" open the table in the main window.

**Deliberate differences in slice 42** (D-94, AD-44, `docs/prd/slice-42-acceptance.md`, step 1's § 11):
- **The box's words:** "No catalog entry yet." (the prototype adds ": a longer description, examples, tags"); "Changed by
  {person}, {date}" (the prototype "Last changed by"); the examples as a short list (value, note, mark), not a table;
  owner and steward since slice 44 (D-96).
- **Personal data** is S40-04's rule (C7 a), not the classification PII; the dialog's warning and the server's refusal
  are the PRD's words ("Personal data: made-up values only."); a reader never receives a real value; a writer sees a
  stored one marked "Real value on personal data: remove it or mark it made up".
- **The organization's tag list** is read from the entries, so a tag no entry uses leaves it; the prototype keeps a list
  that never shrinks (`addOrgTags`).
- **Search** reads the description and the tags, never the examples, owners or stewards; "#" searches tags (C6 a), which
  the prototype does not have. The tile's third bullet is "Descriptions, examples and tags written in the catalog".
- **A source system** is kept by its id (the prototype by its name, `sysIdOf`); its "Open in InfoMapper" selects it on a
  canvas that shows its tables (`?system=`).
- **A dimensional mapping** has no entry yet ("Catalog entries for dimensional mappings come later.", C1 a).
- **Markdown of an item** has "## Catalog" after Impact; a personal-data item's examples only as their number.

## Help (slice 48, D-100, D-101, AD-46)

The slice-48 prototype (`docs/prd/slice-48-prototype.html`, round 13b): its `HELP` block (the help page, the "?" on terms
and modules with their popover, "Open in example", the example window's bar) and `bikeModel()`, the example. Slice 48
built Help 1 (`docs/prd/slice-48-acceptance.md`): the page with chapters A–L, the 22 topics and the 75 greyed, the "?"
in eighteen places, the example "Example – Bike rental" read-only in a window of its own, its figures, "Approved by".

| Item | What it is | Where in the prototype | Planned |
| --- | --- | --- | --- |
| The other 75 topics | chapters B, the rest of C and D; the rest of G; E, F, H, I; J, K, L | `SOON` | Help 2 to 5 (`docs/help/README.md`) |
| The example's later content | Weather, the City Mobility Report, four more facts, documents, a baseline, labels, a second import file, catalog entries | the chapters' topics | Help 2 to 5 |
| The greyed InfoCatalog tile without its licence | the tile for everyone, greyed, its "?" working | `landing()` | not built (D-91 unchanged, Łukasz's answer 6) |
| "Prototype: grant/end licence", "Reset the prototype's demo data" | the prototype's own controls | the help's foot | never (the app has its licences and seeds) |
| Polish and German | the texts in the app's other languages | – | later (H1.1) |

**How the app differs from the prototype:**

- The prototype decorates labels by their text and keeps it on with a `MutationObserver`; the app draws the "?" by a
  prop with a registry (`src/domain/help/terms.ts`), so a renamed label fails the help test instead of losing its "?".
- The prototype builds the example in the browser in every window; the app serves it read-only from the server, the
  same file in every deployment (AD-46).
- "Open in example" inside the example's window: the prototype changes the topic in place; the app loads the topic's
  address in the same named window (the same result).
- The prototype's landing shows for everyone and greys the tile; the app's shows only to a catalog reader (D-91).
- The prototype's labels "Copy of" and "If not found" are the app's "Copied from" and "When no match"; the Unknown
  member's "?" stands after its toggle.
- The "?" next to "Data Vault 2.0 mode" and "Four-eyes approval" stands after the check box's label, outside it; the
  Baselines tab's after the tab, outside its link; the InfoCatalog tile's after its name and "New" chip (slice 48, step 4b).
- The help's article stands in the middle of the room beside the topics, its text at the prototype's 920 px; the
  prototype puts it at the left and leaves the rest empty (fix/help-article-centred, Łukasz, 9 December 2026).
- An edit in the example gets the app's reader refusal ("As a reader you cannot …"), not the prototype's "You can only
  read this workspace." (Łukasz's answer 3).

## The app ahead of the prototype (slice 22)

To be brought into the prototype at its next handover (slice 21's two lines are in the prototype since slice 22's):

- **A fact's Dimensions show "no match → {value}" on a line of its own**, under the dimension's name and its key, so both
  stay whole at the panel's default width (Łukasz, slice 22 step 3); the prototype has it on the key's line.
- **Slice 46 (D-97, no prototype change, Łukasz's choice):** the data dictionary's entity field and attribute column
  "Alias" (on in "Data dictionary for the business"); the armed delete wrapping in its panel; white side panels; the
  details panel keeping its panel while a new item's row is on its way; a parked mapping input kept for its mapping with
  its toast; a change card's "Already mapped: settle"; the Delete key removing the selected cards from the canvas; the
  Markdown dialog's "Preparing Markdown…".
- **Slice 47 (D-98, no prototype change, Łukasz's choice):** "Show on canvas" at the end of every element panel's kind
  line (the prototype has none; it follows its "On canvases" list, `placeNear` and "Add to this canvas"); the shown
  object's flash, the zoom rule and the best canvas; a row's place-or-show icon in "Comes from", "Feeds" and InfoCube's
  feed lists; the mapping panels' trace pills placing or showing their end; Back after a jump returning to its view.

## Not product features

- **"Demo data restored" and "Reset the prototype's demo data":** the prototype's own reset. The app has
  `npm run reset-dev-data`.
- **The importer's sample links and its fixed date and person:** prototype only (P10, PRD 7a section 8).
- **"Signing out is not part of the prototype.":** the app signs out.

**Deliberate differences in slice 45** (D-99, `docs/prd/slice-45-acceptance.md`, step 1 and Łukasz's answers):
- **"Fed"** follows slice 40's rule (a calculated attribute counts only through its inputs); the prototype takes any
  calculated attribute as fed.
- **"Personal data covered by a rule"** asks for a Data quality rule among the attribute's requirements by scope (Q-B a);
  the prototype takes any requirement linked to the attribute directly.
- **Description** of a table or a column is also met by the modeller's note (Q-A a).
- **The fix hints** leave out "or a proposal" (InfoCatalog 3) and are the PRD's longer ones ("InfoMapper: a mapping, or
  Not needed").
- **The section** comes last, after Responsibility (the prototype draws it between Responsibility and the Catalog box;
  slice 44 put Responsibility after the Catalog box).
- **The facet "Catalog and gaps"** stays slice 40's "Gaps"; "Has a catalog entry" is the condition layer "Catalog entry"
  (no "where"), not a flag, and the prototype's "where" Owner, Data steward and Tag are slice 44's layer and the facet.
- **The query line** says `completeness = Complete` (the prototype writes "undefined = Complete") and `tag = #Core`.
- **Show** has "Tags" and "Owner and steward" as ticks of their own (the prototype merges tags into "Classifications and
  tags" and has no owner or steward); the table's exports carry them per ticked column.
- **Markdown's** "## Completeness" stands after "## Catalog" (the prototype's after Impact).

**Deliberate differences in slice 44** (D-96, AD-45, `docs/prd/slice-44-acceptance.md`, § 10 and steps 3 to 5):
- **Responsibility** stands after the Catalog box (the prototype draws it before); a dimensional mapping has none (R5 a).
- **Who may open "Organization settings…"** is the organization role (owner, admin), not an Owner or Admin of one of its
  workspaces (`orgAdmin`); the item shows only with the InfoCatalog licence.
- **The editors' sentence** leaves out "and decide owner proposals" until InfoCatalog 3 (R1 a); the save's toast is
  "Saved the organization settings of {organization}." (the prototype names the editors).
- **A typed name's spelling** follows the catalog's folding (letter case and accents, R2 b); the prototype compares letter
  case only.
- **A requirement's owner** in the dialog is a read-only field (the prototype's disabled `<select>`).
- **The members' list** sorts by name as read (`localeCompare`), so "Łukasz" stands before "Piotr".
