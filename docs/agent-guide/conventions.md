# Modelling conventions

General advice for a sound model. What the person has decided and the workspace's «Metadata conventions» come before it.

## Names

- Read `naming_rules` and `naming_conventions` in `get_model_overview` first, and follow them exactly.
- If the workspace says nothing, look at how the model already names things and keep to that. If there is no pattern, ask, with a recommendation.
- Whatever the style: an entity is singular and named after the business object; an attribute says what it holds, with its unit where one is needed (`distance_km`); a yes/no attribute reads as a statement.
- A foreign key has the name of the key it copies, or a role name where the role matters: `start_station_id` and `end_station_id`.
- An alias is another word the business uses for the same thing, not a repetition of the name. Which language it is in is the workspace's choice.

## Definitions

- **Entity:** what the business object is, what one row stands for, and where it comes from. "One ride of one customer, from its start to its end. One row per rental."
- **Attribute:** its business meaning, its unit, when it is empty, and special values.
- Not a definition: "TBD", the name repeated, a text copied from another attribute, a source comment pasted unread.
- Write them in the workspace's documentation language. An assumption inside a definition says that it is one.

## Keys

- The primary key matches what one row stands for. If it is not unique in the data, the entity is wrong, not the key.
- The business key is the identifier the business knows and uses, such as `Customer.customer_number`. It may differ from the primary key. It must be unique and filled; a value several rows share is an ordinary attribute.
- Which attribute is the business key is the person's decision. Show what the model says, recommend, and give a query that would prove it.
- A source column classified as business key that feeds an attribute without that mark needs a reason.
- An entity that connects others takes its identity from them: their keys together, plus one more attribute when the same combination can occur twice. The lines of a document need their line number.

## Empty values and cardinality

- A foreign key that must be filled means `"1"` on the parent's side of the relationship; one that may be empty means `0..1`.
- The definition agrees: "empty while the bike is out" and "never empty" cannot both be true.
- The logical model is not looser than the source without a reason. Making it stricter than the source is an **Assumption** until the data shows it.
- The logical model has no unknown members: a missing value is empty. A row for "unknown" belongs to a dimension. The exception is a value that has a meaning in the source; its definition says so.

## Doubled information

- A key to a parent beside a key to that parent's own parent can contradict itself. Drop one, or add a data quality rule that compares them.
- A value that arrives from two sources needs the leading source named in its definition and a data quality rule that compares the two.
- An attribute that is both mapped and calculated has two origins. Choose one.

## Dictionaries

- A dictionary has at least what identifies an entry and what a person reads: a code and a name. One with only an id is not finished.
- Load it from its own code table, not from the column of the table that uses it.
- **Many code lists in one source table:** each dictionary then needs a filter on the category, and InfoMapper has no field for a filter on a whole entity. Two ways, both with a cost: the filter in the rule of every mapping of that entity (complete, but repeated and easy to miss once), or only in the rule of the key's mapping with a sentence in the entity's definition (short, but the other mappings look unfiltered). Name both and let the person choose.

## Mappings from the sources

- **Complete in both directions.** Every logical attribute has a mapping or a calculation, or its definition says why it has no source. Every present source column is mapped, or its note says why it stays out.
- A mapping whose only input is `missing` or `retired` needs a decision.
- A key's mapping reads the column that points to the table which loads the entity the key belongs to. This catches two swapped columns, for example the start and the end station.
- `direct` only when the value is copied unchanged. Any conversion is a `transform` with a rule: trimming, a changed type, a date read from text, codes turned into words.
- **One form per business key.** Every mapping of the same business key, in every system and in every copy, gives the value in the same form: the same trimming, the same handling of leading zeros, the same treatment of empty text. Whether leading zeros matter is a question about the source.
- Everything a rule's text names is also an input of the mapping. Otherwise lineage misses it.
- When the source holds several rows for one, for example a file with several days, the choice of the row is written in the rule of the key's mapping and in the entity's definition.

### Types

- The type and length are large enough along the whole way: source, logical model, fact or dimension. A value that is cut off or does not fit is lost data.
- A whole number goes to `integer` only if the target's integer can hold every value; else to `decimal` with scale 0. An amount goes to `decimal`.
- A date that arrives as text needs a rule that names the format. The format is a fact about the source: read it in a note or ask, never guess it.
- A conversion that silently gives an empty value for bad input hides errors. It gets a data quality rule: whenever the source value is filled, the converted value is filled too.

### Rules in SQL

- Write them for the target platform. If neither the conventions nor the person name one, ask; until then use standard SQL and say so. Never use a function you are not sure the platform's version has.
- Qualify names where more than one table is read, and write a source column so that it cannot be mistaken for an attribute.
- Never invent a format, a code or a category number.

## Facts and dimensions

### Dimensions

- A surrogate key of its own, and the business key marked as such. A junk dimension has no business key.
- The history (SCD 0, 1, 2 or snapshot) is a decision of the business per dimension: ask "when this changes, must old reports still show the old value?"
- With SCD 2, a version needs its start, its end and a way to tell the current one. The person decides which values stand for "from the beginning" and "still valid", once for all dimensions.
- Every dimension has an unknown member unless its definition says why not. A value is typed only where the app's default does not fit: a business key, the dates of an SCD 2 version, any other attribute that must be filled.
- An attribute from a related entity, such as `Bike Model.bike_type` in `Dim Bike`, is a `lookup` through the relationship. If the relationship is missing in the logical model, that is the first thing to add. A way over several relationships is a `transform` that describes it.

### Facts

- First the grain, in one sentence: "One row per rental". Every key and every measure must be true at that grain, and the keys that identify a row must match it exactly.
- Every key to a dimension has a mapping or a calculation. When the dimension keeps history, the mapping's rule says which version is taken: the one valid on the fact's date, and the unknown member when none matches. That is a `transform`, since a `lookup` knows no dates.
- Descriptive texts belong to dimensions. The app allows a `lookup` in a fact; it usually means that an attribute is in the wrong place.
- The date a periodic snapshot is taken comes from the load, not from a source. Its definition says so.

### Measures

| Measure | Usually |
| --- | --- |
| an amount or a count in a transaction fact, such as `Fact Rental.price` | `additive` |
| a level or a balance in a periodic snapshot, such as the bikes docked at an hour | `semi`, with what it is not additive across: the date |
| a ratio, a rate, an average or a price per unit, such as `Fact Rental.price_per_km` | `non`; keep its parts as additive measures |

An aggregate has the dimensions of its base fact, or fewer. Its averages are calculated from its own sums.
