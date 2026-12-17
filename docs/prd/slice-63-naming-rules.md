# Slice 63 – Naming rules, the business key check and Ctrl+click

Status: **proposed** (17 December 2026). Round N (N1 to N10) accepted by Łukasz on 17 December 2026, 14:55 («Zgadzam się z
rekomendacjami»); prototype iteration 20 accepted 15:22 («wygląda to bardzo fajnie»), with Claude's three choices inside N4;
acceptance criteria AC-1 to AC-9 accepted 15:26 («Akceptuję»). Source: `claude/naming-checks-decision-rounds.md`. **The path is
an assumption: full, with a migration** (the rules are stored per workspace, step 1 decides how). Branch
`slice/63-naming-rules`, from `dev` (with the tag `slice-62`). PRD file: `docs/prd/slice-63-naming-rules.md`; step 1 writes
`docs/prd/slice-63-acceptance.md`. **The slice number is an assumption.**

**Files in Łukasz's Downloads folder:** this PRD and the prototype iteration 20, `infomapper-infocatalog-prototype.html`, which
replaces `docs/prototype/infomapper-prototype-with-sources.html` (The slice cycle, 3). SHA-256 of both: given in the prompt.

**The laptop has 8 GB of RAM:** no e2e spec, part or dev server on the laptop, except one dev server alone for a manual check;
every e2e run in CI; locally lint, `npm test` and `npm run typecheck`, one at a time; `ui:check` alone. Stop every process you
started at the end of each step.

## 1. Why

Slices 61 and 62 let a model leave the app as a file and come back from a file, typically written by an AI agent. Łukasz's own
export of the demo (17 December) showed what an agent finds in seconds; the app already checks most of it (D-75: duplicate
names, keys copied without a relationship, relationships without a copied key), but not two things: **a source column marked as a
business key (BK) whose attribute is not a business key** (it matters for Data Vault 2.0: hubs come from business keys), and
**the workspace's naming conventions**, which are plain text that "nothing checks yet" (D-78). Models made by AI agents make the
second urgent: many names, written in many styles. And on Windows a modeller selects several cards with **Ctrl+click**, as in
Explorer and Enterprise Architect; the canvas knows only Shift+click.

## 2. What to build

### Decisions (round N, all as Claude recommended)

- **N1** Ctrl+click on Windows and Linux, Cmd+click on a Mac, toggles an item in the canvas selection exactly as Shift+click;
  Ctrl+click on a Mac stays the toolbox (D-19).
- **N2** A new model check (Normal): a logical attribute mapped from a column classified BK, that is neither a business key nor a
  primary key; in every workspace, not only in Data Vault 2.0 mode (BK is a general built-in classification); every mapping
  status counts.
- **N3** The rules live in the Metadata conventions tab, in a box «Naming rules» under the naming conventions' text; the text stays
  (for people, documents and the AI instructions: what rules cannot say, such as singular names).
- **N4** A rule per kind of name: concepts, entities, attributes, relationship labels, and with InfoCube facts and dimensions;
  never source tables and columns. A **style** (Any, Title Case, snake_case, camelCase, PascalCase, UPPER_SNAKE, lower case); for
  attributes a **primary key suffix** and **business key suffixes** (several); an optional **maximum length**. No regular
  expressions. **Claude's three choices, accepted with the prototype:** (a) key suffixes are checked at the logical level only (a
  dimension's surrogate key keeps its own convention, e.g. `_key`); (b) a primary key ending with a business key suffix (a natural
  key such as `country_code`) passes the primary key rule; (c) the BK check leaves primary keys out.
- **N5** A broken rule is a model check line (Normal) wherever model checks show (D-75): the project home's list, the "!" on the
  card's header or the row, the status bar's count, the panels; it names the rule and proposes a name («attribute name breaks
  snake_case; e.g. customer_id»); it never blocks a save.
- **N6** «Rename to {name}» on each line with a proposed name, one undo step; refused when the name is taken where names must be
  unique (the line's toast says so). «Fix all» is later.
- **N7** A new workspace has no rules (every kind Any), so nothing changes for existing workspaces; «Use a preset: Data
  warehouse» sets: Title Case for concepts, entities, facts and dimensions; snake_case for attributes, primary keys ending `_id`,
  business keys ending `_number` or `_code`; lower case for relationship labels. «Clear the rules».
- **N8** The import (slice 62): the AI instructions and the template list the rules in plain words before the free text; the
  review warns once per broken rule with its count and three names; names are imported as written.
- **N9** model/v1 carries the rules in `dictionaries.naming_rules` (an added field within v1; `format_revision` 2).
- **N10** Help: a guide «Naming rules» in chapter C with a "?" by the box's title; the BK check named in the model checks' topic;
  Ctrl+click in the canvas selection topic; the example gets the preset matching its own conventions text; the portfolio's line.

### Acceptance criteria (accepted)

- **AC-1 Ctrl+click.** On Windows and Linux Ctrl+click toggles a card, a frame, a note or a requirement card in the selection as
  Shift+click does; on a Mac Cmd+click does, and Ctrl+click still opens the toolbox (D-19). Delete removes the selection from
  the canvas as before (D-97).
- **AC-2 The BK check.** «Business keys in the source, not in the model» wherever model checks show (the project home, the "!"
  on the row, the status bar, the panel), for a logical attribute that is neither a business key nor a primary key and is mapped
  from a column classified BK. On the demo: `Customer.customer_number` and `Sales Order.order_number`.
- **AC-3 The rules.** The box «Naming rules» in Metadata conventions, under the naming text: per kind a style, for attributes
  the primary key and business key suffixes, an optional maximum length. Owners, admins and modelers change them, each change
  one undo step; reviewers, readers and an archived workspace see them read only. A new workspace has none; «Use a preset: Data
  warehouse» sets them in one step.
- **AC-4 Broken rules and «Rename to …».** Every live name that breaks a rule is a Normal model check line with the rule and a
  proposed name (N4's three choices applied); «Rename to …» renames in one undo step, refused with the reason when the name is
  taken; only those who may edit see the button.
- **AC-5 Import and AI.** The AI instructions and the template list the rules in plain words; the import's review warns once per
  broken rule, with the count and three names; the import renames nothing by itself.
- **AC-6 Export.** model/v1 carries the rules in `dictionaries.naming_rules`, `format_revision` 2, a line in the changelog; a
  workspace without rules exports the same bytes as before (apart from `format_revision`, if step 1 shows it must change).
- **AC-7 Answers inside the model export dialog.** Its refusal («The export did not work. Try again.», «That baseline no longer
  exists…») shows inside the dialog, never only as a toast under it (D-107's rule; a note under D-106).
- **AC-8 Help and the example.** The guide «Naming rules» in chapter C with its "?"; the BK check and Ctrl+click in the existing
  topics; the example's workspace gets the preset that matches its conventions text, and every name of the example that breaks it
  is either renamed in the seed or kept as a deliberate gap named in the topic (step 1 proposes which); the portfolio's line.
- **AC-9 Nothing breaks.** The full run passes; the checks on Performance test stay within D-75's budget (a page computes the
  marks and counts in the browser once per data version); step 1 proposes a bar.

### Claude's technical calls (step 1 checks them)

- **The rules as rows**, not a JSON blob (AD-18): e.g. a table `naming_rule` (one row per workspace and kind: `kind`, `style`,
  `max_length`, `pk_suffix`, `bk_suffixes` as text) with CHECK lists, in undo, baseline flag "in" (a baseline's model/v1 then holds
  the rules of its moment); or columns on an existing table if step 1 finds a better home. Step 1 decides and says why.
- **The check is pure domain:** `src/domain/model/naming.ts` (styles, `fits`, `styled`, the proposal, the suffix rules) and a new
  group in `src/domain/model/checks.ts` (`CHECK_TEXTS`, `text()` only where shown), so the canvas page, the homes and the import
  read one rule. The proposal function is shared by the check, the import's warnings and the instructions' plain words.
- **«Rename to …»** goes through the existing rename commands (entity, attribute, concept, relationship label), never a new write
  path; their uniqueness refusals are the ones shown.
- **The BK check** reads the classification index the app already builds (D-57), by the built-in code `BK`, so a renamed BK keeps
  working and a removed one is absent.
- **Ctrl+click** is the canvas's existing toggle with one more modifier, by platform as D-19 reads it.

### Not in this slice

«Fix all» for a rule; regular expressions; singular names; rules for source tables and columns; an organization's default rules
(D-78's "later"); naming rules per stereotype (D-79's "later"); a rename that also renames copies or mappings' texts.

## 3. Data model

Expected: one new table (or columns) for the rules, one migration, `pg:backup` before `pg:migrate` (Łukasz's step, one at a
time). Step 1 confirms the shape, the undo registration, the baseline flag, the model/v1 field and the local file's format.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 3 and at the closing, in CI.

1. **Reconnaissance.** Copy this PRD into `docs/prd/` and the prototype over `docs/prototype/infomapper-prototype-with-sources.html`;
   check both with `cmp` and SHA-256 (stop if either differs). Answer section 6 in `slice-63-acceptance.md`. No application code.
2. **The domain and the data:** the rules' storage and migration, the commands (set a rule, the preset, clear), the naming rule
   functions, the two check groups, the proposal; unit tests (every style both ways, the suffixes, N4's three choices, the
   demo's and the example's lines, a taken name refused); model/v1's field and `formats:build`.
3. **The screens:** the conventions box, the lines with «Rename to …» on the home and in the panels, the "!" and the status bar,
   Ctrl+click, the import's warnings and the instructions, the model export dialog's answer inside it; specs in CI; full run.
4. **Help, example, portfolio, closing:** the guide and its "?", the existing topics, the example's preset and its names, the
   portfolio's line, the bench for AC-9, `ui:check` of the conventions tab and the home's checks (alone); typecheck; the full run;
   docs (D-108 new: naming rules and the BK check; notes under D-15 or D-19 for Ctrl+click, D-75, D-78, D-106, D-107; AD-51 if
   the storage needs one; the D-T proposals); the manual review steps. **Stop.** Merge only on Łukasz's command; `pg:backup` and
   `pg:migrate` by Łukasz before his review on `dev`; then the tag `slice-63`.

## 5. Acceptance criteria for the tests

| ID | Criterion |
| --- | --- |
| S63-01 | AC-1: Ctrl+click toggles a card and a frame on Windows and Linux; Delete removes the selection from the canvas. |
| S63-02 | AC-2: the BK lines on the demo, on the home, the row's "!", the status bar and the panel. |
| S63-03 | AC-3: the box for an editor and read only for a reader and in an archived workspace; the preset; a change and its Undo. |
| S63-04 | AC-4: a broken name's line, «Rename to …» and its Undo; a taken name refused; no button for a reader. |
| S63-05 | AC-5 and AC-6: the import's warnings and the instructions with rules; the export's `naming_rules`. |
| S63-06 | AC-7 and AC-8: the export dialog's refusal inside it; the help topic, its "?", the example's preset, the portfolio. |

**Manual review** (Łukasz, on `dev` after the merge and his migration): in a test workspace set the preset, read the lines on a
project home, rename one with «Rename to …» and undo it; check the BK lines; import a file with names in other styles and read
the warnings; export and find `naming_rules`; Ctrl+click two cards and press Delete. In KB only if he chooses: KB has no rules
until he sets them.

## 6. Questions for step 1

- Q1 The rules' storage: a table or columns, the CHECK lists, undo (one step per change, the preset one step), the baseline flag,
  the local file's format, the migration, model/v1's `naming_rules` and `format_revision`.
- Q2 The naming functions: the styles' exact definitions (digits, acronyms such as `CRM Customer`, Polish and German letters,
  spaces in Title Case), the proposal's rules, and what happens when the proposal is the same as the name.
- Q3 The checks: where the two groups go in `checks.ts`, their texts, which names count at which level (facts' and dimensions'
  attributes: style only), relationship labels' roles (D-68's role names: in or out?), the cost on Performance test.
- Q4 «Rename to …»: which commands, where names must be unique (entities, attributes within an entity, concepts; labels not), the
  refusal's words, the button's rights; on the canvas page and the homes.
- Q5 The BK check: the classification index, a mapping's statuses, retired and missing columns, a calculated attribute.
- Q6 Ctrl+click: the canvas's handlers that toggle today (cards, frames, notes, requirement cards, the lasso with a modifier),
  the platform test, e2e on Linux.
- Q7 The import and the instructions: where the warnings and the plain words come from (one function with the check).
- Q8 Every difference between the prototype 20 and the app this slice touches (the conventions tab, the checks' lines, the
  panels); the example's names against the preset; the help topic's texts; risks; the path; the full run's parts and heap.
