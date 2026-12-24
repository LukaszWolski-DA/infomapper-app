# Slice 66 – More model checks, and what is not finished yet

Status: **accepted for step 1** (24 December 2026). Round C (C1 to C10) and acceptance criteria AC-1 to AC-7 accepted by Łukasz
on 24 December 2026, 07:35 («OK, akceptuję»). Source: `claude/model-checks-decision-rounds.md`; stage 3 of the agent roadmap.
**Path: no migration, no new table, no prototype iteration** (the new list reuses the project home's look). Branch
`slice/66-model-checks`, from `dev` (`4b8d724b` or later). PRD file: `docs/prd/slice-66-model-checks.md`; step 1 writes
`docs/prd/slice-66-acceptance.md`.

**File in Łukasz's Downloads folder:** this PRD. Its SHA-256 is in the prompt.

**The laptop has 8 GB of RAM:** no e2e spec, part or dev server on the laptop, except one dev server alone for a manual check;
every e2e run in CI; locally lint, `npm test` and `npm run typecheck`, one at a time; `ui:check` alone. Stop every process you
started at the end of each step.

**The repository is public.** Nothing from the client's workspace KB (names, columns, definitions) goes into code, tests, docs or
commit messages. This PRD gives KB's counts only.

## 1. Why

The app checks a model as it stands (D-75, D-77, D-108: 13 groups). A second set of rules lives outside it: a script in the
Claude skill `infomapper-modeling` that reads an export. It found real errors the app does not show, such as a key loaded from
the wrong column. Outside the app it cannot follow the app's changes, needs an export, and works only in Claude.

This slice moves the useful rules into the app. The modeller sees them while modelling, an agent gets the same answers through
`get_model_checks`, and the script then leaves the skill. The rules that misfire, or need judgement, are not moved.

## 2. What to build

Two kinds of findings, kept apart:

- **Errors:** something is modelled wrongly. They behave as today's model checks do, everywhere.
- **Not finished yet:** something is missing. In a model in progress there are many and that is normal, so they never mark a card.

### 2.1 Errors: six new groups

Titles are proposals; step 1 brings the final words (title, short, hint, detail) for approval.

| Group | Severity | Reported when | Not reported when |
| --- | --- | --- | --- |
| **E1 Types that do not fit** | High | `checkMappingTypes` says a logical mapping's input does not fit its attribute (type, length, digits) | a transform with a rule; the function decides, no second rule is written |
| **E2 Keys loaded from the wrong table** | High | (a) a copy, followed to the end of its chain (`keyOfCopy`), stands for a **primary key** of entity P; its input column has a declared foreign key to a table that does not load P, and the column's own table does not load P either. (b) a primary key that is no copy reads a column that is a foreign key and not a primary key in its table, **and** the entity is also loaded from another table | the chain ends at an attribute that is no primary key; P has no mapping yet; the entity is loaded only from that one table |
| **E3 Rules that cannot run** | High | a rule has a searched CASE with a bare value (`CASE WHEN x = -1 THEN 1 WHEN 0 THEN 0 END`), or `CASE(` where `CAST(` was meant; in mappings and calculations | any other rule, a rule in plain words included |
| **E4 A direct mapping with a rule** | Normal | a mapping of kind direct keeps a rule text | – |
| **E5 Optional keys against their relationship** | Normal | a foreign key copy may be empty and the one side's minimum is 1, or it may not be empty and the minimum is 0 | the copy is part of the primary key and may be empty (2.2 lists it); a relationship of an entity to itself; 1:1 and many-to-many, as D-75 |
| **E6 Fact keys and dimensions (InfoCube)** | High / Normal | High: a fact's dimension key has no dimensional mapping and is not calculated. Normal: a dimension that is not a junk dimension has no business key | – |

E6's two rules are two groups of InfoCube's own (`cubeChecks`). InfoMapper's file never names a module.

### 2.2 Not finished yet: one list, seven kinds

| Kind | Reported when |
| --- | --- |
| **U1 No source** | a logical attribute is neither mapped nor calculated, or every input column of its mappings has left the source |
| **U2 No data type** | an attribute has no data type, if the app can hold that (step 1) |
| **U3 No definition** | a logical attribute or an entity has none. A short definition is not reported |
| **U4 No primary key** | a logical entity has none |
| **U5 A primary key that may be empty** | a logical primary key has «Can be empty» on |
| **U6 A dictionary with only an id** | an entity with the stereotype `dictionary` has no attribute besides its keys |
| **U7 «Not additive across» is empty** | a semi-additive measure has no note (InfoCube) |

**Where it shows.** On the project home, after Model checks, one section «Not finished yet»: shut at first, one line with its count;
opened, its kinds with their counts and lines, 20 per kind and «Show all» as today (`CheckFold`, D-35). A line opens its element
as a check line does. It has no severity word, no mark on cards or rows, no part in the status bar, in the panels or in the
home's «n model checks».

### Decisions (round C)

- **C1, C3** errors everywhere; unfinished things in their own list on the project home and for the agent.
- **C4, C6** nothing is dismissed or accepted; an attribute left without a source on purpose stays in U1. A stored «Accepted, with a
  reason» is a later slice if KB shows the need.
- **C5** only the two SQL patterns of E3: the app does not know the target platform, and rules in words are allowed.
- **C7** the aim is not the script's exact output: each difference is explained.
- **C8** checks go with development: a line in `CLAUDE.md` beside those for the help and the portfolio.
- **C10** the corrections after KB was measured (E2's conditions, E4, U5 and U7 in the list, no weak definitions).
- C2, C5, C7 and C9 are Claude's technical calls, quoted for Łukasz's approval at the closing.

### Acceptance criteria (accepted)

- **AC-1 Errors.** The new groups show where today's checks do: the project home, the "!" on cards and rows, the status bar, the
  details panels. A click opens the element.
- **AC-2 Not finished yet.** Section 2.2's list, shut at first, with its count and its kinds; a click opens the element; nothing on
  cards, in the status bar or in the count of model checks.
- **AC-3 Up to date.** On a canvas a corrected element loses its mark without a reload; on the home its line is gone at the next
  opening. A check stores and changes nothing.
- **AC-4 The agent sees the same.** `get_model_checks` returns the errors and, marked apart, the unfinished things.
- **AC-5 KB.** On KB's state of 21 December 2026, over the whole model: **4 new errors** (E2 1, E4 1, E5 1, dimension without a
  business key 1; E1, E3 and fact keys 0) and **45 unfinished things** (U1 3, U2 0, U3 8, U4 0, U5 18, U6 3, U7 13), or each
  difference explained. Claude checks it on Łukasz's export and Łukasz on `dev`; Claude Code never does. The home counts only the
  entities on its project's canvases, so its numbers can be lower.
- **AC-6 Speed.** Measured before and after on the synthetic model and on Performance test (`scripts/bench-checks-browser.ts` and
  slice 63's bench). The list of 2.2 is not computed on a canvas page. Step 1 proposes the bars. A missed bar stops the step and
  comes back with options, as D-S11 in slice 63.
- **AC-7 The rest goes along.** Help topics and the example updated; the line in `CLAUDE.md`; today's 13 groups give the same
  lines as before.

### Claude's technical calls (step 1 checks them)

- **Same machinery.** The errors are new groups in `infoMapperGroups` and `cubeChecks`, built from the lookup already there, words
  only in `text()`. Relationships' and source tables' indexes are built once, one pass each, nothing quadratic.
- **The unfinished list is its own pure function** beside `modelChecks`, with an extension point for a module's kinds (U7),
  called by the home and by the agent's tool only, never by `pageCheckIndex`.
- **One rule, one place.** E1 calls `checkMappingTypes`; the mapping panel and InfoDocumenter's readiness section read the same
  function. If readiness has its own words for «no definition» or «not fed», step 1 says whether they can share a function.
- **The agent's answer.** An added field in `get_model_checks` for the unfinished things, with its own counts; the size limit holds
  and a kind can be asked for alone. Today's `groups` and `checks` keep their shape.

### Not in this slice

Dismissing a finding; «Fix» buttons on the new lines; a change of the app's default «Can be empty» for a new primary key; source
checks (classifications, ordinals, personal data by name); a row filter missing on some mappings; two normalisations of one key;
history columns of a dimension; a fact without a primary key; other SQL patterns; checks while typing (stage 5).

## 3. Data model

None. No table, column, migration, local format or model/v1 change. No `pg:migrate`.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2.

1. **Reconnaissance.** Copy this PRD into `docs/prd/` and check it with `cmp` and its SHA-256 (stop if it differs). Answer section 6
   in `slice-66-acceptance.md`. No application code.
2. **The domain:** the groups, the unfinished list, `get_model_checks`; unit tests with a reported and a not reported case for every
   row of 2.1 and 2.2; the contract tests of the agent's tool on both adapters; a test that today's 13 groups give the same lines
   on the demo and the example; the bench. Full run.
3. **The screens:** the home's section, the marks, status bar and panels for the new groups; specs in CI. Full run.
4. **Help, example, closing:** the topics; the example's gaps; the line in `CLAUDE.md`; the portfolio's data file and its date;
   `ui:check` of the project home (alone); typecheck; the full run; docs (D-112 new, notes under D-75, D-77 and D-111; an AD only if
   step 2 needed one; the D-T proposals quoted in full; `docs/ideas.md` with what this slice left); the manual review steps.
   **Stop.** Merge only on Łukasz's command, then his check on `dev`, then the tag `slice-66` on the merge commit.

## 5. Acceptance criteria for the tests

| ID | Criterion |
| --- | --- |
| S66-01 | AC-1: a mapping whose type does not fit gives a line on the home, a "!" on the row, a count in the status bar and a line in the panel; the click opens it. |
| S66-02 | AC-1: a key loaded from the wrong table, and an optional key against its relationship; both corrected on the canvas, the marks go without a reload (AC-3). |
| S66-03 | AC-1 with InfoCube: a fact key without a mapping and a dimension without a business key; nothing of either while InfoCube is off. |
| S66-04 | AC-2: the section shut at first, its count, its kinds, «Show all», a click; no "!" and no change of the status bar's count for an attribute without a definition. |
| S66-05 | AC-2: a reader sees the same list; with nothing unfinished the section says so. |

AC-4 and AC-6 are covered by contract tests and the bench, not by e2e.

**Manual review** (Łukasz, on `dev` after the merge): open a KB project's home, read the new error lines and open one; open «Not
finished yet» and one of its lines; correct one thing on a canvas and see its "!" go; open the help topic from its "?".

## 6. Questions for step 1

- **Q1 The groups:** their ids, places in the order, final words, marks and panels; does E4 stand alone or with E3? Can a direct
  mapping keep a rule through every command, or only from older data and imports?
- **Q2 E2's data:** source relationships and the table that loads an entity in the page's model and in the agent's snapshot;
  composite foreign keys; retired and missing columns; which mapping statuses count.
- **Q3 E5:** the minimum of a relationship's end in the stored model; what the example and the demo report.
- **Q4 E6 against `factHints`:** a fact key that carries no dimension is a hint already. Never two lines for one cause.
- **Q5 U1 to U7:** can an attribute have no data type? U1 against Model consistency's lines for columns that left the source: say
  which one keeps the case. U6's exact rule.
- **Q6 InfoDocumenter:** the readiness section lists every model check group, so the new errors reach existing documents. Say what
  changes in the demo's, the example's and a generated version's documents, and whether that is wanted.
- **Q7 The example and the demo:** every new line they would show, and for each: correct the seed, or keep it as a deliberate gap
  named in its topic (`src/compose/example-gaps.ts`). Does «Not finished yet» follow the same rule?
- **Q8 The agent:** the shape of the added field, the size limit, the tool's description.
- **Q9 Speed:** today's figures on the synthetic model and Performance test, the bars proposed, the canvas and the home apart.
- **Q10** Every place where this PRD is wrong or costs more than it assumes; the earlier specs each step touches; risks; the plan.
