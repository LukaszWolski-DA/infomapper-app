# Help 4a, chapters E and I: requirements and baselines (8 topics)

Status: **draft for Łukasz** (12 December 2026, evening). Help 4 is split (Claude's decision, 12 December 16:51): **4a = E
Requirements (6) and I Baselines (2)**, 4b = F Canvas and the working layer (9), 4c = H InfoDocumenter (7). Same form as
Help 1 (`claude/help-1-topics-v2.md`, "The form"), 2a–2c and 3; one canvas per term topic; no line through a card (D-E5).
Written from `dev` at `1c6c028` (slice 54 merged). Labels and messages read in the code: `src/app/_panels/requirement-panel.tsx`,
`requirement-ui.tsx`, `requirements-section.tsx`, `left-panel.tsx` (the Requirements tab); `src/domain/model/requirements.ts`,
`requirement-templates.ts`, `src/domain/canvas/requirement-card-data.ts`; the canvas's Focus; the Baselines tab and the Compare
dialog; decisions D-30 to D-34, D-41, D-70, D-73, D-87. **[CC: check]** marks what CC confirms; **[seed]** what the example
needs.

Chapter I's Baselines module topic is active since Help 1; chapter E has none yet.

## Findings from the code (facts)

1. **Five kinds** (`KIND_NAMES`): Business need, Data requirement, Business rule, Data quality rule, Non-functional. A business
   rule and a data quality rule carry an expression (`Rule`, `Check`); a data quality rule also `When it fails`: `Warn` or
   `Block the load`. Statuses Draft, Agreed, Implemented, Verified; priorities Must, Should, Could, Won't. With four-eyes on:
   «You changed {key} last, so someone else has to agree it.»
2. **A description template per kind** (`REQUIREMENT_TEMPLATES`): headings that stay, grey hints that vanish; e.g. a need's
   «Context and problem», «Who needs it», «Goal and measure of success», …
3. **Breaking down** is the field `Part of` («None (top level)»); the parent's panel says «Broken down into {keys}.». A
   requirement cannot be part of itself or of its own parts. *Assumption:* coverage does not roll up from parts. [CC: check]
4. **Coverage counts items** (D-31): a linked entity, a linked attribute, the attribute of a linked mapping. Tables and columns
   are in scope but are not items. An attribute is covered by an approved mapping without a type conflict, from a column still
   in the source; an entity when one of its attributes is. The panel: `Coverage` with «In scope {m} of {n} covered», «Entities
   without an approved mapping», «Mapped, not approved yet», «Not mapped», and each gap with its reason: «unmapped», «not
   approved», «type conflict», «column left the source», «logical feed not covered», «an input of its calculation is not
   covered», «not fed», «no approved mapping on any attribute».
5. **Linking:** an element's panel has `Requirements` with `Link to requirements` (and an entity's «Link all attributes…»);
   direct links first with × to unlink, then indirect ones («via attribute», «via mapping», «via column»); a requirement
   dragged from the Requirements tab onto a row, a card or a mapping line is linked at once.
6. **Cards and traces** (D-41, D-32): a 230 px card, violet header with the kind's icon, key and kind; the name; a three-part
   bar (covered, mapped but not approved, not mapped); the status and «{m} of {n} covered»; a dashed trace with an end dot to
   each linked element on the canvas. `Place {key}'s card` from an element's panel.
7. **Focus on a requirement** fades what its scope does not hold; under Focus a card stays lit when its scope holds the
   focused element; Focus on a requirement lights its dimensional mappings too (D-70).
8. **The example has three requirements**, all covered: BR-1 (need, Rental), BR-2 (data, part of BR-1, price, start station,
   start time), BR-3 (data quality, email's format). No business rule, no non-functional one, no gap.
9. **Baselines:** one, *Stage 1 sign-off* (8 December 12:00). Compare with Now: nine changes. Compare can also take another
   baseline («the older state is always the start»), which the example cannot show with one baseline.
10. **A reader cannot create, rename or delete a baseline** (`baseline.create` is Owner, Admin, Modeler), so Creating a
    baseline's walk can only read the tab.

## The example's story for chapters E and I (to approve first)

All requirements are dated **8 December, before the sign-off**, so Compare with *Stage 1 sign-off* keeps its nine lines;
agreed by Sam unless named. [CC: confirm]

| # | Addition | Why (topic) |
| --- | --- | --- |
| 1 | **BR-4** Business rule «Price is never negative», `Rule` ⟦price >= 0⟧, linked to the mapping RENTAL.PRICE → Rental.price; Agreed, Must, owner Finance. | E1 kinds; E3 a mapping link («via mapping») |
| 2 | **BR-5** Non-functional «Personal data masked outside production», linked to the entity Customer; `Draft`, Must, owner IT security, external reference ⟦SEC-12⟧. | E1 kinds (and a Draft) |
| 3 | **BR-6** Business need «Monthly report to the city», external reference ⟦CITY-2026-04⟧, owner Operations team, linked to City Mobility Report; Agreed. **BR-7** Data requirement «Monthly figures per station», `Part of` BR-6, linked to the report's rentals, revenue, avg_bikes_docked and rainy_days; Agreed. | E2 breaking down; E4 a gap: rainy_days is In review, so «3 of 4 covered», «not approved» |
| 4 | **BR-8** Data requirement «Bike age for the fleet report», linked to Bike.purchase_date; `Implemented`, Should, owner Fleet team. Since FLEET's re-import of 9 December retired PURCHASED, its mapping covers nothing: «0 of 1 covered», «column left the source». | E4 a gap that appeared after it was built |
| 5 | **Six canvases** in a new project *Learn: E Requirements*, one per term topic: *Topic: Requirement kinds* (the five kinds' cards beside Rental and Customer), *Topic: Breaking a need down* (BR-6, BR-7, City Mobility Report), *Topic: Linking* (BR-2, BR-4, RENTAL, Rental), *Topic: Coverage* (BR-7, BR-8, City Mobility Report, Bike), *Topic: Requirement cards* (BR-1, BR-2, Rental), *Topic: Focus on a requirement* (BR-2, RENTAL, Rental, Fact Rental). One row unless a line would cross a card. | one canvas per term topic |
| 6 | **A second baseline**, *Hand-over to developers*, taken by Alex on 9 December at 12:00, after the re-imports and his two changes, note «Handed to the build team.» Compare *Stage 1 sign-off* with it: the nine changes; it with Now: «No changes.» (decision D-R2) | I2 comparing two baselines |

**Deliberate gaps added** (each named on its topic): BR-7 not covered (rainy_days In review); BR-8 not covered (PURCHASED
retired). [CC: list every gap and count that changes]

**Help 1–3 and slice 54 stay true; texts that change** [CC: list them all]:
- The Baselines module topic: «`Baselines (1)`» → 2, if D-R2 is (a).
- Every `soon:` of chapters E and I in related topics («Compare with now», «Coverage and its reasons», …) becomes a link.
- Show on canvas and model checks, the project homes' requirement counts, any «3 requirements» quoted.
- The portfolio (D-104): Help «chapters A to D and G» → «A to E, G and I» in the data file.

---

### E1 Kinds of requirements (`e_kinds`, term)

**Lead.** A requirement says what the model must deliver. Its kind says what sort of promise it is: a business need, the data
it needs, a rule, a quality check or a constraint on how the data is handled.

**The problem.** "The city wants a monthly report" and "price is never negative" are both requirements, but one is a goal and
the other a rule a load can check. Kept in one list without kinds, nobody knows which ones a developer must code, which a
tester must check and which only explain why the model exists.

> **Rule of thumb.** Need: why. Data requirement: what data. Business rule: how a value is decided. Data quality rule: what
> valid data looks like. Non-functional: how the data must be handled.

**How to do it in InfoMapper.**
1. In the left panel's `Requirements` tab, `New requirement…`. [CC: check the button's words]
2. Give it an `ID` (e.g. BR-4), a `Name` and its `Kind`: `Business need`, `Data requirement`, `Business rule`, `Data quality
   rule` or `Non-functional`.
3. Write the `Description`: the kind's template gives headings and grey hints (a need's «Context and problem», «Who needs
   it», «Goal and measure of success», …).
4. A business rule gets its `Rule`, a data quality rule its `Check` and `When it fails`: `Warn` or `Block the load`.
5. Set `Status` (`Draft`, `Agreed`, `Implemented`, `Verified`), `Priority` (`Must`, `Should`, `Could`, `Won't`), `Owner` and
   `External reference` (a ticket or a document).

**In the example.**
1. **Open the example on this topic.** → *Topic: Requirement kinds*, BR-4 selected.
2. **Read BR-4.** → `Business rule`, `Rule` ⟦price >= 0⟧, Agreed, owner Finance.
3. **Click BR-3's card.** → `Data quality rule`, `Check` ⟦email LIKE '%_@_%._%'⟧, `When it fails` `Warn`.
4. **Click BR-5's card.** → `Non-functional`, `Draft`, ⟦SEC-12⟧: a constraint, not data.
5. **Click BR-1's card.** → `Business need`: «Operations want revenue per start station per calendar month, to decide where to
   add bikes.»
6. **Open the Requirements tab.** → Eight requirements, BR-1 to BR-8. [CC: how the tab groups them]

**Open in example:** *Topic: Requirement kinds*, BR-4.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| An ID is used by another requirement | «{key} is already used by another requirement.» |
| An ID is empty | «Enter a key.» |
| Four-eyes is on and you changed it last | Setting `Agreed`: «You changed {key} last, so someone else has to agree it.» |
| A requirement is deleted | «Deleted {key}. The model elements it traced to are untouched.» |
| The kind changes | `Rule` or `Check` shows only for the two rule kinds [CC: check what happens to an expression] |

**Common mistakes.**
- **Everything as a need.** A need without data requirements under it cannot be covered; break it down (Breaking a need down).
- **A rule written only in the description.** Put the condition in `Rule` or `Check`, where documents and testers find it.
- **A non-functional requirement linked to every attribute.** Link the entity it is about; coverage then says the data is
  there, not that the masking is built.

**Related topics.** Breaking a need down · Linking to elements · Coverage and its reasons · Four-eyes approval.

---

### E2 Breaking a need down (`e_breakdown`, term)

**Lead.** A business need is broken down into the data requirements and rules that deliver it, with `Part of`. The need says
why; its parts say what.

**The problem.** "A monthly report to the city" cannot be mapped: it names no attribute. Linked straight to the report entity,
it is covered as soon as one figure is mapped, and the missing ones go unnoticed. Broken down into a data requirement per set
of figures, each part can be linked to the attributes it needs and covered on its own.

> **Rule of thumb.** Link needs to the thing they are about; link their parts to the attributes they need.

**How to do it in InfoMapper.**
1. Create the parts (data requirements, rules) as requirements of their own.
2. In each part's panel, `Part of`: choose the need. «None (top level)» undoes it.
3. The need's panel then says «Broken down into {keys}.»; click a key to open it.
4. Link each part to its attributes (Linking to elements).

**In the example.**
1. **Open the example on this topic.** → *Topic: Breaking a need down*, BR-6 selected.
2. **Read BR-6.** → `Business need` «Monthly report to the city», ⟦CITY-2026-04⟧, «Broken down into BR-7.»
3. **Click BR-7.** → `Data requirement` «Monthly figures per station», `Part of` BR-6, linked to four attributes of City
   Mobility Report.
4. **Compare their coverage.** → BR-6 «1 of 1 covered» (the report has covered attributes); BR-7 «3 of 4 covered»: only the
   part shows what is missing. [CC: the numbers]
5. **Open BR-2.** → The same pattern: part of BR-1.

**Open in example:** *Topic: Breaking a need down*, BR-6.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A requirement is made part of itself | «A requirement cannot be part of itself.» |
| Part of one of its own parts | Refused (a cycle) [CC: the message] |
| The parent's coverage | Its own items only; the parts' coverage is not added up [CC: check] |

**Common mistakes.**
- **Covering the need directly.** One mapped attribute turns it green; the report is still missing three figures.
- **Parts without links.** A data requirement that traces to nothing covers nothing: «nothing traced». [CC: the card's words]
- **Deep trees.** Two levels (need → data and rules) are usually enough.

**Related topics.** Kinds of requirements · Coverage and its reasons · An Informative entity.

---

### E3 Linking to elements (`e_linking`, term)

**Lead.** A requirement is linked to the elements it is about: entities, attributes, mappings, source tables, columns. The
links are its scope: what Focus shows, what Traceability prints and what coverage counts.

**The problem.** A requirement without links is a sentence in a list: nobody can tell which part of the model it is about,
and a change to that part never reaches the person who asked for it. Linked, it appears in every element's panel, so a
modeller changing Rental.price sees that a business rule depends on it.

> **Rule of thumb.** Link to the most precise element: the attribute rather than the entity, the mapping when the requirement
> is about how a value is loaded.

**How to do it in InfoMapper.**
1. In an element's panel, `Requirements` → `Link to requirements`: type to filter, choose, `Link`.
2. Or drag a requirement from the Requirements tab onto a row, a card or a mapping line: it is linked at once, with Undo.
3. On an entity, `Link all attributes…` links its attributes in one step («Attributes already linked to a chosen requirement are
   skipped.»).
4. The panel lists direct links first, with × to unlink, then indirect ones without ×: «via attribute», «via mapping», «via
   column».
5. In the requirement's panel, `Traces to` lists its links; «Nothing yet. Link it from the panel of an entity, attribute,
   mapping, table or column.» when there are none.

**In the example.**
1. **Open the example on this topic.** → *Topic: Linking*, Rental.price selected.
2. **Read `Requirements`.** → BR-2 directly, and BR-4 «via mapping»: BR-4 is linked to the mapping RENTAL.PRICE →
   Rental.price.
3. **Click the line from RENTAL.PRICE.** → The mapping's panel lists BR-4 directly.
4. **Select RENTAL.** → BR-2 and BR-4 «via mapping»: requirements reach the source through the mappings. [CC: check]
5. **Open BR-4, read `Traces to`.** → The mapping RENTAL.PRICE → Rental.price.

**Open in example:** *Topic: Linking*, Rental.price.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| An entity is linked | One item; its attributes are not pulled in |
| A mapping is linked | Its attribute is an item; its columns are in scope |
| A table or column is linked | In scope, not an item |
| An unlink | «Unlinked.», one undo step |
| An entity's panel | Indirect links «via attribute» and «via mapping»; no «via entity» |

**Common mistakes.**
- **Linking the entity for a requirement about one attribute.** Coverage turns green when any attribute is mapped.
- **Linking columns to measure coverage.** Columns are scope, not items; link the attribute.
- **Unlinking to make a requirement "covered".** Coverage should follow the model, not the other way round.

**Related topics.** Coverage and its reasons · Requirement cards and traces · Focus on a requirement.

---

### E4 Coverage and its reasons (`e_coverage`, term)

**Lead.** A requirement is covered when every item it is linked to has an approved mapping that works today. When one does
not, the panel names it and says why.

**The problem.** "Is the city report ready?" deserves a better answer than yes or no. One figure waits for review, another
lost its source column last week. The reasons tell the modeller what to do next, and they change as the model changes, so a
requirement marked Implemented can still show a gap.

> **Rule of thumb.** Read the reason, not the colour: «not approved» needs a reviewer; «column left the source» needs a new
> source.

**How to do it in InfoMapper.**
1. Open the requirement. `Coverage`: «In scope {m} of {n} covered», the tooltip naming the parts («1 entity, 3 attributes»).
2. Read the counts: `Entities without an approved mapping`, `Mapped, not approved yet`, `Not mapped`.
3. Read each gap's reason and click it to go to the element: «unmapped», «not approved», «type conflict», «column left the
   source», «logical feed not covered», «an input of its calculation is not covered», «not fed».
4. Fix the cause in the model: map it, approve it, change the type, map a new column.
5. The card's bar shows the same in three parts: covered, mapped but not approved, not mapped.

**In the example.**
1. **Open the example on this topic.** → *Topic: Coverage*, BR-7 selected.
2. **Read `Coverage`.** → «3 of 4 covered»; `Mapped, not approved yet` 1.
3. **Click the gap.** → City Mobility Report.rainy_days, «not approved»: its mapping waits for the booking team's answer (Notes
   on a mapping).
4. **Click BR-8.** → `Implemented`, but «0 of 1 covered»: Bike.purchase_date, «column left the source». FLEET's re-import of 9
   December retired PURCHASED.
5. **Read BR-8's card.** → The status says Implemented; the bar says nothing is covered. Both are true: it was built, and the
   source changed under it.

**Open in example:** *Topic: Coverage*, BR-7.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| An attribute item | Covered by an approved mapping, no type conflict, its columns in the source |
| An entity item | Covered when one of its attributes is; else «no approved mapping on any attribute» |
| A calculated attribute | Covered when every input is |
| A fact's or a dimension's attribute | Covered through its dimensional mappings and the logical attributes under them; «not fed», «logical feed not covered» |
| No items | Not covered: «nothing traced» [CC: check] |
| The status | Not changed by coverage, nor coverage by the status |

**Common mistakes.**
- **Approving to turn it green.** Coverage then lies; four-eyes is there for this.
- **Implemented means covered.** A re-import can break a built requirement; read the gaps after every import.
- **Ignoring «column left the source».** The warehouse still loads yesterday's column; the data is no longer fresh.

**Related topics.** Statuses (mappings) · Retired, missing and not needed · Linking to elements · The type check.

---

### E5 Requirement cards and traces (`e_cards`, term)

**Lead.** A requirement's card on the canvas: its key, kind, name, a coverage bar and its status, with a dashed trace to each
element it is linked to on that canvas.

**The problem.** A model reviewed with the business is read on the canvas, not in panels. Without the requirements there, the
conversation is about tables; with their cards and traces, it is about what the business asked for and where it lands.

> **Rule of thumb.** Put the cards of the requirements under discussion on the canvas you review with; leave the rest in the
> list.

**How to do it in InfoMapper.**
1. From an element's panel, `Place {key}'s card` («Place its card next to this element (or drag the row onto the canvas)»), or
   drag a requirement from the Requirements tab onto empty canvas.
2. `Add all to this canvas` (or «Add the {n} missing to this canvas») places every requirement of the element.
3. The card: violet header with the kind's icon, key and kind; the name; the bar (covered, mapped but not approved, not mapped);
   the status and «{m} of {n} covered».
4. Traces show in `Everything` and hide in `Mappings` and `Relationships`. [CC: the layer's names]
5. A requirement has one card per canvas; selecting the card selects the requirement.

**In the example.**
1. **Open the example on this topic.** → *Topic: Requirement cards*, BR-2's card selected.
2. **Read the card.** → `Data requirement`, «Price, start station and start time for every rental», Agreed, «3 of 3 covered»,
   the bar all covered.
3. **Follow its traces.** → Three dashed lines, each with an end dot at Rental's price, start_station_id and start_time rows.
4. **Read BR-1's card.** → One trace to Rental's header: an entity item.
5. **Select Rental.** → The card's header shows the requirements' diamond with 2. [CC: the marker]

**Open in example:** *Topic: Requirement cards*, BR-2.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| Zoom below 40 % | The card shows its header and a plain block |
| A requirement already has a card here | Placing shows it instead |
| The card | Layout only: never a frame member, no label on a live canvas, no pinned notes |
| A requirement is dropped on a row, a card or a line | Linked at once, with Undo |

**Common mistakes.**
- **Cards for every requirement.** The canvas turns violet; place the ones you discuss.
- **A card far from its elements.** Long traces cross the canvas; place it beside them.
- **Reading the card's colour as its status.** The header is always violet; the status is the badge.

**Related topics.** Linking to elements · Coverage and its reasons · Focus on a requirement.

---

### E6 Focus on a requirement (`e_focus`, term)

**Lead.** With Focus on, selecting a requirement fades everything its scope does not hold: what remains is the part of the
model, the sources and the star that the requirement is about.

**The problem.** On a busy canvas, "what does BR-2 touch?" means following traces and lines by eye. Focus answers it in one
click, through the mappings to the source columns and up to the facts fed from them.

> **Rule of thumb.** Select, then Focus. Turn it off before you edit around the edges.

**How to do it in InfoMapper.**
1. Select a requirement (its card, or its row in the Requirements tab).
2. Turn on `Focus` in the canvas toolbar («Focus fades everything not connected to what you select.»), or `Focus on this`
   from the selection's menu. [CC: where «Focus on this» sits]
3. Read what stays lit: linked elements, the mappings onto its attributes and their source columns, and the dimensional
   mappings fed from them.
4. Select another element: a requirement card stays lit when its scope holds it.
5. `Turn Focus off` to see everything again.

**In the example.**
1. **Open the example on this topic.** → *Topic: Focus on a requirement*, BR-2 selected.
2. **Turn on Focus.** → Rental's price, start_station_id and start_time stay lit, with RENTAL's PRICE, START_STATION_ID and
   START_TS and their lines; the other rows fade.
3. **Look at Fact Rental.** → Its price and start_station_key stay lit through their dimensional mappings. [CC: check]
4. **Select Rental.status.** → BR-2's card fades: its scope does not hold status.
5. **Turn Focus off.**

**Open in example:** *Topic: Focus on a requirement*, BR-2.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| Focus on a requirement | Its scope stays lit, the rest fades |
| Focus on another element | A requirement card stays lit when its scope holds that element; a trace when both ends are lit |
| Selecting a requirement without Focus | Colours its scope (covered blue, gap orange) without fading |

**Common mistakes.**
- **Leaving Focus on.** New cards and lines appear faded and look missing.
- **Expecting Focus to show coverage.** It shows scope; the colours of a plain selection show coverage.

**Related topics.** Requirement cards and traces · Linking to elements · Focus and the layers (chapter F).

---

### I1 Creating a baseline (`i_create`, guide)

**Lead.** A baseline freezes the whole model with a name and a note at one moment, for a sign-off, a hand-over or a release.

**The problem.** "What did we sign on 8 December?" is a question a model that keeps changing cannot answer without a frozen
copy. A baseline is that copy, kept inside the workspace: it can be compared with today and documented as it was.

> **Rule of thumb.** Make a baseline whenever someone signs or receives the model.

**How to do it in InfoMapper.**
1. On the workspace home, the `Baselines (n)` tab: «A baseline freezes the model (entities, attributes, sources, mappings,
   relationships, requirements) with a name, e.g. for a sign-off. Compare it with today, or produce documentation exactly as it
   was.»
2. `New baseline`: a name («Name, e.g. Stage 2 sign-off») and an optional note. Owners, Admins and Modelers.
3. The list, newest first: the name; «{time} by {person} · {note} · {e} entities, {m} mappings, {r} requirements».
4. `Rename` changes only the name and the note: «Only the name and the note change. What the baseline holds stays as it was taken
   on {time}.»
5. `Delete baseline` (Owners and Admins): «It cannot be brought back here.» Its documents stay and say the baseline is gone.

**Good to know.**
- What a baseline holds: the model, sources, classifications, stereotypes, mappings, requirements and their links, projects and
  canvases, every module's model, and the settings Data Vault 2.0 mode, four-eyes, naming conventions and InfoCube. Not: labels,
  notes, change events, people and access.
- Baselines are outside undo; their creation, rename and delete are in the change log.
- «Give the baseline a name.»; «A baseline named {name} already exists in this workspace.»

**In the example.**
1. **Open the example on this topic.** → The workspace home's `Baselines (2)` tab.
2. **Read the rows.** → *Hand-over to developers*, 9 December, «Handed to the build team.»; *Stage 1 sign-off*, 8 December,
   «Signed off with the operations team on 8 December 2026.», each with its counts.
3. **Read the counts.** → The hand-over holds one more attribute and one more mapping: Alex's phone. [CC: the numbers]
4. **Look for New baseline.** → Not there: a reader of the example cannot make one.

**Open in example:** the workspace home, `Baselines`.

**Related topics.** Compare with now · Baselines · Documents from a baseline (chapter H).

---

### I2 Compare with now (`i_compare`, guide)

**Lead.** `Compare…` lists every change between a baseline and today, or between two baselines: added, changed and removed,
each with its kind, its item and what changed.

**The problem.** After a sign-off the questions are always the same: what is new, what was changed, what was taken away?
Reading two models side by side does not answer them. Compare does, field by field, and a document can carry the answer.

> **Rule of thumb.** Compare before every meeting with the people who signed.

**How to do it in InfoMapper.**
1. On the `Baselines` tab, `Compare…` on a baseline.
2. `Compared with`: «Now (the live model)» by default, or another baseline; the older is always the start.
3. Narrow it with `Filter` (a name) and `Kind` (entity, attribute, mapping, relationship, requirement, source table, source
   column).
4. Read each change: «old → new» for a short value, «(changed)» for a long text.
5. With InfoDocumenter: `Make a document` («Changes since …»).

**Good to know.**
- A baseline compared with Now right after it is taken shows «No changes.».
- Not compared: InfoCube's own rows, calculation inputs, requirement links, the classification and stereotype lists themselves.
- The comparison runs on the server; the baselines' contents never go to the browser.

**In the example.**
1. **Open the example on this topic.** → The Compare dialog of *Stage 1 sign-off* with Now. [CC: a link can open it; else the
   tab and «Press Compare…»]
2. **Read the changes.** → Nine: Alex's phone, his rule on Rental.status, FLEET's and BOOKING's re-imports.
3. **Choose `Kind` mapping.** → Only the mappings' changes.
4. **Choose `Compared with` Hand-over to developers.** → The same nine: everything happened before the hand-over.
5. **Compare *Hand-over to developers* with Now.** → «No changes.»

**Open in example:** *Stage 1 sign-off*'s Compare (D-R3).

**Related topics.** Creating a baseline · An approved mapping sent back to review · Re-import and changes to resolve · Documents
from a baseline (chapter H).

---

## Decisions for Łukasz

| # | Question | Claude's recommendation |
| --- | --- | --- |
| D-R1 | The story: BR-4 (business rule, on Rental.price's mapping), BR-5 (non-functional, Draft, on Customer), BR-6 and BR-7 (need and its data part, the city report; rainy_days in review makes BR-7 «3 of 4»), BR-8 (Implemented, but PURCHASED retired: «column left the source»); all dated before the sign-off. | Yes: every kind, a breakdown, and two gaps the example's own story causes. |
| D-R2 | A second baseline, *Hand-over to developers* (9 December 12:00), so comparing two baselines can be shown. The Baselines module topic says «(2)». | Yes. |
| D-R3 | Creating a baseline and Compare with now are guides: the first opens the Baselines tab, the second the Compare dialog if a link can (as the bus matrix's `?dialog=`), else the tab. | Yes. |
| D-R4 | Six canvases in a new project *Learn: E Requirements*; chapter I has no project (its guides open the workspace home). | Yes. |
| D-R5 | New "?": a requirement's `Kind` (Kinds of requirements), `Part of` (Breaking a need down) and its `Coverage` heading (Coverage and its reasons); an element's `Requirements` section (Linking to elements). | Yes, four. [CC: check that the section heading can carry one] |
| D-R6 | The portfolio's data file: Help «chapters A to D and G» → «A to E, G and I»; Help 4a's remaining chapters stay «Designed». | Yes (the portfolio goes with development, D-104). |
