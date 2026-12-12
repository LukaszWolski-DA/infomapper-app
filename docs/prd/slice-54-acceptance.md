# Slice 54 – The InfoLabs portfolio on the start page: acceptance doc

Step 1 (reconnaissance), 12 December 2026, on `slice/54-infolabs-portfolio` from `dev` at `5079039` (slice 53's tag
commit after `f985c84`). No application code in this step. Every statement about the app below was read in the code (file
and function given).

## 0. The files

| File | Copied to | `cmp` | SHA-256 |
| --- | --- | --- | --- |
| `Downloads/slice-54-infolabs-portfolio.md` | `docs/prd/slice-54-infolabs-portfolio.md` | equal | `35f31e30…fe5f`, as the prompt gives |
| `Downloads/infomapper-prototype-18.html` | `docs/prd/slice-54-prototype.html` | equal | `a14eafd9…bcdf15`, as the prompt gives |

No " (1)" suffix. `docs/prototype/infomapper-prototype-with-sources.html` is not replaced in this step: the PRD calls
prototype 18 "the reference for the look only" and its texts lose to the PRD's, so I propose replacing the frozen reference
with it at the closing, once Łukasz has accepted the slice (D-P6).

**The slice number** 54 is free: the tags end at `slice-53`, `docs/prd/` has no other `slice-54-*`, `docs/decisions.md` has
no D-104 yet (the highest is D-103). **The path** is the full path without a migration, as the PRD assumes, but it changes
shared infrastructure if D-P1 (a) is taken: the e2e sign-in helper every spec uses (§ Q5), which by "Test runs"' exception
means a full run in step 2 as well as at the closing.

## Q1. Who reaches the start page today? (first)

**Only a person who reads an organization's InfoCatalog.** `src/app/page.tsx` (`Landing`) renders the landing zone when
`catalogReadableFor(user.id, session.unlocked)` gives at least one organization, i.e. `opensCatalog`
(`src/domain/permissions.ts`): the organization unlocked in the session, **holding the live `infocatalog` licence**, and the
person **its member** (an `organization_member` row; a guest has none). Everyone else is redirected to the last used
workspace (or the first, or the organization's password form); "No workspace yet" stays for a person without any.

"All apps" in InfoMapper's top bar follows the same rule per shown organization (`ShellData.allApps`,
`src/app/_lib/shell.ts` line 189, drawn by `AllApps` in `top-bar.tsx`). So a person without the licence **never sees the
start page and has no way to it**: `/` redirects them, and there is no button. This is D-91 as decided ("everyone else, a
guest of a licensed organization included, is taken to a workspace as before"; "All apps … shown while the person reads
the shown organization's catalog"). D-100 named the greyed tile as not in Help 1 and left D-91 unchanged.

Seen on the demo (`npm run demo` on a fresh copy, `.data/preview-54.json`, where no seed grants `infocatalog`, C5):
Łukasz's sign-in goes straight to "Sales analytics" and the top bar has no "All apps" (screen 01). With the licence granted
in that copy (`scripts/licence.ts`, the copy only) the same sign-in shows the landing zone (screens 02–04).

Prototype 18 answers it differently: sign-in always opens the start page (`signIn()` → `go("landing")`), "All apps" is
always there, and the InfoCatalog tile without the licence is greyed (`pf-off`: its text, bullets, icon and tag at 50 %),
saying «{organization} has no InfoCatalog licence.» with "Open InfoCatalog" disabled.

**What "everyone signed in sees it" takes** is D-P1 below. In short: a change of D-91's landing rule (`page.tsx`, the
`LandingPage` composition, `opensCatalog`'s use for "All apps"), a greyed tile, a help text, and the e2e sign-in helpers.

## Q2. Where the sections, the page and the data file live

The portfolio is the platform's, not InfoCatalog's (AD-33: a module's part may import InfoMapper's layers, never the
reverse, and InfoMapper's layers never import a module). It names the modules only as words and help topic ids, which
InfoMapper's domain already does (`src/domain/help/topics.ts` has `m_infocube`, `m_infodoc`, `m_infocatalog`). So:

- **The data file:** `src/domain/portfolio/portfolio.ts` (D-T1): pure, typed, `as const` texts, the four statuses as a closed
  list (`PORTFOLIO_STATUSES`: `live`, `build`, `designed`, `idea`) with their words, the date as a field, each flow card's
  and column's help topic id. Its test `portfolio.test.ts` next to it. The help topics are the precedent for content as
  domain data (`HELP_TOPICS`).
- **The sections and the page:** `src/app/_components/portfolio.tsx` (D-T2): `PortfolioSections` (under the tiles) and
  `PortfolioPage` (the page's body), drawn from the data file with the shared components. In `src/app` because they open
  the help page (`HelpPage` and `openHelp` are what the landing zone already uses: `landing.tsx` imports
  `@/app/_components/help-page` and `platform-bar`, so a module's `app` part importing these is the existing pattern).
  `CatalogLanding` (`src/modules/infocatalog/app/landing.tsx`) renders `PortfolioSections` after its tiles.
- **The page's route and address:** `/infolabs` (D-T3), `src/app/infolabs/page.tsx`: a session or `/sign-in` (the proxy's
  default, no exception), then `PlatformBar` with the title «InfoLabs apps» (D-P4), `PortfolioPage` and `HelpPage` (for
  the help links). It reads nothing from the store but the session and the person's name for the bar. It is not a module
  page, so it does not go through `src/compose/`. Alternatives: `/apps/infolabs` or `/about`; `/infolabs` names the thing.
- **If D-P1 (a) or (b):** the landing zone stops being InfoCatalog's alone. Moving it now is not needed (the module renders
  InfoMapper's pieces, which is allowed), but the decision of when to show it moves out of the catalog: `src/app/page.tsx`
  decides "start page or redirect" from the session alone, and `LandingPage` (`src/compose/catalog-pages.tsx`) gets an
  `organization` and a `catalog` that may be "not available" (no catalog read then). AD-41's note says "`opensCatalog`
  decides the landing zone and All apps": that note changes (D-T4).

## Q3. The help links

**How the tile's "?" works today:** `HelpTerm term="infoCatalog"` (`src/ui/help-term.tsx`) opens a popover with each
registered topic's title and definition and «See example →», which calls `openHelp(topic)` (`src/ui/help-store.ts`);
`HelpPage` (mounted by `CatalogLanding` with `example={false}`) shows the page over the start page, closed by «← Back to
work», Esc or the browser's Back (the store pushes its own history entry). The registry is `HELP_MODULES.infoCatalog` in
`src/domain/help/terms.ts`, whose `where` names `landing.tsx`.

**The PRD's correction:** it says a module's name opens its topic "as the landing zone's tile '?' does today". The "?" does
not open the topic: it opens a popover first. A name that is a link opens the topic directly, `openHelp(topic)`, the same
function «See example →» calls (D-T5). It is not a "?", so it needs no `HELP_TERMS` key and the help test's AST rules
(`tests/lib/help-labels.ts`, which read `HelpTerm` and the `help` prop) do not see it; instead the data file's topic ids
are checked against `HELP_TOPICS` in its unit test (every id exists and is active, not in `HELP_SOON`).

**The topics** (checked in `topics.ts`):

| Name | Topic | Note |
| --- | --- | --- |
| Sources (flow) | `b_systems` «Source systems and tables» | chapter B's first topic, as the PRD assumes |
| InfoMapper (flow, column) | `a_orgs` «Organizations and workspaces» | chapter A's first; InfoMapper has no module topic (D-P3) |
| InfoCube | `m_infocube` | |
| InfoDocumenter | `m_infodoc` | |
| InfoCatalog | `m_infocatalog` | |
| InfoLabs platform (column) | none, or `a_orgs` (D-P3) | the PRD names no topic for it |

The help page opens on the start page and on the new page, in either theme; the example's "Open in example" works there
as on the landing zone today (it opens the example's window). **The sentence in chapter A:** `a_orgs` does **not**
describe the start page today (its `how` is the top bar's path, the menus, the home's tabs, the banner); the only words on
the apps' page are in `m_infocatalog`'s `how` («Open it from the `InfoCatalog` tile on the apps' page (`All apps`) … without
it there is no tile.»). Proposal (D-T6): a new first `how` item in `a_orgs`: «After sign-in the start page, `InfoLabs
apps`, shows the apps; under them it shows how InfoLabs fits together and what comes next, and `See everything InfoLabs
does` lists what each app does today.» (wording per D-P1: "After sign-in" holds only with (a); with (b) «`All apps` opens
the start page …»). If D-P1 greys the tile, `m_infocatalog`'s «without it there is no tile» becomes «without it the tile is
greyed», in the same pull request (help goes with development).

## Q4. The design system's pieces

From `src/ui/components` (the control-style guard applies to every new `.tsx` outside `src/ui`):

- «See everything InfoLabs does →» and «← Start page»: `next/link` with `buttonVariants({ variant: "secondary" })` (`sm` for
  the page's back link), as the tiles' buttons are links with `buttonVariants`.
- The flow's and the "next" cards: `cardVariants` (`card.tsx`) or plain sections as `Tile` is today (`rounded-lg border
  border-im-line`); the "next" cards' dashed edge (`Idea`) and the Designed card's accent edge are new looks.
- The platform band's chips: `TAG_CHIP` / `chipVariants` (`chip.tsx`) are near the prototype's pill (`999px`, 12.5 px);
  the prototype's own size goes to `text-small` (12 px), never under 12 px (`tests/text-size-guard.test.ts`).
- Tokens exist for every colour the prototype uses: `bg-im-physical-soft`/`text-im-physical` (Sources),
  `bg-im-logical` with **`text-im-on-accent`** (InfoMapper's card and column header; the prototype's hard-coded `#dfe3fb`,
  `#fff` and dark `#11163a` become the token, which is already dark on the light accent in dark mode, as the primary button
  shows on screen 03), `bg-im-logical-soft`/`text-im-logical` (InfoCube), `text-im-map` and `bg-im-map-soft` (InfoCatalog),
  `bg-im-panel` (the band, column headers, "Next across"), `border-im-line-control` (dashed).
- **New in `src/ui` (D-T7):** one `StatusMark` (`src/ui/components/status-mark.tsx`): the 10 px mark per status (Live a
  filled `im-map` dot, In build a filled `im-logical` dot, Designed an `im-logical` ring, Idea a dashed `im-line-control`
  ring), `aria-hidden`, always followed by its word; and `PortfolioLegend` built from it. No other new component; the flow's
  arrow is an inline SVG (`aria-hidden`), as the tiles' icons.
- Dark values only through tokens (no `@media (prefers-color-scheme)`; `tests/theme-css.test.ts`).

## Q5. Tests, touched specs, the full run's part

**New:** `src/domain/portfolio/portfolio.test.ts` (shape: five columns in order, the flow's five cards, eight chips, four
"next" cards and four "across"; every status one of the four; Today items all Live; every help topic id active in
`HELP_TOPICS`; the date a real date in the «12 December 2026» form; no text over the PRD's) and `e2e/slice-54/` with one
spec per criterion: S54-01 (sections and words, light and dark), S54-02 (the page, «← Start page» back), S54-03 (mark and
word per status; a module's name opens its topic in the help page, Back closes it), S54-04 (390 px: the flow stacked,
`scrollWidth` equal to the width; 1,280 and 1,920 px), S54-05 is the run itself. A screens spec `S54-screens.spec.ts`
(`SCREENS=<folder>`). `ui:check` gets the screens `landing` (already there) scrolled and `infolabs`.

**Touched, by D-P1:**

- (a) everyone lands on the start page after sign-in: `signInAs` (`e2e/slice-00/helpers.ts`, **939 calls in about 700
  spec files**) waits for `bar-top`; `landed()` (`e2e/session-full-load.ts`, used by `signInWithPassword` in 9 files) the
  same. Both would go on through "Open InfoMapper" as the smoke set's `signIn` already does (`e2e/slice-29/helpers.ts`):
  one more page (the start page) per sign-in, about 0.3–1 s on the e2e dev server, so roughly 5–15 minutes more spread over
  the 23 parts and a little more heap per test (each rendered request is retained in development, CLAUDE.md "Heap
  peaks"). Specs that assert the redirect: S0-01, S0-02, S0-06, S0-11, S8-01, S8-04, S8-05, S8-06, S8-08, S33-02 (a URL
  `/w/…` after sign-in), and S39-01's first, third and fourth tests (no landing without the licence, the guest). S48-02
  already accepts the landing zone. This is shared infrastructure: a full run in step 2.
- (b) the start page through "All apps" only: S39-01's tests on "All apps" (no button without the licence, the guest's)
  change; `signInAs` and every other spec stay.
- (c) unchanged rule: S39-01 and S48-02 only gain the sections; nothing else.

**The full run's part:** `slice-54` joins the last part (from `slice-48`, recut rule). That part was cut at 1,742 and
1,731 MB before slice 53; slice 54 adds a handful of light specs.

## Q6. Risks and the path

- **R1, D-P1 (a)'s cost** above: the sign-in rule is shared by every spec, the smoke set and the measuring specs
  (`signInToMeasure` only checks it left `/sign-in`, so it holds). A second risk of (a) is behaviour: every person in KB's
  organization (no InfoCatalog licence on `infomapper-dev`, AD-41's note) would get an extra click after each sign-in.
- **R2, no "In build" item:** with the PRD's content as of the merge (Help D and G merged) no item is "In build", but the
  legend shows it. Fine by the PRD ("the four statuses are fixed"); noted so the legend is not mistaken for a mistake.
- **R3, the date:** «12 December 2026» is the file's field "at the merge"; if the merge is later, the closing sets it (the
  PRD says the date is the file's, not today's).
- **R4, the text guard and the look:** the prototype's sizes map onto the tokens (`globals.css`): 12.5 px chips to
  `text-small` (12 px), 13 px card text to `text-body` (13 px), 15 px titles to `text-section` (15 px), 12 px labels to
  `text-label`; nothing under 12 px, no new exception in `tests/text-size-guard.test.ts`.
- **R5, the example window:** "All apps" (if always shown, D-P1) must not appear in the example's window, whose top bar
  shows the organization and workspace as plain names (D-100); `shell.example` already switches that bar.
- **R6, Postgres:** without the licence the landing zone makes no catalog read (today `LandingPage` reads only for a
  licensed organization); the tile's organization name comes from the person's workspaces' organization
  (`store.organizations.get`, one read). No migration, no `pg:` script, no change to `infomapper-dev`.
- **The path:** full, no migration. Steps as the PRD lists, plus a full run in step 2 if D-P1 (a).

## Decisions for Łukasz

- **D-P1 Who sees the start page.** (a) **Everyone signed in lands on it after sign-in** (prototype 18): `/` renders it for
  every person with a workspace; "Open InfoMapper" as today; "All apps" always in InfoMapper's top bar (not in the
  example's window); the InfoCatalog tile greyed where the person does not read the catalog. Changes D-91 and AD-41's note;
  touches every e2e spec's sign-in (Q5). (b) **Sign-in unchanged; the start page reachable by everyone** through "All apps",
  shown always (and `/?to=apps` or a fixed address for it); the tile greyed the same way. Changes D-91's "All apps" rule
  only; no spec's sign-in changes. (c) Keep D-91: only people who read a catalog see the start page and the portfolio
  (the page `/infolabs` reachable by everyone by its address only). **Recommendation: (b)**: everyone sees it in one click,
  the greyed tile tells the other app exists, and the daily path into InfoMapper (KB's included) stays one step; (a) if
  the start page should be the platform's front door now (then step 2 runs a full run for the helpers).
- **D-P2 The greyed tile's words** (with (a) or (b)). Without the licence the prototype's «{organization} has no
  InfoCatalog licence.» with "Open InfoCatalog" disabled; **for a guest** of a licensed organization (the prototype has no
  case) «Guests of {organization} do not use its InfoCatalog.» D-91's "never a page that names a licence" was said of
  `/catalog`; the tile naming it is a change to confirm. **Recommendation:** both lines as written, the button disabled with
  the line as its title, the "?" kept (D-100: it works without a licence).
- **D-P3 The help topic for InfoMapper and for the platform column.** InfoMapper → `a_orgs` (PRD's assumption) or
  `a_projects` «Projects and canvases» (closer to "Model and map"). The platform column → `a_orgs`, or no link.
  **Recommendation:** InfoMapper → `a_projects`, the platform → `a_orgs`, Sources → `b_systems`.
- **D-P4 The new page's bar title.** The prototype says «InfoLabs»; the start page says «InfoLabs apps» (`LANDING_TITLE`).
  **Recommendation:** «InfoLabs apps» on both, with the apps button leading to the start page, so the bar does not change
  between the two.
- **D-P5 The page's address:** **Recommendation:** `/infolabs` (D-T3).
- **D-P6 The frozen prototype:** replace `docs/prototype/infomapper-prototype-with-sources.html` with prototype 18 at the
  closing (The slice cycle, 3), or keep it under `docs/prd/` only. **Recommendation:** replace it at the closing; its
  older texts (InfoMate apps, Help chapter D "in build") are listed there as the PRD's wins.

## Technical proposals

- **D-T1** The data file `src/domain/portfolio/portfolio.ts` (`PORTFOLIO`: `asOf`, `flow`, `outputs`, `platform`,
  `next`, `apps`, `across`; `PORTFOLIO_STATUSES`, `STATUS_WORDS`; types `PortfolioStatus`, `PortfolioItem`), tested by
  `portfolio.test.ts`. CLAUDE.md's paragraph names this path.
- **D-T2** The view `src/app/_components/portfolio.tsx` (`PortfolioSections`, `PortfolioPage`), server components with one
  small client part for the help links (`HelpLink`: a button that calls `openHelp(topic)`, styled as a link in the card's
  colour, underline on hover and focus).
- **D-T3** The route `src/app/infolabs/page.tsx` (session or sign-in; `PlatformBar`, `PortfolioPage`, `HelpPage` with
  `helpPlaces()`); test ids `page-infolabs`, `section-portfolio-flow`, `section-portfolio-platform`,
  `section-portfolio-next`, `column-portfolio-{key}`, `section-portfolio-across`, `mark-status-{status}`,
  `button-see-everything`, `button-start-page`, `link-help-{topic}`.
- **D-T4** With D-P1 (a) or (b): `opensCatalog` keeps deciding the catalog tile and `/catalog`; the start page's and "All
  apps"' rule becomes "a session" (`ShellData.allApps` true outside the example); AD-41's note and D-91 get notes at the
  closing; `LandingPage` takes `catalog: { … } | { unavailable: "licence" | "guest", organization }`.
- **D-T5** A module's name opens its topic by `openHelp(topic)` directly, not through a "?" (no `HELP_TERMS` key).
- **D-T6** The sentence in `a_orgs` as a new first `how` item (Q3), and `m_infocatalog`'s line if the tile is greyed;
  `tests/help-topics.test.ts` and `tests/help.test.ts` stay green.
- **D-T7** `StatusMark` and `PortfolioLegend` in `src/ui/components`; nothing else new in `src/ui`.
- **D-T8** The flow stacks below 900 px of the page (the prototype's breakpoint, `max-[901px]:` as the app writes "up to N
  px"), arrows turned down; the columns `repeat(auto-fit, minmax(200px, 1fr))`; the start page's width grows from 1,040
  to 1,120 px when the portfolio is there (prototype: `.pf-land:has(.pp)`), the page up to 1,320 px (the homes' width).

## Prototype 18 against the app (what the slice touches)

| Prototype 18 | The app | Who wins |
| --- | --- | --- |
| Bar «InfoMate apps» on the start page | «InfoLabs apps» (`LANDING_TITLE`) | the app (PRD) |
| Bar «InfoLabs» on the page | – | D-P4 |
| Start page's background grey (`--panel` under the page in the prototype's shell) | white (D-91) | the app; the band and column headers on `im-panel` |
| InfoCatalog's third bullet «Descriptions, examples, notes and proposals to the modeller» | «Descriptions, examples and tags written in the catalog» (S42-05) | the app |
| Sign-in always opens the start page; "All apps" always; greyed tile | D-91's rule | D-P1, D-P2 |
| «State on 11 December 2026»; platform «Help, chapters A to C»; Next «Help chapter D, mappings · in build», «Help for InfoCube …»; InfoCube «Help chapter G · designed»; InfoCube Today without the fact and dimension types | the PRD's table (Help A to D and G live; the types live) | the PRD |
| Platform Today without «The start page's portfolio» | the PRD adds it | the PRD |
| InfoCube Next without «Bridges for many-to-many dimensions» | the PRD adds it | the PRD |
| Module names are plain text | the PRD: links to help | the PRD |
| Chip 12.5 px, card text 13 px, labels 12 px | text sizes from 12 px (`text-small`) | the app's guard |
| InfoMapper card text `#dfe3fb`/`#fff`, dark `#11163a` | `text-im-on-accent` | tokens |
| `aria-label="Legend"` on a `div` | a list (`ul`, `aria-label`) | a11y |

## Screens (demo only; `.data/screens/s54-step1/`, git-ignored)

1. `01-no-licence-sign-in-lands-in-workspace.jpg`: the demo without `infocatalog`, Łukasz's test-user sign-in lands in
   "Sales analytics", no "All apps" (Q1).
2. `02-landing-today-1280-light.jpg`, `03-landing-today-1280-dark.jpg`, `04-landing-today-390-light.jpg`: the landing zone
   today, the licence granted in the demo's copy.
3. `05-prototype-start-page-scrolled-1280-light.jpg`, `06-…-dark.jpg`, `07-prototype-flow-390-light.jpg` (stacked, no
   sideways scroll: `scrollWidth` 390): prototype 18's start page scrolled under the cards.
4. `08-prototype-see-everything-1280-top.jpg`, `09-…-bottom.jpg`: «What InfoLabs does today, and what comes next».

The demo ran on a fresh copy (`.data/preview-54.json`, `npm run demo -- --reset`); the prototype was served from
`docs/prd/` on 127.0.0.1 (the pane does not open a 1.3 MB file). KB was not opened, read or written.

## Łukasz's answers (12 December 2026)

D-P1 (b): sign-in stays as it is, and "All apps" is shown to everyone signed in (never in the example's window), so the
start page and its portfolio are one click away for all. D-P2 to D-P6 as recommended. D-T1 to D-T8 accepted as Claude's
technical decisions, quoted for approval at the closing. Step 2 accepted with (B) for S38-02 (below).

## Step 2: the build (12 December 2026)

- **The data file** `src/domain/portfolio/portfolio.ts` (`PORTFOLIO`, `PORTFOLIO_STATUSES`, `STATUS_WORDS`,
  `PORTFOLIO_TEXTS` with the bar's title «InfoLabs apps», `nextSuffix`) and `portfolio.test.ts` (shape, statuses, unique
  texts, every help link an active topic, the date a real day).
- **The view** `src/app/_components/portfolio.tsx` (`PortfolioSections`, `PortfolioPage`), the route
  `src/app/infolabs/page.tsx`, `StatusMark` and `StatusLegend` (`src/ui/components/status-mark.tsx`), `HelpLink`
  (`src/ui/help-link.tsx`). The start page grows from 1,040 to 1,120 px.
- **"All apps" for everyone** (`ShellData.allApps` is `!example`; the link is `START_PAGE_HREF`, `/?to=apps`, in
  `src/app/_lib/paths.ts`); `src/app/page.tsx` shows the start page for `?to=apps` to anyone with a workspace in an
  unlocked organization, and `/` alone keeps D-91's rule. `LandingPage` greys the tile without reading a catalog
  (`CATALOG_TILE.unavailable`): «{organization} has no InfoCatalog licence.» or «Guests of {organization} do not use its
  InfoCatalog.», "Open InfoCatalog" disabled with the line as its title, the "?" kept.
- **Help:** `a_orgs`'s new first `how` line (D-T6 in (b)'s wording) and `m_infocatalog`'s tile line. **CLAUDE.md:** "The
  portfolio goes with development".
- **Where the build adds to prototype 18** (S54-03, "a mark and its word"): "Next across InfoLabs" items show « · idea»
  after their title; "Today" items carry the Live mark under the heading "Today", their word for screen readers only.
- **Specs:** S54-01 to S54-04 (12 tests). S39-01: three tests no longer expect "All apps" missing without the licence; the
  first also checks that `/` alone still goes to a workspace. S48-02: one title (its checks unchanged).
- **S38-02 failed** at 1,280 px: with "All apps" in every top bar the organization switcher's cut name kept 144 px
  against 180 (licensed people had this since slice 48's Help button; S38-02 runs without the licence). **Łukasz's (B):**
  the working context's label gives way first, down to its 40 px, then the switchers (`bar-tools`' shrink weight 1000,
  was 0.001). S38-02's print after it: at 1,280 px the organization's name whole (191 px), workspace and project 210 px,
  the label 58 px; at 1,440 and 1,920 px the label 106 px.
- **After (B):** slices 38, 39, 48 and 54 in full on the laptop: 106 passed, 1 skipped (S48-03's SCREENS-only figure
  test), 0 failed.

## Step 3: the closing (12 December 2026)

- **The data file's date:** «12 December 2026», the day the merge is expected.
- **D-P6:** `docs/prototype/infomapper-prototype-with-sources.html` replaced by prototype 18 (`cmp` equal to
  `docs/prd/slice-54-prototype.html`, SHA-256 `a14eafd9…bcdf15`; the one before began `89096a7c…`). Where its texts and
  this slice's differ, the table "Prototype 18 against the app" above says who wins.
- **`ui:check`** (`--only landing,infolabs --widths 390,1280,1440,1920 --themes light,dark`; the phone in dark is new,
  drawn only when both are asked for): six screens, `landing`, `landing-portfolio` (the flow and the band),
  `landing-next` (What comes next), `landing-greyed` (Kasia, a reader of no catalog), `infolabs`, `infolabs-across`; 48
  views, 0 overlaps, 0 text out of its control, 0 words run together, 0 past the edge, 0 targets under 24 px, 0 cut, 0
  pages wider than the window, **0 texts under 12 px** (`.data/ui-check/slice-54-20261212-1534/`).
- **Checks:** `npm run lint`, `npm run typecheck` (the whole project) and `npm test` (3,159 passed, 18 skipped) on
  `57d4be2`.
- **The full runs.** First, [48987082403](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48987082403) on
  `57d4be2` (contains `dev`'s head `5079039`), 16 min: 1,241 passed, **1 failed**, 17 skipped, 0 flaky; every part
  ran. The failure was S39-05 (part 19, a catalog drawer that never filled; the fixture's "page not answering: save check
  skipped after 10 s" and "no pause: script not running": the known rare page freeze in CI, `docs/known-limitations.md`).
  Its single-file check, [48988748253](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48988748253), passed
  three rounds of three: a flake, untouched by this slice. Second,
  [48989114144](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48989114144) on `e92ccd4` (`57d4be2` and
  this doc), 15 min 21 s: **1,242 passed, 0 failed, 0 flaky, 17 skipped, every part ran.** Its parts (heap peak, time):

  | Part | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | MB | 1,436 | 1,675 | 1,204 | 1,455 | 903 | 1,464 | 1,614 | 970 | 1,508 | 1,114 | 1,182 | 1,376 |
  | min | 9.9 | 8.6 | 4.3 | 6.4 | 3.1 | 5.0 | 4.8 | 2.6 | 5.8 | 3.7 | 8.0 | 5.4 |

  | Part | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | MB | 1,204 | 1,016 | 1,242 | 1,211 | 1,205 | 801 | 1,337 | 1,218 | 800 | 942 | 1,445 |
  | min | 6.9 | 5.1 | 4.9 | 6.2 | 6.6 | 1.9 | 7.9 | 5.5 | 2.5 | 2.8 | 8.9 |

  **The heap rule:** no part above 1,900 MB in either run, and none above 1,700 MB in two runs in a row (part 2's 1,675
  MB and part 7's 1,614 MB in the second run were 1,242 and 1,371 MB in the first): no cut. Slice 54's folder joined the
  last part (23: 1,539 and 1,445 MB).

### The decisions for Łukasz's approval (not yet in `docs/decisions.md`)

**D-104 (new)**

- **D-104** The InfoLabs portfolio (slice 54; PRD `docs/prd/slice-54-infolabs-portfolio.md`, acceptance doc
  `slice-54-acceptance.md`, prototype 18; Łukasz's decisions of 11 December 2026, 23:33–23:41, and 12 December 2026,
  14:28, and his answers D-P1 to D-P6). **Who sees it:** everyone signed in, on the start page under the InfoMapper and
  InfoCatalog tiles and on its own page; one content for everyone, in English, edited only in the code. **Under the
  tiles:** "How InfoLabs fits together" with "See everything InfoLabs does →" at its right; the flow left to right, each a
  card with a small uppercase label, a title and one sentence: Sources · Source systems, → "import" →, InfoMapper · Model
  and map, → "feeds" →, InfoCube · Facts and dimensions, →, and stacked InfoDocumenter · Documents from the model and
  InfoCatalog · Find and describe (Sources in the physical colour's soft fill, InfoMapper the accent with the accent's own
  text colour, InfoCube the accent's soft fill, the outputs white with a hairline, InfoCatalog's label in the mapping
  colour); up to 900 px the flow stacks, its arrows pointing down. The band «InfoLabs platform · under every app» with
  eight chips. "What comes next" with the legend at its right and four cards, each its status, a title and a sentence.
  **The page** `/infolabs`, «What InfoLabs does today, and what comes next», under the platform's bar «InfoLabs apps»:
  «← Start page», «State on {date}. “Today” is live and used on a real model; “next” is in build, designed or an idea in
  the backlog.», the legend, five columns (InfoLabs platform, InfoMapper, InfoCube, InfoDocumenter, InfoCatalog, each its
  tag line; wrapping on narrow screens) with Today (every item Live) and Next (each item its mark and « · {status}»), and
  "Next across InfoLabs" (each item « · idea» after its title). **Four statuses,** fixed: Live, In build, Designed, Idea,
  each a mark and its word, never colour alone (Live a filled dot in the mapping colour, In build a filled dot in the
  accent, Designed a ring in the accent, Idea a dashed ring). **One data file** holds every word, status and the date
  (the file's own, «12 December 2026» at the merge, not today's). **Help:** a module's name in the flow and in the
  columns' headers opens its help topic in the help page at once: Sources «Source systems and tables», InfoMapper
  «Projects and canvases», the platform «Organizations and workspaces», InfoCube, InfoDocumenter and InfoCatalog their
  module topics. **The portfolio goes with development:** a slice that adds or changes a capability users see, or moves a
  roadmap item (idea → designed → in build → live), updates the data file in the same pull request: the item's line under
  its app, its status, the "What comes next" cards and the date; a fix or a chore does not. Not in it: a portfolio per
  organization or licence, editing it in the app, translations.

**D-91, a note (new)**

Note (slice 54, D-104): the start page is everyone's. "All apps" stands in InfoMapper's top bar for everyone signed in,
in every organization, on the phone too, never in the help's example window; it leads to the start page (`/?to=apps`).
Sign-in keeps this decision's rule: a person who reads a catalog lands on the start page at `/`, everyone else on a
workspace, and "Open InfoMapper" is unchanged. For a person who does not read the catalog the InfoCatalog tile is
greyed (its text, bullets, icon and tag at half strength), its count line says why, «{organization} has no InfoCatalog
licence.» or, for a guest of a licensed organization, «Guests of {organization} do not use its InfoCatalog.», with the
organization of the last used workspace (else the first), and "Open InfoCatalog" is disabled with that line as its title;
its "?" stays. `/catalog` still answers "not found" without the licence and never names it. Under the tiles stands the
portfolio (D-104).

**D-90, a note (new)**

Note (slice 54, Łukasz's (B)): in the top bar the working context's label gives way first, down to its 40 px, and the
switchers after it, so a long organization name keeps at least 180 px at 1,280 px beside "All apps" and Help (before:
the switchers gave way first). The limits are unchanged: the label at least 40 px at every width, at most 180, 120 up to
1,300 and 90 up to 1,000 px; the switchers at most 280 and 240 px, at least 56 and 44 px; the bar never scrolls.

**AD-41, a note (new; D-T4)**

Note (slice 54): `opensCatalog` decides InfoCatalog's tile, `/catalog` and the start page after sign-in, no longer "All
apps", which every signed-in person has outside the example's window (`ShellData.allApps`). The start page for everyone
is `/?to=apps` (`START_PAGE_HREF`); for a person who reads no catalog `LandingPage` reads no catalog and greys the tile
from the organization's licence and the person's membership.

**D-T1 to D-T8 (Claude's technical decisions, as built)**

- **D-T1** The data file `src/domain/portfolio/portfolio.ts`: `PORTFOLIO` (`asOf`, `flow`, `arrows`, `outputs`,
  `platform`, `next`, `columns`, `across`), `PORTFOLIO_STATUSES` and `STATUS_WORDS`, `PORTFOLIO_TEXTS` (with the bar's
  title «InfoLabs apps», which InfoCatalog's `LANDING_TITLE` now is) and `nextSuffix`; plain domain data, the modules
  named as words and help topic ids only; tested by `portfolio.test.ts` (the shape, the statuses, unique texts, every help
  link an active topic, the date a real day). CLAUDE.md's paragraph names it.
- **D-T2** The view `src/app/_components/portfolio.tsx`: `PortfolioSections` (under the tiles, rendered by InfoCatalog's
  `CatalogLanding` as it renders the platform bar and the help page) and `PortfolioPage`, server components drawn from the
  data file with the shared components and tokens.
- **D-T3** The route `src/app/infolabs/page.tsx` (`/infolabs`): a session or `/sign-in`, `PlatformBar`, `PortfolioPage`
  and `HelpPage`; it reads nothing but the session. Test ids `page-infolabs`, `section-portfolio`,
  `section-portfolio-flow`, `card-portfolio-flow`, `section-portfolio-platform`, `chip-portfolio-platform`,
  `section-portfolio-next`, `card-portfolio-next`, `column-portfolio-{key}`, `list-portfolio-today`,
  `list-portfolio-next`, `section-portfolio-across`, `item-portfolio-across`, `list-status-legend`,
  `mark-status-{status}`, `button-see-everything`, `button-start-page`, `link-help-{topic}`, `text-portfolio-state`.
- **D-T4** "All apps" for everyone: `ShellData.allApps` is `!example`; `AllApps` and «← Start page» lead to
  `START_PAGE_HREF` (`/?to=apps`, `src/app/_lib/paths.ts`); `src/app/page.tsx` shows the start page for `?to=apps` to
  anyone with a workspace in an unlocked organization and keeps `/` as it was; `LandingPage`
  (`src/compose/catalog-pages.tsx`) takes a catalog or `{ unavailable: "licence" | "guest", organization }`, read from
  `organizations.get`, `getMember` and `listLicences` without a catalog read; the tile's words are
  `CATALOG_TILE.unavailable`; AD-41's note above.
- **D-T5** A module's name opens its topic through `HelpLink` (`src/ui/help-link.tsx`): `openHelp(topic)` directly, the
  same function as «See example →», a 24 px target that reads as a link in the colour around it; no "?" and no
  `HELP_TERMS` key.
- **D-T6** Help: `a_orgs`'s first `how` line «`All apps` in the top bar opens the start page, `InfoLabs apps`: under the
  two apps it shows how InfoLabs fits together and what comes next, and `See everything InfoLabs does` lists what each app
  does today.» and `m_infocatalog`'s line «Open it from the `InfoCatalog` tile on the start page (`All apps`): «Find and
  describe». It needs the organization's licence and a member of it, not a guest; without them the tile is greyed and says
  why.»; the help tests unchanged and passing.
- **D-T7** `StatusMark` (`statusMarkVariants`, `aria-hidden`, always followed by its word) and `StatusLegend` (a list
  named "Legend") in `src/ui/components/status-mark.tsx`; nothing else new in `src/ui` but `HelpLink`.
- **D-T8** The layout: the flow a grid of `1fr 56px 1.3fr 56px 1fr 40px 1fr`, stacked up to 900 px (`max-[901px]:`)
  with its arrows turned down; the next cards and "across" `auto-fit` from 220 px, the columns from 200 px; the start
  page up to 1,120 px (was 1,040), the page up to 1,320 px; sizes on the tokens (`text-label` 12 px, `text-small` 12 px,
  `text-body` 13 px, `text-section` 15 px), nothing under 12 px.

### Łukasz's click list on `dev` after the merge (dev's preview, his own account)

1. **S54-01** Sign in: you land as before. Click "All apps" (four squares, before the organization): the start page.
   Scroll under the two tiles: "How InfoLabs fits together" (Sources → InfoMapper → InfoCube → InfoDocumenter and
   InfoCatalog, "import" and "feeds" on the arrows), the band «InfoLabs platform · under every app» with eight chips,
   "What comes next" with the legend and four cards (Designed, Idea, Idea, Idea). If KB has no InfoCatalog licence the
   InfoCatalog tile is greyed with «KB has no InfoCatalog licence.» (or its organization's name) and its button disabled.
   Switch to Dark in the account menu: the same, the InfoMapper card in the light accent with dark text.
2. **S54-02** "See everything InfoLabs does →": `/infolabs`, «State on 12 December 2026 …», the legend, five columns
   with Today and Next, "Next across InfoLabs" at the bottom. «← Start page» returns; so does "All apps".
3. **S54-03** Each Next item has a mark and « · designed» or « · idea». Click «InfoCube» in the flow: the help opens on
   InfoCube; Esc returns. On `/infolabs` click a column's name (e.g. InfoDocumenter): its topic; «← Back to work».
4. **S54-04** Make the browser window narrow (or a phone): the flow stacks with arrows pointing down, nothing scrolls
   sideways, on both pages. In a workspace at about 1,280 px the organization's name in the top bar is not cut to a few
   letters. Help → Organizations and workspaces: its first line names the start page.
5. **S54-05** Nothing else changed: a canvas, the workspace home and (with a licence) InfoCatalog work as before.

## The merge, the acceptance and the tag (12 December 2026)

**The merge:** on Łukasz's command, after his word-for-word approval of D-104 (with D-T1 to D-T8), the notes for D-91,
D-90 and AD-41 (committed in `a987065`) and with `check`, `migrations` and `smoke` green on the branch's head, PR #157
was merged into `dev` as `1c6c028`; CI and Schema passed on it, and `dev`'s preview deployed it (Vercel, 15:44 UTC).
S39-05's CI freeze from the first full run is recorded in `docs/known-limitations.md` as the third occurrence.

**Accepted:** Łukasz reviewed slice 54 on the deployed `dev` and accepted it on 12 December 2026. On his command the
annotated tag `slice-54` («Slice 54 – The InfoLabs portfolio on the start page»; tag object `3b2e23d`) is on `1c6c028`,
PR #157's merge commit into `dev`, and pushed.
