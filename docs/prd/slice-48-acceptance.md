# Slice 48 – Help 1: step 1, the PRD against the code

Step 1 of `docs/prd/slice-48-help-1.md` (8 December 2026). No application code. Branch `slice/48-help-1` from `dev`
(`2513320`). Checked against `dev`'s code, `docs/decisions.md` and the earlier acceptance docs; the prototype is
`docs/prd/slice-48-prototype.html` (iteration 13b: `bikeModel()` at line 12964, `HELP` at 13119, `SOON` 13233, `TERMS`
13235, the help CSS 2168–2235, `DOC.helpFigure` 11393). Nothing was opened on KB; the facts below are read from the code
and the demo's seed builders only.

## 0. The files and the basics

| Item | Result |
| --- | --- |
| `slice-48-help-1.md` | `cmp` with Downloads: equal. SHA-256 `248741889998084ec1eb98f76f10f8eb0ac8b5482cb67ab73a16bbff2676bbcb`: as given. |
| `infomapper-infocatalog-prototype.html` → `docs/prd/slice-48-prototype.html` | `cmp`: equal. SHA-256 `e71396aefa1aae7a6eeb9fe627728ee804dc77bbd8a4625cfc6db40705c7bc6b`: as given. |
| Slice number | 48 is free (`docs/prd/` has no other `slice-48-*`; slice 47 is the last merged). Confirmed. |
| Decision ids | D-99 (slice 45) and AD-45 (slice 44) are the last used: **D-100, D-101, AD-46 are free**, as section 8 proposes. |
| Topic counts | `HELP.TOPICS`: 6 guides + 10 terms + 6 modules = **22**. `SOON`: 8+11+5+6+9+11+7+2+8+6+2 = **75**. Chapters A–L: **12** (B, E, F, K have no active topic). All as the PRD says. |
| Migration | **None.** The example is never stored (Q1's proposal keeps it out of every table); no column, table or local file format changes. |
| Path | **Full** (confirmed). No data model change, but the proposal changes shared infrastructure: the store the app reads through (a router in front of both adapters), the proxy's preference cookies, the shell's access check (`workspaceAccess`, `loadShellFor`) and the panels' shared `Field`/`Fold`/`Flag`. That step runs a full e2e run ("Test runs"' exception). |

## Q1. The example's place

**Facts.**

- Every page reads through `getDataStore()` (`src/data/index.ts:20`): the local adapter or Postgres, nothing else. There is
  no in-memory store: the local adapter reads a file (`createLocalDataStore`, `src/data/local/store.ts:63`) and refuses to
  run in production or on Postgres (`assertNotProduction`, `src/data/local/file.ts:40`, called at `store.ts:64`).
- Access is one check: `workspaceAccess` (`src/app/_lib/shell.ts:74–85`) needs a `workspace_member` row for the person and
  the workspace's organization unlocked in the session; `loadShellFor` (`shell.ts:87–185`) then needs the organization
  among `organizations.listForUser` (`shell.ts:103`, else `notFound()`). The thumbnail route shares `workspaceAccess`.
- Writes: `runCommand` → domain command → `checkPermission` (`src/domain/permissions.ts:121–138`). A reader is refused
  every model write with **"As a reader you cannot edit the model."** (`permissions.ts:134`, `ACTION_TEXT`).
- **"You can only read this workspace." is not a refusal in the app**: it is the reader's line in the role indicator
  (`ROLE_CAN.reader`, `src/app/_lib/roles.ts:13`). The workspace home's banner for a reader says "You are a reader here:
  read-only." (`src/app/w/[workspaceId]/page.tsx:166–172`). The PRD's assumption is wrong in its wording (S48-04).
- A reader's panels draw no edit controls (`p.editable` false throughout); a reader still changes a canvas's layer and
  kinds in the browser only (`look.tsx`, slice 16) and the view (localStorage per canvas id).
- Every row has `created_by`/`updated_by` pointing to `app_user` (`src/domain/types.ts:29–31`), and four-eyes reads the
  last content editor from `change_event` (`contentAuthors`, `mapping-panel.tsx:299`; InfoCube's
  `infocube/app/mapping-panel.tsx:169`). So the example needs its people as users and its history as change events.

**Proposal (no migration, nothing stored).**

1. **The seed** builds the example as rows of the local file's shape (`DevDb`: organization "Example", its licence
   `infocube`, the workspace "Example – Bike rental", its members, model, sources, canvases, projects, requirements,
   InfoCube's rows, the change events behind the statuses), with **deterministic UUID v7 ids** (AD-10 holds; the help's
   topics name objects by a stable key, resolved to an id through the seed). It reuses the demo's builders where they fit
   (`src/data/local/seed-model.ts`, `seed-requirements.ts`, InfoCube's star builder through `src/compose/seed.ts`).
   Because InfoCube's rows are a module's, the builder lives in the composition root (`src/compose/example-seed.ts`), and
   its output is committed as `src/data/example/example-db.json`, which the data layer reads; a unit test fails when the
   committed file differs from what the builder makes now (`npm run example:build` writes it). This keeps `src/data`
   free of modules (AD-33) and makes "every deployment shows its current version" (H5.4) literal.
2. **A read-only example store** over that file: the local adapter's read code, split from its file I/O, over an
   in-memory `DevDb` (a refactor of `createLocalDataStore` into "rows" and "file"; the rows part may run in production,
   the file part keeps `assertNotProduction`). Every `apply` for the example's workspace is refused (a second guard after
   the reader's role); `undoHistory` is empty.
3. **A router in `getDataStore`** (both modes): a call for the example's workspace id, organization id or one of its made-up
   users goes to the example store; everything else to the adapter as today. `organizations.listForUser` and
   `workspaces.listForUser` never include it ("on nobody's workspace list", H5.1). `workspaces.getMember(example, anyone)`
   answers a synthetic **Reader** row for the signed-in person; `listMembers` answers the made-up people only (it has no
   user argument: the People tab shows "People (2)", see question 5).
4. **The shell:** `workspaceAccess` treats the example's organization as unlocked; `loadShellFor` takes the example's
   organization from the router instead of `listForUser`; `isGuest` false; `opensCatalog` false. In the example window the
   organization and workspace switchers show the example only (no way from there into the person's work: H5.2), and the
   bar carries "Example · the same for everyone · read-only".
5. **Refusal text:** see question 3 below. Readers get no edit controls anyway; the role refusal and the store's guard
   cover anything that reaches the server.

Cost: the local adapter's split and the router are shared infrastructure (full run in that step). The rest is new code.

## Q2. The window

**Facts.**

- A canvas opens on an object from its address since slice 47: `?map=`, `?row=`, `?entity=`, `?rel=`, `?ext={kind}:{id}`
  (a dimensional mapping is an `ext` kind), `?card=entity:|source:`, `?req=`, all shown by the one show function
  (`arrivalShowOf`, `src/app/w/[workspaceId]/p/[projectId]/c/[canvasId]/page.tsx:410–432`; D-98). Every topic's object
  (`sel` in the prototype: a mapping, a dimensional mapping, an attribute, an entity, a relationship) has an arrival.
- A named reused popup with a blocked-window toast exists already: InfoCatalog's details window
  (`src/modules/infocatalog/app/catalog-page.tsx:406–438`, `WINDOW_FEATURES` and `WINDOW_TEXTS.blocked` in
  `infocatalog/domain/window.ts:36, 164`).
- **What a page of the example would change in the person's own state today:**
  - the proxy writes `infomapper_last_workspace` and `infomapper_last_projects` on every `/w/…` page load
    (`src/proxy.ts:86–97`): the person's next sign-in or `/` would land in the example. **Must be excepted.**
  - the side panels' cookie is per person, not per workspace (`im-panels.{userId}`, `src/ui/side-panels-cookie.ts:29`,
    written by `side-panels.tsx:69`): resizing a panel in the example window changes the person's layout on their next
    page. Proposal: the example window does not write it.
  - folds open or shut (`infomapper:sections-open`, `src/app/_panels/fields.tsx:818`, localStorage): shared; harmless,
    left as is (say so in known limitations).
  - per canvas or project keys (`infomapper:view:{canvas}`, `infomapper:last-canvas:{project}`): the example's own ids,
    harmless.
  - undo history: per workspace and person; the example's is empty. Selection and Back: per window. Untouched.
  - `window.open` copies the opener's `sessionStorage` into the new window (Chromium). The history places are keyed by
    navigation entry, so harmless; InfoCatalog's way back (`im-catalog-return`) would be copied too, but it shows only
    with `from=catalog` in the address. Checked in step 2's specs.

**Proposal.** `window.open("/w/{example}/p/{project}/c/{canvas}?{arrival}", "infomapper-example", "popup=yes,width=1400,height=900")`
(the prototype's), the topic's canvas and arrival from its front matter; the overview's address for guides and modules
and for "Open the example"; the same name reuses the window; a `null` answer gives the PRD's toast ("The browser blocked
the new window. Allow pop-ups for this page, then try again."). Nothing navigates in the person's window.

## Q3. Sam Reviewer and four-eyes

**Facts.**

- A mapping row has `approved_by` and `approved_at` (`mapping`, `cube_mapping`: `src/modules/infocube/domain/types.ts:122–123`);
  the demo's seed sets them (`src/data/local/seed-model.ts:357`).
- **InfoMapper shows the approver nowhere.** Neither mapping panel, nor the Changes view (which is about source changes,
  slice 7b), nor the requirement panel names who approved. Only InfoCatalog's drawer shows "Approved by" for a mapping
  (`src/domain/catalog/details.ts:264`), and the example is not in the catalog until Help 5. The PRD's assumption fails:
  AC-5's "one approved mapping's approver" cannot be seen in the app as it is.
- Four-eyes needs the content author in `change_event`; the panels only use it to warn the author
  (`FOUR_EYES_MESSAGE`).

**Proposal.** The seed writes, for every mapping and dimensional mapping, a create (and rule) event by a made-up
**modeller** and the approval event by **Sam Reviewer** (`approved_by` Sam, `approved_at` a fixed date). Both people are
users of the example store only (example.com addresses), members of the example (Modeler, Reviewer); they never exist in
any adapter. For AC-5 to be checkable in the app, **a decision is needed** (question 4): either a read-only line
"Approved by {person} · {date}" under Status in both mapping panels (a new, small UI piece, for every workspace, part of
D-100), or AC-5 checks the approver by the automated test only.

## Q4. The help page

**Facts.** The app has no overlay over the whole page today besides dialogs and the drawer; Esc is taken by the canvas
(deselect), by fields (put the stored value back, D-66) and by dialogs. History places (D-38) are pushed for selections
only; a traversal is handled in `history-nav.tsx`.

**Proposal.** **An overlay, not a route** (the prototype's way, and the only way to keep the canvas, its view and the
selection exactly as they were: a route change would unmount the canvas). A client component mounted once in `AppShell`
(and on the landing page, for the InfoCatalog tile's "See example →"), its state in a small store; the topic content read
on demand through a server action (texts small; figures per topic, Q6), so nothing of the help is in the canvas's
bundle. Opening it is **not a history place**: no entry is pushed; a browser traversal while it is open closes it
(`navigate` event, as `history-nav.tsx` already listens). Esc and "← Back to work" close it; Esc is caught while the help
or a popover is open, in the capture phase, so it never reaches the canvas (else Esc would deselect: AC-1 and AC-3 fail).
The app behind gets `inert` while the help shows, so Tab stays in the help. Nothing
written, no `reportSave`.

Where the buttons are: **Help** in the top bar after the save pair, before the account (`src/app/_components/top-bar.tsx`;
it takes room the top bar's steps measure: `ui:check` at 1,280 px and 390 px, a step "Help" icon-only below 1,000 px as
the prototype's `hide-s hide-m`); **Help and examples** and **Open the example** in the workspace menu after "Workspace
home" (`top-bar.tsx:250` and `:430`). InfoDocumenter's own bar and InfoCatalog's platform bar get no Help in Help 1
(question 11).

## Q5. The texts

**Facts.**

- **The app has no Markdown renderer.** Slice 34 writes Markdown from InfoDocumenter's content tree
  (`src/modules/infodocumenter/domain/markdown.ts`) and slice 41 from InfoCatalog's items (`src/domain/markdown/markdown.ts`);
  nothing turns Markdown into HTML, and there is no parser among the dependencies (`mermaid-v*` are dev dependencies
  for tests only). The PRD's "reuse slice 34's Markdown rendering" does not exist.
- Reading `.md` files at run time needs `fs` on the server and Vercel's file tracing (`next.config.ts`'s
  `outputFileTracingIncludes`, as `supabase-ca.crt`); importing them needs a Turbopack loader rule.

**Proposal: the topics as TypeScript records**, one file per chapter under `src/domain/help/topics/` (pure, InfoMapper's
domain), each topic `{ id, chapter, kind, title, short, problem, how[], example, mistakes[], open: { canvas, select } }`
with the 22 texts taken word for word from prototype 13b except the corrections listed under Q7, and `HELP_SOON` with the
75 greyed titles and their "Help n". Reasons: no parser, no loader, no file tracing; the compiler checks the "front
matter"; the help test reads them directly; plain text only (the texts have no formatting beyond lists and bold names),
rendered by React like every other text (escaped). **If Łukasz prefers Markdown files** (easier to read on GitHub): a
small pure parser for the fixed subset (headings, paragraphs, ordered and unordered lists, `**bold**`) with its tests,
the files read on the server with file tracing; about one more step's worth of work.

## Q6. The figures

**Facts.**

- The engine is InfoMapper's domain since slice 27: `figureDrawing(input, spec)` (`src/domain/document/figure.ts:194`) is
  pure over a `WorkspaceSnapshot` (`workspaceSnapshotOf`, `src/domain/model/workspace-model.ts`), never a store. A seed's
  rows give a snapshot as a stored workspace does. **The PRD's assumption holds.**
- InfoCube's part of a figure (roles, row feeds, module lines) is `cubeFigureContributions`, joined in the composition root
  (`documentStateFor`, `src/compose/documents.ts`): the help's figure is made in `src/compose/`.
- A figure's text is set in IBM Plex, which `next/font` serves under hashed family names: an inline SVG would fall back to
  another face. InfoDocumenter's pages make one blob per figure with IBM Plex's unmodified files embedded
  (`src/modules/infodocumenter/ui/figure-images.ts`, `app/figure-fonts.ts`, D-82). The help reuses that through compose.
- The licence plays no part in the engine; the help draws for everyone (H5.6).

**Proposal.** The figure per term topic from the example's snapshot, spec "as on the canvas", the whole canvas, landscape,
colour, the canvas's own row of cards (H3.1: the seed's canvases are laid out in one row, the prototype's x positions).
Drawn once per server process and topic (a memo: the seed changes only with a deployment), sent with the topic's
answer, made into an image in the browser by the same code as the document page. The figures' caption is the canvas's
name without "Topic: " (the prototype's). A test compares each figure's cards with its canvas's items (AC-5: "the help
figures match the example's canvases").

## Q7. The "?" places: every label checked

**Term labels (`TERMS`).** Exact text in the app, where, and for whom:

| Prototype label | In the app | Where | Readers | Verdict |
| --- | --- | --- | --- | --- |
| How the value is carried | `Field label` | `src/app/_panels/mapping-panel.tsx:429`; InfoCube `src/modules/infocube/app/mapping-panel.tsx:256` | yes | ✓ both panels |
| Reads from the logical model | `Fold title` | InfoCube `mapping-panel.tsx:210` | yes | ✓ |
| Calculated from | `Fold title` | `src/app/_panels/calculation-section.tsx:123` (not calculated), `:141` (calculated) | only when calculated or used (`:119–121`) | ✓ |
| Flags | `Field label` | `src/app/_panels/attribute-panel.tsx:247` | yes | ✓ |
| **Copy of** | **not in the app** | the app shows the note "Copied from {original}" with "Stop following" (`attribute-panel.tsx:183–202`) and "Follows {original}." under the type (`:240–244`) | yes | ✗ topic "keys" must name "Copied from" |
| Fact type | `Field label` | `src/modules/infocube/app/sections.tsx:184` | yes | ✓ |
| Grain | `Field label` | `sections.tsx:233` | yes | ✓ |
| Measure | `Fold title` | `sections.tsx:570` (a fact's attribute) | yes | ✓ (not the fact's "Measures" field, `:246`) |
| Additivity | `Field label` | `sections.tsx:595` | yes | ✓ |
| History | `Field label` | `sections.tsx:379` | yes | ✓ |
| Role of … | `Field label` from `roleLabel` | `src/app/_panels/relationship-panel.tsx:34`: "Role of {entity}", but on a relationship to itself "Role at the right end" / "Role at the top end" | yes | ✓ dynamic; the self case gets no "?" (proposal) |
| **Unknown member** | **not a label**: the toggle `Flag` "Unknown member" | `sections.tsx:469–471` (`UNKNOWN_TEXTS.flag`, `unknown-member.ts:53`) | yes | the "?" after the toggle (the prototype does the same) |

Every label is the same in every role: the panels render their fields for readers and reviewers disabled or read-only.
The roles' "Role of {name}" also appears as an `aria-label` on the People tab (`people.tsx:43`); the proposed "?" is
explicit per field, so it never matches that.

**Module and feature places (section 2's table).**

| Place | In the app | Verdict |
| --- | --- | --- |
| Data Vault 2.0 mode | check box label under "Methodology" (`src/app/w/[workspaceId]/_components/settings-form.tsx:170–175`) | ✓ |
| InfoCube | the box's heading `h4` "InfoCube" (`src/modules/infocube/app/infocube-box.tsx:47–49`); its check box "Use InfoCube in this workspace" | ✓ the heading |
| InfoDocumenter | the box's heading (`src/modules/infodocumenter/app/settings-box.tsx:47`) | ✓ |
| Four-eyes approval | check box label under "Process" (`settings-form.tsx:178–185`) | ✓ |
| The Baselines tab | "Baselines ({n})", a `Link` with `role="tab"` (`src/app/w/[workspaceId]/page.tsx:180`) | ✓ the "?" after the tab, never inside the link |
| The InfoCatalog tile | `CatalogLanding`'s tile (`src/modules/infocatalog/app/landing.tsx:48`, `CATALOG_TILE`) | ✓ (Q8 for the greyed one) |

**How the "?" is attached** (so a renamed label is caught). Never by searching the page's text (the prototype's
`decorate` and `MutationObserver`). Instead a `help` prop on the shared pieces: `Field` (`src/app/_panels/fields.tsx:47`),
`Fold` (`:843`, the "?" **beside** its header button: a button inside the disclosure button is invalid), `Flag`, and the
settings' label, the tab row and the tile. `help` names a key of the registry `HELP_PLACES` (`src/domain/help/places.ts`:
the key, the label's exact text or pattern, the topics). The component renders the "?" only when its own `label` matches
the registry's text for that key; the help test checks it statically (Q9). The popover is one for the page, as the
picker (`src/ui/pick-popover.tsx`): opened next to its button, Esc or a click elsewhere closes it, writes nothing.

**Topic texts that do not match the app** (each corrected for Łukasz's approval; the rest are word for word):

| Topic | Prototype text | The app | Proposed text |
| --- | --- | --- | --- |
| keys, how 2 | "Copy of shows its original" | the note "Copied from" | "A foreign key is a copy of the other entity's key: Copied from names its original, and the copy follows the original's type." |
| unknown, how 3 | "A lookup's If not found value" | InfoCube's lookup field "When no match" (`infocube/app/mapping-panel.tsx:376`) | "A lookup's When no match value should match the unknown member's text." |
| m_infocube, m_infodoc, how 1 | "An organization's owner or admin turns it on" | the workspace's Owner or Admin (`workspace.edit_settings`, `permissions.ts:47`); the check box "Use InfoCube in this workspace" | "A workspace's owner or admin turns it on in the workspace's Settings, under InfoCube (InfoDocumenter). It needs the organization's licence." |
| m_infocube, how 2 | "Create a dimension or a fact from an entity, or from scratch" | only a dimension is made from a logical entity ("Create dimension from this…", slice 15c) | "Create a fact or a dimension from the Cube tab, or a dimension from a logical entity with Create dimension from this…, then map its attributes from the logical model." |
| m_dv2, how 2 | "Entity panels then show the hub, link and satellite hints." | the reading is on **source table** panels (slice 7c, D-57; `settings-form.tsx:11`) | "Source table panels then show their Data Vault reading." |
| m_infocatalog, how 3 | "…catalog entry and notes; send a proposal to the modeller." | no notes and no proposals (InfoCatalog 3, D-99's "Not in this slice") | "Open an item for its definition, lineage, impact, catalog entry, owner and steward." |
| a_orgs, how 2 | tabs "Overview, Baselines, People, Metadata conventions, Settings and, with InfoDocumenter on, Documentation" | the order is Overview, Documentation, Baselines, People, Metadata conventions, Settings (`page.tsx:176–184`) | "…its tabs: Overview, Documentation (with InfoDocumenter on), Baselines, People, Metadata conventions and Settings." |
| a_show | names "Show on canvas" (PRD: the prototype lacks it) | ✓ already in 13b's text | no change |

`SOON` lists "Proposals from InfoCatalog to InfoMapper" under J (Help 5): a feature that does not exist yet. It may stay
greyed, but Help 5 then waits for that feature; noted.

## Q8. The InfoCatalog tile without its licence

**Facts.** **Without the licence nobody sees the landing.** `/` shows the landing zone only to a person who reads some
organization's catalog (`src/app/page.tsx:25–36`, `catalogReadableFor`; `opensCatalog`, `permissions.ts:248–257`: the
licence, a member, unlocked); everyone else is redirected to their workspace as before slice 39 (D-91). The landing
shows one catalog tile for a readable organization (`landing.tsx:21`, `LandingProps.catalog`); there is no greyed tile
and no state in which one could show. The prototype's landing always renders and greys the tile (`pf-off`, prototype line
11584); the app never followed that (D-91, S39-01).

**Proposal.** Question 6: (a) **drop the greyed tile from Help 1** (the "?" on the licensed tile stays; no change to
D-91; the recommended way), or (b) show the landing to everyone with the greyed tile ("{organization} has no InfoCatalog
licence.", "Open InfoCatalog" disabled): a change to D-91 and to sign-in's landing for every unlicensed organization,
with slice 39's specs and the smoke set's `signIn` affected (S48-07 would list them). With (b), the automated test uses
a test organization made in the fixture (the plain seed grants no `infocatalog`, C5).

## Q9. The help test and the Definition of Done

**Facts.** Unit tests (`npm test`) run in CI's required `check` on every push; the full run is e2e only. The repository
already has AST guards over `.tsx` files (`tests/control-style-guard.test.ts`, `tests/lib/control-style.ts`).

**Proposal.**

- **The help test is a unit test** (`tests/help.test.ts`), so it runs on every push and is a required check; the PRD's
  "part of the full run" is stronger this way. It checks: (1) every `help="…"` prop in `src/**/*.tsx` (AST) sits on a
  label whose literal (or `roleLabel` call) equals its registry entry's text, and every registry entry is used once at
  least; (2) every topic's label words appear in its texts (each registry entry lists the topics that must name it);
  (3) every topic's "Open in example" canvas and object exist in the seed, and the object is on that canvas; (4) every
  active topic has its texts by kind; every greyed title has its "Help n"; ids unique; 22 + 75; (5) the committed seed
  equals the builder's output; (6) the seed's content (AC-5): four projects, 6 tables, 5 entities, the star, 3
  requirements, every approved mapping approved by Sam and created by someone else, and the app's own model checks and
  gaps over the seed equal the deliberate ones (Q10's risk).
- The e2e specs (`e2e/slice-48/`, one per criterion) check the "?" in the panels, the page, the window and the read-only
  example in the browser.
- **The throwaway proof:** a branch `throwaway/s48-help-test` from the slice's last commit, "How the value is carried"
  renamed in `mapping-panel.tsx`, pushed; CI's `check` fails on the help test; the run's link in the closing report; the
  branch deleted, never merged.
- **The `CLAUDE.md` paragraph:** under "How we work", after "Done means:", as its own bullet with the agreed text. Its
  last sentence ("Until Help 1 is merged, …") becomes: "The topics still to come are listed in `docs/help/README.md`
  with the help slice that brings them."
- **The help backlog:** the 75 greyed titles live in code (`HELP_SOON`, what the page shows and the test checks);
  `docs/help/README.md` says how help is written (the registry, the topics, the seed, the test), lists the chapters with
  their topics, active and coming (generated from the code by `npm run help:list`, checked by the test to be current), and
  carries the backlog of terms the coverage map named but `SOON` does not.

## Q10. Risks, the full run and the split

- **e2e parts:** `e2e/slice-48/` joins the last part (from `slice-41`, `e2e/parts.ts:37`) by the recut rule. The example
  store is one small in-memory file per server process: no heap concern. The help's popovers and page add no element to
  the canvas (the "?" in panels only), so no measuring sitting (When to measure: no change to how the canvas is drawn).
- **Earlier specs likely touched:** the top bar's room (Help button): slice 38's toolbar and top bar specs and `ui:check`;
  the panels' fields (a "?" button more in a `Field`'s label row): specs that count buttons or read a label's text
  (`getByLabel` matches the whole label, slice 15b's note: the "?" must sit outside the `<label>` element or have its own
  name only); the workspace menu (a spec that counts its items). Listed per step.
- **"Exactly two deliberate gaps" is not what the prototype's seed gives under the app's rules.** Read against the
  app's checks: (1) `RENTAL.STATUS_CD → Rental.status` is In review too (the topic "Transformation" keeps it so on
  purpose), a third mapping not approved; (2) BR-1 links the entity Rental, so its scope holds every attribute of Rental,
  `status` (In review) among them: BR-1 is not covered while `status` is not approved; (3) Fact Rental relates to Dim Date
  whose unknown member is off (the topic "Unknown member" says so on purpose): InfoCube's check "Dimensions without an
  unknown member" (`nounk`, `src/modules/infocube/domain/checks.ts:54–57, 141–170`) lists it; (4) InfoCube's "under"
  check (`checks.ts:128–133`) lists an approved dimensional mapping whose input is not covered by D-31's rule: whether
  `Rental.duration_min` (calculated from two approved mappings) is "not covered" under the app's rule needs the app's
  own computation; (5) unfed dimensional attributes (Dim Date's four, Dim Customer.home_district, the dimensions' keys)
  and the fact's hints. Step 2a computes the app's checks and coverage over the seed and reports them; question 9 decides
  what a "gap" is and which of these stay.
- **People:** three made-up people, not two: the mappings need an author other than Sam (question 5).

### The build split (section 5 corrected, smaller steps)

| Step | Content | Criteria | Full run |
| --- | --- | --- | --- |
| **2a. The seed** | The builder in `src/compose/example-seed.ts` from prototype 13b's `bikeModel()` (deterministic ids, three people, change events, approvals), the committed `example-db.json`, its tests; a report of the app's own checks, coverage and gaps over it for question 9. No UI. Draft PR opened. | AC-5 (data) | no |
| **2b. The example's place** | The local adapter's split (rows / file), the read-only example store, the router in `getDataStore`, access and shell (unlocked, not on lists, synthetic Reader, switchers limited), the proxy's and the panels' cookies excepted, the bar's mark, the refusal; e2e by opening the example's address directly. | AC-4 (place, read-only, not on lists), AC-5 | **yes** (shared infrastructure) |
| **2c. The window** | "Open the example" in the workspace menu, the named window, arrivals per topic, blocked pop-ups; the person's window untouched (specs over two pages). | AC-4 | no |
| **3a. The help page** | The topics as data (with the corrections), the registry, the overlay (chapters, greyed topics, sections by kind, Back to work, Esc, traversal), Help in the top bar, "Help and examples" in the workspace menu, "Open in example" and "Open the example" from the page. No figures. | AC-3 (without figures) | no |
| **3b. The figures** | The help's figure through compose (snapshot of the seed, InfoCube's contributions, the fonts' blob), memo per process, the figure test. | AC-3, AC-5 (figures) | no |
| **4a. The terms' "?"** | The "?" component and the popover; `help` on `Field`, `Fold`, `Flag`; the twelve places of Q7 in both mapping panels, the attribute panel, InfoCube's sections and the relationship panel; Esc never reaching the canvas. | AC-1 | no |
| **4b. The modules' "?"** | Settings (four), the Baselines tab, the landing's tile (and the greyed tile if question 6 says (b)). | AC-2 | no (yes with 6 b) |
| **5. Help goes with development and closing** | The help test (AST, registry, seed, topics), the throwaway proof, `CLAUDE.md`, `docs/help/README.md`, `ui:check` (the help page, the popovers, the example's bar, 1,280–1,920 px light and dark, 390 px), lint, typecheck, `npm test`, the full run; docs and decisions quoted in full; manual acceptance steps. | AC-6, S48-07 | **yes** |

Steps 2c and 3a do not depend on each other and could swap; 4a needs 3a (the popover's "See example →" opens the page).

## Questions for Łukasz

1. **"Copy of"** does not exist: the app says "Copied from {original}" in a note. Put the "?" after "Copied from" and
   correct the topic's text as in Q7? (Recommended.)
2. **"Unknown member"** is a toggle, not a label: the "?" right after the toggle? (Recommended; the prototype does that.)
3. **The refusal's words.** The app has no refusal "You can only read this workspace." (it is the role indicator's
   line). (a) Readers see no edit controls; anything that reaches the server gets the role refusal "As a reader you
   cannot …", and the bar says "Example · the same for everyone · read-only" (recommended, no new text); or (b) a
   refusal of its own for the example: "The example is read-only: nothing here can be changed."
4. **The approver.** InfoMapper shows no approver anywhere. (a) A read-only line "Approved by {person} · {date}" under
   Status in both mapping panels, in every workspace (new, small; part of D-100); or (b) the approver checked by the
   automated test only and AC-5's manual step dropped. (a) recommended: AC-5 and the four-eyes topic can then be seen.
5. **A third made-up person,** the mappings' author: "Alex Modeller" (`alex.modeller@example.com`, Modeler)? The People
   tab of the example would show Alex and Sam ("People (2)"); the viewer's own Reader role shows in the role indicator.
6. **The greyed InfoCatalog tile** cannot show today (no landing without the licence, D-91). (a) Drop it from Help 1
   (recommended) or (b) show the landing to everyone with the greyed tile (changes D-91 and sign-in's landing)?
7. **The texts' format:** TypeScript records (recommended) or Markdown files with a small parser?
8. **The topic corrections** in Q7's table (Copied from, When no match, a workspace's owner or admin, InfoCube's create,
   Data Vault on source tables, InfoCatalog without notes and proposals, the tabs' order): accepted as written?
9. **"Exactly two deliberate gaps":** the prototype's seed gives more under the app's rules (Q10). Which may stay:
   STATUS_CD In review (the Transformation topic wants it), Dim Date without an unknown member (the Unknown member topic
   wants it), BR-1 not covered while `status` is In review, unfed dimensional attributes? Proposal: count as "gaps" the
   mappings not approved and the model check lines; keep STATUS_CD In review and Dim Date's choice as named, deliberate
   ones (so four, each named by its topic), and feed or remove the unfed dimensional attributes; step 2a reports the
   exact list for your choice.
10. **The help test as a unit test** (every push, a required check) instead of a part of the full run? (Recommended.)
11. **Where Help shows:** the top bar of InfoMapper's pages (`AppShell`) and the landing's tile only; not in
    InfoDocumenter's editor bar or InfoCatalog's pages in Help 1? (Recommended.)
12. **The split** in the table above (2a, 2b, 2c, 3a, 3b, 4a, 4b, 5): accepted?

## Differences between the prototype and the app this slice touches

- The prototype decorates labels by their text and keeps it on by a `MutationObserver`; the app attaches the "?" by a
  prop with a registry (Q7), so a renamed label fails a test instead of silently losing its "?".
- The prototype builds the example in the browser in every window from `bikeModel()` and swaps it in; the app serves it
  from a read-only store on the server (Q1).
- The prototype's "Open in example" inside the example's window changes the topic in place (`showTopic`); the app
  navigates the example window to the topic's address (the same named window), which gives the same result.
- The prototype's landing renders for everyone and greys the tile; the app's landing exists only for catalog readers
  (D-91) (Q8).
- The prototype's labels "Copy of", "If not found" and its Unknown member label are not the app's (Q7).
- The prototype shows "Prototype: grant/end licence" and "Reset the prototype's demo data": no equivalent (PRD).
- `ideas.md` note 14 asked for the help "never a modal over the work"; H1–H5 replaced that with the overlay over the
  whole app and the example in its own window. Noted for D-100.

## Łukasz's answers, 8 December 2026

Step 1 accepted. The answers to the twelve questions:

1. **"Copied from":** yes, the "?" after "Copied from", and the Keys topic's text corrected as in Q7's table.
2. **Unknown member:** yes, the "?" right after the toggle.
3. **The refusal:** (a). No refusal text of the example's own: the bar's "Example · the same for everyone · read-only"
   mark and the app's existing reader refusal ("As a reader you cannot …").
4. **The approver:** (a). A read-only line "Approved by {person} · {date}" in both mapping panels (logical and
   InfoCube), in every workspace.
5. **The author:** yes, "Alex Modeller" (`alex.modeller@example.com`, Modeler) authors the example's mappings; Sam
   Reviewer approves them.
6. **The greyed InfoCatalog tile:** (a). Dropped from Help 1; D-91 unchanged; the "?" on the licensed tile stays.
7. **The texts:** TypeScript records.
8. **The text corrections:** yes, the seven corrections of Q7's table, as written.
9. **The gaps:** only a gap named on its topic's page may stay; every other gap the app's checks find in the seed is
   fixed in the seed. Step 2a reports the exact list first, for Łukasz's approval.
10. **The help test:** yes, a unit test, a required check on every push. The `CLAUDE.md` paragraph's last sentence
    becomes "The topics still to come are listed in `docs/help/README.md` with the help slice that brings them."
11. **Where Help shows:** only InfoMapper's top bar and the landing tile in Help 1.
12. **The split:** yes, 2a, 2b, 2c, 3a, 3b, 4a, 4b, 5.

## Step 2a: the seed and its gaps

**What was built.** The example is built in three parts, each under its layer's rules (AD-19, AD-33):
`src/data/example/ids.ts` (the fixed ids, `exampleId(key)` by `seedId`, the two people, the fixed times),
`src/data/example/seed.ts` (`addExampleModel`: InfoMapper's part), `src/modules/infocube/data/example.ts`
(`addExampleStar`: InfoCube's part) and `src/compose/example-seed.ts` (`buildExampleDb`, checked by the local adapter's
rules with `STORE_SCHEMA`). `npm run example:build` (`scripts/example-build.ts`) writes `src/data/example/example-db.json`
(251 KB); `tests/example-seed.test.ts` fails when the committed file is not what the builder makes, and checks the
content below. `npx tsx scripts/example-gaps.ts` prints every gap the app's own rules find. Nothing in the app reads the
file yet (step 2b).

**The seed's counts.** 2 people (Alex Modeller, Modeler; Sam Reviewer, Reviewer; both `@example.com`), the organization
"Example" with its `infocube` licence, the workspace "Example – Bike rental" (four-eyes on, InfoCube on, Data Vault 2.0
mode and InfoDocumenter off, English), 4 concepts, 10 entities (5 logical, 5 dimensional), 56 attributes (29 and 27;
5 foreign key copies; 2 calculated: `Rental.duration_min`, `Fact Rental.price_per_km`), 11 relationships (5 logical,
6 dimensional with their keys and roles), 2 systems, 6 tables, 33 columns, 11 classification links (BK, PII, TECH),
2 declared source keys, 28 mappings (26 approved, 2 In review), 18 dimensional mappings (all approved, 2 lookups through
Bike Model → Bike), 4 measures, Dim Bike's 3 unknown member values, 3 requirements with 5 links, 4 projects, 11 canvases
with 36 cards, each canvas in one row. Every approved mapping and dimensional mapping is created by Alex and approved by
Sam (`approved_by`, a fixed time, Sam its last updater); four-eyes' content author (`lastContentEditor`) is Alex. No
change events (as the demo's seed).

**Differences from the prototype's `bikeModel()`.** Types in the app's words (Integer → integer, Date → date, Decimal
→ decimal); Bike Model a Dictionary and Rental a Link (built-in stereotype codes); BR-3's kind `dq_rule` (the app's
name); the requirement card BR-3 on the overview as in the prototype. Foreign keys are not nullable, as the prototype's
`isNullable` says. Nothing else changed.

**Corrections to step 1.** Q10 (2) was wrong: BR-1 links the entity Rental, and an entity is covered when one of its
attributes is (D-31), so BR-1 is covered. Q10 (4): InfoCube's "under" check does not fire (see G4). There are no type
conflicts and no model consistency lines.

### The gaps the app's rules find, with a proposal each (for Łukasz's approval)

| # | Gap (where the app shows it) | Named on a topic's page? | Proposal |
| --- | --- | --- | --- |
| G1 | Model check "Dimensions without an unknown member": Dim Date, used by Fact Rental (the project home, the status bar, the cards' "!", Fact Rental's and Dim Date's panels) | Yes: Unknown member's example, "Dim Date has none: every rental has dates." | **Keep** (deliberate). |
| G2 | `CUSTOMER.PHONE → Customer.phone` In review (the mapping's line and status, the row's dot) | **No.** The PRD names it as a deliberate gap, but no topic's text mentions it. | **Keep and name it** on Four-eyes approval's page, its example becoming: "Four-eyes is on in the example: its mappings are approved by Sam Reviewer, not by their author. CUSTOMER.PHONE → Customer.phone is still In review: Sam has not approved it yet." Or approve it in the seed. |
| G3 | `RENTAL.STATUS_CD → Rental.status` In review | Yes: Transformation's example names the mapping, and its steps say "Keep it In review until the rule is agreed". | **Keep** (deliberate). |
| G4 | The PRD's deliberate model check "Rental.duration_min … input not covered" **does not occur**: both of `duration_min`'s inputs are mapped and approved, so InfoCube's "under" check (an approved dimensional mapping with an input not covered) finds nothing. "Show on canvas and model checks"' example promises it. | (the text names a gap that is not there) | **Change the topic's text**, not the seed: "The example's overview has one model check on purpose: Dim Date has no unknown member, and Fact Rental uses it." (G1, already deliberate). The other way, `RENTAL.END_TS → end_time` In review, would add a third mapping not approved. |
| G5 | Dim Customer.`home_district` not fed (its row's dot, the coverage of "Topic: History (SCD)" and "Topic: Several inputs") | No. History (SCD)'s example relies on it ("home_district changes add a version"), but nothing in the example carries a district for a customer. | **Fix in the seed:** a column `CUSTOMER.HOME_DISTRICT nvarchar(40)`, an attribute `Customer.home_district` (string) with an approved direct copy, and Dim Customer.`home_district` fed from it by an approved direct copy. Still 6 tables. |
| G6 | Not fed: the dimensions' surrogate keys (Dim Customer.`customer_key`, Dim Bike.`bike_key`, Dim Station.`station_key`, Dim Date.`date_key`) and Dim Date's `calendar_date`, `year`, `month` (row dots and the coverage of the InfoCube canvases) | No. They have no logical source: the warehouse makes them (the demo's star has the same). | **Keep and name them** in one sentence on InfoCube's page, its example becoming: "…Every organization sees it here, licence or not. The dimensions' surrogate keys and Dim Date's calendar have no feed: the warehouse makes them, so they show as not fed." |
| G7 | Source columns no mapping reads: `CODE.CATEGORY`, `CODE.CODE`, `CODE.LABEL` (the code table STATUS_CD's rule reads in words), `CUSTOMER.REFERRED_BY`, `CUSTOMER.CREATED_BY` (the source cards' empty dots) | CODE: yes, Transformation's example names "the generic CODE table". REFERRED_BY and CREATED_BY: no. | **CODE: keep** (Help 2's "A combined mapping at the logical level" can make them inputs). **REFERRED_BY and CREATED_BY: fix in the seed** by marking them Not needed (`not_needed`, slice 7b), the app's own way of saying a column is left out on purpose. |
| G8 | Not reported by the app, but a contradiction: `RENTAL.START_TS` and `END_TS` (`datetime`) are direct copies into `start_time` and `end_time` (`date`). Direct copy's first "Common mistake" is exactly that ("A direct copy that changes the type (a datetime into a Date) … make it a Transformation"); the app's type check accepts it. | Contradicts Direct copy's page. | **Fix in the seed:** `Rental.start_time` and `end_time` of type `datetime` (a rental starts at a time, not a day); the direct copies then fit, and Fact Rental's date keys keep their transformation. |

Nothing else: no type conflicts, no model consistency lines in any project, all three requirements covered (BR-1 1 of 1,
BR-2 3 of 3, BR-3 1 of 1), no facts' hints, no copied keys or relationships without them, no lost originals, no unknown
member value that does not fit. With the proposals, the deliberate gaps are G1, G2, G3, G6 and CODE's columns, each named
on its topic's page; step 3a writes the three text changes (G2, G4, G6) into the topics, and the help test (step 5) checks
that the app's gaps over the seed are exactly the named ones.

### Łukasz's approval of the gap list, 8 December 2026

G1 to G8 approved as proposed, with two additions:

- **G4:** the topic "Show on canvas and model checks" names G1 (Dim Date without an unknown member), and its "Open in
  example" opens the canvas "Topic: Role-playing dimensions" (where Dim Date's card is, so the check shows there), not
  the overview. (Step 3a: the topic's text and its target.)
- **G7:** `CUSTOMER.REFERRED_BY` is marked Not needed now; Help 2's topic "A relationship to itself" maps it and removes
  that mark. **Help backlog** (moves to `docs/help/README.md` in step 5): Help 2, "A relationship to itself": map
  `CUSTOMER.REFERRED_BY` (to a self-relationship of Customer) and clear its Not needed mark in the seed.
- **Help backlog** (Łukasz, 9 December 2026, after step 4a; moves to `docs/help/README.md` in step 5): a relationship to
  itself labels its ends "Role at the right end" / "Role at the top end", which have no "?"; Help 2's topic "A
  relationship to itself" adds them to `HELP_TERMS`.

Applied in the seed (step 2a's second commit): G5 (`CUSTOMER.HOME_DISTRICT nvarchar(40)` → `Customer.home_district` →
Dim Customer.`home_district`, both direct copies, approved by Sam), G7 (`REFERRED_BY` and `CREATED_BY` Not needed) and G8
(`Rental.start_time` and `end_time` of type `datetime`). The text changes of G2, G4 and G6 go into the topics in step 3a.
`tests/example-seed.test.ts` checks that the app's gaps over the seed are exactly the deliberate ones: G1, G2, G3, G6 and
G7's three CODE columns (`exampleGaps`, `src/compose/example-gaps.ts`, shared with `scripts/example-gaps.ts`).

## Step 3a: the topics' texts that differ from prototype 13b

The 22 topics (`src/domain/help/topics.ts`) are generated from the prototype's own `HELP.TOPICS` and `SOON` (evaluated,
not retyped), with these eleven texts changed, each as Łukasz accepted it; every other text is word for word.

| # | Topic | Part | Why | Text in the app |
| --- | --- | --- | --- | --- |
| 1 | Organizations and workspaces | How, step 2 | Q7: the app's tab order | "A workspace's home has its tabs: Overview, Documentation (with InfoDocumenter on), Baselines, People, Metadata conventions and Settings." |
| 2 | Show on canvas and model checks | In the example | G4 (with Łukasz's addition: the Role-playing canvas, where Dim Date's card and check are) | "The example's canvas Topic: Role-playing dimensions has one model check on purpose: Dim Date has no unknown member, and Fact Rental uses it." |
| 3 | Keys and foreign key copies | How, step 2 | Q7: the app says "Copied from" | "A foreign key is a copy of the other entity's key: Copied from names its original, and the copy follows the original's type." |
| 4 | Unknown member | How, step 3 | Q7: the lookup's field is "When no match" | "A lookup's When no match value should match the unknown member's text." |
| 5 | InfoCube | How, step 1 | Q7: a workspace's owner or admin | "A workspace's owner or admin turns it on in the workspace's Settings, under InfoCube. It needs the organization's licence." |
| 6 | InfoCube | How, step 2 | Q7: only a dimension is made from an entity | "Create a fact or a dimension from the Cube tab, or a dimension from a logical entity with Create dimension from this…, then map its attributes from the logical model." |
| 7 | InfoCube | In the example | G6 | "…Every organization sees it here, licence or not. The dimensions' surrogate keys and Dim Date's calendar have no feed: the warehouse makes them, so they show as not fed." |
| 8 | InfoDocumenter | How, step 1 | Q7: a workspace's owner or admin | "A workspace's owner or admin turns it on in the workspace's Settings, under InfoDocumenter. It needs the organization's licence." |
| 9 | InfoCatalog | How, step 3 | Q7: no notes or proposals yet | "Open an item for its definition, lineage, impact, catalog entry, owner and steward." |
| 10 | Four-eyes approval | In the example | G2 | "Four-eyes is on in the example: its mappings are approved by Sam Reviewer, not by their author. CUSTOMER.PHONE → Customer.phone is still In review: Sam has not approved it yet." |
| 11 | Data Vault 2.0 mode | How, step 2 | Q7: the reading is on source table panels | "Source table panels then show their Data Vault reading." |

"Open in example": a term topic's canvas with its object selected and centred (the prototype's `dia` and `sel`); a guide or
module topic the overview, except "Show on canvas and model checks", which opens "Topic: Role-playing dimensions" (G4).

## Earlier specs changed

| Spec | Change | Reason |
| --- | --- | --- |
| `e2e/slice-39/S39-01-room.spec.ts`, "with All apps long names are not cut to a few letters at 1,280 and 1,440 px" | At 1,280 px with "All apps" shown, a cut switcher name keeps at least **140 px** (was 180); 1,440 px keeps 180 | Slice 48's step 3a puts Help in the top bar at every width (28 px and the bar's 10 px gap from 1,500 px down). At 1,280 px the organization switcher then keeps 145 px, about 20 characters of a long name. Łukasz's choice (a), 9 December 2026; the server badge and the bar's layout stay as they are. |
| `e2e/slice-48/S48-03.spec.ts` (this slice's own, step 3a) | "Several inputs" now has its figure (`help-figure` count 1, was 0); a module's topic has none | Step 3b's figures. |
| `e2e/slice-48/S48-04-place.spec.ts` (this slice's own, step 2b) | Reads the example's plain path (`path-organization`, `path-workspace`) and checks it has no switchers | Step 2c took the switchers' menus out of the example window. |

## The full run's parts: sixteen since step 3a, seventeen since step 4b

Łukasz's instruction (9 December 2026): part 13 peaked at 1,879 MB and slice 48's later steps add to it; no part should be
expected above about 1,700 MB. Parts 5 and 7 had also peaked above that (1,717 and 1,788 MB for part 5, 1,534 and 1,835
MB for part 7, in the full runs 48170590877 and 48242412000). Cut in folder order (CLAUDE.md's rule), each of the three
in two where its heap had grown most, by the folders' heap at their first test in those runs' memory logs:

| Was | Now | The heap at the cut (the folder's first test) |
| --- | --- | --- |
| part 5: `slice-07c` to `slice-09` | part 5: `slice-07c` to `slice-08`; part 6: `slice-09` | 1,311 and 1,495 MB at `slice-09` |
| part 7: `slice-12b` to `slice-15d` | part 8: `slice-12b` to `slice-14b`; part 9: `slice-15a` to `slice-15d` | 877 and 1,362 MB at `slice-15a` |
| part 13: `slice-41` to `slice-48` | part 15: `slice-41` to `slice-44`; part 16: `slice-45` to `slice-48` | 1,142 MB at `slice-45` |

`PART_STARTS` (`e2e/parts.ts`): `slice-02a`, `slice-03b`, `slice-06a`, `slice-07c`, `slice-09`, `slice-10a`, `slice-12b`,
`slice-15a`, `slice-16`, `slice-22`, `slice-25`, `slice-27`, `slice-36`, `slice-41`, `slice-45`. The workflow reads the
count from the list; `tests/e2e-parts.test.ts`, `scripts/e2e.ts` and `CLAUDE.md` updated.

**Step 4b** (Łukasz, 9 December 2026): the last part grew with slice 48's own specs (1,246 → 1,547 → 1,699 MB in the
full runs 48246828361, 48262494080 and 48272098880) and steps 4b and 5 add more, so it is cut in folder order into
part 16 (`slice-45` to `slice-46`) and part 17 (`slice-47` to `slice-48`). `PART_STARTS` ends `…, slice-41, slice-45,
slice-47`. Parts 10 and 13 (1,703 and 1,726 MB, no change in their specs) stay unless one passes 1,900 MB.

## Step 3b: the figures

**What is drawn.** Each of the ten term topics shows, under "In the example", the canvas its "Open in example" opens
(`topic.open.canvas`), drawn by the documents' figure engine (`figureDrawing`, D-82) from the example's committed seed
with InfoCube's roles, feeds and lines (`documentStateFor`): "as on the canvas", the whole canvas, colour, crow's foot,
every entity, table and mapping in scope. The seed lays each topic canvas out in one row, so the figure reads left to
right and is wider than tall (H3.1). The caption is the canvas's name without "Topic: " (the prototype's). The guides and
the modules have none. The code is `src/compose/help-figures.ts` (the drawing), `src/app/help/figure/[topic]/route.ts`
(the file), `src/compose/help-figure-ui.ts` (InfoDocumenter's IBM Plex files and `withFonts`, through the composition
root) and `src/app/_components/help-figure.tsx` (the image).

**For everyone (H5.6).** No licence plays a part: the engine is InfoMapper's domain and the seed is the same for
everyone. The file needs a session only (the proxy's rule for a resource the page fetches, as a thumbnail: 401 without
one, `HELP_FIGURE_PATH`); every organization, role and the example window read the same file.

**Drawn once per build.** `/help/figure/{topic}` is a route handler with `generateStaticParams` over the ten topics and
`dynamicParams = false`: `next build` prerenders the ten answers (`● (SSG)` in the build's route list, ten `.body` files
of about 7 to 17 KB, Role-playing dimensions 10.1 KB) and the server never draws a figure again; another topic answers 404.
Why the build: the seed changes only with a deployment, so a figure drawn per request or per server instance would draw
the same thing again (on Vercel every new instance would). In development (`npm run dev`, the e2e run) there is no
prerender: the figure is drawn once per server process (`helpFigure`'s memo).

**What a figure costs the first time.** On the laptop, in Node: the example's snapshot and all ten figures 52 ms, one
figure 2 to 20 ms (the first one 20 ms, with the snapshot). In the browser, once per page: the figure's JSON (at most
about 17 KB), the five IBM Plex WOFF2 files the figures use (296 KB, the same unmodified files the app serves, cached by the
browser) and one blob per figure; a later visit to the topic reuses the image.

**When it cannot be drawn.** The drawing answers `{ drawn: false }` for a canvas the seed lacks or a drawing that throws
(never an error, so a broken figure cannot fail the build; the unit test fails instead). The page shows "The figure could
not be drawn." for that answer, a failed request or a failed font load, and everything else works (the sections, "Open
in example", the other topics); the next visit asks again.

**Tests.** `tests/help-figures.test.ts` (AC-5): the ten term topics have a figure and no other topic does; each figure is
drawn from the canvas its "Open in example" opens (the canvas in `helpPlace(topic).href`), with exactly that canvas's
cards, under their objects' names, left to right, on one row, wider than tall; the caption; drawn once per process.
`e2e/slice-48/S48-03-figures.spec.ts`: every term topic's figure as Łukasz, Kasia Zielińska and Marek Lis (no licence),
the SVG holding its canvas's cards' names and IBM Plex; in the example window; a failed file's line with the rest of the
page working; 401 without a session, 404 for a topic without a figure; and the screenshot below (`SCREENS=<folder>`).

![Role-playing dimensions with its figure, as Marek Lis, 1,280 px](slice-48-screens/s48-help-roles-figure.png)

## Step 4a: the "?" next to a term

**The registry** is `HELP_TERMS` (`src/domain/help/terms.ts`): per key the label as the panel shows it (or its start,
for "Role of …"), the topics it explains and the files that draw it. A panel piece names its key (`help` on the panels'
`Field` and `Fold`; `HelpTerm` beside the Unknown member toggle and in the "Copied from" note) and draws the "?" only
while its own label reads as registered (`termMatches`), so a renamed label loses its "?" rather than explaining
something else. `tests/help-terms.test.ts` checks that every key's topics exist and are terms, the matching, and that
each named file holds the key; step 5's help test builds on it.

**The "?"** (`src/ui/help-term.tsx`) is a 24 px icon button (D-89's target) with the prototype's question-mark circle,
`title` "What is {titles}? Example and help page", `aria-label` "Help: {titles}". Its pop-over is a Radix pop-over in the
menus' look (`MENU_CONTENT`, 300 px): per topic its title (with the InfoCube chip for an InfoCube topic), its one-sentence
definition (`short`) and "See example →", which closes the pop-over and opens the topic's help page. Esc closes it and is
stopped there (a capture listener on `window`, as the help page's), so the canvas never sees it and keeps its selection;
a click elsewhere closes it. It writes nothing. The same in every role and in the example (its panels are read-only, the
"?" is not).

**The labels against the PRD's list** (`slice-48-help-1.md`, "The "?" next to a term"):

| PRD | In the app | Why |
| --- | --- | --- |
| How the value is carried | the same, in both mapping panels (logical and InfoCube): Direct copy and Transformation | – |
| Reads from the logical model | the same, the InfoCube mapping panel's fold | the "?" beside the fold's header (at its right end, after the count): a button inside the disclosure button would be invalid HTML |
| Calculated from | the same, both forms of the fold (an attribute that is not calculated and one that is) | as above |
| Flags | the same | – |
| **Copy of** | **Copied from**, in the copy's note ("Copied from {original}" and "Copied from …, which was deleted") | the app's wording (Q7, Łukasz's answer 1); not a label but the note's first words, the "?" right after them |
| Fact type, Grain, Additivity, History | the same | – |
| Measure | the fold "Measure" on a fact's attribute | not the fact's "Measures" field, nor the toggle "Measure" inside the fold (Q7) |
| Role of … | "Role of {entity}", both ends of a relationship | a relationship to itself labels its ends "Role at the right end" / "Role at the top end": no "?" there (Q7's proposal) |
| **Unknown member** | the toggle's own text; the "?" right after the toggle | Łukasz's answer 2. The "?" stands after the toggle's group (`flag-cube-unknown`), not inside it, so the group holds the toggle alone (slice 22's helper reads its button by name) |

**The look against the prototype.** The prototype's "?" is a 16 px circle; the app's is the same circle in a 24 px
target (D-89, S37). The pop-over is the app's menu look (radius, hairline, `shadow-pop`), the prototype's layout.

**Tests.** `tests/help-terms.test.ts` (above). `e2e/slice-48/S48-01.spec.ts`: as Łukasz, Kasia Zielińska and Marek Lis
every term topic's place in the example shows the "?" of each registered label there (all twelve keys between them, two
"Role of" on a relationship), the Unknown member pop-over's title, definition and "See example →" opening its page, the
data file unchanged; a mapping's "?" with both topics, Esc closing it with the mapping still selected and no help page,
a click elsewhere closing it, then Ctrl+Z undoing the alias written before; "Copied from" on Bike.model_code and the
Unknown member "?" right after its toggle, on its line. Slice 10c's and slice 22's specs pass unchanged.

## Step 4b: the "?" next to a module or a feature

**The registry.** `HELP_MODULES` (`src/domain/help/terms.ts`), the terms' sibling, joined with them in `HELP_LABELS`: the
same shape (the label, or its start for "Baselines (…)", the module's topic, the files that draw it), the same `HelpTerm`
button and pop-over as step 4a. `tests/help-terms.test.ts` checks the six places, that each names a module topic, the
matching and that each file holds the key.

**The six places, against the list:**

| Place (AC-2 as amended) | In the app | Note |
| --- | --- | --- |
| Settings, "Data Vault 2.0 mode" | after the check box's label, outside it | a button inside a `<label>` would be part of the label's click target |
| Settings, "InfoCube" | in the InfoCube box's heading, after its name | – |
| Settings, "InfoDocumenter" | in the InfoDocumenter box's heading, after its name | – |
| Settings, "Four-eyes approval" | after the check box's label, outside it | as Data Vault 2.0 mode |
| The workspace home's "Baselines ({n})" tab | right after the tab, outside its link, in the tab row | the tab's label carries the count, so the registry matches "Baselines (" by its start |
| The InfoCatalog tile of the apps' page | in the tile's heading, after "InfoCatalog" and its "New" chip | the apps' page now holds the help page too (`CatalogLanding`'s `helpPlaces`), so "See example →" opens there; no greyed tile without the licence (D-91 unchanged) |

None differs from the list in what it explains; the differences are where the "?" stands, for the reasons above.

**Who sees each place today.** The Settings tab and the Baselines tab are in every role's tab row (Owner, Admin,
Modeler, Reviewer, Reader, a guest too): Settings is editable by the Owner and the Admin only (`workspace.edit_settings`),
read-only for the others; the InfoCube and InfoDocumenter boxes show with or without the organization's licence
(`src/compose/settings.tsx`), so every role sees all four "?". The apps' page shows only to a member (not a guest) of an
organization that holds the `infocatalog` licence (`opensCatalog`); there the InfoCatalog tile has its "?". The example's
own workspace home shows the Baselines tab and Settings (read-only, the reader's) with their "?".

**On the demo (not KB).** Łukasz (InfoMate's owner, Owner of Retail Co – DWH): Settings editable, the four "?"; the
Baselines tab's "?"; no apps' page on the demo as seeded (no organization holds `infocatalog`; with the licence granted in
the e2e seed the tile shows its "?"). Kasia Zielińska (Reader, a guest from Retail Co): Settings read-only with the four
"?"; the Baselines tab's "?". Marek Lis (Retail Co's owner, Owner of Sales analytics, no licence): after sign-in no apps'
page (Retail Co holds no InfoCatalog licence) and so no tile; Settings of Sales analytics editable with the four "?"
(InfoCube's and InfoDocumenter's boxes say "Retail Co has no InfoCube licence." and "… no InfoDocumenter licence.", their check boxes disabled); the Baselines tab's "?".

**Tests.** `tests/help-terms.test.ts` (above). `e2e/slice-48/S48-02.spec.ts`: Settings and the Baselines tab as Łukasz,
Kasia Zielińska and Marek Lis (each "?" beside its label, never inside it; InfoCube's, Four-eyes' and Baselines'
pop-overs with "See example →" opening the module page with "What it is for", "How to use it", "In the example"; the data
file unchanged); Esc and a click elsewhere closing a pop-over; the InfoCatalog tile's "?" with the licence; Marek without
it: no apps' page, no tile; the example's workspace home and its read-only Settings.

## The full run's parts: nineteen since step 5

Łukasz's instruction (9 December 2026), with the rule now in `CLAUDE.md` ("Heap rules"): a part above 1,700 MB in two full
runs in a row is cut in two where its heap grows most, in folder order; a part above 1,900 MB is cut at once.

| Was | Its peaks | Now | Why there |
| --- | --- | --- | --- |
| part 7: `slice-10a` to `slice-12a` | 1,505 and 1,828 MB (step 4a, step 4b) | part 7: `slice-10a` to `slice-10c`; part 8: `slice-11` to `slice-12a` | Łukasz's cut at `slice-11` |
| part 10: `slice-16` to `slice-21` | 1,703 and 1,737 MB (step 4a, step 4b) | part 11: `slice-16` to `slice-18`; part 12: `slice-19` to `slice-21` | in run 48283049341 its heap grew most in `slice-17` (636 → 1,124 MB) and `slice-18` (to 1,385 MB); `slice-19` starts the second half on a fresh server |

`PART_STARTS` (`e2e/parts.ts`): `slice-02a`, `slice-03b`, `slice-06a`, `slice-07c`, `slice-09`, `slice-10a`, `slice-11`,
`slice-12b`, `slice-15a`, `slice-16`, `slice-19`, `slice-22`, `slice-25`, `slice-27`, `slice-36`, `slice-41`, `slice-45`,
`slice-47`. `tests/e2e-parts.test.ts`, `scripts/e2e.ts` and `CLAUDE.md` updated.

## Step 5: help goes with development

**The help test** (`tests/help.test.ts`, a unit test in CI's required `check`, with `tests/lib/help-labels.ts`): it reads
every `.tsx` file under `src/` with TypeScript's AST and finds each "?" place that names its key as a literal
(`help="…"` on `Field`, `Fold` or a tile, `term="…"` on `HelpTerm`). For each it follows the label to the texts it can
show (a literal; a template's start; a conditional's branches; a constant of the file or an imported one, such as
`UNKNOWN_TEXTS.flag` and `CATALOG_TILE.name`; a function's returns, such as `roleLabel`; the tuples a `.map` reads, as
the workspace home's tabs) and checks: the key is registered; the label still reads as the registry says; a `HelpTerm`
shows its label beside it (the check box's text, the heading, the tab); the file is one the registry names, and every key
is drawn in each file it names; every topic a key names exists; `docs/help/README.md` lists every topic still to come
under its help slice and every active topic. An expression it cannot follow is reported, never passed. With it, as the
help test of D-101: `tests/help-topics.test.ts` (every active topic's texts by kind, the 75 with their help slice, every
"Open in example" canvas and object in the seed and on its canvas), `tests/example-seed.test.ts` (the committed seed is
the builder's; its content; exactly the deliberate gaps) and `tests/help-figures.test.ts`. `tests/help-terms.test.ts`
became `tests/help.test.ts` (its file-text check replaced by the AST's).

**The proof.** A throwaway branch `throwaway/s48-help-test` from `0214e48` renamed "How the value is carried" to "How the
value is moved" in `src/app/_panels/mapping-panel.tsx`; CI runs on pull requests (and pushes to `main` and `dev`), so it
went up as the draft pull request #133 into `dev`. CI's `check` failed on the help test alone (1 file failed, 262 passed;
run https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48297976536):

```text
FAIL tests/help.test.ts > every "?" in the app > sits on a label that still reads as the registry says
AssertionError: src/app/_panels/mapping-panel.tsx:430 <Field> carried: the label "How the value is moved" shows "How the
value is moved", not "How the value is carried" as the help registry (src/domain/help/terms.ts) says. Rename it in the
registry and its topics too, or put the label back.
```

The pull request was closed without merging and the branch deleted.

**The docs.** `CLAUDE.md`: the Definition of Done's paragraph word for word, the slice's summary, "Help and the example"
in the architecture, slice 48's helpers, `npm run example:build`, the heap rules. `docs/help/README.md`: how the help is
built and changed, the help test, the 22 topics, the backlog (the 75 by chapter with their help slice; the notes:
`CUSTOMER.REFERRED_BY`, "Role at the right end" / "Role at the top end", "Proposals from InfoCatalog to InfoMapper"
waiting for InfoCatalog 3). `docs/decisions.md`: D-100, D-101, AD-46 and the notes on D-82, D-98 and AD-09. `docs/ideas.md`:
note 14 done for Help 1, "Left by slice 48" with Help 2 to 5, and "A report entity reads attributes of several entities".
`docs/inventory-prototype-vs-app.md`, `docs/known-limitations.md` (a reader's editing hints, the shared folds, English
only, figures at build) and the README.

**`ui:check`** (`npm run ui:check -- --label s48-step5`, the screens added to `scripts/ui-check.ts`): `help-page` (the
help over the workspace home), `help-term` (Direct copy with its figure, from 762 px, where the topics' list shows),
`help-popover-term` (a mapping's "How the value is carried"), `help-popover-module` (Settings' InfoCube),
`example-overview` and `example-term` (the example's window: its bar, its overview, Direct copy's mapping selected),
beside `workspace-home`, `workspace-settings` and `canvas-mapping`, at 1,280, 1,440 and 1,920 px light and dark and 390 px
light: no overlaps, spills, crowded words, controls past the edge or cut texts. One finding was the slice's own and is
fixed: the pop-over's "See example →" was 20 px tall (now `min-h-target`, 24 px; `s48-step5b`). The other small targets
are the ones the same screens had before (native check boxes of 13 px in Settings and the left panel, the panels' link
buttons of 16 px).

**The full run** on `9f2f90e` (it contains `dev`'s head): run 48301123091, 17 min 17 s from start to end, 1,195 passed, 17
skipped, 0 failed, 0 flaky, no server restarted.

| Part | Folders | Time (min) | Heap peak (MB) |
| --- | --- | --- | --- |
| 1 | `fixes`–`slice-01b` | 13.6 | 1,523 |
| 2 | `slice-02a`–`slice-03a` | 10.0 | 1,352 |
| 3 | `slice-03b`–`slice-05a` | 8.5 | 1,779 |
| 4 | `slice-06a`–`slice-07b` | 7.2 | 1,611 |
| 5 | `slice-07c`–`slice-08` | 4.4 | 1,569 |
| 6 | `slice-09` | 3.1 | 900 |
| 7 | `slice-10a`–`slice-10c` | 7.0 | 1,239 |
| 8 | `slice-11`–`slice-12a` | 2.5 | 993 |
| 9 | `slice-12b`–`slice-14b` | 6.3 | 1,422 |
| 10 | `slice-15a`–`slice-15d` | 5.6 | 1,194 |
| 11 | `slice-16`–`slice-18` | 4.3 | 1,304 |
| 12 | `slice-19`–`slice-21` | 3.4 | 1,148 |
| 13 | `slice-22`–`slice-24` | 4.4 | 1,090 |
| 14 | `slice-25`–`slice-26` | 5.3 | 1,284 |
| 15 | `slice-27`–`slice-35` | 10.6 | 1,387 |
| 16 | `slice-36`–`slice-40` | 5.8 | 1,470 |
| 17 | `slice-41`–`slice-44` | 5.1 | 1,319 |
| 18 | `slice-45`–`slice-46` | 2.1 | 788 |
| 19 | `slice-47`–`slice-48` | 5.1 | 1,319 |

Parts 7 and 10's halves peak at 993 to 1,304 MB. Part 3 (no change in its specs) peaked at 1,779 MB, above 1,700 MB once
(1,550 MB in step 4b's run): by the heap rule it is cut if the next full run puts it above 1,700 MB again.

## Manual acceptance (Łukasz, on KB, on `dev`'s preview after the merge)

Sign in on `dev`'s preview with your own account and open KB's workspace "Kanton Basel". Before each step note what you
see (the canvas, the selection); every step ends with it unchanged.

**AC-1, a "?" next to a term.**
1. On a canvas, make one small change you can undo (for example move a card a little).
2. Click a mapping line between a column and an attribute. In the details panel, find the field "How the value is
   carried" (Direct copy / Transformation): a small "?" right after its label.
3. Click the "?". A pop-over shows "Direct copy" and "Transformation", each with its one-sentence definition and
   "See example →".
4. Press Esc: the pop-over closes and the mapping is still selected. Open it again and click on the canvas's empty
   space: it closes.
5. Press Ctrl+Z: your change from step 1 is undone.
6. Optionally: an attribute's "Flags" (and "Copied from" on a copy), an attribute's "Calculated from" fold, a
   relationship's "Role of {entity}", and in InfoCube a fact's "Fact type" and "Grain", a measure's "Measure" and
   "Additivity", a dimension's "History" and "Unknown member", a dimensional mapping's "How the value is carried" and
   "Reads from the logical model" each have their "?".

**AC-2, a "?" next to a module or a feature.**
1. On the workspace home, tab "Settings": a "?" after "Data Vault 2.0 mode", after "InfoCube" in its box's heading, after
   "InfoDocumenter" in its box's heading and after "Four-eyes approval".
2. Click the "?" after "InfoCube": the pop-over says "InfoCube" and its definition. Click "See example →": the help page
   opens on InfoCube with "What it is for", "How to use it" and "In the example". Click "← Back to work".
3. In the home's tab row, a "?" right after "Baselines (n)": its pop-over and "See example →" open "Baselines".
4. If your organization holds the InfoCatalog licence, sign out and in again: on "InfoLabs apps" the InfoCatalog tile has
   a "?" after its name and "New". Without the licence there is no apps' page and no tile (the greyed tile was dropped,
   D-91 unchanged); the automated test S48-02 checks the tile with a licence.

**AC-3, the help page.**
1. On a canvas, select a card and note the view.
2. Click "Help" in the top bar (the "?" circle; the word shows above 1,500 px), or "Help and examples" in the workspace
   menu: the help covers the app on "Organizations and workspaces".
3. On the left, the chapters A to L: 22 topics clickable; the others greyed with "Help 2" to "Help 5" (hover one: "Comes
   with Help n"); a click on one does nothing.
4. Click "D. Mappings › Direct copy": "The problem", "How to do it in InfoMapper", "In the example" with a figure of the
   canvas "Direct copy", "Open in example" and "Common mistakes".
5. Press Esc (or "← Back to work"): the canvas, the selection and the view are as in step 1.

**AC-4, "Open in example" in a new window.**
1. Open Help, topic "Direct copy", click "Open in example": a new window opens on the example's canvas "Topic: Direct
   copy" with `CUSTOMER.EMAIL → Customer.email` selected and centred; the top bar says "Example – Bike rental" and
   "Example · the same for everyone · read-only".
2. In KB's window, Help, topic "Role-playing dimensions", "Open in example": the same example window shows its canvas
   with the relationship selected.
3. In the example window, click an entity card and try to rename it in its panel: the Name field is read-only (it
   takes no typing), and the panel has no Delete or other editing button; nothing there can be changed.
4. Back in KB's window: the canvas and selection as before, Ctrl+Z undoes your own last change (not anything of the
   example), Back works as before, and the workspace switcher lists KB's workspaces without "Example – Bike rental".
5. With the browser's pop-ups blocked for the preview, "Open in example" says "The browser blocked the new window. Allow
   pop-ups for this page, then try again."

**AC-5, the example's content.**
1. In the example window, the project switcher: four projects "Learn: A Getting started", "Learn: C The logical model",
   "Learn: D Mappings", "Learn: G InfoCube".
2. In "Learn: A Getting started", the canvas "Overview: logical model" shows the five entities (Bike Model, Bike,
   Rental, Customer, Station); in "Learn: G InfoCube", "Topic: Role-playing dimensions" shows Fact Rental with Dim
   Station (Start station, End station) and Dim Date (Start date, End date), each playing two roles. The Rental star
   (Fact Rental, Dim Customer, Dim Bike, Dim Station, Dim Date) is spread over that project's canvases. InfoCube shows although your organization's licence
   plays no part.
3. Click an approved mapping (for example `CUSTOMER.EMAIL → Customer.email`): its panel says "Approved by Sam Reviewer ·
   {date}".
4. Compare one help figure (for example "Role-playing dimensions") with its canvas in the example window: the same cards
   and lines.

**AC-6, help goes with development.**
1. On GitHub, `CLAUDE.md` on `dev` has the paragraph "Help goes with development (Definition of Done)" under "How we
   work".
2. The report of step 5: the help test, and the throwaway branch's failing run with its message (above).
3. `docs/help/README.md` on `dev`: the help backlog.
