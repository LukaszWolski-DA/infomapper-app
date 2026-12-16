# Slice 59 – Help 5b: chapters K and L, people, roles and settings; Data Vault 2.0 – acceptance (step 1: reconnaissance)

Branch `slice/59-help-5b-people-dv`, from `dev` at `de5294e` (contains the tag `slice-58` on `df45e4e`; `dev`'s head and
`origin/dev` the same commit). The PRD `docs/prd/slice-59-help-5b-people-dv.md` and the accepted texts
`docs/prd/help-5b-topics.md`, both copied from Łukasz's Downloads folder on 16 December 2026 (no " (1)" copies there) and
checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `slice-59-help-5b-people-dv.md` | identical | `66b322e108744f852c1fc804669f785d1c97f82370fe581e6257d04806b64e11` |
| `help-5b-topics.md` | identical | `347641bd51468bb43a7cd80781431b8f1b5740a1f30f590e82b02396ee41c622` |

No application code in this step. Every label and message below was read in the code (file and line given); what a reader
of the example sees was read from the pages' code and the committed seed (`src/data/example/example-db.json`). **No
screen was opened, no dev server and no e2e ran, nothing was signed in to `dev`'s preview and no organization's password
was touched.** KB was not opened, read or measured.

**The slice number:** 59 is free (no tag, branch or PRD `slice-59` locally or on `origin` before this one). Confirmed.
**`HELP_SOON` after this slice** (`src/domain/help/topics.ts:3720-3740`): K and L leave it and it is **empty** (`{}`);
nothing is still to come (Q4).

## 0. Findings that change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| F1 | **An invitation never makes a guest.** Joining writes an `organization_member` row `member` whenever the account has no row and no workspace in the inviter's organization (`joinWrites`, `src/domain/commands/people.ts:51-62`; `linked` = `accountOrganizationMember !== null \|\| accountWorkspaceIds.length > 0`, `src/domain/commands/invitations.ts:327`, the workspaces filtered to that organization, `src/app/_lib/people-links.ts:24`). Only a guest who already is one stays one. AD-01's notes (slice 8, slice 33): «guests from other organizations are still later»; `docs/ideas.md:501-504` keeps the idea. K2's how-step 1 («if they already belong to another organization, they join as a guest») describes nothing the app does; nothing in the app makes a guest today (the demo seed has one, InfoMate in Retail Co, `src/data/local/seed.ts:197`). | D-S1 |
| F2 | **«Organization access» does nothing online.** The box is drawn for the organization's owners and admins whatever the server (`organizationAccess`, `src/app/w/[workspaceId]/page.tsx:86-89`; no `online` check), but on Postgres the link `/sign-in?org=…` (`page.tsx:497-499`) opens the account form alone and ignores `org` (`src/app/sign-in/page.tsx:23-31`), every organization is unlocked in the session (`postgresSession`, `src/app/_lib/session.ts:41-49`), and the password sign-in refuses outside development (`signInWithPasswordAction`, `src/app/_actions/session.ts:93`). «Change the password» still writes an `organization_access` row online (`changeOrganizationPasswordAction`, `src/app/_actions/organization.ts:118-145`, no development guard) that nothing online reads. D-58: «Everything here runs on the local adapter in development only». | D-S2 |
| F3 | **The People tab's table says a Modeler does not approve.** «What each role can do»: `["Modeler", "edit", "no", "yes", "no"]` (`page.tsx:423`), while `mapping.set_status` and `requirement.set_status` allow modelers (`src/domain/permissions.ts:59-64`), the role's line says «Edits the model, canvases and notes, and approves.» (`ROLE_DESCRIPTION`, `src/domain/commands/people.ts:33`), the person's menu «You can edit the model and canvases, and approve mappings and requirements.» (`ROLE_CAN`, `src/app/_lib/roles.ts:11`), and AD-06's note (fix/role-texts-modeler-approves, D-E1) says «The role texts say so». A leftover of that fix; K1's walk reads this table. | D-S3 |
| F4 | **The archive is on the Overview, not in Settings, and only an Owner archives.** `Workspace lifecycle` on the workspace home's Overview for owners and admins (`isAdmin`, `page.tsx:269-283`), its box `Archive` with «Freeze it as read-only, …» (`lifecycle.tsx:33-59`); the button is disabled for an admin with «Only the owner can archive» (`workspace.archive` and `workspace.unarchive` owners only, `permissions.ts:48-49`). Archived: the heading's badge «Archived · read-only», the banner «This workspace is archived. Everything is read-only.» with `Unarchive` for the owner (`page.tsx:157`, `:166-172`). Settings says so itself: «Archive on the Overview, Organization access in People» (`settings-form.tsx:103-104`). | §2 rows 9–14 |
| F5 | **Concept colours are no longer in Settings** (moved to `Metadata conventions` in slice 21/23); Settings' boxes are, in order, `General`, `Modules`, `Methodology`, `Process`, `Model conventions` (`settings-form.tsx:105-226`). «Shown on the workspace and in generated documents.» is `General`'s sentence, not `Client`'s (`:108`). InfoCube can be turned off **only while the workspace has no facts or dimensions** (`infocube-box.tsx:19`): K4's note «Turning a module off … its data is kept» holds for InfoDocumenter only. | §2 rows 15–20 |
| F6 | **The example's reader sees every tab, but no control.** Everyone opens the example as its Reader (AD-46; `access`, `page.tsx:67-69`): People (2) lists Alex and Sam with their roles as text, no drop-down, no invite box, no «Organization access» (the reader is no member of the example's organization) and no pending invitations; Settings shows every box with its fields disabled (`editable={canHere("workspace.edit_settings")}`, `page.tsx:462`); the Overview shows no `Workspace lifecycle` (`isAdmin` false). The person's menu and its `Theme` are drawn in the example's window too (`UserIndicator`, `top-bar.tsx:131`, no example guard). | Q1 |
| F7 | **The example's Settings** (seed): Documentation language English, Data Vault 2.0 mode **on**, Four-eyes approval on, InfoCube on, InfoDocumenter on, «Shown in InfoCatalog to everyone in the organization» on (the organization holds all three licences). K4 walk 2 leaves Data Vault out. | §2 row 21 |
| F8 | **The Owner's line promises what is not built.** «Edits and approves; everything, incl. delete and transfer.» (`ROLE_DESCRIPTION.owner`) and the table's «everything, incl. delete and transfer»: there is no delete or transfer of a workspace in the app (AD-09 lists them for later). | D-S4 |

## 1. Q1 – What a reader of the example sees; the place for each K topic

**The workspace home** (`/w/{example}`), as the Reader: heading «Example – Bike rental» with the badges «Data Vault 2.0
mode» and «Reader» (`page.tsx:156-159`); «Client: Example. The help's example: …»; the banner «You are a reader here:
read-only.» (`:173-180`); tabs `Overview`, `Documentation (3)`, `Baselines (2)` with its "?", `People (2)`, `Metadata
conventions`, `Settings` (`:183-191`). The Overview has no `Workspace lifecycle` (owners and admins only, `:269`).

**People** (`?tab=people`): «Roles apply to this workspace only. Guests come from another organization. Four-eyes is on:
nobody approves their own change.» (`:332-335`); the table `Person | Role`: «AM Alex Modeller alex.modeller@example.com |
Modeler», «SR Sam Reviewer sam.reviewer@example.com | Reviewer» (the role as text, `text-person-role`, `:361`); no remove,
reset link, `Invite person`, `Pending invitations` or `Organization access`; then «What each role can do» (`:410-433`).

**Settings** (`?tab=settings`): the five boxes, every field read-only and every switch disabled, with the example's values
(F7); the "?" of `Data Vault 2.0 mode`, `Four-eyes approval`, `InfoCube`, `InfoDocumenter` work.

**The top bar** in the example's window: the path without menus, the mark «Example …», `Help`, the user indicator
«{initials} Reader» in the read-only colour (`top-bar.tsx:460-486`); no `All apps` (D-104).

**The person's menu**: name and e-mail; «In Example – Bike rental you are Reader. You can only read this workspace.»
(`:507-516`); `People and roles`, `Workspace home`; `Theme` with `Light`, `Dark`, `System` (`theme-choice.tsx:22-46`,
`THEME_OPTIONS`, `src/ui/theme.ts:9-13`); `Change password…` online only; `Sign out`.

**The places** (D-S5): the workspace home's tabs `people` and `settings` join `HelpOpen`'s `home` (today `overview`,
`docs`, `baselines`, `conventions`; `topics.ts:105`) and `HOME_TABS` in `src/data/example/places.ts:88-94`; the page already
opens them (`CORE_HOME_TABS`, `src/ui/home-tabs.ts:12`).

| Topic | Id | Place | Address | Words under the button |
| --- | --- | --- | --- | --- |
| Roles | `k_roles` | People | `?tab=people` | «on its People tab» |
| Guests from another organization (if D-S1 (b)) | `k_guests` | People, shared with `k_roles` | `?tab=people` | «on its People tab» |
| Archiving a workspace | `k_archive` | the workspace home, shared with `a_orgs` | `/w/{example}` | «on its workspace home» |
| Settings | `k_settings` | Settings | `?tab=settings` | «on its Settings tab» |
| Theme | `k_theme` | the canvas Overview: logical model, nothing selected | the canvas | «on its overview» |

A shared place follows slices 55, 57 and 58 (`SHARED` in `tests/help-topics.test.ts:209`): the example holds nothing more
for an archive than the home a reader opens anyway, and K2 has nothing to show but the People list. `k_theme` shares its
address with «Open the example» (`EXAMPLE_OVERVIEW_PLACE`), which is no topic; no topic has it today (the two on that
canvas select an object, `topics.ts:242`, `:275`).

## 2. Q2 – Every `[CC: check]` mark, and the other differences

| # | Where | The file says | The app | Change to the accepted text |
| --- | --- | --- | --- | --- |
| 1 | Findings 3 [CC: the guest's mark] | how a guest is shown | People: «Guest from {their organizations}» after the e-mail (`page.tsx:353-358`); the heading's badge «{Role} · guest» (`:80`); the indicator «{Role} · guest», its title «…, guest from {orgs}», the menu «you are {Role}, a guest from {orgs}» (`top-bar.tsx:469-473`, `:509-512`); in the organization switcher the hint «guest» (`:283`). | Per D-S1. |
| 2 | Findings 4 [CC: who, where, what else] | archive | F4; what it refuses: every action but opening it and `Unarchive` (`ALLOWED_WHEN_ARCHIVED`, `permissions.ts:81`) with «This workspace is archived, so it is read-only.» (`ARCHIVED_MESSAGE`, `src/domain/errors.ts:14`): the model, canvases, labels, notes, requirements, approvals, people and invitations, settings, baselines (taking, renaming, deleting), InfoDocumenter's documents, private ones too («This workspace is archived, so documents are read-only.», `infodocumenter/app/editor.tsx:94`), catalog entries and owners and stewards (`writesCatalog`, `permissions.ts:260`), Organization access and Organization settings from it (`checkOrganizationAccess`, `:171`; `editors.ts:25`). | K3 how 1–2, below. |
| 3 | Findings 5 [CC: where Settings lives] | Settings | The workspace home's last tab `Settings`, every role sees it; Owners and Admins change it (`workspace.edit_settings`), not in an archived workspace; others see it read-only. F5. | K4 how 1. |
| 4 | Findings 7 [CC: online] | Organization access | F2. | Per D-S2. |
| 5 | Findings 8 [CC: what a reader sees] | People and Settings | §1. | None. |
| 6 | The example and the places [CC: the cheapest honest place] | – | §1's table. | Per D-S5. |
| 7 | K1 walk 2 [CC: the words] | Alex Modeller, Modeler; Sam Reviewer, Reviewer | Each row: initials, name, e-mail, the role as text (§1). | «→ Alex Modeller, Modeler, and Sam Reviewer, Reviewer, each with their e-mail; the line above: «… Four-eyes is on: nobody approves their own change.»» |
| 8 | K2 how 1–2, walk 2 [CC: the rule, the mark, what] | invited as a guest; the mark | F1; row 1. | Per D-S1. |
| 9 | K3 how 1 [CC: where, and who] | «In the workspace's settings, `Archive`» | F4. | «On the workspace home's `Overview`, `Workspace lifecycle` → `Archive`: «Freeze it …». Only the workspace's Owner; an Admin sees the box with «Only the owner can archive».» |
| 10 | K3 how 2 [CC: the full list] | model, canvases, notes, documents, baselines | Row 2. | «Everything becomes read-only, Owners included: the model, canvases, notes and labels, requirements and approvals, people, settings, baselines, documents («This workspace is archived, so documents are read-only.») and the catalog entries; a change is refused with «This workspace is archived, so it is read-only.»» |
| 11 | K3 how 3 | `Unarchive` «Make it editable again.» | True (the box), and `Unarchive` in the banner «This workspace is archived. Everything is read-only.», for the Owner. | Add the banner. |
| 12 | K3 walk 1 [CC: a reader's view of the control] | the home | The reader sees no `Workspace lifecycle`; the banner «You are a reader here: read-only.» | «→ The example's workspace home: «You are a reader here: read-only.» The example is not archived, and its readers see no `Workspace lifecycle` (in your own workspace, as its Owner: under the projects).» |
| 13 | K3 good to know [CC: InfoCatalog's rule] | stays in lists and in InfoCatalog | True: the switcher's hint «archived» (`top-bar.tsx:335`), «Other workspaces in …» its chip «archived» (`page.tsx:299`); InfoCatalog reads it by the same rule (`catalogReadable`, «Archived workspaces follow the same rule», `permissions.ts:237-243`), the drawer names it «{workspace} (archived)» (`item-drawer.tsx:165`), nobody writes its entries. | «It stays in the lists, marked «archived», and in InfoCatalog, «(archived)» after its name, read-only there too.» |
| 14 | – | the marks | The heading's badge «Archived · read-only», the indicator «Archived» (`top-bar.tsx:469`), the menu «The workspace is archived, so everything is read-only.» | A note «Marks.» (K3). |
| 15 | K4 how 1 [CC: where] | `Settings` | Row 3. | «The workspace home's `Settings` tab; Owners and Admins change it, everyone else reads it.» |
| 16 | K4 how 2 | `Client` «Shown on the workspace …» | F5: `General`'s sentence. | «`General` («Shown on the workspace and in generated documents.»): `Name`, `Client`, `Description`, `Documentation language` (`English`, `Polski`, `Deutsch`).» (the app's order) |
| 17 | K4 how 3 | Process, then Methodology | The app's order: `Modules`, `Methodology`, `Process`. | Reordered; `Methodology`'s sentence «InfoMapper is methodology-neutral. …» (`DATA_VAULT_MODE_TEXT`, `classifications.ts:351`); `Process`' «Four-eyes: the author of a change to a mapping or requirement cannot approve it. …» (`settings-form.tsx:196-199`). |
| 18 | K4 how 4 | Modules | InfoCube, InfoDocumenter and, with the licence, InfoCatalog's «Shown in InfoCatalog to everyone in the organization» (`src/compose/settings.tsx`, `CATALOG_SWITCH_LABEL`). | None. |
| 19 | K4 how 5 | the Metadata conventions tab | True, by `Model conventions`' «Classifications, entity stereotypes, concept colours and naming conventions are edited in `Metadata conventions`.» | Quote it. |
| 20 | K4 good to know | turning a module off | F5. | «**Turning a module off.** InfoDocumenter keeps its documents for when it is on again; InfoCube can be turned off only while the workspace has no facts or dimensions.» |
| 21 | K4 walk 1–2 [CC: the real view] | the settings; four-eyes, InfoCube, InfoDocumenter, InfoCatalog, English | F7; every field read-only. | Walk 1 «→ The example's `Settings` tab, read-only for you.»; walk 2 «→ English; InfoCube, InfoDocumenter and «Shown in InfoCatalog …» on; Data Vault 2.0 mode on; Four-eyes approval on.» |
| 22 | K4 open [CC] | the settings | `?tab=settings` (§1). | None. |
| 23 | K4 good to know | the documentation language | A new document's default (h_language, `topics.ts:3161`); a new workspace's built-in classifications and stereotypes are named in it, and changing it later renames nothing (D-78, D-79; `c_conventions`' note, `topics.ts:1201`). | Add «… and changing it later renames no built-in classification or stereotype.» |
| 24 | K5 how 1 | «Your menu (your name, top right)» | The indicator shows the initials and the role (the role hidden under 1,501 px); the menu's section is headed `Theme` (`theme-choice.tsx:23`). | «Your menu (your initials and role, top right) → `Theme`: `Light`, `Dark` or `System`.» |
| 25 | K5 how 3 | documents stay light | True: the document's pages set `color-scheme: light` (`document-css.ts:131`; D-85). | None. |
| 26 | K5 walk 1, open [CC] | the canvas Overview | The canvas «Overview: logical model» (§1); the menu is in the example's window (F6). | «→ The example's canvas Overview: logical model.» |
| 27 | K5 walk 2 | the canvas, panels and help turn dark | True; another tab of the browser follows when shown (`ThemeSync`, D-85). | «… your own work too, in its tabs of this browser.» |
| 28 | K6 [CC] | the topic | F2. | Per D-S2. |
| 29 | D-K5 [CC: each can carry one] | `Role`, `Documentation language` | Q5: both can. | – |

**Other differences** (no mark; the app wins):

| Topic | The file | The app | Change |
| --- | --- | --- | --- |
| K1 how 2 | «Owners and Admins change a role in its drop-down» | An Admin is not offered `Owner` and does not change an owner's row («Only an owner can change an owner's role.», `people.ts:44`); nobody's own row has a drop-down (`mayChange`, `page.tsx:84`). | «… (an Admin not an Owner's)». |
| K1 how 3 | the three rules | True (`LAST_OWNER`, `OWN_ROLE_MESSAGE`, `OWNER_ONLY_GIVE_MESSAGE`, `people.ts:40-43`). | Quote them. |
| K1 good to know 3 | «may still switch layers, Focus and collapse frames in their own browser» | Layers and line kinds in their browser only (slice 16), frames collapsed «in this tab only» (`useFrames.ts:209-210`, `frame-panel.tsx:220`). | «… in their own tab or browser; nothing is saved.» |
| K1 | – | The person's menu says one's own role: «In {workspace} you are {Role}. {what it allows}» (`ROLE_CAN`). | A walk step «Open your menu (top right).» → «In Example – Bike rental you are Reader. You can only read this workspace.» |
| K1 related | Guests from another organization | Per D-S1. | `k_guests` or the guest note. |
| All | Related by title | by id: `m_foureyes`, `a_orgs`, `m_infocatalog`, `k_archive`, `k_settings`, `m_baselines` (Creating a baseline is `i_create`), `m_dv2`, `m_infocube`, `m_infodoc`, `c_conventions`, `a_help` | The ids. |

## 3. Q3 – «Organization access» (D-K3)

Read in the code only (F2). **Online, on `dev`'s preview:** the box is shown to the organization's owners and admins on
a workspace's People tab, not in an archived workspace (`page.tsx:86-89`, `:409`). Its link
`https://{preview}/sign-in?org={id}` (`sentLinkOrigin`) opens the plain account sign-in, which ignores `org`
(`sign-in/page.tsx:23-31`); signed in, every organization the person belongs to is unlocked (`session.ts:41-49`), so no
page asks for an organization's password. «Change the password» → `Continue` → «People who are signed in stay signed in;
the next sign-in needs the new password.» → `Change the password` writes a new hash into `organization_access` on
Postgres and a change event (`changeOrganizationPassword`), which no online sign-in reads (`signInWithPasswordAction`
refuses outside development, `_actions/session.ts:93`). The summary's sentence is untrue online. KB was copied without
its password hash (AD-39), so KB online has no `organization_access` row until someone changes it there.

**It is development-only** in effect: it exists for slice 8's shared organization password (D-58: «Everything here runs
on the local adapter in development only»), which Supabase Auth replaced (AD-04's note, AD-40). **Proposal (D-S2):** no
topic; «Organization access» leaves `HELP_SOON` and `docs/help/README.md`. **A later chore** (not this slice; `docs/ideas.md`):
`chore/organization-access-online`: the box drawn only on the local adapter (as `Change password…` is drawn only online,
`top-bar.tsx:524`) and `changeOrganizationPasswordAction` and its preview refused on Postgres (`isDevSignInEnabled`, as
the other slice 8 actions, `_actions/organization.ts:59`, `:70`); `e2e/slice-08/S8-11.spec.ts` and `S8-12.spec.ts` run
locally and stay. The box stays in development, where the shared password still signs in.

## 4. Q4 – The empty still-to-come list

**The page** (`src/app/_components/help-page.tsx`): each chapter lists `HELP_SOON[c]?.titles` after its topics
(`:133-138`); with `HELP_SOON = {}` nothing greyed is drawn and no chapter is empty (K and L have topics). A related topic
`{ soon }` draws a dashed card (`:300-311`); none remains (Q6). `HELP_TEXTS.comesWith` stays unused but harmless.

**Proposal (D-T4):** keep the machinery (`HELP_SOON`'s type, `soonSlice`, the page's two renderings, the `soon` form of
`HelpRelated`) with `HELP_SOON = {}`, so a later module's help (InfoCatalog 3's «Proposals …», D-J2) can list a topic still
to come again without code; the help test then says «nothing is still to come» (`expect(HELP_SOON).toEqual({})`) and its
check that every `soon` related names a listed title (`tests/help-topics.test.ts:82`) keeps any `soon` out. The
alternative, removing the machinery, touches the page, the type and both tests for no visible gain.

**`a_help`'s how-step 2** («… topics still to come are greyed with the help slice that brings them», `topics.ts:322`)
loses its last clause: «… opens the pages by chapter, A to L.» `docs/help/README.md`: «The topics still to come» section
(`:282-298`) becomes «None: every chapter A to L has its topics (Help 5b, slice 59).»; the counts (`:26`, `:168`,
`:187`) updated; the backlog's two L titles go, the idea below added to `docs/ideas.md`. The README test
(`tests/help.test.ts:131-141`) iterates `HELP_SOON` and every active topic's row: with none to come it checks the rows only.

**Specs and tests that count greyed topics** (§7 lists every file): `help-soon` `toHaveCount(8)` → `0`, the first greyed
line («Help 5b») removed, `help-topic` 89 → 93 (or 94 with K2), `help-related-soon` «Roles» → a link.

## 5. Q5 – The two "?" (D-K5)

| Label | Key | Topic(s) | Where it is drawn | How |
| --- | --- | --- | --- | --- |
| `Role` | `personRole` | `k_roles` | The People table's header `<Th>Role</Th>` (`src/app/w/[workspaceId]/page.tsx:342`), seen by every role, readers too | `HelpTerm term="personRole" label="Role"` after the header's text, as the Baselines tab's (`page.tsx:208`) |
| `Documentation language` | `workspaceLanguage` | `k_settings`, `h_language` | Settings' `General`, `GroupField label="Documentation language"` (`settings-form.tsx:157`) | `GroupField` (local, `:293-303`) gains `help?: HelpTermKey`, drawing `HelpTerm` after its label's span, outside the segmented group |

Both can carry one; the help test's reader takes `label=` (`tests/lib/help-labels.ts`). The existing `docLanguage` key is
InfoDocumenter's «Language of the document» (`terms.ts:56`): a new key, not that one. The Pending invitations table's
`Role` header (`page.tsx:386`) gets none (one "?" per term on a page). `e2e/slice-48/S48-01.spec.ts:145-149` lists the
keys shown outside canvas panels: the two join that list and are shown by slice 59's spec.

## 6. Q6 – The Help 1 to 5a texts that change (the sweep)

| Topic | Today | Proposed |
| --- | --- | --- |
| Organizations and workspaces `a_orgs`, related (`topics.ts:168`) | `soon: "Roles"` | `k_roles` |
| `a_orgs`, note 2 (`:164`) | «Owners included, until it is restored on its Overview.» | «Owners included, until its Owner unarchives it (the banner, or `Workspace lifecycle` on its Overview).» (F4) |
| Help, the "?" and the example `a_help`, how 2 (`:322`) | «… A to L; topics still to come are greyed with the help slice that brings them.» | «… A to L.» (Q4) |
| The Data Vault reading of a table `b_dvread`, related (`:686`) | `soon: "Business keys and hubs from the logical model"` | `keys`, «business keys in the logical model» (as `m_dv2`'s; D-K2) |
| Metadata conventions `c_conventions`, related (`:1208`) | `soon: "Settings"` | `k_settings` |
| Four-eyes approval `m_foureyes`, related (`:1637`) | `soon: "Roles"` | `k_roles` |
| Owner, steward and editors `j_people`, related (`:3609`) | `soon: "Roles"` | `k_roles` |
| Data Vault 2.0 mode `m_dv2` (chapter L) | its how, walk, rules, related (`keys`, `b_class`, `b_dvread`) | unchanged: still true (`Methodology`, «Data Vault 2.0 mode is on.», the heading's badge «Data Vault 2.0 mode»); D-K2 keeps `b_dvread` among its related |
| `topics.ts`' header comment (`:1-11`) | «… and the 16 topics still to come …» | chapters J, K, L named; «nothing is still to come» |

No other text names «Help 5», «Help 5b» or a K or L title (`grep` over `src`, `tests`, `e2e`, `docs/help`): only
`HELP_SOON`, the README and the specs of §7. Nothing in the example's seed, its baselines or documents changes (D-K4): no
row is added, `example-db.json` and `example-baselines.json` stay byte for byte, Compare keeps nine and «No changes…».

**The portfolio** (D-K6, D-104): `src/domain/portfolio/portfolio.ts:156` «Help, chapters A to J, with a live example» →
«Help, chapters A to L, with a live example»; `:161` the designed line «Help for people, roles and settings and Data Vault
(chapters K and L)» goes; `asOf` (`:77`) the merge day.

**`docs/ideas.md`** gains, word for word as the PRD gives it: «A Data Vault reading of the logical model: hubs from
entities with business keys, links from relationships, satellites by source and change rate; found in slice 59, D-K2
(Łukasz's methodology: decision rounds first).»; and, with D-S2 (a), «Organization access online: the box drawn on the
local adapter only and its password action refused on Postgres (a chore); found in slice 59, D-K3.»; with D-S3 (b) the
table's cell, with D-S4 (b) the Owner's line.

## 7. Q7 – Risks, the path, the full run, the walk-throughs

**The path:** full, without a migration: the help's record (four or five guides, `HELP_SOON` empty, the related links),
`HelpOpen`'s two home tabs, two "?" keys (the People header, `GroupField`'s `help`), the portfolio, and with D-S3 (a) one
cell of the People tab's table. No data model, no file format, no seed row, no shared infrastructure. **Step 2** has
nothing to change in the seed (D-K4): it carries D-S3's cell (if (a)) and nothing else, so the draft PR opens at step 3 if
D-S3 is (b) (the PRD's rule).

**Earlier specs and tests I expect to change** (K2 dropped; with K2: 94 buttons, 93 topics):

- Topic counts (89 → **93** navigation buttons, 8 → **0** still to come; the «first greyed is chapter K's» lines go):
  `e2e/slice-48/S48-03.spec.ts:48-55` and `:78` (the related «Roles» becomes a link), `e2e/slice-50/S50-01.spec.ts:16-17`,
  `e2e/slice-51/S51-01.spec.ts:18-19`, `e2e/slice-52/S52-01.spec.ts:16-18`, `e2e/slice-53/S53-01.spec.ts:16-18`,
  `e2e/slice-55/S55-01.spec.ts:18-21`, `e2e/slice-56/S56-01.spec.ts:18-20`, `e2e/slice-57/S57-01.spec.ts:17-20`,
  `e2e/slice-58/S58-01.spec.ts:18-21` and `:61`.
- The portfolio's lines: `e2e/slice-54/S54-02.spec.ts:32-33`, `e2e/slice-55/S55-04.spec.ts:31-32`,
  `e2e/slice-56/S56-04.spec.ts:24-25`, `e2e/slice-57/S57-04.spec.ts:31-32`, `e2e/slice-58/S58-04.spec.ts:20-21`.
- `e2e/slice-48/S48-01.spec.ts:145-149` (the two keys shown outside the canvas).
- Unit tests: `tests/help-topics.test.ts` (92 topics: 30 guides, 56 terms, 6 modules; chapter K's order, guides, home
  places; places 92, `SHARED` adds `k_archive: "a_orgs"` (and `k_guests: "k_roles"`), 88 distinct; `PLACE_WORDS`; the
  soon list `{}`), `tests/help.test.ts` (two keys; the README), the portfolio's unit test (its shape only),
  `tests/help-figures.test.ts` (unchanged: guides draw no figure).
- Not changed: `e2e/slice-08` (Organization access stays in development), the seed's tests (`tests/example-*.test.ts`),
  the documents' tests, `src/domain/permissions.test.ts` (D-S3 changes a text, not a right).

**The full run's parts:** `e2e/slice-59` joins part 24 (from `slice-54`, `e2e/parts.ts`), which peaked at 1,413 MB in
slice 58's closing run; slice 59's specs open the help page and the workspace home only. The heap rules apply as ever.

**The walk-throughs within 8 GB:** every answer above is read from the code and the committed seed. Step 3's click-through
runs with one dev server alone on the laptop (`npm run demo -- --reset` on a scratch file, never `.data/dev-db.json`),
nothing else running, the free memory reported before and after; otherwise on `dev`'s preview after the merge, said so.
Slice 59's specs walk each topic in CI. Locally only lint, `npm test` and `npm run typecheck`, one at a time.

**Risks:**

- R1 Chapter K's places are the workspace home's tabs, which every earlier help spec opens through other topics: the
  shared places (`k_archive` with `a_orgs`) keep the distinct count honest; the test names each share with its reason.
- R2 `HelpTerm` inside a `<th>` of a server page (the People table): the Baselines tab's "?" (`page.tsx:208`) already does
  it from the same page; the header's 24 px target in a 13 px table row is checked by `ui:check`.
- R3 The theme walk changes the person's own theme in their browser (D-85): the walk's last step puts it back to `System`;
  the spec runs in its own context, without the cookie.
- R4 Removing «Organization access» from the list only (D-S2 (a)) leaves the box online until the chore: the topic list
  no longer promises it, so nothing in the help points at it.
- R5 An empty `HELP_SOON` makes the README test check nothing for chapters to come: the help test asserts the empty
  record itself.

## 8. Decisions for Łukasz

**Business:**

- **D-S1** Guests (F1). (a) **K2 leaves the list** like L's unbuilt topic: no invitation makes a guest today; K1 «Roles»
  gains a «Good to know»: «**Guests.** A person with a role here but no membership of the organization is a guest: «Guest
  from {organization}» in People, «· guest» after their role. A guest never creates a workspace here and never reads its
  InfoCatalog. Inviting someone makes them a member of your organization; guests from other organizations come later.»
  (recommended: the topic's how-steps would describe what the app does not do); (b) keep K2 rewritten to what exists (the
  marks and rules of an existing guest, «inviting makes a member, not a guest»), its place People shared with K1; no
  walk step can show a guest.
- **D-S2** «Organization access» (F2, Q3). (a) development-only: no K6, its title leaves the list; the chore of Q3 goes to
  `docs/ideas.md` (recommended); (b) K6 written for development only («on the local adapter …»): the help would describe
  a screen users online see doing nothing.
- **D-S3** The People tab's table (F3). (a) correct the one cell in this slice, Modeler's «Approve» «no» → «yes», reported
  as a fix (K1's walk reads the table; it is a text, no right changes) (recommended); (b) its own `fix/` branch from
  `dev` before step 3, K1 waiting for it; (c) leave it, and K1's walk does not read the table.
- **D-S4** The Owner's «delete and transfer» (F8). (a) K1 quotes the four other roles' lines and leaves the Owner's out;
  the texts stay (a later slice builds AD-09's delete and transfer) (recommended: not in this slice's scope); (b) change
  `ROLE_DESCRIPTION.owner` and the table to «everything, incl. archive» in this slice.
- **D-S5** The places of §1: People (`k_roles`, and `k_guests` with D-S1 (b)), the workspace home shared with `a_orgs`
  (`k_archive`), Settings (`k_settings`), the canvas Overview: logical model (`k_theme`) (recommended).
- **D-S6** Steps a reader cannot do (changing a role, inviting, archiving, changing a setting): «(for Owners and Admins;
  the example's readers see the result only)», «(for the workspace's Owner; …)», as slices 55 to 58's D-S7; steps the
  example cannot show «in your own workspace: …» (D-K4) (recommended).
- **D-S7** The texts of §2 (rows 1–29 and «Other differences») and §6 corrected as written (recommended; the app wins).

**Technical (Claude's proposals, approved at the closing):**

- **D-T1** The topic ids `k_roles`, `k_archive`, `k_settings`, `k_theme` (and `k_guests` with D-S1 (b)), guides (no
  `rules`; «Good to know» as `HelpNote`s), chapter K in that order; chapter L holds `m_dv2` alone; no new project or
  canvas (D-K1).
- **D-T2** `HelpOpen`'s `home` gains `"people"` and `"settings"`; `HOME_TABS` in `src/data/example/places.ts` their
  queries and words («on its People tab», «on its Settings tab»).
- **D-T3** The "?" keys `personRole` («Role», `k_roles`, `src/app/w/[workspaceId]/page.tsx`) and `workspaceLanguage`
  («Documentation language», `k_settings` then `h_language`, `settings-form.tsx`) in `HELP_TERMS`; `GroupField` gains
  `help`.
- **D-T4** `HELP_SOON = {}` with its machinery kept (Q4); the two L titles and «Organization access» gone from it and from
  `docs/help/README.md` (92 active, none to come); `a_help`'s how-step 2 without its last clause.
- **D-T5** The help test: 92 topics (30 guides, 56 terms, 6 modules), chapter K's order, 93 navigation buttons, nothing to
  come (`HELP_SOON` `{}`), `SHARED` `{ i_create: "m_baselines", h_documents: "m_infodoc", j_entry: "m_infocatalog",
  k_archive: "a_orgs" }`, 88 distinct places; eleven "?" keys led by guides (slice 58's nine and two); figures and canvases unchanged.
- **D-T6** Full runs at step 2 (only if D-S3 (a) changes code there) and at the closing; step 3's touched specs (§7) and
  `e2e/slice-59` by the single-file check; `ui:check`'s chapter K and L screens (`help-k-*`, `help-l-*`, the People and
  Settings tabs as the example's reader).

**The portfolio (D-K6, D-104):** §6.

## 9. Łukasz's decisions (16 December 2026)

Step 1 accepted. Quoted word for word:

- D-S1 (a): no K2; a short «Guests» note in Roles says what exists today.
- D-S2 (a): no K6 topic; docs/ideas.md gains a chore: "«Organization access» does nothing online (development sign-in only): hide the box online and refuse its action; found in slice 59, F2."
- D-S3 (b) and D-S4 (b): the role texts are fixed on one `fix/` branch before step 3 (below).
- D-S5: the places as you list them under Q1.
- D-S6: the reader's note on steps a reader cannot do, and «in your own workspace: …» where the example cannot show a step.
- D-S7: the corrected texts as written in the acceptance file.

The fix (D-S3 (b), D-S4 (b)): `fix/role-texts-owner-modeler` from `dev`'s head, merged into `dev` before step 3: the People
tab's table says the Modeler approves (D-E1); the Owner's role line becomes «Edits and approves; everything, incl.
archiving the workspace and making owners.»; a test that the table and the role lines agree with the permissions. Then
`dev` is merged into this branch. D-T1 to D-T6 stay proposals, quoted for Łukasz's approval at the closing.

## 10. The role-text fix and step 3 (16 December 2026)

**The fix** (D-S3 (b), D-S4 (b)): [PR #172](https://github.com/LukaszWolski-DA/infomapper-app/pull/172),
`fix/role-texts-owner-modeler` (`822f981`), merged into `dev` as `b7e3df4`, then `dev` merged into this branch
(`a8cced1`): the People tab's table from `ROLE_TABLE` (`src/app/_lib/roles.ts`), the Modeler's «Approve» «yes»; the
Owner's line (`ROLE_DESCRIPTION.owner`) «Edits and approves; everything, incl. archiving the workspace and making
owners.», the person's menu (`ROLE_CAN.owner`) «You can do everything here, including archiving the workspace and making
owners.» and the table's cell the same; `src/app/_lib/roles.test.ts` checks every role text against `ROLE_PERMISSIONS`.
Its full run [49796490856](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49796490856): 24 parts, 1,265
passed, 0 failed, 0 flaky, 17 skipped; the single-file check (S0-03, S8-09, S33-05, S49-01, three rounds) green.

**Step 2** had nothing to change (no seed change, D-K4); the draft PR #173 opened at step 3.

**Step 3 built:** chapter K's four guides (`k_roles`, `k_archive`, `k_settings`, `k_theme`), chapter L its module only,
`HELP_SOON = {}` with its code kept, the related links, the places (`HOME_TABS` `people` and `settings`), the "?"
`personRole` and `workspaceLanguage`, the portfolio's Help line, `docs/help/README.md` and `docs/ideas.md`, the help test,
the earlier specs' counts and `e2e/slice-59`.

**Every change from the accepted text** (`help-5b-topics.md`), with its reason:

| Topic | Accepted | Now | Reason |
| --- | --- | --- | --- |
| K1 how 2 | «Owners and Admins change a role in its drop-down; each role has its line («Reads only.», …)» | the five lines quoted, the Owner's as fixed; «(an Admin not an Owner's)»; the reader's note | §2 Other differences, the fix, D-S6 |
| K1 how 3 | the three rules in words | the three messages quoted | §2 Other differences |
| K1 how 4 | four-eyes | adds «Four-eyes is on: nobody approves their own change.» | the People tab's line |
| K1 how 5 | – | «Your own role is in your menu …» | §2 Other differences |
| K1 walk 1–2 | the People tab; Alex and Sam [CC] | the People tab's line quoted; «each with their e-mail» | §2 row 7 |
| K1 walk 3 | «Look for the drop-downs.» | «Read What each role can do.» first, then the drop-downs | the fixed table; click-through |
| K1 walk 5 | – | «Open your menu (top right).» → «In Example – Bike rental you are Reader. You can only read this workspace.» | §2 Other differences |
| K1 notes | Modelers approve (D-E1); readers «in their own browser» | «in their own tab or browser; nothing is saved»; the «Guests.» note | §2, D-S1 |
| K1 related | Four-eyes · Guests · Organizations and workspaces | Four-eyes · Organizations and workspaces · Archiving a workspace | D-S1 (no K2) |
| K2 | the topic | removed | D-S1 |
| K3 how 1 | «In the workspace's settings, `Archive`» [CC] | the Overview's `Workspace lifecycle`, Owner only, the Admin's hint | F4, §2 row 9 |
| K3 how 2 | the list [CC] | the full list and the refusal «This workspace is archived, so it is read-only.» | §2 row 10 |
| K3 how 3 | `Unarchive` | also in the banner, for the Owner | §2 row 11 |
| K3 walk | one step [CC] | two: the reader's banner; no `Workspace lifecycle` («in your own workspace, as its Owner: under the projects») | §2 row 12, D-S6; click-through (as an Owner: under Projects) |
| K3 notes | «It stays in lists and in InfoCatalog.» [CC] | «archived» and «(archived)», read-only; «Marks.»; «The example is not archived» | §2 rows 13–14 |
| K3 related | Creating a baseline · Settings · Roles | the same, by id | – |
| K4 lead | «… its process (four-eyes), its methodology … and its modules» | the app's order: modules, methodology, process | F5 |
| K4 how 1–5 | [CC: where] etc. | the `Settings` tab and who; `General`'s sentence for the box; `Modules`, `Methodology`, `Process` with their sentences; `Model conventions` quoted | §2 rows 15–19 |
| K4 how 6 | – | the saves' messages, with the reader's note | D-S6 |
| K4 walk 1–2 | [CC] | «read-only for you»; adds «Data Vault 2.0 mode on» | §2 row 21, F7 |
| K4 walk 3 | – | «Click the ? next to Documentation language.» → «Two topics, Settings and The document's language, …» | D-K5; click-through (the popover lists both) |
| K4 notes | «Turning a module off hides its tabs …; its data is kept.» | InfoDocumenter keeps its documents; InfoCube only without facts or dimensions; the language renames nothing; «Elsewhere:» | §2 rows 20, 23 |
| K4 related | Four-eyes · Data Vault 2.0 mode · InfoCube · InfoDocumenter · Metadata conventions | the same, by id | – |
| K5 how 1 | «Your menu (your name, top right)» | «(your initials and role, top right) → `Theme`» | §2 row 24 |
| K5 how 2 | «remembered in this browser …» | adds «It shows at once …; `System`, the default, follows your computer.» | D-85 |
| K5 walk 1 | the canvas Overview [CC] | «The example's canvas Overview: logical model.» | §2 row 26 |
| K5 walk 2 | «your own work too, as it is the same browser» | «your own work too, in its tabs of this browser» | §2 row 27 |
| K5 walk 3 | «Press `System`.» | adds → «The app follows your computer again.» | a step shows its result |
| K6 | the topic | removed | D-S2 |
| Sweep | – | `a_orgs` related and its archive note, `a_help` how 2, `b_dvread` related (`keys`), `c_conventions`, `m_foureyes`, `j_people` related | §6 |

**The click-through** (16 December 2026, `npm run demo -- --reset` on the scratch file `.data/preview-59.json`, port
3001, as Marek Lis, a reader of the example; never `.data/dev-db.json`; nothing else running; free memory 1,950 MB before,
2,247 MB after the server's process tree was stopped; the scratch file and its baselines folder deleted). Every place
opened its tab or canvas; every walk step did what it says, except K4 walk 3 (the "?" lists two topics), corrected in
`cf5caf3`. K3's «in your own workspace» step checked as an Owner (Łukasz on the demo's Retail Co – DWH): `Workspace
lifecycle` right under `Projects`, `Archive` enabled (not pressed). The help page: 93 buttons, nothing greyed. The theme
back to `System` at the end (no `data-theme`, no `im-theme` cookie).

**Checks:** on the laptop, one at a time, `npm run lint`, `npm test` (276 files, 3,200 passed, 18 skipped), `npm run
typecheck`: all pass. CI on `cf5caf3`: `check`, `migrations`, `smoke` pass; the single-file check
[49802774532](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49802774532) (the 19 touched files, S59-01 to
S59-04 among them, three rounds): 30 passed in each round.

## 11. Step 4 (16 December 2026): the closing

**The portfolio** (Łukasz, 16 December 2026, quoted word for word): «The portfolio (D-104): the platform's Today line
becomes «Five roles per workspace»; guests from other organizations move to the platform's Next column as a roadmap item
(AD-01 plans them «later»), in the data file's own form and status words. Record it in the acceptance file.» Built:
`src/domain/portfolio/portfolio.ts`: the platform column's Today «Five roles per workspace», its Next `{ status: "idea",
text: "Guests from other organizations" }` first (shown «Guests from other organizations · idea»); the start page's
platform chip «Five roles, guests from other organizations» became «Five roles per workspace» too (the same promise;
`e2e/slice-54/S54-01.spec.ts`); `asOf` stays «16 December 2026».

**`ui:check`** (`npm run ui:check -- --label slice-59 --only help-k,help-l,example-k,example-home,example-overview,landing-portfolio,landing-next,infolabs --widths 1280,1440,1920 --themes light,dark`, alone on the laptop; free memory 2,223 MB before, 2,395 MB after; its own server on 127.0.0.1:3400 and `.data/ui-check-db.json`, never the development file): **15 screens × 6 views = 90**: 0 overlaps, 0 text out of its control, 0 words run together, 0 past the edge, 0 cut text, 0 pages wider than the screen, **0 text under 12 px**; **small targets: 36, all pre-existing and outside this slice's files**: the native 13 px check boxes `checkbox-infocube` and `checkbox-infodoc` in Settings' `Modules` (`src/modules/infocube/app/infocube-box.tsx:56`, InfoDocumenter's box) and the left panel's `check-project-only` and `check-canvas-only` (`src/app/_panels/left-panel.tsx:736`), two per view on `example-k-settings`, `example-k-settings-help-term` and `example-overview`. The slice's own controls pass: the People table's «Role» "?" and Settings' «Documentation language» "?" (24 px targets), the help page with nothing greyed, the portfolio (report `.data/ui-check/slice-59-20261216-1416/report.md`). New screens in `scripts/ui-check.ts`: `help-k-roles`, `help-k-archive`, `help-k-settings`, `help-k-theme`, `help-l-dv2`, `example-k-people`, `example-k-settings` and their two pop-overs. The four small check boxes are a defect for a `fix/` branch of their own (The slice cycle, 4), not fixed here.

**`npm run typecheck`** on the whole project: passes; `npm run lint` and `npm test` (276 files, 3,200 passed, 18 skipped) too.

**The docs:** a note under D-100 (slice 59: the help complete) in `docs/decisions.md`, quoted in the pull request's report for Łukasz's approval. No note under AD-46: the seed's rules did not change (the example adds nothing, D-K4).

**The technical decisions, for Łukasz's approval** (Claude's proposals D-T1 to D-T8 as built):

- **D-T1** The topic ids `k_roles`, `k_archive`, `k_settings`, `k_theme`, guides (no `rules`; «Good to know» as `HelpNote`s), chapter K in that order; chapter L holds `m_dv2` alone; no new project, canvas or figure (D-K1, D-K2).
- **D-T2** `HelpOpen`'s `home` gains `"people"` and `"settings"`; `HOME_TABS` in `src/data/example/places.ts` their queries and words («on its People tab», «on its Settings tab»); `k_archive` opens the workspace home, shared with `a_orgs`; `k_theme` the overview canvas with nothing selected («on its overview»).
- **D-T3** The "?" keys `personRole` («Role», `k_roles`, drawn after the People table's header text in `src/app/w/[workspaceId]/page.tsx`) and `workspaceLanguage` («Documentation language», `k_settings` then `h_language`, `settings-form.tsx`, whose `GroupField` gains `help`), both led by guides.
- **D-T4** `HELP_SOON = {}` with its code kept (the page's greyed rows and related cards, `soonSlice`, the `soon` form of `HelpRelated`) for a later help slice; «Guests from another organization», «Organization access», «Business keys and hubs from the logical model» and «Link candidates and satellites by source» gone from it and from `docs/help/README.md` (92 active, none to come); `a_help`'s how-step 2 without «topics still to come are greyed …».
- **D-T5** The help test: 92 topics (30 guides, 56 terms, 6 modules), chapter K's order, chapter L `m_dv2` alone, every chapter with topics, `HELP_SOON` `{}`, no related topic still to come, no text promising «still to come», «Organization access» or «hubs from the logical model»; `SHARED` `{ i_create: "m_baselines", h_documents: "m_infodoc", j_entry: "m_infocatalog", k_archive: "a_orgs" }`, 88 distinct places; eight "?" keys led by guides; figures and canvases unchanged; 93 navigation buttons in the specs.
- **D-T6** The role texts' one source and test (fix/role-texts-owner-modeler): the People table's rows `ROLE_TABLE` and `ROLE_TABLE_HEAD` beside `ROLE_CAN` in `src/app/_lib/roles.ts`; `src/app/_lib/roles.test.ts` checks the table, `ROLE_DESCRIPTION` and `ROLE_CAN` against `ROLE_PERMISSIONS` and that none promises a workspace's delete or transfer.
- **D-T7** The portfolio's Next item `{ status: "idea", text: "Guests from other organizations" }`, first in the platform's Next; the platform's Today and its chip «Five roles per workspace».
- **D-T8** Runs: the fix's full run before step 3; step 3's touched specs and `e2e/slice-59` by the single-file check; the full run at the closing; `ui:check`'s chapter K and L screens (`help-k-*`, `help-l-dv2`, `example-k-*`).

**The full run on `cd0db2b`** (contains `dev`'s head `b7e3df4`) [49807530957](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/49807530957):
24 parts, all green; **1,271 passed, 0 failed, 17 skipped, 0 flaky**; 19 min 6 s wall-clock. Parts (time, the server's
heap peak): 1 14.8 min 1,423 MB · 2 12.1 1,310 · 3 4.8 1,302 · 4 5.5 1,528 · 5 3.2 1,077 · 6 5.3 1,369 · 7 4.8 1,614 · 8 3.3
1,064 · 9 8.6 1,280 · 10 2.6 1,147 · 11 5.5 1,663 · 12 4.4 1,366 · 13 4.8 1,370 · 14 4.7 1,014 · 15 5.1 1,233 · 16 6.4 1,328 ·
17 6.5 1,148 · 18 2.4 954 · 19 5.9 1,605 · 20 5.7 1,411 · 21 2.7 935 · 22 3.0 958 · 23 11.6 1,291 · 24 3.9 1,511 (with
`e2e/slice-59`). No part above 1,700 MB: no cut. A later commit that touches only Markdown in `docs/` keeps the run valid.

## 12. Łukasz's approval and the merge (16 December 2026)

Łukasz approves D-T1 to D-T8 and the note under D-100 as written (16 December 2026), and gives the command to merge. The
portfolio's date stays «16 December 2026» (the merge day). The merge into `dev` is a merge commit; the tag `slice-59`
waits for Łukasz's manual review on `dev`.

## 13. Łukasz's acceptance and the tag (16 December 2026)

Łukasz checked the manual review steps on `dev` (the PR's list: chapters K and L's walk-throughs from Open in example, the
help page with nothing greyed, the "?" of Role and Documentation language, the People tab's role table with the Modeler's
«yes» and the Owner's line, the start page's portfolio with «Help, chapters A to L, with a live example», «Five roles per
workspace» and guests under Next) and accepts the slice (16 December 2026). The annotated tag `slice-59` («Slice 59 – Help
5b: chapters K and L; the help complete (92 topics, none to come)», object `93b572b`) is on the slice's merge commit into
`dev`, `a1002e296071cebedbd941bc59c5ee0bbd4d7b01` (PR #173).
