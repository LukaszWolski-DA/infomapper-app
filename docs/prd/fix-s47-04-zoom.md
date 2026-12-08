# Fix – S47-04: a show during an earlier show's animation

Status: **step 1 done** (8 December 2026): the cause from the trace and the proposal; Łukasz's OK the same day, with the
invalidation rules, the list of readers, two more proofs and the checks below. **Step 2 done** (8 December 2026): the fix,
its proof and the checks; the full run in section 5. Branch `fix/s47-04-zoom` from `dev` at `96e0aaf`. Found in #130's
full run [47923847067](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47923847067) (part 13):
`expectZoom(page, 1)` read 0.993034 for 15 s; the single-file check
[47928987955](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/47928987955) passed 3 rounds. No `pg:`
script, no connection to `infomapper-dev`; KB not opened, read or measured.

**D-98's rule is unchanged:** a show keeps the zoom from 70 %, else 100 %, fitted at up to it when the object does not fit.
What changed is which view "the zoom it has" means while the app's own animation runs.

## 1. The cause (from the trace)

- The canvas is 1,280 − 264 − 340 = 676 px wide; Sales Order's card is 256 × 248 at (496, 568) in every snapshot;
  total_amount's row is 256 wide and one row high. At 100 % it fits with room to spare: no fit gives 0.993, and the final
  view (x −281.65, zoom 0.993034) centres the card on 338 px, the canvas's middle.
- The arrival (`card=entity:Sales Order`, the canvas opened at 30 %) starts its 250 ms animation at 547,451 ms; React
  Flow's path zooms out first (0.185, 0.087, 0.090) and is at 0.7515 at 547,571. The test clicks total_amount's line in
  the panel's box at 547,557 to 547,608, about 110 to 150 ms in.
- `show` (`ModelCanvas.tsx`) read `transform[2]`, the zoom of that moment, about 0.993. From 70 % D-98 keeps it, so the
  view settled at 0.993. Its jump recorded the view of that moment for Back too (`jumpRecorder.jump`'s `from`).

A person meets it the same way: a check line or "Show on canvas" clicked within 250 ms of a jump, an arrival or a Fit.

## 2. The fix: the view the app is moving to

`src/canvas/view-target.ts` (one target per canvas, keyed by React Flow's store):

- `animateView(rf, store, view)`: an animated change by the app; its view is the **target** until it ends (250 ms and a
  50 ms margin for React Flow's last frame).
- `jumpView(rf, store, view)`: a view set at once; it stops a running animation, so no target is left.
- `dropViewTarget(store)`: the person moved the view by hand.
- `intendedView(store)`: the target while one is running, else the view shown. `viewTarget(store)` answers the target or
  null.

**When a target ends:** when its animation is over; when another `animateView` or `jumpView` replaces it; when the person
pans or zooms by hand during it: React Flow's `onMoveStart` with an event (a wheel, a drag, a pinch, Space and a drag; the
app's own changes come without one), the Hand tool's drag (`CanvasModes.tsx`), the edge push of a row's drag
(`ColumnDrag.tsx`), the zoom buttons and the typed zoom (`ZoomControls.tsx`). React Flow has no keyboard pan or zoom here
(`panActivationKeyCode` "Space" only lets a drag pan, which `onMoveStart` sees); the canvas's own keys move no view.

## 3. Every reader of the view, and what it reads now

**Read the intended view** (they decide something that should hold once the animation has landed):

| Reader | Why |
| --- | --- |
| `show` (the button, check lines, arrivals, the other ends' icons) | the zoom it keeps and the jump's `from`, which Back returns to (the failure) |
| `leaveForJump` | the view the entry left keeps when a jump opens another canvas |
| `storeView` without a view (`onMoveEnd`, `pagehide`, unmount) | the view remembered for the canvas; it still skips while a target runs, as `animatingUntil` did, whose place the target takes |
| `viewRect`, `placeRect` | where placements go and whether placed cards, a place from Back or a card are "in view" (`showPlace`, `addToCanvas`, placing beside) |
| `centerOnRect` (Back to a place without a view, a found row, `centerOn`, the older focus arrivals) | the zoom it keeps |
| `shiftView` (a side panel shown, hidden or resized) | moves the view's end, not a view half-way; it is set at once |

**Set the target** (animated changes by the app): `setView` (shows, Back and Forward with a view), `fit`, `centerOnRect`,
`showBounds` (Zoom to frame, placed cards and requirement cards brought into view, a requirement card shown), the
Overview's click. **Set at once, no target:** the first view on open, a note's arrival from the project home, the
Overview's drag.

**Unchanged, the view shown** (they draw what is on the screen, or turn a press on the screen into the model): the
detail level's selectors (`LOD_ZOOM` in the cards, lines, frames, notes, overlays), the frames' `--iz`, the selection
marks, the Overview's drawing, the canvas's follow of the transform, a card's, note's or frame's drag (`GroupActions`,
`useNotes`), `screenToFlowPosition` in a row's drag, and the zoom field's value. The zoom buttons and the typed zoom start
from the view shown too: they are the person's own move, and they drop the target.

## 4. Proof

`e2e/fixes/show-during-animation.spec.ts` (slice 47's fixtures; the page's clock is Playwright's, still from the arrival's
start, so "100 ms in" is exact on any machine; on the laptop's dev server the page was busy for about 350 ms and the
arrival went from 30 % to 100 % in one drawn frame):

1. A show 100 ms into an arrival from 30 % (React Flow's path is at about 11 % then): the show ends at 100 %, and Back
   returns to the arrival's own view. On `dev`'s code Back returned to the view half-way (zoom 0.071).
2. A show at the first frame past 70 % (S47-04's case): the show ends at exactly 100 %, Back to the arrival's view. On
   `dev`'s code the show kept 0.790.
3. A wheel pan at that frame, then the show within the arrival's 250 ms: the show keeps the zoom the person left (D-98,
   from 70 %), and Back returns to the view the person left. Without the pan dropping the target, the show went to 100 %
   instead of 0.830.

Unit tests: `src/canvas/view-target.test.ts` (the target while running, ended, replaced, dropped, jumped, per canvas).

## 5. Checks and the full run

Slice 47's specs and the new spec locally, lint, typecheck, `npm test`; S47-04's single-file check (rounds 3) and one full
run on the branch's head after `dev` (with #130) was merged into it. Their results are in the pull request and the
report.
