# Help 1, the topics rewritten (the richer form)

Status: **accepted** (10 December 2026); D2 and M5 written out in full on 10 December (step 1 of the fix found them only
referenced). Earlier: **Chapter A accepted** (Łukasz, 10 December 19:03: "Rozdział A wygląda OK"). **Chapters C and D accepted** (19:05:
"C i D wyglądają OK"). **Chapter G accepted** (19:08: "OK, jedziemy dalej").
**Decided (ii) (a):** the example gets a minimal baseline (with a few changes after it), one document (InfoDocumenter on in
the example) and two or three catalog entries, so Baselines, InfoDocumenter and InfoCatalog each have a real place. The form was accepted by Łukasz on 10 December 2026 ("Taka forma mi odpowiada
… dają wartość użytkownikowi końcowemu"), from the sample `claude/help-sample-topics.html` (Transformation, Four-eyes
approval). Written for the app as it is after slice 49 (`dev` at `3e44d6a`); labels checked against the code. Chapter by
chapter, each for Łukasz's approval; then a CC fix turns them into the topic records (`src/domain/help/topics.ts`,
whose fields grow for the new sections) and gives every topic its own "Open in example" place.

## The form

| Section | Guide (chapter A) | Term | Module |
| --- | --- | --- | --- |
| Lead: one or two sentences (also the "?" popover's text) | yes | yes | yes |
| Why it matters / The problem / What it is for, with one callout | yes | yes | yes |
| How to … : 4–7 steps with the app's exact labels | yes | yes | yes |
| In the example: a figure where it helps, then a numbered walk-through ("do this" → "you see this") | yes | yes | yes |
| Open in example: the place and the words under the button | yes | yes | yes |
| Rules the app applies: When → What the app does, with its real messages | no | yes | yes |
| Common mistakes: 3–4, each explained | 2–3 ("Good to know") | yes | yes |
| Related topics: 3–4 with a one-line reason | yes | yes | yes |

Conventions: `UI label` = an exact label of the app; *"…"* = an exact message of the app. Words marked **[CC: check]**
are for CC to confirm against the app before building; anything else was read in the code at `3e44d6a`.

**New kinds of "Open in example" place** (for the CC fix): the example's **workspace home** (with a tab), a **project
home**, a **canvas with nothing selected**, and, as today, a **canvas with an object selected** (`map=`, `entity=`, `row=`,
`rel=`, `ext=cube_mapping:`).

---

## Chapter A. Getting started

### A1 Organizations and workspaces (`a_orgs`, guide)

**Lead.** An organization is your company or client; a workspace inside it holds one model with its own people, roles,
settings and baselines.

**Why it matters.** A consultancy models for several clients, a company for several programmes. Each needs its own model,
its own team and its own rules, and must never see the others' work. In InfoMapper that boundary is the workspace: people
are given a role per workspace, and everything inside it, from the conventions to the baselines, belongs to that one model.

> **Rule of thumb.** One warehouse or one programme, one workspace. Split into projects inside it, not into more
> workspaces, when the same model is seen by different audiences.

**How to find your way.**
1. The top bar's path starts with the organization, then the workspace: each name has a menu.
2. The organization's menu lists your organizations; `Organization settings…` is there for Owners and Admins.
3. The workspace's menu lists the workspaces of this organization with your role in each, then `Workspace home`, `Help and
   examples`, `Open the example` and, if you may, `New workspace` with its documentation language.
4. On the workspace home the tabs are `Overview`, `Documentation` (with InfoDocumenter on), `Baselines (n)`, `People (n)`,
   `Metadata conventions` and `Settings`.
5. A banner under the workspace's name says what you may do when you are not an editor, e.g. *"You are a Reader here:
   read-only."*

**In the example.**
1. **Open the example on this topic.** → The example's workspace home: *Example – Bike rental*, in the organization
   *Example*, with the line *"The help's example: one bike rental model, the same for everyone and read-only."*
2. **Read the banner.** → *"You are a Reader here: read-only."* [CC: check the exact words for the example's viewer]
3. **Look at the tabs.** → `Overview`, `Documentation`, `Baselines (1)`, `People (2)`, `Metadata conventions`,
   `Settings`: InfoDocumenter is on in the example, and one baseline was signed off.
4. **Open People.** → Alex Modeller (Modeler) writes the model, Sam Reviewer (Reviewer) approves it.
5. **Open the workspace's menu in the top bar.** → The example is not in your list of workspaces; it lives on its own.

**Open in example:** the example's workspace home, `Overview` tab. Words: *"on its workspace home"*.

**Good to know.**
- **A role is per workspace.** You can be an Owner in one workspace and a Reader in another of the same organization.
- **An archived workspace is read-only for everyone**, Owners included, until it is restored on its Overview.

**Related topics.** Projects and canvases (inside a workspace) · People and roles (Help 4) · Baselines (what was signed
off) · Metadata conventions (Help 2).

### A2 Projects and canvases (`a_projects`, guide)

**Lead.** A workspace holds one model. Projects group canvases, and every canvas shows a part of that same model.

**Why it matters.** One model serves many audiences: the sales team wants its subject area, the developers the star they
build, the architects the overview. Copying the model for each of them makes copies that drift apart. In InfoMapper there
is only one model; a project is a set of canvases for one audience or delivery, and a canvas is a view: the same entity can
stand on many canvases and is still one entity.

> **Rule of thumb.** Change it once, see it everywhere: rename an attribute on one canvas and every canvas, mapping and
> document shows the new name.

**How to use it.**
1. On the workspace home, open a project from its tile; the tile draws the project's own first canvas. `New project`
   makes one.
2. On a project's pages the top bar's path ends at the project; its menu switches project, opens `Project home` or makes a
   new project.
3. The project home shows its figures, then `Canvases` first, with `+ New canvas` and `Add from another project` beside
   the heading, then `Model consistency` and `Model checks`.
4. A canvas opens as a tab above the drawing; its count chip says how many cards it holds. A canvas can belong to several
   projects.
5. In the object browser, `Only what this project uses` narrows the list to what the project's canvases show.

**In the example.**
1. **Open the example on this topic.** → The project home of *Learn: A Getting started*. [new place kind]
2. **Look at Canvases.** → One canvas, *Overview: logical model*.
3. **Switch project with the path's project menu.** → Four projects, one per help chapter: *Learn: A Getting started*,
   *Learn: C The logical model*, *Learn: D Mappings*, *Learn: G InfoCube*.
4. **Open Learn: D Mappings.** → Three canvases, one per topic: *Topic: Direct copy*, *Topic: Transformation*, *Topic:
   Several inputs*. The entity Customer stands on the overview and on *Topic: Direct copy*: it is the same Customer.

**Open in example:** the project home of *Learn: A Getting started*. Words: *"on the project home of Learn: A Getting
started"*.

**Good to know.**
- **Removing a card from a canvas does not delete the object.** It stays in the model and in the object browser; delete it
  from its panel if you really mean it.
- **A canvas shared by two projects is one canvas:** moving a card moves it in both.

**Related topics.** Organizations and workspaces · The panels and the object browser · Show on canvas and model checks ·
Canvases and frames (Help 4).

### A3 The panels and the object browser (`a_panels`, guide)

**Lead.** On the left the object browser lists the model by `Model`, `Sources`, `Requirements` and `Cube`; on the right
the details panel shows what is selected; at the bottom the status bar sums up the canvas.

**Why it matters.** A real model has hundreds of entities and thousands of columns. You need one place to find anything,
whether it is on this canvas or not, and one place to read and change what you found, without opening dialogs.

> **Rule of thumb.** Left to find, right to read and change, the canvas to see how things connect.

**How to use it.**
1. The object browser's tabs stand in one row; those that do not fit wait under `More ▾`. The browser remembers the tab
   you chose.
2. Concepts group the entities in `Model`, systems and schemas group the tables in `Sources`. A filled dot means the object
   is on this canvas, a ring that it is on another one. Drag it onto the canvas, or click to add it.
3. `Search names and fields` finds by name and by field; `Only on this canvas` and `Only what this project uses` narrow
   the list.
4. Fold or open every group with the box above the list, or Alt+click a group's heading.
5. Select a card, a row or a line: the details panel shows its kind (e.g. *Entity · Object*), its name and its fields.
   With nothing selected it shows the canvas: `Mapping coverage`, `Needs attention` and `Model checks`.
6. The status bar counts the canvas's mapped attributes, mappings and drafts, type problems, relationships, covered
   requirements, open notes and model checks.

**In the example.**
1. **Open the example on this topic.** → The overview, with the entity Rental selected.
2. **Read the details panel's head.** → *Entity · Link*, then *Rental*: a link between Customer, Bike and Station (its
   stereotype is Link in the seed).
3. **Look at the object browser's Model tab.** → Four concepts, Customer, Rental, Fleet and Stations, with their five
   entities; the counts in chips.
4. **Switch to Sources.** → Two systems: *BOOKING* with CUSTOMER, STATION, RENTAL and CODE, and *FLEET* (an Excel file)
   with BIKE and BIKE_MODEL.
5. **Click an empty spot of the canvas.** → The details panel shows the canvas: its mapping coverage and its model checks.

**Open in example:** the overview, Rental selected. Words: *"on its overview, with Rental selected"*.

**Good to know.**
- **The dot tells where an object is:** filled, on this canvas; ring, on another one; none, on no canvas yet.
- **Narrowing the left panel hides tabs, not data:** look under `More ▾`.

**Related topics.** Search, Back and Forward · Show on canvas and model checks · Entities and attributes (Help 2) · Sources
and their import (Help 2).

### A4 Search, Back and Forward (`a_nav`, guide)

**Lead.** Find any object by its name or a field, and step back to where you were, also across canvases.

**Why it matters.** Following lineage means jumping: from an attribute to its mapping, to the source column, to another
table on another canvas. After three jumps you want to get back without looking for the way.

> **Rule of thumb.** `‹` in the details panel goes back one object; `Back` above the canvas goes back one jump.

**How to use it.**
1. Type in `Search names and fields` at the top of the object browser; the matches stay under their concepts or tables.
2. Click a match to select it; if it is on another canvas, `Show on canvas` takes you there.
3. `‹` and `›`, at the right of the details panel's head, go to the object selected before and forward again; their
   tooltip names it, e.g. *"Back to Customer.email (on Overview: logical model)"*. They switch canvas when they must.
4. `Back (Alt+←)` and `Forward (Alt+→)`, at the left of the bar above the canvas, step through the jumps: canvases opened,
   objects shown.
5. Your browser remembers the panel's steps for this workspace, also after a reload. Each window has its own: the example's
   window does not change your work's.

**In the example.**
1. **Open the example on this topic.** → The overview, with Customer.email selected.
2. **Type `phone` in Search names and fields.** → Customer with its attribute *phone* in Model; in Sources, CUSTOMER with
   *PHONE*.
3. **Click phone.** → Its panel. Now press `‹` in the panel's head. → Back to Customer.email.
4. **Open Learn: D Mappings, canvas Topic: Direct copy, and select Customer.** → Press `‹` twice: the overview opens again
   with Customer.email selected.

**Open in example:** the overview, Customer.email selected. Words: *"on its overview, with Customer.email selected"*.

**Good to know.**
- **The browser's own Back does not add panel steps,** so after it the panel's `‹` may name an older object than the one
  shown.
- **Search finds fields too:** a definition or a source column's name, not only object names. [CC: check what the
  search matches]

**Related topics.** Show on canvas and model checks · The panels and the object browser · Lineage (Help 2).

### A5 Show on canvas and model checks (`a_show`, guide)

**Lead.** `Show on canvas` brings any object into view, selected and centred; model checks list what in the model needs
attention.

**Why it matters.** A panel, a requirement or a document names an object, but you need to see it with its neighbours. And
in a large model gaps hide easily: a dimension without an unknown member, an attribute nobody feeds, a type that does not
fit. The app finds them for you; you decide what to do with each.

> **Rule of thumb.** A check is a question, not an error: close the gap, or keep it on purpose and say why in a note.

**How to use it.**
1. In any details panel, `Show on canvas` opens a canvas where the object is, selects it and centres it; on another
   project's canvas the app says *"Switched to the project …"*.
2. Not on any canvas? The panel says *"Not on any canvas."* Drag it from the object browser onto one.
3. With nothing selected, the details panel lists the canvas's `Model checks`; click one to select its object.
4. The project home's `Model consistency` and `Model checks` show one line per check with its severity, name and count;
   High is open, the others open with a click.
5. The status bar's `Model checks` counts them for this canvas.

**In the example.**
1. **Open the example on this topic.** → The canvas *Topic: Role-playing dimensions*, nothing selected.
2. **Read Model checks in the details panel.** → One check, on purpose: *Dimensions without an unknown member*: Dim Date,
   used by Fact Rental. [CC: check the check's exact line]
3. **Click it.** → Dim Date is selected and centred.
4. **Press Show on canvas in Dim Date's panel.** → The canvas stays; the card is centred again.
5. **Open the project home of Learn: G InfoCube.** → The same check, as one line in Model checks.

**Open in example:** the canvas *Topic: Role-playing dimensions*, nothing selected. Words: *"on the canvas Topic:
Role-playing dimensions"*.

**Good to know.**
- **Checks follow the canvas** in the panel and the project on its home: a check on a card you never placed does not show
  in this canvas's panel.
- **A deliberate gap stays a check.** Write a note next to it, so the next reader knows it was a choice.

**Related topics.** Search, Back and Forward · Unknown member · Model checks in full (Help 4).

### A6 Help, the "?" and the example (`a_help`, guide)

**Lead.** A `?` next to a label explains it in a sentence; its page explains it in full; `Open in example` shows it in a
worked model that opens in a window of its own.

**Why it matters.** A definition alone rarely shows how a feature is used. Help in InfoMapper is built on one example, a
bike rental, that uses every feature once, the same for everyone and read-only, so that what you read and what you see
match.

> **Rule of thumb.** Read the `?`, open the page when you need the how, open the example when you need to see it.

**How to use it.**
1. Click a `?` next to a label (e.g. `How the value is carried`) or a module (e.g. `InfoCube` in Settings): a sentence and
   `See example →`.
2. `Help` in the top bar, or `Help and examples` in the workspace's menu, opens the pages by chapter, A to L; topics still
   to come are greyed with the help slice that brings them.
3. `Open in example` opens the example in a new window, on the topic's own place. The bar says *"Example · the same for
   everyone · read-only"*.
4. `← Back to work` or Esc closes the help; your canvas, selection and undo are as they were.
5. If nothing opens: *"The browser blocked the new window. Allow pop-ups for this page, then try again."*

**In the example.**
1. **Open the example on this topic.** → The canvas *Topic: Direct copy*, with CUSTOMER.EMAIL → Customer.email selected.
2. **Click the `?` next to How the value is carried.** → Direct copy and Transformation, each with its sentence.
3. **Try to change the status.** → *"You can only read this workspace."* [CC: check the exact refusal in the example]
4. **Close the example's window.** → Your own work is as you left it.

**Open in example:** the canvas *Topic: Direct copy*, CUSTOMER.EMAIL → Customer.email selected. Words: as the app makes
them.

**Good to know.**
- **The example grows with the app:** every new feature brings its topic and its place in the example.
- **One example window is reused:** the next `Open in example` goes to the same window.

**Related topics.** Organizations and workspaces · Direct copy · Transformation · InfoCube.

---

## Chapter C. The logical model

### C1 Calculated attribute (`calc`, term)

**Lead.** An attribute whose value is computed from other attributes of the same entity, not taken from a source.

**The problem.** Some values exist in no source column: a rental's duration follows from its start and end, a price per
kilometre from the price and the distance. If you map such an attribute from a source anyway, or leave it unmapped, the
model hides where its value comes from, and the coverage of a requirement that needs it looks wrong.

> **Rule of thumb.** If you can write the value as a formula over the entity's own attributes, calculate it; if a source
> already holds it, map it. Never both.

**How to do it in InfoMapper.**
1. Select the attribute. Under `Calculated from`, choose `Calculate from attributes…`.
2. Pick its inputs among the same entity's attributes (an attribute calculated from this one cannot be chosen: no cycles).
   `Add inputs…` adds more later.
3. Write the rule. Plain words or standard SQL, platform-neutral.
4. Read the line under the rule: *"Every input is mapped."* or *"Not yet: … is not mapped."* An input that is itself
   calculated counts through its own inputs.
5. On another entity, `Used by` lists the attributes calculated from this one.
6. `Stop calculating` makes it a plain attribute again.

**In the example.**
1. **Open the example on this topic.** → The canvas *Topic: Calculated attribute*, Rental.duration_min selected.
2. **Read Calculated from.** → Two inputs, start_time and end_time, and the rule `DATEDIFF(minute, start_time, end_time)`.
3. **Read the line under it.** → *"Every input is mapped."* Both inputs come from RENTAL by direct copy, approved.
4. **Look at the row on the card.** → A calculated mark instead of a source dot; its tooltip shows the rule.
5. **Open Learn: G InfoCube, Fact Rental.price_per_km.** → The same idea one level up: `price / NULLIF(distance_km, 0)`,
   calculated inside the fact.

**Open in example:** *Topic: Calculated attribute*, Rental.duration_min selected (as today).

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| An input is not mapped | *"Not yet: … is not mapped."*; requirement coverage treats the attribute as not covered |
| The attribute is also mapped or fed directly | *"It is also mapped directly. Keep one way to get its value: the calculation or the mapping."* |
| You pick inputs | Only attributes of the same entity; one calculated from this attribute is shown done and cannot be chosen |
| An input is deleted | It leaves the calculation; the line names what is still missing [CC: check] |
| A document is made | InfoDocumenter prints the rule with the attribute [CC: check the section] |

**Common mistakes.**
- **Calculated and mapped.** Two ways to the same value will disagree one day; the app warns, keep one.
- **Inputs from another entity.** A calculation reads its own entity only. Bring the value over first: a relationship and
  a foreign key copy, or calculate in a dimension or fact in InfoCube.
- **A dialect in the rule.** `DATEDIFF(minute, …)` is widely understood; `NVL` or `ISNULL` ties the model to one
  database: say "the first non-empty of …" or use `COALESCE`.

**Related topics.** Keys and foreign key copies · Transformation · Measures and additivity · Requirement coverage (Help 2).

### C2 Keys and foreign key copies (`keys`, term)

**Lead.** A primary key identifies a row; a business key is how the business recognises it; a foreign key is a copy of
another entity's key that follows its original.

**The problem.** A reference between entities only works if the foreign key has the same type as the key it points to.
Typed by hand, the two drift apart the first time someone widens the key. And a database's surrogate id is not what the
business uses to find a customer: you need to know which attribute is the business key.

> **Rule of thumb.** Never type a foreign key: copy the key. The copy then follows its original's type for you.

**How to do it in InfoMapper.**
1. In the attribute's `Flags`, mark `Primary key`, `Business key`, `Foreign key`, `Personal data` or `Can be empty`.
2. To make a foreign key, use `Copy` in the key's row menu, then `Paste attribute "…"` in the other entity's card menu. A
   copy of a primary key is flagged `Foreign key` at once. [CC: check the menu wording]
3. The copy's panel says `Copied from` with a link to its original; the original's panel lists its `Copies`.
4. The copy follows its original's data type, length, precision and scale, and `Personal data`: they are read-only on the
   copy, and a change on the original reaches every copy in the same step.
5. `Stop following` makes the copy independent, e.g. when it is deliberately of another type.
6. Draw the relationship between the two entities; for two references to the same entity give each its role.

**In the example.**
1. **Open the example on this topic.** → *Topic: Keys and copies*, Bike.model_code selected.
2. **Read the note under its name.** → `Copied from` Bike Model.model_code. Its type is read-only: *"Follows …"*.
3. **Click the link.** → Bike Model.model_code: `Primary key`, and under `Copies`, Bike.model_code.
4. **Select Rental.** → Five copies of keys: customer_id, serial_number, start_station_id and end_station_id, the last two
   both copies of Station.station_id, one per role (Start station, End station).
5. **Select Customer.customer_number.** → `Business key`: what the booking team uses to find a customer, while
   customer_id is the system's id. The source says so too: CUSTOMER.CUST_NO is classified *Business key* in Sources.
   [seed: the source columns are classified Business key already (CUST_NO, STATION_CD, RENTAL_NO, SERIAL_NO,
   MODEL_CODE); add the logical flag `Business key` to Customer.customer_number, Station.station_code,
   Rental.rental_number and Bike Model.model_code]

**Open in example:** *Topic: Keys and copies*, Bike.model_code selected (as today).

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| You change a followed field on a copy | Refused: *"This attribute follows …. Use "Stop following" to change it."* |
| The original's type changes | Every copy, and every copy of a copy, takes the new type in the same step; one undo reverts all |
| The original is deleted | The copies stay; each says it was copied from an attribute *"which was deleted"* until undo brings it back |
| A copy of a primary key is made | It is flagged `Foreign key` |
| A key is marked `Personal data` | Its copies are too |

**Common mistakes.**
- **A foreign key typed by hand.** It looks right until the key is widened. Copy it instead.
- **A surrogate id as the business key.** `customer_id` changes when systems migrate; `customer_number` is what people use.
- **Two references without roles.** Rental points to Station twice; without "Start station" and "End station" nobody
  knows which copy is which.

**Related topics.** Calculated attribute · Role-playing dimensions · Relationships (Help 2) · Personal data (Help 2).

---

## Chapter D. Mappings

### D1 Direct copy (`direct`, term)

**Lead.** The source column's value reaches the attribute as it is: no rule, no change of type, unit or meaning.

**The problem.** Most attributes take a column's value unchanged. You want to say exactly that, mark who checked it, and
let the app compare the types, without writing a rule nobody needs.

> **Rule of thumb.** If the business would read the raw column and the attribute the same way, it is a direct copy.

**How to do it in InfoMapper.**
1. Drag the column onto the attribute's row on the canvas, or pick it in the attribute's panel under `Add a source column`.
2. Select the mapping: its line, or the column under `Comes from` in the attribute's panel.
3. `How the value is carried` stays at `Direct copy`; `Inputs` holds exactly one column.
4. Read the type check under it, e.g. *"varchar(120) widens to String(120) without loss."* or *"… does not fit …"*.
5. Set the `Status`: `Draft`, `In review`, `Approved`. With four-eyes on, someone else approves.
6. Add a `Note` for anything the next reader should know.

**In the example.**
1. **Open the example on this topic.** → *Topic: Direct copy*, CUSTOMER.EMAIL → Customer.email selected.
2. **Read the panel.** → `Direct copy`, one input, the type check passes, *"Approved by Sam Reviewer · 2026-12-08"*.
3. **Click the line from CUSTOMER.PHONE.** → The same kind, but `In review`: Sam has not checked it yet. One of the
   example's deliberate gaps.
4. **Click Customer.created_at.** → Not a direct copy: `CAST(CREATED_AT AS date)` turns a timestamp into a date, a
   Transformation.

**Open in example:** *Topic: Direct copy*, CUSTOMER.EMAIL → Customer.email selected (as today).

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The column's type does not fit the attribute's | The type check says why, e.g. *"… can hold larger numbers."*; the status bar counts a type problem |
| You add a second input | It needs a rule: *"A mapping with more than one input needs a transformation rule."* |
| An approved mapping's inputs or kind change | *"This mapping was approved; your change sends it back to review."* |
| Four-eyes is on and you approve your own change | *"Four-eyes is on: someone else has to approve your change."* |

**Common mistakes.**
- **A direct copy that changes type or unit.** A datetime into a date, metres into kilometres: that is a Transformation,
  even if the developer would do it without asking.
- **Two direct copies into one attribute** with no note on which wins. Say it, or merge them into one mapping with a rule.
- **Approving with a red type check.** The check is cheap now and expensive in production.

**Related topics.** Transformation · Several inputs · Four-eyes approval · Statuses (Help 2).

### D2 Transformation (`transform`, term)

**Lead.** The source value does not reach the attribute as it is: it is decoded, converted, combined or cleaned on the
way. The mapping carries the rule that says how.

**The problem.** A mapping is a promise to the developer: "this attribute gets its value from here, like this". With a
direct copy the promise is simple. As soon as the value changes on the way, the *how* becomes part of the business
meaning: a status code that means nothing until it is decoded, metres that the business reads as kilometres, a timestamp
that becomes a date. If that rule lives only in the developer's ETL code (or in someone's head), the model says less than
the warehouse does. Writing it on the mapping keeps it where lineage, impact analysis, reviews and the source-to-target
document can see it.

> **Rule of thumb.** If a business user would get a different answer from the raw column than from the attribute, the
> mapping is a transformation.

**How to do it in InfoMapper.**
1. Select the mapping: click its line on the canvas, or the source column under `Comes from` in the attribute's panel.
2. Under `How the value is carried`, choose `Transformation`.
3. Write the rule in `Transformation rule`. Plain words are fine ("the LABEL from CODE for this status"); add SQL only when
   it makes the rule exact. The field is saved when you leave it.
4. When the rule reads another column, add it to the mapping's `Inputs` with `Add an input…` (type a column's name, or
   `table.` to list a table's columns). Every column the rule reads is an input, or lineage will not show it.
5. Click an input's name to put it into the rule as you write.
6. Add a `Note` for what the rule does not say: open questions, who agreed it, an edge case.
7. Set the `Status`: `Draft` while you write, `In review` when it is ready to be checked, `Approved` once the source's
   owner agrees.

**In the example.** The booking system keeps every code list in one generic table, `CODE` (`CATEGORY`, `CODE`, `LABEL`).
A rental's status arrives as a three-letter code, `RENTAL.STATUS_CD`, that means nothing to a business user. The example
decodes it on the way to Rental.status. Figure: the canvas *Topic: Transformation*, the transformations into Rental; solid:
approved, dashed: in review.
1. **Open the example on this topic.** → The canvas *Topic: Transformation* opens with the mapping RENTAL.STATUS_CD →
   Rental.status selected.
2. **Read How the value is carried and Transformation rule.** → `Transformation`, with the rule *"The LABEL from CODE where
   CATEGORY = 'RENTAL_STATUS' and CODE = STATUS_CD"*. Plain words, platform-neutral.
3. **Read the Note.** → *"CODE holds every code list of the booking app; the category picks the right one."* This is why
   the filter on CATEGORY is in the rule.
4. **Look at the Status.** → `In review`: the rule was rewritten after the sign-off and waits for the booking team to
   confirm the list of statuses. One of the example's deliberate gaps.
5. **Now click the line from DISTANCE_M to distance_km.** → A second transformation, of another kind: a unit conversion,
   `DISTANCE_M / 1000.0`, already `Approved` by Sam Reviewer.
6. **Click Bike Model.bike_type.** → A third kind, decoding a one-letter code inside the rule: `CASE TYPE WHEN 'E' THEN
   'E-bike' ELSE 'Classic' END`. And Customer.created_at: `CAST(CREATED_AT AS date)`, a timestamp into a date.

**Open in example:** *Topic: Transformation*, RENTAL.STATUS_CD → Rental.status selected. Words: as the app makes them.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| You choose Transformation and leave the rule empty | *"A transformation needs a rule. Write it; it is saved when you leave the field."* |
| A mapping gets a second input | *"A mapping with more than one input needs a transformation rule."* A direct copy has exactly one input. |
| Someone changes an approved mapping's inputs, kind or rule | It goes back to `In review`: *"This mapping was approved; your change sends it back to review."* |
| Four-eyes approval is on | Whoever last changed the inputs, kind or rule cannot approve it. See Four-eyes approval. |
| A document is made | InfoDocumenter's source-to-target section prints the rule under the mapping's row. |

**Common mistakes.**
- **A rule in one database's dialect.** The logical model should stay platform-neutral: `NVL` or `ISNULL` ties it to
  Oracle or SQL Server. Say "the first non-empty of A and B", or use standard SQL such as `COALESCE`.
- **A generic code table without its category.** Decoding through `CODE` without `CATEGORY = 'RENTAL_STATUS'` matches the
  same code in every list. (The rule signed off in *Stage 1 sign-off* had exactly this gap; compare the baseline.)
- **A second column named only in the rule's text.** If the rule reads `CODE.LABEL` but CODE is not an input, lineage and
  impact analysis miss it. Add every column you read under `Inputs`.
- **A direct copy that changes type or unit.** A datetime into a date, or metres into kilometres, is a transformation,
  even if the developer would do it without asking.

**Related topics.** Direct copy (one value, unchanged) · Several inputs (one attribute from many) · Statuses (Draft, In
review, Approved) · Four-eyes approval (who may approve a rule).

### D3 Several inputs (`inputs`, term, InfoCube)

**Lead.** A dimension's or fact's attribute read from more than one logical attribute: a Transformation that lists every
attribute it reads.

**The problem.** In InfoCube, a dimension's attribute is often built from several attributes of the logical model: a full
name from a first and a last name. If only one of them is listed as an input, lineage and impact analysis miss the other:
renaming last_name would break the dimension without anyone noticing.

> **Rule of thumb.** Every attribute the rule reads is an input. If it appears in the rule, it appears in the list.

**How to do it in InfoMapper.**
1. Select the dimensional mapping: the line into the dimension's attribute, or its row's panel.
2. `Reads from the logical model` lists its inputs, in order.
3. `Add a logical attribute` adds the next one; it is part of the mapping at once. `Stop reading this attribute` removes
   one.
4. `How the value is carried`: `Transformation` (a direct copy reads one attribute; a `Lookup` goes through a relationship).
5. Write the rule with `Edit transformation rule…`; then set the `Status`.

**In the example.**
1. **Open the example on this topic.** → *Topic: Several inputs*, the mapping into Dim Customer.full_name selected.
2. **Read Reads from the logical model.** → Customer.first_name and Customer.last_name.
3. **Read the rule.** → `first_name + ' ' + last_name`, approved.
4. **Click Dim Customer.customer_number.** → One input, a direct copy: the contrast.
5. **Click Fact Rental.customer_key.** → A transformation in words: *"Look up customer_key in Dim Customer by customer_id,
   the version valid at start_time"*.

**Open in example:** *Topic: Several inputs*, the mapping into Dim Customer.full_name selected (as today).

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A second input is added to a direct copy | It must become a Transformation with a rule [CC: check the dimensional message] |
| An input is renamed or deleted in the logical model | The mapping shows it *"Re-pointed to …"* or loses it; impact analysis lists the dimension [CC: check] |
| An approved mapping's inputs, kind or rule change | It goes back to review |
| Four-eyes is on | Its author cannot approve it |

**Common mistakes.**
- **A second input named only in the rule.** Lineage then shows one input; add it under `Reads from the logical model`.
- **Direct copy with two inputs.** It is a Transformation.
- **Reading another entity's attribute through no relationship.** Use a `Lookup` through the relationship instead, or
  bring the value into the dimension's source entity first.

**Related topics.** Transformation · Fact type and grain · A dimension's history (SCD) · Lookups (Help 3).

---

## Chapter G. InfoCube

The five topics' "Open in example" places stay as today; every page shows the InfoCube mark.

### G1 Fact type and grain (`fact`, term)

**Lead.** A fact's grain says what one of its rows stands for; its type says whether a row records an event, a period or
a process.

**The problem.** Without a stated grain, nobody knows whether a number may be summed: is this table one row per rental, per
rental and day, or per customer and month? Dimensions then get attached at the wrong level and measures are counted twice.
The grain is the first decision of every star, before any measure or key.

> **Rule of thumb.** Write the grain as a sentence a business user understands: "One row per rental", not "rental_id".

**How to do it in InfoMapper.**
1. Select the fact. In its `Fact` section choose the `Fact type`:
   - `Transaction`: *"One row per event or business transaction, written once."*
   - `Periodic`: *"One row per period and its dimensions (e.g. a month-end balance), whether or not anything happened."*
   - `Accumulating`: *"One row per process instance (e.g. an order), updated as it passes its milestones; usually several
     dates."*
2. Write the `Grain`: *"One row per … e.g. one order line"*.
3. Turn on `Factless fact` only when it deliberately has no measures (an event or a coverage).
4. Read `Measures` and `Dimensions`: what the fact counts and what it is described by.
5. `Hints` lists what is still missing, e.g. *"No grain yet. Write what one row of this fact stands for."*; click a hint
   to go to the field.

**In the example.**
1. **Open the example on this topic.** → *Topic: Fact and grain*, Fact Rental selected.
2. **Read Fact type and Grain.** → `Transaction`, *"One row per rental"*.
3. **Read Measures.** → price, duration_min, distance_km and price_per_km.
4. **Read Dimensions.** → Dim Customer, Dim Bike, Dim Station twice and Dim Date twice: one row per rental is described by
   who rode which bike from where to where, and when.
5. **Read Hints.** → None: the fact is complete.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A fact has no grain | A hint: *"No grain yet. Write what one row of this fact stands for."*; the project's `Facts to check` lists it |
| A fact is factless | `Measures` says *"None: a factless fact. Count its rows."* |
| A fact has no measures and is not factless | *"None yet. Open a numeric attribute and turn on Measure."* |
| A fact has no dimension | *"None yet. Draw a relationship to a dimension."* |
| A document is made | InfoDocumenter's InfoCube section prints the type and the grain [CC: check] |

**Common mistakes.**
- **A grain written as a key.** "rental_id" says how a row is found, not what it means.
- **Mixed grains in one fact.** Monthly totals next to single rentals double every sum; make an aggregate fact (Help 3).
- **An accumulating fact treated as a transaction.** Its rows change as the process moves on; reports that expect
  write-once rows count stages twice.

**Related topics.** Measures and additivity · Role-playing dimensions · InfoCube · Fact types in full (Help 3).

### G2 Measures and additivity (`measures`, term)

**Lead.** A measure is a number the fact records; its additivity says across which dimensions it may be summed.

**The problem.** Reporting tools sum whatever they are given. An account balance summed over months, or an average
summed over customers, gives a number that looks right and is wrong. The model is the place to say which sums are allowed,
before a dashboard makes the mistake for everyone.

> **Rule of thumb.** Store additive parts, calculate ratios. Sum price and distance; divide afterwards.

**How to do it in InfoMapper.**
1. Select a numeric attribute of the fact and turn on `Measure`. A foreign key cannot be one: *"A foreign key carries a
   dimension's key; it is not a measure."*
2. Choose its `Additivity`: `Additive` (summed across every dimension), `Semi-additive` (not across some) or
   `Non-additive` (never summed).
3. For `Semi-additive`, say which dimensions in `Not additive across` (e.g. the date: a balance).
4. Calculate a ratio from additive measures (`Calculated from`), instead of storing and summing it.
5. The fact's `Measures` section lists them all.

**In the example.**
1. **Open the example on this topic.** → *Topic: Measures*, Fact Rental.price selected.
2. **Read Measure and Additivity.** → On, `Additive`: a rental's prices add up across customers, bikes, stations and dates.
3. **Click duration_min and distance_km.** → Both additive.
4. **Click price_per_km.** → `Non-additive`, and `Calculated from` price and distance_km: `price / NULLIF(distance_km, 0)`.
   Summing it over rentals would be meaningless; the report divides the sums instead.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| You turn on Measure for a foreign key | Not offered: *"A foreign key carries a dimension's key; it is not a measure."* |
| An attribute is not a measure | *"Not a measure: a degenerate dimension or a descriptive value of the fact."* |
| Semi-additive is chosen | `Not additive across` asks for the dimensions |
| A document is made | The measures and their additivity are printed with the fact [CC: check] |

**Common mistakes.**
- **A key or a code as a measure.** Summing rental_number gives a number, not an answer.
- **A semi-additive balance without "across what".** Say "not across dates", or someone will sum December into January.
- **A stored ratio marked additive.** Averages and rates are non-additive; calculate them from additive parts.

**Related topics.** Fact type and grain · Calculated attribute · Aggregates (Help 3).

### G3 A dimension's history (SCD) (`scd`, term)

**Lead.** What a dimension does when a source value changes: keep it, overwrite it, add a new version, or keep snapshots.

**The problem.** A customer moves to another district. Should last year's rentals count for the district they lived in
then, or the one they live in now? Both answers are valid, for different questions; the model has to say which one the
warehouse keeps, per dimension, before the developers build it.

> **Rule of thumb.** Keep history (SCD 2) only where a past report must stay the same; overwrite (SCD 1) where only today
> matters.

**How to do it in InfoMapper.**
1. Select the dimension. In its `Dimension` section choose `History`:
   - `0 · keep`: *"SCD 0: values never change once loaded."*
   - `1 · overwrite`: *"SCD 1: a change overwrites the old value; no history."*
   - `2 · history`: *"SCD 2: a change adds a new version; the old one stays with its validity."*
   - `Snapshot`: the whole dimension kept as it was on each snapshot date; choose its `Snapshot period`.
2. Do not model valid from, valid to or a current flag: *"Technical columns (valid from, valid to, current, snapshot
   date) are a physical matter and are not modelled here."*
3. Say in the fact's key mapping which version it takes, e.g. "the version valid at start_time".
4. `Used by` lists the facts that read the dimension.

**In the example.**
1. **Open the example on this topic.** → *Topic: History (SCD)*, Dim Customer selected.
2. **Read History.** → `2 · history`: when home_district changes, a new version is added.
3. **Select Fact Rental.customer_key's mapping.** → *"Look up customer_key in Dim Customer by customer_id, the version
   valid at start_time"*: a rental counts for the district the customer lived in on the day.
4. **Select Dim Bike and Dim Station.** → `1 · overwrite`: only today's values matter.
5. **Select Dim Date.** → `0 · keep`: a date never changes.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| History is chosen | Its sentence shows under the choice |
| Snapshot is chosen | `Snapshot period` appears |
| A dimension is used by no fact | *"No fact uses it yet."* |
| A document is made | Each dimension's history is printed [CC: check] |

**Common mistakes.**
- **SCD 2 everywhere "to be safe".** It multiplies rows and makes simple counts wrong ("how many customers?").
- **A history dimension looked up without a date.** The fact then takes the current version, and the history is wasted.
- **Technical columns in the model.** valid_from belongs to the physical design; the model says what is kept, not how.

**Related topics.** Unknown member · Role-playing dimensions · Data Vault 2.0 mode · Snapshots (Help 3).

### G4 Role-playing dimensions (`roles`, term)

**Lead.** One dimension used more than once by the same fact, each time in a named role.

**The problem.** A rental starts at one station and ends at another, on a start date and an end date. Making a copy of the
dimension for each use ("Dim Start Station", "Dim End Station") duplicates its rows, its history and its mappings, which
then drift apart.

> **Rule of thumb.** One dimension, many roles: one relationship per role, each with its own key in the fact.

**How to do it in InfoMapper.**
1. Draw one relationship per role between the dimension and the fact.
2. In each relationship's panel give the dimension's role: `Role of Dim Station` → *Start station*, *End station*.
3. Check the fact's key for each role: start_station_key, end_station_key.
4. The fact's `Dimensions` list each role; the bus matrix shows two dots in the dimension's column.

**In the example.**
1. **Open the example on this topic.** → *Topic: Role-playing dimensions*, the relationship Start station selected.
2. **Read the relationship's panel.** → Dim Station *starts* Fact Rental, role *Start station*.
3. **Click the second line.** → *End station*, with its own key end_station_key.
4. **Look at Dim Date.** → The same: *Start date* and *End date*.
5. **Open InfoCube's Bus matrix.** → In Dim Station's and Dim Date's columns, Fact Rental has two dots, one above the
   other.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| Two relationships join the same dimension and fact | Each needs its role to tell its key apart [CC: check the hint] |
| A role is given | The fact's Dimensions and the bus matrix name it |
| The dimension changes | Every role sees the change: it is one dimension |

**Common mistakes.**
- **Two relationships without roles.** The fact's keys cannot tell them apart, and neither can the reader.
- **A copy of the dimension per role.** Two copies to keep in step, two histories, two sets of mappings.
- **A role named after the key.** "start_station_key" is the column; "Start station" is the role.

**Related topics.** Keys and foreign key copies · Fact type and grain · Unknown member · The bus matrix (Help 3).

### G5 Unknown member (`unknown`, term)

**Lead.** A row in a dimension for fact rows whose key is empty or not found, so that they are counted instead of lost.

**The problem.** A rental whose bike serial number is not in the fleet file finds no row in Dim Bike. Joined to the
dimension, it disappears from every report: revenue drops and nobody knows why. An unknown member catches it, and the
reports show "Unknown model" instead of losing the rental.

> **Rule of thumb.** Every dimension a fact uses gets an unknown member, unless every fact row is sure to find its row:
> then say why.

**How to do it in InfoMapper.**
1. Select the dimension. `Unknown member` is on for a new dimension.
2. Give the unknown row's values per attribute; an empty field takes the default shown. [CC: check the field's wording]
3. In a lookup into the dimension, make `When no match` the same text as the unknown member's (e.g. *Unknown model*).
4. Turning it off is a model check until you say why in the dimension's description.

**In the example.**
1. **Open the example on this topic.** → *Topic: Unknown member*, Dim Bike selected.
2. **Read Unknown member.** → On: bike_key `-1`, serial_number `Unknown`, model_name `Unknown model`.
3. **Select the lookup into Dim Bike.model_name.** → `When no match`: *Unknown model*, the same text.
4. **Read Fact Rental.bike_key's rule.** → *"Look up bike_key in Dim Bike by serial_number; -1 when not found"*.
5. **Select Dim Date.** → No unknown member, and the model check *Dimensions without an unknown member* says so: every
   rental has dates. One of the example's deliberate gaps.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A dimension used by a fact has none | Model check *Dimensions without an unknown member*: *"A fact row whose key is empty or has no match finds no row. Turn on the dimension's unknown member, or say in its description why not."* |
| A value does not fit its attribute's type | Model check *Unknown member values that do not fit*: *"A value of a dimension's unknown member does not fit its attribute's type. Change the value or the type."* |
| You try it on a fact | *"Only a dimension has an unknown member."* |

**Common mistakes.**
- **A key a real row can also have.** 0 or 1 may exist in the source; -1 rarely does.
- **Different words for "unknown"** in the dimension and in its lookups: reports then show two kinds of unknown.
- **Switching it off without a reason.** The check stays, and the next reader does not know it was deliberate.

**Related topics.** A dimension's history (SCD) · Role-playing dimensions · Show on canvas and model checks · Lookups (Help 3).

---

## The six module topics

Each module or feature has its `?` where it is switched on or shown (Settings, the Baselines tab, the InfoCatalog tile).
The example's additions they need are listed at the end of this chapter, for the CC fix (decision (a)).

### M1 InfoCube (`m_infocube`, module, chapter G)

**Lead.** Dimensional modelling on top of the logical model: facts and dimensions whose every attribute knows which logical
attribute it comes from.

**What it is for.** Reports and a data warehouse need a star: facts with a grain and measures, dimensions with their
history. Designed in a separate tool, the star loses its link to the model, and nobody can say which logical attribute a
report column is built from. InfoCube designs the star inside the model, so lineage runs from the source column through the
logical model to the fact.

> **When to switch it on.** When you design marts, a star or a reporting layer. Off, the workspace is a plain logical
> model and its sources.

**How to use it.**
1. An Owner or Admin turns it on in the workspace's `Settings`, under `Modules`: *"InfoCube is on: facts and dimensions
   are in the Cube tab."* It needs the organization's licence.
2. The object browser gains the `Cube` tab: facts and dimensions, each with its role.
3. Create a fact or a dimension there, or a dimension from a logical entity with `Create dimension from this…`. [CC:
   check the label]
4. Map its attributes from the logical model: direct copy, transformation with several inputs, or lookup.
5. Set each fact's type, grain and measures, each dimension's history and unknown member.
6. `Bus matrix` in the Cube tab shows which facts use which dimensions, on the whole screen.

**In the example.**
1. **Open the example on this topic.** → The project home of *Learn: G InfoCube*: five canvases, one per InfoCube topic.
2. **Open Topic: Fact and grain and the Cube tab.** → Fact Rental with Dim Customer, Dim Bike, Dim Station and Dim Date.
3. **Open the Bus matrix.** → One fact, four dimensions; Dim Station and Dim Date with two dots each (two roles).
4. **Select Dim Customer.customer_key.** → Not fed: the warehouse makes surrogate keys, and Dim Date's calendar too, so
   they show as not fed on purpose.

**Open in example:** the project home of *Learn: G InfoCube*.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The organization has no licence | `InfoCube` cannot be turned on in Settings; the example still shows it to everyone |
| InfoCube is turned off | The Cube tab goes; its facts and dimensions stay in the model, unchanged [CC: check] |
| A dimensional mapping's input is changed in the logical model | Model check *Approved feeds broken by the logical model* |
| A dimension used by a fact has no unknown member | Model check *Dimensions without an unknown member* |

**Common mistakes.**
- **A star typed by hand next to the model.** Map it from the logical model, or lineage stops at the star.
- **Dimensions without history decided.** Choose 0, 1, 2 or Snapshot before the developers build it.

**Related topics.** Fact type and grain · Measures and additivity · A dimension's history (SCD) · Several inputs.

### M2 InfoDocumenter (`m_infodoc`, module, chapter H)

**Lead.** Documents generated from the model, never typed: a data dictionary, a source-to-target specification, a
sign-off package, as print, PDF or Markdown.

**What it is for.** The model has to reach people who will never open it: the business, the ETL developers, a client, an
auditor. A document copied by hand is stale the day after. InfoDocumenter builds the document from the model each time,
from the live model or from a baseline, so it always says what the model says.

> **When to use it.** For every hand-over: a sign-off, a sprint's specification, an audit. Make the document from a
> baseline when it must stay as it was agreed.

**How to use it.**
1. An Owner or Admin turns it on in `Settings`, under `Modules`: *"InfoDocumenter is on: see the Documentation tab."*
2. In the workspace's `Documentation` tab, `New document` offers presets: *Data dictionary for the business*,
   *Source-to-target specification for ETL*, *Sign-off package for the client*, *Blank document*.
3. In the editor, add and order sections (Introduction, Data dictionary, Source-to-target mapping, figures, Changes since a
   baseline…) and set each section's options.
4. Choose the `Model state`: the live model, or a baseline.
5. `Preview pages` shows the pages; `Print / PDF` and `Markdown` make the document.

**In the example.**
1. **Open the example on this topic.** → The example's `Documentation` tab with one document. [seed: (a)]
2. **Open it.** → *Data dictionary for the business*: an Introduction, the logical model's figure, the Data dictionary.
3. **Read Model state.** → *Baseline "Stage 1 sign-off"*: the document shows the model as it was signed off. [seed: (a)]
4. **Preview the pages.** → Each entity with its attributes, types, keys, personal data, definitions and where they are
   mapped from.

**Open in example:** the example's `Documentation` tab. [new place kind: a workspace tab]

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The document reads the live model | Its pages carry *"DRAFT · live model"* |
| It reads a baseline | *"Baseline "…" of {date}"* on the cover; the content is frozen |
| Its baseline is deleted | *"This document points to a baseline that no longer exists."* |
| InfoDocumenter is off | The Documentation tab is hidden; documents stay [CC: check] |

**Common mistakes.**
- **Sending a document from the live model as "the agreed version".** Make it from a baseline.
- **Writing in the document what belongs in the model.** Definitions and rules go into the model; the next document has
  them again.

**Related topics.** Baselines · Calculated attribute (printed in the dictionary) · Transformation (printed in the
source-to-target) · Documents in full (Help 4).

### M3 Baselines (`m_baselines`, module, chapter I)

**Lead.** A baseline freezes the model with a name, e.g. for a sign-off: compare it with today, or document it exactly as
it was.

**What it is for.** After a sign-off the model keeps changing: new attributes, corrected rules, a mapping sent back to
review. The client, the developers and an auditor will ask "what did we agree, and what has changed since?". A baseline
answers both, without copies of the model.

> **When to make one.** At every point someone signs: the end of a stage, a hand-over to the developers, a release.

**How to use it.**
1. On the workspace home, `Baselines (n)` lists them, newest first: *"A baseline freezes the model (entities,
   attributes, sources, mappings, relationships, requirements) with a name, e.g. for a sign-off. Compare it with today, or
   produce documentation exactly as it was."*
2. `New baseline`: a name (*"Name, e.g. Stage 2 sign-off"*) and an optional note. Owners, Admins and Modelers.
3. `Compare…` a baseline with *"Now (the live model)"* or with another baseline: `What changed`, old and new values side
   by side; filter by a name or by kind.
4. With InfoDocumenter: `New document from it`, or `Make a document` from a comparison (*"Changes since …"*).
5. Baselines are outside undo: deleting one asks first.

**In the example.**
1. **Open the example on this topic.** → The `Baselines (1)` tab: *Stage 1 sign-off*. [seed: (a)]
2. **Compare it with Now.** → Two changes since the sign-off: Customer.phone and its mapping were added, and
   Rental.status's rule was rewritten; both are now In review. [seed: (a); CC proposes the exact changes]
3. **Filter by "status".** → Only Rental.status's change, old rule and new rule side by side.
4. **Look at the example's document.** → It was made from this baseline, so it does not show the two changes.

**Open in example:** the example's `Baselines (1)` tab. [new place kind: a workspace tab]

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A baseline is made | *"Created the baseline {name}."*; it freezes the model at that moment |
| A name is missing | Refused [CC: check the message] |
| A baseline is deleted | Its documents say *"This document points to a baseline that no longer exists."* |
| Undo | Does not touch baselines |

**Common mistakes.**
- **A baseline after the fact.** Make it when you sign, not when someone asks a month later.
- **Comparing two baselines and reading it as "now".** Check `Compared with`.

**Related topics.** InfoDocumenter · Four-eyes approval · Statuses (Help 2) · Baselines in full (Help 4).

### M4 InfoCatalog (`m_infocatalog`, module, chapter J)

**Lead.** A second app on the same model: people who use the data find, read and describe what the modellers built.

**What it is for.** Analysts and business users need to know what a term means, who answers for it and where its data
comes from, without opening the model or learning a modelling tool. InfoCatalog shows the model's entities, attributes,
mappings, sources, requirements and classifications as a searchable catalog, and lets its readers add what the model does
not hold: descriptions in practice, examples, tags, an owner and a steward.

> **When to use it.** When people outside the modelling team ask "what does this field mean?" more than once.

**How to use it.**
1. Open it from the `InfoCatalog` tile on the apps' page (`All apps`): *"Find and describe"*. It needs the organization's
   licence; without it the tile is greyed out, its `?` still works.
2. A workspace is listed in it when `Shown in InfoCatalog to everyone in the organization` is on in its Settings.
3. Search across the organization or one workspace; filter by kind, classification, tag or owner.
4. Open an item: its definition, lineage *"From the source column to the attribute and the requirement"*, its impact, its
   catalog entry.
5. `Edit catalog entry`: description, examples, tags (*"Written in InfoCatalog for the people who use the data. The
   model's name and definition stay as the modeller keeps them."*). `Set owner and steward`.

**In the example.**
1. **Open the example on this topic.** → The example's catalog, the item Customer open. [seed: (a); CC: how the example's
   catalog opens in the example window]
2. **Read its catalog entry.** → A description in practice, two examples, tags *#customer* and *#personal-data*.
   [seed: (a)]
3. **Read Owner and steward.** → [seed: (a); CC proposes from Alex and Sam]
4. **Open the lineage.** → From CUSTOMER.EMAIL to Customer.email.

**Open in example:** the example's catalog, item Customer. [new place kind]

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The organization has no licence | The tile is greyed out with *"{organization} has no InfoCatalog licence."*; its `?` works |
| A workspace is not shown | Its items are not in the catalog |
| An entry is saved | *"Catalog entry saved."*; the model's own name and definition are unchanged |

**Common mistakes.**
- **Rewriting the definition in the catalog.** The definition belongs to the model; the catalog adds how people use it.
- **A catalog without owners.** Readers need someone to ask; set owner and steward for what they use most.

**Related topics.** InfoDocumenter · Search, Back and Forward · Lineage (Help 2) · InfoCatalog in full (Help 5).

### M5 Four-eyes approval (`m_foureyes`, module, chapter D)

**Lead.** A workspace setting: whoever changed a mapping's rule or a requirement's content cannot approve it. A second
person must.

**What it is for.** An approved mapping is what the developers build, and an agreed requirement is what the business
signs. If the person who wrote the rule can also approve it, "approved" only means "finished", not "checked". Four-eyes
makes approval mean that two people looked at it. It is the same principle as code review in development, or segregation
of duties in finance and audit. In a data warehouse it is often a governance requirement in its own right: a regulator or
an internal audit wants to see who approved a mapping, and that it was not its author.

> **When to switch it on.** When the model feeds production or reporting that someone signs off. In an early sketch with
> one modeller it only slows you down; leave it off until a second person reviews.

Figure: with four-eyes on, Alex writes and Sam approves; Alex's own attempt to approve is refused.

**How to use it.**
1. On the workspace home, open `Settings`. Under `Process`, tick `Four-eyes approval`. Only an Owner or an Admin can change
   it; everyone else sees it read-only.
2. Write as before. The app remembers who last changed each mapping's inputs, kind or rule, and each requirement's
   content. That person is the change's author.
3. Set the mapping's `Status` to `In review` when it is ready, and tell your reviewer.
4. The reviewer sets `Approved`; for a requirement, `Agreed`. A `Reviewer` can do this without being able to change the
   model.
5. The mapping panel then shows *"Approved by {person} · {date}"*, in every workspace, for everyone who can read it.

**In the example.** Four-eyes is on in the example. Every mapping was written by the made-up Alex Modeller (Modeler) and
approved by Sam Reviewer (Reviewer). Two mappings still wait for Sam.
1. **Open the example on this topic.** → The canvas *Topic: Direct copy* opens with CUSTOMER.PHONE → Customer.phone
   selected: `In review`, waiting for Sam's check.
2. **Click the line from CUSTOMER.EMAIL to Customer.email.** → Its Status is `Approved`, and under it: *"Approved by Sam
   Reviewer · 2026-12-08"*. Alex wrote it; Sam approved it.
3. **Open the example's Settings.** → Under `Process`, `Four-eyes approval` is ticked (read-only for you, as in any
   workspace you only read).
4. **Find the other mapping in review.** → RENTAL.STATUS_CD → Rental.status on the canvas *Topic: Transformation*. The two
   mappings in review are the two changes since the baseline *Stage 1 sign-off*: whoever changed them cannot approve them.

**Open in example:** *Topic: Direct copy*, CUSTOMER.PHONE → Customer.phone selected. Words: as the app makes them.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The author of the last change to a mapping's inputs, kind or rule sets Approved | Refused: *"Four-eyes is on: someone else has to approve your change."* |
| The last author of a requirement's content sets Agreed | Refused the same way. |
| An approved mapping's inputs, kind or rule change | It goes back to In review, and the person who changed it becomes its author. Four-eyes or not. |
| A note or a status changes | That does not make you the author: a reviewer may add a note and still approve. |
| Changes to resolve after a re-import, "approve all" | The changes you made yourself are kept apart for someone else. |
| Four-eyes is off | Nobody is refused. Every approval is still logged with who and when. |

**Common mistakes.**
- **Fixing a typo in an approved rule just before release.** Any change to the rule sends the mapping back to review, and
  you become its author: someone else has to approve it again. Use the Note for remarks that do not change the rule.
- **One person in two roles.** Four-eyes compares people, not roles. A modeller who is also the only Owner still needs a
  second person.
- **Switching it on in the middle of a release.** Every mapping you changed recently is now yours to have approved by
  someone else. Switch it on at the start of a review phase.

**Related topics.** Transformation (the rule four-eyes protects) · Statuses (Draft, In review, Approved) · Roles (Owner,
Admin, Modeler, Reviewer, Reader) · Baselines (what was signed off, and what changed since).

### M6 Data Vault 2.0 mode (`m_dv2`, module, chapter L)

**Lead.** A Data Vault reading of the sources: hints for hubs, links and satellites from the columns' classifications and
the source's keys. Nothing is generated or enforced.

**What it is for.** A Data Vault team reads the same sources differently: business keys become hubs, relationships links,
descriptive columns satellites, split by source and by personal data. The mode shows that reading next to each source
table, so the team agrees on it before anyone builds a vault, without changing the model.

> **When to switch it on.** When the warehouse is built as a Data Vault (raw vault from the sources). Off, nothing of it
> shows.

**How to use it.**
1. An Owner or Admin ticks `Data Vault 2.0 mode` in `Settings`, under `Methodology`: *"Data Vault 2.0 mode is on."*; the
   workspace's title shows a *Data Vault 2.0 mode* chip.
2. Classify source columns in Sources: `Business key`, `Link key`, `Personal data`, `Technical / audit`, `Load date`,
   `Record source`, `Driving key`, `Multi-active key`… [CC: check where columns are classified]
3. Select a source table: its panel shows its Data Vault reading, e.g. *"Hub on CUST_NO"*, *"Link to … via …"*,
   *"Satellite with 5 descriptive columns; 4 with personal data: consider a separate satellite for …"*.
4. The reading ends with *"Hints from the classifications and the source's keys; nothing is created."*
5. A table with no classifications says *"Classify columns (Business key, Link key…) to see what this table suggests."*

**In the example.**
1. **Open the example on this topic.** → The overview with the source table CUSTOMER selected. [seed: Data Vault 2.0
   mode on in the example; CC: the arrival for a source table]
2. **Read its Data Vault reading.** → *Hub on CUST_NO*, and a satellite whose personal data (FIRST_NAME, LAST_NAME,
   EMAIL, PHONE) is better kept in a separate satellite.
3. **Select RENTAL.** → A hub on RENTAL_NO and links to CUSTOMER and STATION through its foreign keys.
4. **Select CODE.** → No business key classified: a reference table, no hub suggested. [CC: check the reading]

**Open in example:** the overview, source table CUSTOMER selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The mode is off | No reading is shown; classifications stay |
| A column is classified as a key or technical | It is left out of the satellite's descriptive columns |
| A table is marked Hub candidate without a business key | *"Marked as a hub candidate, but no column is a business key yet"* |
| A Link key has no relationship | *"Link key … with no relationship known: which table does it point to?"* |

**Common mistakes.**
- **Reading the hints as a design.** They suggest; the vault's design is the team's decision.
- **Business keys left unclassified.** Without them the reading cannot suggest hubs.

**Related topics.** Keys and foreign key copies · Personal data (Help 2) · A Data Vault 2.0 reading in full (Help 5).

---

## The example's additions (decision (a), for the CC fix)

Proposals; CC confirms in its step 1 how each is stored in the seed and what the app needs to show it read-only.

1. **Business key flags** on Customer.customer_number, Station.station_code, Rental.rental_number, Bike Model.model_code
   (their source columns are already classified Business key).
2. **A baseline** *Stage 1 sign-off* (with a note), taken before two changes: Customer.phone with its mapping added, and
   Rental.status's rule rewritten; both mappings In review, changed by Alex Modeller (this also explains the two
   deliberate gaps).
3. **InfoDocumenter on** in the example, with one document *Data dictionary for the business* from its preset, its Model
   state the baseline *Stage 1 sign-off*.
4. **InfoCatalog:** the example shown in InfoCatalog; catalog entries for Customer, Rental and Station (description,
   two examples, tags), owner and steward from Alex and Sam; how the catalog of the example opens in the example window,
   read-only.
5. **Data Vault 2.0 mode on** in the example (hints only; the classifications are there).
6. **New "Open in example" places:** the workspace home (Overview, Documentation, Baselines tabs), a project home, a
   canvas with nothing selected, a source table selected, the example's catalog with an item open.
