# Slice 55 – Help 4a: chapters E Requirements and I Baselines – acceptance (step 1: reconnaissance)

Branch `slice/55-help-4a-requirements-baselines`, from `dev` at `c96395a` (contains the tag `slice-54` on `1c6c028`). The
PRD `docs/prd/slice-55-help-4a-requirements-baselines.md` and the accepted texts `docs/prd/help-4a-topics.md`, both copied
from Łukasz's Downloads folder on 12 December 2026 (no " (1)" copies there) and checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `slice-55-help-4a-requirements-baselines.md` | identical | `dc45556e9c87ce9cf83c6af97a276d6309f04adaf38a75c373e4347283768b8b` |
| `help-4a-topics.md` | identical | `2578fdcf38509c461bce0b961f40a01e2e389e0bbde2e44fe8d3f9cadfb9da12` |

No application code in this step. Every label and message below was read in the code (file and line given). **No screen
was opened**, as in slices 52 and 53's step 1: the example does not hold the additions yet, and the code gives every word
the marks ask for. The example's gaps today were read with `npx tsx scripts/example-gaps.ts` on `dev`; the baseline's
counts and BIKE.PURCHASED's state from the committed `src/data/example/example-db.json`. Screens (before and after, the
demo server, a reader of the example) come with step 2, the click-through with step 3. KB was not opened, read or measured.

**The slice number:** 55 is free (no tag `slice-55`, no other branch, no other PRD). Confirmed. **The next slices' names**
(§7, D-T8): `HELP_SOON` today says «Help 4» for E, F, H and I and «Help 5» for J, K and L
(`src/domain/help/topics.ts:2514-2595`). With chapters E and I leaving it, F becomes **«Help 4b»** and H **«Help 4c»**, as
the PRD says; J, K and L stay «Help 5».

## 0. Findings that change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| F1 | **Focus on a requirement never reaches the star.** `requirementFocusLit` (`src/domain/model/lit.ts:88-99`) lights the scope's entities and tables and the mappings of its attributes and columns; its dimensional lines are `scope.feeds` only, the feeds **of dimensional attributes in the scope** (D-70; `litModules`, `src/canvas/fade-canvas.tsx:165-166`). BR-2's scope is three logical attributes, so on *Topic: Focus on a requirement* Fact Rental **fades**, with its feeds. E6's lead («…and the star that the requirement is about»), its problem («…and up to the facts fed from them»), how 3 («…the dimensional mappings fed from them») and walk 3 do not hold. | D-S1 |
| F2 | **Focus fades cards, not rows.** «No row coloured» (`lit.ts:87`): Rental and RENTAL stay lit whole, with the mapping lines onto price, start_station_id and start_time; the other lines fade. The rows' blue is the selection's coverage colours (`src/canvas/coverage-colours.ts:1-11`), drawn with or without Focus. E6 walk 2 («the other rows fade») is corrected to that. | Text (§2) |
| F3 | **A table reaches only requirements on its columns or on mappings reading them** (`src/domain/model/requirement-index.ts:109-115`). RENTAL lists **BR-4 «via mapping»** only: BR-2 is linked to Rental's attributes, which no table reaches. E3 walk 4 («BR-2 and BR-4 «via mapping»») is corrected. | Text (§2) |
| F4 | **The marker on Rental counts 3, not 2**: BR-1 directly, BR-2 «via attribute», BR-4 «via mapping» (`src/canvas/requirement-marks.ts:15-26`, the panel's list, every requirement once). It is drawn on the card at all times, not on a selection. | Text (§2) |
| F5 | **A reader of the example cannot link, place a card or create a requirement.** `Link to requirements…`, `Link all attributes…`, the row's `Place {key}'s card` icon, `Add all to this canvas`, `×` and the drag are for editors (`src/app/_panels/requirements-section.tsx:100-110`, `:126-166`); `New requirement` too (`src/app/_panels/left-panel.tsx:472`); the requirement panel's `Place its card on this canvas` and `Delete requirement` (`requirement-panel.tsx:264-279`). E1 how 1, E3 how 1–3 and E5 how 1–2 are steps a reader cannot follow; their walk-throughs only read, which holds. | D-S2 (as slice 53's D-H8) |
| F6 | **BR-4's trace needs its mapping's line on the canvas.** A trace to a mapping ends at its line and is drawn only when the line is (`src/domain/canvas/trace-data.ts:50-51`). On *Topic: Requirement kinds* (Rental and Customer, no table) BR-4, the topic's selected object, has a card but no trace. | D-S3 |
| F7 | **BR-8's gap counts under «Mapped, not approved yet».** BIKE.PURCHASED is missing since 10:30 and retired since 11:00 on 9 December (`example-db.json`); its mapping into Bike.purchase_date stays approved, counts for nothing (`counts`, `src/domain/model/requirements.ts:247-253`) and gives `not_approved` with the reason `column_left` (`:285-294`, «column left the source», `:442`). The panel: «0 of 1 covered», `Mapped, not approved yet` 1, the gap «Bike.purchase_date · column left the source»; the card's bar is all orange (mapped, not covering), not empty. | Text (§2) |
| F8 | **The requirement rows have no «agreed by».** `requirement` holds no approver (`src/domain/types.ts:562-575`); four-eyes reads the change log (`lastRequirementEditor`, `requirements.ts:513`), which the seed does not write. «Agreed by Sam» can only be the row's `updated_by`, as the seed's approved mappings are (`seed.ts:535`). A reader never sees it. | D-T1 |
| F9 | **Descriptions in their kind's template** are rich text with `<h4>` headings (`templateHtml`, `src/domain/model/requirement-templates.ts:54-55`); BR-1 to BR-3 hold one plain sentence (`seed.ts:387-389`, `plainTextPair`), and E1 walk 5 quotes BR-1's. | D-S4, D-T2 |
| F10 | **The Compare dialog has no address.** The Baselines tab holds it in its own state (`comparing`, `src/app/w/[workspaceId]/_components/baselines.tsx:117`, `:179`); nothing in the address opens it. A place needs a small arrival, as slice 53's bus matrix (§6). | D-S5, D-T6 |
| F11 | **The baseline row counts logical entities, mappings and requirements, not attributes** (`baselineSummary`, `src/domain/baseline/content.ts:142-148`). Today Stage 1 sign-off reads «10 entities, 59 mappings, 3 requirements». With the additions: Stage 1 «10 entities, 59 mappings, 8 requirements»; Hand-over «10 entities, 60 mappings, 8 requirements»: one more mapping (CUSTOMER.PHONE → Customer.phone); Customer.phone is not counted. I1 walk 3 is corrected. | Text (§2) |
| F12 | **The "Coverage" heading is a `Section`** (`<h3>`, `src/app/_panels/fields.tsx:60`), which has no `help` prop. A `HelpTerm` inside it carries the "?" with no change to `Section`: the help test accepts a `HelpTerm` whose label is the same literal as text in its parent element (`tests/lib/help-labels.ts:10-11`). | D-T7 |

## 1. Q1 – The additions, before the sign-off; the second baseline; Compare still nine; how they go in

**How the baseline is taken** (`src/compose/example-seed.ts:79-89`): `addExampleModel`, `addExampleStar`, then
`addExampleBaseline` takes Stage 1 sign-off's content, then `addExampleLaterChanges` adds 9 December. **BR-4 to BR-8 and their
links go into `addExampleModel`, dated before 12:00 UTC on 8 December**, so they are in Stage 1's content and in Now alike:
Compare *Stage 1 sign-off* with Now keeps its nine lines (rows matched by id; `tests/example-seed.test.ts:64-87` proves them on
every build). Requirement links are not compared (D-87), so no line can come from them either.

**The additions:**

| # | What | Rows | When (UTC) |
| --- | --- | --- | --- |
| 1 | **BR-4** Business rule «Price is never negative», `Rule` ⟦price >= 0⟧, Agreed, Must, owner Finance; linked to the mapping RENTAL.PRICE → Rental.price (`mapping:rental.PRICE>rental.price`) | requirement, requirement_link with `mapping_id` (the seed's links take entities and attributes only today, `seed.ts:769-780`: a `mapping:` kind is added) | 8 Dec, written 09:00 (`EXAMPLE_AT`), agreed 10:00 |
| 2 | **BR-5** Non-functional «Personal data masked outside production», Draft, Must, owner IT security, ⟦SEC-12⟧; linked to Customer | requirement, link | 09:00 |
| 3 | **BR-6** Business need «Monthly report to the city», ⟦CITY-2026-04⟧, Agreed, Must, owner Operations team; linked to City Mobility Report | requirement, link | after the report (11:45, `EXAMPLE_MODEL_AT.report`), e.g. 11:52; agreed 11:56 |
| 4 | **BR-7** Data requirement «Monthly figures per station», `Part of` BR-6, Agreed, Must, owner Operations team; linked to the report's rentals, revenue, avg_bikes_docked and rainy_days | requirement (`parent_id`), four links | 11:53; agreed 11:56 |
| 5 | **BR-8** Data requirement «Bike age for the fleet report», Implemented, Should, owner Fleet team; linked to Bike.purchase_date | requirement, link | 09:00; Implemented 10:00 |
| 6 | **Hand-over to developers**, by Alex, «Handed to the build team.» | baseline row, its content in `example-baselines.json` | 9 Dec 12:00, after the retirement (11:00) |
| 7 | **Learn: E Requirements** (between D and G) and its six canvases (§4) | project, canvas, project_canvas, canvas_item | 09:00 |

The workspace's `requirement_key_next` follows (`REQUIREMENTS.length + 1` = 9, `seed.ts:617`).

**The second baseline** goes in after `addExampleLaterChanges` and before the document and the catalog, by the same rule
(`baselineContentOfRows`), so its content is the model of 9 December at 12:00: Stage 1 → Hand-over shows the nine changes,
Hand-over → Now «No changes from “Hand-over to developers” (9 Dec 2026, 13:00) to now.» (`baselines.tsx:546-556`). Nothing is
written after it: the document (8 Dec 13:00) and the catalog entries are no baseline content. `addExampleBaseline` takes the
baseline's key, name, note and time (D-T3); `example-baselines.json` holds two contents (628 KB today, about 1.26 MB after).

**The gaps the additions make, by the app's rules** (`lookupModel`, `requirements.ts:207-321`):

| Requirement | Coverage | Why |
| --- | --- | --- |
| BR-4 | 1 of 1 | the mapping's attribute Rental.price, approved |
| BR-5 | 1 of 1 | Customer: an entity item, covered when one attribute is (Customer.phone is In review, the others approved) |
| BR-6 | 1 of 1 | City Mobility Report: its station_id, month, rentals, revenue, avg_bikes_docked are approved |
| BR-7 | **3 of 4** | rainy_days In review: «not approved» |
| BR-8 | **0 of 1** | «column left the source» (F7) |

No coverage rolls up: a requirement counts its own links only (`requirementCoverage`, `requirements.ts:488`). No model check
reads requirements (D-75's rules): Model checks and Model consistency are unchanged (`example-gaps.ts` today lists none of
them). `example-gaps.ts`'s «Requirements not covered» gains BR-7 and BR-8 (today «nothing»).

**The story test** (`tests/example-story.test.ts`) gains chapters E and I, by the app's own rules: each requirement's kind,
status, parent and links; `requirementCoverage` and `gapReason` for the table above; `canBeParent` refusing BR-6 under BR-7;
the indirect lists of Rental, Rental.price and RENTAL (`requirementIndex.of`); every requirement before 12:00 on 8 December
and after the objects it links; the two baselines' rows and summaries; `compareBaselines` Stage 1 → Hand-over equal to
Stage 1 → Now, Hand-over → Now empty.

**What the additions change elsewhere** (from the code):

| Where | Before | After |
| --- | --- | --- |
| Requirements tab | three groups | five: Business need (BR-1, BR-6), Data requirement (BR-2, BR-7, BR-8), Business rule (BR-4), Data quality rule (BR-3), Non-functional (BR-5) |
| Cards' requirement markers | Rental 2, Customer 1 | Rental 3 (BR-4 «via mapping»), Customer 2 (BR-5), City Mobility Report 2, Bike 1, RENTAL 1 |
| Project homes' Requirements | – | every project whose canvases show a linked element lists the new ones (no help text quotes them) |
| Baselines tab | `Baselines (1)` | `Baselines (2)`, Hand-over first (newest) |
| The example's document | on Stage 1: three requirements | its «Requirements and coverage» lists eight, **as signed**: BR-8 is covered there (PURCHASED was in the source on 8 December), BR-7 «3 of 4» |
| InfoCatalog's example | Customer's lineage, requirement layer: BR-3 | BR-3 and BR-5 (to confirm on the screen in step 2) |

## 2. Q2 – Every `[CC: check]` and `[seed]` mark, and the other differences

| # | Where | The file says | The app | Change to the accepted text |
| --- | --- | --- | --- | --- |
| 1 | Story | all dated 8 December, agreed by Sam; Compare nine [CC: confirm] | True with the rows in `addExampleModel` (§1); «agreed by» is `updated_by` only (F8). | None in the topics. |
| 2 | Story, gaps [CC: list] | BR-7, BR-8 | §1's table; no model-check line; `example-gaps.ts` gains two lines. | None. |
| 3 | Help 1–3 [CC: list] | – | §3. | – |
| 4 | E1 how 1 | `New requirement…` | `New requirement` (no ellipsis) at the tab's foot, for editors (`left-panel.tsx:475`); `New requirement…` is the element panel picker's footer item (`requirements-section.tsx:80`). A new one is numbered «REQ-{n}» (`nextRequirementKey`). | «… `New requirement` at the foot of the tab (editors; the example's readers see the result only).» and step 2 «… an `ID` (it starts as REQ-{n}; type your own, e.g. BR-4) …» (D-S2). |
| 5 | E1 how 3 | template headings and grey hints | True (`requirement-templates.ts:10-49`). | None. |
| 6 | E1 walk 6 [CC: grouping] | «Eight requirements, BR-1 to BR-8» | Grouped by kind, in the kinds' order, each group with its count (`filterRequirements`, `tree-data.ts:358-364`; `left-panel.tsx:496-499`). | «→ Eight, by kind: `Business need` 2, `Data requirement` 3, `Business rule` 1, `Data quality rule` 1, `Non-functional` 1.» |
| 7 | E1 rules, kind change [CC] | what happens to an expression | Kept: a kind change keeps `expression` and `severity`, hidden while the kind has none; becoming a data quality rule without a severity sets `Warn` (`src/domain/commands/requirement.ts:154-155`, `:179-180`). | «`Rule` or `Check` shows only for the two rule kinds; the text is kept and comes back with the kind; a new data quality rule starts at `Warn`». |
| 8 | E1 rules | the four-eyes message | Both the panel's note (`requirement-panel.tsx:178-182`) and the refusal (`fourEyesRequirementMessage`, `requirements.ts:50`). | None. |
| 9 | E2 walk 4 [CC: numbers] | BR-6 «1 of 1», BR-7 «3 of 4» | True (§1). | None. |
| 10 | E2 rules, cycle [CC: the message] | «Refused (a cycle)» | `Part of` leaves the requirement and its parts out of its list (`requirement-panel.tsx:73-83`); the command refuses with «{parent} is already part of {key}, so {key} cannot be part of it.» (`cycleMessage`, `requirements.ts:46-47`). | «Not offered in `Part of`; sent anyway: «BR-7 is already part of BR-6, so BR-6 cannot be part of it.»» |
| 11 | E2 rules, roll-up [CC] | not added up | True: own links only (`requirementCoverage`, `requirements.ts:488`). | None. |
| 12 | E2 mistakes [CC: the card's words] | «nothing traced» | The card: «nothing traced yet» (`requirement-card-data.ts:47`); the panel: «0 of 0 covered» and, under `Traces to`, «Nothing yet. Link it from the panel of an entity, attribute, mapping, table or column.» (`requirement-panel.tsx:261`). | «nothing traced yet». |
| 13 | E3 how 1 | `Link to requirements` | `Link to requirements…` opens a picker «Link to requirements», «Type to filter requirements…», the button «Link {n}» (`requirements-section.tsx:67-75`, `:149`). | «`Link to requirements…`: type to filter, tick, `Link`». |
| 14 | E3 how 2–5, rules | the drag, «Link all attributes…», the lists, «Unlinked.» | True (`requirements-section.tsx:1-12`, `:53`, `:70`; `requirement-index.ts:91-125`). | D-S2's note only. |
| 15 | E3 walk 2–3, 5 | Rental.price: BR-2 direct, BR-4 «via mapping»; the mapping lists BR-4; `Traces to` | True (`requirement-index.ts:107-108`); the trace's name «RENTAL.PRICE → Rental.price» (`requirement-panel.tsx:93-96`). | None. |
| 16 | E3 walk 4 [CC] | RENTAL: BR-2 and BR-4 «via mapping» | **BR-4 «via mapping» only** (F3). | «→ BR-4 «via mapping»: a requirement reaches the source through a mapping it is linked to. BR-2, linked to attributes, does not reach the table.» |
| 17 | E4 how 1–5, rules | the counts, reasons, the bar | True (`requirement-panel.tsx:209-243`; `GAP_REASONS`, `:435-443`; `ENTITY_GAP_REASON`, `NOT_FED_REASON`). The panel shows `In scope` and «{m} of {n} covered» side by side. | «`Coverage`: `In scope` «{m} of {n} covered» …». |
| 18 | E4 walk 4–5 | BR-8 «0 of 1», «column left the source»; «the bar says nothing is covered» | F7: `Mapped, not approved yet` 1; the bar all orange. | Walk 4 «… `Mapped, not approved yet` 1: the mapping is still approved, but its column left the source.»; walk 5 «… the bar is all orange: mapped, covering nothing.» |
| 19 | E4 rules [CC] | «nothing traced» | «nothing traced yet» on the card, «0 of 0 covered» in the panel (row 12). | The words. |
| 20 | E5 how 1–2 | `Place {key}'s card`, «Add all…» | `Place {key}'s card` is the row icon's name, its title «Place its card next to this element (or drag the row onto the canvas)» (`requirements-section.tsx:108-110`); also `Place its card on this canvas` in the requirement's panel. Editors only (F5). | «… the row's card icon (`Place {key}'s card`) …» and D-S2's note. |
| 21 | E5 how 4 [CC: the layers] | `Everything`, `Mappings`, `Relationships` | The toolbar shows `All`, `Maps`, `Rels`, the full names in their titles (`src/canvas/LayerSwitch.tsx:13-17`); traces only with `All` (`ModelCanvas.tsx:2812`). | «… show with `All` (Everything) and hide with `Maps` and `Rels`.» |
| 22 | E5 walk 2–4 | BR-2's card, three traces to rows, BR-1's to the header | True (`trace-data.ts:1-4`; `RequirementCardNode.tsx:3-5`). | None. |
| 23 | E5 walk 5 [CC: the marker] | «Select Rental → diamond with 2» | F4: on Rental's header always, **3**, its tooltip «Requirements: BR-1 …», one line each. | «**Look at Rental's header.** → The diamond with 3: BR-1, BR-2 (via an attribute) and BR-4 (via a mapping); its tooltip names them.» |
| 24 | E6 how 2 [CC: «Focus on this»] | the selection's menu | `Focus` in the canvas toolbar, title «Fade everything not connected to the selection» (`Focus.tsx:115-127`); «Focus on this» / «Turn Focus off» in the right-click menus of entity and table cards and their rows (`canvas-host.tsx:478`, `:487`, `:793`, `:803`), **not** a requirement card's (`:705-719`). The hint «Focus fades everything not connected to what you select.» is a toast when Focus goes on with nothing selected (`Focus.tsx:112`). | «Turn on `Focus` in the canvas toolbar. (A card's or a row's right-click menu has «Focus on this»; a requirement card's has not.)» |
| 25 | E6 walk 2 | «the other rows fade» | F2. | «→ RENTAL and Rental stay lit with the lines from PRICE, START_STATION_ID and START_TS; the other lines fade; the three rows are blue (covered).» |
| 26 | E6 walk 3 [CC] | Fact Rental stays lit | **It fades** (F1). | D-S1. |
| 27 | E6 walk 4, rules | BR-2's card fades on Rental.status; a card lit when its scope holds the element | True (`scopeContains`, `lit.ts:193-219`): `attributes` holds price, start_station_id, start_time. | None. |
| 28 | I1 how, good to know | the intro, `New baseline`, the row, Rename, Delete | True (`baselines.tsx:30`, `:218-241`, `:136-139`, `:343`, `:419`). What a baseline holds: frames too; imports and changes to resolve are out (`src/domain/baseline/tables.ts:12-57`). | «… projects, canvases and frames …. Not: labels, notes, imports and changes to resolve, change events, people and access.» |
| 29 | I1 walk 2 | the two rows | Newest first; «{time} by Alex Modeller · {note} · …» (`baselines.tsx:136-139`). | None. |
| 30 | I1 walk 3 [CC: the numbers] | one more attribute and one more mapping | F11. | «→ Stage 1: 10 entities, 59 mappings, 8 requirements; the hand-over: 60 mappings, CUSTOMER.PHONE → Customer.phone. The row counts entities, mappings and requirements, not attributes.» |
| 31 | I1 walk 4 | no New baseline | True (`rights.create`, `baselines.tsx:123`). | None. |
| 32 | I2 how 2–5 | `Compared with`, Filter, Kind, «old → new», Make a document | True: «Now (the live model)», other baselines with their time (`:516`); Filter's placeholder «A name, e.g. Customer or cust_no»; `Kind` «All kinds» and the seven (`words.ts:24-32`); `Make a document` only for those who may make documents (`src/compose/baselines-ui.ts:48`). | How 5: «… (not for a reader)». |
| 33 | I2 walk 1 [CC: a link] | the Compare dialog | F10; D-S5. | Per D-S5. |
| 34 | I2 walk 2–5 | nine; Kind mapping; the hand-over the same nine; Hand-over with Now «No changes.» | The line: «9 changes from “Stage 1 sign-off” (8 Dec 2026, 13:00) to now.»; `Kind` Mapping «…; 3 shown by the filter.» (CUSTOMER.PHONE added, SERIAL_NO's and Rental.status's changed); with the hand-over «… to “Hand-over to developers” (9 Dec 2026, 13:00).»; «No changes from “Hand-over to developers” (…) to now.» (`baselines.tsx:546-556`). | The lines' words. |

**Other differences** (no mark; the app wins):

| Topic | The file | The app | Change |
| --- | --- | --- | --- |
| E1 how 4 | `When it fails`: `Warn` or `Block the load` | True (`requirement-panel.tsx:166-169`). | None. |
| E6 lead, problem, how 3 | «…and the star»; «…up to the facts fed from them»; «…the dimensional mappings fed from them» | F1. | D-S1. |
| E6 rules 3 | colours without fading | True; the colours also show under Focus (`coverage-colours.ts:1-11`). | «… with or without Focus». |
| Related topics | titles | `m_foureyes`, `d_statuses`, `b_states` («Missing, back, retired and not needed»), `d_typecheck`, `c_informative`, `d_notes`, `d_sentback`, `b_changes`, `m_baselines` exist; «Focus and the layers» and «Documents from a baseline» stay `soon`. | The ids. |

## 3. Q3 – The Help 1 to 3 texts the additions change

Written in step 2 with the seed (`src/domain/help/topics.ts`):

| Topic | Today | Proposed |
| --- | --- | --- |
| Organizations and workspaces (A, walk 3, `:130`) | «`Baselines (1)` …: InfoDocumenter is on in the example, and one baseline was signed off.» | «`Baselines (2)` …, and two baselines: the sign-off and the hand-over to developers.» |
| **Baselines** (I, module; walk 1, `:2410`) | «The `Baselines (1)` tab: Stage 1 sign-off, by Alex Modeller, «Signed off …»» | «The `Baselines (2)` tab: Hand-over to developers (9 December, «Handed to the build team.») and Stage 1 sign-off, by Alex Modeller, «Signed off …»»; walk 2 «Compare Stage 1 sign-off with Now» (it is no longer the only row) |
| Baselines (related, `:2429`) | `soon: "Compare with now"` | `i_compare`; add `i_create` |
| A calculated attribute (C, related, `:917`) | `soon: "Coverage and its reasons"` | `e_coverage` |
| InfoCatalog (J, module, walk 4) | «… to Customer and Dim Customer.» | if step 2's screen shows the requirement layer: «… to Customer and Dim Customer, and the requirements BR-3 and BR-5.» |
| InfoDocumenter (H, module) | – | unchanged: the document's section names are quoted, not its rows |
| The panels and the object browser, Show on canvas and model checks, Statuses, chapter B, C, D, G | – | unchanged: no requirement is counted or named there, and no model check changes |

**`HELP_SOON`**: E and I go; F «Help 4b», H «Help 4c». `docs/help/README.md`: 65 active, 32 to come, the backlog's headings
and «Later» line («Help 4: documents, a baseline, labels…» → what Help 4b and 4c still bring).

**Earlier specs and tests that change:** `e2e/slice-48/S48-03.spec.ts:48-52`, `e2e/slice-50/S50-01.spec.ts:16-17`,
`e2e/slice-51/S51-01.spec.ts:18-19`, `e2e/slice-52/S52-01.spec.ts:16-18`, `e2e/slice-53/S53-01.spec.ts:16-18` (57 → 65
topics, 40 → 32 to come; the first greyed is now chapter F's «Frames», «Help 4b», which still contains «Help 4»);
`e2e/slice-54/S54-02.spec.ts:32-33` (the portfolio's two lines); `tests/help-topics.test.ts:67-73` (the counts, the slices'
names), `tests/help-figures.test.ts` (figures and canvases), `tests/example-seed.test.ts:64-87`, `:106-116`, `:240`, `:260`
(two baselines, eight requirements, Learn: E's canvases, the coverage line). `e2e/slice-35`'s «Baselines (1)» is the demo's,
unchanged.

## 4. Q4 – The six canvases, their cards, their layout, the new project

Cards 380 px apart (x 40, 420, 800, 1180; a second row at y 480), the rule since slice 52: one row unless a line would pass
through a card. **Traces are lines** for the figure test (`tests/lib/figure-lines.ts:4`, class `trace`). Reasoned from the
lines each canvas draws; step 2's figure test decides:

| Topic | Id | Canvas key, name | Cards | Rows | Opens with |
| --- | --- | --- | --- | --- | --- |
| E1 | `e_kinds` | `reqkinds`, Topic: Requirement kinds | Rental 420, Customer 1180; BR-1 40,480, BR-2 420,480, BR-4 800,480, BR-3 1180,480, BR-5 1560,480 | **two**: five cards' traces reach two entities, which one row cannot give without crossing | BR-4 (`req`) |
| E2 | `e_breakdown` | `breakdown`, Topic: Breaking a need down | BR-6 40, City Mobility Report 420, BR-7 800 | one | BR-6 |
| E3 | `e_linking` | `linking`, Topic: Linking | RENTAL 40, Rental 420, BR-2 800; BR-4 40,480 | **two**: BR-4's trace ends at the mapping line between RENTAL and Rental | Rental.price (`attr`) |
| E4 | `e_coverage` | `coverage`, Topic: Coverage | BR-7 40, City Mobility Report 420, Bike 800, BR-8 1180 | one | BR-7 |
| E5 | `e_cards` | `reqcards`, Topic: Requirement cards | BR-1 40, Rental 420, BR-2 800 | one | BR-2 |
| E6 | `e_focus` | `reqfocus`, Topic: Focus on a requirement | RENTAL 40, Rental 420, Fact Rental 800; BR-2 420,480 | **two**: Rental's three neighbours | BR-2 |

- **The project** *Learn: E Requirements* («Kinds of requirements, breaking a need down, links, coverage and its reasons,
  requirement cards and Focus.»), between D and G in `PROJECTS` (`seed.ts:392-401`; the file's order is the projects'
  order, `byCreation` is stable), `EXAMPLE_PROJECTS` a, b, c, d, e, g (`ids.ts:73`). Chapter I has no project (D-R4).
- **No figure equals another:** each set of cards is new; E5 (BR-1, BR-2, Rental) and E6 (BR-2, RENTAL, Rental, Fact Rental)
  differ from E3 (BR-2, BR-4, RENTAL, Rental) and from *Overview* (BR-3).
- **Existing canvases do not change:** no card grows (requirements add no rows); markers are no line.
- `EXAMPLE_CANVASES` gains the six keys (none taken: `calc`, `inputs`, `measures` are; `coverage` and `linking` are free).

## 5. Q5 – The four "?" (D-R5)

| Label | Key | Topics | Where it is drawn | How |
| --- | --- | --- | --- | --- |
| `Kind` (a requirement) | `requirementKind` (new) | `e_kinds` | `requirement-panel.tsx:122`, `<Field label="Kind">` | `help`; `dimKind` has the same label in another file, which the test allows (per file) |
| `Part of` | `partOf` (new) | `e_breakdown` | `requirement-panel.tsx:183`, `<Field label="Part of">` | `help` |
| `Coverage` | `coverage` (new) | `e_coverage` | `requirement-panel.tsx:209`, `<Section>Coverage</Section>` | **`Section` has no `help`** (F12): `<HelpTerm term="coverage" label="Coverage" />` inside the heading, beside its text; no change to `Section` |
| `Requirements` (an element's section) | `requirements` (new) | `e_linking` | `requirements-section.tsx:142`, `<Fold title="Requirements">` | `help`; one component draws it in the entity, attribute, mapping, table and column panels |

Each key is led by a term topic (`tests/help.test.ts`); `termMatches` reads the whole label. The Baselines tab's "?"
(`baselines`, `m_baselines`) stays; adding `i_create` after it is optional (not in D-R5).

## 6. Q6 – The Compare dialog's place (D-R3)

**No link opens it today** (F10). Two ways:

- **(a) A link** (recommended): the Baselines tab reads `?compare={baselineId}` once, only while it is in the address (slice
  47's `arrivalInAddress` rule), opens that baseline's Compare with «Now»; closing drops the parameter with
  `history.replaceState`. An id the tab does not list opens nothing. The help's place gains `{ home: "baselines", compare:
  "baseline:stage-1" }` (`HelpOpen`, `topics.ts:99-104`; `places.ts:83-92`), its words «on its Baselines tab, with Compare
  “Stage 1 sign-off” open». Cost: one effect in `baselines.tsx`, the type and the words, a unit test, an e2e step in S55-02;
  about half a day in step 3.
- **(b) The fallback:** I2 opens `?tab=baselines`, walk 1 «Press `Compare…` on Stage 1 sign-off». No code.

Creating a baseline opens `?tab=baselines` (an existing place). Both guides have no figure.

**A requirement as a place's object** (needed by E1, E2, E4, E5 and E6): `HelpTarget` gains `t: "req"` (`topics.ts:37-41`),
its arrival `?req={id}` exists and is shown by slice 47's show function (`arrivalShowOf`,
`src/app/w/[workspaceId]/p/[projectId]/c/[canvasId]/page.tsx:434`); `places.ts` words «with BR-4 selected». Small; step 3.

## 7. Q7 – Risks, the path, the full run

**The path:** full, without a migration, as slices 50 to 53: the seed, the help's record, four "?" keys, the place kind `req`
and (D-S5 (a)) one small arrival. No data model, no file format, no shared infrastructure.

**Steps** as the PRD lists them: 2 (the additions with Help 1–3's texts; **full run**), 3 (the texts, places, "?", the help
test, the portfolio; the click-through; the touched specs in CI by the single-file check), 4 (closing; **full run**). Step 2
is about a third of slice 53's, so it is not split.

**The full run's parts:** `e2e/slice-55` joins part 23 (from `slice-48`; 1,539 and 1,445 MB in slice 54's two runs,
`docs/prd/slice-54-acceptance.md:322`). This slice adds a few light specs there; the heap rule applies as written.

**Risks:**

- R1 the times: BR-6 and BR-7 after the report (11:45), every requirement and approval before 12:00, the hand-over after the
  retirement (11:00 on 9 December); the story test checks them.
- R2 traces in the figure test: a trace that crosses a card fails it; §4's two-row canvases are reasoned, step 2's test decides
  and a change is reported with its reason.
- R3 the example's document grows: five more requirements in «Requirements and coverage», BR-4 in no «Data quality rules»
  (a business rule); its specs count no rows.
- R4 `example-baselines.json` doubles (about 1.26 MB), imported by the example's store (`src/data/example/store.ts:17`): the
  server's bundle grows by as much; the build and the smoke job show it.
- R5 InfoCatalog's example: Customer's lineage shows BR-5; its walk (§3) is checked on the screen in step 2.
- R6 the Compare arrival (D-S5 (a)) is the only code outside the help and the seed; a fallback exists.

## 8. Decisions for Łukasz

**Business:**

- **D-S1** Focus on a requirement and the star (F1): (a) keep *Topic: Focus on a requirement* with Fact Rental and say what
  happens: walk 3 «**Look at Fact Rental.** → Faded: BR-2 is about the logical model, and Focus does not follow the feeds up to
  the star. A requirement linked to a fact's attributes lights its dimensional mappings and the logical cards under them.»;
  the lead, the problem and how 3 lose «the star» and «up to the facts» (recommended: it answers the question users ask, with
  the app as it is); (b) Fact Rental off the canvas (three cards) and the texts without the star; (c) a requirement linked to
  a dimensional attribute (e.g. BR-7 also on Fact Rental Monthly.revenue), so the star lights: more story, and BR-7's
  coverage changes.
- **D-S2** Steps a reader cannot follow (F5): E1 how 1, E3 how 1–3 and E5 how 1–2 add «(for those who edit the model; the
  example's readers see the result only)», as slice 53's D-H8; the walk-throughs stay as they are (recommended).
- **D-S3** BR-4 on *Topic: Requirement kinds* has no trace (F6): (a) accept it; the topic is about kinds, and *Topic:
  Linking* shows BR-4's trace to its mapping (recommended); (b) add RENTAL to the canvas, so BR-4's trace is drawn there too.
- **D-S4** The new requirements' descriptions (F9): (a) BR-4 to BR-8 in their kind's template headings, only the sections
  the example fills (e.g. BR-4: «The rule in words» ⟦A rental's price is zero or more; a refund is a separate booking, never a
  negative price.⟧, «Source of the rule» ⟦Finance's pricing policy⟧; BR-5: «Category» ⟦Security⟧, «Measurable requirement»
  ⟦No test or development copy shows a customer's name, email or phone in clear text.⟧, «Reason or regulation» ⟦GDPR, Article
  32; internal policy SEC-12⟧; BR-6: «Context and problem» ⟦The city's mobility office needs each station's monthly figures
  by the 10th of the next month.⟧, «Who needs it» ⟦The city's mobility office; the operations team sends it⟧; BR-7: «Data
  needed» ⟦Rentals, revenue, average bikes docked and rainy days, per station and month⟧, «Granularity» ⟦One row per station
  per month⟧; BR-8: «Data needed» ⟦The day each bike was bought⟧, «Freshness» ⟦With each fleet import⟧); BR-1 to BR-3 keep
  their one sentence, which E1 walk 5 and the document quote (recommended); (b) all eight in the template.
- **D-S5** Compare with now's place (D-R3, §6): (a) a link that opens Stage 1 sign-off's Compare on the Baselines tab
  (recommended, about half a day in step 3); (b) the fallback.
- **D-S6** The texts §2 corrects (rows 4, 6, 7, 10, 12, 16–21, 23–25, 28, 30, 32, 34 and «Other differences»): as written
  there (recommended; the app wins).

**Technical (Claude's):**

- **D-T1** BR-4 to BR-8 as rows of `addExampleModel` with a per-key time (`REQUIREMENT_AT`, as `ENTITY_AT`); an Agreed or
  Implemented one is written by Alex and set by Sam at its time (version 2, `updated_by` Sam), as the approved mappings; links
  of kind `mapping:` (`mapping_id`). `requirement_key_next` 9.
- **D-T2** A description in its template: the headings and paragraphs as HTML, through `sanitizeRich` and the plain text the
  app derives (AD-17), by a small seed helper.
- **D-T3** The second baseline: `EXAMPLE_HANDOVER` in `ids.ts` (`baseline:handover`, «Hand-over to developers», «Handed to the
  build team.», `2026-12-09T12:00:00.000Z`); `addExampleBaseline(db, spec)` takes the baseline; `buildExample` takes it after
  `addExampleLaterChanges`; `example-baselines.json` holds both contents.
- **D-T4** The project key `e`, the canvas keys `reqkinds`, `breakdown`, `linking`, `coverage`, `reqcards`, `reqfocus`, the
  topic ids `e_kinds`, `e_breakdown`, `e_linking`, `e_coverage`, `e_cards`, `e_focus`, `i_create`, `i_compare`, and §4's
  layouts, the two-row ones in `EXAMPLE_TWO_ROW_CANVASES` with their reasons.
- **D-T5** `HelpTarget`'s `req` (`?req=`) and, with D-S5 (a), `HelpOpen`'s `{ home: "baselines", compare }`.
- **D-T6** With D-S5 (a): the arrival `?compare={baselineId}` on the Baselines tab (§6), a unit test and S55-02's step.
- **D-T7** The "?" keys of §5 (`requirementKind`, `partOf`, `coverage`, `requirements`); `coverage` drawn by `HelpTerm` inside
  the `Section`.
- **D-T8** The help test's counts: 65 topics (12 guides, 47 terms, 6 modules), 47 figures on 49 canvases, 32 still to come;
  `HELP_SOON` F «Help 4b», H «Help 4c», J, K and L «Help 5»; the first greyed chapter F's «Frames».
- **D-T9** Full runs after step 2 and at the closing (the PRD's); none after step 3 (its specs in CI by the single-file check).

## 9. Łukasz's decisions (12 December 2026)

Step 1 accepted. Quoted word for word:

- D-S1 (a): Fact Rental stays on the canvas; the Focus topic says it fades and why.
- D-S2: yes, add "(for those who edit the model; the example's readers see the result only)" to the steps a reader can't follow.
- D-S3 (a): accept that BR-4 has no trace on Topic: Requirement kinds; Topic: Linking shows it.
- D-S4 (a): BR-4 to BR-8 in their kind's template headings; BR-1 to BR-3 keep their one sentence.
- D-S5 (a): a link that opens the Compare dialog.
- D-S6: take the Q2 table's text corrections as written.

Claude's technical notes with them: for D-S5, reuse slice 53's `?dialog=` arrival pattern (as for the bus matrix) instead of
a new `?compare=` parameter, unless the code gives a concrete reason not to; report the server function's size before and
after the baselines file grows, and stop if it nears Vercel's limit. **D-T1 to D-T9** stay proposals, quoted for Łukasz's
approval at the closing.

## 10. Step 2 (12 December 2026): the example's additions

**What changed** (`0a7764a`, `804c565`, `3a407b4`):

- `src/data/example/seed.ts`: BR-4 to BR-8 (D-R1), their descriptions in their kind's template headings through
  `sanitizeRich` (D-S4, D-T2), a per-key time (`REQUIREMENT_AT`; BR-4 and BR-8 set by Sam at 10:00, BR-6 and BR-7 written
  at 11:52 after the report and agreed at 11:56, BR-5 a Draft; D-T1), links of kind `mapping:` (BR-4 on
  RENTAL.PRICE → Rental.price); the project *Learn: E Requirements* between D and G with its six canvases (§4's layouts as
  proposed), three of them in `EXAMPLE_TWO_ROW_CANVASES`. BR-1 to BR-3 unchanged.
- `src/data/example/ids.ts`: `EXAMPLE_HANDOVER`, the project `e`, the six canvas keys, BR-6's and BR-7's times.
- `src/compose/example-seed.ts`: `addExampleBaseline(db, spec)`; the hand-over taken after `addExampleLaterChanges`.
- `src/modules/infocube/data/example.ts`: Fact Rental on *Topic: Focus on a requirement* (D-S1).
- The seed rebuilt (`npm run example:build`: 49 canvases, 2 baselines); `tests/example-seed.test.ts` (two baselines,
  Stage 1 → Hand-over equal to Stage 1 → Now, Hand-over → Now empty, the rows' counts 10/59/8 and 10/60/8, eight
  requirements, six projects, the rows test now counts requirement cards: *Overview* [4, 2]; the gaps: BR-7 and BR-8, Learn:
  E's two consistency lines), `tests/example-story.test.ts` (a new describe for chapters E and I, by the app's rules),
  `tests/example-store.test.ts` (newest first), `tests/help-figures.test.ts` (49 canvases).
- Help 1–3's texts (§11), `docs/help/README.md` (the deliberate gaps, the «Later» line).
- Earlier specs: `S50-04`, `S51-04`, `S52-04`, `S53-04` press *Stage 1 sign-off*'s `Compare…` (two rows now: the first full
  run failed there, 4 tests, nothing else); `S50-04` reads six projects. **These four were not in §3's list** (it named the
  specs that count topics); the change is one locator each.

**The figure test:** no line through a card on all 49 canvases. The three two-row canvases need it, by the figure engine's
own drawing of each in one row (the best orders tried): *Topic: Requirement kinds* 3 lines through cards (seven cards in
one row; the traces of BR-3 and BR-5 to Customer and BR-1's to Rental cross the cards between), *Topic: Linking* 1 (BR-4's
trace to the mapping line between RENTAL and Rental crosses a card, with BR-4 left or right of the row), *Topic: Focus on a
requirement* 3 (BR-2's three traces to Rental's rows cross RENTAL or Fact Rental). The other three are one row.

**On screen** (the demo server on `.data/demo-db.json`, a reader of the example; no other data file):

- The Baselines tab: `Baselines (2)`; «Hand-over to developers», «2026-12-09 13:00 by Alex Modeller · Handed to the build
  team. · 10 entities, 60 mappings, 8 requirements»; «Stage 1 sign-off», «2026-12-08 13:00 … 10 entities, 59 mappings, 8
  requirements». The time reads «2026-12-08 13:00» (the browser's format here), not «8 Dec 2026, 13:00» as §2 row 34 wrote:
  step 3's texts say the date without quoting the format.
- Compare *Stage 1 sign-off* with Now: «9 changes from “Stage 1 sign-off” (2026-12-08 13:00) to now.», Added (3),
  Changed (6).
- InfoCatalog, the example's Customer: Lineage ends in «Requirements and rules 2: BR-3 Customer email has a valid format,
  BR-5 Personal data masked outside production» (§1's R5 confirmed; the InfoCatalog walk now says so).
- *Topic: Linking* with BR-4 selected: the panel's description in its two headings, `Rule` ⟦price >= 0⟧, Agreed, «1 of 1
  covered» on the card, the dashed trace to the line PRICE → price; the status bar «Requirements 8, covered 6».

**The server function's size** (`next build`, the files Vercel traces for a route, `.js.nft.json`): the largest, the canvas
page, **12.93 MB before, 13.45 MB after** (+0.52 MB, `example-baselines.json` 613 KB → 1,306 KB); the workspace home 12.89
→ 13.41 MB; every route +0.52 MB. Vercel's limit is 250 MB: no concern.

**Checks:** `npm run lint`, `npm run typecheck`, `npm test` (3,166 passed, 18 skipped) pass. The full run on `3a407b4`
([run 49004105507](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49004105507)), 17:30–17:47 UTC (17 min):
**1,242 passed, 0 failed, 0 flaky, 17 skipped, 0 expected failures.** Parts (time, heap peak): 1 13:22 1,412 MB · 2 8:46
1,672 · 3 4:26 1,342 · 4 6:18 1,201 · 5 3:40 1,089 · 6 8:04 1,042 · 7 6:55 1,465 · 8 3:40 1,132 · 9 5:43 1,462 · 10 2:53 1,305 ·
11 5:30 1,667 · 12 4:19 1,375 · 13 4:52 1,387 · 14 3:31 918 · 15 5:03 1,121 · 16 4:51 1,570 · 17 6:34 1,555 · 18 2:14 761 ·
19 5:22 1,591 · 20 5:57 1,219 · 21 3:18 870 · 22 2:52 814 · 23 10:48 1,297. No part above 1,700 MB (part 2 at 1,672 and part
11 at 1,667 are the nearest): no cut. The first full run on `804c565` (run 49001898746) failed only S50-04, S51-04, S52-04
and S53-04 (part 23).

## 11. Help 1 to 3's texts changed in step 2

| Topic | Before | After |
| --- | --- | --- |
| Organizations and workspaces (A), walk 3 | «`Baselines (1)` …, and one baseline was signed off.» | «`Baselines (2)` …, and two baselines were taken: the sign-off and the hand-over to developers.» |
| Projects and canvases (A), walk 3 | «Five projects, one per help chapter: … Learn: D Mappings, Learn: G InfoCube.» | «Six projects, one per help chapter with canvases: … Learn: D Mappings, Learn: E Requirements, Learn: G InfoCube.» |
| Baselines (I, module), walk 1 | «The `Baselines (1)` tab: Stage 1 sign-off, by Alex Modeller, «Signed off …»» | «The `Baselines (2)` tab, newest first: Hand-over to developers, «Handed to the build team.», and Stage 1 sign-off, «Signed off with the operations team on 8 December 2026.», both by Alex Modeller.» |
| Baselines (I, module), walk 2 | «Compare it with Now.» | «Compare Stage 1 sign-off with Now.» |
| InfoCatalog (J, module), walk 4 | «… to Customer and Dim Customer.» | «… to Customer and Dim Customer, and the requirements BR-3 and BR-5.» |

The related topics that point to chapters E and I (`soon: "Compare with now"`, `soon: "Coverage and its reasons"`) become
links in step 3, with the topics they name. **Found in passing, older than this slice:** Projects and canvases' walk 4 says
«Open Learn: D Mappings. → Three canvases, one per topic: Topic: Direct copy, Topic: Transformation, Topic: Several
inputs.»; Learn: D has had eight canvases since slice 52. Not changed here (the additions did not cause it); proposed for
step 3.

## 12. Step 2 accepted; step 3 (12 December 2026): the topics, the places, the "?", the portfolio

Step 2 accepted by Claude for Łukasz. Łukasz's answers, quoted: «Yes, fix "Projects and canvases", walk 4: Learn: D Mappings
has eight canvases, not three. Then sweep the whole help (all active topics, chapters A to E, G and I) for any other count or
list of names that the example no longer matches (projects, canvases, baselines, requirements, mappings, topics), and fix
each; list every change with its old and new text.» «The Compare place: approved as you propose, a second small reader in
the Baselines tab with the same `?dialog=` name and rules (read once while in the address, dropped on close), e.g.
`?tab=baselines&dialog=compare:{baselineId}`. Record it as a D-T proposal for the closing.»

**D-T6 as built (for the closing):** the Baselines tab reads `?dialog=compare:{baselineId}` once when it mounts, with slice
53's `dialogArrival` and `withoutDialog` (`src/ui/tab-dialog-arrival.ts`): the key is offered only for a baseline the tab
lists, the parameter leaves the address at once (`?tab=baselines` stays), a frame later that baseline's Compare opens with
Now; an id the tab does not list opens nothing; a reload does not open it again. The key is `compareDialogKey`
(`src/domain/baseline/names.ts`), shared by the tab and the help's places. `HelpOpen` gains `{ home: "baselines", compare:
"{seed key}" }`, its words «on its Baselines tab, with Compare “{name}” open». **D-T5 as built:** `HelpTarget`'s `req`
(`?req=`), its words the requirement's key («with BR-4 selected»).

**The topics** (`src/domain/help/topics.ts`): E1 to E6 after chapter D, I1 and I2 after the module Baselines; the accepted
texts with these changes (each with its reason; §2's rows unless said):

| Topic | Change | Reason |
| --- | --- | --- |
| E1 how 1 | «`New requirement` at the foot of the tab (for those who edit the model; …)» | §2 row 4, D-S2 |
| E1 how 2 | «an `ID` (it starts as REQ-{n}; type your own, e.g. BR-4)» | §2 row 4 |
| E1 walk 6 | «Eight, by kind: `Business need` 2, `Data requirement` 3, `Business rule` 1, `Data quality rule` 1, `Non-functional` 1.» | row 6 |
| E1 rules, the kind | «… the text is kept and comes back with the kind; a new data quality rule starts at `Warn`» | row 7 |
| E2 short | «with Part of» without the label mark | the lead is plain text (the help test) |
| E2 walk 5 | «Open BR-2 from the Requirements tab.» | BR-2 has no card on that canvas |
| E2 rules, cycle | «Not offered in `Part of`; sent anyway: «BR-7 is already part of BR-6, so BR-6 cannot be part of it.»» | row 10 |
| E2 mistakes | «its card says «nothing traced yet»» | row 12 |
| E3 how 1–3 | `Link to requirements…`, «type to filter, tick, `Link`», and D-S2's note on each | rows 13, 14 |
| E3 walk 4 | «BR-4 «via mapping»: … BR-2, linked to attributes, does not reach the table.» | row 16, F3 |
| E4 how 1 | «`Coverage`: `In scope` «{m} of {n} covered» …» | row 17 |
| E4 walk 4–5 | BR-8 under `Mapped, not approved yet` 1; «the bar is all orange: mapped, covering nothing» | row 18, F7 |
| E4 rules, no items | «the card says «nothing traced yet», the panel «0 of 0 covered»» | row 19 |
| E5 how 1–2 | the row's card icon (`Place {key}'s card`: its title) and D-S2's note | row 20 |
| E5 how 4 | «show with `All` (Everything) and hide with `Maps` and `Rels`, in the canvas toolbar» | row 21 |
| E5 walk 5 | «Look at Rental's header. → The requirements' diamond with 3: BR-1, BR-2 (through an attribute) and BR-4 (through a mapping); its tooltip names them.» | row 23, F4 |
| E6 short, problem, how 3 | without «the star» and «up to the facts»; how 3 says what a requirement on a fact lights and that one on the logical model does not reach the star | D-S1, F1 |
| E6 how 2 | «Turn on `Focus` in the canvas toolbar. (A card's or a row's right-click menu has «Focus on this»; a requirement card's has not.)» | row 24 |
| E6 how 5 | «Press `Focus` again to see everything.» | the toolbar's button (`Turn Focus off` is the menus' item) |
| E6 walk 2–3, 5 | row 25's text; walk 3 «Faded: … Focus does not follow the feeds up to the star. …»; walk 5 «Everything is drawn again.» | rows 25, 26, D-S1 |
| E6 rules 3 | «Selecting a requirement: colours its scope (covered blue, gap orange), with or without Focus» | Other differences |
| I1 walk 2–3 | both rows by Alex Modeller; the counts and «not attributes» | rows 29, 30, F11 |
| I1 good to know | «… projects, canvases and frames … Not: labels, notes, imports and changes to resolve, change events, people and access.» | row 28 |
| I2 how 5 | «`Make a document` («Changes since …»), not for a reader» | row 32 |
| I2 walk 1–5 | the dialog over the tab; «Nine changes from Stage 1 sign-off to now»; `Kind` `Mapping` «…; 3 shown by the filter.»; the same nine to the hand-over; «No changes from “Hand-over to developers” ({time}) to now.» | rows 33, 34; the time is the browser's format (§10) |
| Related topics | by id: `m_foureyes`, `d_statuses`, `b_states`, `d_typecheck`, `c_informative`, `d_sentback`, `b_changes`, `m_baselines`; «Focus and the layers» and «Documents from a baseline» stay `soon` | Other differences |

**`HELP_SOON`:** E and I out; F «Help 4b», H «Help 4c», J, K and L «Help 5»: 32 still to come, the first chapter F's
«Frames». **Links:** Baselines' «Compare with now» → `i_create` and `i_compare`; A calculated attribute's «Coverage and its
reasons» → `e_coverage`.

**The places:** E1, E2, E4, E5, E6 their canvases with their requirement selected (`?req=`), E3 Topic: Linking with
Rental.price; I1 the Baselines tab; I2 Stage 1 sign-off's Compare. **One shared place:** Creating a baseline opens the
Baselines tab (the PRD, D-R3), which the module Baselines has opened since Help 1; the test «no two topics share a place»
(fix/help-1-content) names it as its one exception. Options for Łukasz: keep it (proposed), or give one of the two another
place.

**The "?":** `requirementKind`, `partOf`, `coverage` (a `HelpTerm` inside the `Section`, beside «Coverage»), `requirements`
(the element panels' `Fold`). **The portfolio** (`portfolio.ts`): «Help, chapters A to E, G and I, with a live example»;
«Help for the canvas, documents, InfoCatalog, people and Data Vault (chapters F, H, J, K and L)», Designed; `asOf` stays «12
December 2026» (today; set again at the merge if the day differs).

**The sweep of the active topics** (chapters A to E, G and I and the other modules): every count and list of names checked
against the built example. Changed:

| Topic | Before | After |
| --- | --- | --- |
| Projects and canvases (A), walk 4 | «Three canvases, one per topic: Topic: Direct copy, Topic: Transformation, Topic: Several inputs. …» | «Eight canvases, one per topic: Topic: Direct copy, Topic: Transformation, Topic: Combined mapping, Topic: Several inputs, Topic: Statuses, Topic: Type check, Topic: Sent back to review, Topic: Mapping notes. …» |

(With step 2's five: Organizations and workspaces walk 3, Projects and canvases walk 3, Baselines walk 1 and 2, InfoCatalog
walk 4, §11.) Checked and still true: Getting around's ten entities and four systems with their tables; Source systems and
tables' tables per system and BOOKING's «4 tables, 29 columns, 27 mapped, 1 missing from source», `Changes to resolve` (2),
`Imports` (2); DAILY_WEATHER's 6 and 1 mappings; Statuses' «Mappings 60, drafts 2»; Four-eyes' «Four mappings wait for Sam,
and two of Alex's drafts»; The type check's «Type problems 2»; InfoCube's «fifteen canvases» and «Five facts, five
dimensions»; InfoDocumenter's `Documentation (1)` and eight sections; People (2); the project home of Learn: A's one canvas.

**Checks in step 3:** `npm run typecheck`, `npm run lint`, `npm test` (3,166 passed, 18 skipped) pass; locally `e2e/slice-55`
(S55-01 to S55-04, five tests) and the touched specs (S48-02, S48-03, S48-04-place, S49-07, S50-01, S51-01, S52-01, S53-01,
S54-02, S35-01, S35-04): 43 passed (S55-03's first run failed on its own step: the `Compared with` field is the app's
`Select`, not a native one; it uses `e2e/choose.ts` now). No full run in this step.

**The click-through** (the demo server on `.data/demo-db.json`, a reader of the example, the pane at 1,024 px with both side
panels): every step of the eight walk-throughs shows what it says. Where it took more than the words:

| Topic, step | What it took | Proposal |
| --- | --- | --- |
| E1 3–5 | The arrival centres BR-4 at 100 %; BR-3's, BR-5's and BR-1's cards are off-screen: the view widened first (fit). | Leave, or E1 walk 3 «Widen the view, then click BR-3's card.» |
| E3 3 | The line PRICE → price is thin at the fitted 36 %; the first click missed it. | Leave (the mapping is also under `Comes from` in Rental.price's panel). |
| E4 4 | BR-8's card off-screen at the arrival, as E1. | As E1. |
| E6 2 | With both side panels the canvas's room is under 595 px: `Focus` is in the toolbar's "More" (by design, slice 38). The three rows are coloured only from 40 %; at the fitted 35 % (needed to see Fact Rental) a card shows its dot instead. | E6 how 2 «… `Focus` in the canvas toolbar (in "More" when the canvas is narrow)». |
| E6 2 | Escape, to close "More", also cleared the selection; BR-2 selected again from the Requirements tab. | Leave. |
| I2 4 | `Kind` `Mapping` from step 3 stays: the line adds «; 3 shown by the filter». | Leave (the nine are there). |

## 13. Step 3 accepted; step 4, the closing (12 December 2026)

Łukasz's answers, quoted word for word:

- The shared place: keep it. Creating a baseline and the Baselines module topic both open the Baselines tab; the test names it as its one exception, with the reason (a guide whose reader cannot create a baseline in the read-only example).
- Apply both of your wording tweaks: E1 walk 3 "Widen the view, then click BR-3's card", and E6 how 2 "in More when the canvas is narrow".
- E6, walk step 2: split it so each step can be followed literally: first see the three rows' colours (at 40 % or more), then zoom out to the fitted view to see Fact Rental fade. Word it from what the screen shows.
- I2, walk step 4: start it with clearing the Mapping filter from step 3, so the line reads the nine changes with no "shown by the filter" part.

**As written in the topics:**

| Topic | Now |
| --- | --- |
| E1 walk 3 | «Widen the view, then click BR-3's card.» → as before |
| E6 how 2 | «Turn on `Focus` in the canvas toolbar (in More when the canvas is narrow). (A card's or a row's right-click menu has «Focus on this»; a requirement card's has not.)» |
| E6 walk 2 | «Turn on Focus.» → «RENTAL and Rental stay lit with the lines from PRICE, START_STATION_ID and START_TS; the other lines fade. At 40 % or more, Rental's price, start_station_id and start_time rows are marked blue (covered).» |
| E6 walk 3 | «Fit the view to see the whole canvas.» → «Fact Rental and its lines are faded: BR-2 is about the logical model, and Focus does not follow the feeds up to the star. A requirement linked to a fact's attributes lights its dimensional mappings and the logical cards under them. Below 40 % the rows are not drawn: each card shows a dot instead.» (E6 now has six steps) |
| I2 walk 4 | «Set `Kind` back to `All kinds`, then choose `Compared with` Hand-over to developers.» → ««9 changes from “Stage 1 sign-off” ({time}) to “Hand-over to developers” ({time}).»: the same nine, since everything happened before the hand-over.» |

The test's exception (`tests/help-topics.test.ts`) gives the reason: a guide whose reader cannot create a baseline in the
read-only example has nothing else to open.

**The click-through after the change:** E1 (the arrival, the fit, BR-3, BR-5, BR-1, the Requirements tab's five groups), E6
(Focus from "More", closed with its own button so the selection stays; at 100 % the price and start_time rows marked blue;
the fit at 33 %: Fact Rental and its lines faded, Rental's dot) and I2 (`Kind` `Mapping`, «…; 3 shown by the filter.»; back to
`All kinds`, `Compared with` Hand-over to developers: «9 changes from “Stage 1 sign-off” (2026-12-08 13:00) to “Hand-over to
developers” (2026-12-09 13:00).») each read as written. A note: a click while the fit's animation runs lands on empty
canvas and clears the selection; a second click selects.

### The technical decisions for Łukasz's approval (D-T1 to D-T9, as built)

- **D-T1** BR-4 to BR-8 as rows of `addExampleModel`, before the baseline, each with a time of its own (`REQUIREMENT_AT`, as
  `ENTITY_AT`): BR-4, BR-5 and BR-8 written at 09:00 with the model, BR-6 and BR-7 at 11:52 after City Mobility Report
  (11:45); an Agreed or Implemented one is written by Alex and set by Sam (version 2, `updated_by` Sam; BR-4 and BR-8 at
  10:00, BR-6 and BR-7 at 11:56), as the approved mappings are; BR-1 to BR-3 unchanged. A link of kind `mapping:` (BR-4 on
  `mapping:rental.PRICE>rental.price`, the link's `mapping_id`). `requirement_key_next` 9.
- **D-T2** A description in its kind's template: the headings the example fills, each with its paragraph, as HTML through
  `sanitizeRich` with the plain text it derives (AD-17), by a seed helper (`descriptionPair`); a one-sentence description
  stays a plain pair.
- **D-T3** The second baseline: `EXAMPLE_HANDOVER` in `src/data/example/ids.ts` (`baseline:handover`, «Hand-over to
  developers», «Handed to the build team.», `2026-12-09T12:00:00.000Z`); `addExampleBaseline(db, spec)` takes a baseline's
  key, name, note and time; `buildExample` takes Stage 1 sign-off before `addExampleLaterChanges` and the hand-over after it;
  `example-baselines.json` holds both contents (1,306 KB; the server functions +0.52 MB, the largest 13.45 MB).
- **D-T4** The project key `e` (between D and G), the canvas keys `reqkinds`, `breakdown`, `linking`, `coverage`, `reqcards`,
  `reqfocus`, the topic ids `e_kinds`, `e_breakdown`, `e_linking`, `e_coverage`, `e_cards`, `e_focus`, `i_create`,
  `i_compare`, and §4's layouts; `reqkinds`, `linking` and `reqfocus` in `EXAMPLE_TWO_ROW_CANVASES` with their reasons (the
  figure engine draws 3, 1 and 3 lines through cards with each in one row); Fact Rental on `reqfocus` in InfoCube's
  `EXAMPLE_STAR_LAYOUT`. The seed test's rows count requirement cards too (Overview [4, 2]).
- **D-T5** `HelpTarget`'s `req` (`?req=`, slice 47's arrival; its words the requirement's key) and `HelpOpen`'s `{ home:
  "baselines", compare: "{seed key}" }` (its words «on its Baselines tab, with Compare “{name}” open»).
- **D-T6** The Compare link: the Baselines tab reads `?dialog=compare:{baselineId}` (`compareDialogKey`,
  `src/domain/baseline/names.ts`) once when it mounts, with slice 53's `dialogArrival` and `withoutDialog`: offered only for a
  baseline the tab lists, the parameter out of the address at once (`?tab=baselines` stays), that baseline's Compare with Now
  opened a frame later; an id the tab does not list opens nothing; a reload does not open it again. S55-02 checks it.
- **D-T7** The "?" keys `requirementKind`, `partOf`, `coverage` and `requirements` (`src/domain/help/terms.ts`); `coverage`
  drawn by `HelpTerm` beside the text inside the `Section` (no change to `Section`), the others by `Field`'s and `Fold`'s
  `help`. The label test's `BUILT` gains `Place {key}'s card`.
- **D-T8** The help test's counts: 65 topics (12 guides, 47 terms, 6 modules), 47 figures, 49 canvases, 32 still to come;
  `HELP_SOON` F «Help 4b», H «Help 4c», J, K and L «Help 5»; the one shared place named in `tests/help-topics.test.ts` with
  its reason.
- **D-T9** Full runs after step 2 and at the closing; none after step 3 (its specs locally and in CI's `check`).

### The notes for `docs/decisions.md` (as written)

Under **D-100**, «Note (slice 55, Help 4a; …)»; under **AD-46**, «Note (slice 55): …»; both quoted in full in the report and
in the file. `docs/ideas.md`: «Focus on a requirement follows lineage into InfoCube facts (a requirement on Rental lights
Fact Rental); found in slice 55, D-S1.»

**ui:check** (`npm run ui:check -- --label s55-closing --only help-e-,help-i-,example-e-,example-i- --widths 1280,1440,1920
--themes light,dark`; `scripts/ui-check.ts` gains chapters E's and I's eight topics on the help page and their eight places
in the example, Compare by its link): 96 views, **0 overlaps, 0 text out of its control, 0 words run together, 0 controls past
the edge, 0 cut text, 0 texts under 12 px**; targets under 24 px, **all spaced** (0 not spaced): the left panel's «Only what
this project uses» and «Only on this canvas» check boxes (13 px, existing) in each canvas place, and «Broken down into BR-7.»'s
link (31 × 20 px) on Topic: Breaking a need down. `npm run typecheck`, lint and `npm test` (3,166 passed, 18 skipped) pass.

**The full runs** (the closing; every commit contains `dev`'s head `c96395a`):

- [49013996566](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49013996566) on `48d1a0a`: **5 failed**
  in part 23, slice 48's specs reading the example: S48-01's registry check (its places did not name the four new keys)
  and S48-03-figures as three people (its card names did not know a requirement card). **Fixed in the specs** (`6beb171`):
  S48-01's places add Topic: Requirement kinds (`requirementKind`, `partOf`, `coverage`) and Rental.price on Topic: Linking
  (`requirements`); S48-03-figures names a requirement card by its key. Locally one other test of S48-03-figures («the
  figure in the example window too») timed out once after the three long ones and passed alone; the single-file check of
  both files, three rounds side by side
  ([49017064908](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49017064908)): **12 passed in each round.**
- [49017081712](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49017081712) on `6beb171`, 19:35 to 19:54
  UTC (18 min): **1,247 passed, 0 failed, 0 flaky, 17 skipped, no expected failures; all 23 parts ran.** Its parts
  (minutes:seconds, server heap peak in MB): 1 15:06 1,425 · 2 10:55 1,524 · 3 5:23 1,226 · 4 8:00 1,297 · 5 4:25 988 · 6
  6:31 1,306 · 7 4:45 1,582 · 8 2:51 876 · 9 5:09 1,504 · 10 2:33 1,047 · 11 6:22 1,422 · 12 6:39 1,187 · 13 6:03 1,176 ·
  14 3:38 1,146 · 15 3:26 1,042 · 16 4:12 1,508 · 17 9:45 1,383 · 18 1:53 1,007 · 19 5:31 1,496 · 20 7:08 1,332 · 21 2:19
  923 · 22 3:15 962 · 23 8:19 1,569. No part above 1,700 MB: no cut.

**The acceptance criteria:**

| ID | Shown by |
| --- | --- |
| S55-01 | `S55-01` (the 8 topics in their order, their sections, the app's words, the links); `tests/help-topics.test.ts`; §12's list of changes |
| S55-02 | `S55-02` (each place; the Compare link, a bad link, a reload); `tests/help-figures.test.ts` (47 figures, no line through a card on 49 canvases); the click-throughs of §12 and §13 |
| S55-03 | `S55-03` (kinds, breakdown, links, BR-7 and BR-8's gaps, two baselines, the four "?", nothing written); `tests/example-story.test.ts`, `tests/example-seed.test.ts` |
| S55-04 | `S55-04`, `S50-04`, `S51-04`, `S52-04`, `S53-04` (nine changes; six projects; Learn: D's eight canvases; the portfolio) |
| S55-05 | the help test, `npm run typecheck`, the full run above; KB not opened, read, written or measured |

## 14. The approval (12 December 2026)

Łukasz approves D-T1 to D-T9 and the notes under D-100 and AD-46 as written (12 December 2026), and gives the command to
merge. It is still 12 December in Europe/Warsaw (21:02), so the portfolio's `asOf` («12 December 2026») stays as it is. The
merge into `dev` is a merge commit; the tag `slice-55` waits for Łukasz's review on `dev`.

## 15. Accepted and tagged (12 December 2026)

**Accepted:** Łukasz checked the manual review steps on `dev`'s preview and accepted slice 55 on 12 December 2026. The PR
[#159](https://github.com/LukaszWolski-DA/infomapper-app/pull/159) was merged into `dev` with the merge commit `5760021`
(its `check`, `migrations` and `smoke` passed; Vercel's preview of `dev` ready at 20:08 UTC). On his command the annotated
tag `slice-55` («Slice 55 – Help 4a: chapters E Requirements and I Baselines (8 topics, 65 active)», tag object `f383ec0`)
points to `5760021`.
