# Help 4c, chapter H: InfoDocumenter (7 topics)

Status: **draft for Łukasz** (13 December 2026, morning). Help 4 is split: 4a = E and I (slice 55, tagged), 4b = F (slice 56,
tagged), **4c = H InfoDocumenter (this file)**; then Help 5 (J, K, L). Same form as Help 1 to 4b. Written from `dev` at
`df86a8b` (slice 56 tagged). Labels read in the code: `src/modules/infodocumenter/app/` (`tab.tsx`, `tab-actions.tsx`,
`editor.tsx`, `preview.tsx`, `style-panel.tsx`, `figure-editor.tsx`, `section-options.tsx`, `markdown-dialog.tsx`,
`pages.tsx`), `domain/presets.ts`, `domain/labels.ts`; decisions D-80 to D-83, D-86, D-88. **[CC: check]** marks what CC
confirms; **[seed]** what the example needs. The decisions are numbered **D-V** (D-H was slice 53's step 1).

## Findings from the code (facts)

1. **Documents** live in the workspace's `Documentation` tab: «Shared documents» and «Your private documents», `New document`,
   `Open`, `Edit`, `Delete document`. A document is a recipe, rebuilt from the model each time (D-80).
2. **Four presets** (`presets.ts`): «Data dictionary for the business» («Definitions, personal data and requirements, with
   key-only diagrams. No technical mapping detail.», Business); «Source-to-target specification for ETL» («Every mapping with
   rules, types and status; source tables; full diagrams with mapping lines.», ETL developers); «Sign-off package for the
   client» («From a baseline: cover, introduction, overview, diagrams, dictionary, mappings, requirements and changes.», Client);
   «Blank document» («A cover and an empty introduction. Add the sections you need.»).
3. **The editor:** `Sections` on the left (add, remove, `Move up` / `Move down`, a switch, `Heading`, «Start on a new page»),
   `Options` on the right («Document»: «Model state, scope, style, cover»), the preview in the middle (`Auto`, `Exact pages`
   «Real pages after every change.», `Quick preview` «One sheet per page break, at once.», «Pages out of date…», `Update pages`).
   **Sections** (`labels.ts`): Introduction (Text), Model overview, Conventions and notation, Model readiness, Diagrams, Data
   dictionary, Requirements and coverage, Traceability, Data quality rules, Source tables, Source-to-target mapping,
   Classification register, Changes since a baseline, and InfoCube's Dimensional model and Bus matrix. Up to 50.
4. **Scope:** `Projects`, `Concepts` («None ticked: every concept.»), `Model levels` Logical / Dimensional (InfoCube),
   `Mappings included`: «Approved mappings only.», «Approved and in review; drafts are left out.», «All mappings; drafts are
   marked.».
5. **Figures** (`figure-editor.tsx`): `Add figure` from «Canvas or frame to add»; `View` «As on the canvas» / «Adjusted»;
   `Rows` «All rows», «Keys only», «Headers only», «Rows as on canvas»; lines Relationships, Mappings, Source FKs, Dimensional;
   «Status marks»; `Size` «Whole, as large as fits», «Whole, upright», «Landscape, turned», «Page width, in parts»;
   `Orientation`; `Caption`. «Smallest attribute names in diagrams»; the list of figures (D-82).
6. **Style:** `Template` Standard / Formal / Compact, «Language of the document» English / Polski / Deutsch, `Paper`,
   `Orientation`, `Colours`, «Relationship notation», `Contents`, «List of figures», «Numbered sections and subsections»,
   «Running header», «Header and footer». Model content (names, definitions) is printed as written; headings, column labels and
   fixed texts follow the language (D-81, slice 36's COMPARE_WORDS in Polish and German).
7. **Making it:** `Print / PDF` (the browser's print of Paged.js's A4 pages; «DRAFT · live model» watermark from the live
   model), `Markdown` («Preparing Markdown…», `Copy`, `Download .md`, «Markdown copied.»; figures as Mermaid `erDiagram`, D-86).
8. **From a baseline** (D-88): `Model state` the live model or a baseline; the cover «Baseline “{n}” of {d}», the watermark
   «DRAFT · baseline {n}»; «Changes since {n}» with `Compared with` (the previous baseline by default), «No changes.»,
   «Nothing to compare with yet.»; «{c}: label canvases are not drawn from a baseline.»; a gone baseline: «This document points to
   a baseline that no longer exists.».
9. **Who:** a private document only its author changes; «Only modelers, admins and owners share documents.»; the example's
   readers see every document `Read only` (options greyed). [CC: whether a reader opens the editor or the pages only]
10. **The example today:** one shared document, «Data dictionary for the business», from *Stage 1 sign-off*, eight sections, by
    Alex, English. Two baselines (slice 55).

## The example's story for chapter H (to approve first)

| # | Addition | Why (topic) |
| --- | --- | --- |
| 1 | **«Source-to-target specification for ETL»**, shared, by Alex on 9 December 12:30 after the hand-over, from the **live model**, `Mappings included` «All mappings; drafts are marked.», its Diagrams with Learn: D's canvas in «Landscape, turned» with mapping lines and status marks. | H1 a second preset; H3 figures; H5 the live model's watermark; drafts and type problems marked |
| 2 | **«Sign-off package for the client»**, shared, by Alex on 9 December 12:10, from the baseline **Hand-over to developers**, its «Changes since Stage 1 sign-off» listing the nine changes, in **Polski** (D-V2). | H4 the language; H7 a document from a baseline and its changes |
| 3 | The existing dictionary stays as it is (English, Stage 1 sign-off). | three presets side by side |
| 4 | **No new project or canvas:** chapter H's topics are guides whose places are documents (D-V1). | |

Documents are outside a baseline: Compare keeps nine changes and «No changes.». [CC: confirm]

**Texts that change** [CC: list them all]: the InfoDocumenter module topic (one document → three; its related «Documents and
presets» becomes a link); the Baselines topics where they mention documents; every `soon:` of chapter H.

---

### H1 Documents and presets (`h_documents`, guide)

**Lead.** A document is a recipe over the model: which sections, which part of the model, which style. A preset starts it for
a kind of reader.

**The problem.** The business, the ETL developers and the client need different things from the same model. One document for
all is too technical for some and too thin for others; three hand-made ones drift apart. Three recipes over one model never do.

> **Rule of thumb.** One document per audience, shared with the workspace; private ones for drafts.

**How to do it in InfoMapper.**
1. In the `Documentation` tab, `New document`: pick a preset (Data dictionary for the business, Source-to-target specification for
   ETL, Sign-off package for the client, Blank document) and a `Document name`.
2. In the editor's `Options` → `Document`: `Model state`, `Scope` (projects, concepts, model levels, mappings included), the
   cover's fields.
3. `Sharing`: «Private» or «Shared with the workspace». A private document only its author changes.
4. `Duplicate as my document` makes your own copy of a shared one.

**In the example.**
1. **Open the example on this topic.** → The `Documentation` tab: three shared documents.
2. **Read the list.** → Data dictionary for the business, Source-to-target specification for ETL, Sign-off package for the client,
   each with its author and time. [CC: the row's words]
3. **Open the specification.** → Its `Scope`: `Mappings included` «All mappings; drafts are marked.» (for those who edit the
   model; the example's readers see the result only)
4. **Read the pages.** → The two Draft mappings into Station.geo_point, marked, with their type problem.

**Open in example:** the `Documentation` tab.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A document is opened | It is built again from the model state it names |
| A private document | Only its author changes it; only its author makes a shared one private |
| Sharing | Only modelers, admins and owners share documents |
| The workspace is archived | Documents are read-only |
| InfoDocumenter is off | The tab is hidden; the documents are kept |

**Common mistakes.**
- **Editing the document to fix a definition.** Fix it in the model; every document has it then.
- **"All mappings" for the business.** Drafts are proposals; give the business approved ones.

**Related topics.** InfoDocumenter · Sections · Documents from a baseline and changes since it.

---

### H2 Sections (`h_sections`, guide)

**Lead.** A document is a list of sections: each one a part of the model presented one way, with its own options.

**The problem.** A dictionary, a mapping table and a list of open requirements answer different questions. Sections let one
document hold exactly those its reader needs, in the order they read them.

> **Rule of thumb.** Start from a preset, then remove sections rather than add them.

**How to do it in InfoMapper.**
1. `Sections` on the left: `+ Add section`, `Move up` / `Move down`, the switch to leave one out, `Remove`.
2. A double-click on a section opens its options on the right and focuses the first.
3. Each section's `Heading` («Empty: the default heading in the document's language.») and «Start on a new page».
4. Its own options: the dictionary's columns and layout, the source-to-target's grouping («By target entity», «By source
   system»), readiness's checks, a long text's place («Below the content», …).
5. A hint under an option says when it is ticked but nothing in the document uses it.

**In the example.**
1. **Open the example on this topic.** → The specification's editor, the section Source-to-target mapping selected. [CC: a place
   can select a section?]
2. **Read its options.** → «By target entity»; the columns Target, Target type, System, Source column, Source type, Rule, Status,
   Type check.
3. **Read `Sections`.** → Introduction, Conventions and notation, Diagrams, Source tables, Source-to-target mapping, Data quality
   rules. [CC: the preset's order]
4. **Read the preview.** → Each section starts on a new page.

**Open in example:** the specification's editor.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| Up to 50 sections | A 51st is refused |
| A section's module is off | Kept, skipped, named in a note: «Skipped while {module} is off: {section}.» |
| The Compact template | Runs sections on: «The Compact template runs sections on.» |

**Common mistakes.**
- **Turning sections off instead of removing them.** A switched-off section still sits in the recipe; fine for "maybe later".
- **One huge dictionary.** Use `Scope` → `Concepts` to split by concept.

**Related topics.** Documents and presets · Figures · Model checks.

---

### H3 Figures (`h_figures`, guide)

**Lead.** A figure is a canvas, or one frame of it, drawn into the document by the canvas's own rules, whole or in parts.

**The problem.** A screenshot of a canvas is out of date the day after and unreadable on A4. A figure is drawn from the model
when the document is made, at a size that keeps attribute names readable.

> **Rule of thumb.** Lay out the canvas with the page outline on (chapter F), then add it as a figure.

**How to do it in InfoMapper.**
1. In Diagrams (or Model overview), `Add figure`: «Canvas or frame to add».
2. `View`: «As on the canvas» or «Adjusted» (`Rows`: all, keys only, headers only, as on canvas; which lines; «Status marks»).
3. `Size`: «Whole, as large as fits», «Whole, upright», «Landscape, turned», «Page width, in parts».
4. A `Caption`; the document's style sets «Smallest attribute names in diagrams» and the «List of figures».

**In the example.**
1. **Open the example on this topic.** → The specification's editor, Diagrams selected.
2. **Read the figure.** → Topic: Direct copy [CC: which Learn: D canvas], «Adjusted», «All rows», Relationships and Mappings,
   «Status marks», «Landscape, turned».
3. **Read the page.** → The figure turned on its page, mapping lines with their status.
4. **Open the dictionary's Diagrams.** → The same canvases with «Keys only» and no mapping lines: the business's view.

**Open in example:** the specification's Diagrams.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A figure would print names below the smallest size | Split into parts or warned [CC: the words] |
| A canvas is deleted | [CC: what the figure says] |
| A document from a baseline | Its canvases as they were; label canvases not drawn |
| Notes | Never drawn |

**Common mistakes.**
- **A whole overview canvas on one A4.** Use «Page width, in parts», or frames.
- **Mapping lines for the business.** They read as wiring; keys only.

**Related topics.** The page outline · Frames · Sections.

---

### H4 The document's language (`h_language`, guide)

**Lead.** A document is printed in English, Polish or German: headings, column labels and fixed texts. The model's own words
stay as written.

**The problem.** A Swiss client reads German, a Polish team Polish, the model is in English. The document's frame can speak
the reader's language without translating the model.

> **Rule of thumb.** The workspace's documentation language for working documents; the client's for sign-offs.

**How to do it in InfoMapper.**
1. `Options` → `Style` → «Language of the document»: English, Polski, Deutsch.
2. New documents take the workspace's documentation language, chosen when it was created.
3. Section headings left empty follow the language; a typed heading stays as typed.

**In the example.**
1. **Open the example on this topic.** → The sign-off package's pages, in Polish.
2. **Read the headings.** → «Spis treści», «Słownik danych», «Zmiany od …» [CC: the real Polish words]
3. **Read an entity.** → Customer and its definition in English, as the model holds them.
4. **Open the dictionary.** → The same model in English.

**Open in example:** the sign-off package.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| Model names, definitions, rules, notes | Printed as written |
| Headings, labels, statuses, the cover's fields | In the document's language |
| A heading typed by hand | Kept |

**Common mistakes.**
- **Expecting definitions translated.** Write the definition in the reader's language, or keep two workspaces' conventions.

**Related topics.** Documents and presets · Print and PDF · Metadata conventions.

---

### H5 Print and PDF (`h_print`, guide)

**Lead.** `Print / PDF` prints the document's A4 or A3 pages with the browser; save them as PDF there.

**The problem.** Most hand-overs end as a PDF attached to an e-mail or a ticket. It must look the same for everyone and say
which state of the model it shows.

> **Rule of thumb.** A PDF someone signs comes from a baseline.

**How to do it in InfoMapper.**
1. In the editor, `Preview pages`: `Auto`, `Exact pages` or `Quick preview` (with «Pages out of date…» and `Update pages`).
2. `Print / PDF` opens the browser's print with the laid-out pages; choose «Save as PDF».
3. From the live model every page carries «DRAFT · live model»; from a baseline «DRAFT · baseline {n}» when its status is a
   draft. [CC: when the watermark shows]
4. The cover, contents with page numbers, the running header and the footer come from `Style`.

**In the example.**
1. **Open the example on this topic.** → The specification's pages.
2. **Read the watermark.** → «DRAFT · live model»: it reads the live model.
3. **Press `Print / PDF`.** → The browser's print dialog with the pages. [CC: allowed for readers]
4. **Open the dictionary.** → Its cover: «Baseline “Stage 1 sign-off” of 2026-12-08 13:00».

**Open in example:** the specification's pages.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| Paper and orientation | From the document's style |
| The pages | Laid out by Paged.js in the browser |

**Common mistakes.**
- **Printing from the preview's `Quick preview`.** [CC: whether print always lays out exact pages]

**Related topics.** Documents from a baseline and changes since it · Markdown export · The page outline.

---

### H6 Markdown export (`h_markdown`, guide)

**Lead.** `Markdown` gives the whole document as one Markdown file, with figures as Mermaid diagrams, to paste or download.

**The problem.** A wiki, a pull request or a ticket wants text, not a PDF. The same document as Markdown goes there and stays
readable as text.

> **Rule of thumb.** PDF for people who sign; Markdown for tools people edit in.

**How to do it in InfoMapper.**
1. In the editor, `Markdown`: «Preparing Markdown…», then the text.
2. `Copy` («Markdown copied.») or `Download .md`.
3. Figures become Mermaid `erDiagram` blocks; a document from a baseline names it in the front matter.

**In the example.**
1. **Open the example on this topic.** → The dictionary's editor.
2. **Press `Markdown`.** → The dialog with the text: the front matter names *Stage 1 sign-off*.
3. **Scroll to Diagrams.** → Mermaid blocks, one per figure.
4. **Press `Copy`.** → «Markdown copied.»

**Open in example:** the dictionary's editor. [CC: a place can open the dialog?]

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The text | Built at the click from the editor's state |
| Figures | Mermaid `erDiagram`, parsed by Mermaid 9.4, 10.9 and 12.3 |
| The PDF | Unchanged |

**Common mistakes.**
- **Expecting GitHub's or Azure DevOps' own layout.** The file is plain Markdown for any tool.

**Related topics.** Print and PDF · Figures.

---

### H7 Documents from a baseline and changes since it (`h_baseline_docs`, guide; shared with chapter I)

**Lead.** A document can read a baseline instead of the live model, and its section «Changes since a baseline» lists what
changed between two states.

**The problem.** The client signs a document; months later they ask what has changed since. A document from a baseline stays as
it was signed, and the next one lists the differences without anyone comparing by hand.

> **Rule of thumb.** Every sign-off: a baseline, then a document from it with its changes since the last one.

**How to do it in InfoMapper.**
1. `Options` → `Document` → `Model state`: the live model, or a baseline.
2. Add the section «Changes since a baseline»; `Compared with` is the previous baseline by default.
3. Or from the `Baselines` tab: `New document from it`, or `Make a document` from a comparison.
4. The cover names the baseline; label canvases are not drawn from it.

**In the example.**
1. **Open the example on this topic.** → The sign-off package, from *Hand-over to developers*.
2. **Read the cover.** → The baseline and its date, in Polish. [CC: the words]
3. **Read «Changes since Stage 1 sign-off».** → The nine changes, the older state first. [CC: the Polish heading]
4. **Open the `Baselines` tab.** → `New document from it` beside each baseline (for those who edit the model; the example's
   readers see the result only).

**Open in example:** the sign-off package.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| Model state is a baseline | Built from its content alone; today's workspace name and people |
| `Compared with` | The previous baseline by default; the older state first; the document's scope on either side |
| Nothing to compare | «Nothing to compare with yet.» |
| The baseline is deleted | «This document points to a baseline that no longer exists.» |

**Common mistakes.**
- **A sign-off document from the live model.** It changes as people work.
- **Comparing with Now in a signed document.** Compare two baselines; Now moves.

**Related topics.** Baselines · Compare with now · Creating a baseline · Print and PDF.

---

## Decisions for Łukasz

| # | Question | Claude's recommendation |
| --- | --- | --- |
| D-V1 | Chapter H's seven topics are **guides** (no canvas, no figure, no Learn: H project); their places are documents. | Yes: a document is not a canvas; a figure of a canvas would show nothing of the topic. |
| D-V2 | The sign-off package in **Polski** (option: Deutsch, as for a Swiss client; or English). | Polski: you read it, and it shows the model staying English. |
| D-V3 | Two new documents: the specification from the live model (all mappings, drafts marked), the sign-off package from *Hand-over to developers* with changes since *Stage 1 sign-off*. | Yes. |
| D-V4 | H7 is chapter I's fourth topic too (shared), as the coverage map planned. [CC: how a shared topic is listed] | Yes. |
| D-V5 | New "?": `Model state` (Documents from a baseline…), «Language of the document» (The document's language), `Mappings included` (Documents and presets). | Yes. [CC: each label can carry one] |
| D-V6 | The portfolio: Help «chapters A to G and I» → «chapters A to I»; the Designed line names J, K and L. | Yes (D-104). |
