# Fix: Help 1's content – acceptance (step 1: reconnaissance)

Branch `fix/help-1-content`, from `dev` at `1a5677e` (contains slice 49's merge `3e44d6a`; the tag `slice-49` exists).
PRD `docs/prd/fix-help-1-content.md` and the accepted texts `docs/prd/help-1-topics-v2.md`, both copied from Łukasz's
Downloads folder on 10 December 2026 and checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `fix-help-1-content.md` | identical | `014b556be22f01354f211d0c88dbc916348a7f78a9ca96e23f933b725362e834` |
| `help-1-topics-v2.md` | identical | `b6aa12aababf3390d037684e00d84d8ab0e335dbea8f5d4e58880ca20caf6eab` |

No application code in this step. Screens were read on the demo (`npm run demo`, port 3001, the demo account) and on the
help's example only; KB was not opened.

## 0. Findings that block or change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| B1 | **D2 Transformation and M5 Four-eyes approval have no text in the repository.** Both say "As accepted in the sample `claude/help-sample-topics.html`" and list only the changes; the PRD says the sample "is not needed as a file". It is not in the repository nor in Downloads (only `slice-48-help-1.md` and the two files are there). Without it, those two topics cannot be written "word for word". The PRD's `claude/help-1-criteria.md` (AC-1 to AC-6) is not in the repository either; `slice-48-acceptance.md` holds them. | Łukasz hands over `help-sample-topics.html` before step 3 (checked by `cmp` and SHA-256 like the others), or pastes the two topics' accepted texts. |
| B2 | **A6 and D1 share a place:** both open *Topic: Direct copy* with CUSTOMER.EMAIL → Customer.email selected. FH-02 allows a shared place only where the file says so; it names Transformation and Four-eyes, not A6. | A6 opens *Topic: Direct copy* with **nothing selected** (the canvas's own place; its walk-through then starts "Click the line from CUSTOMER.EMAIL"), or Customer.email's row. Decision Q-B3. |
| B3 | **M6 opens "the overview with the source table CUSTOMER selected", but the overview has no source table cards** (`EXAMPLE_CANVAS_LAYOUT.overview`, `src/data/example/seed.ts`: entities and BR-3 only). CUSTOMER stands on *Topic: Direct copy*; RENTAL and CODE (M6's steps 3 and 4) on *Topic: Transformation*. | Either M6 opens *Topic: Direct copy* with CUSTOMER selected and step 3 says "Open Topic: Transformation and select RENTAL", or the seed puts the six source tables on the overview too (changes A3's "the overview" picture and the figure of every topic that shows the overview: none today, since guides have no figure). Recommended: the first. Decision Q-B4. |
| B4 | **The example's catalog cannot be read today**: the router sends `catalog.readable` and `catalog.read` to the adapter only (`src/data/example/router.ts`, `ROUTES.catalog`), on purpose (H5.1: the example is on nobody's list). Q5 proposes the smallest change; it touches the router (shared infrastructure: a full run in its step). | Q5. |
| B5 | **A baseline's content has no place in the example's store**: `exampleStore` gives `localReads` a `readContent` that answers `null` (`src/data/example/store.ts`), so a seeded baseline would read as gone, and a document from it says "This document points to a baseline that no longer exists." | Q4: the content built from the seed and committed beside it. |

## 1. Q1 – The record's new fields and their rendering

Today (`src/domain/help/topics.ts:36`): `short`, `problem`, `how[]`, `example` (one paragraph), `mistakes?[]` (terms only),
`open: { canvas, select? }`. The page (`src/app/_components/help-page.tsx`) draws lead, problem, how (ordered list),
In the example (paragraph + a term's figure), the Open button with its words, then Common mistakes.

**Proposed shape** (plain text everywhere; rendered escaped as today; no HTML in the record):

```ts
interface HelpTopic {
  id; chapter; kind; title; cube?;
  short: string;                         // Lead (also the "?" popover's text, as today)
  problem: string;                       // Why it matters / The problem / What it is for (heading by kind, as today)
  callout: { label: string; text: string };   // "Rule of thumb." | "When to switch it on." | "When to use it." | "When to make one."
  how: readonly string[];                // steps; a step may hold sub-items: string | { text: string; items: readonly string[] }
  walk: readonly { do: string; see: string }[];   // In the example, numbered ("do this" → "you see this")
  rules?: readonly { when: string; what: string }[];   // terms and modules only (the test enforces it by kind)
  notes: readonly { title: string; text: string }[];   // Common mistakes (term, module) / Good to know (guide)
  related: readonly ({ topic: string } | { soon: string })[];   // an active topic's id, or a title in HELP_SOON
  open: HelpOpen;                        // Q3
}
```

- **Marks for labels, messages and code** inside the strings: the file's conventions become three inline marks the page
  renders as spans, never HTML: `` `label` `` (a UI label: medium weight), `"…"` as a message (italic, the app's quotes),
  and `{code}`… Proposal: one tiny pure parser in `src/domain/help/inline.ts` with three tokens, `` `…` `` for a label,
  `«…»` for a message, `⟦…⟧` for code/formulas (rules, SQL), so a literal backtick or quote in a rule (e.g. `'E-bike'`)
  never breaks a text. The page maps tokens to `<span>`s; tested on every topic (balanced tokens, no empty token).
- **`how` with sub-items:** G1, G3 and M2 list choices under a step (the fact types, the histories): an optional nested
  list, as above.
- **Bold lead-ins** ("**A role is per workspace.** You can be…", "**Calculated and mapped.** Two ways…"): the `title` of a
  note; the walk-through's bold "Open the example on this topic." is the `do`.
- **Related topics:** the file gives no one-line reason for most (PRD 2 asks for one): see Q2's table B; until Łukasz
  writes them, the cards show the title only. A greyed one shows its help slice from `HELP_SOON`, never typed in the
  record (so a moved topic cannot disagree).
- **Rendering** (the sample's look, from the PRD's description; the sample itself is B1): the lead at 15.5 px, the
  callout a tinted box with its label in bold, steps an ordered list, the walk-through a numbered list whose `see` line
  starts with "→" in `ink-2`, the rules a two-column table (`When` | `What the app does`, the shared `data-table` look),
  the notes a list with bold titles, related topics as small cards (title, reason, greyed with "Comes with Help n" when
  not active; a click opens an active topic). D-102's 12 px floor holds (the help page is measured by `ui:check` in step 5).
- **Order on the page** (PRD 2): lead, problem with callout, how, In the example (figure for a term, as today, before the
  walk-through), Open in example with its words, rules (term, module), notes, related.
- **Headings:** A1's "How to find your way" is the only guide whose steps' heading differs from "How to use it". Either
  an optional `howTitle` or A1 renamed to the kind's heading. Decision Q-B7 (recommended: the kind's heading, one rule).
- `example: string` goes (replaced by `walk`); the "?" popover keeps reading `short`.

## 2. Q2 – The 20 `[CC: check]` marks, against the app

Read at `1a5677e`. "Change" = what the topic must say instead (the app wins; listed for Łukasz).

| # | Topic, place in the file | Accepted text | The app's real text / behaviour (file:line) | Change |
| --- | --- | --- | --- | --- |
| 1 | A1 walk 2 (l. 61) | *"You are a Reader here: read-only."* | *"You are a reader here: read-only."* – the banner writes the stored role in lower case (`src/app/w/[workspaceId]/page.tsx:173-176`, `shell.role`); seen on the example's home | lower-case "reader" (or a code fix outside this fix to show the role's label; not proposed) |
| 2 | A4 Good to know (l. 192) | search finds "a definition or a source column's name" | The search matches the entity's or table's **name, alias, its attributes' or columns' names and their aliases**; never a definition (`src/app/_panels/tree-data.ts:312-329`, `show`) | "Search finds fields too: an attribute's or a column's name, and aliases, not only object names." |
| 3 | A5 walk 2 (l. 220) | *Dimensions without an unknown member*: Dim Date, used by Fact Rental | Details panel, nothing selected, *Topic: Role-playing dimensions*: `Model checks 1`, "For the cards on this canvas. Click one to select it.", the line **Dim Date · no unknown member** (`CHECK_TEXTS` short, `src/modules/infocube/domain/checks.ts:54-58`); the group title *Dimensions without an unknown member* and "used by Fact Rental" are the project home's line (`usedBy`) | walk 2: → "One check, on purpose: Dim Date, *no unknown member*."; step 5 keeps the group's title |
| 4 | A6 walk 3 (l. 259) | *"You can only read this workspace."* | Nothing is refused in the UI: as the example's Reader the mapping panel's `How the value is carried` and `Status` segments are **disabled** (seen: every button `disabled`); a write that reached the server would get *"As a reader you cannot change the status of a mapping."* (`src/domain/permissions.ts:134`, `ACTION_TEXT`; D-100 answer 3) | "Try to change the status. → The buttons are greyed: you are the example's Reader." |
| 5 | C1 rules (l. 313) | An input is deleted: "it leaves the calculation; the line names what is still missing" | Deleting an input attribute deletes its `attribute_input` row in the same step (`deleteAttribute`, slice 18); the line is recomputed: *"Not yet: … is not mapped."* for remaining gaps, *"Every input is mapped."*, or with no input left *"Choose the attributes it is calculated from."* (`src/app/_panels/calculation-section.tsx:191-199`) | add the empty case's message |
| 6 | C1 rules (l. 314) | "InfoDocumenter prints the rule with the attribute" | The data dictionary has a column **Calculation** (the rule, monospace; `builders.ts:120-121`, label `labels.ts:48`) and, when the attribute is not mapped, "= start_time, end_time" in *Mapped from* (`builders.ts:77-81`). The column is off in both presets that hold a dictionary (`presets.ts`: the business dictionary's columns are attribute, alias, type, PII, definition) | "The data dictionary's column `Calculation` prints the rule (turn it on in the section's options)." |
| 7 | C2 how 2 (l. 339) | `Copy` in the key's row menu, `Paste attribute "…"` in the card menu; a PK's copy flagged `Foreign key` | Row menu `Copy` (`canvas-host.tsx:764`), toast *"Copied “{name}”. Paste it with “Paste attribute” in an entity card's menu."*; header menu **Paste attribute “{name}”** with curly quotes (`canvas-host.tsx:455`); a copy of a primary key gets `is_foreign_key = true` (`src/domain/commands/attribute.ts:307`) | quotes: `Paste attribute “…”` |
| 8 | D3 rules (l. 470) | second input → "must become a Transformation" | Adding a second input to a direct copy **makes it a transformation at once**, toast *"It reads {attribute} too, so it is a transformation now. Describe the rule."* (`src/modules/infocube/domain/mappings.ts:67`); choosing Direct copy with two inputs is refused: *"A direct copy reads one attribute. Remove the others first."* (`:56`) | both texts in the row |
| 9 | D3 rules (l. 471) | renamed or deleted input: *"Re-pointed to …"* or loses it; impact lists the dimension | *"Re-pointed to …"* is the toast of changing a mapping's **Target attribute** (`mappings.ts:68`), not of an input. A rename changes nothing in the mapping (it reads by id; every list shows the new name). Deleting a logical attribute that is an input **deletes the whole dimensional mapping** in the same step (`goesWhole`, Q-5 of slice 15c); its delete asks a second click naming "1 dimensional mapping" and "{entity} loses its feed from the logical model" (`mappings.ts:961-995`) | "An input is renamed: the mapping shows the new name. An input is deleted: the mapping goes with it; the delete says so first and names the dimension that loses its feed." |
| 10 | G1 rules (l. 528) | InfoCube's section prints type and grain | Yes: *Dimensional model*, each fact's table *Fact type* · *Grain* (`document-section.ts:189-190`); the section is in the ETL preset only (`presets: ["s2t"]`) | "InfoDocumenter's `Dimensional model` section prints each fact's type and grain." |
| 11 | G2 rules (l. 571) | measures and additivity printed | Yes: heading *Measures*, columns attribute, additivity, note (`document-section.ts:216-218`) | name the section as in #10 |
| 12 | G3 rules (l. 617) | each dimension's history printed | Yes: a table *History* per dimension (`historyLabel`, `document-section.ts:225`), when the option "Dimensions: history and attributes" is on (default) | as #10 |
| 13 | G4 rules (l. 654) | two relationships: "each needs its role to tell its key apart" | Fact's hint *"{Dim Station} is related 2 times. Name each role."*, and *"{dimension} plays {role} twice."* for a repeated role (`src/modules/infocube/domain/keys.ts:238-242`) | the two hint texts |
| 14 | G5 how 2 (l. 678) | values per attribute; "an empty field takes the default shown" | The section's text: *"A row for fact rows whose key is empty or has no match, so they are not lost (Kimball's −1 row; in Data Vault, usually from the ghost record). Its values; an empty field takes the default shown."* (`unknown-member.ts:53-54`); a value that does not fit is marked, e.g. *"“x” is not an Integer"* | none (confirmed) |
| 15 | M1 how 3 (l. 729) | `Create dimension from this…` | Confirmed: an entity card header's menu, logical entities only (`canvas-host.tsx:482`, `mappings.ts:659`); the Cube tab's creates are `+ Fact`/`+ Dimension` (to be read in step 3) | none |
| 16 | M1 rules (l. 749) | InfoCube off: "The Cube tab goes; facts and dimensions stay" | **InfoCube can be turned off only while the workspace has no facts or dimensions** (Settings' box: *"It can be turned off only while the workspace has no facts or dimensions."*, `infocube-box.tsx:19`; C-7 as changed); after it *"InfoCube is off."* | "InfoCube is turned off | Only while there are no facts or dimensions; the box says so." |
| 17 | M2 rules (l. 796) | InfoDocumenter off: tab hidden, documents stay | Confirmed: the tab shows only while `workspace.infodoc` (`src/compose/home.tsx:22`); the box says *"InfoDocumenter is off. Its {n} documents are kept for when it is on again."* (`settings-box.tsx:19`) | quote the box's text |
| 18 | M3 rules (l. 841) | a missing name: refused | *"Give the baseline a name."* (`src/domain/baseline/names.ts:10`) | the message |
| 19 | M6 how 2 (l. 922) | "Classify source columns in Sources" | Classifications are toggles in a **source column's panel** and a **source table's panel**, section *Classifications* (`source-panels.tsx:143, 341`); the list is the workspace home's `Metadata conventions` tab | "Select a source column; in its panel's `Classifications` press `Business key`, `Link key`, …" |
| 20 | M6 walk 4 (l. 934) | CODE: "no hub suggested" | CODE's reading: **Satellite with 1 descriptive column** (LABEL; CATEGORY and CODE are primary key, left out) and the footer; no hub (`data-vault-reading.ts:38-72`) | "→ No business key, so no hub: only a satellite with 1 descriptive column." |

Also found while reading the marks' neighbours (no mark, but the app says otherwise; changed in step 3 with the reason
unless Łukasz says no):

- **M6 walk 2–3:** CUSTOMER's reading is exactly *Hub on CUST_NO* and *Satellite with 5 descriptive columns; 4 with
  personal data: consider a separate satellite for FIRST_NAME, LAST_NAME, EMAIL, PHONE* (CREATED_AT is Technical,
  REFERRED_BY and CREATED_BY are Not needed). RENTAL: *Hub on RENTAL_NO*, *Link to CUSTOMER via CUST_ID (foreign key; not
  marked Link key)* and the same to STATION via START_STATION_ID only – END_STATION_ID has no declared key in the seed,
  BIKE_SERIAL is no foreign key – then *Satellite with 6 descriptive columns*.
- **M2 walk 2 and 4:** the preset *Data dictionary for the business* holds Text, Model overview, Conventions, Diagrams
  (keys only), Data dictionary (attribute, alias, type, PII, definition), Requirements, Data quality rules, Classification
  register; no keys column, no "where they are mapped from" (`presets.ts:53-70`).
- **M3 walk 2:** "Two changes" are three lines of the comparison (Q4): an attribute added, a mapping added, a mapping
  changed.
- **A1 walk 1:** the home's line is *"Client: Example. The help's example: one bike rental model, the same for everyone and
  read-only. It grows with the app."*; **walk 5** cannot be done in the example's window (its path has no menus,
  `top-bar.tsx:88-90`): it belongs to the person's own window.
- **A1 how 3:** `New workspace` is in the workspace menu with the language EN · PL · DE (D-102), to be read in step 3.
- **A4 walk 4:** by D-103 (a new selection after going back drops the forward steps) the history after steps 1–4 is
  Customer.email, Customer: **one** `‹` returns to Customer.email, not two. To be clicked through in step 3.
- **A3 how 5:** with nothing selected the panel shows *Mapping coverage*, *Model checks*, *Notes on this canvas* and
  *Frames on this canvas* (seen); *Needs attention* appears only when something needs it (to confirm in step 3).
- **D1 walk 2:** the type check line of the example reads e.g. *"varchar(20) fits string."* (seen on PHONE); the rules
  table's samples are taken from the app's own words in step 3.
- **G1 how 1:** the stored names are *Transaction*, *Periodic snapshot*, *Accumulating snapshot*
  (`FACT_TYPE_NAMES`); the segment's labels are read in step 3 (D-102's short segment labels).

**Table B – related topics still to come** (the file's names against `HELP_SOON`; a greyed card must name a real one):

| File says | Nearest in `HELP_SOON` | Slice there |
| --- | --- | --- |
| People and roles (Help 4) | K "Roles" | **Help 5** |
| Metadata conventions (Help 2) | C "Metadata conventions" | Help 2 |
| Canvases and frames (Help 4) | F "Frames" | Help 4 |
| Entities and attributes (Help 2) | C "Entities and stereotypes" / "Attributes and data types" | Help 2 |
| Sources and their import (Help 2) | B "Importing sources" | Help 2 |
| Lineage (Help 2) | J "Dependencies and lineage" | **Help 5** |
| Model checks in full (Help 4) | – none | – |
| Requirement coverage (Help 2) | E "Coverage and its reasons" | **Help 4** |
| Relationships (Help 2) | C "Relationships and cardinality" | Help 2 |
| Personal data (Help 2) | – none (B "Classifications" is nearest) | Help 2 |
| Statuses (Help 2) | D "Statuses" | Help 2 |
| Lookups (Help 3) | G "Lookups" | Help 3 |
| Fact types in full (Help 3) | G "Periodic snapshot fact", "Accumulating snapshot fact" | Help 3 |
| Aggregates (Help 3) | G "Aggregate fact" | Help 3 |
| Snapshots (Help 3) | G "Periodic snapshot fact" | Help 3 |
| The bus matrix (Help 3) | G "The bus matrix" | Help 3 |
| Documents in full (Help 4) | H "Documents and presets" | Help 4 |
| Baselines in full (Help 4) | I "Creating a baseline" / "Compare with now" | Help 4 |
| InfoCatalog in full (Help 5) | J "The catalog entry" | Help 5 |
| A Data Vault 2.0 reading in full (Help 5) | L "Business keys and hubs from the logical model" | Help 5 |

Proposal: each card names the `HELP_SOON` title in the right column and takes its slice from there (Q-B6).

## 3. Q3 – The new place kinds and the source table's arrival

`helpPlace` (`src/data/example/places.ts:54`) builds a canvas path, the arrival query and the words. Proposed
`open` as a union, every key checked against the committed seed (a missing key throws, as today):

| Kind | Record | Address | Words (today's pattern) |
| --- | --- | --- | --- |
| canvas, object selected (today) | `{ canvas, select }` | `/w/{ws}/p/{p}/c/{c}?map=…` etc. | "on the canvas {name}, with {object} selected" |
| canvas, nothing selected | `{ canvas }` | `/w/{ws}/p/{p}/c/{c}` | "on the canvas {name}" ("on its overview" for the overview) – exists today |
| source table selected | `{ canvas, select: { t: "table", key } }` | `?card=source:{tableId}` – **exists** (`arrivalShowOf`, `page.tsx:418-422`; slice 47's show function selects and centres) | "…, with the table {NAME} selected" |
| workspace home on a tab | `{ home: "overview" \| "documentation" \| "baselines" }` | `/w/{ws}` or `/w/{ws}?tab=documentation` / `?tab=baselines` (`chosenHomeTab`) | "on its workspace home", "on its Documentation tab", "on its Baselines tab" |
| project home | `{ project }` | `/w/{ws}/p/{p}` | "on the project home of {name}" |
| the example's catalog, an item open | `{ catalog: { kind, key } }` | `/catalog?org={exampleOrg}&item={kind}:{ws}:{id}` (Q5) | "in its catalog, with {name} open" |

- The source table's arrival needs **no new parameter**: `?card=source:` already arrives (also used by InfoCatalog's
  "Open in InfoMapper").
- A workspace home or a project home in the example window: the shell already handles the example's home (seen: plain
  names, the reader's banner). The help page's `open` in the example window does `location.replace(place.href)`: works for
  every kind.
- **FH-02:** every place unique except those the file shares (B2).

The 22 places as the file gives them (with B2 and B3 applied as recommended):

| Topic | Place |
| --- | --- |
| A1 | workspace home, Overview |
| A2 | project home *Learn: A Getting started* |
| A3 | overview, Rental selected (`entity`) |
| A4 | overview, Customer.email selected (`attr`) |
| A5 | *Topic: Role-playing dimensions*, nothing selected |
| A6 | *Topic: Direct copy*, nothing selected (B2) |
| C1, C2, D1, D2, D3, G1–G5 | as today |
| M1 | project home *Learn: G InfoCube* |
| M2 | workspace home, Documentation |
| M3 | workspace home, Baselines |
| M4 | the example's catalog, Customer open |
| M5 | *Topic: Direct copy*, CUSTOMER.PHONE → Customer.phone (`map`) |
| M6 | *Topic: Direct copy*, CUSTOMER selected (B3) |

## 4. Q4 – The baseline and its two later changes

**How:** the seed builder builds the model **as at the sign-off**, takes the baseline's content from it with the app's
own pure function, then applies the two changes, so the content and the live rows can never disagree:

1. `addExampleModel` + `addExampleStar` build the rows as today, but with the "before" state of the two objects:
   Customer.phone **absent** (its attribute and its mapping with its input not yet added) and RENTAL.STATUS_CD →
   Rental.status **approved** by Sam (10:00, 8 December) with the older rule.
2. `baselineContentOf(workspaceSnapshotOf(rows), BASELINE_MODULE_TABLES)` (`src/domain/baseline/content.ts:90`) gives the
   content; the `baseline` row (`Stage 1 sign-off`, note e.g. *"Signed off with Operations on 8 December 2026."*,
   `created_by` Alex – a Modeler may take one – at `2026-12-08T12:00Z`).
3. The two changes, written by Alex on `2026-12-09T09:00Z`: Customer.phone (attribute, PII, `created_*` then) with its
   mapping from CUSTOMER.PHONE **In review**; Rental.status's rule rewritten (the current rule with the category filter),
   so by `afterContentChange` (`mapping-rules.ts:17-19`) it goes back to review: `status: review`, `approved_by`,
   `approved_at` cleared, `version` 3, `updated_by` Alex.
4. **The content is committed** as `src/data/example/example-baselines.json` (`{ [baselineId]: content }`), written by
   `npm run example:build` with `example-db.json` and checked by the same test; `exampleStore` reads it in `readContent`
   (today `async () => null`). No change to the local adapter's or Postgres's baseline storage.

- **Change history:** none seeded (`change_event` stays empty, as today; the example's undo history is empty by design).
  A comparison reads contents only (`compareBaselines`), the panels read the rows; the four-eyes rule's
  `lastContentEditor` matters only for writes, which the example refuses. Risk: none known; listed for Łukasz.
- **What Compare shows** (Now vs *Stage 1 sign-off*): an attribute added (Customer.phone), a mapping added
  (CUSTOMER.PHONE → Customer.phone, In review), a mapping changed (RENTAL.STATUS_CD → Rental.status: rule, status Approved →
  In review, approved by). M3's walk 2 says "two changes": three lines of the comparison (§2).
- **The older rule** must be one the story explains; proposal *"The LABEL from CODE where CODE = STATUS_CD"* (it forgot
  the category: exactly D2's "Common mistake" about a generic code table). Decision Q-B1.
- Today's two deliberate gaps keep their names in `example-seed.test.ts` (G2, G3); the test's "exactly the deliberate
  gaps" stays true. `Baselines (1)` on the home.

## 5. Q5 – The example's catalog in the example window

Today InfoCatalog reads one organization's licensed catalog through `catalog.readable(user, unlocked)` and
`catalog.read(user, unlocked, { organizationId, workspaceId })` (`src/data/ports.ts:178-186`), checked inside the
adapter by `catalogReadable` (licence, unlocked, member, never a guest; `src/domain/permissions.ts:275`). The example's
organization has no `infocatalog` licence and nobody is its member; the router sends both reads to the adapter (B4).

**Proposal (smallest, no migration):**

1. **Seed:** the example organization gets the `infocatalog` licence row and the workspace `catalog_shown: true` (as
   InfoCube's licence is seeded today); `catalog_entry` rows for Customer, Rental and Station (description, two examples,
   tags, owner Alex Modeller, steward Sam Reviewer – or "Operations team" as the topic's old text said; Q-B2), written by
   Alex. Customer is personal data in part (email, phone): the entity itself is not, so its examples show.
2. **Router:** `catalog.read` gets a rule on its **scope** (third argument): the example's organization goes to the
   example's store; `catalog.readable` and the two suggestion reads stay the adapter's, so the example is on nobody's
   catalog list and in no organization switcher (H5.1 holds).
3. **The example's store:** its `catalog.read` answers the example's organization for **every signed-in person**,
   `writable: false`, `editor: false`, `hasRole: true` (the Reader), so no `Edit catalog entry`, no `Set owner and
   steward`, no "Catalog editors" button; any write is refused anyway (`apply`).
4. **Composition:** one helper `catalogOrganizationFor(user, unlocked, orgId)` in `src/compose/catalog.ts` replaces the
   five `(await store.catalog.readable(…)).find((o) => o.id === org)` (lines 697, 773 and the page's read in
   `catalog-pages.tsx:39`, the export route's): for the example's id it answers the example's organization, else the
   adapter's as today. The catalog page then works for `/catalog?org={exampleOrg}` with the drawer, lineage, impact, the
   table and the exports.
5. **In the window:** "Open in example" opens `/catalog?org={exampleOrg}&item=entity:{ws}:{customerId}` in the example's
   named window; the catalog's `Open in InfoMapper` stays in that window. The catalog page has no example mark today
   (it is outside `AppShell`): the platform bar gets the same mark *"Example · the same for everyone · read-only"* when the
   organization is the example's.

Risks: `tests/example-store.test.ts` ("the catalog … adapter's alone") changes to "listed by the adapter alone, read
from the example"; the slice 39–45 specs that count organizations or items must not see the example (they do not ask
for its `org`); the landing zone `/` is unaffected (`opensCatalog` reads the person's own organizations). **Cost:** the
largest single item of the fix (router, store, compose, page mark, tests). Shared infrastructure (the router in front
of both adapters): a full run in its step.

## 6. Q6 – InfoDocumenter's document in the example

- **Seed:** `infodoc` licence for the example organization and `workspace.infodoc: true`; one `document_definition` made by
  the module's own pure command (`createDocument`, `src/modules/infodocumenter/domain/commands.ts:121`) from the preset
  `dictionary`, author Alex, **shared**, then its Model state set to the baseline (the slice 36 command), at fixed times
  after the baseline. Making it with the commands keeps the recipe's shape (`upgradeDocument`, the figures' entries,
  `checksVersion`) the app's own.
- **Reading it:** `documentModel` reads the baseline's content through `store.baselines.content` – which needs Q4's
  `readContent`. The document page (`/w/{ws}/d/{id}/view`) and the editor read only.
- **Risks:** (a) `createRefusal` lets **every member** make a document (`rights.ts`, "any role"), so the example's Reader
  sees `New document` and the editor's controls; every save is refused by the example's store (*"As a reader you cannot
  edit the model."*), but the person may lose typed work to a refusal. Proposal: the Documentation tab and the editor read
  "read-only" in the example (the buttons hidden or disabled when the workspace is the example), one small rule in the
  module's app part through the shell's `example` flag. (b) The editor writes its own panels' cookie
  `im-doc-panels.{user}`; AD-46 says the example window never writes the canvas's side panels' cookie: the same guard for
  the editor. (c) The preset holds Diagrams: figures of the example's canvases are drawn from the baseline's content
  (D-88: label canvases not drawn; the example has none).
- M2's walk-through must describe the preset's real sections (§2).

## 7. Q7 – The help test's extension

- **Places** (`tests/help-topics.test.ts`): every topic's place exists in the seed (canvas, object on its canvas,
  project, tab, catalog item with its entry); **no two topics share a place** except the pairs the file names (FH-02);
  the words follow the kind's pattern.
- **Labels in topics** (new, `tests/help-labels-in-topics.test.ts`): every `` `label` `` token of every topic is a string
  that appears in `src/` as a JSX text or a string literal (read with the existing AST reader, `tests/lib/help-labels.ts`,
  extended to collect literals), with a short allow-list for labels built at run time (`Baselines (n)`, `People (n)`,
  `Paste attribute “…”`, `Role of {entity}`) matched by pattern. Messages (`«…»`) checked the same way where they are
  literals; templates by pattern. Not checked: walk-through results that are model data (names, rules): the seed test
  covers those by key.
- **Content:** each active topic has callout, how, walk, notes, related; terms and modules have rules, guides none;
  related ids exist (active) or are titles of `HELP_SOON`.
- **The seed** (`tests/example-seed.test.ts`): Business key flags, Data Vault 2.0 mode on, InfoDocumenter and InfoCatalog
  licences and switches, the baseline and its content equal to the builder's, the document, the three entries; the gaps
  test unchanged.
- **e2e:** `e2e/slice-48/S48-04-place.spec.ts` follows the new places (one per kind); FH-03 and FH-04 get one spec each
  in `e2e/slice-48/` (the example's additions read-only; two walk-throughs clicked through), named `FH-03`, `FH-04`.

## 8. Q8 – Risks, the split, the path, the full run's parts

**Path: confirmed full, without a migration.** No table, column or stored shape changes: the seed's rows use existing
tables; the baseline's content is a committed file read by the example's own store; no Postgres change (the example is
never in the database). Shared infrastructure is touched (the router in front of both adapters, the example's store):
full runs in steps 2 and 4 as the PRD plans.

**Risks:** B1 (missing texts); the catalog's reading in the example (Q5, the biggest); the Reader seeing document
controls (Q6 a); the help page's new layout under D-102's 12 px floor and `ui:check`; every e2e spec that reads the
example's home (`27 of 29 mappings approved` stays: the two changed mappings exist and are In review today too;
`Baselines (0)` becomes `(1)`, the Documentation tab and Data Vault mode's chip appear); `example-gaps.ts` with BK flags (the "Is
customer_number a business key too?" hint disappears for four attributes – see Q-B5).

**Split (corrected):**

| Step | What | Full run |
| --- | --- | --- |
| 1 | this reconnaissance | – |
| 2a | the example's additions without the catalog: BK flags, Data Vault 2.0 mode, the baseline with its content file and the two changes, InfoDocumenter on with the document, the store's `readContent`, the example's document controls read-only (Q6 a, b); the seed tests | yes (example store) |
| 2b | the example's catalog (Q5): licence, switch, entries, router rule, store, compose helper, the catalog page's mark; tests | yes (router) |
| 3 | the record, the page's rendering and the 22 texts (with B1's two topics and the changes of §2) | no (help page only; its specs) |
| 4 | the places (Q3), the help test's extension (Q7), S48-04 and FH specs | yes |
| 5 | closing as the PRD says | yes |

**The full run's parts:** the fix's specs stay in `e2e/slice-48/` (the last part, from `slice-47`); its peak in slice 49's
runs is to be read from the newest full run in step 2, by the heap rules.

## 9. Changes to the accepted texts (summary, all from §2 and §0)

1. A1: "reader" lower case; walk 1 the home's real line; walk 5 moved to the person's own window.
2. A4: what the search matches; walk 4 "one ‹" (to be clicked through).
3. A5: the panel's check line *Dim Date · no unknown member*.
4. A6: the status buttons are greyed (no refusal); its place (B2).
5. C1: the empty-inputs message; the dictionary's `Calculation` column.
6. C2: `Paste attribute “…”` with curly quotes.
7. D3: the two dimensional messages; renamed or deleted input (the mapping goes with a deleted input).
8. G1–G3: the section is `Dimensional model`.
9. G4: the two hints' texts.
10. M1: InfoCube is turned off only without facts or dimensions.
11. M2: the box's text when off; the preset's real sections; walk 4.
12. M3: *"Give the baseline a name."*; three lines in Compare.
13. M6: where columns are classified; CUSTOMER's, RENTAL's and CODE's real readings; its place (B3).
14. Related topics: names as in `HELP_SOON` (table B).

## 10. Decisions for Łukasz

**Business:**
- Q-B1 Rental.status's rule in the baseline: *"The LABEL from CODE where CODE = STATUS_CD"* (the category filter added
  after the sign-off)?
- Q-B2 Catalog owner and steward on Customer, Rental and Station: owner Alex Modeller, steward Sam Reviewer for all three,
  or owner "Operations team" (as Help 1's text said) and steward Sam? And the tags (*#customer*, *#personal-data* for
  Customer; proposals for Rental and Station in step 2).
- Q-B3 A6's place: *Topic: Direct copy* with nothing selected?
- Q-B4 M6's place: *Topic: Direct copy* with CUSTOMER selected, RENTAL and CODE on *Topic: Transformation*?
- Q-B5 Business key flag also on **Bike.serial_number** (BIKE.SERIAL_NO is classified Business key too; without the flag
  the panel keeps asking "Is serial_number a business key too?")?
- Q-B6 Related topics still to come named as in `HELP_SOON` (table B), the reasons written by Łukasz or by CC for his
  review in step 3?
- Q-B7 A1's heading "How to find your way" or the guides' "How to use it"?
- Q-B8 The example's documents read-only in the UI (Q6 a), and the catalog page's example mark (Q5, 5)?

**Technical** (Claude's proposals; Łukasz may leave them to CC):
- Q-T1 The record's shape and the inline marks `` `…` ``, `«…»`, `⟦…⟧` (Q1).
- Q-T2 The baseline's content as a committed `example-baselines.json` built with the seed (Q4).
- Q-T3 The catalog through a router rule on `catalog.read`'s scope and one compose helper; `catalog.readable` stays the
  adapter's (Q5).
- Q-T4 The labels-in-topics test with an allow-list for run-time labels (Q7).
- Q-T5 The split 2a / 2b / 3 / 4 / 5 (§8).

**Blocking:** B1, the sample's texts of Transformation and Four-eyes approval, before step 3.

## 11. Łukasz's decisions (10 December 2026)

Step 1 accepted. The missing texts of D2 Transformation and M5 Four-eyes approval are written out in full in a new
`help-1-topics-v2.md` (only its status line changed otherwise), copied over the earlier one and checked: `cmp` identical,
SHA-256 `900eaa49ae140d2b5c1806b0615d23e113096739594656b16bae36cb24ed45db` (the browser had saved it in Downloads as
`help-1-topics-v2 (1).md`). Slice 48's acceptance criteria are those in `docs/prd/slice-48-help-1.md`, section 6 (S48-01 to
S48-07); `claude/help-1-criteria.md` is not needed (B1 closed).

**Business (all as Claude recommended):**
- **B1** Yes: in the baseline *Stage 1 sign-off*, Rental.status's rule is the older one without the category filter, *"The
  LABEL from CODE where CODE = STATUS_CD"*. Alex rewrote it after the sign-off; the mapping is In review.
- **B2** Catalog owner "Operations team", steward Sam Reviewer. Tags: Customer #customer #personal-data; Rental #rental;
  Station #station.
- **B3** A6's place: *Topic: Direct copy* with CUSTOMER.FIRST_NAME → Customer.first_name selected (the "?" next to How the
  value is carried is in view).
- **B4** As proposed: CUSTOMER on *Topic: Direct copy*; RENTAL and CODE on *Topic: Transformation*.
- **B5** Yes: Business key also on Bike.serial_number.
- **B6** Greyed related topics use `HELP_SOON`'s titles and help slices; Claude writes the one-line reasons in step 3 in the
  style of the file's existing ones; Łukasz reviews them on `dev`.
- **B7** A1's heading is "How to use it".
- **B8** Yes: the example's document controls are read-only in the UI (no "New document", no editing controls), and the
  catalog page shows the example's mark.

**Technical (Claude's decisions):** the record's shape with inline marks (Q1), the committed `example-baselines.json`
(Q4), the router rule on `catalog.read` plus one helper in `src/compose/catalog.ts` (Q5), the labels-in-topics test with
its allow-list (Q7), all as proposed. Every change listed to the accepted texts (§2, §9: A1, A4, A5, A6, C1, C2, D3,
G1–G4, M1, M2, M3, M6, the related topics' names and slices) is accepted: the app wins. A1's walk-through step 5 is dropped.
The split 2a / 2b / 3 / 4 / 5 (§8) stands; step 2a now.

## 12. Step 2a (10 December 2026): the example's additions without the catalog

**Built** (commits `add0cd4`, `9067b5a`; draft PR #137):
- The seed (`src/data/example/seed.ts`): Business key flags on Customer.customer_number, Station.station_code,
  Rental.rental_number, Bike Model.model_code and Bike.serial_number (B5); Data Vault 2.0 mode on; Customer.phone, its
  mapping and input written by Alex at `EXAMPLE_CHANGED_AT` (9 December 09:00 UTC); Rental.status's mapping version 3,
  last changed by Alex then, In review (B1).
- The baseline (`addExampleBaseline`, `src/compose/example-seed.ts`): taken by `baselineContentOfRows` from the built
  rows, minus Alex's two changes (Customer.phone and its mapping removed; Rental.status's mapping as Sam approved it, with
  the older rule), by Alex at 8 December 12:00 UTC; its content committed as `src/data/example/example-baselines.json`
  (`npm run example:build` writes both files; `tests/example-seed.test.ts` checks both), read by the example's store
  (`readContent`, a copy each time). No change event. Compare with Now shows three lines: Customer.phone added,
  CUSTOMER.PHONE → Customer.phone added, RENTAL.STATUS_CD → Rental.status changed ("status: Approved → In review, rule
  (changed)").
- InfoDocumenter (`src/modules/infodocumenter/data/example.ts`): the licence, the switch on, one shared document *Data
  dictionary for the business* by Alex from the preset (8 sections), its Model state the baseline; 25 pages.
- Read-only document controls (B8): `READ_ONLY_RIGHTS` (`rights.ts`) where the workspace is the example (the tab's rows,
  the editor, the view page's "Open the recipe"); no `New document`, no private list (`everyoneReads`), no `New document
  from it` or `Make a document` on the Baselines tab; the editor's line *"The help's example is the same for everyone and
  read-only: open, preview and print its document."*; its panels' widths not written to the cookie in the example.

**What step 1 got wrong or missed:**
- The workspace home built the person's access from the **listed** members (`src/app/w/[workspaceId]/page.tsx`), and the
  example's Reader is never listed (AD-46: `getMember` answers a Reader for everyone), so the Documentation tab did not
  show in the example. The home now reads `getMember` as every other page does (the same row in every other workspace).
- M3's walk-through: Compare does not show the old and new rule side by side; it says "rule (changed)". Step 3 writes
  what the app shows.
- `baselineSummary` counts logical entities only: the row says "5 entities, 28 mappings, 3 requirements".

**Found, not this fix's (The slice cycle, 4):** S35-04 ("a long list scrolls to its last row", four variants) fails on
`dev` itself: the single-file check on `1a5677e` failed in 3 of 3 rounds (run 48624327065). Slice 49's last commit
`5eb22a3` (after its last full run on `650dfa4`) set the Compare dialog's table heads from 11.5 to 12 px; the list now
stops 1 px before its end. Proposed: its own `fix/` branch from `dev`.

**The full run** (run 48619618286 on `9067b5a`, 22.5 min; part 7 re-run after its browser install failed on the runner):
1,205 passed, 4 failed (S35-04 above), 17 skipped. Highest heap peak: part 10, 1,640 MB (part 2 1,633, part 6 1,614);
no part above 1,700 MB.

## 13. Step 2a accepted; S35-04; step 2b (10 December 2026)

Step 2a accepted by Łukasz; M3's walk-through follows what Compare shows ("rule (changed)", three lines).

**S35-04** (Claude's decision, its own branch `fix/s35-04-compare-scroll`, PR #138, merged into `dev` as `313c49f`, the
branch deleted): the Compare dialog's text inherited a 1.5 line height, so a long list was a fraction of a pixel high, and
slice 49's 12 px heads (`5eb22a3`) made it a half pixel; whole-pixel line heights in the dialog's body (20 px) and tables
(19 px); the spec unchanged. S35-04 on its own 10 of 10 (run 48627054172); CI passed; the full run on `335dda8`
1,209 passed, 0 failed, 0 flaky (run 48628402471, part 1 re-run after the runner's browser install failed). Noted in
`slice-49-acceptance.md`.

**Step 2b** (commit `01a5aa3`, `dev` merged in as `1553e2b`):
- The seed (`src/modules/infocatalog/data/example.ts`): the example organization's `infocatalog` licence, the workspace
  shown in InfoCatalog, entries for Customer, Rental and Station by Alex (a description in practice, two made-up examples,
  tags `customer` `personal-data`, `rental`, `station`; owner "Operations team", steward "Sam Reviewer"; B2).
- The router (`src/data/example/router.ts`): a rule may read every argument; `catalog.read` whose scope is the example's
  organization goes to the example; `catalog.readable` and the suggestions stay the adapter's.
- The example's store: its catalog read by the catalog's own rules (`catalogReadable`) over its rows with the person as a
  member of its organization and its Reader, for everyone signed in, licence or not: never writable, no catalog editor.
- The composition: `catalogReadableFor(user, unlocked, asked)` adds the example's organization only when an address or a
  request names it (the page, the details window, the search, the item, the table, the export), so the example is on
  nobody's list; the landing zone and sign-in are unchanged.
- The catalog page in the example: the mark *"Example · the same for everyone · read-only"*, no `All apps`, no
  organization select, no `Catalog editors` button (B8); the drawer has no `Edit catalog entry`.

**What step 1 missed:** the catalog page's own ways out (the organization select, `All apps`, `Catalog editors`), now
left out in the example; the entry dialog's suggestions and the editors' list stay the adapter's (nothing in the example
asks for them).

**The full run** (run 48635226219 on `1553e2b`, 16 min): 1,209 passed, 0 failed, 0 flaky, 17 skipped. Highest heap peak:
part 17, 1,676 MB (part 16 1,668); no part above 1,700 MB.

## 14. Step 3 (10 December 2026): the record, the page and the 22 texts

Step 2b and the S35-04 fix accepted by Łukasz.

**Built:** the record (`src/domain/help/topics.ts`: `short`, `problem`, `callout`, `how` with optional choices,
`exampleIntro`, `walk` "do / see", `rules`, `notes`, `related` by id or `HELP_SOON` title with a reason; `example` and
`mistakes` gone); the inline marks (`src/domain/help/inline.ts`: `` `label` ``, «message», ⟦code⟧; `helpRuns`,
`helpMarkError`, `helpPlain`); the page (`src/app/_components/help-page.tsx`: the callout as a box, the walk-through
numbered with "You see:" set apart, the rules as a When / What the app does table, Common mistakes or Good to know,
Related topics as cards: an active one opens its page, one still to come greyed with its help slice); `LINK_CARD`
(`src/ui/components/card.tsx`, the guard's rule); `soonSlice`. The "Open in example" places are unchanged (step 4); a
walk-through's first step describes the place step 4 gives it.

**Every change to the accepted texts** (beyond step 1's list, §2 and §9, all applied), with its reason:

| Topic | Accepted text | Now | Reason |
| --- | --- | --- | --- |
| A1 | heading "How to find your way" | "How to use it" | B7 |
| A1 | walk 3 tabs `Documentation` | `Documentation (1)` | the tab carries its count |
| A3 | how 5 "`Mapping coverage`, `Needs attention` and `Model checks`" | "`Mapping coverage` and `Model checks`, then its notes and frames" | what the panel shows with nothing selected in the example (Needs attention appears only when something needs it) |
| A3 | walk 2 "(its stereotype is Link in the seed)" | "(its stereotype is Link)" | a reader never sees the seed |
| A4 | walk 3 and 4: ‹ back, then on Topic: Direct copy "press ‹ twice/once → the overview again" | step 3 "Click phone, then press ‹" → Customer.email; step 4 "press › → forward to phone again (the example keeps its panel steps only on one canvas)" | clicked: in the example's window the panel's steps do not survive a change of canvas (D-103: the example writes none); on one canvas ‹ and › work |
| A5 | walk 5 "the same check" | "…: Dimensions without an unknown member" | the project home names the group |
| A6 | walk 1 the place | CUSTOMER.FIRST_NAME → Customer.first_name | B3 |
| C1 | walk 4 "a calculated mark instead of a source dot; its tooltip shows the rule" | "an ⟦=⟧ mark and a square instead of the round dot; the mark's tooltip says «Calculated: DATEDIFF(…)»" | clicked: the row has both, with these titles |
| C1 | walk 5 "Open Learn: G InfoCube, Fact Rental.price_per_km" | "Look at Fact Rental.price_per_km on the same canvas" | Fact Rental stands on Topic: Calculated attribute |
| C2 | walk 3 Bike Model.model_code: `Primary key` | `Primary key` and `Business key` | step 2a's flag (B5) |
| C2 | walk 5 the `[seed: …]` note | removed | done in 2a |
| D1 | how 4 "the type check under it, e.g. «varchar(120) widens to String(120) without loss.»" | "under the mapping's two names, e.g. «varchar(120) fits string.»" | the line stands under the pills, above Inputs; the example's attributes are strings without a length, so the app says "fits" |
| D1 | walk 2 "the type check passes" | «varchar(120) fits string.» | the app's words |
| D1 | walk 3 "Sam has not checked it yet" | "Alex added it after the sign-off and Sam has not checked it yet" | step 2a's story (B1) |
| D1 | walk 4 "Click Customer.created_at" | "Click the line into Customer.created_at" | a click on the row selects the attribute, not its mapping |
| D2 | intro "Figure: … solid: approved, dashed: in review" | the term's figure, its caption the canvas's name | D-100: a figure's caption is its canvas's name |
| D2 | walk 4 "waits for the booking team to confirm the list of statuses" | "Alex rewrote the rule after the sign-off, and it waits for Sam's check" | the example has no booking team; Sam is its reviewer (B1) |
| D2 | walk 6 "Click Bike Model.bike_type … And Customer.created_at" | "Open Topic: Direct copy and click Customer.created_at; then select Bike Model.bike_type on the overview" | neither stands on Topic: Transformation |
| G1 | how 1 "In its `Fact` section choose the `Fact type`" | "Select the fact and choose its `Fact type`" | the panel has no section of that name |
| G1 | walk 5 "None: the fact is complete." | «Nothing to check: grain, keys and measures look complete.» | the app's words |
| G1 | note "make an aggregate fact (Help 3)" | "make an aggregate fact" | the related topics name it |
| G3 | how 1 "In its `Dimension` section choose `History`" | "Select the dimension and choose its `History`" | no section of that name |
| G4 | walk 2 "Dim Station starts Fact Rental, role Start station" | the panel's two sentences, `Role of Dim Station` and `Key in Fact Rental` | the app's words |
| M2 | how 3 "(Introduction, Data dictionary, Source-to-target mapping, figures, …)" | "(Text, Data dictionary, Source-to-target mapping, Diagrams, Changes since a baseline…)" | the sections' names |
| M2 | walk 2–4 | the eight sections; options greyed (read-only); Model state the baseline; the cover's line | 2a's document as it is |
| M3 | walk 1 | the row's text with the note | 2a's baseline |
| M4 | how 1 / rules "without it the tile is greyed out, its `?` still works" | "without it there is no tile" | D-100 (not in Help 1: the greyed tile, D-91 unchanged) |
| M4 | walk 1–4 | the example's catalog in the example's window, the entry, Responsibility (B2), the lineage as drawn | 2b as it is |
| M5 | "Figure: with four-eyes on, Alex writes and Sam approves …" | removed | a module has no figure (D-100) |
| M6 | walk 3 RENTAL "links to CUSTOMER and STATION through its foreign keys" | the app's lines, "(foreign keys, not marked Link key)", 6 descriptive columns | clicked |
| all | `[CC: …]` and `[seed: …]` marks | removed | answered in step 1 and built in 2a, 2b |

**Related topics still to come** (B6: `HELP_SOON`'s titles; where the file named none, the nearest, else dropped): A1
People and roles → Roles (Help 5); A2 Canvases and frames → Frames; A3 Entities and attributes → Attributes and data
types; Sources and their import → Importing sources; A4, M4 Lineage → Dependencies and lineage (Help 5); A5 Model checks
in full → Focus and the layers (Help 4; nothing of the name exists); C1 Requirement coverage → Coverage and its reasons
(Help 4); C2 Personal data → Classifications; G1 Fact types in full → Accumulating snapshot fact; G2 Aggregates →
Aggregate fact; G3 Snapshots → dropped (no dimension snapshot topic); M2 Documents in full → Documents and presets; M3
Baselines in full → Compare with now; M4 InfoCatalog in full → The catalog entry; M6 A Data Vault 2.0 reading in full →
The Data Vault reading of a table (Help 2), Personal data → Classifications.

**Found, for Łukasz:** RENTAL.STATUS_CD → Rental.status's rule reads CODE.LABEL, but CODE is no input of the mapping:
the example does what D2's third common mistake warns against (step 1 kept CODE's columns as a deliberate gap, "no
mapping reads them").

**Checks:** lint, typecheck, `npm test` 3,109 passed (the help tests: the record's sections by kind, the marks, the
related topics, the app's words; `inline.test.ts`); `ui:check` of the help page (a guide), a term (Direct copy, with its
figure) and a module (Baselines, a new screen `help-module`) at 1,280, 1,440 and 1,920 px, light and dark: 18 views,
0 findings, 0 text under 12 px; `e2e/slice-48` locally: 36 passed, 1 skipped (SCREENS only). No full run in this step.

## 15. Step 3 accepted; the status rule's inputs (10 December 2026)

Step 3 accepted by Łukasz, with the related topics' reasons as written.

**Decision (Łukasz, 10 December 2026): option 1.** The live mapping RENTAL.STATUS_CD → Rental.status gets CODE.CATEGORY,
CODE.CODE and CODE.LABEL as inputs besides STATUS_CD, still In review, changed by Alex after the sign-off. The baseline
Stage 1 sign-off keeps the old version: STATUS_CD its only input, the rule without the category filter. Compare with Now
shows that mapping's inputs and rule changed. D2 (its walk-through and third common mistake) and M3 follow.

**Built:** `REWRITTEN_AFTER_SIGN_OFF.addedInputs` (`src/data/example/seed.ts`: three inputs at `EXAMPLE_CHANGED_AT`, by
Alex), the baseline without them (`addExampleBaseline`), both committed files rebuilt. Compare with Now now says, for the
mapping (its item named by all four inputs, "RENTAL.STATUS_CD, CODE.CATEGORY, CODE.CODE, CODE.LABEL → Rental.status"):
«status: Approved → In review, source columns: RENTAL.STATUS_CD → RENTAL.STATUS_CD, CODE.CATEGORY, CODE.CODE, CODE.LABEL,
rule (changed)». D2's walk-through gains "Read Inputs" (four), its Status line and third mistake name the change; M3's
steps 2 and 3 quote Compare.

**What relied on the gap:** `tests/example-seed.test.ts`'s deliberate gaps (CODE's three columns as unread; now none, and
the status mapping's line names its four inputs) and the baseline test (the changed fields now `status`,
`source_columns`, `rule`); `docs/help/README.md`'s list of deliberate gaps. No topic and no e2e spec named it. D-100's text
("the CODE table's columns no mapping reads") gets a note at the closing.

## 16. Step 4 (10 December 2026): every topic's own place

**Built:** `HelpOpen` (`src/domain/help/topics.ts`: a canvas with an object or none, `table` among the objects, a home's
tab, a project, the catalog), `helpPlace` (`src/data/example/places.ts`: `?card=source:` for a table, `?tab=docs` and
`?tab=baselines`, `/w/{ws}/p/{project}`, `/catalog?org=…&item=entity:…`, and the words), `EXAMPLE_OVERVIEW_PLACE` for the
help page's "Open the example" (D-100: it opens the overview; A1's place is now the home), `topicCanvas` (a term's figure).
The help test: all 22 places built from the seed, none shared (FH-02), their words pinned, every object on its canvas
(a table by its card), a catalog item with its entry, the refusals; `tests/help-labels-in-topics.test.ts`: every
`label` a topic names is in `src/` (an allow-list for eight labels built at run time: Baselines (n), People (n),
Documentation (n), Paste attribute “…”, Role of …, Key in …, Back (Alt+←), Forward (Alt+→)). `e2e/slice-48/FH-02.spec.ts`
opens one place of each kind as Marek Lis (no licence); `S48-03` follows InfoCube's new place.

**The 22 places:** as `PLACE_WORDS` in `tests/help-topics.test.ts`.

**The full run** (run 48651439201 on `75178ea`, 17 min, parts 1 and 8 re-run): 1,213 passed, 0 failed, 0 flaky, 17
skipped. In the first attempt part 8's runner failed to install the browser (`fonts-freefont-ttf`, the third time today)
and part 1's S0-10 failed in its own clean-up (`ENOTEMPTY` removing `.next-e2e-restart-2/dev`, before any check of the
app); S0-10 on its own passed 3 of 3 (run 48654849003) and both parts passed on the re-run. Heap: part 5 1,720 MB and
part 10 1,709 MB, both above 1,700 MB for the first time (the step 2b run: 1,541 and 1,431); by the heap rule they are
cut only after a second full run in a row above it.

## 17. Step 5, the closing (10 December 2026)

Step 4 accepted by Łukasz, with the 22 places as listed.

**Compare's Kind column** (`baselines.tsx`, `compare-kind`): a kind never wraps; the long item wraps instead. S35-04's
long-list test checks it (every kind on one line). S35-04 on its own 10 of 10 (run 48658384763, 9 tests a round); every
Compare spec locally (`e2e/slice-35`, `S36-04`): 18 passed. The documents' changes section is unchanged (byte for byte).

**`ui:check`** (label `fix-help-1-closing`; the help page as a guide, a term and a module; the example window on each kind
of place: its home, Documentation and Baselines tabs, a project home, the overview, a canvas with nothing selected, a
mapping, a source table, its catalog with Customer open; 1,280, 1,440, 1,920 px, light and dark; 60 views): no overlap,
spill, crowding, control past the edge or cut text anywhere. The help page and the example's home, tabs and project home:
0 text under 12 px and 0 small targets. Found, all on `dev`'s own screens too (`ui:check --only
canvas,catalog-drawer-entity,workspace-docs` on the demo, label `compare-demo`), so not this fix's: the catalog drawer's
lineage counts, layer rows and nodes at 11.5 px and the results' kind at 11 px (112 on the demo's drawer, 51 on the
example's); the entity panel's attribute order at 11 px; the object browser's two 13 px check boxes and the
Documentation tab's document link (17 px high) as small targets; React Flow's attribution (D-102's named exception).
Proposed: a `fix/` branch for D-102's 12 px rule on InfoCatalog's drawer and the entity panel (The slice cycle, 4).

**Docs:** `decisions.md`: a note on D-100 (the example's new content) and on AD-46 (`example-baselines.json`, the
example's catalog read); `docs/help/README.md` (the seed's parts, the places, the tests, the story);
`known-limitations.md`: the example window's ‹ › on one canvas, the example's catalog by its address only. S0-10's
clean-up failure did not happen again (not noted).

**The full run on the final code** (run 48664815784 on `a3b2b4c`, 17 min): 1,213 passed, 0 failed, 0 flaky, 17 skipped.
The run before it (48661502056 on `e96f025`) had one failure, S48-04 in `S48-03.spec.ts`: the example window had just
loaded a canvas when the spec clicked `Help`, a click before hydration is lost, and its next check (no example box) also
held for a help that never opened. The spec now waits for the window's hydration and for the help (a race in the test,
not the app); S48-03 on its own 3 of 3 (run 48664777575). Heap: part 20 1,757 MB, above 1,700 MB for the first time
(the run before: 1,532); parts 5 and 10, above it in step 4's run, are back at 1,299 and 1,545, so no part is above it in
two runs in a row and none is cut (the heap rule). Later commits touch only Markdown in `docs/`.

## 18. Manual review (Łukasz, on `dev`'s preview after the merge, with KB and the example)

Sign in with your own account and open Kanton Basel (KB); the example opens in its own window from there.

**Getting there.** In KB's top bar press `Help`: the help opens on "Organizations and workspaces". The chapters A, C, D, G
and the module topics are active; the rest greyed with "Help 2" to "Help 5".

**A. Getting started**
1. A1: read it; `Open in example` → the example's workspace home in its own window (the mark "Example · the same for
   everyone · read-only", the banner "You are a reader here: read-only."). Follow the walk-through: tabs
   `Documentation (1)` and `Baselines (1)`, People with Alex and Sam.
2. A2: `Open in example` → the project home of Learn: A Getting started. Follow it: switch to Learn: D Mappings.
3. A3, A4: each opens the overview with its object (Rental; Customer.email). In A4 type `phone` in the search, click
   phone, press ‹ (back to email), then › (forward to phone).
4. A5: the canvas Topic: Role-playing dimensions with nothing selected; the panel's Model checks: Dim Date, "no unknown
   member".
5. A6: Topic: Direct copy with CUSTOMER.FIRST_NAME → Customer.first_name; the ? next to How the value is carried; the
   status buttons greyed.

**C. The logical model**
6. C1: Rental.duration_min, "Every input is mapped.", the = mark on the card.
7. C2: Bike.model_code, `Copied from`, then Bike Model.model_code (Primary key and Business key).

**D. Mappings**
8. D1: CUSTOMER.EMAIL → Customer.email, "Approved by Sam Reviewer · 2026-12-08"; then the line from PHONE (In review).
9. D2: RENTAL.STATUS_CD → Rental.status: Inputs four (STATUS_CD and CODE's three), the rule, the Note, In review.
10. D3: the mapping into Dim Customer.full_name, two inputs.
11. M5 Four-eyes approval: CUSTOMER.PHONE → Customer.phone; Settings › Process, Four-eyes ticked.

**G. InfoCube**
12. G1 to G5: each its canvas and object (Fact Rental; Fact Rental.price; Dim Customer; the relationship Start station;
    Dim Bike). Follow G4: the Bus matrix with two dots for Dim Station and Dim Date.
13. M1 InfoCube: the project home of Learn: G InfoCube, five canvases.

**The other modules**
14. M2 InfoDocumenter: the example's Documentation tab, the one shared document; open it: read-only, Model state the
    baseline, the cover's line.
15. M3 Baselines: the Baselines tab; `Compare…` with Now: three changes; filter "status".
16. M4 InfoCatalog: the example's catalog with Customer open: its entry, Owner Operations team, Steward Sam Reviewer.
17. M6 Data Vault 2.0 mode: Topic: Direct copy with the table CUSTOMER selected: "Hub on CUST_NO" and the satellite line.

**Your own work.** Close the example's window: KB's canvas, selection and undo are as you left them, and KB's lists
(workspaces, catalogs) show no "Example".

## 19. Accepted and tagged (11 December 2026)

Łukasz reviewed Help 1 on `dev`'s preview on 11 December 2026 ("Wygląda fenomenalnie!") and accepted it. On his
command the annotated tag `slice-48` (tag object `9ed19ba8afefaefd64ac8a53a69989d62ec633cd`) was put on
`99704275d2e749d5803bd502709b00848e8c5f35`, the merge of PR #137 (this fix) into `dev`, with the message "Slice 48 -
Help 1: help pages, the "?" and the bike rental example, with the 22 topics rewritten and each with its own place in
the example (D-100, D-101, AD-46). Accepted by Lukasz on dev on 11 December 2026."
