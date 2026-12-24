# Slice 67 – Primary keys are never empty, and «Link as a copy of…»

Status: **accepted for step 1** (24 December 2026). Scope decided by Łukasz on 24 December 2026, 10:34 and 11:53; acceptance
criteria AC-1 to AC-6 accepted 11:54 («Tak, akceptuję te kryteria»). Source: `claude/slice-67-keys-round.md`. **Path: small, no
migration, no prototype iteration;** Łukasz sees pictures from CI before the closing. Branch `slice/67-keys`, from `dev` after
slice 66's closing docs PR. PRD file: `docs/prd/slice-67-keys.md`; step 1 writes `docs/prd/slice-67-acceptance.md`.

**File in Łukasz's Downloads folder:** this PRD. Its SHA-256 is in the prompt.

**The laptop has 8 GB of RAM:** no e2e spec, part or dev server on the laptop; every e2e run in CI; locally lint, `npm test` and
`npm run typecheck`, one at a time; `ui:check` alone. Stop every process you started at the end of each step.

**The repository is public.** Nothing from the client's workspace KB (names, columns, definitions) goes into code, tests, docs or
commit messages. This PRD gives counts only.

## 1. Why

Slice 66 showed two causes of lines that are not the modeller's mistakes:

- **A new attribute may be empty, and stays so when it becomes a primary key.** So the app itself makes «Primary keys that may be
  empty»: 18 of KB's 51 unfinished things.
- **An existing foreign key cannot be linked to the key it stands for.** A link (`copied_from_attribute_id`) comes only from pasting
  or the import. A key with a name of its own, made by hand, is then reported by «Relationships without a copied key» although it is
  there, and «Optional keys against their relationship» cannot judge it. KB has 22 foreign keys without a link.

## 2. What to build

### 2.1 A primary key is never empty

- Marking an attribute as a primary key turns «Can be empty» off **in the same undo step**. While it is a primary key the box is off
  and disabled, and says why. Taking the mark away leaves «Can be empty» off.
- The rule lives in the domain, so every way that makes a primary key follows it: the panel, any menu, the import of a model.
- **Existing models do not change by themselves:** no migration and no silent correction. An attribute that is a primary key and may
  be empty today stays so until someone acts; every other edit of it must still work.
- **«Turn off for all»** on the kind «Primary keys that may be empty» of «Not finished yet»: turns «Can be empty» off for every line of
  the kind on this project's home, those behind «Show all» too. The button names the count. One undo step. Shown to those who may
  edit, not in an archived workspace. If a row changed meanwhile, the usual refusal, and nothing is written.

### 2.2 «Link as a copy of…»

- In the panel of a logical **foreign key that is no copy**, beside where a copy shows «Copied from …».
- It opens a dialog with the primary keys it may stand for: **those of related entities first** (the entity itself when it is related
  to itself), then a search over the other primary keys of the same level. Each line names entity, key and type.
- **Kept:** the attribute's id, name, alias, definition, order, «Can be empty», key marks, mappings, requirement links and labels.
- **Followed from then on,** as for a pasted copy (D-63): the data type with its parameters and Personal data. When they differ, the
  dialog says what changes, from what to what, before the click; it also names the copies of this attribute that change with it.
- **Never offered, and refused by the command:** the attribute itself, a key whose chain of originals leads back to it (a circle), an
  attribute of the other level, one that was deleted meanwhile.
- One undo step. «Stop following» undoes the link later, as today.
- Approved mappings: when the followed type changes, the same rule applies as when a type changes today; no new rule.

### Acceptance criteria (accepted)

- **AC-1** Marking a primary key turns «Can be empty» off in the same undo step; the box is off and disabled with its reason; taking
  the mark away leaves it off; the import follows the same rule.
- **AC-2** «Turn off for all»: every such key of the project's list, its count named, one undo step, rights as above.
- **AC-3** «Link as a copy of…» on a foreign key that is no copy: related entities' keys first, the rest by search; after it the panel
  shows «Copied from …»; one Undo takes it back.
- **AC-4** Everything in «Kept» is unchanged; a difference in type or Personal data is said before the click; no circle.
- **AC-5** A linked key ends its line in «Relationships without a copied key». On KB (counted by Claude and checked by Łukasz, never by
  Claude Code): linking changes no type for any of the 22 keys; after all are linked and the 18 primary keys corrected, «Optional
  keys against their relationship» shows 8 lines, each a real difference in the model.
- **AC-6** Help, the example, the checks (CLAUDE.md, «checks go with development») and the portfolio go along. No migration.

### Not in this slice

Linking several keys at once; finding the key automatically; linking an attribute that is no foreign key; changing a relationship's
cardinality from a check line; the dimensional level, unless step 1 finds it comes for free.

## 3. Data model

None. No table, column, migration, local format or model/v1 change.

## 4. Steps

Stop after each step; wait for Łukasz.

1. **Reconnaissance.** Copy this PRD into `docs/prd/`, check it with `cmp` and its SHA-256 (stop if it differs). Answer section 6 in
   `slice-67-acceptance.md`, with the final words of every new text. No application code.
2. **Build:** the domain rules and commands with unit tests on both adapters; the panel, the dialog and the button; the specs in
   section 5; a draft PR; the full run in CI; pictures from CI on demo data: the disabled box, the dialog without and with a
   difference, «Turn off for all».
3. **Help, example, closing:** the topics; D-113 new, notes under D-63 and D-112; the D-T proposals quoted in full; the idea removed
   from `docs/ideas.md`; the portfolio; `ui:check` of the attribute panel and the dialog, alone; typecheck; the full run; the manual
   review steps. **Stop.** Merge only on Łukasz's command, then his check on `dev`, then the tag `slice-67`.

## 5. Acceptance criteria for the tests

| ID | Criterion |
| --- | --- |
| S67-01 | AC-1: marking a primary key and its Undo; the disabled box; the mark taken away. |
| S67-02 | AC-2: «Turn off for all» with more than 20 lines, its Undo; not shown to a reader. |
| S67-03 | AC-3 and AC-5: a foreign key with its own name is linked, «Copied from …» shows, its check line is gone; Undo brings it back. |
| S67-04 | AC-4: a key of another type: the dialog says what changes, and it does; the mappings are kept; a circle is not offered. |

## 6. Questions for step 1

- **Q1** Every place that sets `is_primary_key` or `is_nullable` (panel, menus, paste, import, seeds, undo, baselines), and how each
  follows 2.1. Does the rule hold at the dimensional level too, where a surrogate key exists, and does anything there break?
- **Q2** The import: a file that says a primary key may be empty: corrected with a warning, or refused? And the export and import of a
  model that still holds such keys.
- **Q3** «Turn off for all»: the command, the scope it is given (ids and versions, or the project), its limits and its undo label.
- **Q4** The link: a command of its own or a case of `updateAttribute`; the guard against a circle now that F17's reason («a link is
  set only on a new row») no longer holds; every reader that relies on it.
- **Q5** What following changes at the moment of linking: copies below, approved mappings, dimensional mappings, D-51 and D-56.
- **Q6** The dialog: which existing picker it reuses; where the action stands in the panel; the order of the list.
- **Q7** The checks: which groups' lines change on the three seeds, and whether any check's rule should change with this slice.
- **Q8** Every place where this PRD is wrong or costs more than it assumes; the earlier specs touched; risks; the plan.
