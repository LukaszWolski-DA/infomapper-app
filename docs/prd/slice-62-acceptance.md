# Slice 62 – Import a logical model from a file (ldm/v1): acceptance

Step 1 (reconnaissance), 17 December 2026, on `slice/62-ldm-import` from `dev` at `596423f` (the tag `slice-61` is on
`6be6ff8`, in it). No application code. This document is the PRD (`docs/prd/slice-62-ldm-import.md`) checked against
the code, `docs/decisions.md` (D-106, AD-49), slice 61's acceptance doc and the prototype 19.1. Łukasz answers before
step 2.

## 0. The files

| File | SHA-256 (expected = found) | `cmp` |
| --- | --- | --- |
| `docs/prd/slice-62-ldm-import.md` (from `Downloads/slice-62-ldm-import.md`) | `9631a85e81a0ba0a90e81cd2e7b1fd49b286c240bbc9d67ee00ebc82e40cd897` | equal |
| `docs/prototype/infomapper-prototype-with-sources.html` (from `Downloads/infomapper-infocatalog-prototype.html`, iteration 19.1) | `993ddfa8c0cce2568158a6c471467809baeb93872b6fe787cfa22a977a029d11` | equal |
| `Downloads/ldm-example-order-product-invoice.yaml` (11 December; not committed, step 2 decides where fixtures live) | `5e3d56b2ff74f52dc6b959ccc96d3e125d2b5c3567c442b5bff084c44942260a` | – |

The prototype's change against the one in `dev` is 86 lines added, 15 removed, all in the model import (`LDM`, lines
14080–14663): L4's key copies, L2's concept order, the `role` of a relationship to itself, and the Copy's answer shown
in the dialog instead of a toast (19.1's lesson).

## 1. What slice 61 already settles (build on it, not re-decided)

- **The YAML library:** `yaml` 2.9.1, pinned, ISC, no dependencies (slice 61, Q4; `package.json`). Chosen because
  `parseDocument` keeps each node's range, so a reading error can name its line. Not re-decided.
- **One description:** the Zod shapes in `src/domain/export/model-v1.ts` (`Concept`, `Entity`, `ENTITY_HEAD`,
  `Attribute`, `Relationship`, `Dictionaries`) with the closed lists in `values.ts` (`CORE_VALUES.data_type`,
  `cardinality`). Its own header says the `ldm/v1` reader comes from it, and AD-49 says "`ldm/v1` is the same
  description's logical part … so a `model/v1` file is a valid `ldm/v1` input". The template, instructions and schema
  of this slice therefore use **model/v1's field names**, and the reader is built from the same shapes.
- **The rules between objects:** `checkModelFile` (`check.ts`) is the export's check; the import needs a different one
  (ids optional, references by name too), so it reuses its idea, not its code (§5).
- **Rich text back:** `rich-markdown.test.ts` already proves the way back: `sanitizeRich(micromark(md, {
  allowDangerousHtml: true }))` returns the stored HTML for the whole subset (§6).
- **JSON Schema:** `z.toJSONSchema` (draft 2020-12), as the export (`modelExportSchema`).
- **File names:** `exportFileName` (`src/domain/markdown/markdown.ts`), the rule every export's name follows.

**Where the PRD and AD-49 disagree:** L3 makes "a first line other than `infomapper: ldm/v1`" an error, while AD-49 makes
a `model/v1` file valid input. Also, a JSON file's first line is `{`. Proposal (D-S2): the key `infomapper` (not the
first line) must be `ldm/v1` or `model/v1`; anything else is the error.

## 2. Q1 – The source import's shape: what is shared, what is own

The source import (slice 7a, D-55; slice 30, L2):

| Part | Source import | Model import |
| --- | --- | --- |
| Domain | `src/domain/import/` (readers `standard.ts`, `ddl.ts`; `plan.ts`, `apply.ts`, `compare.ts`), pure | **Own:** `src/domain/ldm/` (format, reader, plan, layout, template, instructions, schema), pure |
| Read and plan in the browser | `src/app/_panels/import/wizard-model.ts` reads and plans for the review | **Same pattern:** the dialog reads and plans in the browser for the review |
| Upload | `POST /w/{ws}/import`, gzipped JSON (`src/ui/import-upload.ts`: `gzipJson`, `UPLOAD_TYPE`, `MAX_UPLOAD_BYTES` 4.4 MB, inflate cap 25 MB), `maxDuration` 300, `withTiming` | **Shared:** the same helpers, its own route `POST /w/{ws}/model-import` (a server action takes 1 MB at most) |
| Server | `runImport` (`src/app/_lib/import-sources.ts`): reads and plans again, writes only if the plan's fingerprint matches the review's (P8), else back to the review | **Own:** reads and plans again; **its plan wins** (D-T7): only names and stereotypes can differ meanwhile, nothing is lost, the toast gives the server's counts |
| Command | `importSources` (`src/domain/commands/import.ts`): one write set, one change group, one undo step | **Own:** `importModel`, one write set, one change group, one undo step (Q3) |
| Wizard | `import-wizard.tsx` (three steps, step header, `source-step.tsx` drop zone and paste, `review-step.tsx`) | **Shared look:** the step header and the drop zone / paste box are taken out into shared pieces (or copied as the same components); two steps, File and Review (AC-1) |
| Samples | `src/domain/import/samples/`, read only by tests (an ESLint rule; P10: no samples in the app) | The same rule for the model's samples (D-S9) |
| After the write | toast with Undo, `router.refresh()`, `onClose()`; a refusal is a **toast** (`import-wizard.tsx:158`) | Success: toast with Undo after the dialog closes. **A refusal stays in the dialog** (§9) |

## 3. Q2 – The YAML library and JSON

- **`yaml` 2.9.1** (slice 61). Read with `parseDocument(text, { version: "1.2", uniqueKeys: true, prettyErrors: false })`
  and a `LineCounter`. Every problem names the line and column of its node (the path → node → `range[0]` →
  `linePos`), not only syntax errors.
- **JSON through the same parser** (L7 "one parser"): JSON is YAML 1.2, so `parseDocument` reads it and gives the same
  object as `JSON.parse` (a test checks both on every fixture) and lines for JSON too. One difference, on purpose: a key
  twice is an error (`uniqueKeys`), where `JSON.parse` silently keeps the last.
- **Safe loading:** `yaml` 2 builds no custom types (no `!!js/function`); unknown tags are errors; aliases are counted
  (`toJS({ maxAliasCount: 100 })`, the library's default, against a "billion laughs" file). The 1.2 core schema keeps
  `yes`, `no`, `on` as strings (the "Norway" trap), so `pk: yes` is a string, not `true` (D-S1's tolerated forms).
- **Size in the browser (measured):** `parseDocument` alone, bundled by esbuild, minified: 97 KB, **30 KB gzipped**.
  Loaded with a dynamic `import()` when the dialog opens, so the canvas page's first load does not change.
- **Time (measured, Node 22 on the laptop):** a generated `ldm/v1` file of 25 concepts, 500 entities, 10,000 attributes and
  600 relationships (958 KB YAML, 1.39 MB JSON) read by `parseDocument` and `toJS` in **580–840 ms** (three runs; the first
  is the slowest). `JSON.parse` of the same: 5 ms. The plan's own work is linear and small beside it.

## 4. Field names: prototype 19.1 and the 11 December example against model/v1 as built

**Every difference.** "Draft" is the prototype's template and parser (`LDM`) and the 11 December example. "model/v1" is
`model-v1.ts` and `values.ts`.

| # | Where | Draft form | model/v1 | Note |
| --- | --- | --- | --- | --- |
| 1 | head | `infomapper: ldm/v1` | `infomapper: model/v1` | both accepted (D-S2) |
| 2 | head | `model: <title>` | none (`workspace.name` in an export) | a draft-only key |
| 3 | head | – | `format_revision`, `state`, `workspace` required | optional in `ldm/v1`, ignored on import |
| 4 | head | – | `dictionaries` required (`stereotypes`, `classifications`, `values`) | optional; only `stereotypes` read (to map codes, §5) |
| 5 | every object | no ids | `id` required on concepts, entities, attributes, relationships | optional (D-S3) |
| 6 | entity | `concept: <name>` | `concept` (path) and `concept_id` required | `concept_id` optional |
| 7 | entity | `stereotype: Object` (a **name**, matched by name or code) | `stereotype: object` (a **code** of `dictionaries.stereotypes`), required | code first, then name (D-S1); optional, default the workspace's first |
| 8 | attribute | `pk: true` | `primary_key: true` | |
| 9 | attribute | `type: String(20)` | `type: string`, `length: 20` | |
| 10 | attribute | `type: Decimal(12,2)` (the prototype stores `length: "12,2"`) | `type: decimal`, `precision: 12`, `scale: 2` | the prototype's storage is wrong for the app's type (AD-27) |
| 11 | attribute | type names capitalised: `String`, `Integer`, `Decimal`, `Boolean`, `Date`, `JSON` (6) | lower case codes: `string`, `integer`, `decimal`, `boolean`, `date`, `datetime`, `json`, `custom` (8) | the prototype has no `datetime` or `custom`; `custom` needs `custom_type` |
| 12 | attribute | type missing → warning, String | `type` required | stays a warning (L3), default `string` |
| 13 | attribute | `nullable` absent → `!pk` | absent → `true` (the schema's default) | D-S12 |
| 14 | attribute | – | `foreign_key`, `copy_of`, `copy_of_id`, `copy_of_deleted`, `calculated` | D-S5, D-S6 |
| 15 | attribute | booleans: `true`, `yes`, `y`, `1`, `x` (any case) | `true` / `false` only | tolerated with a warning (D-S1) |
| 16 | relationship | `from_card`, `to_card` | `from_cardinality`, `to_cardinality` | |
| 17 | relationship | `"1..*"`, `"0..*"`, `"*"`, `"1..1"`, `"1..n"`, `"0..N"` | `"1..n"`, `"0..n"`, `"1"`, `"0..1"` | same meaning: the multiplicity at that end (`from_min`/`from_max`); checked in `relationship-sentences.ts` and `write.ts:31` |
| 18 | relationship | defaults `from_card: "1"`, `to_card: "0..*"` | both required | D-S1: keep both required in the schema; a missing one is an error (L3, "unreadable cardinality") |
| 19 | relationship | `role:` (one, the name of a self-relationship's copied key) | `from_role`, `to_role` (the role of the entity at each end) | `role` read as the **one** end's role (D-T10) |
| 20 | relationship | – | `id`, `from_id`, `to_id`, `description` | ids optional; `description` (plain text) imported |
| 21 | concept, entity, attribute | `definition` plain text | `definition` CommonMark (the editor's subset) | plain text is valid CommonMark (§6) |
| 22 | top level | unknown keys warned (`model` known) | open objects: "a reader ignores what it does not know" | D-S4 |
| 23 | JSON Schema | closed (`additionalProperties: false`), stereotype names in the enum, `pk`, `from_card` | open (`loose`), stereotype a string, model/v1 names | D-T3 |

**Tolerated forms (D-S1 (b)):** the reader turns rows 2, 7 (names), 8, 9, 10, 11 (capitalised codes), 15, 16, 17 and 19
into model/v1's before anything else is checked. **One warning lists them:** «The file uses older field names (pk,
from_card, String(20) …); they were read as model/v1's. Download the template for the current names.» The template,
the instructions and the JSON Schema use model/v1's names only.

## 5. Ids, and a model/v1 file from another workspace

**The import creates new objects only** (decision 1). Every row gets a new UUID v7 made by the application (AD-10). The
file's ids are never stored.

- **An `id` is optional** on every object (D-S3 (a)). When present it must be unique in the file (else an error). It
  may be any string, not only a UUID, so an AI agent may write `c1`, `e1`.
- **A reference resolves by its `_id` when the file has one, else by its name** (`concept_id`/`concept`,
  `from_id`/`from`, `to_id`/`to`, `copy_of_id`/`copy_of`, a calculation's inputs). An `_id` that names no object of the
  file is an error, as a name is (L3).
- **After the write the file's ids are forgotten:** nothing in the app remembers where an object came from (the round
  trip is later, decision 1).

**A `model/v1` export from another workspace** (D-S4):

| Part of the file | On import |
| --- | --- |
| `infomapper: model/v1`, `format_revision`, `state`, `workspace` | read silently (the head) |
| `dictionaries.stereotypes` | read: an entity's code is matched first to this workspace's codes, then through the file's dictionary by **name** (an own stereotype of another workspace has another code); else the workspace's first, with L3's warning |
| `dictionaries.naming_conventions`, `classifications`, `values` | ignored silently (dictionaries of the other workspace) |
| `concepts`, `entities` (with attributes), `relationships` | imported |
| `sources`, `mappings`, `requirements`, `projects`, `cube` | **ignored, one warning per non-empty section with its count:** «12 mappings, 3 source systems and 40 requirements are not imported: v1 imports the logical model only.» |
| a copy whose original is in the file (`copy_of_id` resolves) | a copy of the new original (D-63's column, `copied_from_attribute_id`); its type and personal data are the original's (`FOLLOWED_COLUMNS`) |
| a copy whose original is not in the file (`copy_of_deleted`, or another workspace's) | a plain attribute, its own type kept; a warning |
| `calculated` | D-S5 |
| entity or attribute names twice (allowed in the app, flagged by its checks) | D-S7 |

**The check of a model/v1 export as input:** step 2 adds a test that the demo's, the example's and Performance test's
exports read with **no errors**, and that their logical parts' counts are what gets planned.

## 6. Rich text

model/v1 writes definitions as CommonMark of the editor's subset: paragraphs, `####`, bold, italic, nested lists,
links, `\` line breaks, `<sup>`, `<sub>` and `<span class="tc-…">` (D-S10, D-S11 of slice 61).

- **The way back is micromark, not a converter of our own:** `sanitizeRich(micromark(md, { allowDangerousHtml: true
  })).html`, the same path `rich-markdown.test.ts` already proves for every element of the subset. The raw inline HTML
  goes through the server's allow-list anyway (AD-17): `sup`, `sub` and `span.tc-*` stay, anything else keeps its text
  and loses its element.
- **micromark 4.0.3 moves from `devDependencies` to `dependencies`** (MIT, pinned; already in the lock file). It runs
  **on the server only**: in the command's input, never in the review (the review shows no definitions, AC-4), so it
  adds no client bytes (measured anyway: 16 KB gzipped, if ever needed). An own converter for the same subset would be
  a second CommonMark parser to keep right; micromark is the reference implementation.
- **Plain text is CommonMark**, so the 11 December example's and the prototype's plain definitions become one paragraph
  each. **Two effects to know:** a hand-written `1. ` or `- ` at a line's start becomes a list, `*a*` italic, and a
  heading `#`–`###` keeps its text but not its level (only `h4` is allowed). A text with `<word>` in it loses the
  "element" and its empty content. **D-T13:** a definition whose text after the conversion lost characters other than
  markup gets a warning naming the attribute.
- `*_text` is derived on the server from the sanitized HTML, as every rich text field (AD-17).

## 7. Q3 – The write

**One new command, `importModel`** (`src/domain/commands/model-import.ts`), run by `runCommand` through the route. It
does **not** chain the existing commands: each of them reads its own state and checks its own versions, and
`runCommand` runs one command per change group. `importSources` already writes thousands of rows from one plan the
same way. The command:

- **Rights:** `model.edit` and `canvas.edit_items` (Owners, Admins, Modelers); `begin` refuses an archived workspace; the
  example's store refuses every write (and its people are Readers, so the button is not drawn).
- **Re-reads on the server** the live logical concepts' and entities' names (L1: `tidyName`, then the checks' `nameKey`,
  so "the same for names with spaces" holds), the stereotypes (`stereotypeIndex`) and the canvas with its cards, frames,
  notes and requirement cards (for the free spot, Q4). Its plan wins (D-T7).
- **Rows:** concepts by `newConcept` (the palette's next colour, `sort_order`), entities (`model_level: "logical"`),
  attributes (types validated by `attributeType`, AD-27), relationships (`from_min` … `to_max`, roles, description),
  **key copies** as paste makes them (`pasteAttribute`: `copied_from_attribute_id`, `is_foreign_key` true, type,
  parameters and Personal data the original's), canvas items (`newCanvasItem`) and concept frames (`newFrame`, kind
  `concept`, `concept_id`). One `change_event` per row in the same write (AD-13).
- **One change group, one undo step,** named «Import model onto {canvas}». Undo soft-deletes every row of it (the
  inserts' revert), redo brings them back; nothing needs a new undo rule.
- **The count rules:** none of the six applies to inserts of logical rows (`count-rules.ts`). `levelWritesRefusal`,
  `mappingWritesRefusal` and `stereotypeWritesRefusal` run on the write set as on every write (logical rows, live codes).
- **Four-eyes (L7):** model objects have no approval in the app (only mappings and requirements do), so "no four-eyes
  for imported model objects" needs no code. Said here so nobody builds it.
- **A live canvas:** D-S10.
- **Data model: none.** `attribute.copied_from_attribute_id` (slice 10c), `frame.kind`/`concept_id`, `canvas_item`
  exist. No migration, no local file format, no baseline flag, no table in the registry.

## 8. Q4 – The layout

- **The heights:** `cardHeightOf` (`src/domain/model/card-size.ts`), the domain's card height the thumbnails and the
  live canvas's arrangement already use (`tests/thumbnail-heights.test.ts` holds it equal to the canvas's), every row
  shown, not collapsed.
- **What is already there:** the bounds of every card (with its height), frame, note and requirement card of the canvas,
  read with the thumbnail's rules (`thumbnailIndex`; that it covers notes and requirement cards is checked in step 2). The row starts 160 px to the right of them and 40 px below
  their top, on the 8 px grid (prototype `apply`), or at (32, 40) on an empty canvas.
- **The frames:** one concept frame per concept with entities, `frameAround` with `FRAME_PADDING` (32, 40, 32). The
  prototype draws one column per frame, 48 px between cards and 128 px between frames. The app's «Arrange into frames»
  (`arrangeIntoFrames`, `frames.ts:267`) uses two columns above two entities, 32 px and 96 px. D-S8 proposes the
  app's block, one rule for both.
- **The order (L2):** the prototype's `conceptOrder`, ported unchanged into the domain (pure; every order up to 7
  concepts, 7! = 5,040 orders; greedy beyond; ties in the file's order), with its own tests.
- **The view:** the route's answer carries the imported set's rectangle. The canvas brings it into view with
  `showBounds` (never `fitBounds`, slice 38) once the fresh page has drawn the new cards, and stores the view
  (`storeView`). Nothing is selected (as the prototype). At 500 entities the fit stops at the canvas's least zoom; the
  frames' top left then shows.

## 9. The dialog answers inside itself (prototype 19.1's lesson)

In the app the toast (`src/ui/components/toast.tsx`, `z-50`, inside the root layout) and the modal (`dialog.tsx`, its
overlay and content `z-50`, portalled after it) share a z-index, so the dialog's overlay covers the toast. Radix also
hides everything outside the modal from screen readers. Read from the code, not seen on a running app (no dev server in
this step). **So every answer while the dialog is open is drawn in it:**

- **Reading:** «The file can't be imported.» with every error (line and column) and the warnings below, in the File
  step (`role="alert"` for the errors).
- **Copy:** «Instructions copied. …» in a line under the cards (`role="status"`). Where the clipboard refuses, the text
  shown in a read-only box, selected, with «Select the text (Ctrl+A, Ctrl+C) or download the instructions as a file.»
  (the prototype's three tries). The instructions are fetched when the dialog opens, so the click writes the clipboard
  at once, in the click's own user gesture (Safari refuses a write after an `await`).
- **Download:** the browser's own download shows. A failed fetch gives «The template could not be made. Try again.» in
  the dialog.
- **The write:** while it runs, «Importing…» on the button. **A refusal stays on Review** with its message above the
  buttons (`role="alert"`), the Import button available again. Only success closes the dialog, then the toast with Undo
  (AC-6) shows on the page, where nothing covers it.

**Found on the way (not this slice's):** the source import's refusal (`import-wizard.tsx:158`) and `ExportDialog`'s Copy
answer (`src/ui/components/export-dialog.tsx:58-63`, InfoDocumenter's Markdown and InfoCatalog's exports) are toasts
under their modal today. They are a `fix/` branch of their own (The slice cycle, 4), proposed at the end of this step,
not fixed here.

## 10. Q5 – Template, instructions and schema from one description

- **Made on the server at the click** by a route beside the export's: `GET /w/{ws}/model-import?file=template|instructions|schema`
  (`workspaceAccess`, Owners, Admins and Modelers, `withTiming`). The dialog fetches the instructions when it opens (for
  Copy) and the others on click. The workspace's facts come from one read: its stereotypes with their definitions in
  the documentation language (`stereotypeIndex`), `LOGICAL_TYPES` with `LOGICAL_TYPE_DESCRIPTION`, the documentation
  language, `naming_conventions`, Data Vault 2.0 mode.
- **From one description** (`src/domain/ldm/format.ts`): the `ldm/v1` shapes are model/v1's (`Concept`, `Entity`,
  `Attribute`, `Relationship`) with `id` and every `_id` made optional (`.partial`) and the head reduced to `infomapper`
  and an optional `dictionaries`. Each field's one line comes from its `.describe()`, and the defaults and closed lists
  from `.meta`/`CORE_VALUES`. Then:
  - **the template** (`ldm-{workspace}.yaml`, by `exportFileName`): written with `yaml`'s Document API, one comment per
    field from its description (with the workspace's stereotype codes and names, the types, the cardinalities), and a
    small example in the workspace's documentation language where the language is Polish or German;
  - **the instructions** (`ldm-{workspace}-instructions.md`): the rules, the workspace's values, the check list and an
    example, the field tables generated from the shapes;
  - **the JSON Schema** (`ldm-{workspace}.schema.json`): `z.toJSONSchema` of the shapes, with this workspace's stereotype
    codes as an enum (their names and definitions in the description).
- **One test holds the three together:** the template and the instructions' example are read by the reader with no
  error and no warning, and validate against the schema.
- **The generic format:** `docs/formats/ldm-v1.md` (what differs from model/v1: ids optional, references by name,
  defaults, tolerated forms, the warnings) and `docs/formats/ldm-v1.schema.json`, made by `npm run formats:build`
  and kept equal by `tests/model-export.test.ts`'s rule (D-T3).

## 11. Q6 – Limits

**Measured** (§3): 500 entities and 10,000 attributes is about 1 MB of YAML. It reads in 0.6–0.8 s in Node on the
laptop, and gzips to 44 KB as YAML, 47 KB as JSON.

| Limit | Figure | Against it |
| --- | --- | --- |
| Vercel's request body | 4.5 MB | gzipped body about 44 KB at 10,000 attributes; even 3 MB of text with long definitions compresses to a few hundred KB. **Send the text gzipped** through the source import's helpers (`MAX_UPLOAD_BYTES` 4.4 MB). Not a server action (1 MB) and not the browser's plan (the server must read again, AD-23) |
| The text | – | **cap 10 MB of text**, refused in the dialog before reading («The file is too large for one import.») |
| The workspace lock (AD-38, `lock_timeout` 15 s) | slice 30's S30-05: 14,000 rows and their events in **2.76 s**, about 0.2 ms a row | 500 entities: about 25 concepts, 500 entities, 10,000 attributes, about 600 copies, 600 relationships, 500 cards, 25 frames = about 12,250 rows. **Estimate 2.5–3 s holding the lock**, plus the undo step's images. Far under 15 s; another person's save waits that long, as during a source import |
| The server's work | read and plan about 0.6 s, the model's read | under `maxDuration` 300 |
| The review in the browser | 10,000 attribute chips | concepts as folds, open while the file has at most 50 entities, else shut, the rows drawn only when opened (D-T12) |
| The canvas after it | 500 cards is 5 × Performance test's 100 | not a bar; a reference figure (risk) |

**Proposed bar (D-S13):**
- **(a) the browser's read and plan:** a file of 500 entities and 10,000 attributes under **1.5 s** on the laptop's bench
  (`scripts/bench-model-import.ts`, Node, reading, planning and building the write set), Performance test's size (100
  entities, about 2,000 attributes) under 300 ms;
- **(b) the write:** Performance test's size from Import to the toast under **5 s** on `dev`'s preview (a measuring spec,
  the demo account, a canvas of its own, deleted afterwards), the lock held under 2 s. 500/10,000 measured once there as
  a reference figure, not a bar.

## 12. Q7 – Differences between prototype 19.1 and the app this slice touches

| # | Prototype 19.1 | App | Proposal |
| --- | --- | --- | --- |
| 1 | «Import model…» at the top of the Model tab, with an icon and a title, shown also while searching | «Import sources…» at the top of the Sources tab, no icon, hidden while searching (`left-panel.tsx:382-389`) | as «Import sources…»: `smallButton`, no icon, hidden while searching, test id `button-import-model` |
| 2 | its own wizard CSS (`.whead`, `.steps`, `.wfoot`, `.ldm-card`) | the source wizard in the design system (`Dialog`, `Button`, step header) | the source wizard's look; the two "cards" as secondary buttons with a second line (`cardVariants` if it fits, else a component in `src/ui/components`) |
| 3 | sample links: «Use the Bike rental sample», «a file with mistakes» | P10: no samples in the source import | D-S9 |
| 4 | six types, capitalised; no Date and time, no Custom | eight (`LOGICAL_TYPES`) | the app's eight, model/v1's codes |
| 5 | Decimal's `(12,2)` stored as a length "12,2" | `type_precision`, `type_scale` (AD-27) | precision and scale |
| 6 | a copy's definition empty | paste copies the definition and alias (`pasteAttribute`) | D-S11 |
| 7 | the stereotype's name in the file and schema | codes in the app and model/v1 | codes, names tolerated (D-S1) |
| 8 | `nullable` absent = not a PK | model/v1: absent = true | D-S12 |
| 9 | one column per frame, 128 px between frames | «Arrange into frames»: two columns above two entities, 96 px | D-S8 |
| 10 | a hand-written key on the many side gets a second copy `{entity}_{pk}` | the model checks count a foreign key of the PK's name as its copy (`checks.ts:307-340`) | D-S6 |
| 11 | definitions as `<p>{escaped text}</p>` (concept) or plain (entity) | rich text, sanitized | CommonMark → micromark → `sanitizeRich` (§6) |
| 12 | «Downloaded {file}.» as a toast | – | no toast while the dialog is open (§9) |
| 13 | the review's cardinalities as `0..*` | the app shows relationships in its notation and sentences | the review writes model/v1's tokens (`0..n`), as the file does |
| 14 | the content's bounds from cards only (`contentBounds`) | frames, notes and requirement cards lie on a canvas too | every item's bounds (§8) |
| 15 | business key and alias kept but not shown in its panels | the app has both in the panels (`is_business_key`, `alias`, D-64) | written and shown as the app does; the review shows BK as the prototype does |
| 16 | the toast after the dialog closes, «Imported … onto {canvas}, with N foreign key copies. M names got _IMP.» | – | the same words, with Undo (AC-6) |

## 13. Q8 – Help, portfolio, path, full run

- **Help (AC-7):** a guide in chapter C, «Import a model from a file» (id `c_import_model`), last in the chapter. Its
  place in the example is a chapter C canvas chosen in step 4, with the step «Look for Import model…: not
  offered, the example is read-only» (as `b_import`'s). Its "?" is by the dialog's title (`HELP_TERMS` key, `where`
  `src/app/_panels/model-import/…`), as slice 61's export. `docs/help/README.md`: 95 active topics. The help test
  (`tests/help.test.ts`, `help-topics.test.ts`) must pass.
- **The example's window has no button:** everyone is its Reader, so `editable` is false; S62-05 checks it.
- **Portfolio (AC-7):** InfoMapper's Today gets «Import a logical model from YAML or JSON, with a template for an AI
  agent»; «Import a model from YAML or JSON» leaves Next; `asOf` moves. **The "What comes next" card «Import a model
  from a file» leaves too:** D-S15 (which card takes its place).
- **The path:** the PRD's full path without a migration (four steps). No step touches the shared infrastructure the
  "Test runs" exception lists (undo, the save chain, the canvas's layers, the registry, the local adapter). The full runs
  stay where the PRD puts them: after step 3 and at the closing, in CI.
- **The full run's parts:** `e2e/slice-62` joins part 24 (from `slice-54`): 7.9 min and **1,554 MB** in slice 61's
  closing run, **1,812 MB** in its step 3. Specs with a canvas and a 100-entity import may push it over 1,700 MB twice;
  the heap rule then cuts it on its own `chore/` branch (Łukasz, 11 December 2026), reported, not decided here. The
  large import stays in the bench and the measuring spec, never in the full run.

## 14. Risks

1. **The prototype's names are not model/v1's** (§4): the accepted template differs in every field it shows. Its words
   and layout stay, its field names do not (as the prompt says).
2. **The canvas at 500 entities** is five times Performance test, a size no slice measured. The import can make it in
   one click. Reported as a reference figure; a canvas bar would be a new slice's.
3. **Part 24's heap** (§13).
4. **Plain text read as CommonMark** changes a few hand-written texts (§6); D-T13's warning names them.
5. **Clipboard rules** differ by browser: the instructions fetched before the click (§9).
6. **Duplicate names in a model/v1 file** (D-S7) and **copies already in the file** (D-S6) make the PRD's L3 and L4
   wrong for an export of a real workspace (the app allows both: the model checks flag duplicate names, and paste makes
   copies). Without D-S5 to D-S7 a model/v1 export would not import unchanged. KB was not opened in this step.
7. **Toasts under modals elsewhere** (§9): a fix outside this slice.
8. **`yaml` in the client:** 30 KB gzipped, loaded on demand; any later page that imports the domain's reader
   statically would carry it.

## 15. D-S questions (business; Łukasz decides)

- **D-S1 Field names.** (a) model/v1's names only; the draft forms are errors with a hint («`pk` is `primary_key` in
  ldm/v1»). (b) **model/v1's names, and the draft forms of §4 tolerated** (rows 2, 7, 8, 9, 10, 11, 15, 16, 17, 19),
  read as model/v1's with one warning listing them; the template, instructions and schema in model/v1's names only.
  **Recommendation (b):** the 11 December example and every file written from prototype 19's template import, and
  the warning teaches the names. Cost: one normalising step with its tests.
- **D-S2 The head.** `infomapper` must be `ldm/v1` **or `model/v1`** (AD-49); the error names the key, not "the first
  line" (JSON's first line is `{`). **Recommendation: yes.**
- **D-S3 Ids.** (a) **optional, unique in the file, any string, used only to resolve references inside the file, never
  stored**; an `_id` wins over a name. (b) ignored, references by name only (a model/v1 file with two entities of one
  name could not import). **Recommendation (a).**
- **D-S4 A model/v1 file's other sections.** `sources`, `mappings`, `requirements`, `projects`, `cube`: ignored with one
  warning per non-empty section and its count; the head and the other dictionaries silently; any other unknown key one
  warning by its path. **Recommendation: yes.**
- **D-S5 Calculated attributes** (model/v1's `calculated`, inputs of the same entity). (a) imported as plain attributes,
  one warning per entity. (b) **imported as calculated** (rule and inputs, `attribute_input` rows; a cycle or an input of
  another entity is an error), so a logical model exported by slice 61 imports unchanged (the PRD's own claim).
  **Recommendation (b):** a few rows and a rule that exists (`derivations.ts`, `closesCycle`).
- **D-S6 A key the many side already has.** (a) The prototype: another copy named `{entity}_{pk}`. (b) **The existing
  attribute stands for it:** a `copy_of` of the one side's key → nothing added. An attribute with the key's name and no
  `copy_of` (a hand-written foreign key) → it becomes the copy: linked, `foreign_key`, the original's type and Personal
  data, with a warning when its type differed. **Recommendation (b):** an AI agent writes foreign keys despite
  rule 9, and (a) would give `order_id` and `order_order_id` side by side.
- **D-S7 Names twice in the file.** Without ids: an error (L3). With ids (an export): (a) still an error; (b) **a
  warning, and the second gets `_IMP` as a workspace clash does** (L1's rule, listed with the renames). **Recommendation
  (b).**
- **D-S8 The frames' layout.** (a) The prototype's: one column per concept, 48 px between cards, 128 px between frames.
  (b) **«Arrange into frames»' block** (`arrangeIntoFrames`): two columns above two entities, 32 px, frames 96 px apart,
  so one rule places concept frames everywhere. **Recommendation (b).**
- **D-S9 Samples in the dialog.** (a) **None** (P10, as the source import); the template holds an example, the tests
  hold the samples. (b) As the prototype: «Use the Bike rental sample» and «a file with mistakes». **Recommendation
  (a).**
- **D-S10 A label's live canvas.** (a) **Allowed: the imported entities get the canvas's label**, as an entity created on
  it does; the review says so in one line. (b) Refused («Import onto a canvas that is not a label's live canvas.»).
  **Recommendation (a).**
- **D-S11 A key copy's texts.** (a) **As paste (D-63): the original's definition and alias**; its own name and
  nullable by L4. (b) As the prototype: no definition, no alias. **Recommendation (a).**
- **D-S12 `nullable` absent.** (a) model/v1's default, `true`, for every attribute. (b) **`true`, but `false` for a
  primary key**, written so in `ldm/v1`'s description. A model/v1 file's nullable primary key (rare) then imports as not
  nullable. **Recommendation (b):** a hand-written key is never meant to be empty.
- **D-S13 The bar (AC-8):** §11's (a) and (b). **Recommendation: as proposed.**
- **D-S14 The text cap:** 10 MB of text, checked in the browser and on the server. **Recommendation: yes.**
- **D-S15 The "What comes next" card that replaces «Import a model from a file».** (a) «Foreign keys that follow their
  original» (InfoMapper's idea). (b) «Physical model: technical attributes, conventions, a generator». (c) Three cards
  until the next slice is decided. **Recommendation: Łukasz's choice; (b) if the next work is the physical model.**

## 16. D-T proposals (technical; quoted at the closing)

- **D-T1** The format and its rules are InfoMapper's domain, `src/domain/ldm/`: `format.ts` (the shapes derived from
  model/v1's, §10), `read.ts` (parse, tolerated forms, problems with line and column), `plan.ts` (errors, warnings,
  renames, key copies, the order), `layout.ts` (L2's order, positions, frames), `template.ts`, `instructions.ts`,
  `schema.ts`, `rich.ts` (CommonMark → HTML). Pure, no module named.
- **D-T2** The reader does not `safeParse` the strict schema. It walks the shapes (keys, closed lists, defaults from the
  description), so each problem is an error or a warning by L3. A test: everything the strict schema accepts reads
  without errors.
- **D-T3** The JSON Schema given to writers is the shapes', open as model/v1's (the contract: a reader ignores what it
  does not know); the reader's warnings catch a misspelled key. The workspace's copy adds its stereotype codes as an
  enum. The generic one is `docs/formats/ldm-v1.schema.json`, generated by `npm run formats:build`.
- **D-T4** One parser: `yaml.parseDocument` for YAML and JSON (version 1.2, `uniqueKeys`, alias cap, no custom tags),
  lines from a `LineCounter`.
- **D-T5** `yaml` loaded in the browser with a dynamic `import()` when the dialog opens (30 KB gzipped). micromark
  4.0.3 a runtime dependency, used on the server only.
- **D-T6** The upload: `POST /w/{ws}/model-import`, gzipped JSON `{ text, fileName, canvasId }` through
  `src/ui/import-upload.ts`'s helpers, `maxDuration` 300, `withTiming`, `reportSave` for the save indicator; the text
  cap 10 MB.
- **D-T7** The server reads and plans again with the names and stereotypes as they are inside the command; its plan
  wins (a name made meanwhile still gets `_IMP`); the answer carries the counts, renames, copies and the imported set's
  rectangle. No fingerprint refusal: nothing the person chose can be lost.
- **D-T8** One command `importModel`, one write set, one change group, one undo step «Import model onto {canvas}»;
  rights `model.edit` and `canvas.edit_items`; rows built with `newConcept`, `attributeType`, `sanitizeRich`,
  `newCanvasItem`, `newFrame`; key copies as `pasteAttribute` builds them.
- **D-T9** L4's copy name: the key's name; `{entity}_{key}` (entity in snake case) when taken in the entity; `_2`, `_3`
  after that; after the entity's keys, the entity's attributes renumbered in the same write.
- **D-T10** A relationship to itself: the copy's name is the **one end's role** (`from_role` when the from end is the
  one side, else `to_role`; the draft `role` is read as it), `{role}_{key}` for a composite key; without it, an error
  (L3). A 1:1 relationship: the from end is the one side (the prototype's rule).
- **D-T11** Layout in the domain on the server (§8): `cardHeightOf`, the canvas's items' bounds, `frameAround` /
  `arrangeIntoFrames`' block, the 8 px grid; the view by `showBounds` and `storeView` once the cards are drawn.
- **D-T12** The review: one fold per concept, open while the file has at most 50 entities, else shut; a fold's rows
  drawn only while open; counts in the header.
- **D-T13** A definition whose text lost characters in the conversion (other than markup) gets a warning naming it.
- **D-T14** Every answer while the dialog is open is drawn in it (§9); only success closes it and toasts.
- **D-T15** Samples and the 11 December example as test fixtures in `src/domain/ldm/samples/`, read only by tests (the
  ESLint rule of `src/domain/import/samples/` extended), the example committed unchanged with its SHA-256 in the test.
- **D-T16** The bench `scripts/bench-model-import.ts` (D-S13 (a)); the measuring spec `e2e/slice-29/S62-measure.spec.ts`
  (D-S13 (b), the demo account, `dev`'s preview, `MEASURE=1`).

## 17. Ideas (for `docs/ideas.md` at the closing, not built)

- Import the cube (`cube:`, v2, round L), sources and requirements from a model/v1 file.
- Make the missing own stereotypes of a model/v1 file's dictionary on import.
- The round trip: match by id or name and update (decision 1's "later").

## 18. Outside this slice

- **Toasts under modal dialogs** (§9): the source import's refusal (`import-wizard.tsx:158`) and `ExportDialog`'s Copy
  answer (`export-dialog.tsx:58-63`). A `fix/` branch of their own **after slice 62 is tagged** (Łukasz, 17 December
  2026), not in this slice.

## 19. Łukasz's answers to step 1 (17 December 2026)

- **D-S1 (b), refined:** the draft names are tolerated, **each kind with one warning in the review** (not one warning for
  all). The template, the instructions and the schema use model/v1's names only. The tolerated forms are **one table in
  the domain**, listed in `docs/formats/model-v1.md` as "accepted on import, never written".
- **D-S2: yes.** `infomapper: model/v1` and `infomapper: ldm/v1` are both accepted, checked on the `infomapper` key.
  **This replaces the PRD's L3 wording** «a first line other than `infomapper: ldm/v1`»: the error is now «the key
  `infomapper` is missing, or is neither `ldm/v1` nor `model/v1`».
- **D-S3 to D-S14:** as recommended: ids optional and resolving references only (D-S3); a model/v1 file's other
  sections ignored with one warning each (D-S4); calculated attributes imported as calculated (D-S5); an existing key on
  the many side stands for the copy (D-S6); names twice with ids get `_IMP` (D-S7); «Arrange into frames»' block
  (D-S8); no samples in the dialog (D-S9); a live canvas allowed, the entities get its label (D-S10); a key copy takes
  the original's definition and alias (D-S11); `nullable` absent is `false` for a primary key (D-S12); the bar of §11
  (D-S13); a 10 MB text cap (D-S14).
- **D-S15:** the new "What comes next" card is «Re-import a changed file: see what changed and decide».
- **The toasts under modals:** §18, after slice 62's tag.
- **Heap:** Claude applies the heap rule itself if part 24 goes above 1,700 MB in two full runs in a row.

## 20. Step 2: the domain (17 December 2026)

**What is built** (`src/domain/ldm/`, pure, no module named):

| File | What |
| --- | --- |
| `format.ts` | `ldm/v1`'s shapes from model/v1's (`LdmConcept`, `LdmEntity`, `LdmAttribute`, `LdmRelationship`, `LdmV1`): every `id` and `_id` optional, references by name, the head `infomapper` (`ldm/v1` or `model/v1`, D-S2) with an optional `dictionaries`; the writer's words for ids, references, definitions, types and cardinalities; `LDM_KEYS` (what the reader knows), `LDM_MAX_TEXT` (10 MB, D-S14) |
| `tolerated.ts` | the one table of draft forms (`TOLERATED_FORMS`, nine kinds), their one warning each (`toleratedWarning`), the readings of flags and cardinalities, `toleratedTable()` for `docs/formats/model-v1.md` |
| `read.ts` | `readLdm`: `parseDocument` (YAML 1.2, a key twice an error, aliases capped at 100) for YAML and JSON, every problem with line and column; the head, the other sections of a model/v1 file (D-S4), unknown keys once per path, types with their parameters, flags, cardinalities |
| `rich.ts` | `ldmRich`: micromark (raw inline HTML) then `sanitizeRich`; `lostText` for D-T13 |
| `plan.ts` | `planLdm(read, workspace)`: ids (D-S3), names and `_IMP` (L1, D-S7), concepts, stereotypes (a code, a model/v1 dictionary's name, a name), defaults (D-S12), copies in the file, calculations (D-S5), relationships with the one end's role (D-T10), key copies (L4, D-S6, D-S11, D-T9), L2's `conceptOrder`, the counts |
| `files.ts` | `ldmTemplate`, `ldmInstructions`, `ldmSchema`/`ldmSchemaText`, `ldmFileNames`, all from the shapes' descriptions and one example |
| `samples/` | the prototype's two samples and the 11 December example (unchanged, its SHA-256 in the test), read only by tests (the ESLint rule of `import/samples` extended to `ldm/samples`; `.gitattributes` keeps them as written) |

Also: `Stereotype` exported from `model-v1.ts` (no change to the schema it writes); micromark 4.0.3 moved to
`dependencies`; `docs/formats/model-v1.md` "Accepted on import, never written"; `docs/formats/ldm-v1.md` and
`ldm-v1.schema.json` (`npm run formats:build`).

**Tests:** `src/domain/ldm/*.test.ts` (the reader, the plan over the three samples and a generated file of 500
entities and 10,000 attributes, rich text, the three files) and `tests/ldm-import.test.ts` (the demo's, the example's
and Performance test's model/v1 exports, YAML and JSON, plan with no error and their logical counts; imported into
itself every name gets `_IMP`; the docs equal to the code).

**Calls made in step 2, for Łukasz's review:**

1. **Cardinalities stay required** (§4 row 18): the prototype's defaults (`1`, `0..*`) are not read. The file with
   mistakes therefore lists two cardinality errors per relationship, and its self-relationship still gets its role error
   (a relationship with unreadable cardinalities is checked for its ends and its role, so every error shows at once).
2. **An attribute name twice in an entity with ids on both** (a model/v1 export: the demo's `Product.Product_Name` and
   `product_name`, slice 20) is kept as `_IMP`, D-S7's rule, with a warning; without ids the second is skipped (L3).
3. **D-S6 and the many side's own key:** a hand-written attribute of the key's name stands for the copy, but the many
   side's own primary key only when it is part of a composite key (an identifying relationship). Otherwise a key named
   `id` on both sides would make the many side's own key a copy.
4. **D-S6 on a model/v1 export:** the demo's `Customer Address.country_code` (a key on purpose without a copy, slice 20's
   check demo) becomes a copy of `Country.country_code` on import. That is D-S6 as decided; the model check «copied keys
   without a relationship» no longer sees it in the imported model.
5. **Many to many and a one side without a key** are one warning each, listing the relationships (not one per
   relationship): 500 entities would give long lists.
6. **The tolerated warnings** come in the table's order, after the reading warnings (types, unknown keys).
7. **The template's example is English** in every documentation language (§10 proposed Polish and German examples):
   the template's first lines say which language to write in. A translated example is a later addition.
8. **micromark runs in the browser too:** the plan converts the definitions to give D-T13's warning in the review, so
   the dialog's chunk (loaded on demand) holds `yaml` (30 KB gzipped) and micromark (16 KB). D-T5's "server only" is
   replaced by "on demand in the browser, and on the server".

**Figures (reference, not the bar):** the 500-entity, 10,000-attribute file read and planned in about 0.6 s in Node
on the laptop (one run); Performance test's export in about 0.3 s, the demo's in about 0.1 s.

## 21. Step 3: the dialog, the write, the canvas (17 December 2026)

**Łukasz's review of step 2 (17 December 2026):** calls 1 to 7 of §20 accepted. Added: whenever D-S6 or L4 turns an
existing attribute into a key copy, the review says so by name, never silently; the same for D-S7's `_IMP` inside one
entity. Built: the plan's `KeyCopy.converted` and a warning for every converted attribute (also when its type stays),
the review's line «N attributes of the file become key copies: …», and `renames` with the kind `attribute`.

**What is built:**

| Part | Where |
| --- | --- |
| The write | `importModel` (`src/domain/commands/model-import.ts`): reads and plans the text again against the workspace inside the write (D-T7), writes concepts (`newConcept`'s colours), entities, attributes (copies as paste makes them, calculations with their `attribute_input` rows), relationships, the concept frames and the cards, one change group, one undo step «Import model onto {canvas}», `labelNothing` (as the source import, P9) |
| The layout | `ldmLayout` (`src/domain/ldm/layout.ts`): L2's order, «Arrange into frames»' block per concept (D-S8, `ARRANGE` now exported from `frames.ts`), 160 px right of the canvas's content and 40 px below its top, 96 px between frames; the content's bounds by the thumbnail's rule (`canvasThumbnail(...).bounds`: cards, frames, notes, requirement cards) |
| The light parts | `src/domain/ldm/words.ts`: `ldmWorkspaceOf`, `importModelToast` (AC-6), `importModelLabel`; the dialog imports only these and the format's constants statically |
| The route | `src/app/w/[workspaceId]/model-import/route.ts`: `GET ?file=template\|instructions\|schema&day=` (the files made for the workspace, `ldmFactsOf`), `POST` the gzipped upload through `src/ui/import-upload.ts`'s limits, `runModelImport` (`src/app/_lib/model-import.ts`), `withTiming` |
| The dialog | `src/app/_panels/model-import/model-import-dialog.tsx`: File (the template, Copy and the instructions as a file, the schema; the drop zone shared with the source wizard, `Drop`; paste; the errors with their lines; «What the file holds») and Review (counts, renames, key copies, converted keys, warnings, a fold per concept, open up to 50 entities, D-T12; relationships). The reader loads with `import("./plan-file")`. Every answer is in the dialog: Copy's (enabled once the instructions fetched on open are there, «Preparing…» before), a file's failure, a refusal on the review («Not imported. …», `role="alert"`); success closes it, then the toast with Undo and `ui.showRect` |
| The button | «Import model…» at the top of the Model tab (`button-import-model`), for `editable` (Owners, Admins, Modelers; not archived, not the example), hidden while searching, as «Import sources…» |
| The canvas | `CanvasHandle.showRect` (`showBounds` with a small padding, as `zoomToFrame`) |

**Specs** (`e2e/slice-62/`): S62-01 (the button by role, the steps, the three files' content, Copy's answer in the
dialog), S62-02 (the file with mistakes: every error with its line, nothing written; YAML and JSON give the same review),
S62-03 (the Bike rental sample's review, the import, its five key copies in the data, Undo removes all; a refusal stays
in the dialog), S62-04 (the frames in L2's order 160 px right of the content, 96 px apart, the cards in their frames,
every new frame's name in view, the toast with Undo). S62-05 is step 4's.

**A bug found by CI and fixed:** Copy answered «The browser did not allow copying here» when it was clicked before the
instructions (fetched when the dialog opens) had arrived; S62-01 failed three rounds of three on it. Copy now waits for
them (`1c44d64e`); the single-file check then passed three of three.

**Runs:**
- Single-file checks: [50044663934](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50044663934) (one
  round, the slice's specs: 5 of 6, the sixth a wrong expectation of the spec itself, fixed in `76123663`);
  [50045420040](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50045420040) (three rounds with S7A-01
  and S17-03: S62-01 failed in each on Copy's race, the rest passed);
  [50046374026](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50046374026) (S62-01, three rounds, on
  `1c44d64e`: 3 of 3).
- **The full run** [50046393821](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50046393821) on
  `1c44d64e`: **1,295 passed, 0 failed, 0 flaky, 17 skipped**, 18 minutes wall-clock (11:52 to 12:10 UTC), the tests 16
  minutes. Parts (minutes, heap peak in MB): 1: 14.7, 1,532; 2: 8.5, **1,709**; 3: 7.0, 1,113; 4: 6.1, 1,469; 5: 4.5,
  1,038; 6: 5.5, 1,361; 7: 7.2, 1,425; 8: 3.0, 968; 9: 6.2, 1,521; 10: 2.7, 1,197; 11: 6.8, 1,438; 12: 4.4, 1,248; 13:
  5.6, 1,373; 14: 3.9, 1,047; 15: 3.4, 1,086; 16: 4.2, 1,301; 17: 8.9, 1,436; 18: 2.6, 752; 19: 5.6, 1,541; 20: 5.4,
  1,459; 21: 2.2, 812; 22: 2.9, 1,053; 23: 7.6, 1,510; 24: 6.0, **1,801**.
- **The heap rule:** parts 24 (1,801 MB, with `e2e/slice-62`) and 2 (1,709 MB, nothing of slice 62 in it) are above
  1,700 MB for the first time in a row (slice 61's closing run: 1,554 and 1,577 MB). Neither passes 1,900 MB, so
  nothing is cut now; if the closing's full run has either above 1,700 MB again, it is cut on its own `chore/` branch
  (Łukasz's instruction, 17 December 2026).
- CI (`check`) and Schema (`migrations`, `smoke`) pass on `1c44d64e`.

**Calls made in step 3, for Łukasz's review:**
1. **The working context labels nothing an import writes** (`labelNothing`, as the source import's P9); a live canvas's
   own label is given by the live step as for any card placed on it (D-S10).
2. **The files' route is open to every member** (they hold nothing a member cannot read); the dialog and the import are
   Owners', Admins' and Modelers'.
3. **Copy is disabled until the instructions are fetched** (about a second after the dialog opens), its second line
   «Preparing…»: a click must write the clipboard in its own gesture (§9).
4. **The review's stereotype is its code** (`object`, `link`) on each entity, not the workspace's name: the review reads
   the plan only. A name would need the stereotype list in the dialog; small, for step 4 if wanted.

## 22. Step 4: help, portfolio, the bench, ui:check, the closing (17 December 2026)

**Łukasz's review of step 3 (17 December 2026):** calls 1 to 3 of §21 accepted; call 4 changed: the review shows the
workspace's stereotype name (Object, Link), not the code. Built: `Review`'s `stereotypeName` from the workspace's list
(`ldmWorkspaceOf`), checked by S62-03.

**What is built:**
- **Help (AC-7):** chapter C's guide «Import a model from a file» (`c_import_model`), last in the chapter, on the
  example's canvas Topic: Concepts (no selection; the example is read-only, so the walk shows the Model tab without the
  button and sends the reader to their own workspace and to the example's own export); the "?" by the dialog's title
  (`modelImport`, a prefix label «Import a model onto »); the dialog closes when the help page opens (as the export's).
  `docs/help/README.md`: 95 active topics. The help tests' counts and lists updated (95 topics, 33 guides, chapter C's
  list, the place's words, the term labels).
- **Portfolio:** InfoMapper's Today «Import a logical model from YAML or JSON, written from a template made for your
  workspace, by you or an AI agent»; «Import a model from YAML or JSON» left InfoMapper's Next; the "What comes next" card
  «Re-import a changed file» with «See what changed and decide.», status Idea (D-S15). `asOf` stays «17 December 2026».
  An earlier spec changes with it: S54-01's first card (and `portfolio.test.ts`'s list), which named the import's card.
- **The proxy:** the files' route is a fetched resource (`MODEL_IMPORT_PATH`, GET only): 401 without a session, never the
  sign-in page (AD-32's rule, as the model export's); the upload (POST) goes through as the source import's. S62-01
  checks the 401.
- **S62-05:** the "?" with «See example →» (the dialog closes, the guide opens), the guide last in chapter C, the
  portfolio's line and the Next without it, the example's Model tab without the button.
- **The bench** `scripts/bench-model-import.ts` (D-S13 (a)), on the laptop (Node 22, one sitting, median of 5):

  | File | Text | Gzipped | Entities | Attributes | Read | Plan | Read and plan | importModel (rows) | Bar |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | Demo's export (model/v1) | 55 KB | 12 KB | 6 | 37 | 51 ms | 6 ms | 32 ms | 36 ms (62) | – |
  | Performance test's export (model/v1) | 470 KB | 89 KB | 41 | 779 | 246 ms | 3 ms | 248 ms | 255 ms (943) | under 300 ms |
  | 500 entities, 10,000 attributes | 869 KB | 13 KB | 500 | 10,000 | 654 ms | 283 ms | 909 ms | 1,018 ms (12,250) | under 1,500 ms |

  Both bars met. The write's rows (12,250 at 500 entities) against slice 30's 0.2 ms a row with its event give about
  2.5 s holding the workspace's lock on Postgres; D-S13 (b) (Performance test's size from Import to the toast under 5 s
  on `dev`'s preview) is measured there after the merge, with the demo account, on a canvas of its own.
- **ui:check** (`--only dialog-model-import`, 1,280, 1,440 and 1,920 px, light and dark, alone; the dialog is not
  offered below 1,001 px of the source wizard's rule): the screens `dialog-model-import-file`, `-errors` and `-review`
  added to `scripts/ui-check.ts`. The first run found the two template cards' second line beside the title and cut
  (`buttonVariants` sets no display and no wrapping): fixed (`flex`, `whitespace-normal`). The four small targets are the
  inline text links («the instructions as a file», «the JSON Schema», «Paste the text instead», «Choose another»), each
  with WCAG 2.5.8's spacing (`spaced`), as the source wizard's. The run after the fix: 0 overlaps, 0 spills, 0 crowded,
  0 past the edge, 0 cut on all 18 screens (`.data/ui-check/s62b-20261217-1325/`, git-ignored); a renamed entity's line
  got a «·» after «was …».

**The D-T list** is quoted in full in `docs/decisions.md` under AD-50 (D-T1 to D-T18), for Łukasz's approval.

**Earlier specs changed in step 4 (beyond S54-01 named above):** the closing's first full run
([50054332941](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50054332941) on `e5bbfe16`: 1,286 passed,
11 failed) found the help's topic count in ten specs (S48-03, S50-01, S51-01, S52-01, S53-01, S55-01, S56-01, S57-01,
S58-01, S59-03: 95 buttons, now 96) and S48-01's registry list (the dialog's `modelImport`, shown by S62-05): the same
mechanical changes slice 61 made for its guide (`ab674328`), made in `8d24b045`. No behaviour of theirs changed.

**The heap rule (Łukasz's instruction):** part 24 was above 1,700 MB in two full runs in a row (1,801 MB in
50046393821, 1,719 MB in 50054332941; its heap grows most at `slice-58`, 667 → 1,186 and 699 → 1,328 MB at the folder's
first test). It was cut at `slice-58` on its own branch from `dev`, `chore/e2e-part-24-heap`
([LukaszWolski-DA/infomapper-app#183](https://github.com/LukaszWolski-DA/infomapper-app/pull/183): `e2e/parts.ts`, its
test, `scripts/e2e.ts`, CLAUDE.md; twenty-five parts), whose full run
([50057805177](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50057805177) on `b0d8f005`: 1,289 passed,
0 failed; part 24 1,162 MB, part 25 1,178 MB) and CI passed, and merged into `dev` (`153015a2`) under the rule's
standing permission. Part 2 (1,709 MB, then 1,669 MB, then 1,670 MB) was above 1,700 MB once only: not cut. `dev` was
merged into this branch (`767e5bdb`).

**Full runs on this branch in step 4:**
- [50057461232](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50057461232) on `8d24b045` (twenty-four
  parts, before `dev`'s cut): **1,297 passed, 0 failed, 0 flaky, 17 skipped**, 16 minutes (12:53 to 13:09 UTC). Parts
  (minutes, heap peak MB): 1: 12.3, 1,443; 2: 8.8, 1,670; 3: 4.4, 1,328; 4: 5.7, 1,457; 5: 3.7, 1,013; 6: 5.2, 1,443; 7:
  5.1, 1,546; 8: 2.5, 1,068; 9: 6.0, 1,496; 10: 2.7, 1,104; 11: 6.1, 1,470; 12: 3.9, 1,233; 13: 4.9, 1,381; 14: 4.3,
  1,197; 15: 3.3, 1,343; 16: 4.5, 1,638; 17: 7.6, 1,314; 18: 1.8, 766; 19: 5.6, 1,566; 20: 7.1, 1,316; 21: 2.3, 829; 22:
  2.5, 1,002; 23: 10.7, 1,572; 24: 7.2, 1,753 (the part the cut splits).
- **The closing full run** [50063007624](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/50063007624) on
  `8316f075` (with `dev`'s head `153015a2`, twenty-five parts): **1,297 passed, 0 failed, 0 flaky, 17 skipped**, 13
  minutes (13:23 to 13:36 UTC), the tests 11 minutes. Parts (minutes, heap peak MB): 1: 10.2, 1,444; 2: 11.1, 1,431; 3:
  4.6, 1,283; 4: 7.7, 1,144; 5: 3.5, 1,004; 6: 5.3, 1,485; 7: 6.2, 1,439; 8: 4.0, 878; 9: 6.1, 1,574; 10: 2.7, 1,049;
  11: 8.6, 1,238; 12: 6.1, 1,335; 13: 6.2, 1,209; 14: 4.1, 1,241; 15: 4.0, 1,358; 16: 5.8, 1,342; 17: 7.6, 1,305; 18:
  1.8, 890; 19: 8.2, 1,457; 20: 7.1, 1,535; 21: 2.7, 1,029; 22: 2.8, 961; 23: 8.0, 1,552; 24: 4.2, 1,475; 25: 5.2,
  1,264. **Every part under 1,700 MB.** CI (`check`) and Schema (`migrations`, `smoke`) pass on `8316f075`. A later
  commit of Markdown in `docs/` only keeps this run valid (`git diff --stat 8316f075..HEAD`).

## 23. The closing

**Decisions for Łukasz's approval** (quoted in full in `docs/decisions.md`): **D-107** (the model import), **AD-50**
(the format `ldm/v1` and its import as InfoMapper's domain) with **D-T1 to D-T18** as its note, and the notes of slice 62
under **D-55**, **D-63** and **D-79**. AD-49's slice 61 D-T15 (micromark a dev dependency only) is replaced by D-T5
(a runtime dependency, loaded on demand).

**Data model:** none; no migration, no local file format, no baseline flag, no table. `pg:migrate` is not needed.

**Manual review steps** (Łukasz, on `dev`'s preview after the merge, with an account of his own, in a workspace he
chooses, not KB unless he decides so):
1. On a new canvas of a test workspace, the Model tab: «Import model…» at the top. A Reviewer or Reader sees none.
2. «Download the template»: `ldm-{workspace}.yaml`, the workspace's stereotypes (codes and names), its language and
   naming conventions in its first lines, model/v1's names only. «Copy the instructions for AI»: «Instructions copied.»
   inside the dialog; the JSON Schema and the instructions as a file.
3. Give the instructions and a short description of a business to an AI agent; paste its answer («Paste the text
   instead», «Read it»), Next: the review's counts, renames, key copies, warnings, the concepts' folds.
4. «Import onto {canvas}»: the toast with Undo, the frames in one row to the right, the view on them. Undo: everything
   gone. Import again: the same.
5. **The example's own export:** on the example's workspace home, «Export model…», YAML, Download; import that file onto
   a canvas of the test workspace: 4 concepts, 10 entities, 60 attributes, 10 relationships; its copies kept
   («attributes of the file become key copies» only for keys that were written without a copy); warnings that its
   sources, mappings, requirements, projects and InfoCube's part are not imported. Names the test workspace already has
   get `_IMP`.
6. **The example of 11 December** (`ldm-example-order-product-invoice.yaml`, also in `src/domain/ldm/samples/`): one
   warning per older form (`model:`, `pk`, `String(20)`, capitalised types, `from_card`, `0..*`), 3 key copies
   (Order Line.order_id, Order Line.product_id, Invoice.order_id), 4 entities in 3 frames in L2's order: Product, Sales,
   Billing (Sales between the two it relates to). Names a test workspace already has (Product, Order Line in the demo) get
   `_IMP`.
7. A file with mistakes (any of the above with a concept removed, a cardinality `many`): every error with its line, Next
   disabled, nothing written.
8. The "?" by the dialog's title and «See example →»: the dialog closes, the guide «Import a model from a file» opens.
9. `/infolabs`: InfoMapper's Today has the import; "What comes next" starts with «Re-import a changed file».
10. D-S13 (b), measured on `dev`'s preview after the merge (the demo account, a canvas of its own, deleted afterwards):
    Performance test's export imported from the click to the toast under 5 s.

## 24. Łukasz's approval, the merge and the tag (17 December 2026)

- **Approved** by Łukasz on 17 December 2026 at 14:38: **D-107**, **AD-50**, **D-T1 to D-T18** (D-T5 replacing slice 61's
  D-T15) and the notes of slice 62 under **D-55**, **D-63** and **D-79**, as written in `docs/decisions.md`.
- **The merge:** PR [#182](https://github.com/LukaszWolski-DA/infomapper-app/pull/182) merged into `dev` as
  `09618bfef472af181ab426acac65df027ff7afbd` (a merge commit), on CI and Schema green on its last commit `edd3d434` and
  the closing full run 50063007624 on `8316f075` (`git diff --stat 8316f075..edd3d434`: this document only).
- **Łukasz's check on `dev`** (17 December 2026): fine. **D-S13 (b)**, Performance test's export imported from the
  click to the toast on `dev`'s preview, checked by hand: **under 5 s**.
- **The tag:** annotated `slice-62` on `09618bfef472af181ab426acac65df027ff7afbd`.
