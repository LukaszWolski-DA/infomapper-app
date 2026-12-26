# A list of changes

Only when the person asks for one, asks for a change, or says yes to your offer. While a decision or a check of the data is still open, say so and wait with the part that depends on it.

The person enters every row by hand, with your answer beside InfoMapper. So the list must be complete, exact and in the right order. Write its headings and actions in the language of the conversation; names and definitions stay in the workspace's language.

## The rules

1. **One table per area,** in the order of entry, and only the tables that have a row. The *why* goes in a sentence above a table; the *what* is only in the tables.
2. **Every row has an action and an id.** The action is add, change, rename or delete. The id is the one the tools returned; it is empty only for "add". Never write an id you did not read.
3. **Every row names its element in full:** the entity and the attribute, or the system, table and column.
4. **Old → new** in each changed cell, both in full. Cells that do not change stay empty; a column in which nothing changes can be left out.
5. **Nothing abbreviated.** No "as above", no "same as the other dimension": each cell holds the full definition, the full rule, the full name.
6. **Only what InfoMapper can do.** What it cannot do stands before the tables, as a limit with its workaround.
7. **Mark what is assumed.** A new value the model does not show, a type or "can be empty" included, is an **Assumption** and says so.
8. **An approved mapping that changes** gets the status `approved → review`.
9. **A rule in SQL** is written once, for the target platform (see `conventions`).
10. **Numbers of rules and decisions** are the person's. Use theirs, and ask for the next one instead of starting your own.

## The order of entry

Nothing may point to something that does not exist yet, or no longer exists.

- **Adding, logical model:** sources (import first) → concept → entity → attributes → foreign keys as copies → relationships → mappings → requirements.
- **Adding, facts and dimensions:** dimension → its attributes → unknown member → fact → its attributes → relationship → key («Add key») → mappings.
- **Deleting:** the other way round. Before a logical attribute goes, deal with the calculations and the dimensional mappings that read it. The app would delete such a mapping with its rule.
- **Renaming:** ids stay, so mappings and links stay. Never delete and add instead. List every rule whose text uses the old name as a change of its own.

Many new entities at once are quicker as a file: «Import model…» in the Model tab creates concepts, entities, attributes and relationships in one step, and its dialog gives the template and the instructions. It only adds, never changes. Offer it instead of long tables.

## The tables

Take the columns you need; keep the first ones as they are.

### Sources

First the steps outside InfoMapper, if any: what has to change in the source or its file, then a new import, then what to choose for each change to resolve («Map to an attribute…» or «Not needed»).

| Action | Id | System | Table | Column (empty: the table) | Classifications | Note |
| --- | --- | --- | --- | --- | --- | --- |

### Entities

| Action | Id | Entity | Alias | Concept | Stereotype | Definition |
| --- | --- | --- | --- | --- | --- | --- |

### Attributes

| Action | Id | Entity | Attribute | Alias | Type (length, precision, scale) | Primary key | Business key | Foreign key: copy of | Can be empty | Personal data | Definition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

- "Can be empty" is always filled in for keys and for attributes with a rule.
- A foreign key names its original. A new one is made by copying and pasting the key, an existing one with «Link as a copy of…».
- Type and personal data of a copy are changed on the original.

### Calculated attributes

| Action | Id | Entity | Attribute | Inputs | Rule |
| --- | --- | --- | --- | --- | --- |

### Relationships

| Action | Id | From (one side) | Cardinality | Role | To (many side) | Cardinality | Role | Verb phrase | Its foreign key |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

### Mappings from the sources

| Action | Id | Attribute | Source columns | Direct or transformation | Rule | Note | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |

One row per mapping: an attribute with two sources has two. A new mapping starts as draft. A direct copy has no rule.

### Requirements

| Action | Id | Key | Kind | Name | Rule or check | When it fails | Status | Linked to (element and id) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

A check says what valid data looks like, not what is wrong: `price >= 0`. For a conversion that may come out empty: *the source value is empty, or the converted value is filled*.

### Facts

| Action | Id | Fact | Concept | Type | Grain | Definition |
| --- | --- | --- | --- | --- | --- | --- |

| Action | Id | Fact | Attribute | Type (length, precision, scale) | Can be empty | Dimension and role it carries | Additivity | Not additive across | Definition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

### Dimensions

| Action | Id | Dimension | Concept | Kind | History | Definition |
| --- | --- | --- | --- | --- | --- | --- |

| Action | Id | Dimension | Attribute | Type (length, precision, scale) | Primary key | Business key | Can be empty | Unknown member's value | Definition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

An unknown member's value is written only where the app's default does not fit. "Empty" is written as the word, never as a text `null`.

### Dimensional mappings

| Action | Id | Fact or dimension attribute | Direct, transformation or lookup | Logical attributes | Lookup: relationship | Lookup: value for no match | Rule | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

### An example

| Action | Id | Attribute | Source columns | Direct or transformation | Rule | Status |
| --- | --- | --- | --- | --- | --- | --- |
| change | (its id) | `Bike Model.bike_type` | `FLEET:FLEET.xlsx.Sheets.BIKE_MODEL.TYPE` | | `CASE TYPE WHEN 'E' THEN 'E-bike' ELSE 'Classic' END` → `CASE TYPE WHEN 'E' THEN 'E-bike' WHEN 'C' THEN 'Classic' END` | approved → review |

## Before you send it

- Is every element you name in the text also in a table, and does every row but "add" have an id you read?
- Did you look at what each change reaches (see `review`), rules' texts included?
- Are the rows in an order in which each can really be entered?

## At the end of the list

Offer to read the model again when everything is entered, and compare it with the list row by row: every row found by its id, copies and cardinalities in agreement, changed approved mappings in review, no mapping or calculation that lost its input, and the lines in «Model checks» before and after.
