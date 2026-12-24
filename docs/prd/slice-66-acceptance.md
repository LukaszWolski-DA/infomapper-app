# Slice 66 – More model checks, and what is not finished yet: acceptance

Step 1 (reconnaissance), 24 December 2026, on `slice/66-model-checks` from `dev` at `4b8d724b`. No application code. This
document is the PRD (`docs/prd/slice-66-model-checks.md`) checked against the code, `docs/decisions.md` (D-31, D-56, D-75,
D-77, D-78, D-81, D-98, D-108, D-111, AD-53) and slice 63's acceptance doc. Łukasz answers before step 2.

**Fact** means read in the code or printed by a run. **Assumption** means not proven; each one says how step 2 settles it.
KB was not opened: its numbers here are the PRD's.

**How the new lines were counted:** a throwaway script outside the repository ran a first version of each rule over the seeds'
rows. Step 2's own code may differ in details; its tests then give the final lists.

## 0. The file

| File | SHA-256 (expected = found) | `cmp` |
| --- | --- | --- |
| `docs/prd/slice-66-model-checks.md` (from Łukasz's Downloads) | `43edef618b240166d7d5530f6f39fe07ed12d1fb36a22ef9322c30492fa305b6` | equal |

## 1. The findings that change the PRD

1. **The app already shows E1.** The project home's Model consistency has the group «Type conflicts» with the same rule
   (`modelConsistency`, `src/domain/source-changes/consistency.ts` l. 143–146). On the canvas the line is orange with a «!» chip,
   the row's dot is orange, the status bar counts `Type problems` (`status-bar.tsx` l. 61) and the mapping panel gives the reason.
   As the PRD stands, one conflict gives two lines on the home and two in a document's Model readiness (D-S1, D-S2).
2. **Nobody can cure E4 in the app.** Switching a mapping to Direct keeps the rule on purpose, so that switching back finds it
   (`chooseKind`, `mapping-panel.tsx` l. 201). For a direct mapping the rule's field is disabled, and an empty rule is refused
   for a transformation. Only deleting the mapping removes the text (D-S3).
3. **The app's own defaults create E5.** A new attribute may be empty, also when it becomes a primary key; a pasted key copies that
   setting (`attribute.ts` l. 131, 310); a new relationship is «exactly one» on its one side. So relating two new entities and
   pasting the key gives an E5 line at once (D-S4).
4. **Every way to make a dimension leaves Business key off** (`plainCopy`, `mappings.ts` l. 423–437). All 4 standard dimensions
   of the demo and all 4 of the example would be reported (D-S5).
5. **U2 cannot happen.** `attribute.data_type` is required, `string` by default, with a closed list (D-S6).
6. **U1's second half is already on the home:** Model consistency's «Attributes without an active source» (D-S7).
7. **A check line cannot open a mapping today.** `CheckRef` (`checks.ts`) knows an entity, an attribute, a relationship and a
   module's object. E1, E3 and E4 are about InfoMapper's mappings. This is a small addition in five places (D-T1).
8. **The bench does not exercise the new rules.** `modelOf` (`scripts/lib/checks-model.ts`) passes no source relationships, and in
   the synthetic model 2,850 of 3,000 mappings conflict by type. It must be extended before any bar means something (§ 10).
9. **The home's bar is missed today, before any change:** 59.9 ms against 50 ms on this sitting (§ 10, D-S10).

## 2. Q1 – The groups

**Facts.** `infoMapperGroups` gives 8 groups in order: `wrong` (High), `dup`, `calc`, `lost`, `norel`, `nokey`, `bk`, `names`.
`cubeChecks` gives 5: `feeds` and `unkval` (High), `facts`, `nounk`, `under`. `modelChecks` puts the High ones first and
InfoMapper's before the modules'. The 13 keep their order and lines; the new ones go between them.

**Proposed order.** High: `wrong`, **`keysrc`**, **`types`**, **`badrule`**, `feeds`, `unkval`, **`factkey`**. Normal: `dup`,
`calc`, `lost`, `norel`, `nokey`, **`optkey`**, **`dirrule`**, `bk`, `names`, `facts`, `nounk`, **`dimbk`**, `under`.

**E4 stands alone.** E3 is High and about a rule that is used; E4 is Normal and about one that is not.

| Group | A line opens | In the panels of | «!» on |
| --- | --- | --- | --- |
| E1 `types` | the mapping | the mapping, the attribute | the attribute's row |
| E2 `keysrc` | the attribute | the attribute | the attribute's row |
| E3 `badrule` | the mapping, or the calculated attribute | the same, and the mapping's attribute | the attribute's row |
| E4 `dirrule` | the mapping | the mapping, the attribute | the attribute's row |
| E5 `optkey` | the attribute | the attribute, the relationship | the attribute's row |
| E6 `factkey` | the key attribute | the attribute, the fact | the attribute's row |
| E6 `dimbk` | the dimension | the dimension | the dimension's card |

One line per mapping, not per input column. Source columns get no mark.

**Can a direct mapping keep a rule through every command?** Fact: `updateMapping` with `kind: "direct"` keeps it, and the SQL
allows it (`mapping_rule_ck`). `splitMapping` clears it. The model import brings no mappings. So E4 comes from the app's own
switch, not only from older data.

### Final words (for approval)

| Group | Title | Hint |
| --- | --- | --- |
| E2 | Keys loaded from the wrong table | The column belongs to another table's key, so the values do not match the entity they should point to. |
| E1 | Types that do not fit | The column's type does not fit the attribute's. Change the attribute's type or write a rule that converts. |
| E3 | Rules that cannot run | The rule's SQL has a mistake that every database refuses. |
| E6 | Dimension keys nobody feeds | A fact's key to a dimension needs a dimensional mapping or a calculation. |
| E5 | Optional keys against their relationship | «Can be empty» on the key and the minimum on the relationship say different things. |
| E4 | Direct mappings that keep a rule | A direct mapping copies the value; its rule is never used. |
| E6 | Dimensions without a business key | Nothing says which attribute recognises a row of the source again. |

| Case | Line: name | Line: detail |
| --- | --- | --- |
| E1 | `orders.item_code → Order Line.product_id` | Draft: varchar(30) into integer |
| E2 (a) | `Order.customer_id` | reads orders.shop_id, a foreign key to shops; Customer is loaded from customers |
| E2 (b) | `Customer.customer_id` | reads orders.cust_id, a foreign key and not a key of orders; Customer is also loaded from customers |
| E3, bare value | `orders.status → Order.is_open` (or the calculated attribute) | after CASE WHEN every WHEN needs a condition; «WHEN 0» has only a value |
| E3, `CASE(` | the same | «CASE(… AS …)» looks like CAST(… AS …) |
| E4 | `orders.status → Order.status` | direct, but it keeps the rule «{rule, first 80 characters}» |
| E5, may be empty | `Order.customer_id` | may be empty, but every Order has a Customer (places) |
| E5, may not be empty | `Order.customer_id` | may not be empty, but an Order can be without a Customer (places) |
| E6, fact key | `Fact Sales.ship_date_key` | the key to Dim Date (Ship date) has no dimensional mapping and is not calculated |
| E6, dimension | `Dim Product` | no attribute is marked as a business key |

`CHECK_TEXTS`' sentence listing what is checked, `cubeChecks`' topic and both «all well» texts get the new subjects.

## 3. Q2 – E2's data

**Facts.** `WorkspaceModel` has `sourceRelationships` and `sourceRelationshipColumns` on the canvas page (`ModulesProvider` builds
the index from it), and a baseline's content holds both, so the agent has them live and for a baseline. `CheckModel`'s type leaves
them out and must be widened. A foreign key is `source_table_id` → `to_source_table_id` with pairs of columns; `missing_since`
marks one that left the source.

**Proposed rule (D-T2):**

- **A table loads P** when a live mapping of any status of any attribute of P reads one of its columns that is not retired.
- **A mapping's status does not matter,** as in the business key check (D-108).
- **Composite keys** are read column by column, by their pairs.
- **Several foreign keys on one column:** reported only when none of them leads to a table that loads P.
- **A chain of foreign keys** (the column → T1's key, itself a foreign key → T2) counts as leading to T2, with a guard
  against a circle. The value is still P's key.
- **Left out:** retired input columns, and foreign keys with `missing_since`.

**The demo and the example:** 0 lines. Each has 2 declared foreign keys.

**Assumption:** KB's one E2 line stays with this rule. The chain and the retired columns could only remove lines, not add any.

## 4. Q3 – E5

**Facts.** `relationship.from_min` and `to_min` are 0 or 1. The one side's minimum is the one at its own end: `from_min` when the
from end is the one side (`oneAndMany`). A copy has no link to «its» relationship: it knows its original only.

**Proposed rule (D-T3).** For a live copy that is a foreign key, walk its chain of originals; the first entity on it that is the
one side of a relationship to the copy's entity gives the relationship. With **several relationships between the same two entities**
(a billing and a delivery address) the model does not say which key carries which; the copy is reported only when all their minimums
agree. A foreign key matched by name only is not a copy and is not reported.

**The seeds.** The example: 0. The demo: 4 (`Sales Order.customer_id`, `Order Line.order_id`, `Order Line.product_id`,
`Customer Address.customer_id`), all «may be empty» against a minimum of 1. The plain e2e seed: 0; its 5 keys are no copies.

## 5. Q4 – E6 against `factHints`

**Facts.** `factHints` (`src/modules/infocube/domain/keys.ts`) already says «{Dim} is related, but no key carries it.» and
«{a} is a foreign key but carries no dimension.».

**Rule.** `factkey` reads `index.factKeys(factId)` and reports only a key that **does** carry a dimension and has no feed. A key
that carries none stays the hint's. So one cause never gives two lines.

**Aggregates and keys to a junk dimension** follow the same rule: the example feeds all of them, 0 lines. In the demo 1 line,
`Fact Sales.ship_date_key`.

**While InfoCube is off** `cubeChecks` does not run, so neither group shows.

## 6. Q5 – U1 to U7

| Kind | Finding | Rule proposed | Title | Line's detail |
| --- | --- | --- | --- | --- |
| U1 | overlaps Model consistency | a logical attribute with no live mapping that is not calculated (D-S7) | No source | neither mapped nor calculated |
| U2 | impossible | dropped (D-S6) | – | – |
| U3 | – | `definition_text` without words, for entities of both levels and logical attributes; as Model readiness decides it | No definition | no definition |
| U4 | – | a logical entity without a primary key attribute | No primary key | no attribute is a primary key |
| U5 | the default, finding 3 | a logical primary key that may be empty, copies included | A primary key that may be empty | a primary key cannot be empty: turn «Can be empty» off |
| U6 | «keys» is not defined | stereotype code `dictionary` (fixed, a renamed one too), every attribute a primary key, a foreign key or a copy (D-S8) | A dictionary with only an id | only {names}: no name or description to show |
| U7 | – | `additivity` is `semi` and `semi_note` is empty; InfoCube's own kind | «Not additive across» is empty | semi-additive, but not across what |

**The section's words.** Title: «Not finished yet», with its count. Sentence: «What the model still lacks. Normal while you are
working on it: nothing here marks a card or counts as a model check.» Empty: «Nothing is unfinished.»

**Sharing with Model readiness.** `wordsIn` (`parts.ts` of InfoDocumenter) is the «no definition» rule; it moves to
`src/domain/model/plain-text.ts` and both read it. `fedRule` stays: it asks another question (a dimensional attribute without a
feed, and one of its inputs), which this list does not.

**Counts today:**

| Kind | Plain e2e seed | Demo | Example |
| --- | --- | --- | --- |
| U1 | 21 | 24 | 0 |
| U3 | 37 (3 entities) | 29 (4 entities) | 0 |
| U4, U5, U6, U7 | 0 | 0 | 0 |

## 7. Q6 – InfoDocumenter

**Facts.** `readinessResults` (`readiness.ts`) lists every group of `modelChecks` with lines in the document's scope, titles in
English. It has its own check «type problems» with E1's function. A document from a baseline is built at each opening from the
baseline's content with today's rules, so an old sign-off document also gets new lines. Slice 63 did the same.

**What changes:**

- **The demo's three documents** have no Model readiness section, so nothing changes in them. A section somebody adds would show
  E1 (2 mappings), E5 (4) and E6 (1 key, 4 dimensions) as the seed stands; after § 8's corrections E1's 2 and E6's 2.
- **The example's sign-off package** has the section with every check ticked: E1 (2 mappings) and E6 (4 dimensions); after § 8's
  corrections only E1's. It is made from a baseline, and both baselines hold the two Drafts (written before the sign-off). The
  example's other two documents have no such section.
- **Without D-S2 (a),** E1's lines are printed twice in the sign-off package.
- `tests/document-markdown-bytes.test.ts` may need new hashes, with the reason in the same commit, as its rule says.

**Wanted?** Yes for E2 to E6: a sign-off package should show errors. «Not finished yet» does not go into documents.

## 8. Q7 – The example and the demo

| Seed | New line | Proposal |
| --- | --- | --- |
| Example | E1: `STATION_STATUS.LAT` and `.LON → Station.geo_point` | keep: deliberate since slice 52, topic «The type check» |
| Example | E6: Dim Bike, Dim Customer, Dim Station, Dim Date | correct the seed: Business key on `serial_number`, `customer_number`, `station_code`, `calendar_date` |
| Plain e2e seed, demo | E1: `web_users.email → Customer.email`, `order_line.item_code → Order Line.product_id` | keep: earlier specs use both |
| Demo | E5: the 4 keys of § 4 | correct the seed: «Can be empty» off |
| Demo | E6: `Fact Sales.ship_date_key` | keep: the demo's one unfed key |
| Demo | E6: Dim Category, Dim Customer, Dim Date, Dim Product | correct three; keep Dim Product, so the group has a line for S66-03 |

E2, E3 and E4 give no line anywhere. S66-02 makes its own test data.

**«Not finished yet» follows the same rule.** The example has none, so its help topic would open an empty list (D-S9).

**The rest that moves with it:** `tests/example-seed.test.ts` (the exact list of deliberate gaps), the demo's counts in
`tests/model-checks.test.ts`, the committed `example-db.json`, and in `topics.ts`: «Show on canvas and model checks» (its rules,
its walk through Learn: G's project home, which shows Station), «The type check» (l. 1594 and 1612 name Model consistency).
Its canvas «Topic: Unknown member» does not show Station, so «Two, on purpose» stays true.

## 9. Q8 – The agent

**Facts.** The answers are strict (`AGENT_ANSWERS`), so the field must be declared. An answer over 200 KB is refused whole
(`sized`). A line's `element_ids` are the opened object's, the marks' and the entities' ids; for a mapping its own id comes first.

**Proposed shape (D-T5).** `groups` and `checks` stay as they are. Added:

```
not_finished: {
  kinds: [{ kind, title, module?, count }],
  items: [{ kind, name, message, element_ids }]
}
```

- **Without a filter:** errors and unfinished items, as AC-4 asks.
- **New input `not_finished`:** `"all"` or one kind's id. Then `groups` and `checks` are empty and only those items come.
- **With `group` or `severity`:** `kinds` with their counts, `items` empty.
- **Hint of a refused answer:** «Ask for one group, one severity or one kind of not_finished.»
- **Description, added:** «not_finished lists what the model still lacks (no source, no definition, no key …). This is normal in
  a model in progress and is not an error.»

**Risk (fact).** A large unfinished model whose answer fits today can pass 200 KB with the new items and be refused without a
filter. The hint then says what to ask for. KB's 45 items are far below the limit (an assumption from the PRD's count).

## 10. Q9 – Speed

**Today's figures** (this laptop, 24 December 2026, each bench alone, medians, no change in the code):

| Figure | Synthetic | Synthetic with rules and BK links | Performance test | Bar today |
| --- | --- | --- | --- | --- |
| Marks and counts (a canvas), Node | 68.4 ms | 106.2 ms | 2.3 ms | – |
| The home, all lines, Node | **59.9 ms** | **98.0 ms** | 2.2 ms | 50 ms: **missed**; slice 63's total 100 ms: missed in its own comparison (111.8 ms) |
| The home, with the rules against without | – | **+60.9 ms** | – | +40 ms: **missed** |
| BK and naming groups | – | 23.9 ms | – | 30 ms: met |
| Marks and counts, Chromium | 29.9 ms | – | – | reference 25 ms, above |

The code is `dev`'s, unchanged since slice 63 met these bars, so the difference is the laptop's state (slice 63 saw 47 to 56 ms
for the plain home). A fixed bar in milliseconds does not separate a slower rule from a slower day.

**What the new rules cost** (the throwaway version on the synthetic model, the search only, without building lines): E1 4.1 ms, E2
2.9 ms (with 2,000 made-up foreign keys), E3 0.2 ms, E5 2.5 ms, E6 0.6 ms: about 10 ms. The unfinished list: 4.0 ms.

**The synthetic model must change first (D-T6):** types that fit except for 5 % of the mappings, 2,000 source foreign keys, rules on a
fifth of the mappings, definitions on 95 %. Today's figures are then measured again on it with `dev`'s rules, as the «before».

**Bars proposed (D-S10),** each the difference between with and without the new rules in one interleaved sitting:

| Bar | Limit |
| --- | --- |
| Canvas: marks and counts with the new groups | **+20 ms** in Node; Chromium's figure reported |
| Home: the new groups and the unfinished list, lines included | **+30 ms** in Node |
| Performance test: the home in total | **15 ms** |

## 11. Q10 – What else the PRD misses or underrates

- **`ProjectChecks` has one level of folds.** The new section is a shut fold holding folds (`CheckFold`), and «Show all»
  (`projectChecksAction`, `src/app/_actions/checks.ts`) needs to know which of the two lists it is asked for.
- **The home's scope** is entities with a card on the project's canvases, so the unfinished list leaves the rest out there and the
  agent gives the whole model. AC-5 says so already.
- **`namingBrokenCount`** (the conventions tab) runs all of `modelChecks` for one number and will pay for the new groups too.
  Step 2 reads the naming group alone there if that is a small change.
- **InfoCube's mapping rules.** E3 and E4 cover InfoMapper's mappings and calculations only, as the PRD says. Dimensional mappings
  keep a rule after a switch in the same way (idea, § 15).
- **S66-01's «a count in the status bar»** is Model checks' count; `Type problems` beside it stays, being a canvas statistic.

**No migration, no table, no format:** confirmed. Nothing here needs one, D-S3's button included.

### Earlier specs each step touches

| Step | Specs and tests |
| --- | --- |
| 2 | `checks.test.ts`, `checks-naming.test.ts`, `consistency` tests, `tests/model-checks.test.ts`, `tests/example-seed.test.ts`, `tests/example-story.test.ts`, `tests/agent-read.test.ts`, `tests/agent-mcp.test.ts`, `tests/lib/agent-calls.ts` with the contract tests, `tests/infocube-unknown-member.test.ts`, `tests/document-sections-26.test.ts`, `tests/document-concept-definition.test.ts`, `tests/document-markdown-bytes.test.ts`; e2e whose page shows checks or type conflicts: `slice-07b/S7B-13`, `S7B-14`, `S7B-15`, `slice-20` (all), `slice-22/S22-05`, `S22-06`, `slice-26/S26-04`, `slice-43`, `slice-49/S49-04`, `slice-52/S52-04`, `slice-63/S63-02`, `S63-04`, `slice-65` |
| 3 | `slice-20` and its helpers, `slice-38/S38-03`, `slice-47/S47-04`, `slice-07c/S7C-02`, `S7C-06`, `slice-63/S63-02`; with D-S3 (a) also the mapping panel's specs of `slice-01b`, `slice-13` and `slice-46` |
| 4 | `tests/help.test.ts`, `tests/help-topics.test.ts` (l. 146 expects «Type conflicts»), `tests/help-figures.test.ts`, `slice-48` to `slice-59`'s specs of the changed topics |

Which of the e2e specs really change is an assumption until step 2's CI run; CLAUDE.md's rule holds: if more change than this list,
the step stops and reports.

## 12. Risks

| Risk | How it is held |
| --- | --- |
| KB's numbers differ from AC-5 | D-S4 can take E5 from 1 to 0, D-S7 can lower U1's 3, D-S8 decides U6's 3. Each is a difference explained here in advance |
| More «!» on every page of the e2e seed (E1's 2 lines, High) | the two seed mappings are kept and the specs that count marks are listed above |
| E2 reports a correct key through an unusual source design | the foreign key chain and the «any of them» rule; step 2 tests both |
| E3's patterns misread a rule in words | a small reader of the SQL text that skips strings and comments and follows nested CASE; a test with rules in words |
| Dropping «Type conflicts» from Model consistency loses a line | a project that shows only the source table, not the entity, no longer lists the conflict; the entity's project does |

## 13. D-S questions (business; Łukasz decides)

**D-S1 – E1 and the home's «Type conflicts».**
- **(a) Recommended:** E1 replaces the group «Type conflicts» in Model consistency. One conflict, one line, and the agent sees it.
  Always High, also for a Draft (today only High when one is approved). Retired columns stay unchecked, as today.
- (b) Both stay: every conflict is on the home twice.
- (c) No E1 in the app, only in the agent's answer. Least work, but AC-1 and S66-01 change.

**D-S2 – E1 in documents.** Model readiness has its own «type problems».
- **(a) Recommended:** when that check is ticked, E1 is left out of the model checks beneath it. The other new groups appear.
- (b) Both are printed.

**D-S3 – A way to cure E4.**
- **(a) Recommended:** a direct mapping that keeps a rule gets «Remove the rule» under the disabled field in its panel: one undo step.
  Its approval stays, because the rule was not used; that is an exception to D-51's first rule, since today any change of a rule sends
  an approved mapping back to review (`afterContentChange`). Switching to Direct keeps the rule as today.
- (b) Switching to Direct clears the rule. Then switching back finds an empty field, and older mappings still need (a).
- (c) No E4 in this slice.

**D-S4 – E5 when the original key itself may be empty.** Then the copy is optional only because it took the setting along, and U5
already lists the original.
- **(a) Recommended:** no E5 line until the original is corrected; one cause, one line. KB's 1 may become 0.
- (b) Report it anyway, as the PRD says. A new model gets a line for almost every relationship.

**D-S5 – Dimensions without a business key.**
- **(a) Recommended:** as the PRD says. A dimension made with «Create dimension from this…» has the line until somebody marks its
  key. The seeds are corrected (§ 8).
- (b) Not reported when an attribute is fed by a business key of the logical model. Quieter, but KB's 1 may become 0 and the
  dimension's own flag stays off.

**D-S6 – U2 «No data type».**
- **(a) Recommended:** drop it: the app always has a type. Six kinds remain.
- (b) Keep a kind that is always 0.

**D-S7 – U1 and «Attributes without an active source».**
- **(a) Recommended:** U1 lists only attributes that never had a source; columns that left stay in Model consistency, where the
  re-import's decisions are. The agent then does not see that case. KB's 3 may be lower.
- (b) U1 takes both and the group leaves Model consistency. The agent sees all, but a lost source hides in a shut section.
- (c) Both list it: the home has it twice.

**D-S8 – U6: does a business key count as «only an id»?**
- **(a) Recommended:** no. Primary keys, foreign keys and copies are ids; a dictionary with an id and a code is not reported.
- (b) Yes: a dictionary with an id and a business key code, but no name, is reported too. This finds more.
- KB's 3 was counted by the script. I do not know which rule it uses; please have Claude compare.

**D-S9 – Does the example get an unfinished thing?**
- **(a) Recommended:** one: a logical attribute that no topic shows loses its definition, named in the help topic, so its walk has a
  line to open.
- (b) None: the topic describes the section, and the example says «Nothing is unfinished.»

**D-S10 – The bars.**
- **(a) Recommended:** § 10's three bars, measured as differences in one sitting. The old fixed bars (50, 100 and +40 ms) become
  reference figures, because the unchanged code misses them today.
- (b) Keep the old bars too. Step 2 then stops at once on this laptop.

## 14. D-T proposals (technical; quoted at the closing)

- **D-T1 A check may open a mapping:** `CheckRef` gets `{ t: "map", id }`, with its address (`arrivalQuery`, `?map=`, which the canvas
  page has), its target (`checkTarget`), its key in `ChecksBox` and `openOf`, and the box in the mapping panel. Marks stay on
  entities and attributes.
- **D-T2 E2's rule** as in § 3; the foreign key index and the tables that load an entity are built once per run, one pass each.
- **D-T3 E5's rule** as in § 4.
- **D-T4 The unfinished list** is `unfinished(input, modules)` in `src/domain/model/unfinished.ts`, with InfoCube's U7 through an
  optional part of `src/compose/checks.ts` (`cubeUnfinished`). Only the home and the agent call it; a test shows that
  `pageCheckIndex` does not.
- **D-T5 The agent's field** as in § 9.
- **D-T6 The bench's synthetic model** as in § 10, with the source relationships passed on by `modelOf`.
- **D-T7 One rule for a type conflict:** a pure function gives a mapping's conflict (retired inputs left out, a historical mapping
  skipped), used by E1 and, for the affected requirements, still by `modelConsistency`.
- **D-T8 E3's reader** is its own file, `src/domain/model/rule-text.ts`: strings, comments and nested CASE; two findings only.

## 15. Ideas (for `docs/ideas.md` at the closing, not built)

- «Can be empty» off when an attribute becomes a primary key: it would remove most of U5 and E5 at the source.
- «Create dimension from this…» keeps the business key mark of the attributes it copies.
- E3 and E4 for InfoCube's dimensional mappings.

## 16. The plan for steps 2 to 4

- **Step 2, the domain:** D-T1's reference; the seven groups; the unfinished list; D-S1's change in `modelConsistency`; D-S2's in Model
  readiness; the agent's field; the seeds' corrections (§ 8) and the rebuilt example; unit tests with a reported and a not
  reported case per rule; the test that the 13 groups' lines are unchanged on the demo and the example (taken from `dev` before the
  seeds change); the bench on its new model, before and after. Draft PR. Full run.
- **Step 3, the screens:** the home's section; the box in the mapping panel; D-S3's button and its command path; S66-01 to S66-05.
  Full run.
- **Step 4, help, example, closing:** the topics and a «?» on «Not finished yet»; the example's gap (D-S9); the line in `CLAUDE.md`;
  the portfolio; `ui:check`; the docs with D-112 and the notes under D-75, D-77, D-111 and, new against the PRD, **D-56** (its
  consistency group leaves with D-S1 a) and **D-81** (D-S2). Full run.

The home shows the new groups from step 2 on, because it draws every group it gets. Step 3 adds the parts that need new screens.

## 17. Outside this slice

The PRD's «Not in this slice» stands. No defect in shared infrastructure was found. The missed bars of § 10 are the only thing seen
in passing.

## 18. Łukasz's answers to step 1 (24 December 2026)

- **D-S1 to D-S10:** (a) in every one. **D-T1 to D-T8:** accepted.
- **Titles, hints and line texts:** accepted, with these changes:

| Text | New wording |
| --- | --- |
| E3, hint | The rule's SQL has a mistake. Correct it before anyone builds from it. (Not every database refuses a bare `WHEN 0`: MySQL accepts it.) |
| E4, hint | A direct mapping copies the value, so its rule is never used. Remove the rule, or switch the mapping to Transformation. |
| E6, fact keys, title | Fact keys without a mapping |
| E6, dimensions, hint | Mark the attribute that identifies a row in the source. |
| U5, title | Primary keys that may be empty |
| U6, title | Dictionaries with only an id |

- **AC-5's numbers for KB change** (counted on Łukasz's export, counts only). New errors, 3: E2 1, E4 1, dimension without a
  business key 1; E1, E3, E5 and fact keys 0. Unfinished, 51: U1 3, U3 14, U4 0, U5 18, U6 3, U7 13. The PRD's 8 for U3 left out
  facts and dimensions without a definition.
- **Speed.** The check files and the bench are identical in the tag `slice-63` and in `dev`, so the missed old bars are not a slower
  rule. That the laptop's state is the cause is an assumption. D-S10's bars hold, measured with and without the new rules in turns
  in one sitting.

## 19. Step 2, stopped at the bars (24 December 2026)

**Two of D-S10's three bars are missed**, so step 2 stopped before its tests, its pull request and its full run.
`npx tsx scripts/bench-checks-against.ts --browser`: tag `slice-65` against this branch, 25 rounds in turns, medians, on D-T6's
synthetic model with naming rules:

| Figure | Before | Now | Difference | Bar |
| --- | --- | --- | --- | --- |
| Canvas, marks and counts, Node | 75.2 ms | 115.8 ms | +40.6 ms | +20 ms: **missed** |
| The home, every line, Node | 77.7 ms | 130.8 ms | +53.1 ms | +30 ms: **missed** |
| Performance test, the home | 1.1 ms | 4.7 ms | – | 15 ms in total: met |
| Canvas, marks and counts, Chromium | 67.1 ms | 118.8 ms | +51.7 ms | reported |

**The split is only rough.** Leaving one part out at a time gave, for the canvas, E2 27 ms, E1, E3 and E4 together 27 ms and E5
22 ms; but a part the canvas never runs showed 10 ms, so each figure can be wrong by about that much. A longer repeat drifted
(the whole at 196 to 244 ms), gave the same order, and was stopped. The three parts cost about the same; none stands out.

**Step 1's estimate** (about 10 ms) was too low. It came from a throwaway version on the older synthetic model.

**The 13 earlier groups** give the same lines on the plain seed, the demo and the example, with and without the naming preset,
before and after the seeds' corrections.

### Łukasz's answer to the missed bars (24 December 2026)

- **The bars stay.** The new rules are made cheaper in one round and measured again against the same bars.
- **Accepted deviations:** E2 (a) reports a copied key only when every column its mapping reads leads to the wrong table; the demo's
  business keys are added from slice 20's demo step on (`addStarBusinessKeys`), so the specs of slices 15 to 19 keep their data;
  `scripts/bench-checks-against.ts` compares two versions in turns.

## 20. Step 2, the rules made cheaper (24 December 2026)

**Order kept:** the work committed, then the unit tests and the reference of every line, then typecheck, lint and `npm test`, then the
profile, and only then the change. The reference is `tests/lib/fixtures/check-lines-66.json`: every line of every group and
unfinished kind on the three seeds, and per group the count and SHA-256 of the synthetic model's 27,315 lines.

**The profile** (V8's sampling profiler, 60 runs, the bundle the bench uses; milliseconds per run):

| Part | Before | After |
| --- | --- | --- |
| E1, E3 and E4 (one function) | 16.8 | in the shared pass |
| E2 | 11.7 | in the shared pass |
| E5 | 6.6 | in the shared pass |
| Business keys (slice 63) | 5.4 | in the shared pass |
| InfoMapper's groups together, canvas | 87.1 | 62.7 |
| Canvas, everything | 116.2 | 90.9 |
| «Not finished yet» in the home | 12.6 | 4.9 |
| Home, everything | 156.2 | 117.0 |

No rule stood out. The cause was that each one walked all attributes again and looked up the same mappings and columns.

**What was changed, and what it gained:**

- **One pass** over the attributes looks up each attribute's mappings and inputs once, for E1 to E5 and slice 63's business keys. It
  replaces about 40 ms of separate walks with about 16 ms, together with the next two points; they were not timed apart.
- **One relationship index** by entity serves «Keys copied without a relationship» and E5; it replaces keys made of two ids.
- **E2** reads its tables from the pass and decides only for copies whose columns have declared foreign keys.
- **Types:** one verdict per pair of types. The words are made only for a conflict (5.2 to 0.5 ms).
- **Rules:** a text is read apart only when it can hold one of the two mistakes (5.1 to 0.3 ms).
- **«Not finished yet»:** asks whether a definition has a word instead of splitting it into words (12.6 to 4.9 ms).

**The lines equal the reference exactly**, and the unit tests passed unchanged.

**The bench** (`scripts/bench-checks-against.ts --browser`, against `slice-65`, 25 rounds in turns, medians, nothing else running). The
first run drifted: the earlier version's own home took 84.7 ms, against 77.7 and 70.6 ms in the other two sittings. So it was
repeated once after a pause:

| Figure | Step 2's first version | Run 1 | Run 2 | Bar |
| --- | --- | --- | --- | --- |
| Canvas, marks and counts, Node | 75.2 → 115.8 (+40.6) | 73.1 → 89.3 (+16.2) | 73.2 → 90.0 (**+16.8**) | +20: met in both |
| The home, every line, Node | 77.7 → 130.8 (+53.1) | 84.7 → 122.1 (+37.4) | 70.6 → 93.4 (**+22.8**) | +30: **missed in run 1**, met in run 2 |
| Performance test, the home | 4.7 | 5.0 | **4.2** | 15 in total: met in both |
| Canvas, Chromium | 67.1 → 118.8 (+51.7) | 67.6 → 76.1 (+8.5) | 69.2 → 82.8 (+13.6) | reported |

**Further changes in step 2:**

- Model consistency's empty text no longer says that types agree: «Mappings and sources agree. Nothing to look at.» Its type
  conflicts are a model check now.
- `scripts/bench-checks.ts` reports its old bars as references.
- Two byte guards changed because the demo changed: the generated documents and the model export. With the old seeds the export
  and the demo's three documents hash as before; every changed line was read. `tests/model-export-bytes.test.ts` and
  `docs/formats/model-v1.example.yaml` were not in section 11's list; both change through the seeds alone.
- E2e specs changed: `S7B-13`, `S20-01` to `S20-06`, `S52-04`, `S63-02`, all in section 11's list.

### Łukasz's answer (24 December 2026)

- **Accepted:** Model consistency's empty text «Mappings and sources agree. Nothing to look at.»; the changed checksums of the
  generated documents and of the model export, and the export's example file, since the old demo data gives the old output.
- **Speed:** the canvas bar is met. **The home's bar is met only provisionally** (one sitting above, one below). No further
  optimising. Step 4 measures once more before the closing, with nothing else running, and reports the median of the three
  sittings; above +30 ms it stops there and reports options.

### Step 2's full runs in CI (24 December 2026, pull request 196)

| Run | Commit | Result |
| --- | --- | --- |
| 51539524802 | `e20bc140` | 1,335 passed, 2 failed, 17 skipped |
| **51543013215** | **`0751d77c`** | **1,337 passed, none failed, 17 skipped**, 17 min 13 s; heap peak 1,594 MB (part 1); CI and Schema green |

- **The two failures were wrong expectations**, both in specs of section 11's list: `S20-01` had «Approved feeds broken by the logical
  model» before «Types that do not fit» (InfoMapper's groups come first within High), and `S22-05` expected Dim Product without a mark
  (it has «Dimensions without a business key» now).
- **CI also stopped on step 2's own reference test** (42.6 s, limit 30 s): the synthetic model's builder searched all attributes again for
  each of its 3,000 copies. With an index it takes under 0.1 s and gives the same hashes. It is bench and test code only.
- **E2e specs changed in step 2:** `S7B-13`, `S20-01` to `S20-06`, `S22-05`, `S52-04`, `S63-02`. All are in section 11's list; no other failed.

## 21. Step 3, the screens (24 December 2026)

**Step 2 accepted**, with one correction. **Dictionaries with only an id:** a dictionary is reported when every attribute is a
primary key, a foreign key or a copy; a business key counts as something to show only when it is none of those three. The first
version skipped a dictionary whose only attribute is both the primary key and the business key. Two unit tests were added. The
lines of the three seeds do not change.

**KB, counts only** (the branch's checks on Łukasz's export, run outside the repository): 3 new errors, as expected; 50
unfinished things, 51 with this correction.

**What was built:**

- **The home's «Not finished yet»**, after Model checks: one line with its count, shut at first. Opened: its sentence and its kinds
  with their counts, 20 lines per kind, «Show all {n}» and «Show the first 20». A line opens its element. With nothing to list:
  «Nothing is unfinished.» It is no model check: no severity, no mark, no part in any count of model checks. Every role sees it.
  - The kinds are open once the section is open, as the PRD says («opened, its kinds with their counts and lines»); each can be
    shut. What is open is kept for the browser session, as for the groups of Model checks.
- **The checks box in the mapping panel**, first under its kind line, as in the other panels. A line about a mapping opens the mapping,
  from the home and from the attribute's panel.
- **«Remove the rule»** under the disabled rule of a direct mapping that keeps one: the command `removeUnusedRule`, one undo step
  («Remove unused rule»). The status and the approval stay. Only for those who may edit, not in an archived workspace.
  - Under four-eyes the person who removes the rule of a mapping that is not approved yet counts as its last editor, as after any
    change of a rule, so somebody else approves it. This is the existing rule (`lastContentEditor`), left as it is.
- **Specs:** `S66-01` to `S66-05`; `S66-rule` (the button, the roles, the archive) and `S66-look` (the pictures) beside them.

**Shared code:** «Show all» of a group and of a kind is one hook (`all-lines.ts`); the two read actions share how the project's canvases
are read. Model checks behave as before.

**Checks.** `npm test` 3,554 passed, 33 skipped; typecheck and lint pass. **The full run 51549512069** on `2cd030af`: **1,348 passed, none
failed, 17 skipped**, 17 min 16 s, heap peak 1,663 MB (part 27); CI and Schema green. No earlier spec changed in step 3: the lists of
section 11 for this step needed no edit, since the new section and the box have test ids of their own.

A single-file check of the new specs came first (51548661236): 11 of 12 passed. `S66-02` clicked a mapping line that runs under a
card; it opens the mapping from the attribute's list instead.

**The pictures** (demo data, made by `S66-look`) are in that run's artifact `part-27` and in its HTML report (artifact `report`), 14 days.

## 22. Step 4, the closing (24 December 2026)

Łukasz accepted step 3 with one change, and four-eyes stays as it is.

**The change.** The kinds inside «Not finished yet» are shut at first too, each with its title and count, as the Normal groups of
Model checks are. What a person opens is kept for the browser session. `S66-04`, `S66-05` and the picture of the open section follow.

**Speed, the third sitting** (alone on the laptop, against `slice-65`; the bars are section 18's):

| What the new rules add | Sitting 1 | Sitting 2 | Sitting 3 | Median | Bar |
| --- | --- | --- | --- | --- | --- |
| A canvas's marks and counts | +16.2 ms | +16.8 ms | +4.1 ms | +16.2 ms | +20 ms, met |
| The project home | +37.4 ms | +22.8 ms | +19.5 ms | +22.8 ms | +30 ms, met |
| Performance test's home, in total | 5.0 ms | 4.2 ms | 4.7 ms | 4.7 ms | 15 ms, met |
| The canvas in Chromium | +8.5 ms | +13.6 ms | +1.6 ms | +8.5 ms | reported only |

**Help.**
- A new guide, «Not finished yet» (`a_unfinished`), after «Show on canvas and model checks», with a "?" beside the section's title.
  The help has 99 topics.
- The example has one unfinished thing on purpose (D-S9): Weather.wind_speed_kmh has no definition. The guide opens the project home of
  Learn: C, whose section lists exactly that line, and names it. A test holds that it is the only one.
- Changed where the app changed: Show on canvas and model checks (which checks are High and Normal; Learn: G's home now has two groups),
  The type check (no longer Model consistency), Direct copy («Remove the rule»), Transformation, Keys and foreign key copies, Create a
  dimension, Dimensional mappings, Connecting Claude Desktop. Naming rules needed no new sentence, only its link's words.

**The docs.** `docs/decisions.md`: D-112 with D-T1 to D-T10, and notes under D-51, D-56, D-75, D-77, D-81 and D-111. D-51's note is not in
the plan: «Remove the rule» keeps an approval, which D-51's first sentence would clear, so it is said there too. `CLAUDE.md`: checks go
with development, the slice's paragraph, the rules for a later check, the bench. The portfolio: two lines under InfoMapper and the date.
`docs/ideas.md`: «Left by slice 66». `docs/formats/model-v1.example.yaml` is one line shorter (the removed definition).

**Did this slice change the checks?** (the new rule, answered for itself) Yes: it adds seven groups and moves one from Model consistency.

**ui:check** (run alone; `--only project-home,canvas-mapping`, at 1280, 1440 and 1920 px in light and dark and at 390 px in light), report
`.data/ui-check/slice-66-20261224-1033/`. Two new screens: `project-home-unfinished` (the section and one kind open) and
`canvas-mapping-rule` (the checks box and «Remove the rule»). No overlap, spill, cut text, control past the edge or text under 12 px on
them. What it does report was there before: the hidden tile's eye on the tile's link, and small targets with room around them (the
project home's labels, the mapping panel's trace link).

**Checks.** typecheck and lint pass; `npm test` 3,554 passed, 33 skipped. A first `npm test` had two failures: a test that counts the help's
places (fixed), and the layer rules' first test, which starts ESLint and ran out of its 60 s beside the other files; it passed alone and in
the second whole run.

**The full run [51562923451](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/51562923451)** on `efe2a8d0`: **1,349 passed,
none failed, 17 skipped**, 14 min 41 s; CI and Schema green on the same commit. The highest heap peak is 1,723 MB (part 12). The run before
it (51558350178, on `7459b4cc`) had two failures, both lists in earlier help specs that did not know the new guide: `S48-01` (the "?"
labels) and `S61-05` (chapter A's order). Only these two specs changed between the runs.

### Łukasz's review on dev, after the merge

1. Open a project's home in KB.
2. Read the groups under «Model checks»: the new ones are marked High or Normal like the others.
3. Click a line of a new High group: the mapping or the attribute opens on its canvas.
4. Read «Model checks» at the top of the panel on the right: it says the same.
5. Correct one mistake, for example the type or the rule.
6. See that the "!" on that row is gone.
7. Go back to the project's home: the line is gone there too.
8. Find «Not finished yet» under «Model checks»: it is shut and shows its count.
9. Open it: every kind is shut and shows its count.
10. Open one kind.
11. Click a line: its object opens, without a "!" for this.
12. Go back to the home: what you opened is still open.
13. Click the "?" beside «Not finished yet», then «See example»: the guide opens.
14. Click «Open in example»: «Not finished yet» there has one line, Weather.wind_speed_kmh.
15. Open a direct mapping that still shows a greyed-out rule, if there is one: «Remove the rule» stands under it.
16. Click it: the rule is gone and the status is the same.
17. Click Undo: the rule is back.

## 23. Merge, acceptance on dev and the tag (24 December 2026)

- **The approval.** Łukasz approved D-112, its six notes and D-T1 to D-T10 as quoted.
- **The merge.** PR [#196](https://github.com/LukaszWolski-DA/infomapper-app/pull/196) was merged into `dev` as `e738fef0`. After the
  full run on `efe2a8d0` only documents had changed. CI, Schema and the Vercel deployment of the merge commit passed.
- **Acceptance.** Łukasz checked slice 66 on `dev` on 24 December 2026, 11:53: it works. The annotated tag `slice-66` is on the merge
  commit.
- **Later.** What the slice left out is in `docs/ideas.md`, «Left by slice 66». There is no migration to run.
