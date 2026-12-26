# Checking a model

## How to go about it

1. Read `get_model_checks`. It gives the app's own checks, and `not_finished` apart: what the model still lacks, which is normal while people are working on it. Take these results as they are and do not search for the same things again.
2. Then judge what no check can: meaning, grain, keys, definitions, and whether the layers tell the same story. The list below helps. Read `get_model_export` for the area in question.
3. Write one report, grouped by layer: the most serious first, one row per rule with all its elements. For each: what the model shows, why it matters, a proposal in words, and whether it is **From the model** or an **Assumption**.
4. If a recorded decision or a note explains a finding, say so and do not call it an error.
5. End with the open questions, each with your recommendation. Offer the list of changes in one line.

A question about a few elements gets an answer about those elements, not a review of the model.

**How serious:** *critical* means lost or wrong data, a rule that cannot run, a key that is not unique. *Important* means layers that disagree or lineage with a hole. *Minor* means names and documentation.

## What the app checks already

| Under | Groups in `get_model_checks` |
| --- | --- |
| Keys and relationships | `wrong`, `norel`, `nokey`, `lost`, `keysrc`, `optkey` |
| Attributes and names | `dup`, `names`, `bk` |
| Types and rules | `types`, `badrule`, `calc`, `dirrule` |
| Facts and dimensions | `facts`, `factkey`, `feeds`, `under`, `dimbk`, `unkval`, `nounk` |
| Not finished yet | `nosource`, `nodef`, `nopk`, `pkempty`, `dictid`, `semi` |

What these do **not** see:

- `types` compares a direct mapping's columns with the attribute, lengths included. A `transform` with a rule counts as converted, right or wrong. Between the logical model and a fact or dimension only the type is compared, never the length.
- `badrule` knows two mistakes in a `CASE`, nothing else about SQL.
- `norel` and `optkey` look at copies, `keysrc` at copies and primary keys. For a foreign key without `copy_of`, nobody has checked where its value comes from or whether a relationship is missing.
- `dictid` finds a dictionary with only keys; it does not ask for both a code and a name.
- `nodef` finds an empty definition, not a poor one.

## What needs your judgement

### Sources
- Does every table say what it holds, in its comment or its note? Does a file's note say how it is delivered?
- Is a primary key column missing, retired, or allowed to be empty?
- Are business keys, technical columns and personal data classified? In Data Vault mode the tables too.
- Is a present column neither mapped nor explained in its note? Is a column marked as not needed mapped after all?

### Logical model
- Can you say in one sentence what one row of the entity stands for? Does the primary key match that sentence?
- Is the business key really known to the business, unique and filled? What would prove it?
- Do the definition, «Can be empty» and the cardinality agree?
- Does the same thing exist twice under two names? Are two different things under one name?
- Is there a value for "unknown" in the logical model? Is there doubled information without a rule that compares it?

### Mappings
- Does the column mean what the attribute's definition says, not only fit its type?
- Do all mappings of one business key give the value in the same form?
- Is a filter that belongs to the whole entity in the rules where it is needed? Is the choice of one row out of several written down?
- Does a rule name something that is not an input?
- Can a conversion lose or empty a value without anybody noticing? Is there a data quality rule for it?

### Facts and dimensions
- Is every measure and every key true at the fact's grain?
- Do the keys identify exactly the row the grain describes?
- Does each measure's additivity fit what it measures and the fact's type?
- Does each dimension have the attributes its history needs?
- Are the types and lengths at least those of the logical attributes?
- Does a role say which date or which station is meant, when a dimension is used twice?

### Requirements
- Does a rule somebody mentions in a definition or a note exist as a requirement with a link?
- Does the coverage of an important requirement have gaps, and is the reason known?

## What a change reaches

Before you propose a change to an element, look at:

- **upstream:** the mappings into it and their columns;
- **downstream:** its copies, the calculations and mappings that read it, the facts and dimensions they feed (`get_lineage`);
- **rules:** every rule's text that names it, also where it is not an input. `find_elements` does not search rules: look for the name in the sections `mappings`, `cube` and `entities` (calculated attributes) of `get_model_export`. On a large model narrow it, and say what you did not search;
- **requirements** linked to it, and their coverage;
- **approval:** approved mappings that go back to review;
- **a decision:** who has to agree, if anybody.

Say it in a few lines, not as a list of everything you read.
