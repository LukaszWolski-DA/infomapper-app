# Slice 54 – The InfoLabs portfolio on the start page

Status: **proposed** (12 December 2026). Łukasz moved it before Help 4 (12 December, 14:28: "zróbmy to portfolio, do
Helpów wrócimy wieczorem"). Decided by Łukasz: 11 December 23:33–23:41 (built in the app, everyone signed in sees it with
the roadmap, sections under the InfoMapper and InfoCatalog cards, every larger slice updates it) and 12 December 14:28
(prototype iteration 18 accepted; module names link to their help topics; one sentence in chapter A's help). **The path is
an assumption: full, without a migration** (texts and a data file). Branch `slice/54-infolabs-portfolio`, from `dev` (with
slice 53's merge `f985c84`). PRD file: `docs/prd/slice-54-infolabs-portfolio.md`; step 1 writes
`docs/prd/slice-54-acceptance.md`. **The slice number is an assumption** (step 1 confirms it).

**Files in Łukasz's Downloads folder:** this PRD and the prototype `infomapper-prototype-18.html` (SHA-256 of both: given in
the prompt). The prototype is the reference for the look only; this PRD's texts and statuses win where they differ (the
prototype was written on 11 December, before slices 52 and 53 were merged).

## 1. Why

The start page shows two app cards and a lead line. Łukasz wants everyone who signs in to see what InfoLabs is as a whole,
how its parts fit together and what comes next, in the app's own look. The source is the Design canvas "InfoLabs portfolio"
(11 December 2026), turned into prototype iteration 18.

## 2. What to build

### Under the two app cards (the landing zone)

1. **"How InfoLabs fits together"**, a section heading, with a button **"See everything InfoLabs does →"** at its right.
2. **The flow**, left to right, each a card with a small uppercase label, a title and one sentence:
   - SOURCES · **Source systems**: «Tables, columns, keys and classifications, imported from a CSV standard, DDL or a catalog
     query.» (→ `import` →)
   - INFOMAPPER · **Model and map**: «Concepts, entities and relationships; mappings with four-eyes; requirements and their
     coverage.» (→ `feeds` →)
   - INFOCUBE · **Facts and dimensions**: «Fed by the logical model: grain, keys, role-playing dimensions, the bus matrix.» (→)
   - stacked: INFODOCUMENTER · **Documents from the model**: «PDF and Markdown; sign-off packages from a baseline.» and
     INFOCATALOG · **Find and describe**: «Search, lineage and impact, owners and stewards.»
   Colours as the prototype: Sources in the physical colour's soft fill, InfoMapper the accent, InfoCube the accent's soft
   fill, the two outputs white with a hairline, InfoCatalog's label in the mapping colour. Below 900 px the flow stacks, the
   arrows pointing down.
3. **The platform band** «InfoLabs platform · under every app» with the chips: Organizations and workspaces · Five roles,
   guests from other organizations · Four-eyes approval · Baselines and Compare · Change log and undo · Help with a live,
   read-only example · A licence per app · Light and dark.
4. **"What comes next"**, a section heading with the **legend** at its right (Live, In build, Designed, Idea), then the cards,
   each with its status (a mark and the word), a title and one sentence:
   - Designed · **Import a model from a file**: «YAML or JSON from a template made for your workspace; an AI agent can fill it.»
   - Idea · **Your own AI agent**: «InfoLabs as an MCP server: your agent reads the model, explains it and proposes changes
     for review.»
   - Idea · **Working together, live**: «Who else is on the canvas, and other people's changes as they happen.»
   - Idea · **Installed at the client**: «A container on the client's servers, with their own sign-in.»

### The page "What InfoLabs does today, and what comes next"

Opened by "See everything InfoLabs does →", in the platform's frame (the same bar as the landing zone), with **"← Start
page"**, the title, the line «State on {date}. “Today” is live and used on a real model; “next” is in build, designed or an
idea in the backlog.», the legend, then five columns (wrapping on narrow screens), each with a header (name, tag line),
**Today** (every item Live) and **Next** (each item with its status mark and « · {status}» after it), then the band **"Next
across InfoLabs"**. The content, as of this slice's merge:

| Column | Today | Next |
| --- | --- | --- |
| **InfoLabs platform** · Shared by every app | Organizations, workspaces and projects · Five roles per workspace; guests from other organizations · Sign-in per person, invitations and password resets · A licence per app · Change log and undo for each person · Baselines and Compare with now · Help, chapters A to D and G, with a live example · Light and dark theme · The start page's portfolio | Designed: Help for requirements, the canvas, documents, baselines, InfoCatalog, people and Data Vault (chapters E, F, H to L) · Idea: Sign-in with the client's SSO · Idea: Production release for other organizations |
| **InfoMapper** · Model and map | Concepts, entities, attributes and relationships with roles · Stereotypes, aliases, calculated attributes, foreign key copies · Shared canvases with frames, notes and labels · Source import and re-import with changes to resolve · Mappings: direct copy, transformation, several inputs; the type check · Draft, In review, Approved with four-eyes · Requirements, rules and their coverage · Model checks and Data Vault 2.0 mode · Metadata conventions | Designed: Import a model from YAML or JSON · Designed: A canvas in its own window · Idea: Export as YAML and import again · Idea: Attributes calculated across entities, for reports · Idea: Foreign keys that follow their original · Idea: Physical model: technical attributes, conventions, a generator · Idea: XMI from Enterprise Architect |
| **InfoCube** · The dimensional model | Facts and dimensions next to the logical model · Dimensional mappings fed by logical attributes · Grain, measures and keys; role-playing dimensions · Slowly changing types and the unknown member · Periodic, accumulating, factless and aggregate facts; junk dimensions and outriggers · The bus matrix | Idea: Rows and tables generated as SQL or dbt · Idea: Bridges for many-to-many dimensions |
| **InfoDocumenter** · Documents from the model | Documents from presets; sections chosen and ordered · Figures drawn from the canvases · Data dictionary, source-to-target, requirements, traceability · Print / PDF, and Markdown with Mermaid diagrams · Documents from a baseline, with “Changes since” · A sign-off package for the client | Idea: Generated versions of a document · Idea: Word and HTML export · Idea: A dbt channel |
| **InfoCatalog** · Find and describe | Search across workspaces, with facets · Lineage to the ends, and impact · The lineage table, with Markdown and CSV export · Catalog entry: description, examples, owner, steward, tags · Completeness and filters · A details window for a second screen | Idea: Proposals and notes to the modeller · Idea: Ask in plain language · Idea: Live updates |

**Next across InfoLabs:** Your own AI agent («InfoLabs as an MCP server: any agent reads the model, explains it and proposes
changes for review. No keys kept by us.») · Working together, live («Who else is on the canvas, and other people's changes
as they happen; a load test first.») · Installed at the client («A container with PostgreSQL and the client's sign-in.») · A
public demo environment («Demo data only, for showing InfoLabs and for trying AI agents.»). All Idea.

### The content in one data file

Everything above (the flow, the chips, the cards, the columns, the statuses, the date) comes from **one data file** in the
repository (a typed module, its place step 1 proposes), so a later slice changes words and statuses, not layout. The four
statuses are fixed: Live, In build, Designed, Idea; each is shown by a mark **and** its word (never colour alone). The date
is the file's own field («12 December 2026» at the merge), not today's.

### Links to help (Łukasz, 14:28)

In the flow and in the columns' headers, a module's name opens its help topic in the help page, as the landing zone's tile
"?" does today: InfoCube → InfoCube (`m_infocube`), InfoDocumenter → InfoDocumenter (`m_infodoc`), InfoCatalog → InfoCatalog
(`m_infocatalog`); InfoMapper and Sources, which have no module topic, open chapter A's and chapter B's first topics
(step 1 proposes; Claude's assumption: "Organizations and workspaces" `a_orgs` and "Source systems and tables").

### Help (help goes with development)

One sentence in chapter A's "Organizations and workspaces" (`a_orgs`), where it describes the start page: «Under the two
apps, the start page shows how InfoLabs fits together and what comes next; "See everything InfoLabs does" lists what each
app does today.» (Claude's draft; step 1 places it in the topic's existing words.)

### CLAUDE.md (Łukasz, 11 December 23:35)

A paragraph under "Help goes with development": «**The portfolio goes with development.** A slice that adds or changes a
capability users see, or moves a roadmap item (idea → designed → in build → live), updates the start page's portfolio
(`{the data file}`) in the same PR: the item's line under its app, its status, the "What comes next" cards and the date. A
fix or a chore does not.»

### Already done, not in this slice

The bar already reads «InfoLabs apps» (`LANDING_TITLE`); prototype 18's «InfoMate apps» was the prototype's.

### Not in this slice

A portfolio per organization or per licence; editing the portfolio in the app; translations (English only, as the app).

## 3. Data model

None: a data file in the code.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. One full run, at the closing.

1. **Reconnaissance.** Copy the two files from Downloads into `docs/prd/` (the prototype as
   `docs/prd/slice-54-prototype.html`) and check them with `cmp` and SHA-256 (stop if either differs; a " (1)" suffix is
   possible). Answer in `slice-54-acceptance.md` the questions in section 6. Screens on the demo only. No application code.
2. **Build:** the data file, the two sections, the page and its route, the links to help, the sentence in `a_orgs`,
   `CLAUDE.md`'s paragraph, tests (unit for the data file's shape and statuses; e2e for the sections, the page, a help link,
   phone width). Screens at 390, 1,280 and 1,440 px, light and dark, before and after.
3. **Closing:** `ui:check` of the landing zone and the new page (1,280, 1,440 and 1,920 px and 390 px, light and dark, the
   12 px measurement), `npm run typecheck` on the whole project, the full run, docs (a decision D-104 for the portfolio, a
   note under the landing zone's decision if it changes), the manual review steps in the PR description. **Stop.** Merge into
   `dev` only on Łukasz's command; his review on `dev`; then the tag `slice-54`.

## 5. Acceptance criteria

| ID | Criterion |
| --- | --- |
| S54-01 | Under the InfoMapper and InfoCatalog cards the start page shows "How InfoLabs fits together" (the flow and the platform band) and "What comes next" (the four cards with status and legend), with this PRD's words, as prototype 18 looks, in light and dark. |
| S54-02 | "See everything InfoLabs does →" opens the page with "← Start page", the state line with its date, the legend, the five columns with Today and Next, and "Next across InfoLabs", with this PRD's content. |
| S54-03 | Every status shows its mark and its word; the content comes from one data file; a module's name opens its help topic. |
| S54-04 | At 390 px the flow stacks and nothing scrolls sideways; at 1,280–1,920 px the layout holds; no text under 12 px; chapter A's sentence and `CLAUDE.md`'s paragraph are in. |
| S54-05 | Nothing breaks: `npm run typecheck`, the help test and the full run pass; KB untouched by CC. |

**Manual review** (Łukasz, on `dev` after the merge, on KB's account): the start page scrolled under the cards, the page and
back, a module's name to its help topic, the phone width (the browser's narrow window), dark mode.

## 6. Questions for step 1

- Q1 **Who sees the start page today?** The landing zone is InfoCatalog's (slice 39: «after sign-in for a person who reads
  an organization's InfoCatalog»). Łukasz decided that everyone signed in sees the portfolio: does everyone reach the landing
  zone, also without an InfoCatalog licence (the tile greyed out)? If not, what it takes.
- Q2 Where the sections, the page and the data file live: the landing zone is in `src/modules/infocatalog/app/`, but the
  portfolio is the platform's (AD-33's module rules); the page's route and its address.
- Q3 The help links: how the landing zone's "?" opens the help page; the topics for InfoMapper and Sources.
- Q4 The design system's pieces to reuse (cards, chips, the legend's marks), and anything new for `src/ui`.
- Q5 Tests to add, specs the change touches (the landing zone's: slice 39, 48), the full run's part.
- Q6 Risks, the path.
