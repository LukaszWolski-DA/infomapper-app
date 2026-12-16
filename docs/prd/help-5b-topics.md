# Help 5b, chapters K and L: people, roles and settings; Data Vault 2.0 (the last help slice)

Status: **draft for Łukasz** (16 December 2026). Help 5 is split: 5a = J InfoCatalog (slice 58), **5b = K and L (this file)**.
After it, the help is complete: every chapter A to L has its topics. Same form as Help 1 to 5a. Written from `dev` at
`6ecc36d` (slice 58 not merged yet; this file does not depend on it). Labels read in the code:
`src/app/w/[workspaceId]/_components/` (`settings-form.tsx`, `people.tsx`, `invitations.tsx`, `lifecycle.tsx`),
`src/domain/commands/people.ts` (role words), `src/domain/permissions.ts` (roles, guests, the archive),
`src/domain/model/data-vault-reading.ts`, `classifications.ts`; decisions AD-01, AD-05, AD-09, D-58, D-85, AD-40, D-57.
**[CC: check]** marks what CC confirms. Decisions are numbered **D-K**.

## Findings from the code (facts)

1. **Chapter L's two planned topics:**
   - «Business keys and hubs from the logical model» is **not built**. The Data Vault reading reads **source tables** only
     (`data-vault-reading.ts`: hubs from columns classified Business key, links from Link keys and relationships, satellites
     from the rest); nothing reads the logical model as a vault. (D-K2)
   - «Link candidates and satellites by source» is **already written** as chapter B's «The Data Vault reading of a table»
     (`b_dvread`) and the module topic «Data Vault 2.0 mode». A third text would repeat them. (D-K2)
2. **Roles** (`ROLE_DESCRIPTION`): Owner «Edits and approves; everything, incl. delete and transfer.», Admin «Edits and approves;
   invites people, changes roles and settings.», Modeler «Edits the model, canvases and notes, and approves.», Reviewer «Reads,
   comments and approves.», Reader «Reads only.» Rules: «{workspace} needs at least one owner.», «You cannot change your own
   role.», «Only an owner can make someone an owner.»; with four-eyes on, nobody approves their own change.
3. **Guests** (AD-01, `isGuest`): a workspace member who is not a member of its organization; derived, not stored. A guest may
   not create a workspace in that organization and never reads its InfoCatalog. An invitation to someone of another
   organization makes them a guest. [CC: how a guest is shown in the People tab and the top bar]
4. **The archive** (AD-09, `lifecycle.tsx`): `Archive` «Freeze it as read-only, e.g. when the project at the client is over. It
   stays visible and searchable.»; `Unarchive` «Make it editable again.»; documents read-only («This workspace is archived, so
   documents are read-only.»). [CC: who may archive, where the buttons are, what else an archived workspace refuses]
5. **Settings** (`settings-form.tsx`), for Owners and Admins: `General` (`Name`, `Description`, `Client` «Shown on the workspace
   and in generated documents.», `Documentation language`), `Process` (`Four-eyes approval`), `Methodology` (`Data Vault 2.0
   mode`), `Modules` («Turned on per workspace by an Owner or an Admin, with the organization's licence.»), `Model conventions`
   (moved to the Metadata conventions tab), `Concept colours`; «Settings saved.». InfoCatalog's «Shown in InfoCatalog to
   everyone in the organization». [CC: where Settings lives today and what readers see]
6. **The theme** (D-85): Light, Dark or System in the person's menu, per browser (the cookie `im-theme`), System the default;
   documents stay light.
7. **«Organization access»** (`people.tsx`, item 13 of slice 8): a box on the People tab for the organization's owners and admins:
   a link with `Copy` and changing the organization's shared password. It comes from development sign-in (slice 8), before
   every person had an account of their own (Supabase Auth, AD-40). **[CC: is the box shown online on `dev`'s preview, and does
   the link and password do anything there?]** (D-K3)
8. **The example's people:** Alex Modeller (Modeler) and Sam Reviewer, both of the example's organization; everyone else opens
   the example as its Reader. No guest, no archived workspace, no Owner or Admin. [CC: what a reader of the example sees on its
   People and Settings tabs]

## The example and the places

The example adds **no people and no settings** (D-K4): an Owner, a guest or an archived workspace in the example would need a
second organization or a frozen copy, for one walk step each. Chapter K's topics are **guides**; their places are the example's
workspace home on its People or Settings tab, or the person's menu. Where the example cannot show a step, the walk says so
(«in your own workspace: …»). [CC: the cheapest honest place for each]

---

### K1 Roles (`k_roles`, guide)

**Lead.** A person's role in a workspace decides what they may change: Owner, Admin, Modeler, Reviewer or Reader.

**The problem.** A business user who only reads should not move a card by accident; a reviewer must approve without editing; the
client's architect may need everything for a while. One role per person and workspace says it, and the app enforces it on every
write.

> **Rule of thumb.** Give the smallest role that lets the person do their work; raise it when they need more.

**How to do it in InfoMapper.**
1. The workspace home's `People` tab lists every member with their role.
2. Owners and Admins change a role in its drop-down; each role has its line («Reads only.», «Edits the model, canvases and notes,
   and approves.», …).
3. A workspace keeps at least one Owner; only an Owner makes or changes an Owner; nobody changes their own role.
4. With `Four-eyes approval` on, the author of a change does not approve it, whatever their role.

**In the example.**
1. **Open the example on this topic.** → The example's `People` tab.
2. **Read the list.** → Alex Modeller, Modeler; Sam Reviewer, Reviewer. [CC: the words]
3. **Look for the drop-downs.** → Not there: you are the example's Reader (for owners and admins; the example's readers see the
   result only).

**Open in example:** the workspace home, `People`.

**Good to know.**
- **Roles are per workspace.** The same person may be a Modeler in one workspace and a Reader in another.
- **Modelers approve** (D-E1): a Modeler approves mappings and requirements, as a Reviewer does.
- **Readers in canvases** may still switch layers, Focus and collapse frames in their own browser; nothing is saved.

**Related topics.** Four-eyes approval · Guests from another organization · Organizations and workspaces.

---

### K2 Guests from another organization (`k_guests`, guide)

**Lead.** A guest is a person from another organization with a role in one of your workspaces.

**The problem.** A client's reviewer or a partner's developer needs one workspace, not your whole organization: its other
workspaces, its catalog and its settings stay closed to them.

> **Rule of thumb.** Invite outsiders to the workspace they need, with the smallest role.

**How to do it in InfoMapper.**
1. `Invite person` with their e-mail and a role; if they already belong to another organization, they join as a guest. [CC: the
   rule's exact words]
2. A guest sees only the workspaces they are invited to, marked as a guest. [CC: the mark]
3. A guest may not create a workspace in your organization and never reads its InfoCatalog.
4. Remove them from the workspace when the work is done.

**In the example.**
1. **Open the example on this topic.** → The example's `People` tab.
2. **Read the list.** → No guest in the example: its two people are members of its organization. In your own workspace a guest
   shows as … [CC: what]

**Open in example:** the workspace home, `People`.

**Good to know.**
- **A guest is derived, not stored.** Make them a member of your organization and they stop being a guest.
- **The example's window** opens the example for everyone as its Reader; that is not a guest.

**Related topics.** Roles · InfoCatalog · Organizations and workspaces.

---

### K3 Archiving a workspace (`k_archive`, guide)

**Lead.** An archived workspace is frozen read-only: it stays visible and searchable, and nobody changes it until it is
unarchived.

**The problem.** When the project at the client is over, its model must stay as delivered: readable for questions, not
editable by accident. Deleting it loses the history; archiving keeps it.

> **Rule of thumb.** Take a baseline, then archive.

**How to do it in InfoMapper.**
1. In the workspace's settings, `Archive`: «Freeze it as read-only, e.g. when the project at the client is over. It stays visible
   and searchable.» [CC: where, and who]
2. Everything becomes read-only: the model, canvases, notes, documents («This workspace is archived, so documents are
   read-only.»), baselines. [CC: the full list]
3. `Unarchive` «Make it editable again.»

**In the example.**
1. **Open the example on this topic.** → The example's workspace home. The example is not archived; it is read-only because
   everyone opens it as a Reader. [CC: what a reader sees of the archive control]

**Open in example:** the workspace home.

**Good to know.**
- **Archived, not deleted.** It stays in lists and in InfoCatalog. [CC: InfoCatalog's rule for archived workspaces]

**Related topics.** Creating a baseline · Settings · Roles.

---

### K4 Settings (`k_settings`, guide)

**Lead.** A workspace's settings hold its name and client, its documentation language, its process (four-eyes), its methodology
(Data Vault 2.0 mode) and its modules.

**The problem.** Two teams on the same app work differently: one approves every mapping twice, one reads sources as a Data
Vault, one documents in German. Settings say it once per workspace, for everyone in it.

> **Rule of thumb.** Decide the process and the documentation language before the first mapping; they shape everything after.

**How to do it in InfoMapper.**
1. Owners and Admins open the workspace's `Settings`. [CC: where]
2. `General`: `Name`, `Description`, `Client` («Shown on the workspace and in generated documents.»), `Documentation language`.
3. `Process`: `Four-eyes approval`. `Methodology`: `Data Vault 2.0 mode`.
4. `Modules`: InfoCube, InfoDocumenter («Turned on per workspace by an Owner or an Admin, with the organization's licence.»), and
   InfoCatalog's «Shown in InfoCatalog to everyone in the organization».
5. Classifications, stereotypes, concept colours and naming conventions live on the `Metadata conventions` tab.

**In the example.**
1. **Open the example on this topic.** → The example's settings. [CC: a reader's view, or the workspace home]
2. **Read them.** → Four-eyes on, InfoCube and InfoDocumenter on, shown in InfoCatalog, English. [CC: the real view]

**Open in example:** the workspace's settings. [CC]

**Good to know.**
- **Turning a module off** hides its tabs and sections; its data is kept.
- **The documentation language** is a new document's default; each document may choose its own.

**Related topics.** Four-eyes approval · Data Vault 2.0 mode · InfoCube · InfoDocumenter · Metadata conventions.

---

### K5 Theme (`k_theme`, guide)

**Lead.** InfoMapper is light, dark or follows your system.

**The problem.** Long modelling sessions in a dark room, presentations on a bright projector: one look does not fit both.

> **Rule of thumb.** System, unless a screen you share needs light.

**How to do it in InfoMapper.**
1. Your menu (your name, top right): `Light`, `Dark` or `System`.
2. It is remembered in this browser, for every workspace; another browser has its own.
3. Documents and their PDFs stay light.

**In the example.**
1. **Open the example on this topic.** → The example's canvas Overview. [CC]
2. **Open your menu and press `Dark`.** → The canvas, panels and help turn dark; your own work too, as it is the same browser.
3. **Press `System`.**

**Open in example:** the canvas Overview. [CC]

**Good to know.**
- **Per browser, not per person.** Your laptop and your phone keep their own choice.

**Related topics.** Help, the "?" and the example.

---

### K6 Organization access (`k_org_access`, guide) — **only if D-K3 keeps it**

**Lead.** [CC: what the box does online; the topic is written from that]

---

## Decisions for Łukasz

| # | Question | Claude's recommendation |
| --- | --- | --- |
| D-K1 | Chapter K's topics are **guides** (no canvas, no figure, no Learn project); places are the example's workspace home, its tabs or the person's menu. | Yes, as chapters H and J. |
| D-K2 | Chapter L keeps its module topic only: «Business keys and hubs from the logical model» is not built (the reading reads sources only), «Link candidates and satellites by source» is already chapter B's «The Data Vault reading of a table». Both leave the still-to-come list; the module topic links to chapter B's. **The not-built one goes to the backlog as an idea: a Data Vault reading of the logical model** (hubs from entities with business keys, links from relationships, satellites by source and change rate). | Yes. The idea is worth its own decision rounds later: Data Vault is your methodology. |
| D-K3 | «Organization access»: if the box is development-only (the shared organization password from slice 8, before personal accounts), the topic leaves the list (and the box could go in a later chore); if it works online, K6 describes it. | Let step 1 say; then as recommended there. |
| D-K4 | No new people, guest, owner or archived workspace in the example; steps the example cannot show say so. | Yes. |
| D-K5 | New "?": a person's `Role` (Roles) on the People tab; `General`'s `Documentation language` (Settings). | Yes. [CC: each can carry one] |
| D-K6 | The portfolio: Help «chapters A to J» → **«Help, chapters A to L, with a live example»**; the Designed help line goes (the help is complete). | Yes (D-104). |
