# Slice 59 – Help 5b: chapters K and L, people, roles and settings; Data Vault 2.0 (the last help slice)

Status: **proposed** (16 December 2026); the topics and decisions D-K1 to D-K6 accepted by Łukasz on 16 December 2026, 12:37
("OK, zgoda"), all as Claude recommended. Help 5 is split: 5a = J (slice 58, merged), **5b = K and L (this slice)**. After it
every chapter A to L has its topics and nothing is still to come. **The path is an assumption: full, without a migration.**
Branch `slice/59-help-5b-people-dv`, from `dev` (with the tag `slice-58`, at `df45e4e` or later). PRD file:
`docs/prd/slice-59-help-5b-people-dv.md`; step 1 writes `docs/prd/slice-59-acceptance.md`. **The slice number is an
assumption** (step 1 confirms it).

**Files in Łukasz's Downloads folder:** this PRD and `help-5b-topics.md` (findings, the topics' texts and decisions D-K1 to
D-K6, accepted). SHA-256 of both: given in the prompt.

**The laptop has 8 GB of RAM:** no e2e spec, part or dev server on the laptop, except one dev server alone for the walk-throughs
with nothing else running; every e2e run in CI; locally lint, `npm test` and `npm run typecheck`, one at a time; `ui:check`
alone. Stop every process you started at the end of each step.

## 1. Why

Chapters K and L are the last still to come. Writing them showed that chapter L's two planned topics are either not built (a
Data Vault reading of the logical model) or already written in chapter B, that «Organization access» may be a leftover of
development sign-in, and that the example (everyone its Reader, two plain members) cannot show an owner, a guest or an archive.

## 2. What to build

### The topics (texts as in `help-5b-topics.md`, word for word, as far as written)

- K1 Roles, K2 Guests from another organization, K3 Archiving a workspace, K4 Settings, K5 Theme as **guides** (D-K1); K6
  Organization access only if step 1 finds it does something online (D-K3), written then from the app.
- `[CC: check]` marks: confirm each against the app; the app wins; list every change with its reason. Steps the example cannot
  show say so («in your own workspace: …»); steps a reader cannot do carry the reader's note.
- **Chapter L (D-K2):** the module topic «Data Vault 2.0 mode» only. «Business keys and hubs from the logical model» and «Link
  candidates and satellites by source» leave the still-to-come list and `docs/help/README.md`; the module topic's related topics
  keep chapter B's «The Data Vault reading of a table». `docs/ideas.md` gains: "A Data Vault reading of the logical model: hubs
  from entities with business keys, links from relationships, satellites by source and change rate; found in slice 59, D-K2
  (Łukasz's methodology: decision rounds first)."
- **D-K3:** if «Organization access» is development-only, its title leaves the list too, and step 1 says whether the box itself
  should go in a later chore (not in this slice).
- Chapters K and L leave `HELP_SOON`, which becomes empty; the help page shows no "still to come" section (step 1 says how the
  page and its tests behave with none); every related topic that points to K becomes a link.

### The example (D-K4)

No new people, guest, owner, settings or archived workspace. Places: the example's workspace home and its tabs (People, Settings
if a reader sees it), a canvas or the person's menu for Theme; step 1 proposes the cheapest honest place for each topic.

### The "?" (D-K5)

New term keys: a person's `Role` on the People tab (Roles) and `Documentation language` in Settings' General (Settings). If one
cannot carry a "?", step 1 says what it takes.

### The portfolio (D-K6, D-104)

`src/domain/portfolio/portfolio.ts`: the Help line «Help, chapters A to L, with a live example»; the Designed help line goes;
the date set to the merge day.

### Not in this slice

Changes to roles, guests, the archive, settings or the theme; removing the «Organization access» box; the Data Vault reading of
the logical model.

## 3. Data model

None expected.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2 (or step 3 if step 2 has nothing to change in the seed). Full runs
before the merge, in CI.

1. **Reconnaissance.** Copy the two files, check them with `cmp` and SHA-256 (stop if either differs). Answer the questions in
   section 6 in `slice-59-acceptance.md`. No application code.
2. **The example's places and Help 1 to 5a's affected texts** (if any); full run if code or the seed changed.
3. **The texts, the places, the "?", the empty still-to-come, the help test, the portfolio.** Click through every walk-through.
4. **Closing:** `ui:check` of chapters K and L's topics and places (alone), `npm run typecheck`, the full run, docs (a note under
   D-100: the help is complete; under AD-46 if the seed's rules change; the D-T proposals), the manual review steps. **Stop.**
   Merge only on Łukasz's command; his review on `dev`; then the tag `slice-59`.

## 5. Acceptance criteria

| ID | Criterion |
| --- | --- |
| S59-01 | Chapter K's topics (5, or 6 with Organization access) are active as guides with the accepted texts, in the chapter's order; chapter L holds its module topic only; every change from the accepted text is listed with its reason. |
| S59-02 | Each opens its own place; every walk-through can be followed click by click, and steps the example cannot show say so. |
| S59-03 | Nothing is still to come: the help page shows no greyed topic, `HELP_SOON` is empty, no text promises a topic that does not exist; the two new "?" open their topics. |
| S59-04 | Help 1's to 5a's topics still hold; Compare still nine and «No changes.»; the portfolio's Help line reads chapters A to L. |
| S59-05 | Nothing breaks: the help test, `npm run typecheck` and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge): Help → chapters K and L, each topic → Open in example → its walk-through;
the help page with nothing greyed; the "?" of Role and Documentation language; the start page's portfolio.

## 6. Questions for step 1

- Q1 What a reader of the example sees on its People and Settings tabs, in the top bar and in the person's menu; the place for
  each K topic.
- Q2 Every `[CC: check]` mark: the app's real text (a guest's mark and rule, who archives and where, what an archived workspace
  refuses and how InfoCatalog treats it, where Settings lives, the theme's words).
- Q3 «Organization access» (D-K3): what the box does online on `dev`'s preview (the link, the password), and whether it is
  development-only; if it works online, the topic's facts.
- Q4 The empty still-to-come list: the help page, its navigation, the help test and earlier specs that count greyed topics.
- Q5 The "?" keys (D-K5).
- Q6 The Help 1 to 5a texts that change (the sweep), incl. chapter L's module topic and any «Help 5b» mention.
- Q7 Risks, the path, the full run's parts and heap, and the walk-throughs within the 8 GB limit.
