# Slice 60 – A canvas in a new window – acceptance (step 1: reconnaissance)

Branch `slice/60-canvas-window`, from `dev` at `30eb348` (contains the tag `slice-59` on `a1002e2`; `dev`'s head and
`origin/dev` the same commit; the checkout clean). The PRD `docs/prd/slice-60-canvas-window.md`, copied from Łukasz's
Downloads folder on 16 December 2026 (no " (1)" copy there) and checked:

| File | `cmp` with the original | SHA-256 (expected = found) |
| --- | --- | --- |
| `slice-60-canvas-window.md` | identical | `c6bb987abe910ab0b933b66388d56dce0dc148c1334c49338c0e7948bed75aaa` |

No application code in this step. Every claim below was read in the code (file and line given). **No screen was opened,
no dev server and no e2e ran, nothing was signed in to `dev`'s preview.** KB was not opened, read or measured.

**The slice number:** 60 is free (no tag, branch or PRD `slice-60` locally or on `origin` before this one). Confirmed.
**The path:** full, without a migration (§9). The PRD's source `claude/canvas-window-decision-rounds.md` and «the open
question of 11 December 2026» are not in the repository; W2 is read as the PRD states it.

## 0. Findings that change the plan

| # | Finding | Proposal |
| --- | --- | --- |
| F1 | **A refresh can let a draft overwrite the other window's change without a conflict line.** A field's save sends the newest version the page knows: «the last answered, or the shown one if newer» (`rowSaves`, `src/ui/row-saves.ts:116-120`; `saveRow` passes the panel's shown row, `src/app/_components/use-action.ts:78-81`). The draft keeps no version of its own (`src/ui/field-draft.ts:1-14`). If window B refreshes while its person types in a field, the field keeps the text (D-66) but the row's shown version is now the one window A wrote: leaving the field sends that version, the server accepts it and A's change is overwritten, with no «Someone changed this meanwhile.» and no conflict line. The same holds for a note typed in its editor (the canvas's versions grow from a fresh page, `grownVersions`, `src/canvas/fresh.ts:50-61`) and for rich text changed in its dialog. Today this only happens when a page refreshes after one of its own unrelated writes. With the signal it would happen often. AC-3's «no window overwrites another (the existing refusal and conflict line hold)» is true only if the refresh waits. | The refresh waits while this window has unsent text or saves on their way: D-S7, D-T6. |
| F2 | **For editors the layer is the canvas's look, which is saved (D-12).** An editor's layer switch writes the canvas row (`CanvasLookProvider.setLook`, `src/canvas/look.tsx:96-122`), and a fresh page brings the saved look (`:84-94`). A reviewer's or reader's layer is local to their browser (`:98-100`, `localPart`). So two windows of an editor on **the same canvas** cannot have different layers, backgrounds, grids, hidden relationship kinds or page outlines. The same goes for the names switch (D-64, `ModelCanvas.tsx:968-977`) and a card's row filter (`canvas_item`). AC-5's «layer … per window» holds across two canvases, and for reviewers and readers, but not for one canvas in two windows. | D-S1. |
| F3 | **The working context is one per browser, not per window.** It is a cookie per person and workspace (`src/app/_components/working-context.tsx:3-7`, `:23-25`), read by the server on every write (`run-command.ts:98`). The provider reads it once when the page mounts (`useState`, `working-context.tsx:48`), so a refresh does not change what its button shows. After a switch in window A, window B's writes carry A's label while B's bar still shows its old context. Two tabs behave this way today; a second window makes it common. | D-S2. |
| F4 | **The tab menu is also the project home tile's menu** (D-71; `CanvasMenu` in `project-tiles.tsx:22`, `:70`). W3 keeps tiles out, so the item has to be left off the tiles on purpose. The tab strip also shows on the project home (`AppShell`'s `page`, `app-shell.tsx:74-80`), so the item appears in its tab menus there too. | D-T1. |
| F5 | **`window.open(href, name)` on a window that already exists loads `href` in it again.** That reload loses its view, selection and Back, and asks first if it has unsaved text. InfoCatalog already finds its window «without loading anything» with `window.open("", name)` (`catalog-page.tsx:404-419`); the example's window reloads on purpose (`example-window.ts:23-26`). | D-T2. |
| F6 | **A window's name is found only among the windows of one tab's group.** Chrome looks a window name up among the windows one tab opened, not across ordinary tabs the person opened by hand. The canvas window also keeps its name after the person goes to another canvas in it (one may go anywhere, PRD §2). «One window per canvas» therefore holds per tab that opens it, and only while the window still shows that canvas. | D-S9; a known limitation at the closing. |
| F7 | **Every page's title is «InfoMapper» today** (root `metadata`, `src/app/layout.tsx:33-36`; no page sets its own except sign-in, invite, reset and `/infolabs`). The canvas page has no `generateMetadata`. Its loaders are not wrapped in React's `cache` (only `postgresSession`, `session.ts:41`), so reading the canvas's name there would read again on every load. | D-S5, D-T3. |
| F8 | **A popup starts with a copy of its opener's `sessionStorage`** (HTML's rule for a window opened by another; `noopener` would avoid the copy, but `window.open` then answers `null` and a blocked window can no longer be told). That brings the opener's «← Back to InfoCatalog» into the canvas window (`im-catalog-return`, `catalog-back.tsx:17-18`). It also copies the model checks' folds (`check-fold.tsx:15`) and the history places, which are keyed by history entry and pruned (`history-nav.tsx:30`); both are harmless. | D-T7. |
| F9 | **The save indicator's phases cannot tell the signal when to fire.** `SaveState` shows «failed» while any write since the last success failed (`save-state.ts:59-68`), so a write that succeeded beside a refused one never shows «saved». It has no workspace either. But it is the one place every write passes through: `rowSaves` (`row-saves.ts:116`), `useAction.run` (`use-action.ts:46`), undo and redo (`undo.tsx:76`), the canvas's action props (`ModelCanvas.tsx:386-404`) and the import (`import-wizard.tsx:144`), as D-84 requires. | D-T4: a hook per stored write in `SaveState`. |
| F10 | **The document pages use `AppShell` too** (`src/modules/infodocumenter/app/pages.tsx:94`, `:148`), but the editor reads its snapshot once when it opens (D-81, `documentSnapshotAction`). A refresh there would render the server's part again and leave the editor's snapshot as it was. | D-S6. |
| F11 | **The Undo button has no label.** Its title is always «Undo (Ctrl+Z)» (`undo.tsx:143-154`); the step's name shows in the toast after an undo (`:89`). Its state is the server's with every page: the local state applies only while `local.from === server` (`:59-60`), so a refresh brings the server's `canUndo` and `canRedo`. The PRD's «label and state» is wrong about the label and right about the state. | Nothing to build (Q4). |

## 1. Q1 – The tab menu

**Today** (`src/app/w/[workspaceId]/p/[projectId]/_components/canvas-tabs.tsx`): each canvas tab has a ⋯ button
(`button-canvas-menu`, `:127-141`; always shown on the open tab, on hover elsewhere, `:136`) only when `view.canEdit`
(`:118`). Otherwise there is a 4 px spacer (`:143-145`). `view.canEdit` is `can(…, "canvas.create")`
(`src/app/_lib/project-view.ts:54`): owners, admins and modelers in a workspace that is not archived. Reviewers and
readers get no menu, and since an archived workspace denies `canvas.create`, neither do editors in an archived
workspace. The menu (`canvas-menu.tsx:70-252`, `menu-canvas`) holds Rename, Duplicate layout, the four moves, the look,
«Use this look on all canvases», the relationship lines by kind, «In projects» and Delete/Remove. The project home's
tiles render the same `CanvasMenu` (F4).

**Options:**

- (a) `CanvasMenu` gains an optional `onOpenWindow`, rendered as its **first item with a separator after it** (the
  prototype puts it there: `dmenu.insertAdjacentHTML("afterbegin", …<hr>)`, prototype line ~13116). Tabs pass it and
  tiles do not. When `!view.canEdit`, `CanvasTabs` renders the same trigger and the same `menu-canvas` with that one item.
  That covers reviewers, readers and **every role in an archived workspace**, which W5's «every role» includes. The item
  is hidden when `view.workspaceId === EXAMPLE_WORKSPACE_ID` (as `panel-back.tsx` tells the example apart), so the
  example's tabs keep no menu, as today. **(recommended)**
- (b) A second component and a separate test id for readers. That adds two kinds of menu to tell apart, for one item.

**The item:** `Open in a new window`, test id `menu-item-open-window`. The tiles stay as they are (W3). With (a) the
item also shows in the tab menus of the project home's tab strip (F4), which still counts as a canvas tab.

**Decision:** D-S3 (the item's place and words), D-T1.

## 2. Q2 – Opening

**Address:** `canvasHref(workspaceId, view.project.id, canvas.id)` (`src/app/_lib/paths.ts`), without `?rename=1`.
**Remembered view:** the canvas reads `infomapper:view:{canvasId}` from `localStorage` on its first view
(`ModelCanvas.tsx:321`, `views.ts:3`). The opener stores it at once after its own changes and after any move (D-71,
`ModelCanvas.tsx:553`). The popup is on the same origin, so it opens at the opener's last stored view of that canvas,
corrected by the left edge (D-54).

**The window's name:** `infomapper-canvas-{canvasId}`, as the prototype (`openWin`). **Opening again** (F5): call
`window.open("", name, features)` first. Without a window of that name the browser opens an empty one, which is then
sent to the address. With one, it is returned unchanged; it is brought forward, and sent to the canvas only if it no
longer shows it (D-S9). **The size:** the example's and the prototype's `popup=yes,width=1400,height=900`
(`EXAMPLE_WINDOW_FEATURES`, `example-window.ts:8`); InfoCatalog's details window is 1200 × 860. With `popup=yes` Chrome
and Edge show a read-only address bar (W2).

**Blocked:** `window.open` answers `null`, and the toast reuses the example's words: «The browser blocked the new window.
Allow pop-ups for this page, then try again.» (`EXAMPLE_WINDOW_TEXTS.blocked`, `example-window.ts:13`). **After it
opens:** the prototype shows «"{canvas}" has its own window now: drag it to your second screen. Changes show in both
windows.», and the example shows «The example opened in its own window. …». AC-1 names only the blocked toast (D-S3).

**The title:** F7. Options: (a) the canvas page sets `document.title` to «{canvas} · InfoMapper» in an effect, from the
name its own data already holds, and puts back the previous title on unmount. That means no second read, the title
follows a rename's fresh page, and nobody without access gets a name in a response. The server's first HTML still says
«InfoMapper» until hydration. **(recommended)** (b) `generateMetadata` reading the canvas row: one more read per load and
per refresh, and a check of access before the name is given out. (c) React 19's `<title>` in the page: it would be a
second `<title>` after the root metadata's, and browsers use the first one.

**Decision:** D-S3, D-S4, D-S5, D-S9, D-T2, D-T3.

## 3. Q3 – The signal

**Where a stored write is known once** (F9): `saveState.report` (`src/ui/save-state.ts:71-103`) sees every write's
answer. «Stored» is `ok !== false`, and «not sent» is code `cut` (`refusalOf`, `:116-120`). A preview passed with
`read: true` never reaches it (`use-action.ts:46`). The proposal is one listener list in `SaveState`, `onStored`, called
once per write answered as stored. The page's sender posts on the channel from there. Nothing else in the app sends.

**The channel:** `BroadcastChannel("infomapper-workspace:{workspaceId}")`, message `{ t: "changed" }` only, checked on
arrival with anything else dropped (AD-43's rule). One channel object per page: `BroadcastChannel` does not deliver a
message to the object that sent it, so a window's own saves never refresh it. A window of another workspace listens on
another name. The example never writes (AD-46), so it never sends; its pages listen on its own workspace's channel.

**What the other window does:** `router.refresh()` in a transition, 300 ms after the last signal, so several saves give
one refresh. A signal that arrives while a refresh is on its way asks for one more after it, because that page may have
been read before the other window's last write (`known-limitations.md`, «A late fresh page could show an older state»).

**What a refresh keeps on a canvas page.** The page already takes a fresh page after almost every write of its own
(`revalidatePath("/", "layout")` in every write action, e.g. `src/app/_actions/canvas.ts:49`, `mapping.ts:47`, `undo.ts:76`;
after a cutting refusal `run-command.ts:127`):

| What | After a refresh | Where |
| --- | --- | --- |
| Cards, requirement cards, frames, notes | the page's, unless the row has saves on their way, is being dragged, or is newer here; rows deleted here stay gone; rows created after the page read stay | `mergeFresh`, `src/canvas/fresh.ts:1-48`; `ModelCanvas.tsx:804-843`, `:853-876` |
| Card moves and widths | **sent without a fresh page today**; in the other window they arrive only with the signal's refresh, at a higher version, and are taken | `fresh.ts:4-5` |
| The view (pan, zoom), the selection, Focus, the history places | the canvas's own state, untouched; an arrival acts once per mount | `ModelCanvas.tsx:157`, `:2273` (`shownArrival`) |
| The details panel | follows the selection; a selected object deleted elsewhere shows its last panel for at most 3 s, then the canvas Overview, with no toast | `inspector.tsx:249-275` (`HELD_MS`) |
| Text fields | keep the draft and the focus; a stored value is written in only without focus and draft | D-66, `field-draft.ts:1-14`; but see F1 |
| The canvas's look | editors: the saved look; reviewers and readers: their browser's layer and kinds kept | `look.tsx:84-94` (F2) |
| The names switch | the saved names unless a switch is on its way | `ModelCanvas.tsx:968-977` |
| Side panels, left tab, folds, notation, Overview | client state, set once from the cookie or `localStorage`: kept | `side-panels.tsx:93`, `panels-context.tsx:48-60`, `fields.tsx:834`, `CanvasProvider.tsx:15-18` |
| The working context | kept as it was (F3) | `working-context.tsx:48` |
| Undo's state | the server's | `undo.tsx:59-60` (F11) |
| A live canvas's notice | a refreshed window on the same live canvas also shows «Added from {label}: …», because notices are kept per person for a minute and each page shows those newer than the ones it opened with | `live-notices.ts:4-7`, `:32-38`; `ModelCanvas.tsx:1177-1192` |
| A canvas or project deleted elsewhere | the page goes where D-38 says (`leaveMissingCanvas`) | `shell.ts` |

**When it waits** (F1, PRD: «never while a drag, a resize, an open dialog or a focused text field»). Three things make a
refresh unsafe or costly:

- **Unsent text overwrites.** This is the reason to wait (F1).
- **A drag is safe but slow.** A dragged card counts as a save on its way (`ModelCanvas.tsx:816`), so nothing is lost.
  On Performance test, though, a refresh in the middle of a drag costs a long commit.
- **An open dialog is safe.** Radix dialogs are client state; a delete dialog's impact is read when it opens, and the
  delete runs on the server against the data as it stands. The import review is refused when the source changed («{system}
  changed since you opened this review. The review now shows the current state; check it and import again.»,
  `src/domain/import/compare.ts:15`).

The proposal (D-S7): the refresh waits while this window

- (a) has a text field, the rich-text dialog or the note editor with text not yet sent;
- (b) has saves on its way (`savesOnTheWay()`, `src/ui/leave-guard.ts:69`);
- (c) has a pointer button held (a drag, a lasso, a resize, a grip);
- (d) is hidden (`document.visibilityState`): a minimized window refreshes when it is shown again.

It then refreshes right after. A refused draft does not hold it back, since its own rules already save it on the newest
version, as «Keep mine» does. An open dialog does not hold it back either. For (a), `leave-guard` already knows its
sources (`useDraft`'s focus with typed text, the note editor, the rich-text dialog, the kept drafts). It gains a marker
on a hold: `typing` for text not yet sent, as opposed to a kept or refused draft (D-T6).

**Which pages listen:** canvas pages and both homes. The document pages do not (F10, D-S6); InfoCatalog's pages are
outside a workspace. **Which pages send:** every page that reports to the save state, the document editor included (its
saves are a workspace's writes).

**Refresh loops:** a refresh is a read and reaches no `reportSave`, so it never sends. A canvas page writes nothing as it
loads (an arrival's «Show row» acts once per mount, `ModelCanvas.tsx:2273`). The spec counts refreshes to prove this
(D-T8).

**Decision:** D-S6, D-S7, D-T4, D-T5, D-T6.

## 4. Q4 – Undo

The history is the person's in the workspace, on the server: `undo_step` on Postgres, server memory on the local adapter
(D-59's note, AD-38, D-65). Any page undoes «in their turn», so W4 holds today with nothing to build. A window's
**Undo** is enabled from the server's state that comes with every page (`undo.tsx:59-60`). A card move saved without a
fresh page turns it on locally (`noteSaved`, `:99`). After a step in window A, window B's buttons follow once B refreshes.
B's keyboard Undo is ignored while B still thinks there is nothing (`:70`) and works after the refresh. The toast names
the step and, for a step on another canvas, that canvas (`doneStepMessage`, `:89`). Each window has its own queue
(the module's `queue`, `:35`) and waits for **its own** saves on their way (`ui.settled()`, `rowSaves.exclusive`,
`:73-76`). An Undo in B pressed while A's save is still on its way undoes the step before it; A's save then lands as a new
step. The order is the server's, so nothing is lost (R5).

**Decision:** nothing to build. AC-4 is tested (S60-04).

## 5. Q5 – Each window's own view

| Kept | Per window? | Two windows |
| --- | --- | --- |
| Selection, Focus, zoom and pan, the toolbox, the help page | yes (React state) | independent |
| Back and Forward, history places | yes (each window's own history; places in its `sessionStorage` under the entry's key) | independent (copied at opening and pruned, F8) |
| A canvas's remembered view `infomapper:view:{id}` | `localStorage` | the last store wins; each window keeps its own view while open, and a window opened or reloaded later takes the last stored |
| Side panels' widths and hidden panels (D-54) | cookie `im-panels.{user}`, read at mount | each window keeps its layout while open; the last change is the next page's |
| Left panel's tab, folds, notation, the Overview, «hide resolved notes» | `localStorage` per browser, read at mount | as the side panels |
| The details panel's ‹ › (slice 49) | `localStorage` per person and workspace (`panel-back.tsx:3-4`, `:105`, `:122`) | each window keeps its own steps while open; every step writes the window's whole list, so the last window to record a step wins for the next page |
| Model checks' folds | `sessionStorage` (`check-fold.tsx`) | copied at opening, then independent |
| The canvas's look, names switch, row filters (editors) | the saved canvas | **shared per canvas** (F2) |
| The working context | cookie | **shared**, shown stale (F3) |
| The theme | cookie `im-theme`; `ThemeSync` re-reads on `pageshow` and `visibilitychange` | a window on a second screen that stays visible keeps its theme until it is hidden and shown, or reloaded (R6) |

**Decision:** D-S1, D-S2.

## 6. Q6 – Tests

**Two pages:** Playwright drives the popup as a second page of the same context (`page.waitForEvent("popup")`, as
`e2e/slice-41/S41-05.spec.ts:58` and `e2e/slice-48/helpers.ts:37`). A blocked window is tested by stubbing
`window.open = () => null` (`S41-05.spec.ts:162`, `S48-04-window.spec.ts:94`). The settle fixture already watches every
page of the context (`e2e/settle.ts:61-62`). Each page's undo goes to the same server, so the history is shared, as in
production.

**«About a second» as an observable state:**

- The other page shows the change (a card's place read from the DOM, a name's text, a mapping line's count) with
  `expect(…)` and a 3 s timeout, measured from the saving page's answer. The measured time is attached as an annotation,
  not a bar.
- «Without a reload» is proved by a mark set on the other page's `window` before the save that is still there after it.
- «Several saves, one refresh» and «its own saves never refresh it» use a test hook, `window.__imWindowRefreshes`
  (installed only where `areTestHooksOn()`).

**Earlier specs and tests I expect to change:**

- `e2e/slice-00/S0-06.spec.ts:73` (a reviewer on the project home: `button-canvas-menu` count 0 becomes the tabs' menus
  present with the one item; the tiles still have none) and `e2e/slice-02a/S2A-13.spec.ts:94` (a reviewer's canvas: «no
  tab menu» becomes a menu with `menu-item-open-window` alone; `section-canvas-look` stays 0).
- The help's topic count, 93 → **94** navigation buttons: `e2e/slice-48/S48-03.spec.ts:51`, `e2e/slice-50/S50-01.spec.ts:16`,
  `e2e/slice-51/S51-01.spec.ts:18`, `e2e/slice-52/S52-01.spec.ts:16`, `e2e/slice-53/S53-01.spec.ts:16`,
  `e2e/slice-55/S55-01.spec.ts:18`, `e2e/slice-56/S56-01.spec.ts:18`, `e2e/slice-57/S57-01.spec.ts:17`,
  `e2e/slice-58/S58-01.spec.ts:18`, `e2e/slice-59/S59-03.spec.ts:18`, plus any chapter F order the help specs read
  (`e2e/slice-56`).
- The portfolio: `e2e/slice-54/S54-02.spec.ts:35` («A canvas in its own window · designed» leaves InfoMapper's Next).
- Unit tests: `tests/help-topics.test.ts:19-21` and `:211` (92 → 93 topics, 30 → 31 guides, chapter F's order, places,
  `SHARED`), `tests/help.test.ts` (the README), the portfolio's unit test (shape only), `src/ui/save-state.test.ts`
  (`onStored`), `src/ui/leave-guard.test.ts` (`typing`), new `src/ui/canvas-window.test.ts` and
  `src/ui/window-signal.test.ts`.
- Not changed: the `menu-canvas` specs of slices 2a and 16 (they click items by test id; the new first item does not move
  them), `e2e/slice-48` (the example's tabs keep no menu), the measuring specs (no drawing changes).

**Decision:** D-T8.

## 7. Q7 – The help topic and the portfolio

**Today:** chapter F has nine terms (`f_frames` … `f_outline`, `src/domain/help/topics.ts:1898-2226`) and no guide.
`HELP_SOON` is empty (`:3858-3863`). README's «Done in Help 4b» says «a canvas in a new window is not built; its topic
comes with the slice that builds it» (`docs/help/README.md:318-319`). The portfolio's InfoMapper has
`{ status: "designed", text: "A canvas in its own window" }` under Next (`src/domain/portfolio/portfolio.ts:187`); `asOf`
is «16 December 2026» (`:77`). A «live» item is a line of Today, not of Next (`next`'s status excludes `live`, `:45`).

**The place:** the example's canvas Overview: logical model, nothing selected (`open: { canvas: "overview" }`). It is
`k_theme`'s place, so the help test's `SHARED` gets `f_window: "k_theme"` with its reason: the example's window shows no
item, and the walk only shows the window the example has. **The id:** `f_window`, a guide, last in chapter F.

**The texts (a draft for D-S10; plain text with the help's marks):**

- Title: «A canvas in a new window». Short: «Open a canvas in a window of its own, for a second screen. The windows of
  this browser show each other's changes.»
- Problem: «Two screens, two canvases: the sources on one, the logical model on the other. A second tab shows the model as
  it was when it opened.»
- How:
  1. «A canvas tab's ⋯ → `Open in a new window`: the canvas opens in a window of its own, at your view of it. Drag it to
     your second screen.»
  2. «Work in either window: a change saved in one shows in the other windows of this browser and workspace within about
     a second, without a reload. A window where you are typing waits until you leave the field.»
  3. «Each window keeps its own canvas, zoom, selection, Focus and Back. Two windows on the same canvas share its look
     (layer, background, grid).» (per D-S1)
  4. «`Undo` and `Redo` in any window take back your last step in the workspace, wherever you made it.»
  5. «`Open in a new window` again for the same canvas brings its window to the front. If nothing opens: «The browser
     blocked the new window. Allow pop-ups for this page, then try again.»»
- Walk:
  - Do «Open the example on this topic.»; see «The example's canvas Overview: logical model, in the example's own window.
    Its tabs have no ⋯: the example already is a window of its own.»
  - Do «In your own workspace, open a canvas tab's ⋯.»; see «`Open in a new window` first in the menu. As a Reader or
    Reviewer it is the menu's only item.»
- Notes:
  - «**Other computers.** A colleague's changes show when your page next loads; live updates between people come later.»
  - «**Closing a window** changes nothing in the others.»
- Related: `f_focus` (per window), `k_theme` (per browser).

**The portfolio:** the line leaves Next and joins InfoMapper's Today as «A canvas in its own window, for a second screen».
`asOf` is the closing's date.

**Decision:** D-S10, D-T9.

## 8. Q8 – Risks, the path, the full run

- **R1 A refresh loop between windows:** none by construction (§3: a refresh is a read and never reports a write).
  S60-03 counts the refreshes per save.
- **R2 A refresh during a drag:** it waits (D-S7 (c)); without waiting it would still be correct (`mergeFresh`), only
  slower.
- **R3 Cost per refresh:** a refresh renders the whole canvas page on the server. S29-08 measured the canvas page on the
  preview at 579 ms of server time on Performance test (316 ms of port calls) and about 200 ms on the demo
  (`docs/prd/slice-29-measurement.md:44`, `:49`). Each stored write in one window costs one such read in each other window
  of the workspace, coalesced at 300 ms. Card moves, which never refreshed a page, now refresh the other windows. AC-3's
  «about a second» holds on the demo and is near its edge on Performance test online. A reference figure is proposed, no
  bar: this slice does not change how the canvas is drawn (CLAUDE.md, «When to measure»).
- **R4 Two ordinary tabs:** with the signal, an ordinary second tab of the same workspace refreshes too (W1 says «windows
  of the same browser»). Only the opening and the window's name are tied to the tab that opens it (F6).
- **R5 Undo across windows** while the other window's save is on its way (§4): the server's order; documented.
- **R6 The theme** in a window that stays visible (§5): left as it is (not a workspace's write); a known limitation.
- **R7 Heap:** `e2e/slice-60` joins part 24 (from `slice-54`), whose peak in slice 59's closing run was 1,511 MB. Two
  pages per test load two canvas pages: expect +100 to 300 MB. The heap rules apply (a cut at `slice-60` if two runs in a
  row pass 1,700 MB).
- **R8 Chrome's popups and focus:** `focus()` on an existing window may not raise it on every platform. The spec proves
  «the same window» (no new popup event, the same URL, its mark kept), not the operating system's stacking.

**The path:** full, without a migration. No table, column, file format, seed row or migration. It changes shared
infrastructure in three places: the save state (`onStored`), the leave guard (`typing`) and the canvas page and homes
(their refresh). So step 3 runs a full run (Test runs' exception), as the PRD plans, and the closing runs one.

**The planned runs:**

- Step 2: S60-01, S60-02 and the changed S0-06 and S2A-13 by the single-file check, plus CI. A full run only if Łukasz
  asks (the tab menu is no shared infrastructure).
- Step 3: S60-03 and S60-04, `e2e/slice-13`, `e2e/slice-14a`, `e2e/slice-14b` (drafts, the leave guard) and
  `e2e/slice-30`'s local specs if any, plus **one full run**.
- Step 4: S60-05, the help and portfolio specs above, `ui:check` alone (the tab menus of an editor and a reader, the
  window), typecheck, **the closing's full run**.
- Locally only lint, `npm test` and `npm run typecheck`, one at a time. No dev server or e2e on the laptop.

## 9. Decisions for Łukasz

**Business:**

- **D-S1** Two windows on the same canvas (F2). (a) They share the canvas's look, names switch and row filters, as the
  canvas is saved (D-12, D-64); a layer switch in one shows in the other after its refresh. AC-5's «layer per window»
  then reads «per canvas; for reviewers and readers per window». Two windows normally show two canvases.
  **(recommended)** (b) The layer per window for editors too: the layer would stop being saved with the look, which
  changes D-12 and every canvas's look.
- **D-S2** The working context with several windows (F3). (a) One per browser, as today, but every window follows a
  switch at once: a switch sends the signal, and on the signal every window reads its cookie again. **(recommended)**
  (b) As today: each window shows what it had when it loaded, while every window's writes carry the last switch. This is
  misleading. (c) One per window: the context would be kept per window and sent with each write instead of the cookie.
  That changes D-26 and every write.
- **D-S3** The item. (a) «Open in a new window», first in the tab's menu with a separator after it (the prototype). For
  reviewers, readers and an archived workspace it is the menu's only item. After it opens, the toast «{canvas} opened in
  its own window. Changes show in every window of this browser.» No toast when an open window is brought forward.
  **(recommended)** (b) The same without a toast (AC-1 as written). (c) The prototype's toast word for word: «"{canvas}"
  has its own window now: drag it to your second screen. Changes show in both windows.»
- **D-S4** The window's size: 1,400 × 900, the example's and the prototype's **(recommended)**, or the opening window's own
  size.
- **D-S5** The title «{canvas} · InfoMapper» on **every canvas page**, ordinary tabs too: a window cannot be told from a
  tab, and every tab gains a readable title. The homes keep «InfoMapper». **(recommended)**
- **D-S6** Which pages follow the other windows: canvas pages and both homes **(recommended)**. InfoDocumenter's editor and
  document page do not: they read their snapshot once (D-81) and say so as today. Their saves still tell the other
  windows.
- **D-S7** When a window waits before it shows the others' changes (F1): while text typed in it is not yet saved (a
  field, a note, rich text), while its own saves are on their way, while a mouse button is held (a drag), and while it is
  hidden. It shows them right after. Not while a dialog is open. **(recommended)** Without (a), a text saved after the
  refresh would silently replace the other window's change.
- **D-S8** A selected object deleted in another window: the panel goes to the canvas's Overview after at most 3 s, with no
  toast, as after any fresh page today **(recommended)**; or a toast «{name} was deleted in another window.» (new text and
  code).
- **D-S9** «Again for the same canvas» (F5, F6): its window comes to the front without reloading. If it now shows another
  page, it is taken back to the canvas, and the browser asks first if it holds unsaved text **(recommended)**; or it comes
  forward as it is. Windows opened from another tab of the browser are other windows (a known limitation).
- **D-S10** The help topic of §7: `A canvas in a new window`, a guide, last in chapter F, its place the example's canvas
  Overview (shared with Theme), and the draft texts there. The portfolio's line moves to InfoMapper's Today as «A canvas in
  its own window, for a second screen». **(recommended)**

**Technical (Claude's proposals, approved at the closing):**

- **D-T1** `CanvasMenu` gains `onOpenWindow` (its first item `menu-item-open-window` and a separator); `CanvasTabs`
  passes it for every tab and renders `menu-canvas` with that item alone when `!view.canEdit`; the project home's tiles
  pass nothing (W3); no menu in the example (`EXAMPLE_WORKSPACE_ID`).
- **D-T2** `src/ui/canvas-window.ts` (as `example-window.ts`): `canvasWindowName(id)` = `infomapper-canvas-{id}`,
  `CANVAS_WINDOW_FEATURES` = the example's, `openCanvasWindow(href, canvasId, say, open)`. It calls
  `window.open("", name, features)` and answers the blocked toast on `null`. It sends the window to `href` when it is
  new (`about:blank`) or not on the canvas's path, then calls `focus()`. Unit tests with a stubbed `open`.
- **D-T3** The title by an effect of the canvas page from its own data, the previous title put back on unmount; no
  `generateMetadata` (F7).
- **D-T4** `SaveState.onStored(listener)`, called once per write answered as stored (not refused, cut or thrown; reads
  never reach it). `src/ui/window-signal.ts`: the channel `infomapper-workspace:{workspaceId}`, the message `{ t:
  "changed" }`, `signalOf` dropping anything else (AD-43), and the sender subscribed to `onStored`. Its component
  `WindowSync` is mounted by the canvas page and both homes (an `AppShell` prop), never by the document pages.
- **D-T5** The receiver: a refresh 300 ms after the last signal, in a transition; one more if a signal arrives during
  one; the test hook `window.__imWindowRefreshes`. With D-S2 (a), the context switch calls `WindowSync`'s `announce()` and
  `WorkingContextProvider` re-reads its cookie on the signal.
- **D-T6** The wait of D-S7: `leave-guard`'s `hold` takes a kind, `typing` (`useDraft` with the focus and typed text, the
  note editor, the rich-text dialog) or `kept` (refused and closed drafts). `typingNow()` is read with `savesOnTheWay()`,
  a pointer held (`pointerdown` and `pointerup` on the document, in the capture phase) and `document.visibilityState`;
  the refresh runs on the first moment none holds.
- **D-T7** The canvas window drops a copied «← Back to InfoCatalog»: `catalog-back.tsx` ignores the kept return when
  `window.name` starts with `infomapper-canvas-` (F8).
- **D-T8** The specs of §6: two pages of one context, the blocked window by a stub, «about a second» as the change shown
  within 3 s with the time attached, «no reload» by a kept mark, the refresh counter; S60-02's layer case on two canvases
  and for a reader (D-S1 (a)). Changed earlier specs and unit tests as listed in §6.
- **D-T9** The help's record `f_window` (guide, `open: { canvas: "overview" }`), `SHARED` `f_window: "k_theme"`, 93
  topics (31 guides), 94 navigation buttons; README's «Done in» line; the portfolio's line and `asOf`.
- **D-T10** The docs at the closing: D-105 (the canvas window), AD-48 (the change signal between windows, extending
  AD-43), notes under D-12 (the same canvas in two windows), D-26 (the context follows), D-71 (every role's tab menu),
  D-100 (the item hidden in the example's window) and AD-43. Known limitations: names per tab group (F6), the theme in a
  visible window (R6), and the refresh's cost online (R3). `docs/ideas.md`: «Left by slice 47»'s second window marked done.

## 10. Łukasz's decisions (16 December 2026)

Step 1 accepted. Quoted word for word:

> Slice 60, step 1 accepted. Łukasz's decisions on docs/prd/slice-60-acceptance.md (16 December 2026): D-S1 to D-S10 as
> you recommend (D-S1 two windows on the same canvas share its look; D-S2 one working context per browser, every window
> follows a switch at once; D-S3 the item first with a separator and a toast after it opens; D-S4 1,400 × 900; D-S5
> «{canvas} · InfoMapper» on every canvas page; D-S6 canvas pages and both homes follow, InfoDocumenter's pages don't;
> D-S7 a window waits while it has unsent text, saves on their way, a mouse button held or is hidden; D-S8 as today; D-S9
> the same window brought forward without reload, windows opened from another ordinary tab separate, a known limitation;
> D-S10 the help topic, its place and texts, and the portfolio line as drafted). The risks «Undo while the other window's
> save is on its way» and «the theme on a visible second screen» go to docs/known-limitations.md at the closing. Record
> all of this in the acceptance file, quoted word for word.

So: D-S1 (a), D-S2 (a), D-S3 (a) with the toast «{canvas} opened in its own window. Changes show in every window of this
browser.», D-S4 1,400 × 900, D-S5, D-S6, D-S7, D-S8 (a), D-S9 (a), D-S10 as drafted in §7. R5 and R6 go to
`docs/known-limitations.md` at the closing, beside F6 (D-S9) and R3 (D-T10). D-T1 to D-T10 stay proposals for the closing.

## 11. Steps 2 and 3, and the S0-10 fix (16 December 2026)

- **Step 2** (draft PR #175): the tab menu for every role, `src/ui/canvas-window.ts`, the title, the dropped copy of «← Back
  to InfoCatalog». The first push broke every canvas page (a server page called a function of a client file); fixed. The
  title by an effect was overwritten by Next.js's metadata; at step 3 Łukasz asked for `generateMetadata`, which needs no
  effect (D-T3 below). Single-file check 49857326735: S60-01, S60-02, S0-06, S2A-13, 10 of 10 in each of 3 rounds.
- **Step 3:** the signal and the refresh (D-T4 to D-T6), the working context following (D-S2), S60-03 and S60-04.
  Single-file check 49862700149 (`e2e/slice-60`, slices 13, 14a, 14b): 72 passed, 1 skipped in each round. The time from the
  stored write to the other window (CI's dev server, the 300 ms wait included): a move 642 / 977 / 997 ms, a rename 966 /
  970 / 946 ms, a mapping 813 / 810 / 831 ms, a rename after the typed text was sent 1,682 / 505 / 666 ms, an undo from
  the other window 850 / 742 / 924 ms. Full run 49864500071: 1,281 passed, 1 failed (S0-10's clean-up), 17 skipped.
- **fix/s0-10-cleanup-race** (PR #176, merged into `dev` as `5ce1798`): S0-10 waits for its stopped server's processes to
  exit before removing their folders; full run 49870339094 on it: 1,271 passed, 0 failed, 0 flaky, 17 skipped. `dev` merged
  into the slice branch.

## 12. Step 4: the closing, and Claude's technical decisions for approval

The help (`f_window`), the portfolio's line, the known limitations, D-105, AD-48 and the notes under D-12, D-26, D-71,
D-100 and AD-43, CLAUDE.md's slice line and its architecture bullet, `docs/ideas.md`. S60-05; the topic counts 93 → 94 in
ten specs and S56-01's chapter F order; S54-02's portfolio line.

**D-T1 to D-T10 as built, for Łukasz's approval** (changed from §9 where marked):

- **D-T1** `CanvasMenu` gains `onOpenWindow` (its first item `menu-item-open-window` and a separator); `CanvasTabs`
  passes it for every tab and renders `menu-canvas` with that item alone (`CanvasWindowMenu`) when `!view.canEdit`; the
  project home's tiles pass nothing (W3); no menu in the example (`EXAMPLE_WORKSPACE_ID`).
- **D-T2** `src/ui/canvas-window.ts` (as `example-window.ts`): `canvasWindowName(id)` = `infomapper-canvas-{id}`,
  `CANVAS_WINDOW_FEATURES` = the example's, `openCanvasWindow(href, canvas, say, open)`: `window.open("", name, features)`,
  the blocked toast on `null`; it sends the window to `href` when it is new (`about:blank`), cannot be read, or is not on
  the canvas's path, then `focus()`; the opened toast only for a new window. Unit tests with a stubbed `open`
  (`tests/canvas-window.test.ts`).
- **D-T3 (changed)** The title is Next.js's metadata: the canvas route's `generateMetadata` reads the canvas row after the
  session and the pages' own access (`workspaceAccess`), the words in `src/ui/titles.ts` (`canvasTitle`, `APP_TITLE`, also
  the root layout's). Proposed was an effect of the page; Łukasz asked for metadata at step 3, and nothing in the code
  needs the effect (a rename's fresh page and another window's refresh render the metadata again). Three small reads more
  per canvas page load and refresh.
- **D-T4** `SaveState.onStored(listener)`, called once per write answered as stored (not refused, cut or thrown; reads
  never reach it). `src/ui/window-signal.ts`: the channel `infomapper-workspace:{workspaceId}`, the message
  `{ t: "changed" }`, `signalOf` dropping anything else (AD-43). Its component `WindowSync`
  (`src/app/_components/window-sync.tsx`) is mounted by `AppShell` on every workspace page and sends there; it follows
  where the page passes `follow` (the canvas page and both homes), never on the document pages.
- **D-T5 (amended)** The receiver: `Refresher`, a refresh 300 ms after the last signal, in a transition; one more if a
  signal arrives during one. Two test hooks, not one: `window.__imWindowRefreshes` and `__imWindowSignals` (a signal heard
  while its refresh waits). With D-S2 (a) the context's switch calls `announceChange()`, and `WorkingContextProvider` reads
  its cookie again on every signal (`onWindowSignal`); a label the other window made that this page does not list yet is
  held as just created until the refresh lists it (else the «deleted elsewhere» rule would switch the context off and clear
  the cookie for every window).
- **D-T6 (amended)** The wait of D-S7: the leave guard keeps a separate mark, `typing(key, on)` (and `guard(key, unsaved,
  "typing")`), set by `useDraft` for the focus with typed text, by the note editor and by the rich-text dialog, cleared with
  `release`; `isTyping()` is read with `savesOnTheWay()`, a pointer held (`pointerdown` and `pointerup` on the window, in the
  capture phase; the window's `blur` ends it) and `document.visibilityState`; `onGuardChange`, `pointerup` and
  `visibilitychange` poke the refresher, which refreshes on the first moment none holds. Proposed was a kind on `hold`; a
  separate mark leaves every existing `hold` and `guard` call as it was.
- **D-T7 (amended)** The canvas window drops a copied «← Back to InfoCatalog» on its first page only (`startWindow` in
  `src/ui/catalog-return.ts`, the mark `im-window-started` holding the window's own name), so a way back made later inside
  the window stays.
- **D-T8** The specs S60-01 to S60-05: two pages of one context, the blocked window by a stub, «about a second» as the
  change shown within 3 s with the time attached, «no reload» by a kept mark, the refresh and signal counters; S60-02's
  layer case for a reader (D-S1 (a)). Changed earlier specs: S0-06, S2A-13, the ten topic counts, S56-01, S54-02.
- **D-T9** The help's record `f_window` (guide, `open: { canvas: "overview" }`), `SHARED` `f_window: "k_theme"`, 93 topics
  (31 guides), 94 navigation buttons; README's list and «Done in» line; the portfolio's line in InfoMapper's Today and
  `asOf` (16 December 2026: to be changed in the same pull request if the merge falls on another day).
- **D-T10** The docs: D-105, AD-48, the notes under D-12, D-26, D-71, D-100 and AD-43; known limitations: «Undo while the
  other window's save is on its way», «Windows opened from another ordinary tab are separate windows», «The refresh's cost
  online», and the theme entry's slice 60 note; `docs/ideas.md`'s «Left by slice 47» marked done.

**The closing's runs (16 December 2026):**

- `npm run lint`, `npm test` (3,216 passed) and `npm run typecheck` on the laptop, one at a time.
- `ui:check` alone on the laptop (`--label slice-60 --only tabmenu-editor,window-opened,window-canvas,tabmenu-reader
  --widths 390,1280,1400,1440,1920 --themes light,dark`; free memory 2,394 MB before, 2,748 MB after;
  `.data/ui-check/slice-60-20261216-1951/`): 0 overlaps, 0 spill, 0 crowded, 0 past the edge, 0 cut, 0 text under 12 px on
  every view; the tab menus 0 small targets (the editor's 16 controls, the reader's 1); the canvas page and the opened
  window's toast only the canvas page's own spaced small targets as before (the two left-panel check boxes, a frame's
  collapse button, the notes' ✓ and ↺), nothing of the slice.
- Full run 49876773878 on `b9c5cc6`: 24 parts, 1,283 passed, 0 failed, 0 flaky, 17 skipped; 18 min 11 s.
- **Full run 49880713813 on `e76a7cc`** (the final code; after it only Markdown in `docs/`): 24 parts, **1,283 passed,
  0 failed, 0 flaky, 17 skipped**; 15 min 17 s. Parts (time, the server's heap peak): 1 9.7 min 1,505 MB · 2 9.9 1,467 ·
  3 6.5 1,236 · 4 5.5 1,453 · 5 3.4 951 · 6 7.7 1,305 · 7 7.1 1,457 · 8 2.9 905 · 9 8.3 1,320 · 10 2.6 1,052 · 11 8.3 1,152 ·
  12 4.5 1,377 · 13 7.5 1,246 · 14 3.7 1,188 · 15 3.5 1,297 · 16 6.0 1,296 · 17 7.9 1,257 · 18 1.9 837 · 19 6.4 1,527 ·
  20 7.7 1,355 · 21 2.7 883 · 22 2.3 957 · 23 11.8 1,488 · 24 6.1 1,570 (with `e2e/slice-60`). No part above 1,700 MB:
  part 24's 1,856 MB in the S0-10 fix's run (49870339094, `dev`'s code) was followed by 1,519 and 1,570 MB, so the heap
  rule's «two in a row» did not hold and no cut was made.

## 13. Łukasz's approval and the merge (16 December 2026)

Quoted word for word:

> Slice 60: Łukasz approves D-105, AD-48, the notes under D-12, D-26, D-71, D-100 and AD-43, and D-T1 to D-T10 as quoted
> (16 December 2026), and gives the command to merge.

The decision texts in `docs/decisions.md` are the ones quoted at the closing (commit `b9c5cc6`), unchanged. It is still
16 December 2026 in Europe/Warsaw (20:35), so the portfolio's `asOf` («16 December 2026») stays. The merge into `dev`
follows on the PR's passing checks; the tag `slice-60` waits for Łukasz's manual review on `dev`.

## 14. Łukasz's acceptance and the tag (16 December 2026)

Quoted word for word:

> Łukasz accepts slice 60 (16 December 2026): the canvas window as built, the full app in the window, «na razie może
> zostać».

The annotated tag `slice-60` (tag object `4c7315ba2a04443f1a61a363eeb5b04b06f4b8af`) is on the slice's merge commit into
`dev`, `8f40ba4ceaae01bb6a55779abd99300fb1f8944f`, with the message «Slice 60 – A canvas in a new window (D-105, AD-48)».
