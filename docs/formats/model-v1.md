# The model export: `model/v1`

One workspace's model as one file, YAML or JSON with the same content, for AI agents, git and dbt (slice 61, D-106 and
AD-49 as proposed). Not documentation: InfoDocumenter writes that. Beside this file:

- `model-v1.schema.json`: the JSON Schema (draft 2020-12) the app writes with and serves from the export dialog. Generated
  from the code's description (`src/domain/export/model-v1.ts`, `src/compose/model-export.ts`); a test keeps it equal to
  the code. Rebuilt with `npm run formats:build`.
- `model-v1.example.yaml`: the help's example ("Example – Bike rental") exported as YAML, rebuilt the same way.

## The contract

- **Within v1, fields are only added.** Each new field is optional; a reader ignores what it does not know (every object
  in the schema allows other properties, so an older schema validates a newer file). No field is renamed, removed or
  given a new meaning; no code of a closed list changes meaning; the order rules below do not change.
- **A breaking change makes `model/v2`**, a new value of `infomapper` in the head.
- **`format_revision`** counts the additive changes within v1: the changelog's last entry the writer knew.
- **The model's own state only.** No value the app computes (a coverage, a type check, a derived reading), no person, and
  no time but the head's `changed_at`: the file goes to git and to AI agents, and people's names stay in the app. What
  is left out on purpose is listed below; each may come back later within v1 as an added optional field.

## Reading it

- **Every object has its `id`**, the app's UUID, stable for the object's life (a rename keeps it).
- **A reference is two keys:** `{kind}` with a readable path and `{kind}_id`. **Follow the id, never the path:** names are
  not unique (two entities may share a name). Paths: an entity `Customer`; an attribute `Customer.email`; a table
  `CRM:sales.dbo.customers` (system, then database, schema and table, empty parts left out); a column
  `CRM:sales.dbo.customers.email`; a requirement its key; a relationship (in a lookup) `From → To`.
- **Every `_id` points to an object of the same file**, except `state.id` (the baseline) and `workspace.id`, and two that
  say so: `copy_of_id` with `copy_of_deleted: true` (a copy's original is deleted) and a lookup's `relationship_id` with
  `relationship_deleted: true`.
- **Absent means default.** A field is left out when it is empty or has the default the schema gives (`nullable: true`,
  `primary_key: false`, `status: present`, …). An absent optional field never means "unknown".
- **Every code is defined in the file.** Stereotype codes and classifications in `dictionaries`; every closed list's
  codes with their label and meaning in `dictionaries.values` (English, the format's words).
- **Naming rules** (revision 2): `dictionaries.naming_rules`, one entry per kind of name with a rule (concepts,
  entities, attributes, relationship labels, and InfoCube's facts and dimensions), in that order: its `style`, an
  optional `max_length`, and for attributes the optional `primary_key_suffix` (a primary key of one attribute) and
  `business_key_suffixes` (a list), both compared ignoring case. A workspace without rules has no such key.
- **The levels are apart.** `entities` and `relationships` are the logical model; facts, dimensions and their
  relationships are in `cube` (InfoCube, while it is on in the state). A requirement's links and a project's entities may
  point to either: their ids resolve in `entities` or in `cube`.
- **A classification** on a table or column is written as its code, or as its name when it has none (a code never equals
  another classification's name, D-78).
- **Text:** names, rules, comments and the dictionaries' definitions as written. **Rich text** (definitions,
  descriptions, the modeller's notes on sources and mappings) as **CommonMark** of the editor's subset: paragraphs; `####`
  headings; `**bold**` and `*italic*` (`<strong>`, `<em>` where the delimiters would not read as emphasis); `- ` and
  `1. ` lists, nested lists indented under their item; `[text](url)`; a line break as a backslash at the line's end;
  `<sup>…</sup>` and `<sub>…</sub>`; the four text colours as `<span class="tc-warn|tc-attn|tc-ok|tc-info">…</span>`; two
  lists in a row kept apart by `<!-- -->`; runs of white space as one space. Read with any CommonMark parser that allows
  raw inline HTML, it gives back the stored HTML.
- **Nothing presentational:** no canvases' layout, cards' places, frames, colours, notes or working labels. A project
  lists its canvases' names and what lies on them, by name.

## Left out (possible later additions within v1)

| Left out | Where it was proposed | Why | Possible later addition |
| --- | --- | --- | --- |
| A requirement's coverage (covered, total, done, each item's state and gap reason) | `requirements[].coverage` | Computed by the app's rules (D-31), not stored | `requirements[].coverage`, optional |
| A mapping's type check (ok, the inputs that do not fit and why) | `mappings[].type_check` | Computed (D-31's type rule) | `mappings[].type_check`, optional |
| A dimensional mapping's type conflict | `cube.mappings[].type_conflict` | Computed | `cube.mappings[].type_conflict`, optional |
| Outriggers | `cube.dimensions[].outrigger_of` | Derived from the relationships, which the file holds | `cube.dimensions[].outrigger_of`, optional |
| The unknown member's default values and whether a value fits its type | `cube.dimensions[].unknown_member.values` (defaults), `fits` | Computed from the attribute's type; the typed values are in `unknown_values` | `cube.dimensions[].unknown_defaults`, optional |
| Who approved a mapping and when (`approved_by`, `approved_at`), both levels | `mappings[]`, `cube.mappings[]` | A person and an audit time; the status stays | none planned: people stay in the app |
| A requirement's owner (`owner_name`) | `requirements[].owner` | Free text that may name a person | `requirements[].owner`, optional, if a decision allows it |
| When a table, a column or a source key went missing or was retired (`missing_since`, `retired_since`) | `sources` | Import times; the `status` stays | `missing_since`, `retired_since`, optional |
| Model checks and InfoCube's hints | – | Judgements (D-S4) | a `checks` section, optional |
| Open changes to resolve, imports | – | Bookkeeping (D-S3) | `open_changes`, optional |
| Canvases' layout, frames, notes, working labels, colours | – | Presentational or the working layer | – |
| InfoCatalog's entries, InfoDocumenter's documents, people, roles, e-mails | – | Not the model | – |
| `version`, `created_*`, `updated_*`, deleted rows | – | Storage | – |

## Order and bytes

- Sections in a fixed order: `infomapper`, `format_revision`, `state`, `workspace`, `dictionaries`, `concepts`,
  `entities`, `relationships`, `sources`, `mappings`, `requirements`, `projects`, then each module's (`cube`). Inside every
  object, its keys in the schema's order.
- Lists of named objects by their name (a table by its path, a mapping by its target's path, a relationship by its ends'
  names, then its label; a requirement by its key in natural order, `REQ-9` before `REQ-10`), then by `id`. Ordered
  children in their own order: an entity's attributes in the model's order, a table's columns by `ordinal`, inputs and a
  key's column pairs in theirs. Names compare by Unicode code points after NFC, case kept, never by a locale.
- **Two exports of one state are the same bytes.** Nothing in the file says when it was downloaded: `state.changed_at` is
  the newest change of what the file holds (live) or the baseline's time, and it is the file's only time. Moving a card on a canvas changes nothing; a
  change touches its own lines.
- UTF-8 without a byte order mark, LF, one final newline. JSON with two spaces. YAML 1.2 in block style, two spaces, no
  folded lines, no anchors, literal blocks (`|`) for texts with line breaks; **every string that YAML 1.1 or 1.2 would read
  as something else is double-quoted** (`"no"`, `"on"`, `"2026-12-09"`, `"0123"`, the head's `changed_at`), so a YAML 1.1 reader (PyYAML) reads
  the same strings as a 1.2 reader.

## Accepted on import, never written

The import of a logical model (slice 62, `ldm/v1`, `docs/formats/ldm-v1.md`) reads a `model/v1` file's logical part, and
also the older draft forms of the first template (prototype 19, the example of 11 December 2026), each kind with one
warning in the review. **The export never writes them**, and the template, the instructions and the schema the import's
dialog gives use the names above only. The one table is `TOLERATED_FORMS` (`src/domain/ldm/tolerated.ts`); a test keeps
this list equal to it.

| Where | Written as | Read as |
| --- | --- | --- |
| the head | `model: <title>` | nothing, it is ignored (an export names its workspace in `workspace.name`) |
| an attribute | `pk` | `primary_key` |
| an attribute | `type: String(20)`, `type: Decimal(12,2)` | `type: string` with `length: 20`; `type: decimal` with `precision: 12`, `scale: 2` |
| an attribute | `type: Integer`, `String`, `JSON` (any case) | the code in lower case: `integer`, `string`, `json` |
| a flag (`primary_key`, `business_key`, `personal_data`, `nullable`, …) | `yes`, `no`, `y`, `n`, `x`, `1`, `0`, `"true"`, `"false"` | `true` or `false` |
| a relationship | `from_card`, `to_card` | `from_cardinality`, `to_cardinality` |
| a relationship | `1..1`, `0..*`, `*`, `1..*`, `0..N`, `1..N` | `1`, `0..n`, `0..n`, `1..n`, `0..n`, `1..n` |
| a relationship | `role` | the role of its one end (`from_role` when the from end is the one side, else `to_role`) |
| an entity | `stereotype: Object` (a stereotype's name) | that stereotype's code (`object`) |

## Changelog

| Revision | Date | Slice | What |
| --- | --- | --- | --- |
| 1 | 17 December 2026 | 61 | The format: head, dictionaries, concepts, entities, relationships, sources, mappings, requirements with their links, projects, InfoCube's `cube`; the model's own state only. |
| 2 | 17 December 2026 | 63 | `dictionaries.naming_rules`: the naming rules the app checks, one per kind (`kind`, `style`, `max_length`, `primary_key_suffix`, `business_key_suffixes`), absent without rules; its lists `naming_kind` and `naming_style` in `dictionaries.values` only then. The import (`ldm/v1`) reads none. |
