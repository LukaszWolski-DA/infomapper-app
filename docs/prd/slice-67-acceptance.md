# Slice 67 – Primary keys are never empty, and «Link as a copy of…»: acceptance

Step 1 (reconnaissance), 24 December 2026, on `slice/67-keys` from `dev` at `6cc91bd5`. No application code. This document is
the PRD (`docs/prd/slice-67-keys.md`) checked against the code, `docs/decisions.md` (D-51, D-56, D-63, D-75, D-107, D-112) and
slice 66's acceptance doc. Łukasz answers before step 2.

**Fact** means read in the code or printed by a run. **Assumption** means not proven; each one says how step 2 settles it.
KB was not opened: its numbers here are the PRD's.

## 0. The files and the start

| Check | Result |
| --- | --- |
| The tag `slice-66` | exists, on `e738fef0` |
| Its closing docs PR | [LukaszWolski-DA/infomapper-app#197](https://github.com/LukaszWolski-DA/infomapper-app/pull/197), merged into `dev` (`6cc91bd5`) |
| `docs/prd/slice-67-keys.md` against the file in Downloads | `cmp`: equal; SHA-256 `41d79bd94f6094b301e9363ef38c3a5f9a6fad6fbdba047eee6182e6bbf6292c`, as given |

## 1. The findings that change the PRD

1. **AC-5 does not hold for a key that is itself a copy.** «Relationships without a copied key» compares with the key at the *end* of
   the chain of copies. When the chosen primary key is itself a copy of another key (an identifying relationship), the linked
   key's line stays, and «Keys copied without a relationship» may add one. Pasted keys have the same fault today (Q7, D-S3).
2. **«The box is off and disabled» contradicts an older primary key that may be empty.** Its box is *on*. Disabled, nobody could turn
   it off in the panel, which is what «Not finished yet» asks for (D-S1).
3. **Undo and Redo can close a circle that the command refuses.** Undo history is per person: Łukasz links A to B and undoes; Anna
   links B to A; Łukasz presses Redo. Nothing in undo stops it today (Q4, D-T4).
4. **«Turn off for all» can make new check lines.** «Optional keys against their relationship» leaves a copy alone while its original
   may be empty too. Once the primary key is corrected, the copy is judged (Q3). This is right, and AC-5's «8 lines» already
   assumes it, but the button's effect is wider than its label.
5. **The home does not know the lines behind «Show all».** The page has the first 20 lines and no versions (Q3, D-T5).
6. **A disabled button cannot explain itself by a tooltip** in every browser. The reason must be a visible text (D-T7).
7. **A small file rule already corrects itself.** The export leaves `nullable` out for a primary key that may be empty, and the import
   reads its absence on a primary key as «not empty». Only an explicit `nullable: true` gets through today (Q2).

## 2. Q1 – Who sets «Primary key» and «Can be empty»

**Facts.** Attributes only; a source column's `is_primary_key` and `is_nullable` describe the source and are outside the rule.

| Place | File, function | Today | With the rule |
| --- | --- | --- | --- |
| The panel's `Flags` | `attribute-panel.tsx` → `updateAttribute` (`src/domain/commands/attribute.ts`) | sets either flag, no link between them | **the rule goes here** |
| «Mark as business key», «Rename to …» | `check-fix.tsx`, `renameToProposal` (`naming.ts`) → `updateAttribute` | neither flag | nothing changes; must work on an older key |
| New attribute, «Add attribute below» | `addAttribute` | no key, may be empty | unchanged |
| Paste | `pasteAttribute` | no primary key; «Can be empty» as the original's | unchanged |
| An attribute from a column | `createAttributeFromColumn` (`attribute.ts` l. 398) | no key; as the column | unchanged |
| The model import | `planLdm` (`src/domain/ldm/plan.ts` l. 326) → `importModel` (`model-import.ts` l. 120) | takes `nullable: true` on a key | corrected in the plan (Q2) |
| InfoCube: a fact's key | `addKey` (`src/modules/infocube/domain/commands.ts`) | no primary key, not empty | unchanged |
| InfoCube: «Create dimension from this…» | `src/modules/infocube/domain/mappings.ts` l. 775 | the surrogate key: primary, not empty | follows the rule already |
| Seeds (demo, Performance test, example, star) | `seed-model.ts`, `seed-large.ts`, `src/data/example/seed.ts`, InfoCube's | no primary key may be empty (counted: 0 in plain, demo, example, synthetic) | unchanged |
| Undo, Redo | `revertChangeGroup` (`undo.ts`) | writes the earlier row back | unchanged: Undo of the mark brings «Can be empty» back, Redo turns it off |
| Baselines | `src/domain/baseline/` | immutable | unchanged; Compare lists both fields as today |

No canvas menu sets a primary key (searched for `isPrimaryKey`: the panel and the command only).

**The rule in `updateAttribute`:**

- `isPrimaryKey: true` on an attribute that is none also writes `is_nullable: false`, one row, one undo step.
- `isNullable: true` on an attribute that is, or becomes, a primary key is refused (text in § 11).
- `isPrimaryKey: false` leaves `is_nullable` as it is.
- Every other field of an older key that may be empty saves as today, and the row is not corrected on the way.
- `isNullable: false` on such a key is allowed.

**The dimensional level.** Fact: the rule is in the one command both levels use, and nothing there breaks. Surrogate keys are made not
empty; the unknown member reads the primary key only for its default (`unknown-member.ts`). «Primary keys that may be empty» lists the
logical level only (`unfinished.ts`), so the button is about logical keys.

**Documents and InfoCatalog.** Fact: a document already prints «no» for a primary key whatever the flag says
(`src/modules/infodocumenter/domain/builders.ts` l. 113, 178); InfoCatalog prints the stored flag.

## 3. Q2 – The import and the export

**Facts.**

- `planLdm`: `nullable: a.nullable ?? !a.primaryKey`. An absent `nullable` on a primary key is «not empty»; an explicit `true` passes.
- `docs/formats/ldm-v1.md` l. 23 and `format.ts` l. 35 say the same. The instructions for an AI agent say «`nullable: false` is implied».
- The export (`src/domain/export/write.ts`, `attribute`) writes `nullable` only as `false`. An older key that may be empty therefore leaves
  as `primary_key: true` without `nullable`: right in `model/v1`, where absent means `true`.
- So exporting and importing such a model already corrects it, silently.

**Proposal: corrected, with one warning that names the attributes; never refused** (D-S2). It is what the file's other defects of this size get
(`PLAN_TEXTS`), and the correction loses nothing a primary key may have. The silent case stays silent: an absent field cannot be told from
a file by hand that follows the documented default. `model/v1` does not change, nor its revision.

`docs/formats/ldm-v1.md` gets one sentence. **Assumption:** the schema and example files stay the same, since the shape does not change; step 2
settles it with `tests/model-export.test.ts`.

## 4. Q3 – «Turn off for all»

**Facts.**

- The kinds come from `projectUnfinished` (`src/app/_lib/project-checks.ts`), scope: the entities on the project's canvases (`projectScope`).
- The page holds 20 lines per kind (`HOME_LINES`); the rest comes from `projectUnfinishedAction` on «Show all». A line has its address and
  `attribute:{id}`, no version.
- Rights for a button on the home: `editable={shell.standing === "full"}`, passed to `ProjectChecks` but not to `ProjectUnfinished` (`page.tsx` l. 162).
- `is_nullable` is no followed field (`FOLLOWED_COLUMNS`, `copies.ts`): no copy changes.

**Proposal.** A command of its own, `turnOffCanBeEmpty`, that gets the list of ids with the versions the page shows:

- The page's kind carries `{ id, version }` for **every** line of the kind, only for those who may edit. About 60 bytes a line.
- The command checks each row: live, in this workspace, the version shown, still a primary key that may be empty. One that differs refuses the
  whole; nothing is written.
- Not the project's id alone: the server would then write rows the person never saw counted, and a row changed meanwhile could not be noticed.
- Limit 5,000 rows a call. **Assumption:** never reached; the bench's synthetic model has 1,500 logical primary keys.
- A key that starts to be on the list between the page and the click is not in it; the fresh page shows it.
- In the browser it runs on the save chain (`saveRows`, every row checked), one undo step, the toast with Undo. No question first.

**A side effect to know:** `optionalKeyRule` (`checks.ts` l. 682) leaves a copy alone while both it and its original may be empty. After the
button such a copy is judged against its relationship and may get a line in «Optional keys against their relationship». The same happens when
one key is corrected in its panel.

## 5. Q4 – The link and the circle

**A command of its own,** `linkAsCopy`, not a case of `updateAttribute`: that command refuses a followed field on a copy, and the link is the one
write that sets both. Slice 66 took the same way (`removeUnusedRule`, D-112's D-T10). It writes `copied_from_attribute_id` and hands the
write to `followOriginals`, which already brings the row itself and every copy below it in step, in one change group.

**It refuses:** an attribute that is no foreign key, or is a copy already (also of a deleted original: «Stop following» first); a dimensional one;
a chosen key that is gone, is no longer a primary key, is of the other level, is the attribute itself, or leads back to it.

**The guard.** A pure function in `copies.ts` walks the chosen key's chain of originals; reaching the attribute is a circle. The dialog and the
command use the same one.

**F17's reason («a link is set only on a new row») is written in** `copies.ts` (the file's head), `copies.test.ts` and slice 10c's
acceptance doc. The first two are corrected in step 2; the acceptance doc is history and stays.

**Readers of the chain.** Fact: each survives a circle.

| Reader | File | Its guard |
| --- | --- | --- |
| `copiesBelow`, `followOriginals` | `src/domain/model/copies.ts` | `seen`; `targets` and `settling` |
| `keyOfCopy` (the older check groups) | `src/domain/model/checks.ts` l. 280 | answers none on a repeat |
| `optionalKeyRule` | `src/domain/model/checks.ts` l. 661 | `seen` |
| the import's `rootOf` | `src/domain/ldm/plan.ts` | `seen`, with a warning |
| `lostOriginalsOf` | `workspace-model.ts` | one step only |
| the bench's model | `scripts/lib/synthetic-checks.ts` l. 103 | none, over data it makes itself |

**Undo and Redo.** `unchangedSince` compares the reverted row alone, so finding 3's case passes. So do an undone «Stop following» and the undone
delete of an attribute in the middle of a chain. Undo gets a refusal beside `calculationCycle` (`undo.ts`): no touched attribute may lead back to itself.

**Two people at the same moment.** One links A to B, the other B to A, both read before either writes. Each write checks its own row's version
only, so both pass. The six count rules checked inside the write (`count-rules.ts`) have none for this, nor for calculations, which have the
same gap since slice 18 (D-S6).

## 6. Q5 – What changes at the moment of linking

| What | Fact |
| --- | --- |
| The attribute | type with parameters and Personal data become the key's; nothing else |
| Its own copies, at any depth | the same, in the same undo step (`followOriginals`) |
| Its source mappings | untouched: an approved mapping stays approved. `updateAttribute` does the same on a type change today. D-51 sends back on an input, kind or rule change, or an import, never on the target's type |
| A mapping that no longer fits | «Types that do not fit» lists it, and the requirements it covers lose their cover, as after any type change |
| Dimensional mappings that read it | untouched; InfoCube's check lists an approved one that no longer fits |
| Changes to resolve (D-56) | none: those come from the source |
| Personal data | a «yes» on the attribute becomes «no» when the key's is «no» (and the reverse), which the dialog says |
| The working context | labels the attribute linked, not its copies (`contextTargets`, `followers`) |
| Undo after the key's type changed meanwhile | refused as any row changed since; «Stop following» still works |

## 7. Q6 – The dialog

**Fact:** the shared picker (`openPick`, `src/ui/pick.ts`, `pick-popover.tsx`) is a 260 to 340 px pop-over whose single choice acts on the click. It
has no room to say a difference before the click, nor to show a refusal.

**Proposal:** a dialog on the shared `Dialog`, built as «Add context…» is (`src/app/_panels/context-dialog.tsx`): its answers stay inside it (D-107),
only a link that took closes it. It filters by the picker's own rule (`pickNorm`), over entity and key names.

**Where:** in the attribute panel after `Position on the entity`, before `Data type`: exactly where the note «Copied from …» stands. Shown for a logical
foreign key without a link, to those who may edit.

**The list:**

1. «Keys of related entities»: every primary key of an entity related to this one; first the entities that are the one side of a relationship to it, then
   the others; by entity name, then the keys' order. The entity itself when it is related to itself.
2. «Other primary keys»: the rest of the logical level, by entity name; the first 20 and «Show all» (D-35's number), all of them searched.

Each line: `Entity.key` and its type. A click chooses the line; under the list stands what the link changes; «Link» does it. With one key in the first
part it is **not** chosen in advance: finding the key automatically is outside the slice.

**Kept out of the list:** the attribute itself, keys that lead back to it, dimensional keys, deleted ones.

## 8. Q7 – The checks

**Facts, counted with a throwaway script over the seeds' rows** (outside the repository):

| Seed | Logical primary keys | May be empty | Foreign keys without a link | Copies whose chain passes another primary key |
| --- | --- | --- | --- | --- |
| plain (the e2e seed) | 6 | 0 | 5 | 0 |
| demo | 6 | 0 | 0 | 0 |
| example | 13 | 0 | 0 | 0 |
| synthetic (the bench) | 1,500 | 0 | 0 | 0 |

**No line of any seed changes with this slice**, D-S3 included: the fixture `check-lines-66.json` stays as it is. (Assumption for D-S3's rule itself,
not written yet; the fixture's test settles it.)

**What a link changes in the lines of the attribute it is on:**

| Group | Effect |
| --- | --- |
| «Relationships without a copied key» | its line ends, except in finding 1's case |
| «Optional keys against their relationship» | begins to judge the key |
| «Keys copied without a relationship» | a new line when the key's entity is not related |
| «Keys copied the wrong way» (High) | a new line when the attribute is on the one side |
| «Keys loaded from the wrong table» (High) | begins to judge its mappings |
| «Types that do not fit» (High) | a line comes or goes with the type |

These are true statements the model hid until then.

**Does a rule change?** One should (D-S3). `nokey` asks whether the many side holds the one side's key by looking at the end of each chain
(`carriedBy`, `keyOf`), and `norel` asks whether that end's entity is related. Take an entity B whose key is also a copy of A's key, and C related to B
only. C's copy of B's key has its end at A: `nokey` says C holds no copy of B's key, `norel` says C and A are not related. Both are wrong.
`optionalKeyRule` already walks the whole chain. D-75 says «a copy of a copy counts by the key at the end of its chain», so this needs Łukasz.

**«The checks go with development», the answer:** no check is added or goes. «Primary keys that may be empty» stays: older keys and undone marks keep
it alive. `nokey` and `norel` change if D-S3 a. The circle needs no check: it is refused.

## 9. Q8 – Where the PRD is wrong or costs more

| # | The PRD | The code | Proposal |
| --- | --- | --- | --- |
| P1 | 2.1: the box is off and disabled while it is a primary key | an older key's box is on | D-S1 |
| P2 | AC-5: a linked key ends its line | not when the key is itself a copy | D-S3 |
| P3 | 2.2: a circle is refused by the command | undo and redo can close one too | D-T4 |
| P4 | 2.1: every line of the kind, those behind «Show all» too | the page has neither them nor versions | D-T5 |
| P5 | 2.1: «any menu» makes a primary key | no menu does | nothing to build |
| P6 | 2.1: the import follows the rule | an absent value does already; only an explicit one does not | D-S2 |
| P7 | 2.2: keys of related entities first, then «a search» | an unrelated key gives a new check line | D-S4 |
| P8 | 2.2: the dialog says what changes, from what to what | the key can change between the dialog and the click | the command gets the key's version too (D-T3) |
| P9 | S67-02 needs more than 20 lines; S67-04 a key of another type | no seed has either | test data written by the specs, no seed changes |
| P10 | AC-6: the example goes along | it is read only, has no unlinked foreign key and one unfinished thing on purpose | its rows do not change; the topics say what the buttons do |

**Beside the prototype.** Facts (searched in `docs/prototype/`): it knows «Can be empty» on attributes, and has neither «Copied from», nor a link dialog, nor
«Turn off for all», nor a rule between the two flags. The slice adds; it contradicts nothing there. The pictures from CI stand in for it.

**Risks.**

- `followOriginals` and undo are shared infrastructure: step 2 has its full run (planned).
- D-S3 touches a rule that runs on every canvas page. It is measured with `scripts/bench-checks-against.ts` against `slice-66` (bars: canvas +20 ms, home +30 ms).
- The new specs join the last e2e part; its heap is read after the run (the heap rules).
- **Assumption:** no earlier spec's expectation changes. None was found that marks a primary key through the panel.

## 10. Decisions

### For Łukasz

**D-S1 The box of an older primary key that may be empty.**
a) While the box is on, it can be clicked once: it goes off, then it is disabled like the others. A text beside it says so. **Recommended:** it is the
correction the list asks for.
b) Disabled always; only «Turn off for all» corrects it. Then one key cannot be corrected alone, nor on a canvas.

**D-S2 A file that says a primary key may be empty.**
a) Corrected, one warning naming the attributes. **Recommended.**
b) Refused as an error with its line. An AI agent's file then needs another round for something with one possible answer.

**D-S3 A key whose original is itself a copy.**
a) «Relationships without a copied key» and «Keys copied without a relationship» look at every primary key on the chain, as «Optional keys…» does.
A note under D-75. **Recommended:** otherwise the link the check asks for does not end the check's line.
b) Left as it is; AC-5 is narrowed to keys that are no copies. If KB has such a key among the 22, its line stays.

**D-S4 A key of an entity that is not related.**
a) Offered under «Other primary keys»; once chosen, the dialog says that Model checks will ask for a relationship. **Recommended.**
b) Offered without a word.
c) Only related entities' keys. This is less than the PRD asks.

**D-S5 The dimensional level.**
a) The primary key rule holds at both levels (it is free); «Link as a copy of…» is logical only. A fact's key already names its dimension through
InfoCube's own link («Carries»). **Recommended.**
b) The link at both levels. The checks for copied keys read the logical level only, so it would end no line.

**D-S6 Two people closing a circle in the same second.**
a) Accepted as a known limitation, with a line in `docs/known-limitations.md`. Nothing hangs: every reader stops. The two attributes follow each other
until one presses «Stop following». Calculations have the same gap. **Recommended.**
b) A seventh rule inside the write on both adapters. It reads the workspace's copies on every write that sets a link.

**D-S7 The start page's portfolio.** InfoMapper's «next» has the idea «Foreign keys that follow their original».
a) It goes: pasted, imported and now linked keys all follow. «Today» gets one line, § 11. **Recommended.**
b) It stays, if it means something more; then please say what.

### Claude's technical calls

- **D-T1** The rule between the two flags lives in `updateAttribute`; the import applies it in its plan, where its warning is made.
- **D-T2** Two commands of their own: `linkAsCopy` and `turnOffCanBeEmpty`, each with its undo label.
- **D-T3** `linkAsCopy` gets the chosen key's version beside the attribute's. If the key changed since the dialog showed it, the link is refused and the dialog
  shows the new difference: what was said before the click is what happens.
- **D-T4** One circle function in `copies.ts` for the dialog, the command and undo; undo and redo refuse a revert that closes a circle, as they do for calculations.
- **D-T5** The home's kind carries ids and versions of all its lines, for those who may edit only.
- **D-T6** The dialog is its own component on the shared `Dialog`; the filter's rule is the picker's.
- **D-T7** The box's reason is a visible text under the flags, tied to the box with `aria-describedby`, not a tooltip.
- **D-T8** The link's save holds the copies below the attribute on the save chain, as a type change does (`saveFollowed`).
- **D-T9** No seed changes; the specs make their data through the domain.

### Łukasz's answers (24 December 2026)

- **Step 1 accepted.** D-S1 to D-S6: a. D-T1 to D-T9 and the texts in § 11 accepted, with the two changes below.
- **D-S7: b, the portfolio's idea stays.** It means more than this slice: `docs/ideas.md`, «A foreign key copy follows its original's name, definition and
  alias»: in the entity where it is a foreign key, those three are read only and follow the master key. That entry stays in `docs/ideas.md`. The portfolio's idea
  gets clearer words: «Foreign keys that take their original's name, definition and alias». The new line under «Today» stays as proposed.
- **Only the two ideas this slice builds leave** `docs/ideas.md`: «Can be empty» goes off with a primary key, and «Link as a copy of…».
- **«Turn off for all» says more** in its title (§ 11), and in step 3 the help topic «Not finished yet» explains it too.

## 11. The words

**The panel, under `Flags`**

| When | Text |
| --- | --- |
| a primary key, box off and disabled | A primary key can never be empty. |
| an older one, box on (D-S1 a) | A primary key can never be empty: turn “Can be empty” off. |
| the button | Link as a copy of… |

**«Not finished yet»**

| What | Text |
| --- | --- |
| the button, several | Turn off for all 24 |
| the button, one | Turn off |
| its title | Turns “Can be empty” off for these primary keys, in one step. Model checks may then show foreign keys that disagree with their relationship. |
| the toast, several / one | “Can be empty” turned off for 24 primary keys / for 1 primary key |

**The dialog**

| What | Text |
| --- | --- |
| title | Link Rental.cust_ref as a copy of… |
| sentence | It keeps its name, definition, mappings and requirements. From then on it follows the key's data type and Personal data. |
| search | Search primary keys… |
| the list's parts | Keys of related entities · Other primary keys |
| nothing related | No related entity has a primary key. |
| no hit | No primary key matches. |
| no key at all | There is no other primary key to link to. |
| nothing chosen | Choose the key it stands for. |
| no difference | Data type and Personal data are the same: nothing changes. |
| a difference | Data type: string(20) → integer |
| | Personal data: no → yes |
| its copies | These copies change with it: A.x, B.x and 3 more |
| one copy | This copy changes with it: A.x |
| not related (D-S4 a) | Rental and Station are not related. Model checks will ask for a relationship. |
| buttons | Cancel · Link |
| toast | Rental.cust_ref is now a copy of Customer.customer_id |

**Refusals**

| When | Text |
| --- | --- |
| «Can be empty» on a primary key | A primary key can never be empty. |
| the chosen key was deleted, or is no primary key any more | That primary key no longer exists. Choose another. |
| the chosen key changed (D-T3) | Customer.customer_id changed meanwhile. Check what changes and link again. |
| itself | An attribute cannot be a copy of itself. |
| a circle | Customer.customer_id is itself a copy of Rental.cust_ref, directly or through others. |
| the other level | A key can be linked within one level only. |
| no foreign key | Only a foreign key can be linked. Mark it as a foreign key first. |
| a copy already | This attribute is a copy already. Use “Stop following” first. |
| a row of «Turn off for all» changed | the app's usual text for a row changed meanwhile |
| undo or redo closes a circle | Undoing this would make Rental.cust_ref a copy of itself. (as calculations say it, for both) |

**Undo labels:** «Link as a copy» · «Turn off “Can be empty”». Marking a primary key keeps today's label.

**The import's warning:** «A primary key can never be empty (Customer.id, Rental.id and 3 more): “Can be empty” is off.»

**The portfolio, «Today»:** «Link an existing foreign key to the key it stands for». The line «Stereotypes, aliases, calculated attributes, foreign key copies»
stays.

## 12. The plan

### Step 2 – build

1. **Domain:** the flags' rule; the circle function; `linkAsCopy`; `turnOffCanBeEmpty`; undo's refusal; the import's correction; D-S3's rule. Unit tests for each, and
   both commands in the contract suite on both adapters.
2. **Screens:** the box and its reason; the button and the dialog; the home's button.
3. **Specs** in `e2e/slice-67/`: S67-01 to S67-04 and the pictures (`S67-look`): the disabled box, the dialog without and with a difference, «Turn off for all». On the
   demo and test data only.
4. The bench of the checks against `slice-66`, alone. A missed bar stops the step.
5. A draft PR into `dev`; the full run (undo and copies are shared infrastructure).

**Earlier specs of what it touches** (they run in the full run; a change of any is reported):

- copies: S10C-01, -03, -04, -05, -07, S10C-screens; the panel: S9-02 to S9-05, S11-01, S17-05, RP-04, RP-06, RP-10, RP-12;
- checks: S20-01 to S20-05, S63-04, S63-05, S66-02, S66-03; the home's list: S66-04, S66-05;
- the import: S62-01, S62-02, S62-03; undo of calculations: slice 18's specs.

Unit tests that change on purpose: `attribute.test.ts` l. 401 (it marks a copy as a primary key and as «Can be empty» in one call, which the rule refuses),
`copies.test.ts` (F17's words). New cases go into both, `undo.test.ts`, `plan.test.ts` and `checks.test.ts` (D-S3).

### Step 3 – help, example, closing

1. **Help:** «Keys and foreign key copies» (the link; the primary key rule), «Copy and paste an attribute» (how else a copy comes about), «Not finished yet» (the
   button), «Import a model from a file» (the warning). The "?" of «Copied from» stays; the dialog gets none.
2. **The example:** no row changes; its test must stay green.
3. **Docs:** D-113; notes under D-63, D-112 and, with D-S3 a, D-75; `ldm-v1.md`; `known-limitations.md` (D-S6 a); the two ideas this slice builds leave `docs/ideas.md` (the one about name, definition and alias stays); `CLAUDE.md`; the
   portfolio and its date.
4. `ui:check` of the attribute panel and the dialog, alone; typecheck; the full run; the manual review steps. Stop.

**Specs step 3 touches:** S48-01, S48-03 (help), S66-help, slice 54's (the portfolio).

## 13. Checks run in step 1

Documentation only, 24 December 2026, on the laptop, one at a time: `npm run lint` clean; `npm run typecheck` clean; `npm test` 3,554 passed, 33 skipped
(the contract cases that need Postgres; CI runs them), 0 failed. No e2e spec, part or dev server was run.

## 14. Step 2 (24 December 2026)

**Built** as § 12 lists: the domain (`updateAttribute`'s rule, `linkAsCopy`, `turnOffCanBeEmpty`, the circle in `copies.ts` and `undo.ts`, `copy-link.ts`, the
import's correction, D-S3 in `checks.ts`), the panel, `link-copy-dialog.tsx`, the home's button, S67-01 to S67-04 and S67-look. No migration.

**The bench,** alone, `scripts/bench-checks-against.ts --against slice-66 --browser`, 25 rounds in turns, medians:

| | slice-66 | now | difference | bar |
| --- | --- | --- | --- | --- |
| Synthetic, a canvas's marks and counts | 109.2 ms | 106.4 ms | -2.8 ms | +20 ms, met |
| Synthetic, the home with every line | 115.5 ms | 119.6 ms | +4.1 ms | +30 ms, met |
| Performance test, the home | 5.6 ms | 4.2 ms | | 15 ms in total, met |
| Synthetic, the marks in Chromium | 62.8 ms | 62.5 ms | -0.3 ms | reported |

**Tests.** Laptop, one at a time: lint and typecheck clean; `npm test` 3,582 passed, 33 skipped (Postgres), 0 failed. CI on `91c99aa9`: CI and Schema passed (the
contract suite on both adapters, the smoke set 24 passed). Full run 51586655345 on `91c99aa9`: 27 parts, 15 min 41 s, 1,357 passed, 0 failed, 17 skipped, 0 expected
failures; the longest part 13.2 min (1), the highest heap peak 1,622 MB (27). No earlier spec and no line of `check-lines-66.json` changed.

**Beside the plan:**

- Two texts that § 11 does not have: a redo that would close a circle says «Redoing this would make … a copy of itself.»; a dimensional foreign key sent to the command
  is refused with «Only a foreign key of the logical model can be linked.» (no screen offers it).
- `undo.ts` names its function `copyCircle`, not a case of the calculations' one. The code already names the decision D-113, which step 3 writes.
- «Turn off for all» sends its limit's refusal (over 5,000 keys) as «At most 5000 at once.»; not reachable in a real model.

## 15. Step 3 (24 December 2026)

**Łukasz's answer.** Step 2 accepted, with its three new texts and the pictures. **AC-5 holds:** Claude ran the branch's checks on Łukasz's export of KB, outside the
repository: «Optional keys against their relationship» shows exactly the 8 lines predicted.

**Help.** Four topics say more; no new topic, no new "?", no change of the example:

- Keys and foreign key copies: the primary key's rule, `Link as a copy of…`, and what happens with another type, an unrelated entity, a circle.
- Copy and paste an attribute: the two other ways a copy comes about.
- Not finished yet: `Turn off for all`, and why Model checks may then show new lines, and why that is right.
- Import a model from a file: the correction and its warning.

**The docs.** `docs/decisions.md`: D-113 with D-T1 to D-T9, notes under D-63, D-75 and D-112. `docs/formats/ldm-v1.md`, `docs/known-limitations.md` (D-S6), `CLAUDE.md`.
`docs/ideas.md`: the two ideas this slice builds are gone; «A foreign key copy follows its original's name, definition and alias» stays. The portfolio: one line under
«Today», the idea's clearer words; its date was 24 December 2026 already. Not in the plan: the column `copied_from_attribute_id` in `docs/data-model-v2.md` now also says
«linked to as a copy» (words only).

**Did this slice change the checks?** (CLAUDE.md) Yes. «Relationships without a copied key» and «Keys copied without a relationship» read every primary key on a copy's
chain (D-S3). No group is new: a primary key that may be empty can no longer be made, and its kind in «Not finished yet» stays for older ones.

**ui:check** (alone; 1280, 1440 and 1920 px in light and dark, 390 px in light): four new screens, `canvas-attribute-key`, `canvas-attribute-link`, `dialog-link-copy` and
`project-home-empty-keys`. No overlap, spill, cut text, small target, control past the edge or text under 12 px. Reports `slice-67-20261224-1406` and, for the dialog,
`slice-67-dialog-20261224-1412`: in the first the dialog's screen did not come up, since the check's own test data was made wrongly (corrected in `scripts/ui-check.ts`).

**Checks.** Laptop, one at a time: lint and typecheck clean; `npm test` 3,582 passed, 33 skipped, 0 failed. CI and Schema green on `cd7d7bf3`.

**The first full run [51593536391](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/51593536391)** on `cd7d7bf3`: 1,356 passed, **1 failed**, 17 skipped. S58-02 failed at
its sign-in, before the catalog: the server answered `POST /sign-in` with 500, «SyntaxError: Unexpected end of JSON input», a JSON file read while it was cut off.
Slice 50 had the same error once (its section 12). Which file is not proven: the log has no frame of the app's code, and 1,420 of the request's 1,508 ms were Next.js's own.
Alone, S58-02 passed three rounds out of three
([51596133758](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/51596133758)). No spec and no code was changed for it.

**The full run [51596610020](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/51596610020)** on `b4d0b27d` (only this document changed since `cd7d7bf3`):
**1,357 passed, none failed, 17 skipped**, no expected failures, 16 min 41 s, 27 parts of 2.4 to 10.7 min. CI and Schema green on the same commit. The highest heap peak is
1,693 MB (part 12); parts 8 and 20 were above 1,700 MB in the first run only (1,727 and 1,712 MB), so no part is cut.

### Łukasz's review on dev, after the merge

Steps 5, 13 and 19 undo what the step before did, so your model stays as it was. Where a change is meant to stay, the step says so.

**A primary key is never empty**

1. Open a canvas and click an attribute that is not a primary key and has «Can be empty» on.
2. Click «Primary key» in its panel.
3. See that «Can be empty» went off and is greyed out.
4. Read under the flags: «A primary key can never be empty.»
5. Click Undo: both are as before.

**Turn off for all**

6. Open the home of a project that has primary keys that may be empty.
7. Open «Not finished yet», then «Primary keys that may be empty».
8. Note the number on the button «Turn off for all».
9. Note the number beside «Optional keys against their relationship» under Model checks, if it is there.
10. Click «Turn off for all».
11. See that the kind is gone from the list.
12. Look at «Optional keys against their relationship»: it may show more lines. They are real differences between a foreign key and its relationship.
13. Click Undo if you only wanted to try it. If you want your primary keys corrected, leave it: this change is meant to stay.

**Link as a copy of…**

14. Under Model checks open «Relationships without a copied key» and click a line whose foreign key is there under another name.
15. Click that foreign key on the canvas, then «Link as a copy of…» in its panel.
16. Choose the primary key it stands for: the related entities' keys are at the top.
17. Read what changes, then click «Link».
18. See «Copied from» with the key's name in the panel, and that the foreign key kept its own name.
19. Click Undo if you only wanted to try it. If the link is right, leave it: it is meant to stay, and the line is gone from the project's home.

**Help and the start page**

20. Open Help and read «Keys and foreign key copies».
21. Read «Not finished yet»: it says why new lines may come after «Turn off for all».
22. Click «All apps», then «See everything InfoLabs does».
23. See «Link an existing foreign key to the key it stands for» under InfoMapper.

## 16. Merge, acceptance on dev and the tag (24 December 2026)

- **The approval.** Łukasz approved D-113, its three notes (D-63, D-75, D-112) and D-T1 to D-T9 as quoted, on 24 December 2026.
- **The merge.** PR [#198](https://github.com/LukaszWolski-DA/infomapper-app/pull/198) was merged into `dev` as `36c3391f`. After the full run on `b4d0b27d` only this
  document had changed. CI, Schema and the Vercel deployment of the merge commit passed.
- **Acceptance.** Łukasz checked slice 67 on `dev` on 24 December 2026, 15:09: it works. The annotated tag `slice-67` is on the merge commit.
- **Later.** The idea that a foreign key takes its original's name, definition and alias stays in `docs/ideas.md`. The cut-off JSON of the first full run is in
  `docs/known-limitations.md`. There is no migration to run.
