# Help 2c, chapter D: mappings (5 topics)

Status: **draft for Łukasz** (11 December 2026). Help 2c = the rest of chapter D (Łukasz, 11 December 20:48: "będziemy
kontynuować pkt. Help 2c"). Same form as Help 1 (`claude/help-1-topics-v2.md`, "The form"), Help 2a and 2b; one canvas per
term topic. Written from slice 51's branch at `26915e2` (PR #148, merged into `dev` as the prompt allows); labels and
messages read in the code (`mapping-panel.tsx`, `attribute-panel.tsx`, `map-column.tsx`, `canvas-host.tsx`,
`status-bar.tsx`, `bundle-panel.tsx`, `src/domain/commands/mapping.ts`, `mapping-rules.ts`, `type-check.ts`,
`requirements.ts`, `import/plan.ts`, `source-changes/texts.ts`, `canvas.css`, InfoDocumenter's `builders.ts` and
`editor.tsx`, `catalog/details.ts`). **[CC: check]** marks what CC confirms; **[seed]** what the example needs.

Chapter D's topics already active from Help 1: Direct copy, Transformation, Several inputs, Four-eyes approval.

## Findings from the code (facts)

1. **The example has no Draft mapping and no type problem** (`scripts/example-gaps.ts`: 43 mappings, 39 Approved, 4 In
   review). Statuses and The type check need both.
2. **No attribute has two mappings**, so "Other sources for …" and `Merge mappings…` have nothing to show.
3. **The example already tells "sent back to review" twice:** BIKE.SERIAL_NO → Bike.serial_number by FLEET's re-import
   (with its stored reason) and RENTAL.STATUS_CD → Rental.status by Alex's change after the sign-off (Compare shows
   «Approved → In review»). Nothing to add.
4. **Notes exist on two mappings:** Rental.status («CODE holds every code list …») and City Mobility Report.rainy_days
   («… the booking team has to confirm the join.»).
5. **D-50's hint is not in the app.** D-50 says a combined mapping that mixes source systems gets a Data Vault 2.0 hint;
   no code draws it (rainy_days mixes WEATHER and BOOKING and shows nothing). The topics say nothing about it. Decision
   D-D4 below.
6. **A Reviewer cannot write a mapping's Note** (`updateMapping` needs `model.edit`: Owner, Admin, Modeler). Help 1's
   Four-eyes topic says «a reviewer may add a note and still approve»: true for a Modeler who reviews, not for the role
   Reviewer. Fixed in this slice (decision D-D5).
7. The `Inputs` fold, `How the value is carried`, `Status` and `Note` are the mapping panel's labels; `Comes from` and
   `Add a source column` the attribute panel's; the drop choice says «{attribute} already has a mapping. Map {column}
   as:» with `Separate mapping (alternative source)` and `Add to mapping {inputs}`.

## The example's story for chapter D (to approve first)

All of it dated **8 December, before the sign-off**, so Compare with *Stage 1 sign-off* keeps its nine lines (drafts
existed at the sign-off; a sign-off covers what is approved). [CC: confirm]

| # | Addition | Why (topic) |
| --- | --- | --- |
| 1 | **Alex's first try at Station.geo_point**: two direct copies from DOCK_FEED, STATION_STATUS.LAT → Station.geo_point and STATION_STATUS.LON → Station.geo_point, both `Draft`. Each fails the type check: «numeric(9,6) does not fit geography. Add a transformation rule or change the attribute's data type.» | D2 Statuses (a Draft), D3 The type check (red lines, "!"), D1 Combined (two mappings of one attribute: merge candidates) |
| 2 | **A Note on the LAT draft**: «First try. LAT and LON are two halves of one point: merge them into one transformation once the dock feed's coordinate system is confirmed.» | D5 Notes on a mapping; D1 says why they are not merged yet |
| 3 | **Four canvases** in *Learn: D Mappings*, one per term topic: *Topic: Combined mapping* (STATION_STATUS, Station), *Topic: Statuses* (CUSTOMER, Customer, Station, STATION_STATUS), *Topic: Type check* (STATION, Station, STATION_STATUS), *Topic: Sent back to review* (BIKE, Bike, Rental, RENTAL), *Topic: Mapping notes* (DAILY_WEATHER, STATION, City Mobility Report). Each in one row, no line through a card [CC: check the figures differ from every other canvas] | one canvas per term topic |
| 4 | **Topic: Informative entity re-laid** if the new LAT/LON lines would pass through City Mobility Report's card (it shows Station and STATION_STATUS): STATION_STATUS under Station, DAILY_WEATHER under RENTAL [CC: check] | the "no line through a card" rule |

**Deliberate gaps changed** (each named by its topic): "Station.geo_point, a custom type no source feeds yet" becomes
"Station.geo_point fed only by two Drafts with a type problem" (D3); STATION_STATUS.LAT and LON leave the list of columns
no mapping reads.

**Help 1, 2a and 2b stay true; texts that change:**
- C3 (Attributes and data types), walk step "Select Station.geo_point": «… No source feeds it yet: its dot on the card is
  empty.» → «… Alex's two drafts from the dock feed's LAT and LON feed it, both with a type problem (The type check).»
  [CC: the dot's look]
- Four-eyes approval: the rule «a reviewer may add a note and still approve» → «someone who changes only the Note or the
  Status does not become the author: a Modeler who adds a note may still approve» (finding 6).
- Every `soon: "Statuses"` and the other four titles in Help 1, 2a and 2b's related topics become links.
- Any status bar or count a topic quotes on a canvas that shows Station and STATION_STATUS. [CC: list]

---

### D1 A combined mapping at the logical level (`d_combined`, term)

**Lead.** One mapping that reads several source columns and builds one attribute's value from them with a rule; on the
canvas its lines meet in an ƒ node. The opposite of two separate mappings, which are two alternative sources for the
same attribute.

**The problem.** "This attribute comes from these two columns" can mean two very different things. Either every value is
built from both columns of the same row (a full name, a point from a latitude and a longitude, an amount in a currency):
one combined mapping with a rule. Or the value comes from one column or the other, row by row or system by system (a
station code delivered by the booking system and by the dock feed): two separate mappings, each a source of its own. Mix
them up and the developer builds the wrong thing: a join where a union was meant, or two loads that overwrite each other.

> **Rule of thumb.** Does one value need both columns? One combined mapping with a rule. Can each column give the value
> alone? Separate mappings, and a Note on which one wins.

**How to do it in InfoMapper.**
1. Drag a second column onto an attribute that already has a mapping. A choice opens: «{attribute} already has a
   mapping. Map {column} as:» `Separate mapping (alternative source)` or `Add to mapping {inputs}`. ↑ ↓ and Enter work.
2. `Add to mapping …` opens the mapping's panel with the column waiting under `Inputs` («not saved yet») and the note «A
   mapping with more than one input needs a transformation rule.» Write the rule; the input is saved with it when you
   leave the field, or with `Save`.
3. Or in the mapping's panel: `Add an input…` under `Inputs`. Click an input's name to put it into the rule; ↑ ↓ change
   the order.
4. Two separate mappings that should be one: in one of them, `Merge mappings…`, tick the others, write the `Transformation
   rule of the merged mapping`, `Merge`. The merged mapping is a Transformation and goes `In review`; it keeps the first
   mapping's Note, and the others' labels and requirement links move to it.
5. A combined mapping that should be several: `Split into separate mappings`. Each input becomes a Direct copy of its
   own; the first keeps the mapping, the others start as `Draft`.
6. The same actions are on a mapping line's menu on the canvas (right-click): `Edit transformation rule…`, `Split into
   separate mappings`, `Merge mappings…`. [CC: check where the menu opens]

**In the example.**
1. **Open the example on this topic.** → *Topic: Combined mapping*, STATION_STATUS.LAT → Station.geo_point selected.
2. **Read `Other sources for geo_point`.** → One more: STATION_STATUS.LON, `Draft`. Two separate mappings into one
   attribute: two alternative sources, which is not what Alex means.
3. **Read the Note.** → «First try. LAT and LON are two halves of one point: merge them into one transformation once the
   dock feed's coordinate system is confirmed.» The plan, written where the next reader looks.
4. **Open *Topic: Informative entity* and click the lines into City Mobility Report.avg_bikes_docked.** → One mapping:
   the three lines from STATION_STATUS's STATION_CD, TS and BIKES_DOCKED meet in an ƒ node, one line goes on. Its panel:
   `Inputs` 3, `Transformation`, ⟦Average of BIKES_DOCKED over the month's STATION_STATUS rows whose STATION_CD is the
   station's code.⟧ [CC: check the ƒ node on that canvas]
5. **Read its trace at the top of the panel.** → «3 inputs» over the three column names, → City Mobility Report
   avg_bikes_docked.
6. **Compare with Rental.status on *Topic: Transformation*.** → Four inputs from two tables, RENTAL and CODE, in one
   combined mapping: one value needs all four.

**Open in example:** *Topic: Combined mapping*, the mapping STATION_STATUS.LAT → Station.geo_point.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A mapping gets a second input | It needs a rule: «A mapping with more than one input needs a transformation rule.» |
| `Direct copy` with more than one input | Refused: «A direct copy reads exactly one column. With more inputs it is a transformation.» |
| You remove the last input | Refused: «A mapping reads at least one column. Delete the mapping instead.» |
| A column that is already an input is added again | Refused: «This column is already an input of the mapping.» |
| `Merge` | One mapping: a Transformation with the rule, `In review` whatever the statuses were; inputs in order, each column once; the first mapping's Note; labels and requirement links moved; one undo step. «Merged {n} mappings into one transformation.» |
| `Split` | One Direct copy per input; the first keeps the mapping (an approved one goes back to review), the others are `Draft`. «Split into {n} separate mappings.» |
| A combined mapping's inputs change | An approved one goes back to review (An approved mapping sent back to review) |
| A combined mapping is drawn | Its lines meet in an ƒ node; its status and type check colour all its lines |

**Common mistakes.**
- **Two separate mappings where one value needs both columns.** Two direct copies of LAT and LON into one point load two
  half-values. Merge them with a rule.
- **One combined mapping where either column alone would do.** ⟦COALESCE(CRM_EMAIL, WEB_EMAIL)⟧ is right when one row
  has both; when the two come from different systems row by row, keep separate mappings and say in a Note which wins.
- **A column read by the rule but not listed under `Inputs`.** Lineage and impact analysis miss it.
- **Merging and forgetting the order.** The rule names the columns; the order under `Inputs` is the order a reader
  meets them. Keep them the same.

**Related topics.** Several inputs (the same idea from the logical model into a dimension) · Transformation (the rule) ·
Statuses (a merge goes to review) · Notes on a mapping (why not merged yet).

---

### D2 Statuses (`d_statuses`, term)

**Lead.** Every mapping is `Draft`, `In review` or `Approved`. The status says how far you can trust it: being written,
waiting for a check, or agreed and ready to build.

**The problem.** A model is never finished all at once. Developers need to know which mappings they can build now, a
reviewer which ones wait for them, and a document for the business which ones are agreed. Without a status, every
mapping looks equally final and the half-written ones reach production.

> **Rule of thumb.** `Draft` while you write; `In review` when you would let someone else check it; `Approved` only by
> the person who checked it. Only `Approved` counts for coverage.

**How to do it in InfoMapper.**
1. A new mapping starts as `Draft` (a drop on the canvas, `Add a source column`, a change's `Map to an attribute…`).
2. Select it; under `Status`, choose `In review` when it is ready. Tell your reviewer.
3. The reviewer chooses `Approved`. Owners, Admins, Modelers and Reviewers may set a status; a Reader may not.
4. The panel then shows «Approved by {person} · {date}». Leaving `Approved` clears it.
5. Watch the canvas: a `Draft` line is dashed, an `In review` line dash-dotted, an `Approved` line solid. The colour is
   the type check's (orange with a type problem), not the status's.

**In the example.**
1. **Open the example on this topic.** → *Topic: Statuses*, CUSTOMER.EMAIL → Customer.email selected: `Approved`,
   «Approved by Sam Reviewer · 2026-12-08», a solid line.
2. **Click the line from CUSTOMER.PHONE.** → `In review`, dash-dotted: Alex added it after the sign-off; it waits for
   Sam.
3. **Click a line from STATION_STATUS to Station.geo_point.** → `Draft`, dashed (and orange: a type problem, see The
   type check). Alex's first try; nobody is asked to check it yet.
4. **Read the status bar.** → «Mappings {n}, drafts 2». [CC: the numbers]
5. **Select Customer, then Customer.phone.** → Under `Comes from`, CUSTOMER.PHONE with «In review» beside it.
6. **Open the Overview, select Station.** → The entity panel counts its attributes' mappings by status. [CC: check what
   the entity panel and a bundle say: bundle-panel's «{a} approved, {r} in review, {d} draft»]

**Open in example:** *Topic: Statuses*, the mapping CUSTOMER.EMAIL → Customer.email.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A mapping is created | `Draft` |
| Someone sets `Approved` | Records who and when: «Approved by {person} · {date}» in every panel that shows it |
| Four-eyes is on and the last author approves | Refused: «Four-eyes is on: someone else has to approve your change.» |
| An approved mapping's inputs, kind or rule change | Back to `In review` (An approved mapping sent back to review) |
| `Approved` is left | Who and when are cleared; a stored reason too |
| A requirement's coverage is counted | Only `Approved` mappings whose type check passes and whose columns are still in the source count |
| A document is made | The mapping filter chooses `All` (drafts marked), `Not drafts` or `Approved` only [CC: the segment's labels] |
| A Reader opens the panel | The `Status` segments are read-only |

**Common mistakes.**
- **Approving your own work to get it off the list.** Approved should mean "checked by someone else"; Four-eyes
  approval makes the app hold you to it.
- **Leaving finished mappings in `Draft`.** Nobody is asked to review a draft, and a document set to `Not drafts` leaves
  it out.
- **Reading the colour as the status.** An orange line is a type problem; the dash tells the status.
- **Approving with a red type check.** The app lets you, but coverage does not count it («type conflict»).

**Related topics.** Four-eyes approval (who may approve) · An approved mapping sent back to review · The type check (why
approved is not yet covered) · Baselines (what was approved at a sign-off).

---

### D3 The type check (`d_typecheck`, term)

**Lead.** For every mapping the app compares each source column's type with the attribute's and says in one line whether
the values fit: «varchar(120) fits string(120).» or «… does not fit …» with the reason.

**The problem.** A column of varchar(200) into an attribute of string(120) loses text; a decimal(12,4) into decimal(8,2)
loses digits; a timestamp into a date loses the time. In the warehouse these show up as truncated names and rounding
errors months later, after the load is built. The model knows both types; checking them costs nothing now.

> **Rule of thumb.** A red check is a question to answer before review: change the attribute's type, or say in a
> transformation rule how the value is converted.

**How to do it in InfoMapper.**
1. Select a mapping. Under the trace, one line: green when it fits, orange when it does not.
2. In `Inputs`, each column shows its type; an input that does not fit has it in orange, its reason as the tooltip.
3. Fix it one of three ways: change the attribute's `Data type` (and its length or precision) in the attribute's panel;
   choose `Transformation` and write the rule that converts («The transformation rule handles the conversion.»); or map
   another column.
4. Watch the canvas: a mapping with a type problem draws an orange line with a "!" chip; the status bar counts «Type
   problems {n}»; a row's dot shows it.

**In the example.**
1. **Open the example on this topic.** → *Topic: Type check*, STATION_STATUS.LAT → Station.geo_point selected: orange,
   «numeric(9,6) does not fit geography. Add a transformation rule or change the attribute's data type.» [CC: exact line]
2. **Read the status bar.** → «Type problems 2»: LAT and LON.
3. **Click the line from STATION.STATION_CD to Station.station_code.** → «varchar(6) fits string(6).» Same length, a
   direct copy, green.
4. **Select Station.geo_point.** → Its `Data type`: `custom`, ⟦geography⟧. Two columns of numbers do not fit a point;
   a rule building the point from both would (Combined mapping).
5. **Open *Topic: Direct copy* and click Customer.created_at.** → «The transformation rule handles the conversion.»: a
   rule, ⟦CAST(CREATED_AT AS date)⟧, takes the check over.
6. **Open *Topic: Re-import*, select BIKE.SERIAL_NO's mapping.** → «varchar(20) fits string(20).»: the attribute was
   given room for the re-import's longer type. [CC: check the line]

**Open in example:** *Topic: Type check*, the mapping STATION_STATUS.LAT → Station.geo_point.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| Text into a string with a length | Fits when the column's length is not longer: «… does not fit …: values can be longer than {n} characters.»; `(max)` never fits a length |
| Whole numbers into a decimal | «… widens to … without loss.» when the digits fit; else «… it can hold larger numbers.» |
| Decimals into a decimal | Refused by «… it has more decimal places ({s}) than {t}.» or «… it can hold larger numbers.» |
| Date and time types | Any of them fits `date` or `datetime`: a timestamp into a date passes |
| A `custom` type | Fits only a column of the same base type (⟦geography⟧ into `custom` geography) |
| A Transformation with a rule | Never a type problem: «The transformation rule handles the conversion.» |
| A retired input | Historical: not checked |
| A re-import gives an input a type problem it did not have | An approved mapping goes back to review: «type conflict, {type} into {type}» |
| Coverage | An approved mapping with a type problem does not cover («type conflict») |
| A document's source-to-target | The `Type check` column shows ✓ or the reason [CC: the column's label] |

**Common mistakes.**
- **Widening the attribute to silence the check.** string(4000) fits everything and tells the business nothing. Take the
  real longest value.
- **A direct copy that changes type.** A timestamp into a date passes the check, but the time is lost: that is a
  Transformation with ⟦CAST(… AS date)⟧, so the reader sees it.
- **Writing a rule only to turn the check green.** The rule must say how the value is converted, or it hides the
  problem.
- **Approving with a red check.** Coverage will not count it.

**Related topics.** Attributes and data types (lengths and precision) · Transformation (when a rule takes over) ·
Re-import and changes to resolve (when a type changes in the source) · Statuses.

---

### D4 An approved mapping sent back to review (`d_sentback`, term)

**Lead.** Approval belongs to one version of a mapping. When its inputs, kind or rule change, or the source changes under
it, an approved mapping goes back to `In review` and loses its approval, so nobody builds what was never checked.

**The problem.** "Approved" is a promise: the reviewer checked this rule on these columns. If someone edits the rule
afterwards, or the source renames a column the rule reads, the approval no longer covers what the mapping says. Keeping
the old approval would let an unchecked change reach production with someone else's name on it.

> **Rule of thumb.** If the developer would build something different, the approval is gone. A Note or a label does not
> change what is built; it keeps the status.

**How to do it in InfoMapper.**
1. Change an approved mapping's inputs, kind or rule: the app says «This mapping was approved; your change sends it back
   to review.» and sets `In review`. With Four-eyes on, you are now its author.
2. After a re-import, the system's panel lists `Business key column changed`, `Type conflict` or `Rule updated for a
   renamed column` under `Changes to resolve`; the mapping says «Sent back to review after a source change: {reason}.»
3. Settle it on the change's card: `Approve the mapping again` or `Leave it in review`; or open the mapping and set its
   `Status`. Any change of status or content clears the reason.
4. The project home's Model consistency lists «Mappings back in review after a source change».

**In the example.**
1. **Open the example on this topic.** → *Topic: Sent back to review*, BIKE.SERIAL_NO → Bike.serial_number selected:
   `In review`, «Sent back to review after a source change: business key column changed type, varchar(16) →
   varchar(20).»
2. **Read why.** → FLEET's re-import of 9 December widened SERIAL_NO, a column with Business key: hash keys built on it
   change, so Sam has to look again. Alex ran the import, so with Four-eyes on Alex cannot approve it.
3. **Click the line from RENTAL to Rental, into Rental.status.** → `In review` too, without a stored reason: Alex rewrote
   its rule after the sign-off, and the change itself sent it back.
4. **Open the workspace home's Baselines tab, Compare Stage 1 sign-off with Now.** → «status: Approved → In review» on
   Rental.status's mapping, with its inputs and rule changed. [CC: the line as Compare shows it]
5. **Open the project home of Learn: D Mappings.** → Model consistency: «Mappings back in review after a source change»
   names BIKE.SERIAL_NO → Bike.serial_number. [CC: check the place and wording]

**Open in example:** *Topic: Sent back to review*, the mapping BIKE.SERIAL_NO → Bike.serial_number.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| An approved mapping's inputs, their order, kind or rule change | `In review`, approval cleared: «This mapping was approved; your change sends it back to review.» |
| Only its Note, labels or requirement links change | The status stays |
| A re-import gives an input a type conflict | Back to review: «type conflict, {type} into {type}» |
| A Business key input changes type | Back to review: «business key column changed type, {before} → {after}» |
| A renamed input is named in the rule | The rule is rewritten and the mapping goes back: «its rule now reads {rule}» |
| An input is moved after its column left the source | «moved from {column} after it left the source» |
| A column that is one input of a combined mapping is deleted | «{column} was deleted from the model» |
| Four-eyes is on | Whoever made the change, or ran the import, cannot approve it again |
| Any change of status or content | The stored reason is cleared |

**Common mistakes.**
- **"Just a typo" in an approved rule.** Any change to the rule sends it back. Use the Note for remarks.
- **`Approve the mapping again` without reading the reason.** A business key's new type changes every hash key built on
  it; check the downstream before approving.
- **Leaving sent-back mappings unread.** Until approved again they cover no requirement, and InfoCube's feeds above them
  are reported as not covered.

**Related topics.** Statuses · Four-eyes approval (who may approve it again) · Re-import and changes to resolve (where
the reasons come from) · Baselines (what changed since the sign-off).

---

### D5 Notes on a mapping (`d_notes`, term)

**Lead.** A mapping's `Note` holds what its rule does not say: why this source, open questions, who agreed it. It never
changes the mapping's status or its author.

**The problem.** A rule says how; it rarely says why. "Why CODE and not the status table?", "Who confirmed that the
start station's district is the right one?", "Why are these two drafts not merged yet?" Without the answer next to the
mapping, the next modeller asks again, or worse, changes it.

> **Rule of thumb.** Write in the Note what you would tell the reviewer in a message. If it changes what is built, it
> belongs in the rule.

**How to do it in InfoMapper.**
1. Select the mapping; write in `Note` (*"Why this mapping, open questions, who decided"*). It is saved when you leave
   the field; a refused save keeps your text.
2. Owners, Admins and Modelers write a mapping's Note. A Reviewer cannot: they leave a note on the canvas instead
   (chapter F). [CC: check that a Reviewer's Note field is read-only]
3. A Note keeps the status: an approved mapping stays approved, and with Four-eyes on you do not become its author.
4. A merge keeps the first mapping's Note; write the others' into it before you merge.
5. Where it is read: the mapping panel; InfoDocumenter's source-to-target section (its `Note` column); InfoCatalog's
   drawer for the mapping (`Note`). [CC: check both labels]

**In the example.**
1. **Open the example on this topic.** → *Topic: Mapping notes*, the mapping into City Mobility Report.rainy_days
   selected.
2. **Read the Note.** → «Reads the weather of the start station's district: the booking team has to confirm the join.»
   An open question, and the reason it is still `In review`.
3. **Read its rule.** → ⟦Count of the month's days with PRECIP_MM of 1 or more in DAILY_WEATHER, where DISTRICT is the
   station's DISTRICT.⟧ The rule says how; the Note says what is not settled.
4. **Open *Topic: Transformation*, Rental.status's mapping.** → «CODE holds every code list of the booking app; the
   category picks the right one.»: why the rule filters on CATEGORY.
5. **Open *Topic: Combined mapping*.** → The LAT draft's Note: the plan, and why the two drafts are not merged yet.

**Open in example:** *Topic: Mapping notes*, the mapping into City Mobility Report.rainy_days.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The Note of an approved mapping changes | It stays `Approved` |
| Four-eyes is on | A Note change does not make you the author |
| Mappings are merged | The first mapping's Note is kept; the others' go with them |
| A document's source-to-target shows notes | The Note is printed with the mapping [CC: the option's name] |
| A Reviewer opens the panel | The Note is read-only [CC: check] |

**Common mistakes.**
- **The rule in the Note.** "Take the label from CODE" in a Note and ⟦STATUS_CD⟧ as the rule: the developer builds the
  rule. Put how in the rule.
- **A Note that only says "see Jira".** Write the decision; a link alone outlives nothing.
- **Notes as a to-do list nobody reads.** An open question belongs on a mapping that is not yet `Approved`, so a reviewer
  meets it.

**Related topics.** Transformation (where how belongs) · Statuses (a question keeps it in review) · Notes on tables and
columns (the same for sources) · Four-eyes approval.

---

## Decisions for Łukasz

| # | Question | Claude's recommendation |
| --- | --- | --- |
| D-D1 | The story: Alex's two Draft direct copies LAT → geo_point and LON → geo_point, with a type problem, and a Note on the LAT one; dated 8 December. C3's walk step changes (geo_point no longer "no source"). | Yes: one addition gives Statuses its Draft, The type check its red line and Combined its merge candidates, and it continues C3's story instead of inventing a new table. |
| D-D2 | Five new canvases (one per term topic) as listed; *Topic: Informative entity* re-laid if a new line would cross a card. | Yes (the rule since slice 50). |
| D-D3 | New "?": `Status` in the mapping panel (Statuses, Four-eyes approval) and `Inputs` in the mapping panel (Combined mapping, Transformation). | Yes, two; `Note` gets none (a common word in many panels). |
| D-D4 | D-50's hint (a combined mapping mixing systems in Data Vault 2.0 mode) is not in the app. | The help stays silent; Claude adds it to `docs/ideas.md` as a gap against D-50, for a later slice. |
| D-D5 | Help 1's Four-eyes rule about "a reviewer may add a note" is wrong for the role Reviewer. | Fix the sentence in this slice. |
