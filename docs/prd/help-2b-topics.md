# Help 2b, chapter C: the logical model (11 topics)

Status: **draft for Łukasz** (11 December 2026). Help 2 split further by Claude on 11 December (Łukasz: "Dobra, w takim
razie zaczynajmy"): Help 2b = the rest of chapter C (this file), Help 2c = the rest of chapter D. Same form as Help 1
(`claude/help-1-topics-v2.md`, "The form") and Help 2a; one canvas per term topic (the rule the help test holds since
slice 50). Written from `dev` at `37a5a64`; labels and messages read in the code (`entity-panel.tsx`,
`attribute-panel.tsx`, `relationship-panel.tsx`, `left-panel.tsx`, `canvas-host.tsx`, `conventions.tsx`,
`stereotypes-box.tsx`, `src/domain/model/stereotypes.ts`, `relationship-sentences.ts`, `aliases.ts`). **[CC: check]**
marks what CC confirms; **[seed]** what the example needs.

Chapter C's topics already active from Help 1: Calculated attribute, Keys and foreign key copies.

## The example's story for chapter C (to approve first)

**A finding first (fact):** no concept, entity or attribute in the example has a definition today, and no string has a
length. A logical model without definitions is the very thing these topics warn against, so the example gets them.

All of it dated **8 December, before the sign-off**, except where said, so Compare with *Stage 1 sign-off* keeps its nine
lines. [CC: confirm the date rule keeps Compare at nine]

| # | Addition | Why (topic) |
| --- | --- | --- |
| 1 | **Definitions** for the four concepts, the five core entities and their key and descriptive attributes (about 25), in the business's words (e.g. Rental: "One hire of one bike by one customer, from taking it at a station to returning it.") | C1 Concepts, C2 Entities, C3 Attributes |
| 2 | **Lengths** on string attributes matching their source columns (e.g. Customer.email String(120)) and on decimals precision and scale (Rental.price Decimal(8,2)); one **Custom** type: Station.geo_point `geography` (no source yet) | C3 Attributes and data types |
| 3 | **Aliases**: Customer → *Rider*, Station → *Dock*, Rental.duration_min → *Ride time (min)*; a canvas showing aliases | C5 Aliases |
| 4 | **Customer refers Customer** (a relationship to itself): CUSTOMER.REFERRED_BY mapped into a new attribute Customer.referred_by, a copy of Customer.customer_id (Foreign key), roles *Referrer* and *Referred customer*, cardinality 0..1 → 0..* | C8 A relationship to itself |
| 5 | **Weather** (stereotype *Context*, concept *Stations*): one row per district and day; attributes obs_date, district, temp_min_c, temp_max_c, precip_mm, wind_speed_kmh, each a direct copy from WEATHER.DAILY_WEATHER (approved by Sam); WIND_DIR stays not needed | C9 A Context entity |
| 6 | **City Mobility Report** (stereotype *Informative*, concept *Stations*): one row per station and month for the city; attributes station_code (a copy of Station.station_code, the paste of C4), month, rentals, revenue, avg_bikes_docked, rainy_days, permit_number; Station 1 → 0..* City Mobility Report "is reported in"; its figures mapped from source columns with transformation rules (e.g. rentals: "count of RENTAL rows whose START_STATION_ID is the station and START_TS in the month"); permit_number a made-up constant rule; status Approved by Sam except rainy_days In review | C10 An Informative entity |
| 7 | **Naming conventions** text in Metadata conventions (entities singular in Title Case, attributes in snake_case, units as suffix `_km`, `_min`, `_c`, `_mm`, keys `_id` and `_number`) | C11 Metadata conventions |
| 8 | A project **Learn: C The logical model** gains canvases: *Topic: Concepts* (the four concepts' entities, coloured), *Topic: Entities and stereotypes* (one entity of each stereotype: Customer Object, Rental Link, Bike Model Dictionary, Weather Context, City Mobility Report Informative), *Topic: Attributes* (Customer and Rental), *Topic: Copy and paste* (Station and City Mobility Report), *Topic: Aliases* (Customer, Station, Rental with aliases shown), *Topic: Relationships* (Customer, Rental, Bike, Station), *Topic: Roles* (Station and Rental: Start station, End station), *Topic: Self relationship* (Customer), *Topic: Context entity* (Weather and Station), *Topic: Informative entity* (City Mobility Report, Station and its sources) | one canvas per term topic |

**Deliberate gaps added** (each named by its topic): City Mobility Report.rainy_days In review (its rule reads another
entity's data: the limit C10 names); Station.geo_point with no source yet (C3's Custom type, no column feeds it).

**Help 1 and 2a stay true:** the additions touch no column or mapping those topics cite, except that lengths change some
type check lines (D1 quotes *"varchar(120) fits string."*): CC lists and updates every quoted line. [CC: check]

**The limit C10 names (fact, from the coverage map and `claude/ideas-to-append-after-slice-47.md`):** `Calculated from`
takes the same entity's attributes only, so City Mobility Report's lineage reaches source columns, not Rental or Weather.

---

### C1 Concepts and colours (`c_concepts`, term)

**Lead.** A concept groups the entities of one business subject (Customer, Rental, Fleet, Stations) and gives them a
colour, so a canvas and the object browser show at once where each entity belongs.

**The problem.** A model of a hundred entities read as one list is a phone book. People think in subjects: "everything
about the fleet", "everything about our customers". Without that grouping, ownership, scope and the first questions of a
new reader ("where do I start?") have no answer.

> **Rule of thumb.** A concept is a subject the business would put a person in charge of. Five to fifteen concepts for a
> warehouse; not one per entity.

**How to do it in InfoMapper.**
1. In the object browser's `Model` tab, `+` adds a concept (*"Concept name, then Enter"*). [CC: check the button]
2. A concept's `Concept options` menu: `New entity in {concept}`, `Rename` (or double-click), `Write a definition…` /
   `Edit definition…`, `Delete concept…`.
3. Write its definition: what the subject covers and what it does not.
4. Choose its colour in `Metadata conventions` under `Concept colours`. Cards, tree heads and frames take it.
5. Move an entity to another concept with its panel's `Concept` field.

**In the example.**
1. **Open the example on this topic.** → *Topic: Concepts*, nothing selected.
2. **Look at the cards.** → Four colours: blue Customer, teal Rental, pink Fleet, green Stations.
3. **Open the Model tab.** → The same four concepts as group heads, each with its entities and count.
4. **Open Customer's Concept options and Edit definition….** → *"People who hold an account and rent bikes …"* [seed]
5. **Select Bike Model.** → `Concept`: Fleet.

**Open in example:** *Topic: Concepts*, nothing selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A concept is deleted | Its entities are not deleted; the dialog says where they go [CC: check the dialog's text] |
| A concept has no definition | Its menu offers `Write a definition…` |
| An entity has no concept | It stands under its own head in the tree [CC: check] |

**Common mistakes.**
- **One concept per source system.** Concepts are business subjects; BOOKING's tables belong to Customer, Rental and
  Stations.
- **Colours chosen per canvas.** The colour belongs to the concept, everywhere; that is what makes it readable.

**Related topics.** Entities and stereotypes · The panels and the object browser · Metadata conventions · A concept's
definition (InfoCatalog).

### C2 Entities and stereotypes (`c_entities`, term)

**Lead.** An entity is a thing the business keeps data about; its stereotype says what kind of thing: Object, Link,
Dictionary, Context or Informative.

**The problem.** "Customer", "Rental", "Bike Model" and "City Mobility Report" are all entities, but they behave
differently: one has its own life, one connects others, one is a code list, one only reports. Treated alike, their keys,
history and loading are designed alike, and wrongly.

> **Rule of thumb.** Ask what gives the entity its identity: itself (Object), the things it connects (Link), a code
> (Dictionary), another object and a time (Context), or nothing of its own (Informative).

**How to do it in InfoMapper.**
1. Create an entity with the canvas's Entity tool, or `New entity in {concept}` in the object browser.
2. In its panel: `Name`, `Alias`, `Stereotype`, `Concept`, `Definition` (*"What this entity means for the business. Click
   to write it."*).
3. Choose the `Stereotype`; its definition shows under the fields:
   - `Object`: *"A business thing with its own identity and life cycle: customer, product, order."*
   - `Link`: *"Connects objects and takes its identity from them, e.g. an order line."*
   - `Dictionary`: *"A list of codes and their meanings (reference data)."*
   - `Context`: *"Describes another object in a given context or over time, e.g. a role or a changing set of
     attributes."*
   - `Informative`: *"Derived or reported information, not a business object of its own."*
4. The panel's head reads *Entity · {stereotype}*; the tree shows the stereotype after the name.
5. A workspace may add its own stereotypes in `Metadata conventions` (`Entity stereotypes`).

**In the example.**
1. **Open the example on this topic.** → *Topic: Entities and stereotypes*, Customer selected.
2. **Read the head and Stereotype.** → *Entity · Object*, and Object's definition under the fields.
3. **Select Rental, Bike Model, Weather and City Mobility Report in turn.** → Link, Dictionary, Context, Informative: one
   of each.
4. **Read Rental's Definition.** → *"One hire of one bike by one customer, from taking it at a station to returning
   it."* [seed]

**Open in example:** *Topic: Entities and stereotypes*, Customer selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A stereotype is changed | The head and the tree follow once saved |
| An own stereotype is removed | Its entities keep no stereotype; *"One undo step brings back the stereotype and every entity's."* |
| An entity is deleted | The delete dialog lists what goes with it [CC: check] |

**Common mistakes.**
- **Everything an Object.** Rental is a Link: its identity is a customer, a bike and a time, not its own.
- **A report modelled as an Object.** City Mobility Report has no life of its own; it is Informative.
- **No definition.** The name is not the meaning: "Rental" can be a contract, a ride or a payment.

**Related topics.** Concepts and colours · A Context entity · An Informative entity · Metadata conventions.

### C3 Attributes and data types (`c_attrs`, term)

**Lead.** An attribute is one fact the entity holds; its data type, with its length or precision, says what values it
can take, platform-neutral.

**The problem.** A logical type decides what the physical column will be and whether a source fits. "string" without a
length lets a 500-character value through review and breaks the load; a price without scale rounds money. The type check
against sources is only as good as the types you give.

> **Rule of thumb.** Give every string a length and every decimal a precision and scale; use the source's as a start.

**How to do it in InfoMapper.**
1. Add an attribute in the entity's panel (`Add attribute` in the card's menu, or drag a source column onto the card).
2. `Data type`: `string`, `integer`, `decimal`, `boolean`, `date`, `datetime`, `json`, `custom`, each with its line in
   the list (*"Text of any length."* …).
3. `Length` for string; `Precision` and `Scale` for decimal; for `custom`, the type's name (*"The type's name, e.g.
   uuid."*).
4. `Flags`: `Primary key`, `Foreign key`, `Business key`, `Personal data`, `Can be empty`.
5. `Definition`: *"What this attribute means for the business. Click to write it."*
6. `Position on the entity`: move it up or down (Ctrl ↑ ↓).

**In the example.**
1. **Open the example on this topic.** → *Topic: Attributes*, Customer.email selected.
2. **Read Data type.** → `string`, `Length` 120, flags *Personal data*. [seed]
3. **Select Rental.price.** → `decimal`, `Precision` 8, `Scale` 2.
4. **Select Station.geo_point on Topic: Context entity.** → `custom`, `geography`: a type the logical list does not have.
   No source feeds it yet. [seed]
5. **Click the line from CUSTOMER.EMAIL.** → The type check now compares lengths. [CC: the real line]

**Open in example:** *Topic: Attributes*, Customer.email selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A source column does not fit the type | The mapping's type check says why; the status bar counts a type problem |
| A copy follows its original | Its type, length, precision and scale are read-only: *"Follows …"* |
| `custom` is chosen | The type's name is free text; the type check cannot compare it [CC: check] |

**Common mistakes.**
- **"string" without a length.** It hides the decision the developer then makes alone.
- **A money amount as float.** Use decimal with a scale.
- **Units only in the definition.** Put them in the name (`distance_km`) as the conventions say.

**Related topics.** Keys and foreign key copies · Direct copy (the type check) · Copy and paste an attribute · Metadata
conventions.

### C4 Copy and paste an attribute (`c_copy`, term)

**Lead.** `Copy` an attribute and `Paste attribute "…"` into another entity: the copy follows its original's type and
personal data, and says where it was copied from.

**The problem.** The same fact appears in several entities: a station's code in the station and in the city's report.
Typed twice, the two drift: one is widened, the other is not. A copy that follows its original keeps them in step.

> **Rule of thumb.** Paste, do not retype: any attribute that means the same as another one somewhere else.

**How to do it in InfoMapper.**
1. In the attribute's row menu on the card, `Copy`.
2. In the other entity's card menu, `Paste attribute "…"`.
3. A copy of a primary key is flagged `Foreign key` at once; any other copy is a plain copy that follows.
4. The copy's panel: `Copied from` with a link; the original's: `Copies`.
5. `Stop following` makes the copy independent.

**In the example.**
1. **Open the example on this topic.** → *Topic: Copy and paste*, City Mobility Report.station_code selected.
2. **Read Copied from.** → Station.station_code; its type is read-only: *"Follows …"*.
3. **Click the link.** → Station.station_code: `Business key`, and under `Copies`, City Mobility Report.station_code.
4. **Compare with Rental.customer_id (Keys and foreign key copies).** → A copy of a primary key, flagged Foreign key;
   station_code is a copy of a business key: not flagged.

**Open in example:** *Topic: Copy and paste*, City Mobility Report.station_code selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The original's type changes | Every copy follows in the same step; one undo reverts all |
| You change a followed field on a copy | Refused: *"This attribute follows …. Use "Stop following" to change it."* |
| A primary key is pasted | The copy is flagged `Foreign key` |

**Common mistakes.**
- **Pasting to "save typing" a different meaning.** A copy says "the same fact"; a lookalike with another meaning should
  be a new attribute.
- **Stop following to fix a type quickly.** Fix the original instead; every copy follows.

**Related topics.** Keys and foreign key copies · Attributes and data types · Relationships and cardinality.

### C5 Aliases (`c_aliases`, term)

**Lead.** An alias is another name for an entity or attribute (a business word, a translation); a canvas can show
aliases instead of names.

**The problem.** The model's names follow conventions (`duration_min`); the business says "ride time"; the operations
team says "rider" for customer. One name cannot serve all audiences, and a second copy of the model for each would drift.

> **Rule of thumb.** The name is for the model and its conventions; the alias is for a reader. Show aliases on the canvas
> you present.

**How to do it in InfoMapper.**
1. In an entity's or attribute's panel, `Alias` (*"Another name, e.g. a translation"*).
2. On a canvas, `Names or aliases` in the toolbar: `Entity aliases`, `Attribute aliases`.
3. A card can show its alias or its name on its own (the card's menu). [CC: check]
4. Outside the canvas (panels, toasts, documents) the name stays primary.

**In the example.**
1. **Open the example on this topic.** → *Topic: Aliases*, Customer selected.
2. **Look at the cards.** → *Rider*, *Dock* and, in Rental, *Ride time (min)*: the canvas shows aliases.
3. **Read Customer's panel.** → `Name` Customer, `Alias` Rider: the panel keeps the name first.
4. **Open Names or aliases and turn Entity aliases off.** → Not offered: *"Only editors change what this canvas shows"*.
   [read-only example]

**Open in example:** *Topic: Aliases*, Customer selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A canvas shows aliases | An entity or attribute without one shows its name |
| A toast or question names a card | It uses the name |
| A reader opens the menu | *"Only editors change what this canvas shows"* |

**Common mistakes.**
- **An alias as the real name.** If the business never says "Customer", rename it; an alias is for a second audience.
- **Aliases on one canvas only, documents expecting them.** Documents print names. [CC: check whether a document can
  print aliases]

**Related topics.** Entities and stereotypes · Metadata conventions · Canvases and frames (Help 4).

### C6 Relationships and cardinality (`c_rels`, term)

**Lead.** A relationship says how two entities belong together, read both ways as sentences, with how many on each end.

**The problem.** "A rental has a customer" leaves out the important part: can a rental exist without one? can a customer
have many rentals? These answers decide keys, joins and the counts in every report.

> **Rule of thumb.** Read the two sentences aloud to the business. If they hesitate, the cardinality is wrong.

**How to do it in InfoMapper.**
1. Draw it from an entity's card: `Draw a relationship from this entity`, onto the other card.
2. In its panel: `Verb phrase` (e.g. *rents*), and the cardinality at each end: `0..1`, `Exactly 1`, `0..*`, `1..*`.
3. Read the two sentences the panel writes, e.g. *"Each Customer rents zero or more Rental."* and *"Each Rental belongs
   to exactly one Customer."*
4. Copy the key to make the foreign key (Keys and foreign key copies).
5. `Delete relationship` removes it, not the entities.

**In the example.**
1. **Open the example on this topic.** → *Topic: Relationships*, Customer rents Rental selected.
2. **Read the sentences.** → *"Each Customer rents zero or more Rental."* / *"Each Rental belongs to exactly one
   Customer."*
3. **Select Bike Model classifies Bike.** → A Dictionary on the "one" end.
4. **Select Bike is ridden in Rental.** → The same shape: a rental needs exactly one bike.

**Open in example:** *Topic: Relationships*, Customer rents Rental selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| No verb phrase | The sentence reads *"is related to"* |
| A relationship is deleted | *"Relationship deleted"*; the foreign key copy stays [CC: check] |
| An entity is deleted | Its relationships go with it, listed in the dialog [CC: check] |

**Common mistakes.**
- **Every end "0..*".** It reads as "anything goes"; decide each end.
- **A verb that only works one way.** "has" reads badly backwards; choose a verb that reads from the first entity.
- **Relationship without the key copy.** The model shows the line, but no attribute carries it.

**Related topics.** Relationship roles · A relationship to itself · Keys and foreign key copies · Relationships between
source tables.

### C7 Relationship roles (`c_roles`, term)

**Lead.** A role names what an entity is in one relationship, when the same two entities are related more than once.

**The problem.** A rental starts at a station and ends at a station. Two relationships between Station and Rental with
no names make two identical lines and two foreign keys nobody can tell apart.

> **Rule of thumb.** Two relationships between the same pair need two roles, and their keys say the role in their name.

**How to do it in InfoMapper.**
1. Draw each relationship.
2. In its panel, `Role of {entity}` (e.g. *Role of Station*: *Start station*).
3. The sentences add the role: *"Each Rental belongs to exactly one Station as Start station."*
4. Name the foreign key copies after the role: start_station_id, end_station_id.

**In the example.**
1. **Open the example on this topic.** → *Topic: Roles*, Station starts Rental selected.
2. **Read Role of Station.** → *Start station*.
3. **Select Station ends Rental.** → *End station*, and its key Rental.end_station_id.
4. **Read the sentences.** → *"… as Start station."* and *"… as End station."*
5. **Compare with InfoCube (Role-playing dimensions).** → The same roles reach Dim Station.

**Open in example:** *Topic: Roles*, Station starts Rental selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A role is given | The sentences end with *"as {role}"* |
| On a relationship to itself | The role fields read *"Role at the right end"* and *"Role at the top end"* |

**Common mistakes.**
- **Roles named after columns.** "end_station_id" is a key; "End station" is the role.
- **One relationship with a role, the other without.** Name both.

**Related topics.** Relationships and cardinality · Role-playing dimensions · Keys and foreign key copies.

### C8 A relationship to itself (`c_self`, term)

**Lead.** An entity related to itself: a customer referred by another customer, an employee and their manager.

**The problem.** Hierarchies and referrals live inside one entity. Modelled as a second entity ("Referrer"), the same
person is stored twice; not modelled at all, the source's REFERRED_BY column has nowhere to go.

> **Rule of thumb.** If both ends are the same kind of thing, it is one entity with a relationship to itself.

**How to do it in InfoMapper.**
1. In the entity card header's menu, `Relate to itself` (the relate button on the same card refuses: *"Pick a different
   entity, or use "Relate to itself" in the card's menu."*).
2. The line is a loop at the card's top right corner.
3. In the panel, `Role at the right end` and `Role at the top end`, and the cardinality of each end.
4. Copy the key into the same entity for the foreign key (e.g. referred_by).

**In the example.**
1. **Open the example on this topic.** → *Topic: Self relationship*, Customer refers Customer selected.
2. **Read the roles.** → *Referrer* and *Referred customer*; 0..1 and 0..*.
3. **Read the sentences.** → *"Each Customer refers zero or more Customer as Referred customer."* … [CC: the real lines]
4. **Select Customer.referred_by.** → `Copied from` Customer.customer_id, `Foreign key`, fed from CUSTOMER.REFERRED_BY.

**Open in example:** *Topic: Self relationship*, Customer refers Customer selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The relate button is used on the same card | *"Pick a different entity, or use "Relate to itself" in the card's menu."* |
| A relationship to itself | A loop on the card; no line on the overview |

**Common mistakes.**
- **A second entity for the other end.** One person, two rows.
- **Both ends "Exactly 1".** Then every customer needs a referrer, endlessly; one end is optional.

**Related topics.** Relationships and cardinality · Relationship roles · Keys and foreign key copies.

### C9 A Context entity (`c_context`, term)

**Lead.** An entity that describes something else in a given context or over time: weather in a district on a day, a
customer's role in a scheme.

**The problem.** Some data is not a business object, yet the business needs it next to its objects: weather explains
why rentals drop on rainy days. Forced into an Object it gets an identity it does not have; left out, the question "was
it the rain?" cannot be answered from the model.

> **Rule of thumb.** A Context entity's key is what it describes plus when or where: district and date.

**How to do it in InfoMapper.**
1. Create the entity and choose the stereotype `Context`.
2. Its key: the thing it describes and the context (here district and obs_date), both flagged `Primary key`.
3. Map its attributes from the source (here WEATHER.DAILY_WEATHER).
4. Relate it to what it describes, or say in its definition how it is joined when no key relationship exists.

**In the example.**
1. **Open the example on this topic.** → *Topic: Context entity*, Weather selected.
2. **Read the head and Definition.** → *Entity · Context*; *"The weather in one district of the city on one day …"*
   [seed]
3. **Read Attributes and their sources.** → Six attributes, each fed from DAILY_WEATHER; WIND_DIR is not needed.
4. **Select Station.district.** → The same district values: rentals meet the weather through the start station's
   district and the day, a join the definition states; there is no key relationship. [seed]

**Open in example:** *Topic: Context entity*, Weather selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The stereotype is Context | Its definition shows under the fields |
| Its attributes are mapped | The coverage of requirements that need them counts them [CC: check] |

**Common mistakes.**
- **Weather as an Object.** It has no life of its own; it describes a place and a day.
- **A key without the time.** "district" alone keeps one weather forever.

**Related topics.** Entities and stereotypes · An Informative entity · Importing sources · A dimension's history (SCD).

### C10 An Informative entity: a report (`c_informative`, term)

**Lead.** An entity for derived or reported information, e.g. a report the city requires, mapped from sources with
rules, not a business object of its own.

**The problem.** Reports with fixed formats (a regulator's, a city's) mix grains and sources: rentals, revenue, bikes
docked and rainy days per station and month. Modelled as Objects they pollute the model; kept outside it, nobody sees
which source columns they depend on, and a source change breaks them silently.

> **Rule of thumb.** Model the report as Informative, map it from sources with rules, and let impact analysis find it.

**How to do it in InfoMapper.**
1. Create the entity with the stereotype `Informative`; its definition says who receives it and how often.
2. Relate it to what it reports on (Station 1 → 0..* City Mobility Report) and copy the key (C4).
3. Map each figure from source columns with a `Transformation` rule (counts, sums, averages in words or SQL).
4. **The limit:** `Calculated from` reads only the same entity's attributes, so a figure built from Rental or Weather is
   mapped from their source columns, not calculated from those entities. Lineage then reaches source columns, not Rental
   or Weather.

**In the example.**
1. **Open the example on this topic.** → *Topic: Informative entity*, City Mobility Report selected.
2. **Read the head and Definition.** → *Entity · Informative*; *"The city's monthly report per station …"* [seed]
3. **Select rentals.** → Mapped from RENTAL.START_STATION_ID and RENTAL.START_TS with *"count of rentals starting at the
   station in the month"*, Approved.
4. **Select rainy_days.** → From DAILY_WEATHER, `In review`: it reads weather data joined by district, a rule the
   booking team must confirm. A deliberate gap.
5. **Select station_code.** → A copy of Station.station_code (Copy and paste).

**Open in example:** *Topic: Informative entity*, City Mobility Report selected.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A figure reads several columns | A transformation with every column as an input |
| A source column it reads changes | The change to resolve names the mapping; impact analysis lists the report |
| `Calculated from` is tried with another entity's attribute | Not offered: only the same entity's attributes |

**Common mistakes.**
- **A report as an Object.** It has no identity of its own beyond station and month.
- **Figures typed in a document only.** Without mappings, a source change breaks the report unseen.
- **Expecting lineage through Rental.** Today it reaches the source columns (the limit above).

**Related topics.** Entities and stereotypes · A Context entity · Transformation · Calculated attribute · Dependencies
and lineage.

### C11 Metadata conventions (`c_conventions`, guide)

**Lead.** The workspace's conventions in one place: classifications, entity stereotypes, concept colours and naming
conventions.

**Why it matters.** A model built by several people stays readable only if they name and classify alike. Conventions
written in a wiki are not where people work; in `Metadata conventions` they sit next to the model, and the app uses them:
stereotypes in entity panels, classifications in sources, colours on canvases.

> **Rule of thumb.** Agree the conventions before the second modeller joins; change them rarely, and say why.

**How to use it.**
1. On the workspace home, the `Metadata conventions` tab.
2. `Classifications`: for source tables and for source columns; built-in ones keep a code the app's rules read; add your
   own (*"New column classification, e.g. Hash candidate"*), optionally with a code.
3. `Entity stereotypes`: the five built-in and your own (*"New stereotype, e.g. Event"*), each with its definition.
4. `Concept colours`.
5. `Naming conventions`: plain text for the team.

**In the example.**
1. **Open the example on this topic.** → The example's `Metadata conventions` tab. [new place: a workspace tab, as M2]
2. **Read Classifications.** → The built-in lists and the own *GPS data*, used twice.
3. **Read Entity stereotypes.** → The five built-in with their definitions.
4. **Read Naming conventions.** → *"Entities: singular, Title Case. Attributes: snake_case, units as suffix …"* [seed]

**Open in example:** the example's `Metadata conventions` tab.

**Good to know.**
- **Renaming a built-in classification keeps it working:** the app reads its code.
- **The language of a new workspace** decides the built-in names; changing it later renames nothing.

**Related topics.** Classifications · Entities and stereotypes · Concepts and colours · Settings (Help 5).
