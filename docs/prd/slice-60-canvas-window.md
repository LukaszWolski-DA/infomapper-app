# Slice 60 – A canvas in a new window

Status: **proposed** (16 December 2026). Decisions W1 to W5 (Łukasz, 16 December 2026, 16:37–17:30) and acceptance criteria
AC-1 to AC-7 with the example's exception accepted by Łukasz on 16 December 2026, 17:31 ("Akceptuję"); source:
`claude/canvas-window-decision-rounds.md`. No prototype iteration: the reference is prototype idea 4 (26 November 2026), and
the differences are listed in section 2. **The path is an assumption: full, without a migration** (it touches the save chain's
end and the canvas page). Branch `slice/60-canvas-window`, from `dev` (with the tag `slice-59`). PRD file:
`docs/prd/slice-60-canvas-window.md`; step 1 writes `docs/prd/slice-60-acceptance.md`. **The slice number is an assumption.**

**The laptop has 8 GB of RAM:** no e2e spec, part or dev server on the laptop, except one dev server alone for a manual check with
nothing else running; every e2e run in CI; locally lint, `npm test` and `npm run typecheck`, one at a time; `ui:check` alone.
Stop every process you started at the end of each step.

## 1. Why

A modeller with two screens wants the logical canvas on one and the sources' canvas on the other, both live. Today a second tab
shows the model as it was when it was opened, and a change in one tab reaches the other only after a reload (or as a refusal
«Someone changed this meanwhile.»). The backlog has had it since slice 47; the portfolio lists it as designed.

## 2. What to build

### Decisions (Łukasz, round W)

- **W1 – a signal in the browser.** After a save in one window, the other windows of the same browser and workspace read their
  data again. Colleagues on other computers do not see each other live (that is «multi-user», later).
- **W2 – a popup with its address strip**, as the example's window and InfoCatalog's details window (Chrome and Edge always show
  the strip). This settles the open question of 11 December 2026 (option a) for all three windows.
- **W3 – the canvas tab's menu**: «Open in a new window». Not the toolbar, not the project home's tiles.
- **W4 – one shared undo history**: Undo and Redo in any window work on the person's one history in the workspace, as today on
  the server; the step undone may have been made in another window.
- **W5 – the tab menu for every role**: Readers and Reviewers, who have no tab menu today (D-71), get one with the single item
  «Open in a new window»; editors have it beside their items.
- **The example (Łukasz, 17:31):** the item is hidden in the example's window; the example keeps its one window (D-100).

### Differences from prototype idea 4

No toolbar button (W3); Readers' and Reviewers' tab menu (W5); no «main window» and no «Second window · same model» mark (every
window saves for itself); a signal instead of passing the model; one undo history instead of one per window (W4).

### Acceptance criteria (accepted)

- **AC-1 Opening.** Every canvas tab's menu has «Open in a new window», for every role; Readers and Reviewers get a tab menu with
  this item only. It opens the canvas in a popup window of its own, at the canvas's address, with the canvas's remembered view; a
  blocked popup says so with a toast (as the example's window). Again for the same canvas: that window comes to the front. Hidden
  in the example's window.
- **AC-2 The window.** The full canvas page: top bar, panels, toolbar, tabs; its title «{canvas} · InfoMapper»; it can be dragged
  to a second screen; closing it changes nothing in the other windows.
- **AC-3 Changes follow.** A change saved in one window (a card moved, a name, a mapping, an undo) shows in every other window of
  the same browser and workspace within about a second, without a reload; a text being typed there is not lost; no window
  overwrites another (the existing refusal and conflict line hold).
- **AC-4 Undo.** Undo and Redo in any window work on the person's one history: the step undone may have been made in the other
  window, and both windows show the result.
- **AC-5 Each window its own view.** Canvas, zoom, selection, Focus, layer, filters shown only in the browser, and Back/Forward
  are per window.
- **AC-6 Help and portfolio.** A help topic in chapter F, «A canvas in a new window» (a guide; its place a canvas of the example;
  its walk says the example has its own window and the item is for your own workspaces); the portfolio's «A canvas in its own
  window» moves from designed to live.
- **AC-7 Nothing breaks.** The full run passes; one window open works exactly as today; KB untouched by Claude Code.

### Claude's technical calls (step 1 checks them against the code)

- **The window is the full canvas page** at the canvas's own address; in it one may go anywhere as in a tab.
- **One window per canvas:** the window is named after the canvas (as `src/ui/example-window.ts` names its window).
- **The signal** follows AD-43: a `BroadcastChannel` per workspace that carries only «changed» (no model data), sent when a save,
  an undo or a redo succeeds (the save state's own report, `src/ui/save-state.ts`, is a candidate place); another window of the
  same workspace reads its page again (`router.refresh()`), debounced (several saves, one refresh), never while a drag, a resize,
  an open dialog or a focused text field is in progress (then right after it), and keeping D-66's drafts. Its own saves never
  refresh the window that made them. A window on another workspace ignores the signal.
- **Undo after a refresh:** the Undo button's label and state come from the server's history, so they follow the refresh.
- **Each window's own view state** stays where it is today (per tab: history entries, sessionStorage); the side panels' widths stay
  one cookie (D-54).

### Not in this slice

Live updates between people; a canvas-only view; the toolbar button; the project home's tiles; an installed app (PWA); a window
for the workspace or project homes.

## 3. Data model

None expected.

## 4. Steps

Stop after each step; wait for Łukasz. A draft PR from step 2. Full runs after step 3 and at the closing, in CI.

1. **Reconnaissance.** Copy this PRD from Downloads into `docs/prd/` and check it with `cmp` and SHA-256 (stop if it differs).
   Answer the questions in section 6 in `slice-60-acceptance.md`. No application code.
2. **Opening:** the tab menu for every role (W5), «Open in a new window», the named popup, the blocked-popup toast, the title, the
   example's exception. Specs in CI.
3. **The signal and the refresh:** the channel, when it is sent and when a window refreshes, drafts kept, undo across windows.
   Specs with two pages in CI; full run.
4. **Help, portfolio, closing:** the chapter F guide and its place, the help test, the portfolio's line and date; `ui:check` of the
   tab menus (Reader's and editor's) and the window (alone); typecheck; the full run; docs (D-105 new: the canvas window; AD-48
   new: the change signal between windows, extending AD-43; notes under D-71, D-100 and AD-43; the D-T proposals); the manual
   review steps. **Stop.** Merge only on Łukasz's command; his review on `dev`; then the tag `slice-60`.

## 5. Acceptance criteria for the tests

| ID | Criterion |
| --- | --- |
| S60-01 | AC-1: the item for every role (a Reader's tab menu with it alone), the named popup at the canvas's address with its view, the same window again, the blocked-popup toast, hidden in the example's window. |
| S60-02 | AC-2 and AC-5: the full page with its title; zoom, selection, Focus, layer and Back/Forward independent in two windows. |
| S60-03 | AC-3: a move, a rename and a mapping saved in one page appear in the other within about a second without a reload; a text being typed in the other is kept; a conflicting save is refused as today. |
| S60-04 | AC-4: an undo in one window undoes the last step made in the other; both show it. |
| S60-05 | AC-6 and AC-7: the help topic and its place, the portfolio; the full run; one window as today. |

**Manual review** (Łukasz, on `dev` after the merge, with two screens if he has them): open a canvas in a new window from its tab
menu, move it to the second screen, change something in each window, Undo in the other; as a Reader (a colleague or a demo
account), the tab menu with its one item.

## 6. Questions for step 1

- Q1 The tab menu (`canvas-menu.tsx`, the tab strip): how a Reader's and a Reviewer's menu is added without the editors' items;
  the example's exception; the project home's tile menus stay as they are.
- Q2 Opening: the canvas's address and its remembered view in a new window; the window's name; the blocked-popup toast's words
  (`src/ui/example-window.ts`); the title.
- Q3 The signal: where a successful save, undo and redo is known once (the save state, `useAction`, undo's actions); the channel's
  name per workspace; what the other window does (refresh, debounce, waiting for a drag, a dialog or a focused field); what
  `router.refresh()` keeps and loses on a canvas page (selection, view, drafts, open panels, the canvas's local state); the import
  wizard and other long flows.
- Q4 Undo: how the Undo button learns its label and state, and whether it follows a refresh.
- Q5 Each window's view: what is per tab today (history, sessionStorage, localStorage, cookies) and what two windows would
  share or overwrite (D-54's cookie, «remembered view», remembered folds).
- Q6 Tests: two pages in Playwright on the local adapter; the timing (about a second) as an observable state; which earlier specs
  change.
- Q7 The help topic's place and texts; the portfolio's line.
- Q8 Risks (a refresh loop between windows, a refresh during a drag, performance on Performance test with two windows), the path,
  the full run's parts and heap.
