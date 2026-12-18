# Slice 63 – Naming rules, the business key check and Ctrl+click: acceptance

Step 1 (reconnaissance), 17 December 2026, on `slice/63-naming-rules` from `dev` at `4aa4291` (the tag `slice-62` is in
it). No application code. This document is the PRD (`docs/prd/slice-63-naming-rules.md`) checked against the code,
`docs/decisions.md` (D-15, D-16, D-19, D-57, D-68, D-75, D-78, D-79, D-97, D-106, D-107, AD-18, AD-28, AD-33, AD-49,
AD-50), slice 20's and slice 62's acceptance docs and the prototype iteration 20. Łukasz answers before step 2.

## 0. The files

| File | SHA-256 (expected = found) | `cmp` |
| --- | --- | --- |
| `docs/prd/slice-63-naming-rules.md` (from `Downloads/slice-63-naming-rules.md`) | `59ff6efdf7dcd26f567d28f2656d76fd0b4ffd67d9cc82f42585fd79d0d40b32` | equal |
| `docs/prototype/infomapper-prototype-with-sources.html` (from `Downloads/infomapper-infocatalog-prototype.html`, iteration 20) | `78df8d19ef6765dfebb9231f3122f40d09c2f9e8c3442217bd35d04e6c8768d7` | equal |

The prototype's change against the one in `dev` is 152 lines added and 11 removed: the CSS of the box and the lines
(`.nr-*`), Ctrl+click in `pick`, the naming rules (`NR`, about 125 lines: styles, `fits`, `styled`, `judge`, `lines`,
`fix`, the preset, the box, `importWarnings`, `plain`), the two groups in `modelChecks`, «Rename to …» in `chkSection` and
`checksHtml`, `CHK_SHORT`'s two labels, the box in the conventions tab with the naming text's new hint, the import's
warnings and the AI instructions, and the portfolio's line. The help topic, the model export dialog (AC-7) and the
template (AC-5) are not in the prototype.

## 1. The six findings that change the PRD

1. **No rename command refuses a taken name** (N6, AC-4, the technical call «their uniqueness refusals are the ones
   shown»). Entities warn only (`duplicateNameWarning`, B-25, `entity.ts` l. 23–31, compared within a level); attributes
   may share a name (D-75's «Duplicate attribute names» is a check because the app allows it; `updateAttribute` has no
   name rule); `renameConcept` (`concept.ts` l. 92) and a relationship's `label` (`updateRelationship`) have none. The
   only unique names in the app are classifications' and stereotypes'. So «refused when the name is taken» is a **new
   rule**, owned by «Rename to …» only (Q4, D-S2).
2. **The BK check half exists.** AD-28's note in the attribute panel (`note-bk-suggestion`: «{column} is marked as a
   business key in the source. Is {attribute} a business key too?» with «Mark as business key»; `suggestsBusinessKey` in
   `mapping-rules.ts` l. 99, `businessKeyHint` in `src/app/_panels/model-index.ts` l. 102) reads the same code `BK`. It does
   not leave out primary keys (N4 c) and counts retired inputs. The prototype has no such note, so the prototype does not
   show what the app would: the note and the line one above the other (Q5, D-S3).
3. **The plain e2e seed has the two BK lines.** `Customer.customer_number` (from `customers.cust_no`) and
   `Sales Order.order_number` (from `ordhdr.ord_no`) are in slice 0's seed (`seed-model.ts` l. 187, 195), not only in the
   demo. Slice 20 kept that seed free of check lines on purpose (its F1; CLAUDE.md: «the plain e2e seed has no check
   line»). Every earlier spec's page now gets two Normal lines, two «!» marks on rows, a status bar count and a non-empty
   home section (Q8, D-S4).
4. **The canvas selection has no help topic.** No topic mentions Shift+click or the lasso (`topics.ts`; `a_panels`,
   `a_nav`, `a_show` are the nearest). N10's «Ctrl+click in the canvas selection topic» needs a place (Q8, D-S8).
5. **Facts and dimensions are InfoCube's.** A rule «per kind» with `fact` and `dimension` puts a module's kinds into a
   core table and core code; InfoMapper's checks never name a module (AD-33, `checks.ts` l. 4–5). It needs an extension
   point (Q1, Q3, D-T3).
6. **The example's only breaks are composite primary keys** (§ 10): with the preset, four attributes that are parts of a
   two-attribute primary key (`Weather.obs_date`, `Weather.district`, `City Mobility Report.month`, `Station
   Status.observed_at`) «should end with `_id`». The prototype's rule would propose `obs_date_id`, `month_id`: wrong
   names. The demo has the same shape nowhere, but KB may. D-S5 decides the rule for composite keys.

Smaller ones: AC-6's «same bytes» cannot hold for `format_revision` (head) and holds for `dictionaries.values` only if the
two new closed lists are written only with rules (Q1); the InfoDocumenter section «Model readiness» prints every model
check group, so documents change (Q3); the PRD's AC-9 bar on Performance test is meaningless at its size (§ 11).

## 2. Q1 – The rules' storage

**A table, `naming_rule`, one row per workspace and kind, made when a kind is first set** (the PRD's proposal, kept). Why:

- The workspace row is outside undo (`undo.ts` l. 85–92: «workspace settings»; D-78 put the naming text there for that
  reason). AC-3 wants each change one undo step, so the rules cannot be workspace columns.
- One row per kind gives each select and field its own row on the save chain (D-59, `saveRow` with the row's version):
  two people changing two kinds never refuse each other. A single row with 14 columns would serialise every field.
- Rows made on first use, never at a workspace's creation: no data migration, no ids made by the database (AD-10), KB
  untouched until Łukasz sets a rule, every creation path (`createWorkspace`, the seeds, the example, `pg:seed`)
  unchanged. A kind without a row is «Any».

**Columns:** `id`, `workspace_id`, `kind` (text, CHECK `concept`, `entity`, `attribute`, `relationship`, `fact`,
`dimension`), `style` (text, CHECK `any`, `title`, `snake`, `camel`, `pascal`, `upper_snake`, `lower`), `max_length`
(integer null, CHECK 1–200), `pk_suffix` (text null), `bk_suffixes` (text null, the suffixes joined by `, `: AD-18 has no
arrays; at most 5, each letters, digits and `_`, 1–20 characters, normalised by the domain), the standard columns
(`version`, `created_*`, `updated_*`, `deleted_at`). CHECK: `pk_suffix` and `bk_suffixes` null unless `kind =
'attribute'`. A partial unique index on `(workspace_id, kind) where deleted_at is null`; the local adapter's rule the same
(`schema.ts`). RLS on, no policy.

**Undo:** in `UNDO_TABLES` (no parent: a workspace's own rows, as `stereotype`). Three commands, one change group each:
`setNamingRule` (a kind's style, its length or a suffix; insert or update; label «Change the naming rule for {kind}»),
`applyNamingPreset` (the six rows written or updated, label «Use the naming preset Data warehouse»), `clearNamingRules`
(every live row soft-deleted, label «Clear the naming rules»). Rights `model.edit` (owners, admins, modelers; not in an
archived workspace: D-57's and D-79's rule). A second insert of a kind (two editors at once) is refused by the unique
index as a stale version: the field shows D-66's line with the other value.

**Baseline flag «in»:** a baseline holds the rules of its moment, so a document from a baseline («Model readiness») and
its model/v1 export judge names as they were then. Cost the PRD misses: `WorkspaceModel` gets `namingRules` (below), and
`CONTENT_TABLES` (`src/domain/baseline/content.ts` l. 55–70) must name it; older contents have no such key, so
`SNAPSHOT_SCHEMA` goes 1 → 2 with a step `model.namingRules ??= []`, its fixture and `tests/baseline-shape.test.ts`
(CLAUDE.md, «A later table»).

**Where the pages read them:** in `WorkspaceModel` (`model.load` and `workspaceModelOf`, both adapters, a case in
`tests/contract/reads.test.ts`), so the canvas page, both homes, the import, the export, the documents and the
snapshot get them with no read of their own.

**The local file:** format 18 → 19, `naming_rule` empty (no change events, no log line). `pg:backup`, `pg:restore` and
`pg:kb` copy by `workspace_id` (`organization-rows.ts`), so the table joins them by the schema; the backup before the
migration runs from `dev`'s code (CLAUDE.md, «Łukasz's test model»).

**model/v1 (N9, AC-6):** `dictionaries.naming_rules`, optional, absent when the workspace has no live row: a list in
kind order, each `{ kind, style, max_length?, primary_key_suffix?, business_key_suffixes? }` (the suffixes a list in the
file; a list is no array column). `FORMAT_REVISION` 2, a changelog line, `npm run formats:build`. **AC-6 as written
cannot hold in full:** `format_revision` is in the head, so every file's bytes change in that line (the PRD allows
this). The two new closed lists (`naming_kind`, `naming_style`) would go into `dictionaries.values`, which is written
from `CORE_VALUES` for every file (`write.ts` l. 334): proposal, they are written only when `naming_rules` is present
(D-T5), so a workspace without rules differs in `format_revision` alone. `changedAtTables` gets `naming_rule` (and its
SQL twin in `src/data/postgres/store.ts`). The import (`ldm/v1`) ignores `dictionaries.naming_rules` without a warning,
as every other dictionary but `stereotypes` (`format.ts` l. 63–67: «only `stereotypes` is read»).

**AD-51:** not needed. The table follows AD-18 and the stereotypes' pattern; the only architectural point is the module
kinds (D-T3), a note under AD-33.

## 3. Q2 – The naming functions (`src/domain/model/naming.ts`)

The prototype's `fits` and `styled` use `[A-Za-z]`: a Polish or German name (`Zamówienie`, `Straße`) breaks Title
Case and its proposal is itself. Proposal (D-T1):

- **Letters** are Unicode letters (`\p{L}`, upper `\p{Lu}`, lower `\p{Ll}`), **digits** `\p{Nd}`.
- **Title Case:** words separated by one space; each word starts with an upper-case letter or a digit, the rest
  letters or digits. Acronyms pass (`CRM Customer`, `Dim SKU`). Small words do not get an exception: `Date of Birth`
  breaks it (proposal `Date Of Birth`); D-S6 asks.
- **snake_case:** lower-case letters and digits in words joined by one `_` (`address_line2`, `kwota_netto`).
- **UPPER_SNAKE:** the same in upper case. **camelCase:** a lower-case letter first, then letters and digits.
  **PascalCase:** an upper-case letter first, then letters and digits. **lower case:** no upper-case letter; any other
  character allowed (labels such as `places`, `belongs to`).
- **Words** for a proposal: split at spaces, `_`, `-`, every other character that is not a letter or a digit, a lower
  case letter or digit before an upper-case one, and an acronym before a capitalised word (`CRMCustomer` → `CRM`,
  `Customer`). Title and Pascal keep an acronym of two or more capitals as it is; snake, camel and lower lower-case it.
  Characters that are neither letters nor digits are dropped by the proposal (`Customer & Orders` → `Customer Orders`):
  the person decides, nothing is renamed by itself.
- **Key suffixes** (attributes, logical level only, N4 a): compared ignoring case (`Customer_ID` under UPPER_SNAKE meets
  `_id`), written in the style's case in a proposal. A primary key passes when it ends with the primary key suffix or
  with a business key suffix (N4 b). The proposal replaces a trailing `_id`, `_key`, `id` or `key` with the suffix,
  otherwise appends it; a business key gets the first business key suffix appended.
- **Maximum length** in characters (code points), the name as stored (trimmed). A name over it gets no proposal unless
  the style proposal is within it.
- **The proposal is offered only when it differs from the name and passes every rule of its kind** (style, suffixes,
  length). Otherwise the line says what is wrong with no «e.g.» and no button (the prototype's `to: null`). This also
  covers a suffix that cannot fit the style (`_id` under PascalCase): no proposal, the line still shows. The box could
  warn about such a pair; not in the PRD, so not built (an idea).
- **Names only, never aliases** (D-64): an alias is free text for another audience.

## 4. Q3 – The checks

**Where:** two groups after `nokey` in `infoMapperGroups` (`checks.ts` l. 349–350), both Normal: `bk` «Business keys in
the source, not in the model» and `names` «Names that break the naming rules», with `CHECK_TEXTS` entries (title, short
«business key» / «naming rule», hint as the prototype's) and the detail texts built in `text()`. `CHECK_TEXTS.intro`
becomes «names, naming rules, business keys, calculations, copied keys» (the prototype's). Order on the home: High
first, then InfoMapper's Normal groups in this order, then InfoCube's.

**What `CheckInput` needs more:** the concepts, the classification index (`classificationIndex`, built once by the
caller: the canvas page's `ModulesProvider` from the page's model, the homes on the server) and the rules
(`model.namingRules`). `CheckModel`'s `Pick` grows by `concepts`, `classifications`, `classificationLinks`,
`namingRules`; all four callers (`pageCheckIndex`, `projectModelChecks`, InfoDocumenter's readiness, `example-gaps.ts`)
already hold a whole `WorkspaceModel`.

**Which names, at which level:**

| Kind | Judged by | Opens (`go`), panels, marks |
| --- | --- | --- |
| Concept | its rule, when one of its entities is in scope | its first entity in scope (no concept place exists); no panel, no mark; «Concept {name}» as the line's name |
| Logical entity | `entity` | the entity; its panel; the header's «!» |
| Fact, dimension | `fact`, `dimension` (through the module, D-T3) | the same |
| Logical attribute | `attribute`: style, suffixes, length | the attribute; its panel; the row's «!» |
| A fact's or a dimension's attribute | `attribute`: style and length only (N4 a) | the same |
| Relationship label | `relationship`, every level, when either end is in scope | the relationship; its panel; no mark (D-75: lines carry no mark) |

**Roles (D-68) out:** a role is the name an entity has in one relationship («Ship date»), shown on the pill; it is
neither a label nor an entity name, and the prototype does not judge it. A later rule could (an idea).

**Business key for the suffix rule:** `is_business_key` true and `is_primary_key` false. Foreign keys and copies are
judged by style and length only: a copy carries its original's name by design (D-63), and a suffix rule on it would
ask to rename the copy away from its key.

**Cost:** one pass over the scope's names with a few regular expressions each; on the synthetic model 23,000 attributes.
See § 11. Lines' words only in `text()`.

**Documents (cost the PRD misses):** InfoDocumenter's «Model readiness» lists every model check group
(`readiness.ts` l. 83–89). With the demo's two BK lines its documents change; the demo documents' Markdown and HTML hashes
(`tests/document-markdown-bytes.test.ts`) and `.data/ui-check/documents-before` move with the reason. A document from a
baseline judges its names by the baseline's rules (§ 2).

## 5. Q4 – «Rename to …»

**Commands:** the existing ones build the write: `updateEntity` (name), `updateAttribute` (name), `renameConcept`,
`updateRelationship` (label). Their rules stay as they are (an entity's duplicate warning, no attribute rule). **The new
part is a thin command `renameToProposal`** (D-T2) that the four line kinds call through one server action:

1. It reads the object, its kind's rules and its version (`expectedVersion` from the line: the page's row).
2. It computes the proposal again on the server from the stored name and rules, and refuses when it differs from the
   one the person saw («The name or the rules changed meanwhile.», a stale refusal that brings the fresh page, D-66).
3. It refuses a taken name (finding 1), compared as each kind's duplicates already are: an entity against live
   entities of its **level** (`hasDuplicate`'s rule, B-25), an attribute against its entity's live attributes
   (`nameKey`, D-75's rule), a concept against the workspace's live concepts (`nameKey`); a label is never refused.
   Words (the prototype's): «“{to}” is taken by another entity. Rename {name} by hand.», «{entity} already has {to}.
   Rename {name} by hand.», «“{to}” is taken by another concept. Rename {name} by hand.»
4. It then calls the existing command's function with that name, one write set, one change group, one undo step,
   labelled by that command («Rename …» as today). The toast «Renamed {old} to {new}.» with Undo.

So no second write path for names, and the refusal is the rename-to's own (it never changes what the panels' name
fields allow).

**Who sees the button:** owners, admins and modelers, not in an archived workspace, not in the help's example (the
prototype's `wsPerm() === "full" && !archived`). Reviewers and readers see the line without it.

**Where:** the project home (the line and the button beside it, `.nr-line`; the home line carries `fix: { kind, id,
version, to }`, built on the server with the line; the fresh page after the rename removes the line), the details
panel's «Model checks» group of the canvas (nothing selected) and every element panel's box (the button under the line,
`.nr-fix`). The status bar only counts. The workspace home's conventions box shows the count of names breaking the rules
over the whole model (the prototype's sentence), computed on the server with the same function.

**A risk to say in the help:** renaming a primary key may raise «Relationships without a copied key» lines where a
plain foreign key matched it by name (D-75's reading of a key by its name, `checks.ts` l. 12–14). The check is right,
the person sees it at once; the topic's «Watch out» names it.

## 6. Q5 – The BK check

- **The index:** `classificationIndex(model.classifications, model.classificationLinks).has(columnId, "BK")`: a
  built-in code (D-57), so a renamed BK keeps working and a removed one gives no line. `WHAT_STOPS.BK`
  (`classifications.ts` l. 332) gets «flags attributes mapped from business key columns that are not business keys»
  (D-57's rule: every rule on a classification adds its «what stops» text).
- **Which attributes:** logical, live, `is_business_key` false, `is_primary_key` false (N4 c), with a live mapping of any
  status (N2) whose live input reads a column with BK that is **not retired** (`retired_since` null). A retired input is
  historical (D-56, `isHistorical`; the type check reads live inputs the same way, `typeCheckOf`). A column that left the
  source but is not retired yet still counts: the mapping still reads it.
- **Foreign keys:** see D-S1. In the example a foreign key (`Maintenance Visit.station_id`) is mapped from
  `VISIT.STATION_CD`, which is BK in its source table: in Data Vault terms the referenced hub's business key appearing in
  a link's source, not a gap.
- **A calculated attribute:** only its own mappings count; its inputs' mappings do not (the check is about the
  attribute's own flag, unlike coverage's D-73 rule).
- **The detail** (the prototype's): «mapped from {table}.{column}, a business key in the source (BK), but not a business
  key here»; the first such column by mapping order, then input order.
- **AD-28's note:** D-S3.
- **The demo:** `Customer.customer_number` (from `customers.cust_no`) and `Sales Order.order_number` (from
  `ordhdr.ord_no`), as AC-2 says; checked on a copy of the demo file (`.data/preview-58.json`, InfoMate and Retail Co).
  Both are in slice 0's plain seed too (finding 3).

## 7. Q6 – Ctrl+click

**Today** Shift is read for the selection in six places, each its own test of `e.shiftKey`:

| Where | File | What Shift does |
| --- | --- | --- |
| An entity or table card (and its rows) | `src/canvas/CardNode.tsx` l. 178 | toggles the card |
| A requirement card | `src/canvas/RequirementCardNode.tsx` l. 42 | toggles it |
| A note | `src/canvas/useNotes.ts` l. 506 | toggles it |
| A frame's name; a frame's body (a click toggles, a drag lassos and adds) | `src/canvas/ModelCanvas.tsx` l. 1989, 1995 | toggles / lasso adds (D-15) |
| The lasso on the empty canvas | `src/canvas/Lasso.ts` l. 50 (`add: e.shiftKey`) | adds to the selection |
| The empty canvas's click; the text selection guard | `ModelCanvas.tsx` l. 2767, 2751 | keeps the selection; no text selection |

**Proposal (D-T4):** one pure predicate `addsToSelection(e, mac)` in `src/domain/canvas/` (`e.shiftKey || (mac ?
e.metaKey : e.ctrlKey)`) and `isMacPlatform()` in `src/ui/platform.ts` (`navigator.userAgentData?.platform` first, then
`/Mac|iPhone|iPad/` on `navigator.platform`), read once; the six places call it. So Ctrl+click (Cmd+click) does
everything Shift+click does, the frame body's press and the lasso included, as in Windows Explorer. On a Mac Ctrl+click
is untouched: the browser fires `contextmenu`, which `CanvasModes` already turns into the toolbox (D-19; the app has no
Mac test today, the toolbox comes from the browser's event). React Flow plays no part: `elementsSelectable={false}`
(l. 2771). Keyboard shortcuts with Ctrl (Ctrl+A, Ctrl+↑↓, Ctrl+Enter) are keys, not clicks: unchanged.

**Tests:** the predicate unit-tested both ways (Mac and not); e2e on CI's Linux with `modifiers: ["Control"]` on a card
and a frame's name, then Delete (D-97: removes the selected cards from the canvas). The Mac branch has no e2e (no Mac
runner); its unit test is the proof.

## 8. Q7 – The import and the instructions

One function in `naming.ts` judges a name (`judgeName(kind, name, key?)`: what is wrong, the proposal), used by the
check, by the import's plan and by `namingRulesInWords(rules, cubeOn)` for the plain words. So the three never differ.

- **The review's warnings** (`planLdm`, `src/domain/ldm/plan.ts`): `LdmWorkspace` (`ldmWorkspaceOf`) gets the rules;
  one warning per kind and broken rule with its count and the first three names, the prototype's words: «{n} attribute
  names: breaks snake_case (customerName, OrderDate, …). They are imported as written; Model checks then offer “Rename
  to …”.» Concepts, entities, attributes (with N4's key rules, from the file's `primary_key` and `business_key`) and
  relationship labels (the prototype leaves labels out; the file has `label`, so D-T6 adds them). Judged as written in the
  file, before `_IMP` (the `_IMP` names are the import's own and are listed apart). The server plans again; its
  warnings are not shown (it writes).
- **The instructions and the template** (`ldmInstructions`, `ldmTemplate` in `src/domain/ldm/files.ts`;
  `ldmFactsOf` gets the rules): «- Naming rules the app checks (follow them exactly):» with one line per kind, before
  the naming text. When there are rules and no text, the default sentence «No naming conventions are set: use snake_case…»
  goes (the prototype's). **The prototype puts the rules in the instructions only;** AC-5 says the template too: the
  template's head comment gets the same lines (D-T6). Slice 62's test that reads the template and the instructions'
  example back with no warning must still pass: the example of the instructions is the workspace's own example, so with
  rules it must follow them, or the test reads it with the rules off (step 2 decides by what the example contains).

## 9. Q8 – The prototype 20 against the app

| Part | Prototype 20 | App today | Slice 63 |
| --- | --- | --- | --- |
| Conventions tab, naming text's hint | «…what the rules below cannot say (singular names, abbreviations, units)…» | `NAMING_HINT` «…nothing checks names against them yet.» | the prototype's words; D-78's note |
| «Naming rules» box | after Naming conventions: table «Names of / Style / Keys / Max. length», an example by the style (`Sales Order`), «Use a preset: Data warehouse» with its sentence, «Clear the rules» only with rules, the count of names breaking them | none | built with `Select`, `Input` (D-89); fact and dimension rows only while InfoCube is on; disabled controls when read only |
| Its «?» | a toast | – | opens the guide (`HELP_MODULES`, `HelpTerm`) |
| Model checks' intro | «names, naming rules, business keys, calculations, copied keys» | «names, calculations, copied keys» | the prototype's |
| A line with a fix | the line and «Rename to {name}» beside it (home), under it (panels) | lines are links only | built |
| Panels' group labels | «naming rule», «business key» | – | `CHECK_TEXTS[*].short` |
| `fix` for an entity | refused when any entity has the name | duplicates are allowed, compared within a level | within a level (§ 5) |
| The BK check | logical, not BK, not PK, any mapping by a column tagged BK | AD-28's note in the attribute panel | the line; D-S3 for the note |
| The import's warnings | concepts, entities, attributes | – | and labels (D-T6) |
| The instructions | rules before the text | text only | built; the template too |
| Ctrl+click | `pick`: Shift, Meta, or Ctrl off a Mac | Shift only | all six places (§ 7) |
| Portfolio | «Naming rules the app checks, with “Rename to …”» in InfoMapper's Today | – | the line, `asOf` |
| Model export dialog's refusal | – | a toast (D-106) | inside the dialog (AC-7, D-107's rule) |

**AC-7** (`src/app/w/[workspaceId]/_components/model-export.tsx` l. 106, 108, 123, 126): four `toast(…, "refusal")`
calls (the counts' read and the download). They become a line in the dialog (`role="alert"`, as slice 62's import
dialog and `fix/dialog-answers-inside` drew theirs), cleared on the next choice; the toast goes. A note under D-106.

**The help (N10, AC-8):** a guide «Naming rules» in chapter C, `c_naming`, after «Metadata conventions» (`c_conventions`)
and before «Import a model from a file» (which stays last, slice 62); the «?» by the box's title (`HELP_MODULES`); the
BK check and the naming group named in «Show on canvas and model checks» (`a_show`); `c_conventions` loses «nothing
checks names against it yet» (`topics.ts` l. 1230); `c_import_model` names the warnings; Ctrl+click: D-S8. Its «Open in
example»: the example's workspace home on `?tab=conventions` (an existing kind of place).

**Earlier specs** (finding 3, to verify in step 2): `e2e/slice-20` (S20-02 to S20-06: the home's groups and counts, the
status bar's count, the panels' box), `S22-05`, `S26-04` (readiness), `S47-04`, `S53-04`; `S7C-02` and `S7C-06` if
AD-28's note changes (D-S3). `S20-layers` is MEASURE-only. The specs that read the conventions tab's hint (slice 23)
change with the words.

**The path:** full (a table, a migration, the local file's format, baseline content's schema). The full run's parts:
`slice-63` joins part 25 (from `slice-58`); its heap is read in step 3's run (the heap rule applies).

## 10. The example (Bike rental) against «Data warehouse»

Read from `src/data/example/example-db.json` by a throw-away script with § 3's functions (Unicode letters):
4 concepts, 20 entities (10 logical, 10 facts and dimensions), 117 attributes, 28 labelled relationships.

| Name | Breaks | Prototype's proposal | Proposal for the seed |
| --- | --- | --- | --- |
| `Weather.obs_date` | a primary key ends with `_id` | `obs_date_id` | part of the two-attribute key (`obs_date`, `district`): D-S5 (a) leaves it out |
| `Weather.district` | the same | `district_id` | the same |
| `City Mobility Report.month` | the same | `month_id` | key `station_id` + `month`: the same |
| `Station Status.observed_at` | the same | `observed_at_id` | key `station_id` + `observed_at`: the same |
| BK: `City Mobility Report.station_code` | mapped from `STATION.STATION_CD` (BK), not a business key | – | **a deliberate gap**, named in `a_show`: the report repeats the station's code, a business key of another entity; the check shows what it does |
| BK: `Maintenance Visit.station_id` | mapped from `VISIT.STATION_CD` (BK); a foreign key | – | D-S1 (a) leaves foreign keys out: no line |

Every concept (Title Case), entity, fact and dimension (`Fact Rental`, `Dim Rental Flags`), every other attribute
(snake_case, units as suffixes, `_id` keys) and every label (lower case) fits. So with D-S5 (a) and D-S1 (a) the
example's names all fit the preset and one BK line stays, deliberate. `tests/example-seed.test.ts` («exactly the
deliberate gaps») and `scripts/example-gaps.ts` add it; the seed gets the preset (six `naming_rule` rows) at the
sign-off, through the app's command in the builder.

With D-S5 (b) (the prototype's rule), the four would be deliberate gaps or renamed; renaming a key part in the seed
touches mappings' texts in the story, its figures and `tests/example-story.test.ts`: not recommended.

## 11. AC-9 – the bar

D-75's way: a page computes marks and counts in the browser once per data version; the home builds lines on the server.
Today's figures (`npx tsx scripts/bench-checks.ts` on `dev`, the laptop, 17 December 2026, 9 rounds, median):

| Model | Size | Marks and counts | The home, every entity, lines |
| --- | --- | --- | --- |
| Synthetic (slice 20) | 2,000 entities, 23,000 attributes, 2,400 relationships | 60.1 ms | 49.2 ms (bar 50 ms, met by 0.8 ms) |
| Performance test | 41 entities, 779 attributes, 40 relationships | 0.8 ms | 0.7 ms |
| Demo | 13 entities, 72 attributes | 0.3 ms | 0.5 ms |

**Performance test is too small to gate anything** (under 1 ms today). The gate that means something is the synthetic
model, and it is already at its bar. **Proposal (D-S9):** the bench adds a run with the preset and BK links on the
synthetic model (every fifth column BK, names in mixed styles so that about a third break a rule) and reports the two
new groups apart. Bars: (1) the two groups' own time, lines included, **within 10 ms** on the synthetic model; (2) the
home's whole computation with them **within 60 ms** (D-75's 50 ms raised by the new groups' share); (3) Performance test
and the demo reported with the preset, as a reference, expected under 2 ms. Without (2) the old 50 ms bar would be
missed by noise alone.

## 12. Risks

- **The plain seed's two BK lines** (finding 3): more earlier specs than listed may read counts; step 2 runs them.
- **Module kinds in a core table** (D-T3): the cleanest way still writes `fact` and `dimension` into a core CHECK.
- **Baseline content's schema step** (§ 2): the first content upgrade since slice 35; its fixture test is new ground.
- **Renaming a key** can raise «no copied key» lines (§ 5).
- **Synthetic bench at its bar** (§ 11).
- **Readiness documents** change bytes (§ 4): the document hash test moves in the same PR with the reason.
- **KB:** no rules until Łukasz sets them; the BK check needs none and will show KB's BK gaps at once after the merge
  (not counted: KB is never opened; a count from a copy of a backup only on his command).
- **`format_revision` 2** is the first additive change of model/v1: a reader that compared revisions strictly would
  notice; the format says a newer file may hold fields an older reader ignores.

## 13. D-S questions (business; Łukasz decides)

- **D-S1 Foreign keys in the BK check.** (a) **Recommended:** a foreign key (`is_foreign_key`, or a copy) mapped from a
  BK column gives no line: the column is the referenced entity's business key appearing where it is referenced (a link's
  source in Data Vault), not this entity's. (b) As the PRD: every attribute that is neither BK nor PK.
- **D-S2 «Taken» for «Rename to …».** (a) **Recommended:** refused as § 5 compares (entities within their level,
  attributes within their entity, concepts in the workspace, labels never), by «Rename to …» only; the panels' name
  fields keep today's rules. (b) The prototype's: an entity against every entity, any level.
- **D-S3 AD-28's note and the BK line.** (a) **Recommended:** one rule for both (`businessKeyGap`: N4 c and D-S1 apply to
  the note too, retired inputs out); the panel shows the box's line and keeps the note with «Mark as business key»
  under it (the note acts, the line counts). (b) The note goes; the line gets a fix button «Mark as business key», as
  «Rename to …» (more scope). (c) Both as today, two rules.
- **D-S4 The plain seed's BK lines.** (a) **Recommended:** keep them (they are true; AC-2 names the same two on the
  demo) and update the earlier specs that read counts, listed in step 2. (b) Make both business keys in slice 0's seed
  and unflag them in the demo's checks step, as slice 20's F1 did: the plain seed stays clean, but `S7C-02` and `S7C-06`
  (AD-28's note on `customer_number`) and the dictionary documents' BK column change instead.
- **D-S5 Composite primary keys and the suffix.** (a) **Recommended:** the primary key suffix applies to an entity's
  only primary key attribute; the parts of a key of two or more attributes are judged by style and length (a date and a
  district are not ids). (b) The prototype's: every primary key attribute.
- **D-S6 Title Case and small words.** (a) **Recommended:** strict: every word starts with a capital or a digit
  (`Date Of Birth`); a team that writes `Date of Birth` keeps «Any» for that kind or writes it in the text. (b) A fixed
  list of small words per documentation language (of, and, per; z, i, na; von, und) may stay lower case.
- **D-S7 The facts' and dimensions' rows.** (a) **Recommended:** shown only while InfoCube is on; the preset writes
  their rows always, so turning InfoCube on later finds them set. (b) Written only while InfoCube is on.
- **D-S8 Ctrl+click in the help.** (a) **Recommended:** one sentence in «The panels and the object browser»
  (`a_panels`): «Shift+click or Ctrl+click (Cmd+click on a Mac) adds a card, a frame, a note or a requirement card to
  the selection or takes it out; drag on the empty canvas to lasso.» (b) A new guide «Selecting on the canvas» in
  chapter F (a whole topic, its place in the example).
- **D-S9 AC-9's bar:** § 11's three (10 ms, 60 ms, Performance test reported), or another.
- **D-S10 Documents.** The rules are not printed: «Model readiness» shows the names lines as any check, and the
  conventions section prints the text only. (a) **Recommended:** as said, no change to sections. (b) The conventions
  section prints the rules in words too (InfoDocumenter's change, more specs).

## 14. D-T proposals (technical; quoted at the closing)

- **D-T1** The naming functions (§ 3): Unicode letters and digits; the five styles and «lower case» as defined there;
  words split at separators, case changes and acronyms; key suffixes compared ignoring case; a proposal offered only
  when it differs and passes every rule of its kind; names only, never aliases. One module, `src/domain/model/naming.ts`.
- **D-T2** «Rename to …» is `renameToProposal`: the proposal computed again on the server, refused when it changed
  meanwhile (stale) or when taken (D-S2), then the existing command (`updateEntity`, `updateAttribute`, `renameConcept`,
  `updateRelationship`) in one change group. One server action; the home and the panels call it.
- **D-T3** The kinds: InfoMapper's naming code knows `concept`, `entity`, `attribute`, `relationship`; a module adds
  kinds through the composition root (`NamingKinds`: its kinds' labels and `kindOf(entity)`; InfoCube's `fact` and
  `dimension`), and InfoMapper's group asks `kindOf` for a dimensional entity. The SQL CHECK and the local rule list all
  six (a stored value); the domain validates a kind against the composed list. A note under AD-33.
- **D-T4** Ctrl+click is `addsToSelection(e, mac)` (pure, `src/domain/canvas/`) and `isMacPlatform()`
  (`src/ui/platform.ts`), read by the six places of § 7.
- **D-T5** model/v1: `dictionaries.naming_rules` only with rules, `naming_kind` and `naming_style` in `values` only then;
  `format_revision` 2; `changedAtTables` and its SQL twin; the import ignores the field.
- **D-T6** The import: one warning per kind and broken rule (count, three names), labels included, judged as written;
  the instructions' and the template's rules from `namingRulesInWords`.
- **D-T7** Storage (§ 2): `naming_rule`, rows made on first use, in undo, baseline «in» with content schema 2, in
  `WorkspaceModel`, local format 19, one migration `YYYYMMDDHHMMSS_naming_rules.sql`.
- **D-T8** The BK check (§ 6): the classification index's `has(column, "BK")`, live non-retired inputs, any status, the
  attribute's own mappings; `WHAT_STOPS.BK` extended.

## 15. Ideas (for `docs/ideas.md` at the closing, not built)

- The box warns when a key suffix cannot fit the attributes' style (`_id` under PascalCase).
- Rules for relationship roles (D-68).
- «Fix all» (the PRD's «later»), an organization's default rules (D-78's «later»), rules per stereotype (D-79's
  «later»).

## 16. Outside this slice

Regular expressions; singular names; source tables and columns; a rename that also renames copies or mapping texts; the
documents printing the rules (D-S10 b).

## 17. Łukasz's answers to step 1 (17 December 2026)

The PRD's corrections of § 1 are accepted: the refusal of a taken name is new and lives only in «Rename to …»'s command;
Unicode letters; no canvas selection topic exists; facts and dimensions through a composition hook; `format_revision`
moves; the readiness documents move.

- **D-S1 (a):** foreign keys (a foreign key or a copy) are left out of the BK check.
- **D-S2 (a):** taken = entities within their level, attributes within their entity, concepts in the workspace,
  labels never.
- **D-S3 (b):** AD-28's separate note in the attribute panel goes; the BK line carries «Mark as business key» (editors
  only, one undo step) wherever lines show with buttons (the project home, the panels), as «Rename to …» does. A note
  under AD-28 at the closing.
- **D-S4 (a):** the plain seed keeps its two BK lines; the earlier specs are updated, each listed here.
- **D-S5 (a):** the primary key suffix applies only to a single-attribute key.
- **D-S6 (a):** strict Title Case: every word capitalised, Unicode letters, acronyms allowed.
- **D-S7 (a):** the fact and dimension rows show only while InfoCube is on; the preset always writes them.
- **D-S8 (a):** one sentence on Ctrl+click, Shift+click and the lasso in «The panels and the object browser».
- **D-S9:** the three bars of § 11: the new groups within 10 ms and the whole home within 60 ms on D-75's synthetic
  model; Performance test and the demo as a reference.
- **D-S10 (a):** documents do not print the rules in this slice.
- **The example:** no renames; the composite key parts pass under D-S5; `City Mobility Report.station_code` stays a
  deliberate gap, named in the model checks topic.

Step 2 does not run `pg:migrate` against `infomapper-dev` (Łukasz's step, later).

## 18. Step 2: the domain and the data (17 December 2026)

**The storage (D-T7).** `naming_rule` (`NamingRule`, `NAMING_RULE_KINDS`, `CORE_NAMING_KINDS`, `NAMING_STYLES` in
`src/domain/types.ts`); the migration `supabase/migrations/20261217120000_naming_rules.sql` (CHECKs, the partial unique
index `naming_rule_kind_ux`, RLS on; not run against `infomapper-dev`: Łukasz's step); the local file's format 19
(`schema.ts` rules, `file.ts`'s step 18 → 19, `upgrade-19.test.ts`); in undo (`UNDOABLE_TABLES`, a new refusal
`NAMING_RULE_CLASH` when a cleared rule's kind was set again), baseline «in», `SNAPSHOT_SCHEMA` 2 with the step 1 → 2
(`namingRules: []`), `columns.json` at schema 2; `WorkspaceModel.namingRules` (live rows in the kinds' order, both
adapters through `workspaceModelOf` and Postgres's `MODEL_TABLES`); `changedAtTables` takes it from `CONTENT_TABLES`.

**The naming functions (D-T1):** `src/domain/model/naming.ts` (`fitsStyle`, `nameWords`, `styled`, `judgeName` with
`KeyFacts`, `problemsText`, `nameLineDetail`, `rulesByKind`, `normalSuffix(es)`, `CORE_DATA_WAREHOUSE`,
`namingRulesInWords`). InfoCube's part: `src/modules/infocube/domain/naming.ts` (`CUBE_NAMING_KINDS`,
`CUBE_DATA_WAREHOUSE`, `cubeNamingKindOf`); the composition `src/compose/naming.ts` (`namingKinds(workspace)`,
`DATA_WAREHOUSE_PRESET`).

**The checks (D-T3, D-T8):** `checks.ts` has the groups `bk` and `names` after `nokey` (`businessKeyItems`,
`namingItems`), `CheckItem.fix` (`CheckFix`: `rename` with target, id, version and the proposal, or `businessKey`, D-S3 b),
`CheckModel` with the concepts, source tables, classifications and naming rules, the intro's new words; a module gives
its entities' naming kind through `ModuleChecks.namingKindOf` (InfoCube's `cubeChecks`), which `modelChecks` hands to
InfoMapper's groups, so no caller changed.

**The commands:** `src/domain/commands/naming.ts`: `setNamingRule` (a kind's row made on its first change, the page's
version or null; suffixes for attributes only, normalised), `applyNamingPreset` (the composition's rows, one step),
`clearNamingRules`, `renameToProposal` (D-T2: the proposal again on the server, `PROPOSAL_CHANGED` / `NO_PROPOSAL` as a
stale version, D-S2 a's `TAKEN_*` refusals, then the existing command; label «Rename {old} to {new}»). «Mark as business
key» needs no command: it is `updateAttribute`'s `isBusinessKey` (one undo step), sent by step 3's button.

**model/v1 (D-T5):** `dictionaries.naming_rules` (absent without rules), `NAMING_VALUES` (`naming_kind`, `naming_style`)
in `dictionaries.values` only with rules, `FORMAT_REVISION` 2, the changelog's line 2 and the rule's paragraph in
`docs/formats/model-v1.md`; `npm run formats:build` rewrote the schema and the example (its `format_revision` only).

**Unit tests:** `naming.test.ts` (every style both ways, Polish and German letters, words, proposals, N4's three
choices and D-S5 a, suffixes, plain words), `checks-naming.test.ts` (both groups: statuses, PK, FK and copy, retired
and missing inputs, a renamed and a removed BK, the level, the scope, each kind's line, opens and marks, the module's
kind), `commands/naming.test.ts` (rules, rights, archive, stale versions, the preset with InfoCube's rows, clearing,
every rename and refusal), `undo.test.ts` (the preset undone and redone, `NAMING_RULE_CLASH`), `upgrade-19.test.ts`,
`baseline-upgrade.test.ts` (the step), and the contract scenario (`tests/contract/writes.test.ts`: a kind's rule, the
preset, a second live rule refused by the index, «Rename to …», clearing and its undo; the Postgres side runs in CI).

**Changed by the slice, with the reason:** `tests/document-markdown-bytes.test.ts`'s three «every section» hashes (Model
readiness lists the new BK group on the demo: one table row and two lines; the other four documents are unchanged);
`upgrade-18.test.ts` (it now reaches format 19), `baseline-store.test.ts` and `baseline.test.ts` (`snapshot_schema` 2);
the fixtures of 21 test files that build a whole `WorkspaceModel` or the stored rows (`namingRules: []`,
`naming_rule: []`); the example's seed rebuilt (format 19, `snapshot_schema` 2; no rule yet: step 4 adds the preset).

**A question for Łukasz (the example's BK gap).** Under D-S1 (a) as recorded («a foreign key or a copy» is left out),
`City Mobility Report.station_code` gives **no** BK line: it is a copy of `Station.station_code` (a paste copy, not a
foreign key), and my step 1 script did not look at copies. So the example has no BK line at all, and «stays a deliberate
gap» cannot hold as the rule stands. Options: (a) **recommended:** keep the rule (a copy carries another entity's key or
business key, like a foreign key); the example has no BK gap, and the model checks topic names the demo's two lines in its
text instead of an example place; (b) leave out foreign keys only (`is_foreign_key`), so a copy that is not a foreign key
counts: the example keeps `station_code` as its deliberate gap.

**Not yet:** the screens, the import's warnings and the instructions, AD-28's note and the earlier specs (step 3); the
example's preset, the bench and the help (step 4).

## 19. Łukasz's answer to step 2 (17 December 2026)

The example's BK gap: **(a)**, the rule stays: copies and foreign keys stay out of the BK check (a copied key points at
another entity's key: in Data Vault a link candidate, not a hub). The example then has no BK line; step 4 proposes either
one natural deliberate BK gap in the example or the model checks topic without an example place for this line.

## 20. Step 3: the screens (17 December 2026)

**The conventions tab** (`naming-rules-box.tsx`, under the naming text in `conventions.tsx`): «Naming rules» with its
sentence, one row per kind (InfoCube's two while it is on, `namingKinds`, D-S7 a): the style (`Select`, `useChoice` on the
kind's row, an example beside it), for attributes «Primary key ends with» and «Business key ends with» (`TextField`s with
D-66's draft), the maximum length; «Use a preset: Data warehouse» with its sentence and «Clear the rules» (only with
rules) for editors; the count of names breaking the rules over the whole model (`namingBrokenCount`, the server's model
checks). A kind's first change makes its row (`run`, version null), later ones go on its row's chain (`saveRow`). Read only
for reviewers, readers and an archived workspace (disabled selects, read-only fields, no buttons). The naming text's hint
is the prototype's (`NAMING_HINT`); `c_conventions`' line no longer says «nothing checks names». The actions are
`src/app/_actions/naming.ts` (`setNamingRuleAction`, `applyNamingPresetAction`, `clearNamingRulesAction`,
`renameToProposalAction`, which reads InfoCube's roles through `storeNamingKindOf`).

**The lines' buttons** (`src/app/_panels/check-fix.tsx`, `CheckFixButton`): «Rename to {name}» and «Mark as business key»
(D-S3 b; `updateAttributeAction`'s `isBusinessKey`), each on its row's save chain with the line's version, one undo step,
the toasts «Renamed {old} to {new}.» and «{Entity.attribute} is a business key now.» with Undo; a refusal (taken, changed
meanwhile) is the toast's. On the project home beside the line (`HomeCheckLine.fix`, `standing === "full"`: never a
reviewer, a reader, an archived workspace or the example) and in every element panel's box under the line
(`p.editable`). The details panel's canvas list keeps its lines without buttons (the prototype's `chkOverview` has none).
The "!" and the status bar count the new groups with no change of their own. **AD-28's note is gone** (`attribute-panel.tsx`;
`businessKeyHint`, `suggestsBusinessKey` and their tests removed; `WHAT_STOPS.BK` now names the check).

**Ctrl+click** (`src/ui/platform.ts`: `addsToSelection`, `isMacPlatform`, `selectionModifier`; unit-tested both ways):
the six places of § 7 read it (`CardNode`, `RequirementCardNode`, `useNotes`, the frame's name and body and the empty
canvas's click and text-selection guard in `ModelCanvas`, `Lasso`).

**The import** (D-T6): `namingWarnings` in `plan.ts` (concepts, entities, attributes with the file's keys, labels; as
written), `LdmWorkspace.namingRules` from `ldmWorkspaceOf`; the instructions' «Naming rules the app checks (follow them
exactly):» before the naming text (the default sentence only without rules or text), the template's comment the same; both
examples follow the rules (`followingRules`: every name with a proposal takes it, references follow). **The example's
business key** is now `customer_number` (`email` stays personal data, no business key), so it fits the preset; the
template's example holds 7 attributes (slice 62's test said 6).

**The model export dialog** (AC-7): its refusals (the counts' read, the download, the schema) are a line inside the
dialog (`model-export-refusal`, `role="alert"`), cleared by the next choice; no toast.

**Specs** (`e2e/slice-63/`): S63-01 (Ctrl+click: a card and a frame in and out; two cards and Delete), S63-02 (the BK lines
on the home with «Mark as business key» and its undo; the rows' "!", the status bar, the panel's box, AD-28's note gone;
a reader without buttons), S63-03 (the box: no rules, the preset, a change and its undo, a suffix, clearing; a reader; an
archived workspace), S63-04 (a broken name's line, «Rename to …» and its undo; a taken name refused; a reader), S63-05
(the review's warnings and the names as written; the instructions; the export's `naming_rules`, revision 2, none without
rules), S63-06 (AC-7; AC-8's help, example and portfolio in step 4).

**Earlier specs changed, each with its reason:**

| Spec | Why |
| --- | --- |
| `e2e/slice-07c/S7C-02.spec.ts` | AD-28's note went (D-S3 b): «the suggestion» is the BK line of the panel's box |
| `e2e/slice-07c/S7C-06.spec.ts` | the same: with BK removed no BK line, restored a line again |
| `e2e/slice-20/S20-01.spec.ts` | the plain seed's two BK lines (D-S4 a): the group `bk` 2 in the demo's counts |
| `e2e/slice-20/S20-02.spec.ts` | the badge and the stats' link 36 → 38, the intro's new words, the group order with `bk`, Customer 360's `bk` 2 |
| `e2e/slice-20/S20-03.spec.ts` | Sales Order's header title holds order_number's BK line; order_number keeps its mark after the undo |
| `e2e/slice-20/S20-04.spec.ts` | Customer's and Sales Order's boxes list their BK lines |
| `e2e/slice-20/S20-05.spec.ts` | "Customer & orders": 9 → 11 lines |
| `e2e/slice-20/S20-06.spec.ts` | the Sales star canvas: 15 → 17 lines |
| `e2e/slice-23/S23-06.spec.ts` | the naming text's hint (prototype 20's words) |
| `e2e/slice-24/S24-02.spec.ts` | the tab's box headings end with «Naming rules» (found by the first full run, part 15) |

Checked unchanged in CI's single-file run (round 1 of run 50090460582): S20's others, S22-05, S26-04, S26-08, S38-03,
S47-04, S49-04, S53-04, S4A-04, S4A-05, `fixes/show-during-animation`, S61-02, S62-01, S62-02.

**The full runs** (the workflow «E2E», 25 parts):

| Run | Commit | Wall clock | Passed / failed / skipped / flaky | Heap peaks (MB, part: peak) |
| --- | --- | --- | --- | --- |
| [50094049457](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50094049457) | `5273414` | 13.6 min (Playwright) | 1,311 / 1 (S24-02) / 17 / 0 | 1: 1,615, 2: 1,641, 11: 1,636, 16: 1,611, 19: 1,601; all others under 1,500 |
| [50097685963](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50097685963) | `57aabdb` | 24 min (16:12–16:36) | 1,312 / 0 / 17 / 0 | 1: 1,630, 16: 1,550, 9: 1,497, 3: 1,425; all others under 1,400 |

No part passed 1,700 MB, so the heap rule asks for no cut. Parts' times in the second run: 1: 18, 2: 20, 23: 12, 4, 6
and 19: 10, the others 4 to 9 minutes (parts 1 and 2 took 12 minutes in the first run: the runners' speed, not the specs).

## 21. Łukasz's answer to step 3, and step 4 (17 December 2026)

Step 3 accepted, with the template's example (`customer_number` as the business key) and Ctrl+click in all six places.

**The example.** No deliberate BK gap: every column the example classifies BK (CUSTOMER.CUST_NO, STATION.STATION_CD,
RENTAL.RENTAL_NO, BIKE.SERIAL_NO, BIKE_MODEL.MODEL_CODE) feeds an attribute marked as a business key, or a copy that
D-S1 (a) leaves out; a natural gap would mean unmarking a real business key and changing the story its Data Vault
reading, its documents and its catalog tell. «Show on canvas and model checks» says so in a note, with no place of its
own. The seed has the preset «Data warehouse» (`addExampleModel`: InfoMapper's four kinds; `addExampleStar`: the facts and
dimensions), written at the sign-off, so both baselines hold it too; every name follows it (`example-gaps`: no naming
and no BK line); `tests/example-seed.test.ts` checks the rows.

**Help.** Chapter C's guide «Naming rules» (`c_naming`, after «Metadata conventions», on the same tab), its "?" by the
box's title (`namingRules`, a term led by its guide); «Show on canvas and model checks» names the two new groups and
their buttons; «The panels and the object browser» has the sentence on Shift+click, Ctrl+click (Cmd+click) and the lasso
(D-S8 a); «Metadata conventions» relates to the new guide; `docs/help/README.md` lists it. 96 topics (34 guides).

**Portfolio.** InfoMapper's Today: «Naming rules the app checks, with “Rename to …”» (`asOf` is 17 December 2026 already).

**The bench (AC-9, D-S9): the bars are missed.** `npx tsx scripts/bench-checks.ts` on the laptop, 9 rounds, median:

| Model | Lines | The home, every entity, lines | The two groups' own time |
| --- | --- | --- | --- |
| Synthetic (slice 20's), no rules, no BK links | 5,391 | 53.0 ms (slice 20's bar 50 ms: 49.2 ms this morning, the laptop's spread) | – |
| Synthetic with the preset and BK links on every fifth column | 11,231 (bk 300, names 5,540) | **90.3 ms (bar 60 ms)** | **32.3 ms (bar 10 ms)** |
| Performance test with the preset | 800 (names 779) | 6.1 ms | – |
| The demo with the preset | 19 (bk 2, names 2) | 0.6 ms | – |

The split (InfoMapper's groups alone, 15 rounds, median, two rounds): the six old groups 30 to 39 ms; with the BK links
31 ms (the BK group about 1 ms); with the naming rules 59 to 60 ms (the naming group about 29 ms); both 58 to 61 ms. Of
the naming group: `judgeName` over the 23,000 attributes 12.7 ms (2.4 ms when every name fits: the proposals of the
5,540 breaking names are most of it), the lines' words of the 5,540 lines 3.6 ms; the rest is the items themselves.

The synthetic model is harsh on purpose: a quarter of its 23,000 names break a rule. Performance test, where every
attribute breaks the preset, stays at 6 ms. As the slice cycle says (6), step 4 stops here: no optimisation, ui:check,
docs or closing full run until Łukasz decides (D-S11).

- **D-S11 The bar.** (a) **Recommended:** keep the bars and make the naming group cheaper in a bounded way, then measure
  again: judge each distinct name once per kind and key facts (a map; real models repeat names such as `created_at` and
  the synthetic one repeats `Attr2`), and compute a proposal only when a line's words or its button are read (the marks
  and counts need only whether a name breaks a rule). (b) Raise the bars to what the sitting shows with room (the groups
  40 ms, the home 100 ms on the synthetic model), and keep Performance test's 6 ms as the reference. (c) Judge the
  synthetic model with a tenth of its names breaking instead of a quarter, as a more likely model, and keep the bars.

## 22. D-S11 (Łukasz, 17 December 2026) and the second sitting

**D-S11 (a):** make the naming group cheaper: each distinct name judged once per kind (a cache by name and rule set),
a proposal only where a line's words or its button are read; the marks and counts need only «breaks a rule». **Bars:**
the two new groups within 10 ms on the synthetic model; the whole project home within 10 ms of the same model without
rules, in the same sitting (replacing the fixed 60 ms); Performance test and the demo as a reference. If either is still
missed: stop and report the split, no further optimisation.

**Built:** `nameJudge` (`naming.ts`: `breaks` and `judge`, one map each, keyed by kind, key facts and name), `nameProblems`
(the problems without a proposal); `CheckItem.fix` is a function now, read by `lineOf` where a line is shown
(`CheckLine.fix` stays a value), so the marks and counts never build a proposal. Unit tests, lint and typecheck pass.

**The second sitting** (`npx tsx scripts/bench-checks.ts`, alone; the new comparison 15 rounds, median, interleaved):

| Synthetic model with the preset and BK links | With | Without the rules and links | Difference | Bar |
| --- | --- | --- | --- | --- |
| InfoMapper's eight groups | 55.5 ms | 30.0 ms | **25.6 ms** | 10 ms: **missed** |
| The whole home, lines included | 82.1 ms | 47.1 ms | **+35.0 ms** | +10 ms: **missed** |

Reference: Performance test with the preset 9.4 ms for the home (1.3 ms without), the demo with the preset 0.4 ms.

**The split** (two rounds, 15 runs each, median): InfoMapper's groups 30 to 31 ms with neither; with the BK links 31 to
34 ms (the BK group 1 to 2 ms); with the naming rules 52 to 53 ms (the naming group about 22 ms); both 53 ms. Inside the
naming group: `breaks` over the 23,000 attributes with a fresh cache 10.5 ms (2,561 distinct names: building each key
string and the map lookups cost about what the regular expressions cost, so the cache saved little; the loop with the key
facts alone 0.9 ms); the rest, about 11 ms, is making the 5,540 items with their closures. On the home, the 5,540 lines'
words and buttons add 8.3 ms. So the first sitting's 32 ms became 26 ms; the bars need under 10.

Step 4 stops here again (D-S11's rule): no ui:check, decisions, closing full run or migration commands yet.

## 23. D-S11's outcome: AC-9's bars (Łukasz, 17 December 2026)

No further optimisation. The synthetic model with a quarter of its names broken is a worst case; the cost is one item per
broken name and stays under what a person notices. **Bars, as regression guards on the synthetic model, measured in one
sitting with and without the rules:** the two new groups within **30 ms**; the whole project home within **+40 ms** of the
same model without the rules and under **100 ms** in total. Performance test and the demo are reference figures.

| Sitting (synthetic model with the preset and BK links) | The two groups' own time | The home with against without | The home in total |
| --- | --- | --- | --- |
| 1, before D-S11 (a) (§ 21) | 32.3 ms | – (90.3 ms; 53.0 ms the plain model) | 90.3 ms |
| 2, after D-S11 (a) (§ 22) | 25.6 ms | +35.0 ms (82.1 against 47.1) | 82.1 ms |
| 3, the guards (`bench-checks.ts`, alone) | **25.8 ms: met (30)** | **+31.9 ms: met (+40)** (87.7 against 55.8) | **87.7 ms: met (100)** |

The split stands as § 22 gives it: the BK group 1 to 2 ms; the naming group about 22 ms (deciding whether the 23,000
names break a rule 10.5 ms, making the 5,540 items about 11 ms); the 5,540 lines' words and buttons on the home 8.3 ms.
Reference figures in sitting 3: Performance test's home 1.2 ms, 9.6 ms with the preset (779 names break it); the demo's
0.3 ms, 0.4 ms with the preset. Slice 20's own bar on the plain synthetic model (50 ms) read 54.5 ms in sitting 3 (49.2
this morning on `dev`'s code, 53.0 in sitting 1): the laptop's spread, as Łukasz noted (49 to 53); on that model, without
rules or BK links, both new groups return at once.

## 24. The closing (17 December 2026)

**Docs:** `docs/decisions.md` (D-108 new; notes under D-19, D-75, D-78, D-106, D-107, AD-28, AD-33, AD-49),
`docs/data-model-v2.md` (`naming_rule`, the baseline content's naming rules), `docs/formats/model-v1.md` (revision 2),
`CLAUDE.md` (the slice's paragraph and «Naming rules» among the architecture notes), `docs/ideas.md` (five ideas),
`docs/help/README.md`.

**ui:check** (alone; `--only workspace-conventions,project-home,example-conventions`, every screen at 1280, 1440 and 1920 px
light and dark and at 390 px; a new screen `project-home-checks`: Order management with the preset in the check's file,
its BK and naming groups opened with their buttons): the conventions tab (the box with the preset) and the example's tab
have no finding at any width. The first sitting found the project home's lines squeezed beside a long «Rename to …» at
390 px (a line 16 px wide): the line now keeps at least 24rem and its name a third of it, and a button that does not fit
wraps under its line; the second sitting has no finding of its own. The four «small» targets at 1440 and 1920 px on every
project home are the labels' pins and links (`button-label-pin`, `link-project-label`), the same before this slice.
Reports: `.data/ui-check/slice-63-20261217-1814/`, `.data/ui-check/slice-63-checks-20261217-1817/`.

**The D-T list, as built (quoted for approval):**

- **D-T1 The naming functions.** One module, `src/domain/model/naming.ts`: Unicode letters (`\p{L}`, `\p{Lu}`, `\p{Ll}`)
  and digits (`\p{Nd}`); Title Case words separated by one space, each starting with an upper-case letter or a digit,
  acronyms passing; snake_case and UPPER_SNAKE lower-case or upper-case letters and digits in words joined by one `_`;
  camelCase and PascalCase a lower-case or upper-case letter first, then letters and digits; lower case no upper-case
  letter. A proposal splits the name into words at separators, case changes and acronyms, drops other characters and
  writes the words in the style; key suffixes are compared ignoring case and written in the style's case; a proposal is
  offered only when it differs from the name and passes every rule of its kind. Names only, never aliases.
- **D-T2 «Rename to …»** is the command `renameToProposal`: the proposal computed again on the server from the stored
  name and rules (one that changed meanwhile, or no proposal any more, is a stale version), a name taken refused as D-S2
  compares (entities within their level, attributes within their entity, concepts in the workspace, labels never), then
  the object's own command (`updateEntity`, `updateAttribute`, `renameConcept`, `updateRelationship`) in one change group,
  labelled «Rename {old} to {new}». One server action, `renameToProposalAction`, for the home and the panels; «Mark as
  business key» is `updateAttributeAction`'s `isBusinessKey`.
- **D-T3 The kinds.** InfoMapper's code knows `concept`, `entity`, `attribute`, `relationship`; InfoCube adds `fact` and
  `dimension` through the composition root (`src/compose/naming.ts`: `namingKinds`, `DATA_WAREHOUSE_PRESET`,
  `storeNamingKindOf`) and gives its entities' kind to InfoMapper's naming group through `ModuleChecks.namingKindOf`. The
  SQL CHECK and the local adapter's rule list all six (a stored value). A note under AD-33.
- **D-T4 Ctrl+click** is `addsToSelection(e, mac)` and `isMacPlatform()` in `src/ui/platform.ts` (`selectionModifier`,
  the platform read once per page), read by every place that read Shift for the selection: `CardNode`,
  `RequirementCardNode`, `useNotes`, the frame's name and body and the empty canvas's click and text-selection guard in
  `ModelCanvas`, and `Lasso`. (Proposed in `src/domain/canvas/`; built in `src/ui/`, beside the platform read, as one
  pure function with its tests.)
- **D-T5 model/v1** revision 2: `dictionaries.naming_rules` (each `kind`, `style`, `max_length`, `primary_key_suffix`,
  `business_key_suffixes` as a list), absent without rules, and its lists `naming_kind` and `naming_style` in
  `dictionaries.values` only then; `FORMAT_REVISION` 2 and the changelog's line; `changedAtTables` takes the table from
  the baseline content's tables; the import (`ldm/v1`) reads none.
- **D-T6 The import.** `namingWarnings` (`src/domain/ldm/plan.ts`): concepts, entities, attributes (key facts from the
  file's keys; a foreign key or a copy by style and length only) and relationship labels, judged as written (before
  `_IMP`), one warning per kind and broken rule with its count and three names; `LdmWorkspace.namingRules` from
  `ldmWorkspaceOf`. The instructions and the template list the rules in plain words (`namingRulesInWords`, InfoMapper's
  four kinds) before the naming text, and their example follows them (`followingRules`).
- **D-T7 The storage.** The table `naming_rule` (one live row per workspace and kind, `naming_rule_kind_ux`; made on a
  kind's first change, the page sending null for a kind without a row; the suffixes for attributes only, CHECK), in undo
  with no parent and a revert refusal (`NAMING_RULE_CLASH`), baseline «in» with the content's schema 2 (step 1 → 2:
  `namingRules: []`), `WorkspaceModel.namingRules`, the local file's format 19, one migration
  `20261217120000_naming_rules.sql`.
- **D-T8 The BK check.** `businessKeyItems` (`checks.ts`): the classification index's `has(column, "BK")` (built-in code),
  live inputs not retired, any status, the attribute's own mappings; primary keys, business keys, foreign keys and copies
  left out; `WHAT_STOPS.BK` names the check.
- **D-T9 (step 3, new) The lines' buttons.** `CheckItem.fix` (a function since D-S11, read by `lineOf`), drawn by
  `CheckFixButton` (`src/app/_panels/check-fix.tsx`) on its row's save chain with the line's version, one undo step;
  `HomeCheckLine.fix` on the project home (`standing === "full"`), the element panels' box (`p.editable`).
- **D-T10 (D-S11, new) The cost.** `nameJudge` judges each distinct name once per kind and key facts (`breaks` for the
  marks and counts), `judge` with the proposal only where a line's words or its button are read.

**Changed specs, unit tests and fixtures:** § 18 and § 20 list them; step 4 adds:

| Spec | Why |
| --- | --- |
| `e2e/slice-48/S48-01.spec.ts` | the registry's term `namingRules` is shown on the workspace home (S63-06), not in a panel |
| `e2e/slice-48/S48-03.spec.ts`, `slice-50/S50-01`, `slice-51/S51-01`, `slice-52/S52-01`, `slice-53/S53-01`, `slice-55/S55-01`, `slice-56/S56-01`, `slice-57/S57-01`, `slice-58/S58-01`, `slice-59/S59-03` | the help page lists 97 topic buttons (96 topics and chapter I's listing of H's last), with «Naming rules» |
| `e2e/slice-63/S63-06.spec.ts` | AC-8: the guide from the box's "?", its place after «Metadata conventions», the Ctrl+click sentence, the portfolio's line |

The first closing run ([50113346014](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50113346014), `8fcc185`)
failed on exactly these 11 (1,301 passed, 17 skipped); its heap peaks stayed under 1,700 MB (part 2: 1,685, part 19:
1,676, part 1: 1,646, part 11: 1,640).

**The closing full run:** [50117812621](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50117812621) on
`efc1a62`: 1,313 passed, 0 failed, 17 skipped, 0 flaky; 15 minutes (17:46 to 18:01), parts 3 to 11 minutes (part 1: 11, part
2: 10); heap peaks under 1,700 MB (part 2: 1,680, part 19: 1,612, part 1: 1,607, part 23: 1,558; the others under 1,530), so
the heap rule asks for no cut. CI and Schema passed on the same commit. A later commit that changes only Markdown keeps the
run valid.

## 25. The migration on `infomapper-dev` (Łukasz's step, not run by Claude Code)

Run from this branch's checkout (`slice/63-naming-rules`), whose `pg:` scripts know `naming_rule`, one at a time:

```
git switch slice/63-naming-rules
npm run pg:backup
npm run pg:migrate -- --dry-run
npm run pg:migrate
npm run schema:check -- --existing
npm run pg:backup
npx tsx scripts/kb-counts.ts .data/backups/pg/kb-<first backup's time>.json
npx tsx scripts/kb-counts.ts .data/backups/pg/kb-<second backup's time>.json
```

The dry run lists one file, `20261217120000_naming_rules.sql`. The first backup names `naming_rule` as a table the database
does not have yet and reads the rest; the second holds it, empty. The two counts must be equal in every table, with
`naming_rule` 0 in the second (KB has no rules until Łukasz sets them).

**`dev`'s code with the table added, before the merge:** it keeps working. The migration only adds a table (no column
changed or dropped, no data written); `dev`'s Postgres adapter reads its own list of tables (`MODEL_TABLES`) and never
reads or writes `naming_rule`, so the preview of `dev` behaves as before. Only `npm run schema:check -- --existing` run from
`dev`'s checkout would report the table as one its domain does not know; run it from this branch.

## 26. Manual review (Łukasz, on `dev` after the merge and the migration)

1. In a test workspace (not KB), Metadata conventions: the box «Naming rules» under the naming text, every kind Any.
   «Use a preset: Data warehouse»: the rules set, the count of names breaking them; Undo takes them back; set them again.
2. Change the attributes' style to camelCase and back with Undo; type `_key` as the primary key suffix and leave the field.
3. A project home: «Names that break the naming rules» with a proposal per line; «Rename to …» on one, its toast and Undo.
   Rename an attribute so its proposal is taken by a sibling: «… already has … Rename … by hand.»
4. «Business keys in the source, not in the model»: an attribute mapped from a BK column; «Mark as business key», Undo.
   The attribute panel shows the line in its box, with the button, and no separate note.
5. On a canvas: the "!" on those rows and the status bar's count; Ctrl+click two cards and a frame (the selection grows and
   shrinks), then Delete: the cards leave the canvas, not the model.
6. Import a model with names in other styles: the review's warnings, one per rule with three names; the names arrive as
   written. «Copy the instructions for AI»: the rules in plain words before the naming text.
7. Export the model: `dictionaries.naming_rules` and `format_revision: 2`.
8. The help: «Naming rules» from the box's "?", «Open in example» on the example's conventions tab (the preset, «Every
   name follows these rules.»).
9. KB only if Łukasz chooses: it has no rules until he sets them; its BK lines show at once.

## 27. Approval, migration, merge and acceptance (Łukasz, 18 December 2026)

- **Decisions approved** (Łukasz, 18 December 2026): D-108, the notes under D-19, D-75, D-78, D-106, D-107, AD-28, AD-33
  and AD-49, and D-T1 to D-T10 (§24), as written in `docs/decisions.md`.
- **The migration on `infomapper-dev`** (run by Łukasz from `slice/63-naming-rules`, §25): `pg:backup` before
  (`.data/backups/pg/kb-20261218-1510.json`, «Not in the database yet, so left out: naming_rule»), `pg:migrate -- --dry-run`
  (one to apply: `20261217120000_naming_rules.sql`), `pg:migrate` (applied), `schema:check -- --existing` (the schema
  matches the domain: 50 tables, Row Level Security on every table), `pg:backup` after
  (`.data/backups/pg/kb-20261218-1511.json`). Claude Code counted copies of both backups with `scripts/kb-counts.ts`
  (counts only, the copies removed): every table equal, 8,165 rows in each; `naming_rule` absent from the database before
  (named by the first backup) and 0 rows after. A backup file holds every table the code knows, empty where none, so the
  two files are byte for byte the same; the difference is the first backup's line. `pg:migrate -- --dry-run` afterwards:
  30 applied, 0 to apply.
- **The merge:** PR 186 merged into `dev` as `41795023da824239f704a25ee2260269f7b25b8d` (a merge commit), after checking that
  the branch contained `dev`'s head `4aa4291`, the decision texts were committed and CI's `check` and Schema's `migrations`
  and `smoke` passed on `6e19286`; the closing full run (run 50117812621 on `efc1a62`) counts for it, as only this document
  changed after it.
- **Acceptance:** Łukasz checked slice 63 on `dev` (18 December 2026): fine. The annotated tag `slice-63` is on
  `41795023da824239f704a25ee2260269f7b25b8d`.
