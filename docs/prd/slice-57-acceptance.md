# Slice 57 – Help 4c: chapter H, InfoDocumenter – acceptance (step 1: reconnaissance)

Branch `slice/57-help-4c-infodocumenter`, from `dev` at `fd4612c` (contains the tag `slice-56` on `4424ae5` and the docs
merge `df86a8b`). The fix `fix/s48-03-figures-timeout` is **not** merged (no branch or pull request of that name exists),
so the branch starts without it. The PRD `docs/prd/slice-57-help-4c-infodocumenter.md` and the accepted texts
`docs/prd/help-4c-topics.md`, both copied from Łukasz's Downloads folder on 13 December 2026 (no " (1)" copies there) and
checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `slice-57-help-4c-infodocumenter.md` | identical | `63c09774798063e90e9430985763a66d5baaae14ed53c4ed230a921dd7f696b4` |
| `help-4c-topics.md` | identical | `e39611ba4992a4fab9f3597d708d69bcbc132e516b468427e42f7a49e5bb0cbc` |

No application code in this step. Every label and message below was read in the code (file and line given). **No screen
was opened**: the example holds one document only, and the code gives the words the marks ask for. Screens (the demo
server, a reader of the example) come with step 2, the click-through with step 3. KB was not opened, read or measured.

**The slice number:** 57 is free (no tag, branch or PRD `slice-57` before this one). Confirmed. **`HELP_SOON` after this
slice** (`src/domain/help/topics.ts:3208-3255`): H leaves it; **J (8), K (6) and L (2) «Help 5»**: 16 topics still to
come; the first greyed is chapter J's «The catalog entry», «Help 5».

## 0. Findings that change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| F1 | **The Documentation tab's row names the workspace's language and A4, not the document's.** `metaLine(d, language)` (`src/modules/infodocumenter/app/tab.tsx:67`) is given the workspace's `doc_language` for every row (`src/compose/home.tsx:31`), and «A4» is a literal (`domain/document-list.ts:24`). The sign-off package in Polish would read «… · English · A4 · …». An InfoDocumenter defect, outside this slice's scope («Changes to InfoDocumenter» are out). | D-S1 |
| F2 | **The example's dictionary holds the live canvas GDPR-3**, which slice 56's D-T7 meant to leave out: `addExampleDocument` filters `canvases` (`src/modules/infodocumenter/data/example.ts:30`), but `diagramCanvases` takes every project's canvases from the links first (`domain/figures.ts:131-134`), and GDPR-3 has a link to *Learn: F Canvas*. The committed seed has 58 figures, GDPR-3's among them. Stage 1 sign-off (8 December) has no such canvas, so the figure is «gone»: the dictionary's Diagrams print «(canvas no longer exists)» (`domain/document/figure.ts:197`, `figure-node.ts:55`, `labels.ts:201`). | D-T2 (fixed in step 2) |
| F3 | **The ETL and sign-off presets start without the «“Draft” mark».** `watermark: false` (`domain/presets.ts:78`, `:96`); a new document from a baseline always starts without it (`domain/commands.ts:156`). The mark is the style's switch «“Draft” mark» (`app/style-panel.tsx:73`); its text is «DRAFT · live model» or «DRAFT · baseline {n}» by the source (`domain/document.ts:185`, `:206`), on every page but the title page, whatever the cover's status. A specification made as New document makes it carries **no** watermark: H5 walk 2 and S57-03's «DRAFT · live model» need the seed to tick it. | D-S2 |
| F4 | **The ETL preset's Diagrams draw every canvas of the scope as on the canvas** (`presets.ts:80`, `diagramFigures`): 57 figures in the example, not one Learn: D canvas. «Landscape, turned» is an `Orientation`, not a `Size` (`app/figure-editor.tsx:38-50`). | D-S3 |
| F5 | **The ETL preset's sections** are Conventions and notation, Diagrams, Source-to-target mapping, Source tables, InfoCube's Dimensional model (its kind names the preset and InfoCube is on in the example: `src/modules/infocube/domain/document-section.ts:85`, `presets.ts:83`), Data quality rules: six, no Introduction (`presets.ts:79-85`). Its `Mappings included` is `Not drafts` («Approved and in review; drafts are left out.», `presets.ts:77`, `app/editor.tsx:134-138`); the story's «All» is a change the seed makes. | §2 rows 6–7 |
| F6 | **The list is ordered by name**, the same name newest first (`documentOrder`, `domain/document-list.ts:30-32`): Data dictionary for the business, **Sign-off package for the client, Source-to-target specification for ETL**. | §2 row 3 |
| F7 | **The document's pages (`/w/{ws}/d/{id}/view`) are linked from nowhere in the app**: the tab's name and `Open` go to the editor (`tab.tsx:63`, `tab-actions.tsx:92-94`; `documentHref` without `view`, `src/app/_lib/paths.ts:9`). A help place may still open them (the route exists, `src/app/w/[workspaceId]/d/[documentId]/view/page.tsx`); their bar says «Open the recipe» in the example (`app/pages.tsx:157-159`). | Q4, D-S6 |
| F8 | **Two topics would share the Documentation tab:** H1 and the module topic (`places.m_infodoc`, `/w/{ws}?tab=docs`). The test refuses two topics on one place but `i_create`/`m_baselines` (`tests/help-topics.test.ts:165-170`). | D-S6, D-T6 |
| F9 | **A topic has one chapter** (`HelpTopic.chapter`, `topics.ts:71`); the navigation lists `HELP_TOPICS` by chapter in the array's order (`src/app/_components/help-page.tsx:116-131`). | Q7, D-S5 |
| F10 | **The editor's selection is the page's own state**, always «Document» first (`app/editor.tsx:205`); nothing in the address selects a section. The Markdown dialog is `MarkdownControl`'s own state (`app/markdown-dialog.tsx:64`); nothing opens it from the address. | Q6, D-S6 |
| F11 | **The changes section's heading quotes the baseline with “…” in every language** (`domain/sections-changes.ts:126`): in Polish «Zmiany od “Stage 1 sign-off”», while the cover writes «Baseline „Hand-over to developers” z dnia …» (`labels.ts:252`). Not a defect of this slice; noted in `docs/ideas.md` in step 4 if Łukasz wants it. | Note |
| F12 | **`scripts/document-texts.ts` and the Markdown byte test do not read the example**: they build the demo's three documents and `tests/lib/markdown-documents.ts`' (`scripts/document-texts.ts:5-8`, `tests/document-markdown-bytes.test.ts:1-9`). The example's new documents change neither; only a change of InfoDocumenter's renderer would (D-S1 (a) touches the tab only). | S57-05 |

## 1. Q1 – The two documents in the seed; Compare; how they go in

**Where they go:** `addExampleDocument` (`src/modules/infodocumenter/data/example.ts`), run by `buildExample` after the
hand-over (`src/compose/example-seed.ts:104-106`). `document_definition` is baseline «out» (`domain/tables.ts:12`) and Compare
compares only entity, attribute, mapping, relationship, requirement, source table and source column (`ITEM_KINDS`,
`src/domain/baseline/compare.ts:16`): neither baseline's content changes (`example-baselines.json` stays byte for byte),
*Stage 1 sign-off* → Now keeps nine changes and *Hand-over to developers* → Now «No changes…»
(`tests/example-seed.test.ts:64-96`). Confirmed.

**The times** (`src/data/example/ids.ts:24-44`) are UTC: the hand-over is 9 December 12:00 UTC (13:00 in Warsaw). A document
from the hand-over must come after it, so the story's 12:10 and 12:30 are UTC: the tab shows them in the browser's time
zone, 13:10 and 13:30 in Warsaw (`LocalMinute`, `tab.tsx:69`).

| Key | Name | Author, time (UTC) | Preset, source | Scope, style | Sections (by the preset) |
| --- | --- | --- | --- | --- | --- |
| `infodoc:document:dictionary` | Data dictionary for the business (unchanged but F2) | Alex, 8 Dec 13:00 | `dictionary`, *Stage 1 sign-off* | whole model, `Approved`; English; «“Draft” mark» on | Text, Model overview, Conventions and notation, Diagrams (57 after F2), Data dictionary, Requirements and coverage, Data quality rules, Classification register |
| `infodoc:document:s2t` | Source-to-target specification for ETL | Alex, 9 Dec 12:30 | `s2t`, live model | whole model, **`All`** (the story); English; «“Draft” mark» per D-S2 | Conventions and notation, Diagrams (D-S3), Source-to-target mapping, Source tables, Dimensional model, Data quality rules |
| `infodoc:document:signoff` | Sign-off package for the client | Alex, 9 Dec 12:10 | `signoff`, *Hand-over to developers* | whole model, `All` (the preset's); **Polski** (D-V2); no mark (as New document makes it) | Text («Scope of this stage: …»), Conventions and notation, Model overview (its first figure), Model readiness, Diagrams (D-S4), Data dictionary, Source-to-target mapping, Requirements and coverage, Traceability, Data quality rules, Source tables, Classification register, Changes since a baseline: 13 |

Each is made by `presetSections` as New document makes it (`domain/commands.ts:140-160`: the name the preset's label, the
audience, the mappings, the watermark rule), then the story's choices on top (the spec's `All` and mark, the sign-off's
`language: "pl"`); section ids `{key}:section:{n}` as today. The sign-off's «Changes since a baseline» compares with the
previous baseline by default, *Stage 1 sign-off* (`againstOf`, `sections-changes.ts:20-21`, `:45`): the nine changes in three groups,
«Dodane (3)», «Zmienione (6)» (corrected in step 2: Customer.phone, its mapping and STATION.CAPACITY are added) (`src/domain/baseline/words.ts:106`), the older state first.

**The story test** (`tests/example-story.test.ts`) gains chapter H, by the app's own rules: each document equal to what
`presetSections` makes from its preset plus the listed choices (so a later preset change shows here); every time after the
baseline it reads; the three built by `buildDocument` over `documentStateFor` (`src/compose/documents.ts`) from the example's
snapshot: the sign-off's changes section listing the nine of `compareBaselines(stage1, handover)`, its headings in Polish
(«Spis treści», «Słownik danych», «Zmiany od “Stage 1 sign-off”»), the spec's frame watermark «DRAFT · live model», the two
Drafts into Station.geo_point in its source-to-target section with their type check, the dictionary's Diagrams without
GDPR-3. **The seed test** (`tests/example-seed.test.ts:103-107`) lists three documents.

**Deliberate gaps** (`scripts/example-gaps.ts`): documents feed no gap. None added.

## 2. Q2 – Every `[CC: check]` mark, and the other differences

| # | Where | The file says | The app | Change to the accepted text |
| --- | --- | --- | --- | --- |
| 1 | Findings 9 [CC: editor or pages] | readers see every document `Read only` | A reader of the example opens the **editor** from the tab (`Open`, F7): the bar's `Read only` badge (`editor.tsx:481`), the banner «The help's example is the same for everyone and read-only: open, preview and print its document.» (`editor.tsx:94`, `:520-529`), every option disabled, no `+ Add section`, no row buttons (`:845`); a section is still selected by a click, its options shown greyed. `Preview pages`, the zoom, `Print / PDF` and `Markdown` work (`:493-511`, enabled by `ready` only). No `Duplicate as my document` (`READ_ONLY_RIGHTS`, `domain/rights.ts:93`). The pages open only from a help place (F7). | None to the findings; the how-steps get D-S7's note. |
| 2 | Story [CC: confirm] | Compare keeps nine and «No changes.» | True (§1). | None. |
| 3 | H1 walk 2 [CC: the row's words] | the three in that order, author and time | By name (F6). Each row: the name (a link), «{audience} · {source} · {n} sections · {language} · A4 · by {author} · created {yyyy-mm-dd hh:mm}» (`domain/document-list.ts:21-27`), `Open` (`tab-actions.tsx:93`). «from baseline “Stage 1 sign-off”», «live model», «from baseline “Hand-over to developers”» (`sourceText`, `:9`). The language: F1. | «→ Data dictionary for the business, Sign-off package for the client, Source-to-target specification for ETL, each with its reader, its model state, its sections and «by Alex Modeller» (D-S1 decides whether the line also says Polski).» |
| 4 | H1 walk 3 | the specification's `Scope` | Opening the spec shows the editor; its `Options` show `Document` with `Model state` «Live model (changes as people work)» (`editor.tsx:98`) and the `Scope` fold, `Mappings included` `All` with «All mappings; drafts are marked.» (`:134`, `:681`). | «**Open Source-to-target specification for ETL.** → `Model state` «Live model (changes as people work)»; under `Scope`, `Mappings included` `All`: «All mappings; drafts are marked.»» |
| 5 | H1 walk 4 | the two Drafts marked with their type problem | The source-to-target section prints each mapping's status («Draft», `labels.ts`) and, with `Type check` ticked (the preset's columns, `presets.ts:82`), the type's reason; the Drafts are in because the spec reads `All`. | «→ In «Source-to-target mapping», STATION_STATUS.LAT and LON into Station.geo_point, «Draft», with their type check.» (the words from step 2's screen) |
| 6 | H2 walk 1 [CC: a place selects a section?] | the editor, Source-to-target mapping selected | Not today (F10); a `?section=` arrival is cheap (Q6). | D-S6. |
| 7 | H2 walk 2–3 [CC: the preset's order] | Introduction, Conventions…, Diagrams, Source tables, Source-to-target, Data quality rules | F5: no Introduction; Source-to-target before Source tables; InfoCube's Dimensional model before Data quality rules. Columns as the file says (`presets.ts:82`, labels `section-options.tsx:107-118`), `Grouping` `By target entity` / `By source system` (`:243-249`), «List attributes that have no mapping» ticked. | Walk 3 «→ Conventions and notation, Diagrams, Source-to-target mapping, Source tables, Dimensional model (InfoCube's), Data quality rules.» Walk 2 «→ `Grouping` `By target entity`; the `Columns` Target, Target type, System, Source column, Source type, Rule, Status, Type check.» |
| 8 | H2 how 1 | `Remove`, the switch | The row's buttons «Move up», «Move down», «Remove» (`editor.tsx:850-858`), the switch «Include {section}» (`:824`); `+ Add section` (`:111`). | None (D-S7's note). |
| 9 | H2 rules | «A 51st is refused» | «A document holds at most 50 sections.» (`domain/commands.ts:35`). | «A 51st is refused: «A document holds at most 50 sections.»» |
| 10 | H3 walk 2 [CC: which Learn: D canvas] | Topic: Direct copy | D-S3: *Topic: Statuses* (CUSTOMER, Customer, Station, STATION_STATUS, `src/data/example/seed.ts:549`) shows all three statuses on one figure: CUSTOMER's approved mappings, CUSTOMER.PHONE → Customer.phone In review (9 December), the two Drafts into Station.geo_point. | «→ Topic: Statuses, «Adjusted», «All rows», `Relationships` and `Mappings`, «Status marks», `Orientation` «Landscape, turned».» |
| 11 | H3 how 3 | four sizes with «Landscape, turned» | `Size`: «Whole, as large as fits», «Whole, upright», «Page width, in parts», «100 %, in parts», «75 %, in parts», «50 %, in parts»; `Orientation`: «As the document», «Portrait», «Landscape, turned» (`figure-editor.tsx:38-50`). | Two steps: «`Size`: …» and «`Orientation`: «As the document», «Portrait» or «Landscape, turned».» |
| 12 | H3 rules [CC: the words] | «Split into parts or warned» | The editor's line under the figure: «{n} figure(s) · names {pt} pt · upright / turned on the page · smaller than {min} pt: try one figure per frame, A3 paper, or the page outline on the canvas» (`src/domain/document/page.ts:111-127`); the size never draws a figure larger (the hint, `style-panel.tsx:63`). Nothing in the document itself. | «A figure's names come out smaller than the smallest size → The editor's line under it ends «smaller than {n} pt: try one figure per frame, A3 paper, or the page outline on the canvas»; the document is not changed» |
| 13 | H3 rules [CC: a deleted canvas] | – | «(canvas no longer exists)», «(frame no longer exists)» in its place, in the document's language (`labels.ts:201`, `:427`), and in the editor's list (`figure-editor.tsx:72-73`). | «A canvas or frame is deleted → «(canvas no longer exists)» in its place» |
| 14 | H3 rules | «label canvases not drawn» | «{c}: label canvases are not drawn from a baseline.» (`labels.ts:30`). | Quote it. |
| 15 | H3 walk 4 | the dictionary's Diagrams «Keys only», no mapping lines | True (`presets.ts:62`); with F2 fixed, 57 canvases. | None. |
| 16 | H4 walk 2 [CC: the Polish words] | «Spis treści», «Słownik danych», «Zmiany od …» | «Spis treści» (`labels.ts:242`), «Słownik danych» (`:266`), «Zmiany od “Stage 1 sign-off”» (`:253`, F11), «Wprowadzenie», «Przegląd modelu», «Diagramy», «Reguły jakości danych» (`:265`, `:308`, `:437`, `:314`). | «→ «Spis treści», «Wprowadzenie», «Słownik danych», «Zmiany od “Stage 1 sign-off”».» |
| 17 | H4 walk 3 | Customer and its definition in English | True: Customer «A person with an account in the booking app.» (the seed). Also the sign-off's Text («Scope of this stage: …») stays as written (`presets.ts:43`). | «→ Customer, «A person with an account in the booking app.»: the model's words as written; the introduction's text too.» |
| 18 | H4 how 1–2 | «Language of the document» | True, with the hint «Headings and labels only. Names and definitions come from the model as written.» (`style-panel.tsx:25-26`); a new document follows the workspace's (`style.language` null, `domain/style.ts:23`). | None. |
| 19 | H5 how 3 [CC: when the watermark shows] | «from a baseline … when its status is a draft» | F3: the switch «“Draft” mark»; not tied to the status. | «The style's «“Draft” mark» prints «DRAFT · live model» or «DRAFT · baseline {name}» at the top of every page but the title page; the ETL and sign-off presets and every document from a baseline start without it.» |
| 20 | H5 walk 2 | «DRAFT · live model» | Only with D-S2 (a). | Per D-S2. |
| 21 | H5 walk 3 [CC: readers] | Print for readers | Allowed (row 1); on the pages too (`PagedView`). | None. |
| 22 | H5 walk 4 | the dictionary's cover | «Baseline “Stage 1 sign-off” of 2026-12-08 13:00» as the module topic says (the time in the browser's zone). | None. |
| 23 | H5 common mistake [CC: print from Quick preview] | – | `Print / PDF` always lays out real pages first, then prints (`app/preview.tsx:353-359`, `:285-288`): no mistake there. | Replace it: «**Printing the live model as the agreed version.** Print from a baseline.» |
| 24 | H5 how 1 | `Preview pages` | The select's name «Preview pages», its options with their lines (`editor.tsx:494-503`; `preview.tsx:48-56`); «Pages out of date: this document took {s} s to lay out, so the preview shows the quick sheet while you edit.» (`:62`). | None. |
| 25 | H6 walk 2 | the front matter names *Stage 1 sign-off* | `source: "baseline"`, `baseline: "Stage 1 sign-off"`, `baseline_taken: "2026-12-08T13:00:00+01:00"` (the reader's offset) (`domain/markdown.ts:325-336`). | «→ «Preparing Markdown…», then the text; its front matter says `source: "baseline"` and `baseline: "Stage 1 sign-off"`.» |
| 26 | H6 open [CC: a place opens the dialog?] | – | No (F10); D-S6. | «Open in example: the dictionary's editor»; walk 2 «Press `Markdown`». |
| 27 | H6 rules | Mermaid 9.4, 10.9, 12.3 | 9.4.3, 10.9.5, 12.3.0 (CLAUDE.md, slice 34). | The full versions. |
| 28 | H7 walk 2 [CC: the cover's words] | – | The cover's row «Stan modelu»: «Baseline „Hand-over to developers” z dnia 2026-12-09 13:00» (`labels.ts:245`, `:251`); the footer's left «{workspace} · {state}». | «→ «Stan modelu: Baseline „Hand-over to developers” z dnia 2026-12-09 13:00».» |
| 29 | H7 walk 3 [CC: the Polish heading] | «Changes since Stage 1 sign-off» | «Zmiany od “Stage 1 sign-off”», groups «Dodane (3)», «Zmienione (6)» (corrected in step 2: Customer.phone, its mapping and STATION.CAPACITY are added), columns «Rodzaj», «Element», «Co się zmieniło» (`labels.ts:393`, `:255-256`; groups `words.ts:106`). | Walk title «**Read «Zmiany od “Stage 1 sign-off”».**» |
| 30 | H7 how 2 | `Compared with` | The changes section's option (`sections-changes.ts`; its label read in step 3 from `section-options.tsx`). | Checked in step 3. |
| 31 | H7 rules | «Nothing to compare with yet.» | True (`labels.ts:27`; Polish `:258`), also «The baseline this section compared with no longer exists.» (`:28`). | Add the second line. |
| 32 | D-V4 [CC: a shared topic] | – | F9; Q7. | D-S5. |
| 33 | D-V5 [CC: each label] | – | Q5: all three can carry one. | D-T5. |

**Other differences** (no mark; the app wins):

| Topic | The file | The app | Change |
| --- | --- | --- | --- |
| H1 how 1 | `New document`: pick a preset and a `Document name` | New document's dialog (`tab-actions.tsx`); the name is the preset's label, renamed in the editor's bar (`editor.tsx:479-485`, «Document name» is its hidden label). Read in step 3. | Checked in step 3. |
| H1 how 2 | `Options` → `Document` | The right panel with «Document» selected: «Model state, scope, style, cover» (`editor.tsx:105`), `Model state`, the folds `Scope`, `Style`, `Header and footer`, `Cover`, `Sharing` (`:647-720`). | None. |
| H1 how 3 | «Private» or «Shared with the workspace» | The `Sharing` fold's choice and «Audience (for your own orientation)» (`:710-719`); the words of `SharedChoice` read in step 3. | Checked in step 3. |
| H1 rules | Sharing | «Only modelers, admins and owners share documents.» (`domain/rights.ts:16`). | Quote it. |
| H2 walk 4 | «Each section starts on a new page» | True: `Start on a new page` on by default (`newSection`, `presets.ts:126`), Standard template. | None. |
| H4 rules | «A heading typed by hand: kept» | True (`domain/document.ts:144`). | None. |
| Related | titles | `m_infodoc`, `m_baselines`, `i_compare`, `i_create`, `f_outline`, `f_frames`, `a_show` (Model checks), `c_conventions`, `f_notation` exist. | The ids. |

## 3. Q3 – The Help 1 to 4b texts the additions change (the sweep)

| Topic | Today | Proposed |
| --- | --- | --- |
| Organizations and workspaces (A), walk 3 (`topics.ts:135`) | «`Documentation (1)`» | «`Documentation (3)`» |
| Statuses (D), rule (`:1410`) | «The section's `Mappings included`» | «The document's `Mappings included` (under `Scope`)»: it is the document's, not a section's (`editor.tsx:661-685`) |
| IE and UML notation (F), related (`:2194`) | `soon: "Figures"` | `h_figures` |
| The page outline (F), related (`:2229`) | `soon: "Figures"` | `h_figures` |
| InfoDocumenter (module), walk 1–2 (`:2992-2993`) | «one shared document»; «Open it.» | «three shared documents»; «Open Data dictionary for the business.» (its eight sections unchanged) |
| InfoDocumenter, rule (`:2998`) | «reads the live model → its pages carry «DRAFT · live model»» | «… while its «“Draft” mark» is on» (F3) |
| InfoDocumenter, related (`:3011`) | `soon: "Documents and presets"` | `h_documents` |
| Baselines (module), walk 4 (`:3035`) | «Look at the example's document.» | «Look at Data dictionary for the business.» (three documents now; the sign-off package is made from the hand-over) |
| Creating a baseline, related (`:3087`); Compare with now, related (`:3123`) | `soon: "Documents from a baseline"` | `h_baseline_docs` |
| Projects and canvases, the catalog, chapters B–G's counts | entities, tables, mappings, requirements, canvases | unchanged: documents count in none |

**Visible elsewhere, no text to change:** InfoCatalog's drawer in the example lists the documents that include an item
(`documentsIncluding`): Customer and most items gain the two new documents in their Context and Impact. No help text counts
them; step 3 reads the drawer once.

`HELP_SOON`: H goes. `docs/help/README.md`: 81 active (Help 4c's 7), 16 still to come, H's backlog list removed.

**Earlier specs and tests I expect to change:**

- Topic counts (74 → 81 topics, 23 → 16 still to come; the first greyed is chapter J's «The catalog entry», «Help 5»):
  `e2e/slice-48/S48-03.spec.ts:48-52`, `e2e/slice-50/S50-01.spec.ts:16-17`, `e2e/slice-51/S51-01.spec.ts:18-19`,
  `e2e/slice-52/S52-01.spec.ts:16-17`, `e2e/slice-53/S53-01.spec.ts:16-17`, `e2e/slice-55/S55-01.spec.ts:17-21`,
  `e2e/slice-56/S56-01.spec.ts:17-19`. With D-S5 (a) the navigation holds **82** `help-topic` buttons (H7 twice) for 81
  topics: these specs count buttons, so they read 82.
- The portfolio's Help line: `e2e/slice-54/S54-02.spec.ts:32`, `e2e/slice-55/S55-04.spec.ts:31`,
  `e2e/slice-56/S56-04.spec.ts:24`.
- The "?" registry as the specs read it: `e2e/slice-48/S48-01.spec.ts` (each key's place: three new keys in the editor).
- `e2e/slice-48/FH-02.spec.ts:17` (the Documentation tab: still contains the dictionary; unchanged unless it counts rows).
- Unit tests: `tests/help-topics.test.ts` (81: 19 guides, 56 terms, 6 modules; chapter H's and I's orders; places 81, the
  shared ones; the soon list `["J Help 5", "K Help 5", "L Help 5"]`, 16; the app's words), `tests/help.test.ts` (three keys),
  `tests/help-figures.test.ts` (unchanged: guides draw no figure; 56 figures, 58 canvases), `tests/example-seed.test.ts`
  (three documents), `tests/example-story.test.ts` (chapter H), `tests/example-store.test.ts` (only if it lists
  documents), the portfolio's unit test (its shape only), `scripts/ui-check.ts`'s screens (step 4).
- Not changed: slices 25–36's specs (the demo's documents), `tests/document-markdown-bytes.test.ts`,
  `scripts/document-texts.ts` (F12).

## 4. Q4 – Guides with documents as places; the place kinds; the help test

**Place kinds needed:** the Documentation tab (exists: `{ home: "docs" }`); a document's **pages** (`/w/{ws}/d/{id}/view`,
F7); a document's **editor** (`/w/{ws}/d/{id}`); the editor **with a section selected** (new, Q6). Proposed `HelpOpen`:
`{ document: "<seed key>", view: "pages" | "editor", section?: "<section type>" }`, its words «on the pages of “{name}”»,
«in the editor of “{name}”», «in the editor of “{name}”, with {section's name} selected» (`sectionName`, `editor.tsx:121`).
`helpPlace` reads the document from the seed by its key, the section by its type (each type once in these documents).

| Topic | Id | Place (D-S6) |
| --- | --- | --- |
| H1 Documents and presets | `h_documents` | the Documentation tab (shared with `m_infodoc`, F8) |
| H2 Sections | `h_sections` | the spec's editor, «Source-to-target mapping» selected |
| H3 Figures | `h_figures` | the spec's editor, «Diagrams» selected |
| H4 The document's language | `h_language` | the sign-off package's pages |
| H5 Print and PDF | `h_print` | the spec's pages |
| H6 Markdown export | `h_markdown` | the dictionary's editor |
| H7 Documents from a baseline and changes since it | `h_baseline_docs` | the sign-off package's editor, «Changes since a baseline» selected |

**The help test's rules for guides:** a guide has no `rules` (`tests/help-topics.test.ts:41`, `!!t.rules?.length === (kind !==
"guide")`). **Every H topic in the accepted file has a «Rules the app applies» table**; Help 4b's guides moved theirs to
«Good to know» notes (`HelpNote`). Proposal (D-T7): as slice 55's and 56's guides, each rule becomes a note «{when}. {what}»
under «Good to know», and «Common mistakes» stay as notes too. A guide draws no figure (`help-page.tsx:178`, terms only), so
`tests/help-figures.test.ts` is unchanged. The first walk step stays «Open the example on this topic.» (`:39`).

## 5. Q5 – The three "?" (D-V5)

| Label | Key | Topic | Where it is drawn | How |
| --- | --- | --- | --- | --- |
| `Model state` | `modelState` | `h_baseline_docs` | `app/editor.tsx:650`, `<H>Model state</H>` (a heading, not a `Field`; the select's own label is `aria-label`) | a `HelpTerm` beside the text inside `<H>`, as slice 55's `Coverage` |
| `Language of the document` | `docLanguage` | `h_language` | `app/style-panel.tsx:116`, `<Field label={T.language} …>` (the constant `STYLE_TEXTS.language`, `:25`) | `help` |
| `Mappings included` | `mappingsIncluded` | `h_documents` | `app/editor.tsx:681`, `<Field label="Mappings included" …>` | `help` |

**What it takes:** InfoDocumenter's `Field` (`app/field.tsx:15-21`) passes `label`, `hint`, `testId` and children to
`src/ui`'s `Field`, which has `aside` for the "?" (`src/ui/components/field.tsx:34-35`) but no `help`. One prop: `help?:
HelpKey`, drawn as `aside={<HelpTerm term={help} label={label} />}` as InfoMapper's own `Field` does (`src/app/_panels/fields.tsx`).
The help test's reader finds `help="…"` on any `Field` element and follows the constant (`tests/lib/help-labels.ts:1-12`).
A module's `app` part may import `src/ui/help-term.tsx` (the layer rules). All three are drawn for readers (read-only
panels), so the example shows them; the editor is inside `AppShell`, so the popover's «See example →» works there.

## 6. Q6 – What a reader of the example may do; the Markdown dialog

**A reader** (everyone, in the example's window): the tab's `Open`; the editor read-only (§2 row 1): select a section (its
options greyed), switch `Preview pages` and the zoom, `Print / PDF` (lays out real pages first), `Markdown` (`Copy`,
`Download .md`); the "?". Not: rename, sections, options, style, sharing, duplicate, New document, delete. **The pages**
(`/view`): the laid-out pages and «Open the recipe»; `?print=1` opens the print dialog once laid out (`view/page.tsx:2-3`).

**A section selected by a place** (`?section={type}`): the editor reads it once while it is in the address (slice 53's
`dialogArrival` rule, `src/ui/tab-dialog-arrival.ts`), selects that section and scrolls the preview to it
(`preview.current.scrollTo`, `preview.tsx:114`), as a click does. About two hours with its e2e step. Recommended.

**The Markdown dialog by a place** (`?dialog=markdown`): the editor would wait until the source's model is in and the tree
built (`ready`), then open `MarkdownControl` from outside (its state is its own today, `markdown-dialog.tsx:64`) and start the
job. About half a day with the waits and an e2e step. **Not recommended**: the walk's «Press `Markdown`» is the lesson, as
slice 56's D-S1 (b) chose for the Changes view.

## 7. Q7 – D-V4: a topic in two chapters

A topic has one `chapter` (F9). Options:

- **(a) one record, listed in both chapters:** `HelpTopic.also?: HelpChapter` («I» for H7); the navigation lists a topic
  under `chapter` and under `also` (one filter, `help-page.tsx:118`); the kicker and the bar keep «H. InfoDocumenter»; the
  topic counts once in `HELP_TOPICS` (81); both buttons are marked current when it is open. Order: the record after
  `i_compare` in the array, so it is H's last and I's fourth (chapter H's other six after `m_infodoc`, before
  `m_baselines`). Specs count 82 buttons (§3); a spec that clicks it names the chapter.
- **(b) chapter H only**, chapter I reaching it by the related links of `m_baselines`, `i_create` and `i_compare` (which §3
  turns into links anyway). No code.

**Recommended: (a)**: D-V4 is decided, it costs one field and one filter, and it counts once.

## 8. Q8 – Risks, the path, the full run

**The path:** full, without a migration: the seed (two documents, F2's fix), the help's record (seven topics, `also`),
three "?" keys and InfoDocumenter's `Field` prop, the place kinds (document, pages, editor, section) and one arrival
(`?section=`). No data model, no file format, no shared infrastructure. With D-S1 (a) one fix branch outside the slice.

**Steps** as the PRD lists them: 2 (the additions and F2's fix, with Help 1–4b's texts of §3; **full run**), 3 (texts,
places, the arrival, "?", help test, portfolio; the click-through; the touched specs locally and by the single-file check),
4 (closing; **full run**).

**The full run's parts:** `e2e/slice-57` joins part 23 (from `slice-48`; **1,662 MB** at slice 56's closing, the highest
part). Its specs lay out Paged.js pages in the example's documents, which weigh more than canvas specs: if part 23 passes
1,700 MB in two full runs in a row, or 1,900 MB once, the heap rule cuts it (at `slice-57` or where its log grows most), on
its own `chore/` branch.

**Risks:**

- R1 the documents' size: the sign-off package draws 57 figures and 13 sections, the dictionary 57 figures: in Auto the
  editor may show the quick sheet («Pages out of date: …»), and the snapshot is read once per editor (the example's is
  in memory, no 4.5 MB limit applies to its JSON on the server; `scripts/pg-snapshot-size.ts` does not read the example).
  Step 2 reports the layout time of the three on the demo server.
- R2 F2's fix changes the dictionary's Diagrams (57 figures, no «(canvas no longer exists)»): a visible change of Help 1's
  document, listed.
- R3 the example's documents built by the editor in the browser: a Paged.js layout in e2e on three long documents may be
  slow on CI's runners; the specs wait for observable states (`laidOut`, S25 helpers), never for a time.
- R4 `?section=`: an arrival must act only while its query is in the address (slice 47's `arrivalInAddress` rule), so Back
  does not select again.
- R5 D-S5 (a): two buttons with one `data-topic`; specs that locate a topic button use the chapter.
- R6 `fix/s48-03-figures-timeout` is not merged (the PRD names it): if S48-03-figures fails in this slice's runs, it is
  reported, not fixed here (The slice cycle, 4).

## 9. Decisions for Łukasz

**Business:**

- **D-S1** The tab's row says the workspace's language and A4 for every document (F1). (a) a `fix/` branch from `dev`,
  merged before step 3: the row reads the document's own language (its style's, else the workspace's) and paper and
  orientation (e.g. «Polski · A4»), with its test; H1 walk 2 then says «Polski» for the sign-off package (recommended:
  the defect would sit under every reader's eyes in H1 and H4); (b) the same in this slice (the PRD keeps InfoDocumenter's
  changes out); (c) leave it, and the walks read no language from the row.
- **D-S2** The specification's «“Draft” mark» (F3). (a) the seed ticks it, as a person would in `Style`: its pages carry
  «DRAFT · live model» (H5 walk 2, S57-03) (recommended); (b) as New document makes it, without a mark: H5 walk 2 reads
  «No mark: the ETL preset starts without it; tick «“Draft” mark» in `Style`», and S57-03 changes.
- **D-S3** The specification's Diagrams (F4). (a) one figure, *Topic: Statuses*, «Adjusted», «All rows», `Relationships`
  and `Mappings`, «Status marks», «Landscape, turned», the preset's other 56 removed as a person removes them
  (recommended: it shows Approved, In review and Draft lines and the two Drafts' type problem on one page); (b) *Topic: Type
  check* (Station, STATION, STATION_STATUS: the Drafts only); (c) the preset's 57 with *Topic: Statuses* adjusted among them.
- **D-S4** The sign-off package's Diagrams. (a) as New document makes it: every canvas of the hand-over as on the canvas,
  the live canvas GDPR-3 left out as in the dictionary (57 figures) (recommended: the preset's truth); (b) only Learn: A's
  canvases (a shorter document; a hand-made cut the walk does not need).
- **D-S5** H7 in two chapters (Q7): (a) one record listed under H and I (`also`), counted once (recommended); (b) H only,
  linked from chapter I.
- **D-S6** The places (Q4, Q6): H1 the Documentation tab, shared with the module topic as `i_create` shares the Baselines
  tab; H2 and H3 the spec's editor with its section selected (`?section=`); H4 the sign-off's pages; H5 the spec's pages;
  H6 the dictionary's editor; H7 the sign-off's editor with «Changes since a baseline» selected; no place opens the
  Markdown dialog (H6 walk «Press `Markdown`») (recommended).
- **D-S7** Steps a reader cannot follow (New document, Model state, Scope, Sharing, Duplicate as my document, sections'
  add, move, switch, remove and options, figures, Style): «(for those who edit the model; the example's readers see the
  result only)» on each how-step, as slice 55's D-S2 (recommended); the walks only read, select and press `Print / PDF` or
  `Markdown`.
- **D-S8** The texts §2 and §3 correct (rows 1–33 and «Other differences»): as written there (recommended; the app wins),
  the rows marked «step 3» read again on the screen.

**Technical (Claude's proposals, approved at the closing):**

- **D-T1** The two documents in `addExampleDocument` (keys `infodoc:document:s2t`, `infodoc:document:signoff`), made by
  `presetSections` with New document's choices, then the story's (the spec's `All`, its mark per D-S2, its Diagrams per
  D-S3; the sign-off's `language: "pl"`); times 9 December 12:10 and 12:30 UTC, after the hand-over; `EXAMPLE_DOCUMENTS` in
  the module's data part.
- **D-T2** F2: the example's documents leave a live canvas out by its project link too (`diagramCanvases` given links
  without `live_label_id` canvases), so the dictionary has 57 figures; the story test checks that no figure of the three is
  «gone» or a label canvas.
- **D-T3** `HelpOpen`'s `{ document, view, section? }` and its words (Q4); the editor's `?section={type}` arrival, read once
  while in the address, selecting and scrolling as a click.
- **D-T4** `HelpTopic.also` (Q7 (a)); the navigation's filter; the record order of §7.
- **D-T5** The "?" keys `modelState` (`HelpTerm` in `<H>`, `editor.tsx`), `docLanguage` (`style-panel.tsx`),
  `mappingsIncluded` (`editor.tsx`); InfoDocumenter's `Field` gains `help`.
- **D-T6** The help test: 81 topics (19 guides, 56 terms, 6 modules), 82 navigation buttons, 56 figures and 58 canvases
  unchanged, 16 still to come; `HELP_SOON` J, K and L «Help 5»; `SHARED` `{ i_create: "m_baselines", h_documents:
  "m_infodoc" }`, 79 distinct places; chapter H's order and chapter I's (`m_baselines`, `i_create`, `i_compare`,
  `h_baseline_docs`).
- **D-T7** The guides' «Rules the app applies» as «Good to know» notes (`HelpNote`), the common mistakes with them, as Help
  4a's and 4b's guides (§4).
- **D-T8** The topic ids `h_documents`, `h_sections`, `h_figures`, `h_language`, `h_print`, `h_markdown`,
  `h_baseline_docs`; no new project or canvas (D-V1).
- **D-T9** Full runs after step 2 and at the closing; step 3's touched specs (§3's list) locally and by the single-file
  check.

**The portfolio (D-V6):** `src/domain/portfolio/portfolio.ts:156` «Help, chapters A to I, with a live example»; `:161`
«Help for InfoCatalog, people and Data Vault (chapters J, K and L)»; `asOf` the merge day.

## 10. Łukasz's decisions (13 December 2026)

Step 1 accepted. Quoted word for word:

- D-S1: the Documentation tab's row (F1) is fixed on its own `fix/` branch before step 3, not in this slice. Do not start it now; I will give its prompt after this step.
- D-S2: the specification's “Draft” mark is ticked in the seed, so its pages carry «DRAFT · live model».
- D-S3: the specification's Diagrams hold one figure, Topic: Statuses.
- D-S4: the sign-off package's Diagrams hold Learn: A's canvases only (a client signs the core model, not the lesson canvases), not the 57 figures New document would make. The dictionary stays as it is, apart from F2's fix.
- D-S5: H7 is listed in chapters H and I and counted once (the also field).
- D-S6: the places as you list them, with ?section= for H2, H3 and H7; no place opens the Markdown dialog («Press Markdown»).
- D-S7: the reader's note «(for those who edit the model; the example's readers see the result only)» on steps a reader cannot do.
- D-S8: the corrected texts in §2 and §3 as written.

D-T1 to D-T9 stay proposals, quoted for Łukasz's approval at the closing.

## 11. Step 2 (13 December 2026): the example's additions

**What changed** (`7ee9934`, `fb592ba`):

- `src/modules/infodocumenter/data/example.ts`: `EXAMPLE_DOCUMENTS` (the dictionary, `infodoc:document:s2t`,
  `infodoc:document:signoff`), `EXAMPLE_DOCUMENTS_AT` (9 December 12:10 and 12:30 UTC, after the hand-over at 12:00); each
  document made by `presetSections` as New document makes it, then the story's choices:
  - **Source-to-target specification for ETL**: the live model, `Mappings included` `All`, the «“Draft” mark» ticked
    (D-S2), its Diagrams one figure of *Topic: Statuses*, «Adjusted», «All rows», `Relationships` and `Mappings`, «Status
    marks», «Landscape, turned» (D-S3); English;
  - **Sign-off package for the client**: from *Hand-over to developers*, Polish, no mark (as New document makes one from a
    baseline), its Diagrams and Model overview's figure *Overview: logical model*, Learn: A's one canvas (D-S4);
  - **Data dictionary for the business**: unchanged but F2 and F13 below.
- **F2's fix (D-T2):** a document's canvases are read from the baseline it is made from, label canvases left out, by the
  app's own rule (`documentCanvases`, `src/compose/document-model.ts:180-186`; the seed's `baselineCanvases`): the
  dictionary no longer holds GDPR-3. **The demo checked too:** its three documents read the live model, the demo has no
  label canvas, and each Diagrams holds 3 figures: nothing to change.
- **F13, found in this step: the example's dictionary could not be built on `dev`.** A section holds at most 50 figures
  (`figureList`, `src/domain/document/figure-entry.ts:44-47`); since slice 56 the dictionary held 58 (one per canvas), so
  `diagramsOptions.parse` threw when its Diagrams were built (`domain/figures.ts:88`): the editor and the pages of Help 1's
  document failed on `dev` (committed seed `fd4612c`: 58 figures). The seed now gives it **the first 50 of the 57 canvases**
  drawn from Stage 1 sign-off in Diagrams' order (Learn: A to F and Learn: G's first eight, up to *Topic: Role-playing
  dimensions*), as many as a section holds; the story test checks every section of the three documents holds at most 50.
  **The same defect is in the app:** New document makes one figure per canvas of the scope (`presetSections`,
  `diagramFigures`, `domain/presets.ts:152`), with no cap, so a workspace with more than 50 canvases gets a document it
  cannot build. Not fixed here (an InfoDocumenter change, outside this slice); proposed as its own `fix/` branch.
- `src/compose/example-seed.ts` passes both baselines' contents. `example-baselines.json` is unchanged byte for byte;
  `example-db.json` 718,725 → 727,776 bytes.
- **Help 1 to 4b's texts** (§3, as D-S8): Organizations and workspaces, walk 3 «`Documentation (3)`»; Statuses, rule «The
  document's `Mappings included` (under `Scope`): …»; InfoDocumenter, walk 1 «… with three shared documents.», walk 2 «Open
  Data dictionary for the business.» → «Eight sections: …», rule «Its pages carry «DRAFT · live model» while its «“Draft”
  mark» is on»; Baselines, walk 4 «Look at Data dictionary for the business.». The `soon:` links of §3 (IE and UML
  notation, The page outline, InfoDocumenter, Creating a baseline, Compare with now) become topic links in step 3, when
  the topics exist. `docs/help/README.md`: the three documents.
- **The changes section's groups**, corrected from step 1: «Dodane (3)» (Customer.phone, its mapping, STATION.CAPACITY)
  and «Zmienione (6)».
- Tests: `tests/example-seed.test.ts` (three documents, after the hand-over), `tests/example-story.test.ts` (chapter H,
  built by the document page's own path, `documentModel` over the example's store: no figure gone or a label canvas; the
  specification's sections, watermark, figure and Drafts; the sign-off's Polish contents, cover, heading and groups).

**Compare:** *Stage 1 sign-off* → Now nine changes, *Hand-over to developers* → Now none (`tests/example-seed.test.ts`,
S50-04, S55-04 in the full run).

**The three documents in the editor** (the demo server `npm run demo`, development build, a reader of the example, the
pane shown, `Auto`): the first layout's time as the preview records it (`data-layout-ms`) and the pages:

| Document | Pages | First layout | Seen |
| --- | --- | --- | --- |
| Data dictionary for the business | 59 | 2.72 s | no «(canvas no longer exists)», no GDPR-3 |
| Sign-off package for the client | 42 | 3.51 s | «Spis treści», «Słownik danych», «Zmiany od “Stage 1 sign-off”»; «Stan modelu: Baseline „Hand-over to developers” z dnia 2026-12-09 13:00» |
| Source-to-target specification for ETL | 27 | 2.57 s | «DRAFT · live model» at the top of its pages |

All three are over Auto's 1,000 ms, so after the first layout Auto shows the quick sheet on a change (R1); a reader changes
nothing. A first try with the pane hidden took 21.9 s (a background page): not counted.

**The server function's size** (`next build`; one script, `.data`-free, before on `fd4612c` and after on `7ee9934`): the
files each route's `.js.nft.json` traces are **7.27 MB** for the canvas page, 7.23 MB for the workspace home and 6.67 MB
for the document editor and the pages, **before and after alike**. The example's rows are bundled into server chunks the
trace does not list: the chunk that holds them went from 2,110,826 to 2,116,100 bytes (+5 KB). (Slice 56 counted 14.15 MB
for the canvas page by another script; these numbers compare with each other only.)

**Checks:** `npm run lint`, `npm run typecheck`, `npm test` (3,177 passed, 18 skipped) pass. Locally part 23 (`slice-48`
to `slice-56`, every spec §3 lists): 90 passed, 1 skipped, **1 failed**: S48-01 «as Marek Lis» exceeded the 60 s test
timeout (its three siblings took 52–55 s on the laptop; it opens no document). It passed in the full run; the single-file
check (three rounds in CI) is below.

**The full run** on `fb592ba` (contains `dev`'s head `fd4612c`;
[run 49112518280](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49112518280)), 13:00–13:16 UTC (17 min):
**1,251 passed, 0 failed, 0 flaky, 17 skipped, no expected failures; all 23 parts ran.** Its parts (minutes:seconds,
server heap peak in MB): 1 9:43 1,385 · 2 8:05 1,600 · 3 4:31 1,421 · 4 5:28 1,387 · 5 4:06 1,110 · 6 7:06 1,108 · 7 4:36
1,692 · 8 2:56 952 · 9 8:25 1,337 · 10 3:50 1,127 · 11 6:52 1,208 · 12 4:10 1,380 · 13 4:47 1,321 · 14 3:32 985 · 15 3:20
1,052 · 16 4:15 1,512 · 17 9:33 1,378 · 18 1:51 966 · 19 6:36 1,479 · 20 6:59 1,252 · 21 2:15 849 · 22 3:25 992 · 23 11:53
1,648. No part above 1,700 MB: no cut (part 7 at 1,692 and part 23 at 1,648 are the ones to watch).

**The single-file check** of S48-01 ([run 49114406173](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49114406173)):
three rounds, each with a fresh server, all passed. The local timeout was the laptop's speed, not a bug.

## 12. Łukasz's decisions after step 2 (13 December 2026)

Quoted word for word:

F13 (the 50-figure limit):
- The example's dictionary's Diagrams hold Learn: A's canvases only, as the sign-off package's (D-S4), not the first 50 canvases.
- No change to InfoDocumenter. Drop the separate task card for New document's limit. Instead:
  - docs/known-limitations.md: New document adds one figure per canvas in its scope and a Diagrams section holds at most 50, so in a workspace with more than 50 canvases the new document does not build; the way round is to choose the projects under Scope first.
  - docs/ideas.md: "New document picks at most 50 canvases and says which it left out, and a stored section over the limit builds its first 50 with a note instead of failing the document; found in slice 57, F13."
  - H1 Documents and presets, a Good to know note: «New document adds one figure per canvas in its scope, and a Diagrams section holds at most 50. In a workspace with more than 50 canvases, choose the projects under Scope first.»
  - H3 Figures, Common mistakes: the same rule in one sentence, beside "A whole overview canvas on one A4".
- Apply all of this on the slice branch as the first commit of step 3, not now.

D-S1 (F1): fixed before step 3 on its own branch `fix/documentation-row-settings` from `dev`, merged into `dev`, then `dev` merged into this branch.

## 13. Step 3 (13 December 2026): the topics, the places, the "?", the portfolio

**First commit** (`c6d4be7`, §12): the example's dictionary's Diagrams hold Learn: A's canvases (one figure, *Overview:
logical model*); `docs/known-limitations.md` («New document does not build past 50 canvases») and `docs/ideas.md` (the line
as quoted). H1's and H3's notes on the limit could not go into that commit: the topics did not exist yet; they came with
the topics' commit.

**What changed:**

- `src/domain/help/topics.ts`: chapter H's seven guides after the module topic (H1–H6), the seventh after Compare with
  now with `also: "I"` (D-T4); `HelpOpen`'s `{ document, view, section? }` (D-T3); chapter H out of `HELP_SOON`; the five
  related topics that waited for chapter H are links (InfoDocumenter → Documents and presets; Creating a baseline and
  Compare with now → Documents from a baseline and changes since it; IE and UML notation and The page outline → Figures).
- `src/data/example/places.ts`: a document's pages (`/view`), its editor, its editor with `?section={type}`; the words
  «on the pages of “{name}”», «in the editor of “{name}”[, with {section} selected]».
- `src/modules/infodocumenter/ui/section-arrival.ts` (pure, with its test) and the editor: `?section=` read once, taken
  out of the address (`history.replaceState`), the section selected a frame later and the preview scrolled to it once its
  pages are shown (slice 53's and 55's arrival rule, so a reload or Back does not select it again).
- `src/app/_components/help-page.tsx`: a chapter lists its topics and those with `also` naming it.
- The "?" (D-T5): `modelState` (a `HelpTerm` beside the `Model state` heading, `editor.tsx`), `mappingsIncluded` (`Field`'s
  `help`, `editor.tsx`), `docLanguage` (`Field`'s `help`, `style-panel.tsx`, the label read from `STYLE_TEXTS.language`
  so the help test can follow it); InfoDocumenter's `Field` gained `help`. The help test's rule «each key led by a term
  topic» now lets these three be led by a guide (chapter H has no terms, D-V1).
- `src/domain/portfolio/portfolio.ts`: «Help, chapters A to I, with a live example»; «Help for InfoCatalog, people and
  Data Vault (chapters J, K and L)»; `asOf` stays «13 December 2026» (today; set again on the merge day if it differs).
- `docs/help/README.md`: 81 active, 16 still to come, chapter H's rows, the shared places.
- Tests: `tests/help-topics.test.ts` (81: 19 guides, 56 terms, 6 modules; chapters H and I listed; places, the two shared
  ones, 79 distinct; the soon list J, K, L; the app's words), `tests/help.test.ts` (three keys); specs S48-01 (the
  editor's keys counted as S57-03's), S48-03, S50-01 to S53-01, S55-01, S56-01 (82 buttons, 16 still to come, the first
  «The catalog entry», «Help 5»), S54-02, S55-04, S56-04 (the portfolio); `e2e/slice-57` S57-01 to S57-05.

**The texts, as changed from the accepted ones** (`help-4c-topics.md`; the reason is §2's row, a decision, or the
click-through):

| Topic | Accepted | As built | Why |
| --- | --- | --- | --- |
| All seven | «Rules the app applies» and «Common mistakes» | «Good to know» notes, each rule's `when` as the note's title | D-T7: a guide has no rules table (`tests/help-topics.test.ts`); the page shows a guide's notes as «Good to know» |
| All seven | how-steps a reader cannot do | «(for those who edit the model; the example's readers see the result only)» | D-S7 |
| H1 how 1 | `New document`: pick a preset and a `Document name` | New document's own sentence «Start from a preset; everything can be changed afterwards. A new document is private until you share it.»; the document takes the preset's name, changed in the editor's bar | the dialog has no name field (`tab-actions.tsx`) |
| H1 how 2–3 | `Options` → `Document`; «Private» / «Shared with the workspace» | `Document` («Model state, scope, style, cover»), `Scope` (`Projects`, `Concepts`, `Model levels`, `Mappings included`); `Private` or `Shared with the workspace` | the app's labels |
| H1 walk 2 | the order and «[CC: the row's words]» | Dictionary, Sign-off package, Specification, each with its reader, model state, sections, language and paper; the sign-off package in Polski | §2 row 3 (by name); F1 fixed on `dev` |
| H1 walk 3–4 | the spec's `Scope`; the Drafts marked | «`Model state` «Live model (changes as people work)»; under `Scope`, `Mappings included` `All` …»; «Read the pages at «Source-to-target mapping».» → «STATION_STATUS.LAT and LON into Station.geo_point, «Draft», with their type check.» | §2 rows 4–5 |
| H1 notes | – | «More than 50 canvases.» with §12's sentence word for word | §12 |
| H1 related | InfoDocumenter · Sections · Documents from a baseline… | the three as links | – |
| H2 walk 1–3 | the place; the preset's order | «The specification's editor, with Source-to-target mapping selected.»; `Grouping` `By target entity` and the eight `Columns`; «Conventions and notation, Diagrams, Source-to-target mapping, Source tables, Dimensional model (InfoCube's), Data quality rules.» | §2 rows 6–7, D-S6 |
| H2 rules | «A 51st is refused» | «Up to 50.» «A document holds at most 50 sections.» | §2 row 9 |
| H2 related | Model checks | Show on canvas and model checks (`a_show`) | its id |
| H3 how 2–4 | Size with «Landscape, turned» | `Rows`' four, the four line kinds; `Size`'s six; `Orientation`'s three | §2 row 11 |
| H3 walk 2 | Topic: Direct copy [CC] | Topic: Statuses | D-S3 |
| H3 walk 4 | «Open the dictionary's Diagrams» → the same canvases | «Go back to `Documentation`, open Data dictionary for the business and select Diagrams.» → «Overview: logical model with «Keys only» and no mapping lines» | §12: the dictionary holds Learn: A's one canvas |
| H3 rules | «Split into parts or warned [CC]»; «A canvas is deleted [CC]» | the editor's line «… smaller than {n} pt: try one figure per frame, A3 paper, or the page outline on the canvas»; «(canvas no longer exists)» or «(frame no longer exists)»; «{c}: label canvases are not drawn from a baseline.» | §2 rows 12–14 |
| H3 notes | – | «More than 50 canvases.» in one sentence, after «A whole overview canvas on one A4.» | §12 (a guide has no «Common mistakes»: it stands among the notes) |
| H4 how 1 | «Language of the document»: English, Polski, Deutsch | with its hint «Headings and labels only. Names and definitions come from the model as written.» | §2 row 18 |
| H4 walk 2–4 | «Spis treści», «Słownik danych», «Zmiany od …» [CC]; Customer; «Open the dictionary» | «Spis treści», «Wprowadzenie», «Słownik danych», «Zmiany od “Stage 1 sign-off”»; «Read Customer in «Słownik danych».» → its definition and the introduction as written; «Go back to `Documentation` and open …» | §2 rows 16–17; the pages have «← Documentation» |
| H4 related | Metadata conventions | `c_conventions` | its id |
| H5 short | `Print / PDF` prints … | the same without marks | the lead is plain text (the help test) |
| H5 how 2–3 | the watermark [CC] | `Print / PDF` lays out the real pages first; a document's own pages have `Print`; the «“Draft” mark» as §2 row 19 | §2 rows 19, 23; F7 |
| H5 walk 2–3 | «DRAFT · live model»; «Press `Print / PDF`» | «… and its «“Draft” mark» is ticked»; «Press `Print`.» (the pages' button) | D-S2; the place is the pages, whose button is `Print` (`paged-view.tsx`) |
| H5 mistake | Printing from `Quick preview` [CC] | «Printing the live model as the agreed version.» «Print from a baseline.»; «The pages.» says `Print / PDF` lays out real pages from any mode | §2 row 23 |
| H6 walk 2–3 | the front matter names Stage 1 sign-off; Mermaid blocks, one per figure | ⟦source: "baseline"⟧ and ⟦baseline: "Stage 1 sign-off"⟧; «One Mermaid block for its one figure, Overview: logical model.» | §2 row 25; §12 |
| H6 rules | Mermaid 9.4, 10.9, 12.3 | 9.4.3, 10.9.5 and 12.3.0 | §2 row 27 |
| H7 short | «Changes since a baseline» in guillemets | without marks | the lead is plain text |
| H7 walk 1–4 | the sign-off package; «Read the cover» [CC]; «Read «Changes since Stage 1 sign-off»» [CC]; `New document from it` | its editor with Changes since a baseline selected; «Scroll the preview up to the cover.» → «Stan modelu: Baseline „Hand-over to developers” z dnia 2026-12-09 13:00»; «Scroll back to «Zmiany od “Stage 1 sign-off”».» → «Dodane (3)» and «Zmienione (6)» …, its `Compared with` «Previous baseline: Stage 1 sign-off (2026-12-08 13:00)»; the Baselines tab: «`New document from it` is for those who edit the model …» | D-S6; §2 rows 28–29 (the groups corrected in step 2); D-S7; the click-through: the place opens the preview scrolled to the section, at the document's end |
| H7 rules | «Nothing to compare with yet.» | also «The baseline this section compared with no longer exists.» | §2 row 31 |

**The click-through** (the demo server `npm run demo` on `.data/demo-db.json`, Anna Nowak as the example's reader, the
browser pane; the help page at 1,440 × 900, since its topic list hides below 761 px): every walk-through of the seven,
step by step, H7 opened from chapter I's list.

| Topic | Result |
| --- | --- |
| H1 | As written: the tab's three rows in that order, the sign-off package «Polski» (F1's fix); the specification's `Model state` and `Mappings included` `All` with its hint; in «Source-to-target mapping» STATION_STATUS.LAT and LON into geo_point, «Draft», «numeric(9,6) does not fit geography. …». |
| H2 | As written: Source-to-target mapping selected, the address without `?section=`, the preview scrolled to it; `By target entity`; the eight columns ticked; the six sections; «Start on a new page» ticked. |
| H3 | As written: Diagrams selected; Topic: Statuses, `Adjusted`, `Orientation` «Landscape, turned», `Rows` «All rows», Relationships, Mappings, Status marks; the figure turned on its page; the dictionary's Diagrams: Overview: logical model, «Keys only», Relationships only. Its line also reads «1 figure · names 5.5 pt · turned on the page · smaller than 6 pt: try one figure per frame, A3 paper, or the page outline on the canvas»: the example shows the note «Names too small» too (not in the walk). |
| H4 | As written: «Spis treści», «Wprowadzenie», «Słownik danych», «Zmiany od “Stage 1 sign-off”»; Customer's definition in English; the introduction's «Scope of this stage: …» as written; «← Documentation» on the pages. |
| H5 | As written: «DRAFT · live model» on every page but the title page; `Print` enabled (not pressed: the browser's own dialog would hold the pane); the dictionary's cover «Baseline “Stage 1 sign-off” of 2026-12-08 13:00». |
| H6 | As written: the front matter ⟦source: "baseline"⟧, ⟦baseline: "Stage 1 sign-off"⟧; one Mermaid block. `Copy` answered «The browser did not allow copying. Select the text and copy it.» in the pane (its browser refuses the clipboard to a script's click); `Copy` itself is slice 34's spec. |
| H7 | **Walks 2 and 3 changed:** the place opens the preview scrolled to the changes section, at the document's end, so the cover needs a scroll up: «Scroll the preview up to the cover.», «Scroll back to «Zmiany od “Stage 1 sign-off”».». Otherwise as written; from chapter I's list the same topic, both buttons marked; Back and Forward return to the editor with nothing selected and no `?section=`; the Baselines tab shows a reader `Compare…` only. |

**The three documents' pages after F13:** the dictionary **19** (59 before, its Diagrams now one figure), the sign-off
package **42**, the specification **27** (both unchanged).

**Checks:** `npm run typecheck`, `npm run lint`, `npm test` (3,179 passed, 18 skipped) pass. Locally (e2e): `e2e/slice-57`
(6 tests), S48-01, S48-03, FH-02, S50-01 to S53-01, S54-02, S55-01, S55-04, S56-01, S56-04, S25-02: 37 passed after
S52-01, S53-01 and S55-01 were updated (they read the first greyed topic and chapter I's list); no single-file check was
needed. No full run in this step.

## 14. Step 3 accepted; step 4, the closing (13 December 2026)

**Łukasz's instruction with the acceptance** (Claude for Łukasz, 13 December 2026), quoted: «H3: quote the figure's real
warning in walk 2 (the names at 5.5 pt, under the document's 6 pt), and add a Good to know note on what fixes it in the
app's words (a Size such as «Page width, in parts», or fewer rows). It is a deliberate gap, named on H3's page; add it to
the example's gaps (report, test, docs/help/README.md) if the gaps report can name a document's figure, otherwise say
so.»

**As built** (`014ab45`):

- H3 walk 2 quotes the line: «1 figure · names 5.5 pt · turned on the page · smaller than 6 pt: try one figure per frame,
  A3 paper, or the page outline on the canvas»: its names come out under the document's 6 pt.
- **The fix, measured on the specification's figure** (its document built with each choice): «Page width, in parts»,
  «Whole, upright», `Rows` «Keys only» and «Headers only» leave it at **5.5 pt** (the canvas is too wide; they do not change
  its width); «100 %, in parts» gives **9.4 pt** in 2 parts, «75 %, in parts» **7 pt**, A3 paper **8.5 pt**, the document in
  landscape **6.4 pt** upright. So H3's note «Larger names.» says what works: «A `Size` «100 %, in parts» or «75 %, in
  parts» cuts the figure into parts with larger names; A3 paper or a document in landscape gives them more room. On a
  canvas too wide for the page «Page width, in parts», «Whole, upright» and fewer `Rows` leave them as they are.»
- **The gaps report can name a document's figure:** `exampleGaps` has a section `documents` (each document built as its
  page builds it, its baseline's content when given, read from the editor's line under each figure); the script prints
  it; `tests/example-seed.test.ts` lists it; `docs/help/README.md` names it. **It finds four, not one:** the
  specification's Topic: Statuses (H3 walk 2), **the dictionary's Overview: logical model** (named now in H3 walk 4: «its
  line says «smaller than 6 pt» too») and **the sign-off package's two Overview figures** (Model overview's and Diagrams',
  the same canvas, the same 5.5 pt). The sign-off package's two are named on no topic's page: listed in the test for
  Łukasz's decision (D-S9 below).

**D-S9 (for Łukasz):** the sign-off package's two Overview figures under 6 pt. (a) Keep them as New document makes them
and name them on The document's language (walk 3) or Documents from a baseline; (b) the seed gives both «75 %, in parts»
(7 pt, two parts each), as a person would before a client signs (recommended: a sign-off package should not print names
below its own smallest size); (c) the sign-off package's style on A3 (8.5 pt, one figure each).

**ui:check** (`npm run ui:check -- --label s57-closing --only help-h-,example-h- --widths 1280,1440,1920 --themes
light,dark`; `.data/ui-check/s57-closing-20261213-1707/`): the seven topics on the help page, the Documentation tab, the
specification's editor with Source-to-target mapping and with Diagrams selected, the dictionary's editor, the sign-off
package's editor with Changes since a baseline selected, the sign-off package's, the specification's and the dictionary's
pages: **84 views, 0 overlaps, 0 text out of its control, 0 words run together, 0 controls past the edge, 0 cut text, 0
texts under 12 px**; targets under 24 px all spaced (0 not spaced), all existing controls: the editor's native check boxes
(13 px: the sections' switches, Scope's projects and concepts, the options' columns), the pages' links «← Documentation»
and «Open the recipe».

### The technical decisions for Łukasz's approval (D-T1 to D-T10, as built)

- **D-T1** The example's two new documents in `addExampleDocument` (`src/modules/infodocumenter/data/example.ts`; keys
  `infodoc:document:s2t`, `infodoc:document:signoff`), made by `presetSections` as New document makes them, then with the
  choices a person makes in the editor: the specification's `Mappings included` `All`, its “Draft” mark ticked (D-S2), its
  Diagrams one figure of Topic: Statuses («Adjusted», «All rows», relationships and mappings, status marks, «Landscape,
  turned», D-S3); the sign-off package's language Polski (D-V2); times 9 December 12:10 and 12:30 UTC
  (`EXAMPLE_DOCUMENTS_AT`), after the hand-over; `buildExample` passes both baselines' contents.
- **D-T2** A baseline document's canvases read from its baseline by the app's own rule (`documentCanvases`: Diagrams'
  order, label canvases left out; the seed's `baselineCanvases`), so the dictionary no longer holds GDPR-3 (F2); the
  dictionary's and the sign-off package's Diagrams Learn: A's canvases (D-S4, F13). The story test builds the three
  documents by the page's own path (`documentModel` over the example's store) and fails a figure that is gone or a label
  canvas, and a section over 50 figures.
- **D-T3** `HelpOpen`'s `{ document, view: "pages" | "editor", section?: { type, name } }` and its words («on the pages of
  “{name}”», «in the editor of “{name}”[, with {section} selected]»); the editor's `?section={type}` arrival
  (`src/modules/infodocumenter/ui/section-arrival.ts`), read once, taken out of the address, selected a frame later, the
  preview scrolled to it once its pages are shown.
- **D-T4** `HelpTopic.also` (a second chapter that lists the topic, counted once, its kicker the first chapter's); the
  navigation's filter; Documents from a baseline and changes since it after Compare with now in the record.
- **D-T5** The "?" keys `modelState` (a `HelpTerm` beside the `Model state` heading, `editor.tsx`), `mappingsIncluded`
  (`editor.tsx`) and `docLanguage` (`style-panel.tsx`, its label read from `STYLE_TEXTS.language`); InfoDocumenter's `Field`
  gains `help` (drawn in `src/ui`'s `Field`'s `aside`); the help test lets these three be led by a guide (chapter H has no
  terms, D-V1).
- **D-T6** The help test: 81 topics (19 guides, 56 terms, 6 modules), 82 navigation buttons, 56 figures and 58 canvases
  unchanged, 16 still to come (J, K, L «Help 5»); `SHARED` `{ i_create: "m_baselines", h_documents: "m_infodoc" }`, 79
  distinct places; chapter H's and chapter I's lists.
- **D-T7** The guides' «Rules the app applies» and «Common mistakes» as «Good to know» notes (a guide has neither table
  nor section of mistakes).
- **D-T8** The topic ids `h_documents`, `h_sections`, `h_figures`, `h_language`, `h_print`, `h_markdown`,
  `h_baseline_docs`; no new project or canvas (D-V1).
- **D-T9** Full runs after step 2 and at the closing; step 3's touched specs locally (no single-file check was needed).
- **D-T10** The gaps report's section `documents` (`exampleGaps(db, baselines)`): a document's figure whose names come out
  smaller than its smallest size, each document built as its page builds it and read from the editor's line under the
  figure (`figureSummary`); `scripts/example-gaps.ts` prints it.

### The notes for `docs/decisions.md` (as written)

Under D-100 and under AD-46, each a «Note (slice 57…)» after slice 56's (quoted in the report to Łukasz).

### The closing's checks

`npm run typecheck` (the whole project), `npm run lint` and `npm test` (3,179 passed, 18 skipped) pass on `8029d89`.

**The full run** on `8029d89` (contains `dev`'s head `bf8c513`;
[run 49131947258](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49131947258)), 16:08–16:25 UTC (17 min):
**1,259 passed, 0 failed, 0 flaky, 17 skipped, no expected failures; all 23 parts ran.** Its parts (minutes:seconds,
server heap peak in MB): 1 14:29 1,425 · 2 10:07 1,447 · 3 6:32 1,090 · 4 5:36 1,351 · 5 4:38 949 · 6 5:25 1,462 · 7 5:38
1,446 · 8 2:29 1,058 · 9 5:45 1,503 · 10 2:54 1,008 · 11 5:31 1,502 · 12 6:30 1,201 · 13 5:10 1,400 · 14 4:03 1,169 · 15
3:55 1,221 · 16 6:28 1,321 · 17 7:51 1,476 · 18 2:38 848 · 19 8:13 1,275 · 20 7:09 1,281 · 21 2:44 975 · 22 2:21 909 · 23
15:27 **1,806**. **Part 23 is above 1,700 MB for the first time** (1,648 in step 2, 1,312 in the F1 fix's run; under
1,900): no cut now; a second full run in a row above 1,700 MB cuts it in two (the heap rule), on its own `chore/` branch.
Part 7, at 1,692 and 1,696 MB in the last two runs, is at 1,446 here. Part 23 is also the longest (15:27 against part 1's
14:29): the recut rule's median of three is read after the next run. The commits after this run touch only Markdown in
`docs/` (`git diff --stat 8029d89..HEAD`), so the run stays valid.

**The acceptance criteria:**

| ID | Shown by |
| --- | --- |
| S57-01 | `S57-01` (the 7 topics as guides in their order, H7 in H and I, the app's words, the links); `tests/help-topics.test.ts`; §13's and §14's lists of changes |
| S57-02 | `S57-02` (each place, a section selected once, a reload selecting nothing); the click-through of §13 |
| S57-03 | `S57-03` (the three rows, the specification's watermark and Drafts, the sign-off package's Polish and its changes, the three "?", nothing written); `tests/example-story.test.ts`, `tests/example-seed.test.ts` |
| S57-04 | `S57-04`, `S50-04`, `S55-04`, `S56-04`, `S54-02` (nine changes, none since the hand-over; three documents; the portfolio) |
| S57-05 | `S57-05` (read-only editors, the Markdown); the help test, `npm run typecheck`, the full run above; KB not opened, read, written or measured |

## 15. Łukasz's decisions at the closing (13 December 2026)

Quoted word for word:

- D-S9 (b): the sign-off package's two Overview figures take «75 %, in parts» (7 pt). The same for the dictionary's Overview: logical model, so the specification's Topic: Statuses is the one deliberate gap of its kind. H3's walk 4 then reads the dictionary's figure as the fixed one (its line with «75 %, in parts» and its size), not as a second gap. Update the gaps report, the seed test and docs/help/README.md to one figure.
- Fix the D-100 note's wording: no clause splits the bracket; the note names one deliberate figure gap and says the dictionary's and the sign-off package's Overview figures are set to «75 %, in parts».
- D-T1 to D-T10 and the notes under D-100 (as fixed) and AD-46 are approved as written. Record all of this in the acceptance file, quoted word for word.

**As built:** the seed gives the dictionary's and the sign-off package's figures of Overview: logical model `Size` «75 %,
in parts»: «1 figure in 2 parts · names 7 pt (whole on one page: 4.3 pt) · upright»; the gaps report's `documents` names
one figure, «Source-to-target specification for ETL: Topic: Statuses — 1 figure · names 5.5 pt · turned on the page ·
smaller than 6 pt: …»; H3 walk 4 «… its `Size` «75 %, in parts», its line «1 figure in 2 parts · names 7 pt (whole on one
page: 4.3 pt) · upright»: the names made readable.»; the seed test, the story test (the three documents' sizes) and
`docs/help/README.md` follow; the D-100 note reads, in its place of the deliberate gaps: «**One deliberate figure gap:**
the specification's figure Topic: Statuses comes out at 5.5 pt, under the document's 6 pt, named on Figures (walk 2) with
what makes names larger (a `Size` «100 %, in parts» or «75 %, in parts», A3 paper, a document in landscape; «Page width, in
parts» and fewer rows do not help a canvas too wide for the page). The dictionary's and the sign-off package's Overview
figures are set to «75 %, in parts» (7 pt; D-S9 (b)), which Figures' walk 4 reads on the dictionary.»

**D-T1 to D-T10 and the notes under D-100 and AD-46 are approved** (Łukasz, 13 December 2026). This seed change comes
after the last full run (`8029d89`): on Łukasz's instruction its touched tests and specs run before the merge instead of a
second full run.

## 16. Accepted and tagged (13 December 2026)

**Accepted:** Łukasz checked the manual review steps on `dev` and accepted slice 57 on 13 December 2026. The PR
[#164](https://github.com/LukaszWolski-DA/infomapper-app/pull/164) was merged into `dev` with the merge commit `454840b`
(its `check`, `migrations` and `smoke` passed on `474439b`; on the merge commit Schema passed and CI's `check` passed on its
second attempt, the first having stopped on `tests/help-labels-in-topics.test.ts` at 5.6 s against Vitest's 5 s limit,
3.6 s on the rerun; Vercel's preview of `dev` ready at 16:59 UTC). On his command the annotated tag `slice-57` («Slice 57 –
Help 4c: chapter H, InfoDocumenter (7 topics, 81 active)», tag object `9e2f283`) points to `454840b`.
