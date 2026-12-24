# The logical model's import: `ldm/v1`

A logical model written as one file, YAML or JSON, to import into InfoMapper (slice 62, D-107 and AD-50 as proposed):
concepts, entities with their attributes, relationships. A person or an AI agent writes it from the template the import's
dialog gives («Import model…» at the top of the Model tab). Beside this file: `ldm-v1.schema.json`, the JSON Schema
without a workspace's stereotypes (the dialog's copy lists them), rebuilt with `npm run formats:build`.

## The same description as `model/v1`

`ldm/v1` is the logical part of `model/v1` (`docs/formats/model-v1.md`, AD-49): the same objects, the same field names,
the same closed lists and the same rich text (CommonMark of the editor's subset; plain text is one paragraph). A
`model/v1` file is valid input. The description is `src/domain/ldm/format.ts`, built from `src/domain/export/model-v1.ts`.

## What differs

- **The head:** `infomapper: ldm/v1` (or `model/v1`); `dictionaries` optional, only its `stereotypes` read.
- **Ids are optional.** An `id`, when given, is any text unique in the file; a reference's `_id` (`concept_id`,
  `from_id`, `to_id`, `copy_of_id`, a calculation's input's `attribute_id`) wins over its name. The import gives every
  object a new id and remembers none of the file's.
- **References by name:** an entity's `concept`, a relationship's `from` and `to`, a copy's `copy_of` and a calculation's
  inputs (`Entity.attribute`) name objects of the file.
- **Defaults:** `stereotype` absent is the workspace's first; `type` absent or unknown is `string` (a warning);
  `nullable` absent is `true`, but `false` for a primary key. A primary key with `nullable: true` is imported as
  `false`, with one warning that names the attributes (slice 67, D-113): a primary key can never be empty.
- **The import writes the foreign keys:** for every one-to-many relationship the one side's primary key is copied onto the
  many side, as a copy that follows its original (D-63). An attribute of the many side that is already a copy of it, or a
  hand-written one of its name, stands for it. A relationship to an entity itself names the copy by its one end's role.
- **A `model/v1` file's other sections** (`sources`, `mappings`, `requirements`, `projects`, `cube`) are not imported:
  one warning each, with its count.
- **Older draft forms** (`pk`, `String(20)`, `from_card`, `0..*`, …) are read, each kind with one warning: the table is in
  `docs/formats/model-v1.md`, "Accepted on import, never written".

## Errors and warnings

Errors stop the import and are listed all at once, each with its line: an unreadable file, a missing or other
`infomapper`, no concepts, a concept or entity without a name or twice (twice is allowed when both have ids: the second
gets `_IMP`), an entity without a concept of the file, a relationship's end that is not an entity of the file, a missing
or unreadable cardinality, a relationship to itself without its one end's role, an id twice or naming nothing, a
calculation reading another entity, itself or its own result. Warnings go ahead: an unknown stereotype or type, an
attribute without a name or twice in its entity (skipped), an entity without attributes, a primary key that
may be empty (corrected), a key the format does not know,
many to many (no key copy), a one side without a primary key (no copy), a copy whose original is not in the file, a
definition Markdown does not keep whole. A concept's or entity's name the workspace already has gets `_IMP`, `_IMP2` …
(compared as the model checks compare names).
