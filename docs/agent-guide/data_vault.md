# Data Vault 2.0 read from the model

For questions about hubs, links, satellites and business keys. The logical model stays a business model: a Data Vault is **read** from it and from the sources, and the model is not reshaped to look like one. InfoMapper creates no Data Vault objects, so the names of hubs, links and satellites are always your proposal.

## Say what each part rests on

- **From the model:** keys, relationships, empty values, classifications, rules, definitions.
- **The method:** what Data Vault 2.0 says in general, as below.
- **Assumption:** names, how satellites are split, how often something changes, everything only the data can prove.

Say in the first sentences which decisions the proposal depends on. If a business key is still open, show the proposal with the key the model has now and name the alternative. Do not build everything on the key you prefer.

## Hubs

- A hub stands for a business object known by its **business key**: the identifier people use, stable, unique, filled, and shared by systems. Start from the attributes marked as business key and the columns classified `BK`: they are the modeller's decision.
- A technical id of one source is the weaker choice. It ties the hub to that system and changes when the system is replaced. It is right when there is no business key, or when the data proves that the business key is not unique or not filled. The business number then goes into a satellite, and other systems are matched later, in the Business Vault.
- That the model **allows** an empty value or duplicates does not prove that they **occur**. Give the query, name both choices with their consequence, recommend one, and let the person decide.
- Not every entity with a key is a hub. A small code list is a reference table. Something that exists only inside another object may be a dependent child.

## Links

- One link per relationship or event as the source delivers it, the unit of work. Do not split keys that arrive together in one row, and do not join keys that do not. A rental with its customer, its bike and its two stations is one link.
- A foreign key in a source row suggests a link when it points to a hub, not when it points to a reference table.
- Where a relationship can change over time, name the driving key and add an effectivity satellite.
- A link has no descriptive attributes. They go into a satellite on it.

## Satellites

- Split by source, by how often things change, and by sensitivity: personal data apart. The model rarely shows how often something changes, so that split is an **Assumption**.
- Several rows valid at once for one key make a multi-active satellite, with the attribute that tells them apart.
- The Raw Vault holds the source's values unchanged. Calculations, cleaning and matching between systems belong to the Business Vault, also when the logical model has them as a rule already.

## What InfoMapper adds

- Classifications record these decisions: on columns `BK`, `LK`, `DCK`, `DK`, `MAK`, `EFF`, `LDTS` and `RSRC`, on tables `T_HUB`, `T_LNK`, `T_SAT` and `T_REF`. They follow a decision; they are no reason for it.
- With «Data Vault 2.0 mode» on, a source table's panel shows a «Data Vault reading» made from its classifications and keys. The tools do not return it. It is a hint as well.
- A classification that is missing means only that nobody has set it.
