# What InfoMapper can hold

The tools answer in the terms of InfoMapper's model export, `model/v1`. Examples are from the help's bike rental example.

## The layers

| Layer | Holds | In the export |
| --- | --- | --- |
| Sources | systems, tables, columns and declared keys, as they are | `sources` |
| Logical model | concepts, entities, attributes, relationships: the business, independent of any source | `concepts`, `entities`, `relationships` |
| Dimensional model (InfoCube) | facts and dimensions, only while the module is on | `cube` |
| Mappings | from source columns to logical attributes; from logical attributes to facts and dimensions | `mappings`, and `mappings` inside `cube` |
| Requirements | needs, data requirements, business rules, data quality rules, linked to all of the above | `requirements` |

Projects and canvases are views of the one model. They have no meaning of their own.

## Reading an answer

- Every reference is a name and an id (`target` and `target_id`). Follow the id: names are not unique.
- A field that is absent has its default. An absent flag is false, an absent `nullable` means "may be empty", an absent `unknown_member` means it is on.
- Paths: an attribute is `Rental.price`; a source column is `BOOKING:booking.dbo.RENTAL.PRICE` (system, database, schema, table, column).
- `settings` in the overview: the documentation language, Data Vault mode, four-eyes approval, the modules that are on.

## Sources

- A table is a `table`, a `view` or a `file`. A column has a native type, its keys, a comment, classifications, a note and a status: `present`, `missing` (not in the last import) or `retired` (kept as historical).
- **The import owns the source.** Names, types, order, keys, comments, row counts and source relationships are read only in the app and change only with a new import («Import sources…»). By hand a person can add a new table with its columns («New source table»), delete a table, write notes and set classifications. A new column of an existing table comes only with an import.
- In `sources`, a relationship goes from the table that holds the key to the table it refers to: the opposite direction of a logical relationship.
- `not_needed` records the decision that a column stays out. It can be set only on a change to resolve after an import, with «Not needed», and taken back with «Mark as needed». For any other column, the reason goes into its note. The app does not stop a mapping from such a column.
- Classifications come from the workspace's list. The built-in codes for columns are `BK` business key, `PII` personal data, `TECH` technical, `LDTS` load date, `RSRC` record source, `EFF` effective date, `LK` link key, `DCK` dependent child key, `DK` driving key, `MAK` multi-active key; for tables `T_MASTER`, `T_TXN`, `T_REF`, `T_STG`, `T_LOG`, `T_HIST`, `T_HUB`, `T_LNK`, `T_SAT`.

## Logical model

- **Entity:** name, alias, concept, stereotype, definition, attributes. The built-in stereotypes are `object`, `link`, `dictionary`, `context` and `informative`; a workspace may rename them and add its own.
- **Attribute:** name, alias, definition, type, the flags «Primary key», «Business key», «Foreign key», «Personal data» and «Can be empty».
- **Types:** `string` (with a length), `integer`, `decimal` (with precision and scale), `boolean`, `date`, `datetime`, `json`, `custom` (named).
- A primary key is never empty: marking one turns «Can be empty» off. A key from before that rule may still allow it.
- **Relationship:** two ends, each with a cardinality (`"1"`, `0..1`, `0..n`, `1..n`) and an optional role name, and a verb phrase. By custom, `from` is the "one" side. An entity may be related to itself.
- **Calculated attribute:** computed from other attributes of the same entity, with a rule in plain text. It needs at least one input: a constant cannot be recorded as a calculation.

### Copies

- An attribute pasted into another entity («Copy», «Paste attribute») is a copy: `copy_of` names its original. The model import makes such copies for its relationships.
- A copy follows its original's type, with length, precision and scale, and its personal data flag. Everything else is the copy's own.
- A logical foreign key that already exists becomes a copy with «Link as a copy of…»: it keeps its id, name, definition and mappings.
- «Stop following» ends the link. The attribute stays, and its type can then be changed.

## Mappings from the sources

- One attribute may have several mappings, for example one per source system.
- `direct` («Direct copy») reads one column and uses no rule. `transform` («Transformation») reads one or more columns and must have a rule, as SQL or in plain words.
- Status: `draft` → `review` → `approved`. Changing the inputs, the kind, the rule or the target of an approved mapping sends it back to review; changing its note does not. An import may send it back too.
- With four-eyes approval, someone other than the last editor approves a mapping or agrees a requirement.
- There is no field for a rule about a whole entity, such as a filter on rows. See `conventions`.

## Facts and dimensions

- **Fact:** a type (`transaction`, `periodic`, `accumulating`), a grain, measures, and its dimensions, each with a role and the key that carries it. It may be factless, or an aggregate of another fact.
- **Measure:** `additive`, `semi` (with «Not additive across») or `non`.
- **Dimension:** a kind (`standard`, `junk`) and a history: `keep` (SCD 0), `overwrite` (SCD 1), `history` (SCD 2) or `snapshot`. InfoMapper records which history is meant; the columns for it are ordinary attributes a person adds.
- **Unknown member:** on by default for a dimension. An integer primary key then defaults to `-1`, a text to `Unknown`, everything else to empty. The export lists only values somebody typed, so a missing one is not a gap where a default fits.
- «Add key» in a fact makes the foreign key for a dimension and links the two. Such a key has no `copy_of`; that is right. «Link as a copy of…» is for logical keys only.
- «Create dimension from this…» makes a dimension from a logical entity: a surrogate key, the chosen attributes under the same names, and a draft mapping for each. The new attributes are not marked as business key.
- **Dimensional mapping:** `direct` (one input), `transform` (a rule), or `lookup`: one input, read through exactly one relationship of that input's entity, with an optional value for no match. A lookup follows no path over several relationships and knows no date range.

## Requirements

- Kinds: `need`, `data`, `business_rule`, `dq_rule`, `non_functional`. Status: `draft` → `agreed` → `implemented` → `verified`.
- A business rule has a «Rule»; a data quality rule has a «Check», which says **what valid data looks like**, for example `price >= 0`, and «When it fails»: warn, or block the load. Both are in the field `expression`.
- A requirement is linked to entities, attributes, mappings, source tables and columns, facts and dimensions. Its key starts as `REQ-{n}` and can be changed.

## Deleting

The app does not stop a delete that other things depend on; it shows what goes too. An attribute takes its mappings, its place in calculations and its requirement links along. A dimensional mapping goes as a whole when one of its inputs or its target goes. «Undo» brings one step back.
