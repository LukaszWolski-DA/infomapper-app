# Help 3, chapter G: InfoCube (11 topics)

Status: **draft for Łukasz** (12 December 2026). Help 3 = the rest of chapter G (Łukasz, 12 December 00:15: "Kończymy cały
zakres Help a później Portfolio"). Same form as Help 1 (`claude/help-1-topics-v2.md`, "The form"), Help 2a, 2b and 2c; one
canvas per term topic; no line through a card (D-E5). Written from `dev` at `df8568c` (slice 52 tagged). Labels and
messages read in the code: `src/modules/infocube/app/sections.tsx`, `mapping-panel.tsx`, `feeds.tsx`,
`create-dimension-dialog.tsx`, `bus-matrix-dialog.tsx`; `domain/types.ts`, `keys.ts` (hints), `mappings.ts` (lookups),
`outriggers.ts`, `aggregates.ts`, `bus-matrix.ts`, `checks.ts`, `view.ts`, `unknown-member.ts`; the example's InfoCube seed
`src/modules/infocube/data/example.ts` and the logical seed `src/data/example/seed.ts`. **[CC: check]** marks what CC
confirms; **[seed]** what the example needs.

Chapter G's topics already active from Help 1: InfoCube (module), Fact type and grain, Measures and additivity, A
dimension's history (SCD), Role-playing dimensions, Unknown member.

## Findings from the code (facts)

1. **The example's InfoCube is one star:** Fact Rental (transaction, «One row per rental») with Dim Customer (SCD 2), Dim
   Bike (SCD 1), Dim Station (SCD 1, two roles) and Dim Date (SCD 0, two roles, no unknown member: a deliberate gap named
   on Unknown member and on Show on canvas and model checks). 19 dimensional mappings, all `Approved` by Sam.
2. **Already in the example and usable as they are:** two lookups (Dim Bike.model_name and bike_type through Bike Model →
   Bike, `When no match` «Unknown model» and «Unknown»); transformations into keys (date keys, surrogate key lookups);
   a calculated measure (Fact Rental.price_per_km, `Non-additive`, already Measures and additivity's example); surrogate
   keys not fed on purpose (InfoCube's module topic).
3. **Not in the example:** a periodic snapshot, an accumulating snapshot, a factless fact, an aggregate fact, a junk
   dimension, an outrigger; one fact only, so the bus matrix shows nothing conformed between facts.
4. **No source behind the new facts except one:** STATION_STATUS (DOCK_FEED) holds the docks' status, but no logical entity
   reads BIKES_DOCKED and DOCKS_FREE except City Mobility Report's rule. Repairs and maintenance visits have no source.
5. **Dimensional mappings read logical attributes only** (`cube_mapping_input` → a logical attribute). Every new fact
   therefore needs a logical entity first; a star cannot be fed straight from a source table.
6. **An outrigger is derived, never stored** (`outriggers.ts`): in a relationship between two dimensions, the "one" end is
   an outrigger of the other; many-to-many gives none. The panel then shows `Outrigger of` («from the relationship») and
   `Outriggers` («outrigger»), and `Used by` says «No fact uses it directly; it is reached through {dimension}.»
7. **An aggregate is a stored link** (`Aggregate of`, refused for itself and for a cycle) with the hint «{dimension} is not a
   dimension of {base}, its base. An aggregate has the base's dimensions or fewer.»
8. **The type hints** (`TYPE_HINTS`): a factless fact with measures; an additive measure in a periodic snapshot; an
   accumulating snapshot with fewer than two roles of one dimension; an aggregate's dimension its base lacks.
9. **H5.11 (8 December) chose the content:** Fact Station Availability (periodic, per station per hour, bikes docked
   semi-additive), Fact Bike Repair (accumulating: reported, repaired, back in the fleet), Fact Maintenance Visit
   (factless), Fact Rental Monthly (aggregate of Fact Rental), Dim Bike Model as an outrigger of Dim Bike, Dim Rental Flags
   as a junk dimension (helmet, payment type). Two of them clash with what the example became since; decisions D-G2 and
   D-G3 below.
10. **Dim Date has no unknown member** «every rental has dates». An accumulating snapshot has open repairs whose `Repaired`
    and `Back in fleet` dates are empty, so that reason stops being true (decision D-G4).

## The example's story for chapter G (to approve first)

All of it dated **8 December, before the sign-off**, so Compare with *Stage 1 sign-off* keeps its nine lines. [CC: confirm]

| # | Addition | Why (topic) |
| --- | --- | --- |
| 1 | **FLEET.xlsx gains two sheets**, the same in the first import and in the re-import of 9 December (so the re-import's changes stay as they are): **REPAIR** (REPAIR_ID PK, SERIAL_NO, REPORTED_ON date, REPAIRED_ON date, BACK_IN_FLEET_ON date, FAULT nvarchar(80), COST_EUR decimal(8,2)) and **VISIT** (VISIT_ID PK, STATION_CD varchar(6), VISIT_DATE date, VISIT_TYPE varchar(12)). | the accumulating snapshot and the factless fact need a source (finding 4) |
| 2 | **Three logical entities**, mapped from their sources, approved by Sam: **Station Status** (`Context`: «Describes another object … over time»; station_code a copy of Station.station_code, observed_at, bikes_docked, docks_free; from STATION_STATUS; Station 1 → 0..* «reports on»), **Bike Repair** (`Object`; repair_id, serial_number a copy of Bike's, reported_on, repaired_on, back_in_fleet_on, fault, cost; from REPAIR; Bike 1 → 0..* «is repaired in»), **Maintenance Visit** (`Object`; visit_id, station_code a copy, visit_date, visit_type; from VISIT; Station 1 → 0..* «is visited in»). No canvas of chapter C changes. | finding 5: a star reads the logical model only |
| 3 | **Fact Station Availability** (`Periodic`, «One row per station and hour, as the dock feed reported it»): station_key (Dim Station), snapshot_date_key (Dim Date, role «Snapshot date»), hour_of_day, bikes_docked and docks_free, both `Semi-additive`, `Not additive across` «Date». | G6 Periodic snapshot fact |
| 4 | **Fact Bike Repair** (`Accumulating`, «One row per repair, updated as the bike is repaired and back in the fleet»): bike_key, reported_date_key, repaired_date_key, back_date_key (Dim Date in three roles: Reported, Repaired, Back in fleet), repair_number, cost_eur (`Additive`), days_to_repair and days_out_of_fleet (`Additive`, transformations ⟦DATEDIFF(day, reported_on, repaired_on)⟧ …). | G7 Accumulating snapshot fact |
| 5 | **Fact Maintenance Visit** (`Transaction`, `Factless fact`, «One row per visit of the service team to a station»): station_key, visit_date_key (role «Visit date»), visit_number, visit_type; no measures. | G8 Factless fact |
| 6 | **Fact Rental Monthly** (`Transaction`, `Aggregate of` Fact Rental, «One row per start station and month»): start_station_key (Dim Station, role «Start station»), month_key (Dim Date, role «Month», its first day), rentals, revenue, ride_minutes (`Additive`, transformations over Rental), **avg_price** (`Calculated from` revenue and rentals, ⟦revenue / NULLIF(rentals, 0)⟧, `Non-additive`). | G9 Aggregate fact; G3 A calculated measure |
| 7 | **A junk dimension** (decision D-G3): **Dim Rental Flags** with rental_flags_key, status, round_trip and ride_length, from Rental's own attributes; Fact Rental gains rental_flags_key. | G5 Junk dimension |
| 8 | **An outrigger** (decision D-G2): **Dim Date as an outrigger of Dim Customer**: Dim Customer gains account_opened_date_key (Dim Date, a relationship Dim Date 1 → 0..* Dim Customer «opened on»), mapped from Customer.created_at. | G4 Outriggers |
| 9 | **Dim Date's unknown member** (decision D-G4): on, date_key ⟦-1⟧, calendar_date empty, a label «Not yet». | G7 (open repairs) |
| 10 | **Ten canvases** in *Learn: G InfoCube*, one per term topic: *Topic: Create a dimension*, *Dimensional mappings*, *Lookups*, *Calculated measure*, *Outriggers*, *Junk dimension*, *Periodic snapshot*, *Accumulating snapshot*, *Factless fact*, *Aggregate fact*; each with only what its walk-through selects, one row unless a line would cross a card; the project's canvases in the chapter's order (D-G1). | one canvas per term topic |

**Deliberate gaps:** none new. Dim Date leaves the list if D-G4 is (a). [CC: list every gap that changes]

**Help 1, 2a, 2b and 2c stay true; texts that change** [CC: list them all, as in slice 52]:
- The Overview's walk «FLEET (an Excel file) with BIKE and BIKE_MODEL» → also REPAIR and VISIT; the source counts in
  chapter B (Source systems and tables, Importing sources, the Data Vault reading).
- InfoCube's module topic: «One fact, four dimensions; Dim Station and Dim Date with two dots each» → five facts, five
  dimensions.
- Unknown member and Show on canvas and model checks, if Dim Date gets its unknown member (D-G4).
- Every `soon:` of chapter G in Help 1's related topics («Accumulating snapshot fact», «Aggregate fact», «Lookups», …)
  becomes a link.
- STATION_STATUS.BIKES_DOCKED and DOCKS_FREE read by Station Status: any text that names them unread.

---

### G1 Create a dimension from an entity (`g_createdim`, term)

**Lead.** `Create dimension from this…` on a logical entity's card makes a dimension in one step: a surrogate key, a copy of
each attribute you tick, and a direct mapping from the original into each copy.

**The problem.** A dimension is mostly a copy of a logical entity, plus a key of its own. Built by hand, attribute by
attribute, it takes an afternoon, names drift ("cust_nm" next to "customer_name"), and half the copies are never mapped,
so lineage stops at the star. Starting from the entity keeps the names, the types and the trace.

> **Rule of thumb.** Start every dimension from the logical entity it describes. Untick what reports will never filter or
> group by; add what the warehouse needs afterwards.

**How to do it in InfoMapper.**
1. On a logical entity's card, open the header's menu and choose `Create dimension from this…`. [CC: check where the menu
   item is, and what a Reader sees in the example]
2. The dialog «Create a dimension from {entity}» says: «The dimension gets a surrogate key and a copy of each ticked
   attribute, mapped from the original (direct, Draft). Nothing changes in {entity}.»
3. Check the `Name`: «Dim {entity}», numbered when the name is taken («Dim Product 2»).
4. Untick the attributes the dimension does not need; every attribute starts ticked. Each shows its type and «PK».
5. `Create dimension`. The new card stands to the right of the entity's, selected and centred; one undo step.
6. Then decide its history, its unknown member and, for each Draft mapping, its status.

**In the example.**
1. **Open the example on this topic.** → *Topic: Create a dimension*, Station and Dim Station side by side, Dim Station
   selected.
2. **Read Dim Station's attributes.** → station_key, then station_code, station_name and district: the key the dimension
   adds and three copies. geo_point was left unticked: no report groups by a point on the map.
3. **Select Dim Station.station_key.** → «Not fed yet…» under `Comes from the logical model`: the warehouse makes the key,
   so nothing in the model feeds it. On purpose.
4. **Select Dim Station.station_name.** → `Comes from the logical model`: Station.station_name, a direct copy, `Approved`:
   what the dialog made as a Draft, approved by Sam since.
5. **Select Station.station_name.** → `Feeds facts and dimensions`: Dim Station.station_name. The trace runs both ways.
6. **Read Dim Station's card.** → «3 of 4 attributes fed from the logical model». [CC: the card's words]

**Open in example:** *Topic: Create a dimension*, Dim Station.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The dialog opens | Name «Dim {entity}», numbered when taken; every attribute ticked |
| The typed name is taken | InfoMapper's duplicate-name warning under the field; the create still runs [CC: check] |
| `Create dimension` | One undo step: the dimension, its surrogate key, the copies, a `Draft` direct mapping into each, the card right of the original's |
| The original entity | Unchanged |
| InfoCube is off | The menu item is not there [CC: check] |

**Common mistakes.**
- **Copying every attribute "just in case".** Technical columns and free text make the dimension wide and the reports
  slow. Untick them.
- **Using the logical key as the dimension's key.** The surrogate key lets the dimension keep history (SCD 2) and an
  unknown member; the business key stays as an ordinary attribute.
- **Leaving the Draft mappings as they are.** Until approved they cover nothing (Statuses).

**Related topics.** Dimensional mappings and "fed" · A dimension's history (SCD) · Unknown member · InfoCube.

---

### G2 Dimensional mappings and "fed" (`g_feeds`, term)

**Lead.** A dimensional mapping says which logical attributes a fact's or a dimension's attribute is built from. An
attribute with one is **fed**; the card counts them: «{n} of {m} attributes fed from the logical model».

**The problem.** A star built next to the model, by hand, loses its link to the sources: nobody can say which logical
attribute, and so which source column, a report figure comes from. Dimensional mappings keep the chain source → logical
model → star, so lineage and impact analysis run through to the report.

> **Rule of thumb.** Every attribute of a fact or a dimension is fed from the logical model, except what the warehouse makes
> itself: surrogate keys and generated calendars.

**How to do it in InfoMapper.**
1. Select a fact's or a dimension's attribute. `Comes from the logical model` lists its mappings, or «Not fed yet…».
2. `Add a logical attribute` and choose it; or draw from a logical attribute's row to the dimensional one on the canvas.
   [CC: check the drag]
3. In the mapping's panel choose `How the value is carried`: `Direct copy`, `Transformation` (a rule, one or more inputs
   under `Reads from the logical model`) or `Lookup` (Lookups).
4. Give it a `Status`, as an InfoMapper mapping: `Draft`, `In review`, `Approved`.
5. A logical attribute's panel lists `Feeds facts and dimensions`; a fact's or a dimension's panel lists `Fed from
   concepts`: «From {entities} (mappings in any status)».

**In the example.**
1. **Open the example on this topic.** → *Topic: Dimensional mappings*, Rental and Fact Rental, Fact Rental.price selected.
2. **Read `Comes from the logical model`.** → Rental.price, `Direct copy`, `Approved`.
3. **Click Fact Rental.start_date_key.** → `Transformation` from Rental.start_time: ⟦CONVERT(int, FORMAT(start_time,
   'yyyyMMdd'))⟧. A key built by a rule.
4. **Click Fact Rental.customer_key.** → `Transformation` from Rental.customer_id: «Look up customer_key in Dim Customer by
   customer_id, the version valid at start_time». A key found in another dimension is a rule, not a Lookup (Lookups).
5. **Select Fact Rental.** → `Fed from concepts`: Rental. [CC: the fold's rows]
6. **Select Rental.price.** → `Feeds facts and dimensions`: Fact Rental.price, and, since Help 3, Fact Rental Monthly's
   revenue. [seed]

**Open in example:** *Topic: Dimensional mappings*, Fact Rental.price.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| An input is a logical attribute | Only logical attributes; a source column cannot feed a star directly |
| `Direct copy` or `Lookup` with more than one input | Refused (a lookup: «A lookup reads one attribute, the dictionary's value. Remove the others first.») |
| A direct copy whose types differ | Its row is marked [CC: the mark's words] |
| An approved feed's input changes type in the logical model | Model check «Approved feeds broken by the logical model» |
| An approved feed reads a logical attribute with no approved source mapping | Model check «Approved feeds over logical attributes not yet covered» |
| An input's logical attribute is deleted | The mapping goes with it [CC: check «goes whole»] |
| A document is made | The source-to-target and the dimensional model sections print the feeds [CC: check] |

**Common mistakes.**
- **Feeding a dimension from a source table "because it is faster".** The app does not allow it, for a reason: model the
  value in the logical model first, then copy it.
- **Approving a feed over an unapproved logical mapping.** The model check «… not yet covered» will say so: the star is
  only as trusted as the model under it.
- **Feeding the surrogate key.** The warehouse makes it; a mapping into it suggests the source has one.

**Related topics.** Several inputs · Lookups · Create a dimension from an entity · Statuses.

---

### G3 Lookups (`g_lookups`, term)

**Lead.** A lookup copies a value from a dictionary into a dimension through a logical relationship: Dim Bike takes the
model's name from Bike Model, found by the bike's model code.

**The problem.** Reports filter by "e-bike or classic", but Bike stores only a model code. Writing the join in every report
repeats it and gets it wrong once; writing it as a free-text rule hides which relationship it uses and what happens when
the code is missing. A lookup names the relationship and the value for "no match".

> **Rule of thumb.** A label from a dictionary is a lookup. A key found in another dimension is a transformation rule.

**How to do it in InfoMapper.**
1. Feed the dimension's attribute from the dictionary's attribute (Bike Model.model_name).
2. In the mapping's panel choose `How the value is carried`: `Lookup`.
3. `Through relationship`: choose the dictionary's relationship («Bike Model → Bike (classifies)»). With one candidate it
   is chosen for you.
4. `When no match`: the value for an empty or unknown code, the same as the dimension's unknown member («Unknown model»).
5. Read the sentence under it: «Each {entity} row finds its {dictionary} by {key} and takes {value}; when the code is empty
   or has no match, the value is “{default}”.»

**In the example.**
1. **Open the example on this topic.** → *Topic: Lookups*, Bike Model, Bike and Dim Bike; the mapping into Dim
   Bike.model_name selected.
2. **Read `How the value is carried`.** → `Lookup`, `Through relationship` Bike Model → Bike (classifies).
3. **Read the sentence.** → «Each Bike row finds its Bike Model by model_code and takes model_name; when the code is empty
   or has no match, the value is “Unknown model”.» [CC: exact sentence]
4. **Click Dim Bike.bike_type.** → The same relationship, `When no match` «Unknown».
5. **Select Dim Bike, read Unknown member.** → model_name ⟦Unknown model⟧: the same text as the lookup's, so reports show
   one kind of unknown.

**Open in example:** *Topic: Lookups*, the mapping into Dim Bike.model_name.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A lookup has more than one input | Refused: «A lookup reads one attribute, the dictionary's value. Remove the others first.» |
| No relationship is chosen | Refused: «Choose a relationship of {entity}.» |
| The dictionary has no relationship | «{entity} has no relationship to another entity. Draw one in the logical model first.» |
| The relationship is deleted | «The relationship it went through is gone. Choose another.»; the delete warns first: «the lookup of {target} loses its relationship» |
| The relationship or `When no match` changes | An approved lookup goes back to review |
| `When no match` is empty | The placeholder shows the unknown member's value: «{value} (the unknown member's value)» |

**Common mistakes.**
- **A lookup for a key.** Finding Dim Customer's customer_key by customer_id is a rule in Fact Rental, not a lookup into a
  dictionary.
- **Two words for unknown.** «n/a» in the lookup and «Unknown model» in the unknown member give reports two buckets.
- **A free-text rule instead of a lookup.** ⟦JOIN BIKE_MODEL ON …⟧ in a rule hides the relationship from impact analysis.

**Related topics.** Unknown member · Dimensional mappings and "fed" · Relationships and cardinality.

---

### G4 A calculated measure (`g_calcmeasure`, term)

**Lead.** A measure the fact computes from its own measures, with `Calculated from`: average price from revenue and
rentals. It is never summed; the sums of its inputs are.

**The problem.** Averages and rates are what the business asks for, and the easiest to get wrong. Stored per row and summed
in a report, an average of averages gives a number that looks right and is not. Calculated from additive measures, with the
rule in the model, every report gets the same answer.

> **Rule of thumb.** Sum the parts, then divide. A calculated measure is `Non-additive`, and its inputs are additive.

**How to do it in InfoMapper.**
1. Add the fact's attribute (avg_price) and turn on `Measure`; choose `Non-additive`.
2. `Calculated from`: pick its inputs among the fact's own attributes (revenue, rentals) and write the rule.
3. Read the line under the rule: «Every input is mapped.» or «Not yet: … is not mapped.» [CC: check for a dimensional fact:
   "fed"?]
4. Do not feed it with a dimensional mapping as well: calculated and fed is a warning.

**In the example.**
1. **Open the example on this topic.** → *Topic: Calculated measure*, Fact Rental Monthly.avg_price selected.
2. **Read `Calculated from`.** → revenue and rentals: ⟦revenue / NULLIF(rentals, 0)⟧.
3. **Read `Measure` and `Additivity`.** → On, `Non-additive`.
4. **Click revenue and rentals.** → Both `Additive`, fed from Rental by rules (Aggregate fact).
5. **Compare with Fact Rental.price_per_km** (Measures and additivity). → The same idea one row lower: a ratio per rental,
   from price and distance_km.

**Open in example:** *Topic: Calculated measure*, Fact Rental Monthly.avg_price.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| An input is chosen | Only the same fact's attributes; one calculated from this one cannot be chosen |
| It is also fed | A warning: «A calculated attribute takes its value from its inputs. Keep the calculation or the mapping, or say in the rule why both.» |
| A document is made | The dimensional model section prints the rule [CC: check] |

**Common mistakes.**
- **A ratio marked additive.** Summed over stations, average prices add up to nonsense.
- **Averaging the averages.** The month's average price is total revenue over total rentals, not the mean of daily averages.
- **Inputs from another fact.** A calculation reads its own fact; bring the figures into one fact first (an aggregate).

**Related topics.** Measures and additivity · Calculated attribute · Aggregate fact.

---

### G5 Outriggers (`g_outriggers`, term)

**Lead.** A dimension referenced by another dimension rather than by a fact: Dim Customer points to Dim Date for the day the
account was opened. InfoMapper derives it from the relationship; you do not mark it.

**The problem.** "Customers by the month they joined" needs a date attribute in Dim Customer. Copying year, month and
quarter into the customer row repeats the calendar; pointing to the date dimension reuses it. But a dimension that hangs
off another one is easy to miss: no fact uses it directly, and it looks unused.

> **Rule of thumb.** Use an outrigger when a dimension needs a whole other dimension (a date, a geography). For one or two
> labels, copy them in instead (a lookup).

**How to do it in InfoMapper.**
1. Give the dimension a key attribute for the other dimension (account_opened_date_key) and mark it `Foreign key`.
2. Draw a relationship between the two dimensions: the other one on the "one" end.
3. Read the panels: the referenced dimension shows `Outrigger of` (each with «from the relationship») and the sentence
   «A dimension referenced by another dimension, not by a fact. It follows from the relationship.»; the referencing one
   shows `Outriggers`.
4. Feed the key as any key, by a rule (⟦CONVERT(int, FORMAT(created_at, 'yyyyMMdd'))⟧).

**In the example.**
1. **Open the example on this topic.** → *Topic: Outriggers*, Dim Customer and Dim Date, Dim Date selected.
2. **Read `Outrigger of`.** → Dim Customer, «from the relationship».
3. **Read `Used by`.** → Fact Rental as Start date and End date, and the other facts: Dim Date is both a fact's dimension and
   an outrigger. [CC: the list]
4. **Select Dim Customer.** → `Outriggers`: Dim Date.
5. **Click Dim Customer.account_opened_date_key.** → Fed from Customer.created_at by a rule.

**Open in example:** *Topic: Outriggers*, Dim Date.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| A relationship joins two dimensions | Its "one" end is an outrigger of the other; one-to-one: the relationship's first end |
| Many-to-many | No outrigger (a bridge, not modelled yet) |
| A dimension only an outrigger | `Used by`: «No fact uses it directly; it is reached through {dimension}.» |
| The card | Its role adds «outrigger of {dimension}» [CC: check the card's title] |
| The bus matrix | Shows facts and dimensions only; an outrigger appears in its column only for the facts that use it directly [CC: check] |

**Common mistakes.**
- **Snowflaking every attribute.** An outrigger per label makes every report a chain of joins; copy small labels in.
- **An outrigger without a role.** Dim Date as "opened on" and as a fact's "Start date" are different meanings; name them.
- **Forgetting history.** A Type 2 customer pointing to a date keeps the date of that version.

**Related topics.** Lookups · Role-playing dimensions · The bus matrix.

---

### G6 Junk dimension (`g_junk`, term)

**Lead.** One small dimension that gathers a fact's flags and short codes, so the fact carries one key instead of many
columns of yes and no.

**The problem.** A rental has a status, whether it ended where it began, and how long it was in bands. As columns of the
fact they bloat every row; as three tiny dimensions they add three keys. A junk dimension holds every combination once, and
reports still filter by each flag.

> **Rule of thumb.** Flags and short codes with a handful of values, describing the event and nothing else: a junk
> dimension. Anything with a meaning of its own (a bike, a station) is a real dimension.

**How to do it in InfoMapper.**
1. Create a dimension with the flags as attributes and a surrogate key.
2. Select it; under `Kind` choose `Junk`: «Low-cardinality flags and indicators gathered in one dimension instead of many
   small ones on the fact.»
3. Feed each flag from the logical model; usually rules (a band from a number, yes or no from a comparison).
4. Relate it to the fact and add the fact's key, as for any dimension.
5. Usually `History` `Keep` (0): a combination never changes.

**In the example.**
1. **Open the example on this topic.** → *Topic: Junk dimension*, Dim Rental Flags selected.
2. **Read `Kind`.** → `Junk`, with its sentence.
3. **Click status, round_trip and ride_length.** → status a direct copy of Rental.status; round_trip ⟦start_station_id =
   end_station_id⟧; ride_length ⟦'short' under 15 minutes, 'medium' to 60, 'long' above⟧. [seed: the rules' words]
4. **Select Fact Rental.** → `Dimensions`: Dim Rental Flags with rental_flags_key, beside the others.
5. **Read the card's role.** → «Dimension · Junk».

**Open in example:** *Topic: Junk dimension*, Dim Rental Flags.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| `Kind` | `Standard` («A dimension of one business object or topic.») or `Junk` |
| The card and the bus matrix | The role reads «Junk dimension» [CC: check] |
| Everything else | As any dimension: history, unknown member, keys |

**Common mistakes.**
- **A junk dimension of real things.** A station is not a flag; it needs its own dimension and history.
- **Free text in a junk dimension.** Every distinct comment becomes a row: the dimension grows like the fact.
- **Flags left on the fact as well.** One place for each flag.

**Related topics.** Fact type and grain · Dimensional mappings and "fed" · Unknown member.

---

### G7 Periodic snapshot fact (`g_periodic`, term)

**Lead.** A fact with one row per period and per thing measured, whether anything happened or not: how many bikes stood at
each station every hour.

**The problem.** Rentals tell what happened; they cannot tell how full a station was at eight in the morning. Levels and
balances are measured at points in time, and summed over time they mean nothing: 20 bikes at eight and 20 at nine are not 40
bikes. A periodic snapshot records the level, and its measures say they may not be summed across the period.

> **Rule of thumb.** Ask "how much is there at the end of each period?". The answer is a periodic snapshot, and its levels
> are semi-additive across the date.

**How to do it in InfoMapper.**
1. Select the fact; `Fact type`: `Periodic`: «One row per period and its dimensions (e.g. a month-end balance), whether or
   not anything happened.»
2. Write the `Grain` with the period: «One row per station and hour».
3. Relate it to the date dimension (a role such as «Snapshot date») and to what is measured.
4. Each level is a `Measure`, `Semi-additive`, `Not additive across` «Date».
5. Read `Hints`: an additive measure in a periodic snapshot gets «{measure} is additive. In a periodic snapshot, balances
   and levels are usually semi-additive across the date.»

**In the example.**
1. **Open the example on this topic.** → *Topic: Periodic snapshot*, Station Status, Fact Station Availability, Dim Station
   and Dim Date; the fact selected.
2. **Read `Fact type` and `Grain`.** → `Periodic`, «One row per station and hour, as the dock feed reported it».
3. **Click bikes_docked.** → `Semi-additive`, `Not additive across` «Date»: summed over stations it is the bikes in the
   city at that hour; summed over hours it is nothing.
4. **Click hour_of_day.** → Not a measure: «Not a measure: a degenerate dimension or a descriptive value of the fact.»
5. **Read `Hints`.** → «Nothing to check: grain, keys and measures look complete.»
6. **Select Station Status.** → The logical entity under it, `Context`, fed from STATION_STATUS: the star reads the model,
   not the feed.

**Open in example:** *Topic: Periodic snapshot*, Fact Station Availability.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| `Periodic` with an additive measure | The hint above, per measure |
| The card | Its role reads «Fact · Snapshot»; the title «Periodic snapshot fact» |
| A document is made | The dimensional model section prints the type and the grain |

**Common mistakes.**
- **Additive levels.** Summing bikes_docked over a month gives "bike-hours" nobody asked for.
- **A snapshot only when something changed.** That is a transaction fact of changes; the snapshot has a row every period.
- **The period missing from the grain.** «One row per station» hides that there is one per hour.

**Related topics.** Fact type and grain · Measures and additivity · Accumulating snapshot fact · A Context entity.

---

### G8 Accumulating snapshot fact (`g_accumulating`, term)

**Lead.** A fact with one row per run of a process, updated as it passes its milestones: a bike repair, from reported to
repaired to back in the fleet.

**The problem.** "How long are bikes out of service?" needs the start and the end of each repair on one row. As
transaction rows (one per event) the dates sit on different rows and every report has to pair them again. An accumulating
snapshot keeps the process on one row, with a date per milestone and the durations between them.

> **Rule of thumb.** A process with a known start, known milestones and an end: one row per run, one date role per
> milestone, rows updated as they move.

**How to do it in InfoMapper.**
1. `Fact type`: `Accumulating`: «One row per process instance (e.g. an order), updated as it passes its milestones; usually
   several dates.»
2. Relate the date dimension once per milestone, each with its role (Reported, Repaired, Back in fleet).
3. Add the durations as measures, fed by rules (⟦DATEDIFF(day, reported_on, repaired_on)⟧).
4. Decide what an open run's empty dates point to: the date dimension's unknown member (D-G4).
5. Read `Hints`: with fewer than two roles of one dimension, «An accumulating snapshot usually carries several dates of its
   process: a date dimension in several roles.»

**In the example.**
1. **Open the example on this topic.** → *Topic: Accumulating snapshot*, Bike Repair, Fact Bike Repair, Dim Bike and Dim
   Date; the fact selected.
2. **Read `Fact type` and `Grain`.** → `Accumulating`, «One row per repair, updated as the bike is repaired and back in the
   fleet».
3. **Read `Dimensions`.** → Dim Bike, and Dim Date three times: Reported, Repaired, Back in fleet.
4. **Click days_to_repair.** → `Additive`, a rule over Bike Repair's dates.
5. **Click repaired_date_key's rule.** → ⟦… -1 while the repair is open⟧: the row points to Dim Date's unknown member «Not
   yet» until the bike is repaired. [seed]

**Open in example:** *Topic: Accumulating snapshot*, Fact Bike Repair.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| `Accumulating` with fewer than two roles of one dimension | The hint above |
| The card | «Fact · Accumulating»; the title «Accumulating snapshot fact» |
| The bus matrix | Dim Date with three dots in the fact's row |

**Common mistakes.**
- **A transaction fact per milestone.** Three tables and a self-join in every report.
- **No row for "not yet".** An open repair's empty date finds no date row and drops out of every count.
- **Treating it as write-once.** Its rows change; a load that only inserts duplicates each repair.

**Related topics.** Fact type and grain · Role-playing dimensions · Unknown member · Periodic snapshot fact.

---

### G9 Factless fact (`g_factless`, term)

**Lead.** A fact with no measures: each row records that something happened. Its measure is counting rows.

**The problem.** The service team visits stations: "Which stations were not visited last month?" There is no amount to
store, so the visits do not look like a fact, and they end up in a spreadsheet. A factless fact puts them in the star,
with the same station and date dimensions as everything else.

> **Rule of thumb.** If the question is "how many times" or "which ones did not", the fact may need no measure at all.

**How to do it in InfoMapper.**
1. Select the fact and turn on `Factless fact`: «It records that something happened, or could happen, with no amounts:
   counting its rows is its measure.»
2. Write the grain («One row per visit of the service team to a station»).
3. Relate its dimensions; keep descriptive values (a visit's number, its type) as attributes, not measures.
4. `Measures` then reads «None: a factless fact. Count its rows.»

**In the example.**
1. **Open the example on this topic.** → *Topic: Factless fact*, Maintenance Visit, Fact Maintenance Visit, Dim Station and
   Dim Date; the fact selected.
2. **Read `Factless fact`.** → On, with its sentence.
3. **Read `Measures`.** → «None: a factless fact. Count its rows.»
4. **Click visit_type.** → Not a measure: a degenerate dimension.
5. **Read the card's role.** → «Fact · Factless». [CC: check]

**Open in example:** *Topic: Factless fact*, Fact Maintenance Visit.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| `Factless fact` on with measures | A hint: «It is marked factless but has measures: {measures}. Turn off one or the other.» |
| `Factless fact` off without measures | «None yet. Open a numeric attribute and turn on Measure.» |
| The title | «… fact, factless» |

**Common mistakes.**
- **A column "count = 1" as a measure.** It adds nothing a row count does not give.
- **Factless by accident.** A fact without measures and without the switch looks unfinished; say it is deliberate.
- **Missing the "did not happen" question.** Stations not visited are the dimension's rows without a fact row: keep the
  station dimension complete.

**Related topics.** Fact type and grain · Measures and additivity.

---

### G10 Aggregate fact (`g_aggregate`, term)

**Lead.** A fact that summarises another at a coarser grain: Fact Rental Monthly holds rentals and revenue per start station
and month, built from Fact Rental.

**The problem.** The city's monthly figures read millions of rentals every time. An aggregate stores them once per station
and month. But an aggregate must stay a summary of its base: with a dimension the base does not have, or a different rule,
it starts to disagree with it, and two reports show two revenues.

> **Rule of thumb.** An aggregate has its base's dimensions or fewer, and the same measures summed. Anything new belongs in
> the base first.

**How to do it in InfoMapper.**
1. Select the fact; `Aggregate of`: choose its base (`Not an aggregate` by default).
2. The sentence says: «It summarises {base} at a coarser grain: its dimensions should be {base}'s or fewer.»
3. The base lists it under `Aggregated by`, with its grain.
4. Feed its measures with rules that sum the base's, and calculate ratios after (A calculated measure).
5. Read `Hints`: a dimension the base does not have gets «{dimension} is not a dimension of {base}, its base. An aggregate
   has the base's dimensions or fewer.»

**In the example.**
1. **Open the example on this topic.** → *Topic: Aggregate fact*, Fact Rental, Fact Rental Monthly, Dim Station and Dim
   Date; Fact Rental Monthly selected.
2. **Read `Aggregate of`.** → Fact Rental, and the sentence.
3. **Read `Grain` and `Dimensions`.** → «One row per start station and month»; Dim Station as Start station, Dim Date as
   Month: two of Fact Rental's dimensions.
4. **Click revenue.** → A rule over Rental: ⟦Sum of price over the month's rentals that started at the station⟧. [seed]
5. **Select Fact Rental.** → `Aggregated by`: Fact Rental Monthly, «One row per start station and month».

**Open in example:** *Topic: Aggregate fact*, Fact Rental Monthly.

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| The fact itself is chosen | Refused: «A fact is not an aggregate of itself.» |
| Something else than a fact | Refused: «Choose a fact as the base.» |
| A cycle | Refused: «{base} is an aggregate of {fact}, so {fact} cannot be an aggregate of it.» |
| A dimension the base lacks | The hint above |
| The base is deleted | The link is cleared with it |
| The card | «Fact · Aggregate»; the title «…, aggregate of {base}» |

**Common mistakes.**
- **A new dimension in the aggregate.** Weather by month in the aggregate but not in Fact Rental: the two disagree.
- **Averages stored in the aggregate.** Store sums and counts; calculate the average (A calculated measure).
- **Mixing grains in one fact** instead of an aggregate: monthly rows next to single rentals double every sum.

**Related topics.** A calculated measure · Fact type and grain · The bus matrix · An Informative entity (the logical report
that needs the same figures).

---

### G11 The bus matrix (`g_busmatrix`, guide)

**Lead.** A table of facts against dimensions: which dimension each fact uses, in which roles, and which dimensions are
shared. The plan of a data warehouse on one screen.

**The problem.** Reports compare across processes: rentals and repairs per bike, availability and visits per station. That
only works when the facts share the same dimensions, meaning the same thing. Seen fact by fact, a missing or a duplicated
dimension goes unnoticed; seen in a matrix, it shows as an empty cell or a second Dim Station.

> **Rule of thumb.** Read it by column: a dimension with several dots is conformed and must mean the same everywhere.

**How to do it in InfoMapper.**
1. In the object browser's `Cube` tab, `Bus matrix` («Facts × dimensions») opens it on the whole screen.
2. Rows: facts with their grain («no grain» in orange). Columns: dimensions with their history and how many facts use them
   («conformed» or «unused»).
3. A dot per relationship: «● the fact carries the dimension's key · ○ related, key missing». Its tooltip: «{fact} uses
   {dimension} as {role}: {key}».
4. Click a name or a dot to open it. `← Back` returns to the canvas.

**In the example.**
1. **Open the example on this topic.** → The Bus matrix of the example, on the whole screen. [CC: check the place can be
   opened from a link; else the Cube tab of Learn: G with the step "Press Bus matrix"]
2. **Read the rows.** → Five facts: Fact Rental, Fact Station Availability, Fact Bike Repair, Fact Maintenance Visit, Fact
   Rental Monthly, each with its grain.
3. **Read Dim Date's column.** → A dot in every row; three in Fact Bike Repair's (Reported, Repaired, Back in fleet), two in
   Fact Rental's: conformed.
4. **Read Dim Station's column.** → Rental (two), Station Availability, Maintenance Visit, Rental Monthly: the stations mean
   the same in all four.
5. **Read Dim Rental Flags' column.** → Fact Rental only: a junk dimension belongs to its fact.
6. **Hover a dot.** → «Fact Bike Repair uses Dim Date as Repaired: repaired_date_key». [CC: exact tooltip]

**Open in example:** the Bus matrix (D-G5).

**Rules the app applies.**

| When | What the app does |
| --- | --- |
| It opens | Built from the relationships and InfoCube's rows at that moment; nothing is stored |
| A relationship without a key | ○: «related, key missing» |
| A fact without grain | «no grain» |
| No facts or dimensions | «No facts or dimensions yet.» |

**Common mistakes.**
- **Two dimensions for one thing.** Dim Station and Dim Dock in different facts cannot be compared; conform them.
- **A dot without a key.** ○ means the relationship is drawn but no attribute carries it; the warehouse cannot join.
- **Reading it only by row.** The value is in the columns: what is shared.

**Related topics.** Role-playing dimensions · Outriggers · InfoCube · Fact type and grain.

---

## Decisions for Łukasz

| # | Question | Claude's recommendation |
| --- | --- | --- |
| D-G1 | The chapter's order: InfoCube (module), Create a dimension from an entity, Dimensional mappings and "fed", Lookups, Fact type and grain, Measures and additivity, A calculated measure, A dimension's history (SCD), Role-playing dimensions, Unknown member, Outriggers, Junk dimension, Periodic snapshot fact, Accumulating snapshot fact, Factless fact, Aggregate fact, The bus matrix. | Yes: from building a dimension, to feeding it, to facts and their kinds, to the whole picture. |
| D-G2 | The outrigger. H5.11 said **Dim Bike Model as an outrigger of Dim Bike**; but Dim Bike already takes model_name and bike_type by lookup (Help 1's Unknown member and this chapter's Lookups), so the example would model the same thing twice and the help would have to say which is wrong. | **Dim Date as an outrigger of Dim Customer** (the day the account was opened): Kimball's classic, no duplicate, Dim Date shows being both a fact's dimension and an outrigger. (Or keep H5.11 and drop the lookups' story: not recommended.) |
| D-G3 | The junk dimension. H5.11 said **Dim Rental Flags (helmet, payment type)**; those need two new RENTAL columns, which change chapter B's counts (RENTAL's columns, the Data Vault reading's satellite of 6, the re-import's comparison). | **Dim Rental Flags from Rental's own attributes:** status, round_trip (start station = end station), ride_length (short, medium, long). No source change. |
| D-G4 | Dim Date's unknown member. Today off on purpose («every rental has dates»); with open repairs (Fact Bike Repair) that reason is no longer true. | **On**, date_key ⟦-1⟧, a label «Not yet». Then Unknown member and Show on canvas and model checks need another deliberate model check, or say "no checks": CC proposes in step 1. |
| D-G5 | The bus matrix as a guide opening the matrix itself, on the whole screen, from "Open in example". | Yes if a link can open it (CC checks); otherwise the Cube tab of Learn: G, the walk's first step pressing `Bus matrix`. |
| D-G6 | The three new logical entities' stereotypes: Station Status `Context`, Bike Repair `Object`, Maintenance Visit `Object`; FLEET.xlsx's new sheets REPAIR and VISIT in both of FLEET's imports. | Yes. |
| D-G7 | New "?": `Fact type` lists Fact type and grain, then Periodic snapshot fact and Accumulating snapshot fact; `Kind` (a dimension) Junk dimension; `Aggregate of` Aggregate fact; `Factless fact` Factless fact; the dimensional mapping panel's `How the value is carried` Lookups, then Dimensional mappings and "fed". | Yes, five; `Outrigger of` gets none (it shows only when there is one, and its sentence explains). [CC: check that `Flag` and the dimensional panel's fields can carry a "?"] |
