# Slice 51 – Help 2b: chapter C, the logical model (11 topics)

Status: **proposed** (11 December 2026); the example's story and the 11 topics accepted by Łukasz on 11 December 2026
("Tak, akceptuję"). Help 2 is split into 2a (chapter B, slice 50, merged), 2b (this slice: the rest of chapter C) and 2c
(the rest of chapter D). **The path is an assumption: full, without a migration** (the example is a seed, AD-46).
Branch `slice/51-help-2b-logical-model`, from `dev` (with the tag `slice-50`). PRD file:
`docs/prd/slice-51-help-2b-logical-model.md`; step 1 writes `docs/prd/slice-51-acceptance.md`. **The slice number is an
assumption** (step 1 confirms it).

**Files in Łukasz's Downloads folder:** this PRD and `help-2b-topics.md` (the example's story for chapter C and the 11
topics' texts, accepted). SHA-256 of both: given in the prompt.

## 1. Why

Chapter C is the core of modelling: concepts, entities and their stereotypes, attributes and types, copies, aliases,
relationships and roles, the two special stereotypes (Context, Informative) and the conventions. Two of its topics are
active since Help 1; this slice adds the other 11. Writing them showed that the example has **no definitions and no
lengths** at all; the story fixes that, since the topics teach exactly that.

## 2. What to build

### The topics (texts as in `help-2b-topics.md`, word for word)

- C1–C11 in the topic record and page as Help 1 and 2a (C11 is a guide; the others are terms).
- `[CC: check]` marks: confirm each against the app; the app wins; list every change to the accepted text with its reason.
- Chapter C leaves `HELP_SOON` except what belongs to later slices; related topics in Help 1 and 2a that point to C
  topics become links; chapter D's still-to-come topics read "Help 2c".
- One canvas per term topic (the help test's rule since slice 50); C11 opens a workspace tab.

### The example's additions (the file's section "The example's story for chapter C")

1. Definitions for the four concepts, the five core entities and about 25 attributes (made-up, in the business's words);
   Weather's and City Mobility Report's too.
2. Lengths, precision and scale on the core attributes matching their source columns; Station.geo_point `custom`
   `geography`, no source.
3. Aliases: Customer *Rider*, Station *Dock*, Rental.duration_min *Ride time (min)*; *Topic: Aliases* shows aliases.
4. Customer refers Customer: roles *Referrer* / *Referred customer*, 0..1 → 0..*; Customer.referred_by, a copy of
   Customer.customer_id (Foreign key), a direct copy from CUSTOMER.REFERRED_BY, approved by Sam.
5. Weather (Context, concept Stations, key district + obs_date) from WEATHER.DAILY_WEATHER, approved by Sam; no key
   relationship (its definition states the join by district and day).
6. City Mobility Report (Informative, concept Stations): station_code (a copy of Station.station_code), month, rentals,
   revenue, avg_bikes_docked, rainy_days, permit_number; Station 1 → 0..* "is reported in"; figures mapped from source
   columns with transformation rules, every column read an input; Approved by Sam except rainy_days In review.
7. Naming conventions text in Metadata conventions.
8. The canvases of the file's table (one per term topic) in the project *Learn: C The logical model*.
9. Everything dated 8 December before the sign-off, so Compare with *Stage 1 sign-off* still shows its nine lines.
10. Help 1 and 2a stay true: where lengths change a quoted type check line or a count, update that topic and list it.
11. Made-up data only; read-only and the same for everyone.

### Places

As listed under each topic; C11: the example's `Metadata conventions` tab (a workspace tab place, as M2 and M3).

### Not in this slice

Help 2c (the rest of chapter D); a District entity; lineage through `Calculated from` across entities (the idea in
`docs/ideas.md`).

## 3. Data model

None expected: seed and code only.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 2 and at the closing.

1. **Reconnaissance.** Copy the two files from Downloads into `docs/prd/` and check them with `cmp` and SHA-256 (stop if
   either differs). Answer in `slice-51-acceptance.md`: the seed's additions and how they stay before the sign-off (Q1);
   every `[CC: check]` with the app's real text (Q2); which Help 1 and 2a texts change (Q3); the canvases and places
   (Q4); the help test (Q5); the split and the path (Q6). Screens on the demo and the example only. No application code.
2. **The example's additions**, with Help 1 and 2a's affected texts in the same step; full run.
3. **The 11 texts, the places, the help test.**
4. **Closing:** `ui:check` of chapter C's topics and places (1,280 to 1,920 px, light and dark, the 12 px measurement),
   the full run, docs (a note under D-100 for chapter C's content), the manual review steps. **Stop.** Merge into `dev`
   only on Łukasz's command; his review on `dev`; then the tag `slice-51`.

## 5. Acceptance criteria

| ID | Criterion |
| --- | --- |
| S51-01 | Chapter C's 11 topics are active with the accepted texts and form; every change from the accepted text is listed with its reason. |
| S51-02 | Each opens its own place; each term topic has its own canvas and figure; every walk-through can be followed click by click. |
| S51-03 | The example shows the additions read-only: definitions, lengths, the custom type, aliases, the self relationship, Weather, City Mobility Report with its mappings and the one in review, the naming conventions. |
| S51-04 | Help 1's and 2a's topics still hold; Compare with Stage 1 sign-off still shows nine changes. |
| S51-05 | Nothing breaks: the help test and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge): Help → chapter C, each topic → Open in example → its walk-through.

## 6. Questions for step 1

- Q1 The additions in the seed, dated before the sign-off; the self relationship and the copies through the app's own
  commands where it helps the story test.
- Q2 Every `[CC: check]` mark: the app's real text.
- Q3 The Help 1 and 2a texts the additions change (type check lines, counts, the overview's figures).
- Q4 The canvases (one per term topic) and the places.
- Q5 The help test's extension, if any.
- Q6 Risks, the split, the path, the full run's parts.
