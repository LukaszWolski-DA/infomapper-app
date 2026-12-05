# Slice 46 – KB small items: acceptance

Branch `slice/46-kb-small-items`, from `dev` at `00f77b1` (PR 117's merge). PRD:
[slice-46-kb-small-items.md](slice-46-kb-small-items.md); the entries for `docs/ideas.md`:
[slice-46-ideas-to-append.md](slice-46-ideas-to-append.md) (appended at the closing).

## Łukasz's decisions on step 1 (5 December 2026)

- **A1** accepted: "Alias: …" on a line under the entity heading. **A2** accepted: no Alias column in an entity's table
  when none of its attributes has an alias. **A3:** the wrapping button.
- **A4:** no other move named; the flash after a create is fixed; another one, if seen, is reported in the acceptance.
  **B3:** rather than keeping the previous panel, the panel shows the new item at once from what the create returned, if
  that does not cost much more (step 2 says what it costs).
- **A5:** B1's fix is built (no fresh page after the names switch), with a measurement-build sitting before and after.
- **A6:** checked in Łukasz's acceptance, after the fix: in KB, the code entities' key mappings (Directorate, Storey,
  Strategy, AreaType, ResponsibleArea, StrategyActivity, StrategyEntryStatus): where `CODE.KAT_ID` is not an input, add it
  again (it saves and settles the change by itself); where it is, settle the change with the new card action.
- **A7** accepted: the card action "Already mapped: settle", shown only while the column is an input; never settled on
  read.
- **B6:** the silent drop of a parked input is the most important fix of the slice: a parked input is never lost without
  a warning, whatever the person clicks next.
- **A8:** build "Delete removes the selected cards from the canvas" and "the Markdown dialog opens at once" (after a
  production-build measurement). "Place the other end's card from a panel" waits for a later slice, designed together
  with Łukasz's new idea "Show on canvas" in every panel.

## Step 1: the check against the code (5 December 2026)

No application code, no migration, no change to any committed data file, no online database. Facts were read on `dev` at
`00f77b1` (**fact**, with file and line); what I inferred is marked **assumption**. KB was never opened, written or
measured: its only figures below are counts from a temporary copy of the newest backup under `.data/backups/pg/`
(`kb-20261201-2129.json`, 1 December, so before GEDA's re-import of 3 December), deleted after the count.

The reproductions ran on a demo file of my own, `.data/preview-46.json` (git-ignored): `addLatestDemoData`, then
`seed:large`'s "Performance test", then every entity and attribute of "Performance test" aliased `PL {name}` (41 entities,
779 attributes, as slice 11's `aliasEverything` does), served by `npm run demo` with `INFOMAPPER_DEMO_DB` on
127.0.0.1:3001 (the dev server, 1,440 × 900 px). Timings from the dev server are **reference figures only**: development
React is several times slower than a production build.

### 0. The files, the number and the path

| Check | Result |
| --- | --- |
| `docs/prd/slice-46-kb-small-items.md` | copied from Downloads; `cmp` reports no difference; SHA-256 `82bbc85a237d7ac7b55a2669ab5e8fdceeed470378de6664c55384f72395f217` (19,887 bytes), confirmed by Łukasz |
| `docs/prd/slice-46-ideas-to-append.md` | copied from `ideas-to-append.md`; `cmp` reports no difference; SHA-256 `f576957b670e07ad1940bf241aa48516a00909e7a5da2f30920c5ab44ee213fe` (19,994 bytes), confirmed by Łukasz |
| Slice numbers taken or planned | 43 merged and tagged (`slice-43`); **44** InfoCatalog's owners and stewards, catalog editors and organization settings (branch `slice/44-infocatalog-responsibility-and-editors`, not merged; it uses **D-96** and **AD-45**); **45** planned for InfoCatalog's completeness, the facets Tag, Owner or steward and Completeness, conditions on catalog layers and tags in the exports (`decisions.md:206`, D-95's note) |
| **46** | **free**: no `docs/prd/slice-46-*` before this one, no `e2e/slice-46`, no branch or tag of that number locally or on `origin`. **Confirmed.** |
| The decision number | the next free one at the closing: D-96 is slice 44's; slice 45 will likely take D-97, so this slice's is D-97 or D-98, whichever is free when it closes |
| The path | **light** holds (section 9): no data model change, no file format, no token in `globals.css` changes (B2 changes classes, not tokens); nothing on "Test runs"' list of shared infrastructure is changed by the proposals below. Step 2 has its full run anyway |

### 1. What Łukasz needs to decide before step 2

| # | Question | My proposal |
| --- | --- | --- |
| A1 | D1: where the entity's Alias prints | a line of its own right under the heading ("Alias: …"), before the stereotype or role line (section 3) |
| A2 | D1: an Alias column when no attribute of the entity has an alias | **left out of that entity's table** (the Markdown already drops an empty column; the PDF does not), so an older layout looks the same until an alias exists |
| A3 | B4: the armed button | **the button's own text wraps, full width** (no earlier spec changes), rather than text above a short "Delete" (8 specs change) |
| A4 | B3: which moves flash for him | I reproduced one (after a create, the Overview for about 1 s); card, row, line, note, tree, Back and Forward did not flash on the demo. Does he see it on other moves? |
| A5 | B1: build the change | **no fresh page after the names switch** (as `ideas.md`'s "Show all" entry), with a measurement-build sitting before and after; or report the figures only |
| A6 | B6: what really happened on KB | the server settles every path; most likely the input was never saved (section 8). **Łukasz checks one of the code entities' key mappings in KB's mapping panel** (is `CODE.KAT_ID` listed as an input?), or runs `npm run pg:backup` so I count it in a copy |
| A7 | B6: already-open changes | an action on the card, "Already mapped: settle", shown only while the column is a live input of a mapping; never settled on read |
| A8 | Q8 | which of my three proposals, if any (section 10) |

### 2. Corrections to the PRD

1. **B4 is not about dimensions.** The armed button runs wide for **any attribute** with a long armed text: on the demo,
   Sales Order.total_amount (logical) armed a button **710 px wide in a 340 px panel**, on one line ("Click again to
   delete, with 1 mapping and 1 dimensional mapping; Fact Orders loses its feed from the logical model"). The cause is one
   class: `buttonVariants`' base has `shrink-0 whitespace-nowrap` (`src/ui/components/button.tsx:13`); `ConfirmDelete`
   overrides `whitespace-normal` (`src/app/_panels/fields.tsx:769`) but keeps `shrink-0`, so in its flex parent
   (`Actions`, `fields.tsx:679`, `flex flex-wrap`) the button takes the sentence's whole width and runs out of the
   panel. Slice 37's move to the shared button look brought it (**assumption**: before slice 37 the armed class had no
   `shrink-0`).
2. **Only two panels use the two-click delete,** not "InfoMapper's and InfoCube's": `ConfirmDelete` is used by the
   attribute panel (`attribute-panel.tsx:349`), the relationship panel (`relationship-panel.tsx:149`) and the project
   home's delete (`project-delete.tsx:54`, a short fixed text). InfoCube contributes text to the attribute's and the
   relationship's (`attributeDeletes`, `relationshipDeletes`, `src/modules/infocube/domain/view.ts:283-309`) but has no
   armed button of its own. Entities, requirements and documents delete through a dialog; InfoMapper's and InfoCube's
   mappings, frames and notes delete at once with Undo. The canvas menu's armed item already wraps (`toolbox.tsx:207-222`).
3. **B2: nothing brought `--im-panel` back; slice 37 never changed the side panels.** Its step 1 planned them
   (`slice-37-acceptance.md:381-400`, "Q9: white pages": both `aside`s, the left panel's four sticky headers, `AppShell`),
   but step 5 (`c21fc4f`) whitened only the homes, the navigation row and the canvas tabs' strip; no slice 37 commit
   touched `side-panels.tsx`' or `app-shell.tsx`' background. Slice 38 (`4d1e613`) then copied `bg-im-panel` onto
   `AppShell`'s third wrapper. **D-89's text says it was done** ("White pages: the homes, panels, navigation row and the
   canvas tabs' strip on `im-surface`", `decisions.md:171`): the record is wrong, and S37-01 passed without it. The token
   itself never changed (`--im-panel` `#f6f7f9` / `#181e25`, `globals.css:33`, `:73`; `git log -L` shows only the
   scaffold and slice 0). **InfoDocumenter's editor panels are already white** (`editor.tsx:541`, `:624`); InfoCube's
   sections have no background of their own.
4. **B6: the fix the PRD describes exists already.** Every write that inserts a live `mapping_input` (or points one at
   another column) settles the column's open "new column" change, in the command's own change group, with D-56's
   wording "Settled: mapped to {Entity.attr} ({status})": `runCommand` → `withSettledChanges`
   (`src/app/_lib/run-command.ts:99`, `:237-246`) → `settleAfterWrites` (`src/domain/source-changes/settle.ts:156-163`) →
   `settleMappedColumn` (`settle.ts:51-53`). `addMappingInput` (D-48's "Add to mapping" on a mapping with a rule, the
   panel's "Add an input…") is a write like any other. The real cause is elsewhere (section 8).
5. **B1: the switch is already optimistic.** `ModelCanvas.setNames` draws the names and the cleared exceptions first
   (`showNames`, `src/canvas/ModelCanvas.tsx:953-954`), then sends the write on the canvas's queue; the cards never wait
   for the answer. What follows the answer is a fresh page (`setCanvasNamesAction` is wrapped in `refreshed`,
   `src/app/_actions/frame.ts:67-70`, `:159`), which rebuilds every card node again (section 7).
6. **D1 costs more than "an option added later":** the PDF's HTML neither drops an empty column nor skips an empty meta
   part (`ui/document-html.tsx:151-158`, `:304-314`), the cards layout silently drops a column that is in neither
   `CARD_PROPS` nor `CARD_LINES` (`builders.ts:124-125`), and the fixtures that spread the option lists turn Alias **on**
   wherever the list grows (section 3).
7. **B3: two causes, both reproduced** (section 6); the moves the PRD lists otherwise did not flash.

### 3. Q1 – D1, aliases in the data dictionary

**Facts.**
- The options: `DICTIONARY_ENTITY_FIELDS` and `DICTIONARY_COLUMNS` (`src/modules/infodocumenter/domain/sections.ts:19`,
  `:22`), parsed by `subsetOf` (`:31-35`: a `z.enum` list, sorted into the constant's order, so the place in the constant
  is the place in print), in `dictionaryOptions` (`:60-72`, `.strict()`, no per-element default). Defaults
  `DICTIONARY_DEFAULTS` (`:83-92`): entity `stereotype, definition, coverage, relationships`; columns `attribute, type,
  keys, pii, definition, mappedFrom`.
- **A stored recipe without "alias" reads as Alias off** (`buildDictionary` parses with `dictionaryOptions`,
  `builders.ts:137`). No marker like `READINESS_CHECKS_VERSION` is needed, since older documents stay off. `upgradeDocument`
  (`style.ts:120-136`) is untouched. The PRD's assumption holds.
- The preset "Data dictionary for the business" is `"dictionary"` (`presets.ts:55-70`; its dict options at `:66`:
  columns `attribute, type, pii, definition`, entity `definition`). `"signoff"` uses the defaults (`:104`); `"s2t"` and
  `"blank"` have no dictionary.
- The long-text layouts: the dictionary does not use `longTextTable`; its layouts are `below`, `column` and `cards`
  (`sections.ts:54`), and only `definition` is long text (`builders.ts:140-141`, `:179-183`). **Alias is a short column**:
  it needs a label (`DICTIONARY_LABEL`, `:47`), a weight (`COLUMN_WEIGHTS`, `:122`; both `Record`s, so TypeScript asks for
  them) and a place in the cards layout (`CARD_PROPS`/`CARD_LINES`, `:124-125`).
- The entity's block (`entityNodes`, `builders.ts:187-206`): heading (`:199`), one meta line (stereotype or role,
  coverage, requirements, `:190-198`), definition (`:201`), attributes (`:202`), relationships (`:203`).
- The data is there: `Entity.alias` and `Attribute.alias` (`src/domain/types.ts:204`, `:229`) reach the builder whole
  (`scopeEntities`, `attributesOf`, `parts.ts:55`, `:66`); nothing in InfoDocumenter reads `alias` yet.
- **Dimensional entities** go through the same builder (`builders.ts:209`, the role from `cubeDocumentRoles`,
  `compose/documents.ts:58`), so facts, dimensions and their attributes come with no extra work. InfoCube's own section
  `cube.dim` is a separate builder and is not in D1.
- The editor: one spec (`app/section-options.tsx:175-209`; columns `:176`, entity fields `:205`), English labels in
  `OPTION_TEXTS` (`:86-103`), check boxes `checks-dict-<key>-<item>`. The document's words per language are
  `domain/labels.ts` (EN `:8`, PL `:240`, DE `:461`; typed, so all three need `alias`).
- Hints: `sectionHints` (`domain/hints.ts:29-54`), texts in `HINT_TEXTS` (`:19-26`); a list option's hint is keyed by the
  list (`columns`, `entity`) and drawn once under it (`section-options.tsx:383`). The dictionary has none on either list.
- Markdown: generic. Its tables drop a column empty in every row (`markdown.ts:161`), its meta skips empty parts
  (`:235-238`), its cards skip empty properties (`:213-216`). So the Markdown prints Alias with nothing extra, and stays
  byte for byte the same where no alias exists.
- Every alias in every seed is null (`seed-model.ts:263`, `:270`; `seed-large.ts:182`, `:194`; `sales-star.ts:146`, `:157`,
  `:365`, `:376`; `seed-checks.ts:60`).

**Proposal.**
- `alias` second in `DICTIONARY_COLUMNS` (after `attribute`) and first in `DICTIONARY_ENTITY_FIELDS`; not in
  `DICTIONARY_DEFAULTS`; in the `"dictionary"` preset, both lists. The other presets stay as they are.
- **The entity field:** a line of its own under the heading, `Alias: {alias}` (label from `labels.ts`), before the meta
  line; nothing when the alias is null or blank (the builder skips it, so the HTML has no empty line).
- **The column:** after Attribute; an empty cell for an attribute without one; **the column is left out of an entity's
  table when none of its attributes has an alias** (A2). Without that rule the PDF prints an empty Alias column in every
  table of the demo's two dictionary documents, and `e2e/slice-25/S25-04.spec.ts:68` (`thead th` = Attribute, Type,
  Personal data) fails. In the cards layout Alias is a card property (`CARD_PROPS`).
- **The hint:** under each list where Alias is ticked while no entity (for `entity`) or attribute (for `columns`) in the
  section's scope has an alias: "No entity in this document has an alias." and "No attribute in this document has an
  alias." (two texts, as each list has its own hint place).
- **Labels:** "Alias" in English, Polish and German (the editor's labels are English only, as today).
- **Tests and fixtures:** `tests/document-markdown-bytes.test.ts` (`:43`) and `everySection`
  (`tests/lib/markdown-documents.ts:83`) spread the constants, so Alias turns on there; with every alias null and the
  column left out, the hashes stay. `scripts/document-texts.ts`' `every-section*` HTML stays the same for the same
  reason; the demo's two dictionary documents (`data/demo.ts:108-112`) gain Alias in their recipe but print nothing more.
  Specs that list columns explicitly (S25-layout, S26-07, S26-10-figures, S26-screens, `document-tree.test.ts`,
  `document-sections-26.test.ts`) are unaffected; `S26-03.spec.ts:83` (focus on `checks-dict-columns-attribute`) stays,
  since Alias comes after Attribute. `S25-03.spec.ts:69` checks the stored columns of a document made from the preset:
  it changes (one spec, listed at the closing).

### 4. Q2 – B4, the armed delete

**Facts** (section 2, items 1 and 2). The longest armed text: "Click again to delete, with {n} mappings and {n}
dimensional mappings; these copies stop following it: {up to 5 names} and {n} more; the calculations of {names} lose this
input; {facts} lose their feed from the logical model" (`fields.tsx:726-741`, `copies.ts:145-155`, `derivations.ts:193`,
`infocube/domain/mappings.ts:961-998`); a fact's key adds "1 measure" and "; the link to {Dim as Role} is deleted, the
relationship stays" (`infocube/domain/view.ts:283-309`). The details panel's narrowest width is 280 px (`side-panels-cookie.ts:8`),
248 px of content after its padding (`inspector.tsx:244`).

**Proposal (A3):** keep the text in the button and let it wrap: the armed class adds `w-full shrink` (and `min-w-0`), so
the button is the panel's width and its text wraps on as many lines as it needs, as the canvas menu's armed item does.
The same for all three users of `ConfirmDelete`. No spec changes: the specs that read the armed text read the button's
text (`S1B-13:47`, `S10C-05:20`, `RP-07:16`, `:20`, `S15-13:35`, `:64`, `S18-05:55`, `S18-07:43`, `S12A-07:22`,
`fixes/selection-after-delete:17`). The PRD's other layout (the text above, the button "Delete") changes those eight
specs and every screenshot of an armed panel; it reads no better at 248 px. Checked with `ui:check`'s armed screen at the
narrowest width and the longest text above (a new `ui:check` screen).

### 5. Q3 – B2, white side panels

**Facts** (section 2, item 3). What paints grey today, light `#f6f7f9`, dark `#181e25`:

| Where | File and line | Since |
| --- | --- | --- |
| left panel `aside` (`panel-left`) | `src/app/_components/side-panels.tsx:182` | `406f503`, slice 5a |
| details panel `aside` (`panel-inspector`) | `side-panels.tsx:195` (read on the demo: `rgb(246, 247, 249)`) | `406f503` |
| the left panel's sticky headers (must stay opaque, so the panel's colour) | `src/app/_panels/left-panel.tsx:241`, `:378`, `:415`, `:815` | slices 5a to 17; slice 37 step 3b (`1220771`) kept them |
| `AppShell`'s three wrappers (what shows around and under the panels) | `src/app/_components/app-shell.tsx:62`, `:71`, `:84` | slice 0; `:71` slice 38 (`4d1e613`) |

Folds (`Fold`, `fields.tsx:856`) and their headers have no background of their own; InfoCube's sections none either.
`--background` is already `--im-surface` (`globals.css:117`, slice 37).

**Proposal:** the two `aside`s, the four sticky headers and the three wrappers on `bg-im-surface`, light and dark; the
canvas stays on `--im-canvas`. `--im-panel` stays, with its reason, on: read-only fields (`input.tsx:12`), `Card quiet`
(`card.tsx:11`), the pending change box (`source-changes.tsx:62`), the export dialog's code box (`export-dialog.tsx:86`),
the rich-text toolbar (`rich-text-editor.tsx:186`), the import wizard's header and footer rows (`import-wizard.tsx:215`,
`review-step.tsx:336`, `source-step.tsx:75`), the invitation link box (`invitations.tsx:57`) and the catalog drawer's note
(`item-drawer.tsx:177`): each a box set off **inside** a white page or panel. `global-error.tsx:12` follows the pages to
`surface`. A note to D-89 corrects its record. No test asserts a panel colour (`S32-01`'s `panelBg` only checks that light
and dark differ, which surface does too). **Risk:** slice 37's step 1 warned that `line-control` on `panel` is 2.84:1
(`slice-37-acceptance.md:367`); on white it is higher, so no control loses contrast. The tree's hover and selected rows
(`--im-hover`, the selection tint) were drawn on grey and are checked on white in the `ui:check` screenshots.

### 6. Q4 – B3, smooth navigation

**Reproduced on the demo** (a `requestAnimationFrame` watch of what the details panel shows):

| Move | What the panel showed |
| --- | --- |
| card → card, source table, note, relationship line; a tree row; Alt+← and Alt+→ within the canvas | the old item, then the new one, no step between |
| canvas → project home → Alt+← | the canvas's panel came back with the relationship selected, no Overview between |
| **"Add attribute" in the entity panel** | **Customer → the Overview ("Model workspace") for about 950 ms → new_attribute** |
| a double click on the label "Data type" | the word "type" selected |
| a drag from "Flags" down across the panel | every label and button text selected ("Flags / Primary key / … / Definition / … / Labels") |
| **a click on panel text, then Shift+click on a card** | **about 300 characters of the page selected**: the left panel's groups, the toolbar, the breadcrumbs and the hint, blue across the page |
| a double click on a tree row (a `<button>`) | nothing selected (a concept head starts its rename, as designed) |

**Causes.**
1. **The flash after a create:** the inspector falls back to the Overview whenever the selection's id is not yet in the
   page's indexes (`src/app/_panels/inspector.tsx:191-198`, then the panels keyed by id from `:199`). A create's answer
   selects what it made (`ui.selectMade`) before the fresh page that brings the new row has arrived, so the Overview
   shows until it does: about 1 s on the dev server, longer online (the fresh page comes from Postgres). Every create that
   selects its result does this (an attribute, an entity from the toolbox, a mapping by a drop, a header drop, "Create
   dimension from this…"). **Assumption:** this is the "panel shows and goes" Łukasz sees, as he creates all day on KB.
2. **The text selection:** no `user-select` rule anywhere in the side panels, the toolbar or the bars (the canvas's own
   elements have one: `canvas.css:26`, `:150`, `:179`, `:376`, `:455`). A Shift+click on a card does not prevent the
   browser's default (`CardNode.tsx:178`), so it **extends the document's text selection** from wherever the last click
   in text was to the card: the whole page in between turns blue. Double clicks and drags on labels select them.

**Proposal.**
- **No intermediate panel:** while the selection names an item the page does not know yet, the inspector keeps the panel
  it showed before (the entity, for a new attribute), for at most the fresh page's wait, instead of the Overview; once the
  item is known, its panel. The Overview stays for "nothing selected".
- **Selection limited to copyable text:** `select-none` on the side panels' labels, headings, fold headers, section titles,
  tabs, the tree, the toolbar, the breadcrumbs row and the status bar; `select-text` kept on field values, definitions,
  read-only names and notes (fields are selectable by themselves). On the canvas, a Shift+mousedown (card, row, frame
  label, pane) prevents the browser's default, so it never extends a text selection; a plain click on the canvas clears
  a text selection left in a panel.
- **Tests:** a spec for the create (the panel never shows the Overview between the entity and the new attribute; fails
  today), one for Shift+click (no text selected after a click in a panel and a Shift+click on a card; fails today), one
  for a double click on a panel label (nothing selected) and a definition (still selectable and copyable).
- **A4:** if Łukasz sees the flash on other moves (on `dev`'s preview, where every answer is slower), step 2 needs them
  named; on the demo I found no other.

### 7. Q5 – B1, the alias switch

**Figures** (dev server, "Performance test", 101 cards, 41 entities and 779 attributes aliased, no exceptions; ms from
the click; "commits" are the canvas's, `window.__imCanvasCommits`, with the count since the click):

| Zoom | Switch | First commit (the names) | Answer (POST start → end) | Later commits (the fresh page) |
| --- | --- | --- | --- | --- |
| 100 % | Attribute aliases off | 669 | 440 → 1,087 | 2,627 (3), 3,352 (4) |
| 100 % | Attribute aliases on | 585 | 446 → 929 | 1,808 (2), 2,674 (3), 3,964 (4) |
| 100 % | Entity aliases on | 554 | 453 → 934 | 1,780 (2), 2,813 (3), 3,697 (4) |
| 100 % | Entity aliases off | 549 | 413 → 857 | 1,909 (3), 2,900 (4) |
| 30 % | Attribute aliases off | 530 | 214 → 713 | 1,605 (3), 1,733 (4) |
| 30 % | Attribute aliases on | 533 | 321 → 932 | 1,629 (3), 1,952 (4) |
| 30 % | Entity aliases on | 535 | 222 → 755 | 1,623 (3), 1,865 (4) |
| 30 % | Entity aliases off | 530 | 207 → 666 | 1,626 (3), 2,151 (4) |

Slice 11's measurement build (`slice-11-acceptance.md:564-598`, attribute aliases only): 36–38 ms to the screen at 30 %,
231–242 ms at 100 % dense; after the answer 3 canvas commits and 1 miniature commit, as after a layer switch. Card
exceptions were not measured here (no card of "Performance test" has one); step 2's sitting adds them.

**KB's largest canvas** (counts from the 1 December backup's copy): 7 canvases, the largest **23 entity cards, 131
attribute rows, no table cards** (the next 22, 20, 10, 6 cards); 29 entities, 190 attributes; 8 entities and 34 attributes
with an alias then. Drawing 23 cards is cheap: the names' own commit cannot be a noticeable lag there.

**Where the time goes.** The names show in the first commit, before the answer. Then the fresh page from `refreshed`'s
`revalidatePath("/", "layout")` (`frame.ts:67-70`) arrives and `mergeFresh` gives every card a new node object
(`ModelCanvas.tsx` about `:788`), so every card renders again two or three times, 1.6 to 4 s after the click on the dev
server. **Assumption:** on `dev`'s preview (Postgres, Vercel) those redraws land a second or more after the click, while
Łukasz is already panning or clicking, which reads as "now and then a lag". The cause is the switch's own fresh page, so
it is in the switch.

**Proposal (A5):** `setCanvasNamesAction` without the fresh page (its answer already carries every version written, which
`setNames` hands to the save chain and the cards, `ModelCanvas.tsx:975-978`), as `ideas.md:325` proposes for "Show all".
The names effect (`:921-928`) keeps another editor's change and an undo coming in with the next fresh page. **Risk:** the
canvas tiles' thumbnails and the project home read the names on their next load anyway; the undo history's own page
comes from undo's own action. Measured in the measurement build before and after (S11-13 extended with Entity aliases,
exceptions and the commits after the answer). No bar unless Łukasz sets one; slice 11's proposed bar (≤ 60 ms at 30 %,
≤ 300 ms at 100 %) is for the first commit and is not changed.

### 8. Q6 – B6, a mapped new column

**Facts** (section 2, item 4). Every path that adds a column as an input settles its "new column" change on the server
with "Settled: mapped to {Entity.attr} ({draft|in review|approved})" (`texts.ts:116`), in the same change group, and undo
brings it back (`source_change` in undo's tables, `commands/undo.ts:68`). Unit tests cover `createMapping` only
(`settle.test.ts:89`, `:114`): `addMappingInput` has none. Nothing is ever settled on read (`consistency.ts:196-197`
counts only; `isHistorical` is derived, `rules.ts:82`).

**The likely cause:** D-48's "Add to mapping" **on a mapping without a rule writes nothing**
(`src/app/_panels/map-column.tsx:84-97`): a second input needs a rule, so the column is parked in the mapping panel as
"not saved yet" (`mapping-panel.tsx:300-313`) and is stored only by the panel's **Save** (`:351-362`, `savePending`
`:197`). Leaving the rule field saves nothing while an input is parked (`onRuleBlur`, `:158-159`), and selecting anything
else drops the parked column and the rule typed for it, **with no warning, no "Not saved" and no leave guard** (component
state, `:66`). A code entity's key mapping is direct (`CODE_ID` → the key), so each drop of `CODE.KAT_ID` on it took this
path. The card Łukasz quoted supports it: the card writes one "Feeds {attribute}" line per live mapping reading the
change's column (`source-changes.tsx:134-145`), and his card has none, so after the reload no stored mapping read
`CODE.KAT_ID`. **Assumption, to confirm on KB (A6).** The third, untitled canvas on 4 December: "On canvases" follows the
table's cards, not the column (`source-changes.tsx:152-153`, `page.tsx:207-211`), so it was a canvas with a `CODE` card
that was later removed.

**Proposal.**
- **The parked input is never lost silently:** leaving the rule field with an input parked saves the input and the rule
  together (one `addMappingInput` with the rule, one undo step, settling the change as today); a parked input with no rule
  keeps the panel's question and holds the leave guard; selecting something else with an input parked keeps it as a
  draft of that mapping's panel (D-66's kept draft) with "Not saved" in the toast, as a closed panel's field does.
- **Already-open changes (A7):** the card offers "Already mapped: settle" only while the column is a live input of some
  mapping (`mappingsReading` non-empty), settling with the same wording as `settleMappedColumn` ("Settled: mapped to …"),
  one undo step named "Settle {label}". Not settled on read: no read writes, and a change settled behind Łukasz's back
  would leave no step to undo. If KB shows `CODE.KAT_ID` is not an input anywhere (the likely case), Łukasz adds it again
  with the fixed panel and the change settles by itself; the new action is then for the next such change.
- **Tests:** a unit test that `addMappingInput` settles (the gap above); specs that the parked input survives leaving the
  rule field and a change of selection, and that the card's new action settles and undoes.

### 9. Q7 – risks

- **The full run's part:** `e2e/slice-46/` joins the last part (from `slice-39`, `e2e/parts.ts:33`), by the recut rule.
- **Earlier specs that change:** `S25-03.spec.ts:69` (the dictionary preset's stored columns, D1). B4 with the wrapping
  button: none. B2: none (no spec reads a panel's colour). B3: none expected; the specs that drag rows from the tree or use
  Shift+click (S2A's lasso and Shift+click, slice 17's drags) are run in step 2 as the earlier specs of what it touches.
  B6: the slice 7b and slice 10a specs of the mapping panel's inputs (`S7B-*`, the D-48 drop specs) are run.
- **Screens:** every `ui:check` screen with a side panel changes (B2), as intended: before and after at 1,280, 1,440 and
  1,920 px, light and dark. The generated documents (`scripts/document-texts.ts` against `documents-before`) stay
  byte for byte the same (D1 adds nothing where no alias exists).
- **The light path:** holds. B1's proposal changes when one action refreshes the page, not the save chain or undo; B3's
  touches the inspector and the canvas's pointer handling, not its layers. Step 2's full run covers them.
- **B1's measurement** needs the measurement build and a quiet laptop (headed Chrome), as every sitting.

### 10. Q8 – my proposals (up to three)

1. **The Delete key removes the selected card(s) from the canvas** (note 9). Today Delete acts on a line, a module's
   object, a frame, a requirement card, a note and, on a live canvas, a card's label (`ModelCanvas.tsx:666-695`); on a
   plain canvas a selected card ignores it, although "Remove from this canvas" is in the card's and the selection's menus
   (`canvas-host.tsx:478`, `:659`) and the command exists (`removeCanvasItems`, `commands/canvas-item.ts:395`). **Why:**
   Łukasz tidies canvases daily; the key is where the other objects already are. **Cost:** small (one branch in the key
   handler calling `ui.remove` / `ui.removeSelection`, one undo step with the toast's Undo; a spec). **Risk:** removing a
   card by a stray Backspace; it removes only the card, never the model object (D-47 unchanged), and Undo brings it back.
2. **Place the other end's card from an attribute's, a column's or a mapping's panel** (note 10). The entity and table
   panels already place a feeding or fed card beside the selected one (`ui.placeBeside`, `entity-panel.tsx:269`, `:287`);
   the attribute's "Comes from", the column's mappings and the mapping panel name the other end with no way to place its
   card. **Why:** following a mapping to a table not on the canvas is a daily move on KB's mapping canvases. **Cost:** small
   to medium (the same `placeBeside`, a button per listed item that is not on the canvas). **Risk:** low; to check with
   Łukasz first where he looked (the note says "to check").
3. **The Markdown dialog opens at once** (note 11): the click builds the tree, the Markdown and the dialog before the next
   paint (`openMarkdown`, `editor.tsx`), so a large document blocks the page (206 ms on KB in development). **Why:** INP
   above 200 ms is "poor"; the fix is general. **Cost:** small (the dialog opens with "Preparing Markdown…", the text is
   built after the paint, as the PRD of note 11 says); first a production-build measurement on "Performance test"'s
   dictionary to show it is above 200 ms there too. **Risk:** low; the text is the same (`tests/document-markdown-bytes.test.ts`).

Not proposed: keeping an old source comment as a note on re-import (it changes the import's plan and review: larger than
this slice's items).

### 11. The plan for step 2

One step, as the PRD's light path says: D1 (options, builder, labels, hint, preset), B4 (the armed class), B2 (the nine
classes), B3 (the inspector's kept panel, `select-none`, Shift+mousedown), B1 (as A5 decides, with its sitting), B6 (the
parked input, the card's action, the unit test), the proposals Łukasz accepts; unit tests and `e2e/slice-46/` (a spec per
criterion and per move; B3's and B6's fail without the fix); `npm run ui:check` before and after; lint, typecheck,
`npm test`, the earlier specs of what it touches, the full run; the docs and decisions quoted in full; `ideas-to-append.md`
appended to `docs/ideas.md`; the manual acceptance steps. A draft PR into `dev` opens at the start of step 2.

## Step 2: build, check and close (5 December 2026)

### What was built

- **D1, aliases in the dictionary** (A1, A2): `alias` first among `DICTIONARY_ENTITY_FIELDS` and second among
  `DICTIONARY_COLUMNS` (`sections.ts`); `buildDictionary` prints "Alias: {alias}" as a meta line of its own under the
  entity's heading, the column after Attribute, left out of an entity's table when none of its attributes has one
  (`columnsFor`, the widths of the "as a column" layout shared again), and a labelled card line in the cards layout
  (`builders.ts`, `aliasOf` trims and drops a blank alias). Off in the defaults and in every recipe stored before (no
  marker); on, both, in "Data dictionary for the business" (`presets.ts`); "Alias" in English, Polish and German
  (`labels.ts`) and in the editor's options (`section-options.tsx`); the hints "No entity in this document has an alias."
  and "No attribute in this document has an alias." under each list (`hints.ts`). Dimensional entities come through the
  same builder. The Markdown needs nothing of its own.
- **B4, the armed delete** (A3): `ConfirmDelete`'s armed class adds `w-full min-w-0 shrink` (`fields.tsx`): the button is
  as wide as its row and its text wraps; its texts and test ids are unchanged, so no earlier spec changes.
- **B2, white side panels:** the two `aside`s (`side-panels.tsx`), the left panel's four sticky headers
  (`left-panel.tsx`), `AppShell`'s three wrappers and `global-error`'s body on `bg-im-surface`. The other `im-panel`
  uses stay, as step 1 listed. No token changed.
- **B3, smooth navigation:** the inspector chooses a panel with `panelFor(selection)`; a selection the page does not know
  yet keeps the panel shown before it, at most `HELD_MS` (3 s), never the Overview between (`inspector.tsx`). Panel
  words are not selectable (one rule in `globals.css` on the side panels' labels, headings, the kind line, buttons and
  tabs; `Kind` has `data-kind-line`); the canvas's `onMouseDownCapture` prevents a Shift+mousedown's default and drops a
  text selection left elsewhere (`ModelCanvas.tsx`). **The cost of the alternative Łukasz asked about** (the panel
  showing the new item at once from what the create returned): every panel reads its item and everything around it
  from the page's index (`ix`: the entity, its attributes, mappings, requirement links, classifications, copies), which
  only the fresh page brings; showing the item from the answer would mean a client-side overlay of rows on the page's
  model for every kind of create, merged until the fresh page arrives, so step 1's proposal (keep the previous panel)
  was built.
- **B1, the names switch** (A5): `setCanvasNamesAction` without `refreshed` (`frame.ts`).
- **B6, the parked input** (the slice's most important fix): `src/ui/parked-inputs.ts` keeps a mapping's waiting column
  per mapping. The mapping panel (`mapping-panel.tsx`) parks it when it goes (a task later, past React's development
  remount), with the toast "Not saved: the input {column} of the mapping to {Entity.attr}. Open the mapping again to save
  it.", takes it back when the mapping's panel opens again, on any canvas, and holds the leave guard while one waits;
  leaving the rule field written saves the input with the rule (`onRuleBlur` → `savePending`, which never sends twice);
  a refusal after the panel went parks it and says so; choosing "Direct copy" or a second "Add to mapping" says the
  waiting column is not added; deleting the mapping drops it.
- **B6, "Already mapped: settle"** (A7): `settleAlreadyMapped` (`actions.ts`), offered first on a new column's card only
  while the column is an input of a live mapping (`actionsFor`); `settleChangeMapped` (`commands/source-change.ts`,
  `model.edit`), `settleChangeMappedAction`, the card's `DIRECT` entry; the undo step "Settle {label}"
  (`change-label.ts`). The server's own settling of an added input (`settleAfterWrites`) was already right and now has
  its unit test.
- **Q8, the Delete key:** Delete and Backspace on a `card` or `multi` selection of a canvas that is not live remove the
  card or cards (`removeCardsRef` → `remove`, `group.removeSelection`), with their toasts and Undo; a live canvas keeps
  its card's label question and says to remove several cards one at a time. Text fields are untouched (`isTyping`).
- **Q8, the Markdown dialog:** `ExportDialog`'s `text` may be null (`preparing`, Copy and Download disabled);
  InfoDocumenter's button and dialog are their own component, `MarkdownControl` (`markdown-dialog.tsx`), so a click
  renders only them; the editor hands it a stable `prepare` that reads the recipe at the click; the text is built after
  the next paint.

### Earlier specs changed, with their reasons

- `e2e/slice-10b/S10B-06.spec.ts`: "after the click, Delete is the card's own: on an ordinary canvas nothing goes" is
  now Q8's Delete: the card leaves the canvas with its line, the relationship stays in the model, Undo brings both back.
- `e2e/slice-25/S25-03.spec.ts`: the stored columns of "Retail Co – data dictionary" after ticking Keys hold "alias"
  (the preset's, D1).
- `playwright.config.ts`: the two measuring specs are measurement-build only, as S11-13.

### B1: the names switch, before and after (A5)

`e2e/slice-46/S46-05-names.spec.ts` in the measurement build (headed Chrome 158, 1,536 × 864), on "Performance test"
with an alias on every entity and attribute (41 and 779), in S6A-09's two views, both check boxes, without exceptions
and with five entity cards' exceptions (both dimensions), 3 balanced rounds per case, medians. "Names shown": from the
click until the check box shows its new state and the next frame. "Main thread after them": the long tasks (over 50 ms)
after that until 2.5 s pass without one: the fresh page's redraws. Before: `d3d2787` (step 1's code); after: `7a23f4e`.

| Cards | View | Check box | Click | Names shown (ms) before / after | Main thread after them (ms) before / after | Last long task (ms after the click) before / after |
| --- | --- | --- | --- | --- | --- | --- |
| no exceptions | 30 % | entity aliases | on | 49.5 / 59.3 | 0 / 0 | 0 / 0 |
| no exceptions | 30 % | entity aliases | off | 78.2 / 47.9 | 57 / 0 | 737.2 / 0 |
| no exceptions | 30 % | attribute aliases | on | 45.8 / 62 | 0 / 0 | 0 / 0 |
| no exceptions | 30 % | attribute aliases | off | 65.4 / 52 | 53 / 0 | 509.8 / 0 |
| no exceptions | 100 % dense | entity aliases | on | 120.9 / 136.6 | 184 / 0 | 639.7 / 0 |
| no exceptions | 100 % dense | entity aliases | off | 112.8 / 111.8 | 92 / 0 | 770.5 / 0 |
| no exceptions | 100 % dense | attribute aliases | on | 175.5 / 176.8 | 230 / 0 | 694.2 / 0 |
| no exceptions | 100 % dense | attribute aliases | off | 170.4 / 143.3 | 147 / 0 | 909.3 / 0 |
| 5 with exceptions | 30 % | entity aliases | on | 66.7 / 53.6 | 122 / 0 | 594 / 0 |
| 5 with exceptions | 30 % | entity aliases | off | 80.1 / 71.6 | 60 / 0 | 860.6 / 0 |
| 5 with exceptions | 30 % | attribute aliases | on | 65 / 74.3 | 64 / 0 | 754.3 / 0 |
| 5 with exceptions | 30 % | attribute aliases | off | 49.5 / 74.8 | 64 / 0 | 650.7 / 0 |
| 5 with exceptions | 100 % dense | entity aliases | on | 146.6 / 106.7 | 281 / 0 | 886.4 / 0 |
| 5 with exceptions | 100 % dense | entity aliases | off | 143.5 / 98.5 | 187 / 0 | 1000.7 / 0 |
| 5 with exceptions | 100 % dense | attribute aliases | on | 227.6 / 148.3 | 401 / 0 | 1591.4 / 0 |
| 5 with exceptions | 100 % dense | attribute aliases | off | 203.2 / 155.2 | 253 / 0 | 1038.9 / 0 |

**Result:** after the switch nothing runs any more: the 53 to 401 ms of long tasks that landed 0.5 to 1.6 s after the
click (the lag Łukasz saw, worst at 100 % with exceptions) are gone in all 16 cases. The time to the names themselves is
unchanged within the sitting's spread (slice 11's bar of 60 ms at 30 % and 300 ms at 100 % holds on both sides). KB's
largest canvas (23 entity cards, 1 December backup's copy) draws far less than these views.

### Q8: the Markdown button, before and after

`e2e/slice-46/S46-08-markdown.spec.ts` in the measurement build, on "Performance test"'s two largest documents (slice
26's dictionary preset and source-to-target preset, every mapping shown; the recipes stored without slice 46's Alias so
both builds read them), 5 clicks after a warm-up, medians. "Click handler": the click's own handler with React's commit;
"first frame": from the click to the first animation frame after it (the page paints after it); "text shown": until the
box holds the text. Before: the three files of the Markdown dialog as `d3d2787` had them; after: `14d7756`.

| Document | Markdown | Click handler (ms) before / after | First frame after the click (ms) before / after | Dialog in the first frame | Text shown (ms) before / after | Longest long task (ms) before / after |
| --- | --- | --- | --- | --- | --- | --- |
| Data dictionary for the business | 34,815 characters | 5.8 / 0.7 | 104.9 / 84.5 | yes / yes | 131.4 / 130 | 105 / 84 |
| Source-to-target | 171,706 characters | 27.1 / 1.4 | 310.7 / 183 | yes / yes | 354.3 / 272 | 310 / 182 |

**Result:** the click's handler was never the slow part (27 ms before on the largest document); the time was the frame
after it, which drew the dialog with the whole text (311 ms). Now the first frame comes after 183 ms with the dialog in it
("Preparing Markdown…") and the text follows (272 ms against 354). **Assumption, not traced:** the 183 ms left is the
modal dialog's opening over a large preview (Radix's scroll lock and `aria-hidden` on the page restyle it); the editor no
longer renders on the click (`MarkdownControl`). KB's document (about 120 KB of Markdown) lies between the two; Łukasz's
206 ms were measured in development. My first two attempts at this figure measured the wrong thing (a synthetic click
has no Event Timing entry; a frame's timestamp can precede the click's end); `before`, `after`, `before2`, `after2`,
`before3` and `after3` in `.data/measure/s46/` are kept but not quoted.

### ui:check and the documents

- `npm run ui:check -- --only canvas,editor,star,project-home,workspace-home`, before (`dev`'s `src/` at `00f77b1`) and
  after (`3636876`), 229 screen views each (1,280, 1,440 and 1,920 px light and dark, 390 px light), with two new screens
  (`canvas-attribute-armed`, `editor-dict-options`): no overlap, text out of its control, words run together, control
  past the edge or cut text on either side. The one difference is `editor-dict-options`' two new Alias check boxes (two
  controls more, one more native 13 px check box under 24 px, as its neighbours; F9). `canvas-attribute-armed` shows
  the armed text on one line running out of the panel before, wrapping inside it after. The comparison:
  `.data/ui-check/slice-46-before-and-after.html` (the script names a comparison by slice 37 or 38 only; renamed).
- `npx tsx scripts/document-texts.ts s46-after`: the 18 files (six documents' Markdown, HTML and CSS) are byte for byte
  those of slice 43 (`documents-slice-43`), so D1 adds nothing where nothing has an alias.

### Manual acceptance (Łukasz, on `npm run dev:pg` with the demo accounts, then on KB as he decides)

1. **D1.** In "Retail Co – DWH", give Customer the alias "Kunde" and Customer.email "E-Mail" (the entity's and the
   attribute's panels). Documentation → "Retail Co – data dictionary" (made from "Data dictionary for the business"):
   the preview shows "Alias: Kunde" under Customer's heading and an Alias column with "E-Mail" in Customer's table; Sales
   Order's table has no Alias column. "Print / PDF" shows the same; "Markdown" shows "Alias: Kunde" and the column.
   Untick Alias among the entity fields: the line goes. In a document whose dictionary has no alias anywhere, tick
   Alias: the hint "No entity in this document has an alias." shows under the fields.
2. **B4.** On "Sales star" or "Customer & orders", make the details panel as narrow as it goes (its grip), select
   Sales Order.total_amount and press Delete in its panel once: the second click's text wraps inside the panel and can
   be read whole. The same for the relationship Country–Customer Address on the star (a lookup through it).
3. **B2.** Both side panels are white in Light, and their dark counterpart in Dark (the person's menu); the canvas
   between them stays grey.
4. **B3.** Select Customer, press "Add attribute" in its panel: the panel goes from Customer to the new attribute with
   no Overview between. Click a line of text in a panel, then Shift+click a card: no text turns blue. Double click a
   panel's label ("Name", "Definition"): nothing is selected. If another move still flashes, name it here.
5. **B1.** On the largest canvas, switch "Entity aliases" and "Attribute aliases" under "Names ▾" a few times, at 100 %
   and zoomed out: the names change at the click and nothing stutters a second later.
6. **B6.** In CRM's mapping of Customer.first_name (a direct copy), "Add an input…" another column: it waits as "not
   saved yet". Click a card: a toast says "Not saved: the input … Open the mapping again to save it."; open the mapping
   again: the column still waits. Write a rule and leave the field: the input is saved with it. On a new column's change
   (after a re-import) do the same: the change settles ("Settled: mapped to …"), and one Undo takes both back.
7. **Q8.** Select a card and press Delete: it leaves the canvas, stays in the model, and the toast's Undo brings it back;
   Shift+click two cards and press Backspace: both go, one Undo. Open a large document's "Markdown": the dialog opens at
   once with "Preparing Markdown…", then the text.
8. **Q8, keys in a text field.** Select a card, then put the focus in a text field of its panel (the name, or a
   definition in its editor) and press Backspace and Delete: they edit the text, and the card stays on the canvas.
9. **On KB (A6):** open the key mappings of the code entities (Directorate, Storey, Strategy, AreaType,
   ResponsibleArea, StrategyActivity, StrategyEntryStatus) and check whether `CODE.KAT_ID` is an input. Where it is not,
   add it again (with its rule, leaving the field): it saves and settles the change by itself. Where it is, GEDA's page
   shows "Already mapped: settle" on `CODE.KAT_ID`'s change: press it. The change is settled. **Note** every key mapping
   that already had a rule and still lacks `CODE.KAT_ID` as an input: a parked input waits only on a mapping without a
   rule (D-48), so that would be a cause other than the parked input, which Łukasz reports as a separate bug.

Łukasz approved the six decision texts as written (D-97 and the notes on D-48, D-56, D-64, D-81, D-89; 5 December
2026). If slice 45 merges into `dev` first and takes D-97, this slice's decision becomes D-98 before the merge (the
decision, its notes' references, CLAUDE.md and this document).

### Tests and checks

- **Unit:** `tests/document-dictionary-alias-46.test.ts` (15: the options, the field, the column in three layouts,
  dimensional entities, the languages, the tree unchanged without aliases, the hints); `actions.test.ts` (5 more:
  "Already mapped: settle" offered, its words, several mappings, the refusals, the undo label); `settle.test.ts` (an
  input added to an existing mapping settles its change, the gap step 1 found); `src/ui/parked-inputs.test.ts` (3).
  `npm run lint`, `npm run typecheck`, `npm test`: 2,942 passed, 18 skipped (one earlier run had the own-model guard time
  out at 6 s under the suite's load; it passes alone and in the next run).
- **e2e, `e2e/slice-46/`:** S46-01 (two tests), S46-02 (two), S46-03 (three), S46-04 (three: the create's panel and the
  Shift+click fail on step 1's code, as step 1 reproduced), S46-05 (two: the names' answer without a fresh page, and a
  control that a look's answer has one), S46-06 (three), S46-08's Delete (three) and Markdown dialog (one): all pass
  locally. S46-07 is the full run below. The measuring specs `S46-05-names` and `S46-08-markdown` are measurement-build
  only (`playwright.config.ts`).
- **The full run:** the first, on `3636876` ([run 47537418947](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47537418947)),
  failed two earlier specs that this slice's decisions change: `S10B-06` (a second Delete with `customers` selected,
  "nothing goes") and `S16-10` (it selected a panel label's text, which B3 makes unselectable; now the entity's
  definition). Both updated (above) and passing locally. The second, on `3e5cf52`
  ([run 47539148942](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47539148942)): **1,080 passed, 16
  skipped, 0 failed, 0 flaky, no expected failures**, 16 min 23 s from start to end.

| Part | Time | Heap peak |
| --- | --- | --- |
| 1 | 9 min 31 s | 1,366 MB |
| 2 | 11 min 57 s | 1,701 MB |
| 3 | 13 min 38 s | 1,328 MB |
| 4 | 10 min 35 s | 1,318 MB |
| 5 | 7 min 34 s | 1,382 MB |
| 6 | 5 min 21 s | 1,664 MB |
| 7 | 8 min 40 s | 1,499 MB |
| 8 | 8 min 32 s | 1,215 MB |
| 9 | 10 min 0 s | 1,363 MB |
| 10 | 8 min 29 s | 1,137 MB |
| 11 | 5 min 30 s | 1,142 MB |
| 12 | 7 min 59 s | 1,593 MB |

The highest peak is part 2's 1,701 MB, under the 2 GB at which a part is added. Later commits touch only Markdown in
`docs/` (the run stays valid: `git diff --stat 3e5cf52..HEAD`).
