# Known limitations

Things we know are not fully right yet, accepted for now, with what has to happen later.

## Local data adapter (AD-29)

### "At least one canvas" can race (slice 0)

**Closed in slice 30:** checked inside the write on both adapters by one domain rule (`src/domain/commands/count-rules.ts`): the local adapter in its serialised write, Postgres in the write's transaction under the workspace's lock (AD-38), with concurrency tests on both (`tests/contract/writes.test.ts`). The text below is kept as it was written.

Removing a canvas from a project is refused when the canvas would belong to no project, or the project would have no
canvas left (D-28). The command checks this against links read just before the write; the local adapter then
re-checks versions, keys and references inside its serialised write, but not this count. Two removals at the same
moment can therefore both pass the check and leave a canvas or project without its last link.

- **Accepted** in the local adapter: it is development only and has one user at a time in practice.
- **Slice 12a (Q-B):** deleting a project is one more way in. Say a canvas is in projects A and B: one person deletes A
  (the canvas stays in B) while another takes the canvas out of B (allowed, as it is still in A). The canvas ends in no
  project and is not deleted. Accepted the same way; no check in the local adapter (Łukasz, step 1).
- **The database slice (last, AD-31):** check this rule in the same transaction as the write (e.g. lock the project's and the canvas's
  `project_canvas` rows, count, then delete), so concurrent removals cannot both succeed. The same for a project's
  delete and its shared canvases.

### An entity's stereotype has no foreign key in the local adapter (slice 24)

Since slice 24 an entity keeps a code of its workspace's stereotype list (D-79). The SQL migration has a composite foreign
key `(workspace_id, stereotype)` → `stereotype (workspace_id, code)`; the local adapter's foreign keys point to an `id`
only, and it gets no other kind (Łukasz, step 1, F1). There the domain is the rule's only keeper: `runCommand` checks
every write set (`stereotypeWritesRefusal`: every live entity written, or on a code removed, has a live stereotype) and
undo checks every revert. The adapter checks the code's shape only (`entity_stereotype_code_ck`), so a write that went
round the domain, or a file edited by hand, could leave an entity on a code the workspace lacks; the database refuses it.

- **Accepted** in the local adapter (development only).
- **The database slice (last, AD-31):** the composite key is in the migration already; a soft-deleted stereotype stays
  the domain's to keep from being used.

### The last owner under concurrent writes (slice 8; fixed in the local adapter)

**Closed in slice 30:** checked inside the write on both adapters by one domain rule (`src/domain/commands/count-rules.ts`): the local adapter in its serialised write, Postgres in the write's transaction under the workspace's lock (AD-38), with concurrency tests on both (`tests/contract/writes.test.ts`). The text below is kept as it was written.

A workspace keeps at least one owner. The domain counts the owners from what the command read; two owners removing or
demoting each other at the same moment write different `workspace_member` rows, which no version check sees. The local
adapter counts the owners again inside its serialised write and refuses the second write ("{workspace} needs at least
one owner."; `workspaceWithoutOwner` in `src/data/local/store.ts`, tested with two concurrent removals and two
concurrent demotions).

- **The database slice (last, AD-31):** the same check in the write's transaction (lock or read again the workspace's
  members under a serialisable transaction), as for "at least one canvas" above.

### The last project under concurrent writes (slice 12a; fixed in the local adapter)

**Closed in slice 30:** checked inside the write on both adapters by one domain rule (`src/domain/commands/count-rules.ts`): the local adapter in its serialised write, Postgres in the write's transaction under the workspace's lock (AD-38), with concurrency tests on both (`tests/contract/writes.test.ts`). The text below is kept as it was written.

A workspace keeps at least one project (D-65). The domain counts the live projects from what the command read, and an
undo refuses a revert that would leave none; but two people deleting the last two projects at the same moment, or a
delete and an undo of "Create project", each count before the other writes. The local adapter counts the live projects
again inside its serialised write, for the workspaces whose projects a write deletes, and refuses with "A workspace
needs at least one project." (`workspaceWithoutProject` in `src/data/local/store.ts`, tested with two concurrent
deletes).

- **The database slice (last, AD-31):** the same check in the write's transaction, as for the last owner.

### InfoCube off with facts or dimensions under concurrent writes (slice 15a; fixed in the local adapter)

**Closed in slice 30:** checked inside the write on both adapters by one domain rule (`src/domain/commands/count-rules.ts`): the local adapter in its serialised write, Postgres in the write's transaction under the workspace's lock (AD-38), with concurrency tests on both (`tests/contract/writes.test.ts`). The text below is kept as it was written.

InfoCube is turned off only while the workspace has no facts or dimensions, and while it is off nothing creates or
brings back one (C-7 as changed on 4 November 2026). The settings command counts the facts and dimensions from what it
read, and a create, paste, undo or redo reads the workspace's switch; a turn-off and a new fact sent at the same moment
each check before the other writes. The local adapter counts again inside its serialised write, for the workspaces a
write touches (their row or an entity in them), and refuses with the turn-off's or the create's message
(`offWithDimensional` in `src/data/local/store.ts`, tested in `tests/infocube-c7.test.ts`).

- **The database slice (last, AD-31):** the same check in the write's transaction, as for the last owner.

### A late fresh page could show an older state (slice 3a step 5; fixed for notes, frames and cards in slice 3b)

After a write the canvas takes the server's fresh page. A page started by one write can read the data before a later
write lands and arrive after it. Slice 3a found it for notes (a note created meanwhile vanished); slice 3b's step 0
found the same for frames and cards: moves and resizes do not refresh the page, so a card or frame moved just after a
label write jumped back to its old place and the canvas sent the old version with its next move, which was refused.
Since slice 3b, step 1, notes, frames and cards take a fresh page through one rule (`mergeFresh` in
`src/canvas/fresh.ts`): what still has writes on its way or is newer here stays, rows deleted here stay gone, rows
created after the page read the data (`readAt`) stay, and the versions the canvas sends only grow.

- **What is left:** the model's content on cards (names, rows, label marks) and everything else on the page is taken
  as it comes. A late page can show it older for a moment; a newer page follows, because every model write refreshes
  the page.
- **Slice 30 (Q8): no store revision.** Another person's writes never send this browser a page, so several people do not
  make a late page more likely; a page's separate reads may show another person's concurrent write half until the next
  fresh page, which a store revision would not change either.
- **Candidate for the database slice (last, AD-31): a store revision.** Each page and each write result would carry the
  store's revision (a number that grows with every change group), and the canvas would ignore a page older than the
  newest revision it has seen. That covers everything on the page in one place, not only rows with a version, and
  several people working at once make late pages more likely. Not built now: the local adapter has one person at a
  time, and the per-row rule above covers what can stay wrong.

### A file changed by another process while a server writes (fix/write-after-reseed; fixed in the local adapter)

Every write replaces the whole file with a copy built from its own read (`applyToFile`, `src/data/local/store.ts`).
Writes of one server are serialised, but another process does not wait for them: the e2e fixtures' reseed, a script
(`npm run seed:large`, `scripts/licence.ts`) or a hand edit of `.data/dev-db.json` while a server runs. Until this fix a
write that had read the file before such a change replaced the file after it, and the change was gone without a word.

Since fix/write-after-reseed `writeDb` compares the stamp of the write's read (`mtimeMs`, size, inode; `readDbStamped`)
with the file's just before the rename. When they differ it replaces nothing; the write reads the file again and is
applied once more, so it is checked against what is there now: a row the outside change touched is a stale version
(the usual refusal, its fresh page and D-66's line), and every other outside change is kept. A file changed again during
the second try is refused as a stale version. The cache takes the temp file's stamp from before the rename, so a change
right after the rename is never cached as the write's own. Tested in `src/data/local/store.test.ts` ("a file changed by
another process during a write").

- **What is left:** a window of microseconds between the comparison and the rename, where an outside change can still
  be replaced. Closing it needs a lock file shared by every writer (servers, scripts, the e2e fixtures); not built, as
  the window is that small and the local adapter is development only.
- **For Łukasz's test model:** a script or a hand edit made while a dev server runs on `.data/dev-db.json` is now kept,
  or the server's write that collides with it is refused; it is no longer overwritten silently.
- **The database slice (last, AD-31):** the database's transactions do this; nothing to carry over.

## Canvas performance (slice 1a)

### Where the canvas stands after slice 4b-2 (20 October 2026)

Slice 4b-2's closing sitting (`2026-10-20-12-00`; production measurement build; three rounds A/B against `slice-04b1`,
no round dropped; to the screen and as presented frames, traced; `docs/prd/slice-04b2-acceptance.md`). Each pan now
starts from a freshly opened view, and drags are driven in the page (AD-24, “Measuring”). The entries below this one are
kept as they were measured.

| Figure | Bar | Now | State |
| --- | --- | --- | --- |
| Pan and zoom with 12 requirement cards and 126 trace lines (S4B2-10) | ≥ −5 % against the same view without them | 30 % −0.4 %, dense −0.6 %, collapsed −0.3 % | met |
| Pan and zoom without requirement cards (S4B2-14) | ≥ −5 % against `slice-04b1` | −0.9 / +1.0 / +0.5 / −0.2 % | met |
| Pan and zoom, 100 % dense area | ≥ 50 fps | 49.4 presented (`slice-04b1` 48.9) | **fps confirmed against `slice-04b1`** (S4B1-12): the markers' cost is gone; the absolute 50 fps at 100 % stays with S1A-14's entry below (partly met, the database slice) |
| Pan and zoom with Focus on (S4B2-11, S4B1-11) | within 5 % of Focus off | −1.4 to +2.3 % at 30 % and 100 %, expanded and collapsed | **met** (S4B1-11 closed) |
| Focus switching with requirement cards lit (S4B2-12) | ≤ 100 ms | 17–71 ms to the screen (p95 at most 94) | met |
| Selecting a requirement card (S4B2-12) | ≤ 100 ms | 44–73 ms (p95 116–117: the main thread) | met on the median |
| The drop target while dragging (S4B2-12) | ≤ 100 ms | 12–22 ms | met |
| Dragging a requirement card (S4B2-13) | within the entity drag's spread or above | 11.5 against 9.7 presented fps at 100 %, 26.5 against 24.0 at 30 % | met |
| C-10 hover / lasso marks | ≤ 100 ms | 19 / 40 ms to the screen | met |
| C-08 initial render | ≤ 1,500 ms to the stable frame | 1,350–1,367 ms; last present 1,509 ms (recorded) | met |
| Drawing layers (S4B2-15) | not growing with requirement cards | 47 / 30 with 0 and 12 cards, and with cards over a frame | met |

### Where the canvas stands after slice 4b-1 (17 October 2026)

Slice 4b-1's closing sitting (`2026-10-17-15-39`, `-16-44`, `-17-04`; production measurement build; three rounds A/B
against `slice-04p`; to the screen and as presented frames, traced; `docs/prd/slice-04b1-acceptance.md`). The method is
the entry “How canvas figures are measured since slice 4b-1”. The entries below this one are kept as they were measured.

| Figure | Bar | Now | State |
| --- | --- | --- | --- |
| Pan and zoom, overview | ≥ 50 fps; ≥ −5 % | 58.9 presented, 59.5 rAF; +0.3 % | met |
| Pan and zoom, 100 % dense area | ≥ 50 fps; ≥ −5 % | 43.2 presented, 47.5 rAF; −8.7 % | **met, layers confirmed; fps confirmed in slice 4b-2's sitting** (49.4 presented, +1.0 % against `slice-04b1`; above): the cause was the requirement markers, two compositing layers each (+16 in this view); fixed, the layers are `slice-04p`'s again (47) |
| Pan and zoom, frames collapsed | ≥ 50 fps; ≥ −5 % | 59.1–59.4 presented; 0.0 % | met |
| C-08 initial render | ≤ 1,500 ms to the stable frame | 1,382 ms (untraced); **to its last present 1,462 ms** (traced; two of five loads over 1,500) | **met** on the stable frame; the last present is recorded beside it. Redefining the bar: the performance review before the database slice (Łukasz) |
| C-10 hover | ≤ 100 ms | 23 ms to the screen | met |
| Lasso marks | ≤ 100 ms | 42 ms to the screen (p95 48) | met |
| Coverage colours (S4B1-09) | ≤ 100 ms | 31–77 ms to the screen | met |
| Focus switching (S4B1-10) | ≤ 100 ms | 11–88 ms to the screen (p95 at most 126) | met |
| Pan and zoom with Focus on (S4B1-11) | ≥ −5 % vs Focus off | 100 %: +5 to +15 %; **30 %: −40 % expanded, −22 % collapsed** | **partly met** (Łukasz; below); **closed in slice 4b-2**: met, −1.4 to +2.3 % (above) |

### Where the canvas stands after slice 4p (15 October 2026)

Slice 4p's final sitting (`2026-10-15-09-36`; production measurement build; Chrome 155; three rounds A/B against
`slice-04a`, untraced; `docs/prd/slice-04p-acceptance.md`). The entries below this one are kept as they were measured.

| Figure | Bar | Now | State |
| --- | --- | --- | --- |
| Pan and zoom, overview | ≥ 50 fps, none over 50 ms | 59.7 fps, 0 | met |
| Pan and zoom, 100 % dense area | ≥ 50 fps, none over 50 ms | 52.1 fps, 7–9 frames over 50 ms | **partly met** (the frames over 50 ms, as on `slice-04a`: 4–12) |
| C-08 initial render | ≤ 1,500 ms | 1,432 ms (untraced) | **met** |
| C-09 card resize | ≥ 45 fps | 36.7 fps (+1.9 % A/B, no regression) | **partly met** against its bar (card rows; needs a decision on the card's look) |
| C-10 hover | ≤ 100 ms | 18 ms | **met** (slice 4p's overlay, AD-24) |
| Lasso marks | ≤ 100 ms | 23 ms | **met** |
| Single-card and group drags | ≥ 45 fps | 11 and 32 fps | **partly met** (card rows, as C-09) |
| Fading, switching (S4P-02) | ≤ 100 ms | 15–33 ms, except the 30 % view with frames expanded: see below | **partly met** (Łukasz, 15 October) |
| Fading, pan and zoom on vs off (S4P-03) | ≥ −5 % | −4.9 to +5.8 % in all 14 cells | **met** |

**Corrections after slice 4b-1, step 0** (the table above stays as 4p measured it; the figures to the screen are from
step 0's settled sitting `sitting-2026-10-15-16-02`, traced, `docs/perf/04b1-step0-switch-trace.md`):
- **S4P-02 missed to the screen** at 30 % and 100 % with frames expanded and at 30 % collapsed: the large lens 436 / 341 ms
  (on / off) at 30 % expanded, Focus 285 / 237 ms, the large lens 160 / 146 ms at 100 % expanded and 190 / 153 ms at
  30 % collapsed. In the page these read 15–33 ms: the GPU's raster came after the page's timer had stopped.
- **S4P-03, pan and zoom, C-09 and the drags were measured as rAF intervals.** Whether the screen showed as many
  frames is unverified (“presented frames” in the method entry below).
- **C-10 holds to the screen:** 20 ms on, 16 ms off. **The lasso marks hold:** 43 ms (p95 51); the in-page figure is
  about 20 ms low.
- **C-08 was met in the page,** at a rAF before the last raster; its last present is not included (C-08 entry below).

The figures after slice 4b-1, measured to the screen in its closing sitting, are in the entry above this one.

### Fading: F1's slow switches, and F4 instead (slice 4p; slice 4b-1)

**Slice 4p's F1** (one veil in the canvas layer, the lit cards lifted by a stylesheet rule) switched in 15–33 ms in the
page, except at 30 % with frames expanded on “Performance test”, where whole runs took 200–600 ms per switch (bimodal).
4p's hypothesis was a full GPU raster of the canvas's big layer.

**Slice 4b-1's step 0 traced it** (`docs/perf/04b1-step0-switch-trace.md`):
- **The lift rule is the cost,** not the veil. Changing the z-index of about half the cards changes the big layer's
  paint order, and every visible tile is rastered again: about 540 ms for the rule alone, 13 ms for the veil alone.
- **It happens on every switch in this view,** not on some. The bimodal mode was the in-page timer: the raster fell
  either before the timer stopped (slow) or in the untimed wait after it (fast).
- **To the screen:** the large lens 436 ms on, Focus 285 ms on; F4 (the veil with holes on a layer of its own) 86 and
  44 ms.

**Slice 4b-1 builds on F4** (Łukasz, 15 October 2026; F1 and its lift rule removed in step 3). Its open point:
- **Pan with Focus on at 30 %, frames expanded,** smoked at 20–32 presented fps against 46.5 with Focus off (step 3).
- **Step 3's diagnosis:** the veil's own layer (2,195 Mpx) and a layer of 22–31 Mpx under the lit lines.
- **Trial candidates,** if the closing sitting confirms the miss: T1 (a smaller veil), T2 (the lit lines inside the
  veil's SVG), T3 (the lit lines and rows in the overlay's own layer) (`docs/prd/slice-04b1-acceptance.md`).

**The closing sitting** (slice 4b-1, 17 October 2026):
- **Switching meets the bar:** 11–88 ms to the screen; the large set at 30 % expanded has p95 126 ms.
- **Pan and zoom with Focus on at 30 % do not:** −40 % presented frames with frames expanded, −22 % collapsed. The page
  keeps its pace (rAF −1 to −8 %), but the presents stall up to 0.77 s about 20 times per 10 s pan: compositing and GPU
  raster. At 100 %, Focus on is faster than off.
- **Partly met** (Łukasz, 17 October 2026). **T1 applied in slice 4b-1:** the veil reaches one pane at the minimum zoom
  beyond the content instead of 20,000 px. Its layer fell from 2,195 to 543 Mpx (LayerTree, no timing), and a test
  checks that its edge never shows while any of the content is in view (S4B1-07).
- **Later: T2 and T3 in slice 4b-2,** designed together with its dashed trace lines; 4b-2's sitting measures pan with
  Focus on.
- **Slice 4b-2:** T3 applied (the veil paints into the overlay's layer; Focus adds one drawing layer instead of two), T2
  dropped. **A caveat on the 30 % figures above,** found in 4b-2's step 8: S4P-fading measured its traced pan with fading
  on right after the untraced one, without opening the view again. The spike's 10 s driver ends on a zoom-in segment
  (30 % becomes about 37 %), so that pan ran from 37 % to above 40 %, where cards draw their rows, while the pan with
  fading off started at 30 %. Part of the −22 to −40 % is likely that, not Focus. 4b-2's S4B2-11 opens the view again
  before every pan; its sitting gives the figures.
- **Closed in slice 4b-2's sitting** (20 October 2026): with T3 and every pan from a freshly opened view, Focus on is
  within −1.4 to +2.3 % of off at 30 % and 100 %, frames expanded and collapsed (S4B2-11). How much of 4b-1's −40 % was
  the drift and how much T3 removed was left unmeasured (Łukasz).

### Focus's lit lines stayed in place after a drag (slice 4b-1; fixed in slice 4b-2)

With Focus on, the lit relationship, mapping and bundle lines drawn again above the veil were memoised on an empty
signature: after a card was dragged they kept their old place while the holes followed. Found in the browser in slice
4b-2's step 6 and fixed there (`LitLines` carries the line layer's signatures); S4B2-07 checks that every lit line lies
where the line layer draws it after a drag.

### A relationship line's end stayed behind a card that changed height (fixed on fix/relationship-ends)

Found by Łukasz (7 November 2026): deleting an entity's attributes one by one made its card shorter, but the end of a
relationship line on its bottom edge stayed where it was until a click on the canvas redrew the line. Between cards one
above the other (`relGeom`, `geometry.ts`) a line ends on the upper card's bottom edge, so it depends on the card's
height; `RelPath` and `SourcePath` (`LineLayer.tsx`) are memoised on a signature (`placedSig`) that held the card's
position, width, collapse and row filter but not its height, so a change of the height alone (an attribute deleted,
added or pasted, an undo or a redo of one, a row a filter starts or stops showing, such as a column mapped under
"Mapped") kept the old drawing, in the line layer and in Focus's lit lines alike; the click changed the line's
selection class, which redrew it. A line's offset was missing too: deleting one of two parallel relationships left the
other beside an empty middle. The signature now holds the card's rectangle as `relGeom` reads it (`cardRect`) and the
line's offset. Self loops, dimensional relationships and source relationships share the same signature; mapping,
module and bundle lines were not affected (their signatures are their computed paths). Checked by
`e2e/slice-01a/relationship-ends.spec.ts`.

### C-08: what the first render waits for (slice 4p)

C-08 is met untraced (1,432 ms). The traced diagnosis (five loads, `scripts/c08-waiting.ts`) splits the first render:
- **the first byte:** about 230–300 ms, the server rendering the page with the local adapter;
- **the main thread's own work:** about 550 ms (script about 340, style and layout about 145, paint and layerize about
  30);
- **after the document**, about 1.04 s to the stable frame:
  - the network about 30–130 ms, only Next.js prefetching the workspace and project links;
  - the GPU's raster about 130 ms;
  - **the main thread idle for about 0.7 s**, with nothing in the trace filling it. **Corrected in slice 4b-1:** an
    artefact (below).

- **A lead from the code** (15 October, no measurement): the idle time is nearly the same in every load (709–748 ms),
  which looks like a fixed wait, not work. There is no timer, debounce, animation or transition of about 300 ms or more
  on the path from the page's load to the canvas being ready:
  - the first view is set once without animation (`ModelCanvas`, `setViewport` with no `duration`), and `<ReactFlow>`
    gets no `fitView` or `onInit`;
  - the 250 ms durations belong to the Fit button, the go-to links and a frame's fit, all user actions;
  - the other timers (the moved row's 700 ms flash, toasts, the delete confirmation, the right-drag's click swallow, the
    local adapter's write retry) are not on the load path;
  - the fonts come from `next/font/google` with its default `display: swap`, and nothing waits for them (since the e2e
    reliability chore from `next/font/local`, with the same default);
  - the canvas is `visibility: hidden` only until React Flow's observer reports the pane's size.

  So the wait is most likely outside our code: how React hydrates the streamed page (the 246 KiB document carries the
  React payload inline; hydration may wait for the stream to end and then work in yielding slices) or when Chrome
  starts drawing frames for the page. Unconfirmed.
- **Correction (slice 4b-1, step 8): the 0.7 s idle was an artefact of the anchor.** `c08-waiting.ts` placed the
  page's time origin at the trace's last `navigationStart`, which lies about 1.0–1.2 s after the real origin. Since
  slice 4b-1 the page puts a mark (`im:stable`) in the frame where it is first complete, and the script anchors on it.
  Re-run on the five traced loads of step 2's smoke (`2026-10-15-18-05`, unprepared laptop, diagnosis only), the window
  from the document's end to the stable frame (984–1,028 ms) has **the main thread busy all of it** (idle about 1 ms):
  - React's scheduled work (`MessagePort::Accept`, its scheduler's tasks): about 560 ms;
  - frames (`BeginMainFrame`): about 145 ms;
  - incoming messages: about 165 ms;
  - deferred scripts: about 70 ms; parsing about 40 ms.

  So the first render waits for work, mostly React's, not for a fixed delay. The lead from the code above is moot.
  The four older trace folders have no mark and keep the shifted window.
- **Later:** if C-08 needs work (for example with the database's own latency), profile React's work in that window
  (hydration, the canvas's first renders). In the database slice (AD-31), add Server-Timing to the canvas page.

### How canvas figures are measured since slice 4b-1

Slice 4b-1, step 0 found that the in-page times missed the GPU's work. Since then (`e2e/measure/`,
`scripts/lib/to-screen.ts`; CLAUDE.md):
- **Interactions to the screen:** from the input to the first GPU present after the compositor activates the commit it
  caused, traced. The split is main thread, GPU raster and the rest.
- **From a settled screen:** a 1.2 s pause before each switch. A switch counts only if no raster is running at its start
  and the last raster ended at least 50 ms earlier or was presented. A switch that fails the check is reported, not
  counted.
- **Pan and zoom as presented frames:** the frames the GPU presented during the pan, traced. One untraced pan per case
  keeps the trace's own cost known, and rAF intervals stay as a breakdown.
- **C-08 to its last present:** the first present after the stable frame, anchored on the page's `im:stable` mark.
- **Medians with p95 and max,** and the number of switches that failed the settled check.

The entries above slice 4b-1 report in-page and rAF figures as they were measured.

### S1A-14 is only partly met, and measured on the dev server

On the “Performance test” workspace (`seed:large`), pan and zoom at the overview mostly reach the bar, but at 100% the
canvas runs at about 42–53 fps with 1–8 frames over 50 ms (bar: 50 fps, none over 50 ms), and the initial render takes
about 4–7 s (bar: 1.5 s). The numbers and what was tried are in
[slice-01a-acceptance.md](prd/slice-01a-acceptance.md#performance-s1a-14). All of it was measured under `next dev`,
because the local data adapter refuses a production build (AD-29); the spike shows that dev mode alone doubles the
initial render.

- **Recorded** as “partly met” for slice 1a, as Łukasz asked on 4 October 2026.
- **The database slice (last, AD-31):** measure S1A-14 again in a production build (`npm run build`, `npm start`) with the same method
  (`MEASURE=1`, headed Chrome, same laptop), and decide on the card design (fewer elements per row, or detail by zoom
  level between 40% and 100%) if 100% still misses the bar.
- **Slice 1b** adds two more that are only partly met on the development laptop (S1B-09, S1B-10): card resize (C-09)
  runs at 31–36 fps with an outline while dragging (bar: 45 fps), and the hover highlight (C-10) takes about 190 ms
  (bar: 100 ms). A veil over the lines and a block view while resizing were tried and did not help: every change
  repaints the canvas's one large GPU layer. Recorded as “partly met”, as Łukasz decided.
- **The database slice (last, AD-31):** measure S1A-14, C-09 and C-10 in a production build. (Slice 2p: the reference
  machine is the development laptop in the production measuring build; the HTML canvas line layer was tried and is no
  longer the next step, see below and AD-24.)
- **Slice 2a** adds a third (S2A-14): dragging a group of 31 cards at 50 % on “Performance test” runs at about 16–19 fps
  on the dev server and 25–30 fps in the measurement-only production build (bar: 45 fps). Recorded as “partly met”, as
  Łukasz decided on 6 October 2026; lines keep following the cards (no outlines while dragging). The production build
  confirms that the cost is painting, not JavaScript: a hover's React work takes 6.7 ms there, the frame after it 166 ms.
  A short performance slice comes between slices 2a and 2b. Measured on the development laptop (i7-8550U, Intel UHD 620),
  headed Chrome 154, 1536 × 864; details in [slice-02a-acceptance.md](prd/slice-02a-acceptance.md).

  Before the speed-up of step 3b:

  | Measurement | Bar | Dev server | Production |
  | --- | --- | --- | --- |
  | Group drag, 31 cards at 50 % | ≥ 45 fps | 10.5 fps | 14.2 fps |
  | Single-card drag, same card | – | 10.0 fps | 11.8 fps |
  | C-09 card resize, 200-row card at 50 % | ≥ 45 fps | 27.6 fps | 20.3 fps |
  | C-10 hover to the next frame, median of 40 | ≤ 100 ms | 199 ms | 166 ms |

  After it (no change of behaviour):

  | Measurement | Bar | Dev server | Production |
  | --- | --- | --- | --- |
  | Group drag, 31 cards at 50 % | ≥ 45 fps | 15.8, 18.8 fps | 28.9, 29.5, 28.9, 24.7 fps |
  | Single-card drag, same card | – | 25.2, 23.4 fps | 14.8, 9.3, 12.5, 19.5 fps; 21.5 on a fresh page |

  At step 5 (7 October, the laptop prepared): group drag 22.4 fps on the dev server, 24.5 fps in production.
- **Slice 2a, lasso marks (S2A-14)**, next to C-10: the selection marks after a lasso around the whole view at the
  overview appear after 139 ms in the production measurement build (280 ms on the dev server; bar: 100 ms). Recorded as
  “partly met”, as Łukasz decided on 7 October 2026. The lasso holds the 85 of 101 cards fully inside the view: the
  tallest stick out even at the 10 % minimum zoom (criterion change confirmed). S2A-14's pan and zoom, now judged
  against `main` in the same sitting, are met in the production build (accepted; the dev server misses for one cell per
  grid).
- **Diagnosis (slice 2a, production measurement build, slice-02a-acceptance.md):** the **line layer is the cost of the
  hover** (C-10: without it about 49 ms instead of about 150 ms, with the same 5 ms of React work); the **card rows are
  the cost of resize and drag** (with every card as a block the resize C-09 runs at 57–59 fps instead of 28–32 and a
  single-card drag doubles; without lines the drags and the resize barely change).
- **Slice 2p (canvas performance, 7–8 October 2026) was closed without changing the renderer.** Its baseline (production
  measuring build, `slice-02a` against itself, `npm run measure:canvas`): pan and zoom 53.5 / 44.7 fps, initial render
  (C-08) about 1.75 s, C-09 about 25 fps, C-10 about 170 ms, single-card drag about 13 fps, group drag about 28 fps,
  lasso marks about 140 ms. A trial line renderer on an HTML canvas (tag `perf/canvas-lines-trial`) met the hover
  (63 ms) and the lasso marks (29 ms; with no line layer at all 27–32 ms, so their cost is the SVG line layer, not
  `SelectionOverlay`), but pan and zoom fell to about 21 fps against about 55 (5 rounds), and batching the strokes and
  skipping lines outside the view (about 28 fps) did not change that. The profile: about 3 ms of script per frame; the
  cost is the GPU rasterising 340 antialiased, partly dashed curves on every frame (with strokes switched off 56 fps),
  where the SVG layer is rasterised once and moved by the compositor. Details in
  [slice-02p-acceptance.md](prd/slice-02p-acceptance.md); AD-24 keeps the SVG line layer.
- **Deferred to before the database slice (AD-31), all still “partly met”:** card resize (C-09), hover (C-10), the
  single-card and group drags, the lasso marks, and the initial render (C-08). What is known: the hover and the lasso
  marks are the SVG line layer repainting; resize and drags are the cards' row elements; the initial render was not
  diagnosed (slice 2p's step 4 was dropped). **Untested idea:** put the hover and selection overlays on their own
  compositing layer, so that their changes do not repaint the line layer (the hover and the lasso marks would then cost
  what the overlays themselves cost, under 35 ms for the marks). The card rows need a decision on the card's look
  (fewer elements per row, or detail by zoom between 40 % and 100 %), measured with `DIAG=blocks` as the upper limit.

### Chrome 155 changed the starting point (slice 4p)

Slice 4p's baseline (14 October 2026, Google Chrome 155.0.8059.40, `slice-04a` against itself) gives on the same laptop:
C-10 hover 117 ms (slice 2p, Chrome 154: about 170), lasso marks 22–25 ms (about 140), C-09 about 36 fps (about 25),
C-08 about 1.45 s (about 1.75), pan and zoom at the overview 59–60 fps (53.5). The application only grew since, so the
gain is very likely the browser, not proven. Earlier slices' figures in this file are kept as measured; from slice 4p
on, only figures from the same sitting are compared (A/B against the previous tag, or fading on against off in the same
run). Details in [slice-04p-acceptance.md](prd/slice-04p-acceptance.md).

### C-10 met; the other lines do not fade on a hover (slice 4p)

Since slice 4p the hover, the row and selection marks and the lasso are drawn in an overlay on its own compositing layer
(AD-24): C-10 is **met**, 19 ms against 120 ms on `slice-04a` (sitting `trials-2026-10-14-20-04`, three rounds; slice
1b's “partly met” at about 190 ms is closed). The lasso marks were already at about 28 ms with Chrome 155 and stay
there.

What remains: on a hover the hovered lines are drawn again, stronger, above the cards, but the **other lines keep their
colour**. The prototype fades them to 12 %. Slice 4p measured a veil above the lines and below the cards, shown only
while something is hovered (the hover line fade): C-10 **228 ms** with it in the canvas layer and **247 ms** on its own
layer, against 19–26 ms without it, on every branch.

- **Rejected** by Łukasz on 15 October 2026, with these figures (`docs/prd/slice-04p-acceptance.md`, tag
  `perf/4p-trial-a`).
- **Later:** only with a way to fade lines that changes neither the canvas layer nor the cards' layering; none is
  known.
- **Trace lines too** (slice 4b-2, answer B): a requirement card's dashed trace lines fade with the other lines on a
  selection (the line layer's `dimmed` class), not on a hover; the prototype fades them on both.

### Frame cost grows with the number of elements in the viewport (slice 3a)

On every pan and zoom frame Chrome repaints and re-layers the whole viewport of the canvas; Layerize is the main cost
(about 9–11 ms of a frame at 100 % in “Performance test”), and both follow the number of elements there. Slice 3a's notes
and label marks add about 700 elements (19,613 against 18,913 in the measurement build) and cost about 3–5 % of pan and
zoom at 100 % (balanced sitting `2026-10-11-16-56`: 48.6 against 51.0 fps, 10 long frames against 6). It is the same
mechanism as slice 2c's wider frame labels. Details in [slice-03a-acceptance.md](prd/slice-03a-acceptance.md#looking-for-the-cause-11-october-after-the-confirming-rounds).

- **The attribution rests on Chrome traces** (Layerize 10.4–10.6 against 9.2 ms; with notes and marks switched off
  9.3–9.6 ms, about −3 % frames instead of −6 %). One balanced sitting with both switched off (`2026-10-11-17-14`)
  contradicted it (−6.2 %, C-08 1549 ms).
- **Done in slice 3a (option b, Łukasz):** a label mark is one element (its tag a CSS mask) and a line tag two (circle
  and path, no group, no transform): 210 fewer elements in that view (21,012 → 20,802 on the dev server). **Fewer
  elements per note, partly done:** the note icon is a CSS mask, the spacer before the ✓ is a margin, a tether has no
  group: a note has 7–8 elements at 100 % instead of 11–12, 6 below 40 % instead of 10, a tether 2 instead of 3; 108
  fewer in that view (20,802 → 20,694; at 30 %: 6,005 → 5,897). The balanced sitting after it (`2026-10-11-18-41`)
  still had 100 % at −5.3 % (49.7 against 52.5 fps, 9 long frames against 4), accepted by Łukasz as within S3A-14's bar.
  Traces after it: Layerize per frame fell a little (branch 10.48 → 10.12 ms, gap to `slice-02c` +1.22 → +0.80 ms),
  about what the element count predicts but inside the run-to-run spread (0.4–0.7 ms); the remaining excess is about
  +0.8 ms Layerize, +0.1 ms layout, +0.15 ms script per frame. So the element-count attribution is consistent with the
  traces but not proven; the performance review starts from these traces (`.data/measure/diag-3a`, `diag-3a-after`).
- **Slice 4p measured option (c), the notes on a compositing layer of their own, and rejected it** (Łukasz's rule set
  before the trace; tag `perf/4p-trial-notes`): pan and zoom at 30 % without tracing 44.5 → 45.2 fps around `ent:23` and
  43.3 → 46.7 fps on the notes, both inside the spread; tile memory +20 to +35 MiB; and it makes the notes' container a
  stacking context, so notes pinned to a lit card could no longer be lifted above the fading veil
  (`docs/prd/slice-04p-acceptance.md`). What remains is fewer elements per note, if needed. **Since slice 4b-1, step 3
  (F4):** the veil cuts a hole for every note pinned to a lit card, so those notes stay lit without being lifted; this
  point no longer stands in option (c)'s way.
- **What has to happen later (performance review before the database slice, AD-31):** measure a separate compositing
  layer for the notes (option c: their paint and Layerize no longer part of the cards'; it touches AD-24's rules on
  layers and may cost GPU memory or raster time) and, if still needed, fewer elements per note beyond slice 3a's (body,
  footer and resize edge remain), together with the “partly met” items above (C-09, C-10, dragging, lasso marks).

### Live canvases without the view-state bar (slice 3b)

**Closed in slice 6a** ([PRD](prd/slice-06a-view-state-bar.md), [acceptance](prd/slice-06a-acceptance.md)): the view-state bar starts with “Live: {name}” on a live canvas (no ×), and the
Labeled filter is neither counted as filtered nor reset by “Show all” (S6A-04, S6A-03). The text below is kept as it was
written.

The prototype shows a live canvas's “Live: {name}” as the first chip of the view-state bar (not removable, not part of
“Show all”), and a live canvas's Labeled row filter is not counted as “filtered” there and is left by “Show all”. The
application has no view-state bar yet (D-39), so neither exists; a live canvas shows its tag icon on the tab and the
tile and its box in the overview.

- **Accepted** by Łukasz after slice 3b's step 3.
- **Later:** with the view-state bar (slice 6, D-39): the “Live: {name}” chip, and the Labeled filter neither counted as
  “filtered” nor reset by “Show all”.

### Focus without the view-state bar (slice 4b-1)

**Closed in slice 6a** ([PRD](prd/slice-06a-view-state-bar.md), [acceptance](prd/slice-06a-acceptance.md)): “Show all” turns Focus off, and the “Focus” chip moved from the status bar to the
view-state bar (S6A-03, S6A-07). The text below is kept as it was written.

PRD item 22 turns Focus off with “Show everything” (the view reset). In the prototype that is the view-state bar's
“Show all” (D-39), and the application has no view-state bar yet. Focus turns off from its toolbar button, its chip,
the card and row menus, a canvas switch and a reload, but there is no view reset.

The “Focus” chip sits in the status bar for now (PRD item 20).

- **Accepted** by Łukasz after slice 4b-1, step 7, as a deliberate gap.
- **Later:** slice 6, with the view-state bar (D-39): “Show all” turns Focus off, and the “Focus” chip moves from the
  status bar to the view-state bar.

### Requirement cards are not on the canvas yet (slice 4a; slice 4b-1)

**Closed in slice 4b-2** ([PRD](prd/slice-04b2-requirement-cards.md)): requirement cards with dashed trace lines,
placed from the requirement's panel and the element panels, dragged from the left panel onto an element to link it,
lit or faded by Focus (D-32, D-34, D-41). The text below is kept as it was written.

Slice 4a brought requirements everywhere but the canvas. **Slice 4b-1** adds:
- markers on entity and table cards;
- coverage colours when a requirement is selected: rows and headers, and below 40 % a dot at the header's right end
  and on a collapsed block's rows (item 19, Łukasz's choice);
- Focus on a requirement (D-32).

Still missing: requirement cards, trace lines and dragging a requirement onto an element. The Requirements tab's “Only
on this canvas” shows none, and linking is done from the element panels.

- **Accepted** in slice 4a's PRD (section 6) and slice 4b-1's. **Later:** slice 4b-2 (requirement cards).

### Notes stay plain text (slice 4a)

Entity and attribute definitions and requirement descriptions are rich text since slice 4a; notes are not (D-42 not
complete): their text is drawn on the canvas, and the canvas work waits for the performance review.

- **Accepted** in slice 4a's PRD (section 6). **Later:** after the performance review.

### An Agreed requirement stays Agreed when edited (slice 4a)

Four-eyes makes setting Agreed an approval (AD-06), but changing an Agreed requirement's content does not send it back
to Draft (mappings go back to review, D-51).

- **Accepted** in slice 4a's PRD (item 13). **Later:** requirements step 2 (`ideas.md`).

### The requirement index is rebuilt on every write (slice 4a, step 3)

The requirement index (scope, coverage, children, and each element's direct and indirect requirements;
`src/domain/model/requirement-index.ts`) is built from scratch once per data version: once per page on the server for
the left panel, the project home and the status bar, and once in the browser for the panels whenever the requirements,
their links or the model change, which is after every write. On a synthetic model of 500 requirements, 5,000
attributes, 2,000 mappings and 3,000 links one build takes a median of 12.7 ms in the browser (measurement build, Chrome
155, the development laptop; three rounds of 30 builds: medians 12.6–12.8 ms, slowest 18.6–20.6 ms; slice 4p, S4P-11).

- **Fine for now, decided in slice 4p** (Łukasz's rule): an incremental rebuild only if the median is above 50 ms or the
  p95 above 100 ms. It is neither, so slice 4b keeps the full rebuild. The demo data builds in under 0.2 ms and
  “Performance test” in under 1.2 ms.
- **Measure it again** if a real workspace grows well beyond the synthetic model, or if 4b's lens reads it more often
  than once per data version.
- **With feeds** (slice 15d, Y7): the same model with 1,000 dimensional attributes, 1,500 dimensional mappings read as
  feeds and 300 more links builds in a median of 25.0–25.5 ms in Node on the laptop, against 24.8–27.3 ms without
  them in the same runs (−6 % to +2 %; the bar is +25 %; `scripts/bench-requirement-index.ts`). The browser's rule
  above stays; the browser was not measured with feeds.

## Screens compared with the prototype (slice 4a, step 5)

Found while fixing the workspace Overview's hard-coded “0 of 0 requirements covered” (slice 4a, step 5).

### The project home has no left panel or inspector

The prototype keeps the left panel (Model, Sources, Requirements) and the inspector on its project home. The
application's project home shows two empty side panels that say “Open a canvas to work with the model, sources and
requirements.” and “Open a canvas to see the details of what you select.” (`src/app/_components/app-shell.tsx`); the
panels exist only on canvas pages.

- **Accepted** by Łukasz in slice 4a, step 5. **Later:** not planned yet.
- **Slice 5a:** the empty panels follow the same layout as the canvas pages' (hidden, shown, widths, the toolbar's two
  buttons).

## Back and forward (slice 6b)

### Back onto a page restored from the browser's back-forward cache (slice 12a)

When the earlier page was opened by a full page load (a typed address, a bookmark, a reload), Back restores that whole
document from the browser's back-forward cache (Chrome's bfcache): no request reaches the server and no code of the page
runs (`history-nav.tsx`'s refresh hears traversals inside one document only). So Back onto a page of a project or a
canvas deleted since shows it as it was: the canvas page of a deleted project (slice 12a) or a deleted canvas (since
slice 6b). Any write there is refused as not found, and the view goes on the next action or reload, which goes through
`loadShell` (the workspace home with "That project no longer exists.", or the project's first canvas with "This canvas
is no longer in …"). Through the app's own links (tabs, the path's menus, tiles; the breadcrumbs until slice 49) the pages are one document and Back is
checked as D-38 says (S12A-12, S6B-06).

- **Accepted** by Łukasz in slice 12a, step 4. **Later:** `docs/ideas.md`, "Refresh a page restored from the back-forward
  cache".

### Back right after a save can lose Forward (slice 14b)

Back (the browser's, the button under the top bar or Alt+←) pressed in the short window after a save's answer reaches
the page and before the page it brings is applied keeps the person on the page Back went to, but drops the entry
Forward led to. The window is a fraction of a second (50 to 150 ms on the e2e dev server, longer on a canvas page), so a
person meets it only by pressing Back at once after a save, for example right after typing a name and pressing Tab or
Enter. Back while the save is still on its way, or after its page has been applied, keeps Forward; a link clicked right
after a save (the Home tab, the path's menus, another canvas tab, the project switcher) always lands where it leads,
with Back and Forward intact. Next.js applies a save's page with a push of the address the save started from; a
navigation discards a save whose answer has not arrived, but Back in the window comes too late for that.

- **Example:** the project home, the name changed and Tab pressed, Back at once: the workspace home, and Forward no
  longer leads back to the project home.
- **Found** in slice 14b (`S6B-06`, step 3; checked for links and Back, Łukasz's question after step 3). `S6B-06` waits
  for the delete's own page before Back. **No fix in this slice.**
- **Not the same as S0-06's regression in slice 14b**, which was the app's own navigation after an answer; the rule
  that came of it is in CLAUDE.md ("Saving in panels", slice 14b: the app never navigates after a save's answer).

### Browsers without the Navigation API

Back and Forward, Alt+←/→ and the selection places rest on the Navigation API (Baseline since January 2026: Chrome and
Edge 102, Firefox 147, Safari 26.2). Where it is missing, the two buttons are hidden and the app's Alt+←/→ is off; the
browser's own back and forward still walk the pages, and selections are not places.

- **Accepted** by Łukasz in slice 6b, step 1 (answer 2): no fallback.

### The mouse's back and forward buttons are tested by hand only

The browser handles them (the app adds nothing). Playwright cannot press them, so no spec covers them; the manual
acceptance does.

- **Accepted** by Łukasz in slice 6b, step 1 (answer 7).

### At most 50 entries per tab

The browser's history is the one history; Chromium keeps at most 50 entries per tab (the prototype kept 120 places).
Older entries drop off, and their places with them (pruned from `sessionStorage`).

- **Accepted** by Łukasz with slice 6b's step 1 (the PRD's item 8: no cap of the app's own).

### A reload starts without a selection

A reload keeps the page and its entry, but the canvas opens without a selection (as before slice 6b). The entry keeps
its place: Back and then Forward onto it select it again.

- **Decided** in slice 6b, step 1 (item 5).

## Side panels (slice 5a)

### A remembered canvas view and a different left panel

**Closed in slice 6a** ([PRD](prd/slice-06a-view-state-bar.md), [acceptance](prd/slice-06a-acceptance.md)): a view is saved with the canvas's left edge on the screen and corrected by the
difference on open, in the one `setViewport` call (D-54; S6A-11). Views saved before slice 6a open as stored. The text
below is kept as it was written.

Each canvas remembers its last view in the browser, in the canvas's own coordinates (`infomapper:view:<canvas id>`).
Hiding, showing or resizing the left panel moves the view so the model stays in place (PRD item 6), but a view saved
with the left panel at one width and opened with it at another is shifted on the screen by the difference (264 px for
a hidden panel).

- **Accepted** by Łukasz in slice 5a, step 1 (answer 5). **Later:** not planned.

### The canvas saved its view about 150 ms late (chore CI e2e; fixed in slice 16)

The canvas remembers its view in the browser (`infomapper:view:<canvas id>`, D-54) in `onMoveEnd`
(`src/canvas/ModelCanvas.tsx:464-468`), which stores `{ x, y, zoom, left }` and reads `left`, the canvas's left edge
on the screen, only when it runs. React Flow calls it from a timer, 150 ms after a viewport change because the canvas
has `panOnScroll` (`ModelCanvas.tsx:2334`; `createPanZoomEndHandler` in
`node_modules/@xyflow/system/dist/esm/index.mjs:2865-2889`), later when the page is busy. It calls it after the app's own
view changes too: the first view on open (`ModelCanvas.tsx:1728`), the view moved with the left panel (`shiftView`,
457) and the fit (451). A page that is being left still runs the timer until the next page replaces it.

- **The only case a person can meet:** the window crosses 1,000 px (where the panels start to slide over the canvas and
  its left edge becomes 0) within about 150 ms after a pan or an open, and the canvas is reopened before its next save.
  The saved `x` then belongs to the old left edge while `left` is the new one, so the next open is off by the left
  panel's width.
- **Found** by S5A-07 and S6A-11 on GitHub's runner (chore CI e2e): both changed the stored view or the window within
  those 150 ms, and the old page's late save came after it. The tests now wait for the canvas's own save first
  (`viewStored`, `e2e/slice-05a/helpers.ts`).
- **Fixed in slice 16** (item 6, D-71): one `storeView` in `ModelCanvas.tsx` stores the view and the left edge read at
  the same moment. The first view, `shiftView` (its left edge is the current one minus the shift, read in the panel's
  event before the new width reaches the layout) and the fit (its target) store at once. `onMoveEnd` stores the view
  shown now and nothing when it equals what the canvas stored last, so React Flow's late call after the canvas's own
  change is no new save. A changed view is stored on `pagehide` and when the canvas unmounts, and nothing is stored
  before the first view or once the canvas is gone. "Only after the person's own moves", told apart by React Flow's
  `null` event, was not used: the Hand tool, the zoom, the miniature and Zoom to frame move the view through the app
  too. `viewStored` stays in S5A-07 and S6A-11: a test that writes the key itself still waits for React Flow's late call
  first. Test: S16-09.

### The top bar on narrow windows

**Closed in slice 6a** ([PRD](prd/slice-06a-view-state-bar.md), [acceptance](prd/slice-06a-acceptance.md)): measured in slice 6a, the tools were cut off from about 1,700 px (not 1,100 px as
written below: the zoom group at 1,600 px, the working context, undo and zoom at 1,300 px). Now nothing is cut off from
800 to 2,560 px with both panels shown: the prototype's label steps at 2,100, 1,880 and 1,300 px, and a “More” menu for
Focus and the notation up to 1,200 px and the Entity, Frame, Note and Hand tools up to 1,100 px (S6A-10). The text below
is kept as it was written.

Below about 1,100 px the canvas page's top bar has more tools than room: the tools are cut off at their right end, the
details panel's button and the user indicator stay visible (slice 5a, step 2). The canvas still zooms with the wheel
and undoes with Ctrl+Z. Idea in `docs/ideas.md` (“A top bar that fits narrow windows”).

- **Found** in slice 5a, step 2; left for a later slice. **Later:** not planned yet.

### The working context's name at 1,201–1,250 px (slice 37)

**Closed in slice 38** ([PRD](prd/slice-38-design-system-layout.md), [acceptance](prd/slice-38-acceptance.md), step 3):
the canvas's controls left the top bar for the canvas toolbar, and the context's label keeps 40 px at least at every one
of S16-08's 13 widths from 800 to 2,560 px, inside its button, its name in the title. What follows is kept as it was
written.

With the working context on, from 1,201 to 1,250 px the top bar leaves the context's button about 30 px: its label
("Working on CR-23") is cut by the browser to the icon alone, and the context's name shows only in the button's tooltip
(its title). From 1,300 px up the label keeps at least 40 px. Before slice 37 the label kept 40 px by running out of its
button; slice 37 keeps it inside (step 4) and S16-08 checks that (step 8, Łukasz's choice).

- **Found** in slice 37, step 8 (the full run's S16-08). **Later:** slice 38 gives the label at least 40 px again at
  every width, once the canvas's controls leave the top bar.

### The status bar has no “Open notes on canvas {n}”

**Closed in slice 6a** ([PRD](prd/slice-06a-view-state-bar.md), [acceptance](prd/slice-06a-acceptance.md)): the status bar follows Requirements with “Open notes on canvas {n}”, counting open
notes only, as the prototype (S6A-07). The text below is kept as it was written.

The prototype's status bar (`renderStatus`) ends with “Open notes on canvas {n}” after Requirements; the application's
stops at Requirements and the working context (`src/app/_panels/status-bar.tsx`).

- **Accepted** by Łukasz in slice 4a, step 5. **Later:** slice 6, with the view-state bar (D-39).

## Text contrast (slice 4b-1, step 6)

### Grey text and two tags are below WCAG AA on a plain card

**Mostly closed in slice 37** (D-89, [acceptance](prd/slice-37-acceptance.md)): `--im-ink-3` is #667383, 4.8:1 on white
(dark #8a96a6, 5.1:1 on `im-surface`), and the PII tag (`--im-warn` #b33c0b on `--im-warn-soft`) 5.0:1. **Still open:**
the BK tag, `--im-physical` on `--im-physical-soft`, 4.07:1 (an idea in `docs/ideas.md`, with the physical colours). The
text below is kept as it was written.

Found while checking the text under slice 4b-1's coverage colours (step 6). On a plain white card, three texts are
below WCAG AA's 4.5:1 for normal text, with or without any tint:

| Text | Colours | Contrast |
| --- | --- | --- |
| Grey text: data types, counts, key letters, a card's “in {concept}” (`--im-ink-3`) | `#7c8998` on `#ffffff` | 3.6:1 (dark mode 4.1:1) |
| The PII tag | `--im-warn` on `--im-warn-soft` | 4.4:1 |
| The BK tag | `--im-physical` on `--im-physical-soft` | 4.1:1 |

The prototype's palette has the same values. This comes from the palette and does not depend on the coverage tints:
those keep every text that reaches 4.5:1 on a plain card at 4.5:1 under them (step 6's follow-up).

- **Accepted** by Łukasz after slice 4b-1, step 6. **Later:** a candidate for the ergonomics slice (`docs/ideas.md`).

## Undo history (slice 1b)

### The undo history lives in server memory

**Postgres: closed in slice 30** (`undo_step`, written in each write's transaction; it survives a restart, a new
deployment and several instances). **The local adapter keeps it in memory** (slice 30, Q4 (a)), as the text below says.

Each person's undo history in a workspace (the last 50 steps, slice 1b PRD item 12) is kept in the
memory of the server process, as the PRD asks for now. It is lost when the server restarts (and, in development, when
the demo data is replaced: steps whose change group is no longer in the change log are left out).

- **Accepted** for the local adapter: one development server, one user at a time in practice.
- **Slice 12a:** the history is one per person and workspace, used from every page since slice 12a (the canvases and
  both home pages, D-65). The largest step it can lose is a project's delete: after a restart a deleted project cannot
  be brought back from the app; its rows stay soft-deleted in the data file.
- **The database slice (last, AD-31):** decide whether the history must survive a restart (and several server instances). If it must,
  keep it in the database next to `change_event`.
- **Slice 7c (F6):** a step recorded before the local data file's upgrade to format 8 that touched a source column
  carries the column's old business key and personal data flags in its images, so undoing or redoing it is refused
  ("changed afterwards"); nothing wrong is written. A server restart empties the history anyway.
- **Slice 7c (who signs the upgrade):** the rows and change events slice 7c's upgrade wrote are signed by the
  workspace's creator; a future "last changed by" must recognise them as the upgrade's. The data model slice decides on a
  system author for upgrades (e.g. "InfoMapper upgrade").
- **Slice 7c (Escape in dialogs):** the canvas listens for Escape and its one-letter shortcuts (F, M, E, H, A, N, V) on
  the whole window. In the dialogs "Delete {entity} from the model?", "Delete the concept {name}?", "New source table" and "Import
  sources into {system}", Escape closes the dialog and also clears the canvas selection, which closes the panel behind it, and a letter
  pressed outside a text field acts on the canvas. The Classifications dialog (slice 7c) keeps both to itself; the
  others are left as they are (Łukasz, step 4).
- **Slice 7c (canvas commits on a panel-only write):** setting or clearing a classification, or saving a note, commits
  the canvas three times, as every write does (the page's refreshed data reaches `ModelCanvas`), although only a
  Business key toggle changes what it draws (the BK badge). Measured equal to slice 7b's flag toggle (3 and 3,
  `S7C-14-commits.spec.ts`, answer F4). `docs/ideas.md`: "A panel-only write that does not redraw the canvas".
- **Slice 7c (live columns only):** the upgrade moved hand-typed comments into notes on live columns only. A deleted
  column brought back by undo keeps a hand-typed comment, shown as "From the source:".

### A project's delete: its undo is all or nothing (slice 12a)

Deleting a project is one undo step (D-65). Its undo brings back the project, its links, its pins and its own
canvases with their cards, frames and notes, or nothing: it is refused as a whole, with "This can't be undone because it
was changed afterwards.", when anything it would bring back depends on something deleted since. That is not only a
pinned label or a shared canvas deleted afterwards: deleting **any element shown on one of its own canvases** (an
entity, a source table, a requirement, a concept or a source system of a frame) makes the undo refuse, because the
deleted canvases' cards still point at it (a delete takes live cards only). A canvas's delete has worked so since slice
2a. As every refused step, the step leaves the history, and the next Ctrl+Z goes further back. The rows stay
soft-deleted in the data; there is no list of deleted projects to restore yet (`docs/ideas.md`).

- **Accepted** by Łukasz in slice 12a, step 1 (F6).

## Dependencies (slice 2a, step 0)

### `npm audit`: 11 high, all from one advisory without a fix

On 6 October 2026 `npm audit` reports 11 high-severity findings. All come from one advisory,
[GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) (published 18 September 2026): `braces`
up to 3.0.3 can exhaust the stack on deeply nested brace patterns and crash the Node.js process. 3.0.3 is the newest
`braces`, so there is no patched version yet. The other ten are the packages that reach it through `micromatch` and
`fast-glob`:

| Package (we depend on it directly) | Path to `braces` | npm's suggested “fix” |
| --- | --- | --- |
| `eslint-plugin-boundaries` 7.2.0 (dev) | `micromatch` → `braces`; `@boundaries/elements` | downgrade to 1.1.1 (breaking) |
| `eslint-config-next` 16.3.8 (dev) | `@next/eslint-plugin-next` → `fast-glob` → `micromatch` | downgrade to 14.2.35 (breaking) |
| `shadcn` 4.21.1 (dev) | `@shadcn/registry`, `ts-morph`, `fast-glob` → `micromatch` | downgrade to 1.0.0 (breaking) |

`npm audit fix` without `--force` resolves none of them (it only moves `shadcn` to 4.21.3), so nothing was changed.

- **Risk: low for us.** All three are development tools (lint and the shadcn CLI) and are not part of the application
  the server runs. They match glob patterns from this repository's own configuration, not input from users, so an
  attacker would need to change the repository to trigger it, and the worst outcome is a crashed lint run.
- **Accepted** until `braces` (or `micromatch`) publishes a fix; then update within the current majors and run
  `npm audit` again. Do not take the suggested downgrades: they would break lint (the layer rules) and the shadcn CLI.

### `npm audit`: 1 critical in `handlebars`, fixed release too new (slice 2c, step 0)

On 9 October 2026 `npm install` reports a new critical finding: `handlebars` up to 4.7.9 has three advisories
([GHSA-8r5x-fm3f-whwj](https://github.com/advisories/GHSA-8r5x-fm3f-whwj) and
[GHSA-p8wg-vrv2-v86f](https://github.com/advisories/GHSA-p8wg-vrv2-v86f), critical;
[GHSA-xw65-4hp5-5hc7](https://github.com/advisories/GHSA-xw65-4hp5-5hc7), moderate), JavaScript injection when
templates are compiled. Its only path is `eslint-plugin-boundaries` 7.2.0 (dev, the newest) → `@boundaries/elements`
3.1.1, which pins `handlebars` to exactly 4.7.9. npm's suggested “fix” is a downgrade of the plugin to 5.4.0 (breaking).
`handlebars` 4.7.10, published 5 October 2026, is outside the advisories' range.

- **Risk: low for us.** Only lint uses it, to fill in templates from this repository's own `eslint.config.mjs`; no user
  input reaches it, and it is not part of the application the server runs.
- **Condition (Łukasz, 9 October; still open at the end of slice 2c, 10 October):** add
  `"overrides": { "handlebars": "4.7.10" }` (or newer) to `package.json` once 4.7.10 is at least 14 days old (from 19
  October 2026), or earlier if `eslint-plugin-boundaries` ships a release that fixes it; then `npm install`, lint
  (including a deliberately broken layer rule to confirm the layer rules still catch it), typecheck, unit tests, and
  `npm audit` again (expected: only the 11 from `braces`). Do not take the suggested downgrade.
- **Decision (Łukasz, 13 October, slice 3b):** the plugin still has no fix (7.2.0; `@boundaries/elements` 3.1.1 still
  pins 4.7.9). The override comes as a separate small pull request after slice 3b's merge, from 19 October 2026.
- **Resolved on 22 October 2026 (Łukasz, after slice 6b): override added.** `package.json`'s `overrides` has
  `"handlebars": "4.7.10"` (a plain top-level entry, 17 days old); `npm ls handlebars` shows 4.7.10 on both paths
  (`eslint-plugin-boundaries` 7.2.0 and `@boundaries/elements` 3.1.1). The lock file changed only `handlebars`. Checks:
  a deliberately broken layer rule (`domain` → `app` and `canvas`, `ui` → `canvas`) still fails lint with the plugin's
  filled-in messages; lint, typecheck and unit tests (80 files, 1,045 tests) pass; `npm audit` no longer lists
  `handlebars`.
  - **Exposure was development and lint only.** `handlebars` is reached only from `eslint.config.mjs`; no file in
    `src/`, `scripts/`, `tests/` or `e2e/` imports it, `eslint-plugin-boundaries` or `@boundaries/elements`. A fresh
    `npm run build` on 22 October: no file under `.next/server` or `.next/static` (including the `*.nft.json` traces of
    what a deployment ships) mentions `handlebars`.
  - **Next (from 4 November 2026):** `eslint-plugin-boundaries` 7.2.1 and `@boundaries/elements` 3.1.2 (both
    21 October) pin `handlebars` 4.7.10, the upstream fix within the current major. Once they are 14 days old, update the
    plugin to `^7.2.1`, remove the `handlebars` override and repeat the checks above.

### `npm audit`: three further findings on 22 October 2026, one of them in `next` (resolved 7 November 2026)

On 22 October 2026 `npm audit` reports 15 findings (1 moderate, 10 high, 4 critical): the `braces` and `handlebars`
ones above, and three new ones. Recorded here only; nothing changed. After the `handlebars` override the same day:
14 (1 moderate, 12 high, 1 critical; the plugin's two entries now count as high through `braces`).

| Package | Advisories | Path | Exposure | Fixed in (published) |
| --- | --- | --- | --- | --- |
| `next` 16.3.8 (**production**) | [GHSA-2464-fhr4-w9xw](https://github.com/advisories/GHSA-2464-fhr4-w9xw) (critical, RCE in the image optimizer with SVG files), [GHSA-673q-mjm6-r5xr](https://github.com/advisories/GHSA-673q-mjm6-r5xr) (critical, RCE in `use cache` functions), [GHSA-p3m5-59mp-jv5r](https://github.com/advisories/GHSA-p3m5-59mp-jv5r) (DoS through server actions) | direct | the application server; `npm audit --omit=dev` reports this one only. The app uses neither `next/image` nor `use cache`, but it does use server actions, and nothing is deployed yet | 16.4.1 (14 October), 16.4.2 (15 October); no 16.3.x backport |
| `vite` 8.3.2 (dev) | six advisories in Vite's dev server and `launch-editor` | `vitest` 5.0.3 | unit tests only; Vitest runs no dev server here | 8.3.3 (6 October) |
| `ip-address` 10.7.3 (dev) | [GHSA-rxp7-6hxx-x8q5](https://github.com/advisories/GHSA-rxp7-6hxx-x8q5) (moderate, DoS) | `shadcn` → `socks`, `@modelcontextprotocol/sdk` | the shadcn CLI only | 10.7.4 (11 October) |

- **Not `npm audit fix`.** Without `--force` it would take the newest releases in range, several younger than 14 days
  (`vite` 8.3.5, `eslint-plugin-boundaries` 7.2.1, `shadcn` 4.22.1, all 21 October). `vite` 8.3.3 is old enough but
  only reachable through `vitest`, so taking it would need another override; `ip-address` 10.7.4 is 14 days old on
  25 October. Both are development-only; update them with the next dependency pull request.
- `next` 16.4.x is a minor update outside `package.json`'s exact `16.3.8` and younger than 14 days (16.4.1: from
  28 October; 16.4.2: from 29 October). Planned as its own pull request from 29 October with a full e2e run, not inside
  a slice. Because the advisory is critical and in the production dependency, an earlier exception is Łukasz's call.
- **Resolved on 7 November 2026 (fix/next-16.4, its own pull request).** All three are updated to releases at least
  14 days old, without `--force` and without a new override:
  - `next` and `eslint-config-next` 16.3.8 → **16.4.3** (exact; 23 October, 15 days). 16.4.4 (2 November) and 16.4.5
    (3 November) are too young. Next's bundled docs between 16.3.8 and 16.4.3 change nothing the app uses: `proxy.md`,
    the route handler pages and `proxyClientMaxBodySize` are unchanged (the option is still in the config schema);
    server actions only reword the client's one-at-a-time dispatch; `next/font/local` adds an optional
    `font-family` declaration; `distDir` now refuses a folder outside the project (ours, `.next-e2e`,
    `.next-e2e-restart`, `.next-demo` and `.next-measure`, are inside it). No code changed.
  - `vite` 8.3.2 → **8.3.5** (21 October) and `ip-address` 10.7.3 → **10.7.4** (11 October), in the lock file only:
    both fit their parents' ranges (`vitest` 5.0.3: `^8.0.0`; `socks`: `^10.1.1`). Vite's new dependencies were held to
    releases old enough as well: `rolldown` 1.2.15 (21 October), `@oxc-project/types` 0.155.0 (19 October), `postcss`
    8.5.31 (18 October). (`npm update --before` failed on npm 10.9.3 with an internal error around the Tiptap
    override, so each package was installed at its version and removed again from `package.json`.)
  - **`zod` 4.6.5 → 4.6.7** (in the same pull request, Łukasz's call): after the `next` update `npm audit --omit=dev`
    reported one finding, new since 22 October: `zod` < 4.6.6
    ([GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), high, memory exhaustion while validating
    oversized constrained collections), a direct production dependency (Zod validates every server action's input).
    4.6.7 (12 October, 26 days) is now exact in `package.json` (it was `^4.6.5`); the lock file changes `zod` only, and
    the other packages' `zod` 4.x copies dedupe to it. 4.6.7 differs from 4.6.6 only in its version number
    (`npm diff`); 4.6.6 has the advisory's fix (array, set and map size bounds are checked before the elements are
    parsed: an oversized array is refused on its size alone; our `.max()` and `.min()` arrays in the canvas, import,
    mapping and InfoCube commands refuse the same input as before) and a type fix for `z.record`, which the app does not
    use. No code changed.
  - Checks: lint, typecheck, unit tests (143 files, 1,792 tests), `npm run build`, and one full e2e run (see the pull
    request).
  - **`npm audit --omit=dev` after it: `found 0 vulnerabilities`.**
  - The full `npm audit` reports 19 findings (1 low, 12 moderate, 6 high), all development-only, none of them `next`,
    `vite` or `ip-address`: `body-parser`, `qs`, `undici`, `systeminformation`, `fast-uri`, `minimatch` (through
    `typescript-eslint` and `ts-morph`), `deepmerge`, and `zod` through `shadcn`'s own `zod` 3.25.76 (the shadcn CLI
    only). The `braces` and `handlebars` findings above are no longer reported. Not changed here.

### `npm` override: `fast-equals` 5.4.3 under `@tiptap/react` (slice 4a, step 2)

`@tiptap/react` 3.31.3 asks for `fast-equals` `^5.3.3`, which resolved to 5.4.4, published 8 October 2026, younger than
the 14 days the dependency rule asks for. `package.json` has `"overrides": { "@tiptap/react": { "fast-equals": "5.4.3" } }`
(20 September 2026), for Tiptap only.

- **Risk: none known.** 5.4.3 and 5.4.4 are patch releases of a small comparison library; `npm audit` reports nothing
  for either.
- **Review on 22 October 2026** (5.4.4 is then 14 days old), together with the `handlebars` pull request: remove the
  override, `npm install`, check that `fast-equals` resolves to a release at least 14 days old, then lint, typecheck,
  unit tests and the editor's end-to-end tests.
- **Reviewed on 22 October 2026: kept.** Without the override `^5.3.3` would now resolve to 5.4.5 (14 October 2026),
  8 days old, so removing it would break the 14-day rule again. `fast-equals` stays at 5.4.3. **Review again from
  28 October 2026** (5.4.5 is then 14 days old), with the `next` pull request, using the same steps.

## Found on GitHub's Linux runners (chore CI e2e, 6 November 2026)

Both found by the first full run in GitHub Actions; both pass on Windows. On Łukasz's decision the failing assertion is
a test of its own, marked as an expected failure (`test.fail`) where the limitation applies; both are fixed in the slice
"InfoMapper's canvas and menus" (`docs/ideas.md`).

### A right-button pan opened the toolbox on Linux and macOS (chore CI e2e; fixed in slice 16)

On Linux and macOS the `contextmenu` event comes on the right button's press, before any move, so a right-button pan
opens the toolbox. The canvas opens the toolbox in `onContextMenu` (`src/canvas/CanvasModes.tsx:198`) unless the mouse
has moved more than `CLICK_SLOP` since the right button went down (`rightDown`, `onPointerDownCapture`, line 150);
Windows fires `contextmenu` when the button comes up, after the drag, so there the check works. Middle-button and
Space + drag pans are not affected. Seen on Linux (GitHub's runner); macOS fires `contextmenu` the same way but has not
been run. Test: "S2B-06: inside a frame, a right drag pans; nothing moves, no toolbox"
(`e2e/slice-02b/S2B-06.spec.ts`), an expected failure on every platform but Windows.

- **Fixed in slice 16** (item 4, D-71): a `contextmenu` that comes while the right button is still down waits for the
  release (`rightPending` in `CanvasModes.tsx`); a window `pointerup` of the right button then opens the toolbox if the
  mouse moved no more than `CLICK_SLOP`. Windows fires `contextmenu` after the release and keeps today's path; the
  keyboard's menu key and a touch long-press have no right press and open it at once. S2B-06's right drag lost its
  `test.fail`. Test: S16-07.

### Firefox opens its own menu on Shift+right-click (slice 16, item 7)

The app cancels the browser's context menu outside text fields, selects, the description editor, links and selected
text (`NoBrowserMenu`, `src/ui/browser-menu.ts`, D-71). Firefox shows its menu on Shift+right-click whatever a page does
(a user preference of Firefox's, `dom.event.contextmenu.enabled`, decides it); there is nothing for the app to do.

### The top bar overflowed by 1 px at 1,201 px on Linux (chore CI e2e; fixed in slice 16)

At 1,201 px, with the working context on and both panels shown, the top bar's content (`bar-top`) is 1 px wider than
the bar with Linux's text drawing, so the bar scrolls by 1 px. 1,201 px is the narrowest width of its step (Focus, Changes and
the notation still in the bar, the names' check boxes in "More", the working context's label cut at 90 px), and there
the three switchers already shrink to their 52 px minimum (`top-bar.tsx`): the bar's only slack. The same IBM Plex
files measure wider on the runner: the layer switch (`switch-layer`) 137 px against 136 on Windows, the notation switch
(`switch-notation`) 84 against 83, the user indicator (`indicator-user`) 79 against 77; 4 px together, against the 3 px
the workspace switcher still had above its minimum on Windows. Every other width passes. Test: "S6A-10: at 1,201 px the
top bar does not scroll" (`e2e/slice-06a/S6A-10.spec.ts`), an expected failure on Linux only.

- **Fixed in slice 16** (item 5): `bar-tools` may shrink with a tiny weight (`shrink-[0.001]`), so the switchers still
  shorten first; what is still missing then comes out of the working context's label, the only tool that shrinks (its
  caps stay as maximums, its minimum is 40 px). While a context is on, the button's title is "Working on {name}.
  Everything you create or change in the model gets this label." S6A-10 lost its `test.fail` and its 1,201 px skip.
  Test: S16-08.

### Rare page freeze in CI (e2e only; fix/e2e-freeze-stack)
Twice a test page stopped answering in GitHub's runners as InfoCatalog's item drawer opened (S41-05 in run 47695684224; S41-01 after a reload with item= in run 47707442713): no crash, no console or page errors. Not reproduced in about 15 loaded passes since. Cause unknown; not seen in use. The settle wait bounds such a test to about 10 s more, and in the InfoCatalog specs a pause trap attaches the page's stack, or 'no pause: script not running', if it recurs.
A third time in slice 54's first full run (run 48987082403, 12 December 2026, part 19): S39-05's catalog drawer for REQ-104 never filled its Context ("Customer & orders" not shown), the test timed out after 60 s, and the fixture annotated «page not answering: save check skipped after 10 s» and «no pause: script not running» (so no stack). It passed 3 of 3 alone (check 48988748253) and in the next full run (48989114144). Three occurrences so far, all as InfoCatalog's item drawer opens: S41-05, S41-01, S39-05. No fix in slice 54.
Again in slice 65's step 3b (full run 51403616744, 23 December 2026, part 20): S39-04's drawer for ERP's `employees` never filled its «Last import», the test timed out after 60 s with the same two annotations. It had passed in the full run before (51398759730) and passed 3 of 3 alone (check 51407431091).
Since chore/pause-trap-slice-48 (13 December 2026) the trap covers `e2e/slice-48` too, so the next occurrence there (the help's example window, «S48-03-figures … times out», below) leaves a frozen page's stack, popups included. This entry stays open until then.

### A part that hangs, and a runner that stops answering (chore/e2e-part-timeout)
In full run 50648067227 (20 December 2026), attempt 1, part 17 (`slice-25` and `slice-26`) was stopped by GitHub at the
job's 45 minutes. No step after its test step ran: no upload, no `part.json`, no log (404), so the spec it hung on is
not known. It passed on the re-run in 6 minutes. In 124 attempts no test was seen to hang on a runner that still
answered; the most likely cause is the runner itself (the VM or its agent), which nothing inside the job can catch.
**What the limits catch:** a test step that runs past 30 minutes (a part's or a check round's) is stopped; the steps
after it write `part.json` (`finished` false) and upload the part's folder, and the summary names the test that began and
never ended. The stopped part leaves no blob and no trace of that test (accepted: its name is enough to rerun it
alone). **What they do not catch:** a runner that stops answering; the summary then lists the part under "Parts that
left no blob" without a folder of its own, and the merged report's counts are without its tests. Proved with a
throwaway hanging spec and a 5-minute limit in run 50671803715 (part 27 stopped at 5 minutes, its folder uploaded, the test named).

### S7B-01's re-import toast, once in CI (e2e only; fix/settle-page-not-answering)
In full run 48887446838 (11 December 2026, part 6) S7B-01's re-import toast read «Imported into CRM: 7 missing from source,
2 to resolve» where the spec expects «…, 8 to resolve (2 high)». It passed 3 of 3 alone (check 48890033474) and in every
other full run. Cause not looked into: a one-off. If it recurs, it gets a `fix/` branch that finds its cause.

### S0-10's clean-up `ENOTEMPTY` (e2e only; fixed by fix/s0-10-cleanup-race)
Twice S0-10 passed all its steps and failed in its clean-up removing its restarted server's build folder: `ENOTEMPTY:
directory not empty, rmdir '.next-e2e-restart-2/dev'` (full run 47630625740, then slice 60's step 3 full run
49864500071, part 1; 3 of 3 alone in check 49867884752). The first time, fix/e2e-s0-10-remove-dist (PR #126) added
Node's retries (15 × 200 ms), which shortened the window but did not close it. **The cause:** on Linux `stopServer`
sends SIGTERM to the server's process group and returns; the clean-up then waited only until port 3201 stopped
answering (`waitUntil(false)`), but `next dev` closes its listener before its processes exit, and a process still
shutting down wrote into `.next-e2e-restart-2/dev` while `rmSync` walked it (`ENOTEMPTY` is a file created during the
removal). **The fix:** the clean-up and the restart now wait until every process `stopServer` stopped has exited
(`waitForExit`: `kill(-pgid, 0)` answering ESRCH on Linux, each killed pid on Windows; SIGKILL to a group still alive
after 60 s; a failure after 120 s), then remove the folders. Node's retries stay on Windows only, where a stopped
process's file handles are released some time after it exits (the reason S0-10 has two build folders).

## End-to-end tests (slice 1a, step 6)

### The full e2e run in GitHub Actions (chore CI e2e, 6 November 2026)

Since chore CI e2e the full run is the workflow "E2E" (`.github/workflows/e2e.yml`): the parts of `e2e/parts.ts` (eight since chore e2e eight parts, nine since chore ninth e2e part)
side by side on GitHub's Linux runners (4 cores, 16 GB), each with its own fresh dev server, no retries, in about 12
minutes instead of the laptop's 93 to 97 (CLAUDE.md, "Testing").

- **What it settles:** the load-driven slowdowns of local full runs (sign-in timeouts under memory pressure, the dev
  server's restart at its threshold, below): on the runner the heap limit is 8,039 MB and the restart threshold
  6,431 MB, and the parts' heaps peaked at 931 to 1,405 MB (at most 22 % of it), with at least 9 GB available.
- **What it leaves:** a run on Linux, not on the Windows laptop: two of the app's limitations show only there (above,
  "Found on GitHub's Linux runners"), and a platform difference may hide the other way; the local run stays the
  fallback when GitHub is down. Production-build e2e runs wait for the database slice (AD-31); one worker per part.
- **Time zone:** the e2e run has not been run in another time zone than Europe/Warsaw (the workflow sets `TZ`).
- **A slow package mirror** (Łukasz's answer 3 to step 3): in each of step 3's two full runs one part's job spent
  about 9.5 minutes in `npx playwright install --with-deps chromium`, downloading Chromium's font packages from
  Ubuntu's mirror at 39 kB/s (15 to 24 s on the other jobs). That makes a full run 18 to 21 minutes instead of about 12.
  **Later:** Playwright's own container image pinned to 1.63.0 (its dependencies preinstalled), validated with S6A-10's
  text drawing, as its fonts decide the bar's widths (above, "The top bar overflowed by 1 px at 1,201 px on Linux", fixed in slice 16).


### “The destination stream closed early” in the e2e server log

The e2e dev server sometimes prints `⨯ Error: The destination stream closed early.` (digest 2208966200). It was seen
three times in every full run until step 6; two causes were found and fixed: the proxy wrote preference cookies during
server actions, which made Next.js refresh the page after every action, and a navigation right after an action cut
that refresh off (after S0-05, S1A-12, S1A-13). What remains is about once in three full runs, after S0-11, which
clicks through the path's menus or the tabs quickly (the breadcrumbs until slice 49): a navigation that starts while the previous page is still streaming. No test
fails on it, and the browser behaves as it should.

- **Accepted:** it is the dev server noting that the browser left a page early.
- **Later:** look again if it shows up outside fast navigation, or in a production build.

**Counted again on 10 October 2026 (slice 3a, after step 1).** It is now far more frequent than once in three runs:
one full run on `main` at 717f42d printed it 9 times (108 passed), one on 1db6f1e (slice 3a, step 1) 11 times (108
passed); step 1 does not cause it. It is printed right after these specs finish (so at the end of that spec or the start
of the next): in both runs S0-11, S1B-03 (line 45), S1B-04, S2B-02, S2C-01 (both tests), S2C-04 (line 20) and S2C-07
(line 66); only on main S2A-03; only on 1db6f1e S2C-06, S2C-07 (line 51) and S2C-08 (line 52). No test fails because
of it.

- **Cause, inferred, not traced:** these specs write and then end or navigate at once, so the page is probably still
  loading its refresh after the write when the test closes it or leaves it.
- **What has to happen later (not in slice 3a):** make tests that write and then end or navigate wait until the page
  has finished its refresh, and check whether the message goes away.

### e2e dev servers run without Turbopack's file-system cache

Next.js 16.1+ keeps a cache of the dev compilation in the build folder. The e2e runs stop their dev servers by force,
and a server that reused such a folder answered 404 for whole routes now and then (S0-10, and once a whole run). E2e
servers (`NEXT_DIST_DIR` set) therefore run without that cache, `npm run e2e` starts from an empty `.next-e2e`, and
S0-10 removes `.next-e2e-restart` before and after use. A global setup warms the server up (signs in, opens the main
pages), so the first tests do not wait for compiles.

- **Accepted:** an e2e run compiles every page once (about a minute); `npm run dev` keeps its cache.
- **`npm run dev` can hit it too** (slice 4a): after a dev server on `.next` was stopped by force (a closed terminal, an
  ended session), the next one answered 404 for every project and canvas page while the workspace page worked; the data
  file was not the cause. Fix: stop the server, delete `.next/dev/cache/turbopack`, start it again (the first pages
  compile once more). Slice 7c's closing saw another symptom of it: the canvas page failed with "Cannot convert
  undefined or null to object" at `src/domain/commands/classification.ts` (`CLASSIFICATION_SCOPES` from `types.ts`
  still undefined), although `src/domain` has no import cycle and the same code and data opened the canvas on a server
  with a fresh build folder. The same fix applies.
- **Later:** if the e2e runs move to a production build once the local adapter is gone (the database slice, last, AD-31), this goes away.

### The e2e server's start may miss its 120 s when `next/font/google` does not answer (slice 12b)

In slice 12b's closing (1 November 2026), the first `npm run e2e` stopped after 123 s without running a test. The e2e
dev server's cold compile could not resolve the root layout's IBM Plex Sans from `next/font/google` ("Module not found:
Can't resolve '@vercel/turbopack-next/internal/font/google/font'", thousands of lines). The server did not answer
within the `webServer` timeout ("Timed out waiting 120000ms from config.webServer"). Google Fonts answered at once
afterwards, and the run started again from scratch passed its start. The log is in
`.data/s12b-close-e2e-start-failed.log`.

- **Accepted:** a moment without the font's download, not the app; a new run from scratch starts.
- **Resolved** (the e2e reliability chore, 1 November 2026): the error came from `next/font/google`'s Turbopack replacer
  reading a Google stylesheet whose font URLs it could not parse, and Turbopack kept the failed answer for the server's
  life (`docs/prd/chore-e2e-reliability-acceptance.md`, step 2). IBM Plex Sans and Mono are now IBM's own WOFF2 files in
  `src/app/fonts/ibm-plex/` through `next/font/local` (OFL 1.1, not subset); no build, start or e2e run fetches fonts.
  The six server starts of step 4's two full runs were all within the limit.

### A first visit carries about 192 KB more fonts since the e2e reliability chore

IBM's unmodified WOFF2 files cover every script the fonts have, so a first visit downloads 298 KB of fonts (5 files,
all preloaded) instead of the 106 KB of Google's Latin subsets (6 files) before. In the measurement build on the seed
(chore step 4) FCP and LCP did not change beyond the spread, warm loads transfer the same, and with `display: swap`
nothing waits for the fonts. A first visit's total bytes measured after the chore are about 192 KB higher than
earlier figures (S12B-10's first visits); timings compare as before. Subsetting would need another name for the font
(OFL Reserved Font Name "Plex"), so it is not done.

### S7A-04-route's development sign-in timed out once (a known flake)

In slice 7b's closing (run 5 of 26 October 2026), “P8 (route): a review that no longer matches the system writes
nothing and says so” (`e2e/slice-07a/S7A-04-route.spec.ts`) failed at its first line, the development sign-in: after
the click on Łukasz the top bar did not show within 15 s. That is before any slice code runs. It happened in 1 of 9
full runs logged since slice 7a's close, and the file passed 3 of 3 on its own. Recorded as a known flake (Łukasz, 26
October 2026); if it comes back, look at the sign-in redirect's timing under a long run. The cause is now known to be
memory, not the sign-in: see "Sign-in timeouts under memory pressure" below.

### Sign-in timeouts under memory pressure (the e2e reliability chore)

The development sign-in's occasional timeouts in full runs (S7A-04-route in slice 7b, two tests in slice 10a, S9-08 and
S10C-02 in slice 12a) go with the dev server's memory on this 8 GB laptop. In the chore's measured single run (step 2,
1 November 2026) both sign-in failures came at the sign-in's last step with the server's heap at 2.0 and 3.1 GB, while
Windows paged hard (15,000 to 22,000 pages read in per second, 74 to 151 MB available): a full collection of a large
heap that is mostly paged out stalls the whole server for seconds. Paging alone does not do it: tests with more paging
and a heap under 2 GB passed.

- **Since the chore:** the full run is three parts, each with its own server (`e2e/parts.ts`), and each part's heap
  peaked at 1.36 to 1.58 GB (42 to 48 % of the 3,255 MB threshold) in step 4's two runs. Neither run had a sign-in
  failure, though the laptop still paged (available memory down to 184 MB, up to 136,000 pages in per second).
- **Since slice 14b:** four parts (`slice-10a` starts the fourth); at its closing each part's heap peaked at 1.25 to
  1.42 GB (38 to 44 % of the threshold), no sign-in failure.
- **If it comes back:** keep the trace and the memory log (`E2E_MEMORY_LOG=1`) and read the heap at that moment; if the
  heap was well over 1.5 GB, move the cuts or add a part (`e2e/parts.ts`).

### A sign-in answered 500 with «Unexpected end of JSON input» (seen twice, slices 50 and 67)

A test failed at its development sign-in: the server answered 500 with «SyntaxError: Unexpected end of JSON input», a JSON file
read while it was cut off. The page then says «Something went wrong.», and the top bar never shows. Not memory: in slice 67
the runner had more than 11 GB free.

- **Seen:** S48-01 as Marek Lis on the laptop (slice 50, step 3); S58-02 in slice 67's first closing run
  ([51593536391](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/51593536391), part 26, its second test). Each file
  passed three rounds out of three alone, and slice 67's next full run was clean.
- **The cause is not proven.** Slice 50 took it for a read of the reseeded e2e file. That file is written to a temporary file and
  renamed, so a half-written one should never be read. In slice 67 the error had no frame of the app's code, and 1,420 of the
  request's 1,508 ms were Next.js's own; that points to a file of the development server's build, read while it was written.
- **If it comes back:** record which file was read before changing anything. Until then the single-file check tells it from a bug.

### The e2e dev server restarts itself at its memory threshold (slice 12a)

In slice 12a's closing full run (31 October 2026, 4,901 s), the e2e dev server printed "⚠ Server is approaching the
used memory threshold, restarting..." once, near the end of the run, while S12A-02 (`e2e/slice-12a/S12A-02.spec.ts`)
was running. The undo was stored and its toast shown, but the page after it was the app's error page ("Something went
wrong."), so the test failed. On its own it passed 3 of 3. Next.js's dev server restarts itself when its memory grows
past a threshold over a long run (Turbopack's compiled pages and caches); the test that runs at that moment fails, and
any test may be that one. The run's output and trace are in `.data/e2e-failures/12a-close-1/`.

- **Accepted:** a dev-server restart, not the app; the test passes on its own.
- **Second occurrence** (slice 12b's closing, 1 November 2026, 5,392 s):
  - the restart line came right before S11-06's "table and requirement cards" (`e2e/slice-11/S11-06.spec.ts`), which
    failed with `net::ERR_CONNECTION_REFUSED`;
  - S12A-04 (`e2e/slice-12a/S12A-04.spec.ts`) failed 12 tests later, on the server compiling again: a project's
    rename was not stored within 15 s;
  - both passed 3 of 3 on their own. Output and traces are in `.data/e2e-failures/12b-close-1/`.
- **Third occurrence** (the e2e reliability chore's measured run, step 2, 1 November 2026): at test 465 of 497, with
  the heap at 3,241 MB; the heap grows about 6 MB per test, steadily, and Next.js restarts its child at 80 % of a heap
  limit that is half the RAM (3,255 MB of 4,069 MB here). S11-06 failed on the restart.
- **Resolved** by the chore: `npm run e2e` runs in three parts (`e2e/parts.ts`), each with its own fresh server. In step
  4's two full runs (77 and 79 minutes, all passed) no part's server restarted, and the parts' heaps peaked at 1,361 to
  1,577 MB, at least 52 % below the threshold. A larger heap was ruled out: the laptop already pages at a 2 GB heap.
  Why the heap grows is not looked into (`docs/ideas.md`).

### The development server keeps every rendered request (looked into on 13 November 2026)

With a forced GC after each test, slices 20 to 26 retain 4 to 8 MB a test on the e2e dev server (a full run's heap
peaks also hold garbage not yet collected); the retained part is React's development-only async tracking in the RSC
server bundled with Next.js 16.4.3 (`pendingOperations` in `react-server-dom-turbopack-server.node.development.js`),
which keeps every rendered request with its debug info, not the app's code. Production builds don't have it, but a
long `npm run dev` session grows the same way, about 1 MB a page view, until Next.js restarts its server at its memory
threshold (`docs/ideas.md`, "Next.js upgrade").

### S4B2-06 flaked again after its fix (slice 10b)

In slice 10b's closing full run (30 October 2026), S4B2-06 (`e2e/slice-04b2/S4B2-06.spec.ts`) failed once more under
load. That was after `05d0a04`, slice 7b's fix for the race on REQ-101's card. It passed 3 of 3 on its own. The cause is
unknown, because the run's error text was lost (the output was filtered, and the reruns replaced `test-results/`). In
the next full run, keep the failing test's error output before rerunning it.

### S10C-13 failed once in slice 10c's first closing run

In the first closing full run of slice 10c (30 October 2026), S10C-13 (`e2e/slice-10c/S10C-13.spec.ts`) failed once:
after the page's refresh, Undo stayed disabled, though the type change was stored and the copy pasted as test data. On
its own it passed 3 of 3. Under load, with S10C-09 and S9-11 or with S0-10, it passed 18 repeats (`--repeat-each`, one
worker, traces on, about 15 minutes). The cause is unknown; the first run's trace was lost to the reruns, and the
repeats' traces are in `.data/s10c13-repro/` and `.data/s10c13-repro2/`. In the next full runs, keep its trace and error
output if it fails (copy `test-results/` and the log before any rerun).

### S11-10 and S7C-02 failed once in slice 11's closing run

In slice 11's closing full run (31 October 2026), two specs failed once before their own steps ran, and each passed 3
of 3 on its own:
- **S11-10** (`e2e/slice-11/S11-10.spec.ts`, two quick clicks on a check box): the canvas never became ready in
  `openCanvas` (`data-ready` stayed empty for 15 s).
- **S7C-02** (`e2e/slice-07c/S7C-02.spec.ts`; it starts no server of its own, only S0-10 does, corrected in the e2e
  reliability chore): the page drew nothing, and the top bar never showed.

The cause is unknown. Both error texts and traces are in `.data/e2e-11-close/` (git-ignored). From now on, keep a
failing run's trace and error output before any rerun (copy `test-results/` and the log).

### RP-07 failed once: a delete's answer cleared a newer selection (a bug, fixed on fix/selection-after-delete)

In slice 26's first closing full run (run 43481776730, 12 November 2026), `e2e/slice-15b/RP-07.spec.ts` timed out
waiting for Fact Sales' panel; it passed 3 of 3 on its own. **The cause was in the app, found through the test** (CLAUDE.md,
"A race in a test"). Every delete that cleared the selection did so when its answer arrived (`if (result.ok)
ui.select(null)`), whatever was selected by then. The test waits for the data file, which is written before the answer
reaches the page, and then clicks Fact Sales' name. In the trace the click selected Fact Sales about 60 ms before the
answer arrived, and the answer then cleared that selection. A person who clicks another card while a delete is on its
way loses their selection the same way. A probe that held the delete's answer (slice 13's `holdUntil`) reproduced it
every time.

**The fix:** a write's answer carries `deleted`, the ids of every row it soft-deleted, its cascades included
(`deletedIds`, `src/domain/changes.ts`; `runCommand`). The one rule is `selectionDeleted` (`src/canvas/selection.ts`),
applied by `ui.deselectDeleted` (`CanvasUiApi`, `CanvasProvider`) to the selection as it is when the answer arrives. It
clears the selection only if it points at a deleted row, and every site that cleared it after a delete calls it,
InfoCube's dimensional mapping delete included. RP-07's assertions are unchanged. The fix is checked by
`e2e/fixes/selection-after-delete.spec.ts` (a card clicked while the delete is held stays selected) and
`e2e/fixes/selection-after-entity-delete.spec.ts` (a selected attribute of an entity whose delete is held is cleared),
with the cascade cases in `src/canvas/selection.test.ts`.

### S15-24 failed once: a create's answer replaced a newer selection (a bug, fixed on fix/late-selection-after-create)

In slice 29's full run (run 44038848793), `e2e/slice-15d/S15-24.spec.ts` failed; it passed 3 of 3 on its own (run
44041007805). **The cause was in the app, found through the test** (CLAUDE.md, "A race in a test"), the twin of RP-07's
above: when InfoCube's "Add a logical attribute" answered, `ComesFrom` (`src/modules/infocube/app/feeds.tsx`) selected the
new mapping (`ui.select`), whatever was selected by then. The test waits for the data file, which is written before the
answer reaches the page, and then opens Dim Date; the answer then replaced that selection with the mapping's panel. A
person who clicks another card while the add is on its way loses their selection the same way. A spec that held the
answer (slice 13's `holdUntil`) and opened Fact Sales meanwhile showed the "Dimensional mapping" panel every time.

**The fix:** one rule beside `selectionDeleted`, `selectionAfterAnswer(current, sent, made)` (`src/canvas/selection.ts`,
with `sameSelection`): an answer selects what it made only if the selection is still the one the action was sent with,
compared by what it names, not by the object. It is applied by `ui.selectMade(sent, made)` (`CanvasUiApi`,
`CanvasProvider`) to the selection as it is when the answer arrives; the caller reads `sent` from `ui.selection` when it
sends the action. InfoCube reaches it through the canvas context, as it does `deselectDeleted` (AD-19, AD-33). S15-24's
assertions are unchanged. The fix is checked by `e2e/fixes/selection-after-create.spec.ts` (a card opened while the add
is held stays selected; with nothing clicked meanwhile the new mapping is selected) and the rule's cases in
`src/canvas/selection.test.ts`.

**Every answer that selects something, and where each stands:**

- **Fixed with the same call** (the selection is the answer's only effect on what is shown): InfoCube's "Add a logical
  attribute" (`feeds.tsx`); a column mapped from the attribute panel (`attribute-panel.tsx`, `addColumn`); the relate
  drag between two entities (`canvas-host.tsx`, `relate`); a column dropped on a row, the D-48 choice's "add to this
  mapping", and a column dropped on an entity's header (`map-column.tsx`: `createDirect`, `confirm`, `dropOnEntity`);
  InfoCube's row drops, a mapping and "Create attribute and its mapping" on a header (`canvas-ext.tsx`).
- **Fixed on fix/late-selection-remaining** (the answer also opens the details panel, focuses the new name or moves the
  view; these follow the selection: they happen only when `ui.selectMade` answers that it took, read with `sent` from
  `ui.selectionNow()`; the toast shows either way): "Relate to itself", "Paste attribute", "Add attribute" and "Add
  attribute below" in a card's menus (`canvas-host.tsx`: `relateToItself`, `pasteInto`, `addAttributeTo`); a new
  entity, fact or dimension from the canvas or its toolbox (`canvas-host.tsx`, `createEntityAt`, `sent` read after the
  concept picker) and from the left panel's concept and Cube tab (`left-panel.tsx`: `addEntity`, `createIn`); the entity
  panel's "Add attribute" (`entity-panel.tsx`); "New requirement" in the left panel (`left-panel.tsx`) and in an element
  panel's Requirements section (`requirements-section.tsx`, missing from the first list); the found row shown after its
  entity's card is placed from the tree (`left-panel.tsx`, `open` → `ui.showRow`, missing from the first list: it runs
  only while the placed card is still what is selected). Behind a modal dialog, closed with Escape while the write is on
  its way: "Create dimension from this…" (`create-dimension-dialog.tsx`; the view moves only when it took) and an
  import's source system (`use-imported.ts`, with `sent` from the wizard; the Sources tab and the panel follow it).
  Checked by `e2e/fixes/late-selection-add-attribute.spec.ts`, `late-selection-new-entity.spec.ts`,
  `late-selection-new-requirement.spec.ts` and `late-selection-create-dimension.spec.ts` (each failed without the fix),
  and `src/canvas/selection-now.test.ts`.
- **Fixed on fix/late-selection-canvas** (inside the canvas, the same rule: `sent` from `ui.selectionNow()` when the
  person acts, after any question, so a click made while the write waits on the canvas's queue stays too; the view move,
  `fitBounds` and the host's `frameCreated` (the panel, the frame's name focused) follow `ui.selectMade`; the toast
  shows either way): placing a card (`ModelCanvas`'s `placeAt`, behind `place`, `addToCanvas`, the left panel's and
  the go-to links' placing and a new source table), "Place sources beside" (`placeBeside`), placing requirement cards
  (`placeRequirementCardsBeside`), a new frame and "Put in a new frame" (`useFrames.ts`: `createFrame`,
  `putInNewFrame`), and a new note's first save (`useNotes.ts`: the saved note is selected only while the draft note
  still is; its refusal clears the selection only while it still points at the draft note). **The note's case happened
  in ordinary use**: its spec types a note and clicks another card, with no hold, and failed every time without the
  fix (the blur sends the save and the click selects the card before the answer).
- **The removals on the canvas's queue** (RP-07's twins, fixed on fix/late-selection-canvas): "Remove from this canvas"
  (`ModelCanvas`'s `remove`), a requirement card's remove with `deselect` (`removeRequirementCard`), removing a
  selection (`GroupActions.ts`, `removeSelection`) and a frame's delete (`useFrames.ts`, `deleteFrame`) clear the
  selection only through `ui.deselectDeleted` with the ids they removed in the browser (each item's id and the id its
  key names, `removedSelectionIds`), applied to the selection as it is when the answer arrives. "Arrange into frames"
  (`arrangeIntoFrames`) clears it only while it is still the one it was sent with (`ui.selectMade(sent, null)`).
  Checked by `e2e/fixes/late-selection-place-card.spec.ts`, `late-selection-new-frame.spec.ts`,
  `late-selection-new-note.spec.ts` and `late-selection-remove-card.spec.ts` (each failed without the fix), and the
  cases in `src/canvas/selection.test.ts`. **No site in this list is left unfixed.**
- **No race:** a split (its answer selects nothing), the selections made on a click before any write (the tree, the
  go-to links, the checks, a requirement dropped from the left panel, "That mapping already exists"), and Focus's and a
  found row's selections. The app has no duplicate command.

### S22-02 failed once: a choice kept its value after an undo pressed while its save was on its way (a bug, fixed on fix/choice-after-undo)

In PR 67's first full run (run 44057084159, part 8), `e2e/slice-22/S22-02.spec.ts:113` failed: after the first Undo the
"Unknown member" button stayed pressed for 15 s; it passed 3 of 3 on its own (run 44060383374). In the trace the undo's
answer brought Dim Customer at version 4 with `has_unknown_member: false`, and the data file was off. **The cause was in
the app, found through the test** (CLAUDE.md, "A race in a test"), the choice fields' twin of fix/field-draft-after-undo:
`useChoice` (`src/app/_panels/fields.tsx`) forgot a choice only in a render whose stored value equalled it
(`choiceLanded`, slice 15b). The test waits for the pressed button (the choice, shown from the click) and the data file,
both before the save's page reaches the panel, and then presses Undo, which runs right after the save's answer
(`rowSaves.exclusive`). The save's page and the undo's were then drawn in one commit: the panel went from version 2 (off)
to version 4 (off), never drew version 3 (on), and the choice, made on "off", matched the stored value again and showed
"on" until the next change. A person who presses Undo (or Ctrl+Z) right after a choice sees the same. A probe that held
the save's answer (slice 13's `holdUntil`) until Undo was pressed reproduced it every time; a fresh page that already
shows another session's revert (the value from before the click, at a newer version) does the same.

**The fix:** a choice field passes its row's shown version (`useChoice(stored, save, version)`), and a stored save's
answer records its version in the choice (`Chosen.landed`, read with `versionBy`). The one rule is `choiceSettled`
(`src/ui/field-draft.ts`, beside `choiceLanded`): once the field is drawn with that version or a newer one, the choice is
forgotten whatever the stored value is. With no version (`null`) the old rule stays. Every choice field passes one, except
the relationship's key in InfoCube's section (`KeySection`, `sections.tsx`): the key is a `cube_key` row of its own and
`linkKeyAction` answers no version. S22-02's assertions are unchanged. The fix is checked by
`e2e/fixes/choice-after-undo.spec.ts` (the unknown member's flag and an entity's stereotype, each with its save held until
Undo is pressed; both failed without the rule) and the rule's cases in `src/ui/field-draft.test.ts` (the undo's page in
one commit with the save's, and another session's revert at a newer version).

### S3B-06 failed once in slice 29 (a lost click in the test, fixed on fix/s3b06-context-label)

In slice 29's full run after main was merged (run 44147585823, commit `ff98fd4`, 17 November 2026),
`e2e/slice-03b/S3B-06.spec.ts` failed once: a context element labeled directly on the live canvas stayed a context card
("labeled"); alone it passed 3 of 3 (run 44150698438). **The cause was in the test** (CLAUDE.md, "A race in a test"):
- **The lost click:** customers is placed with most of its name under the details panel, so Playwright's click scrolled
  its centre into view by scrolling React Flow's `overflow:hidden` wrapper (94 px, `__playwright_scroll_left_` in the
  trace). React Flow scrolls the wrapper back on its `scroll` event (`@xyflow/react`, `wrapperOnScroll`). In the failure
  that came between the press (on the name) and the release (beside the card), so no `click` reached the card
  (`CardNode.tsx` selects on `click`) or the pane; the mapping stayed selected and the label went to it again (the server
  log: `addLabelAction` on the mapping, no write). Playwright checks the hit target on the press only.
- **No app bug:** a real mouse never scrolls the wrapper, so a person clicks what is visible. Not one of the
  late-selection sites (`src/canvas/selection.ts`): no answer selected anything.
- **The fix:** the spec clicks the name at a visible point (`position: { x: 8, y: 8 }`), which Playwright scrolls into view
  alone, so the wrapper never scrolls. The assertions are unchanged.
- **The same hazard elsewhere** (not fixed here):
  - **Seen in traces in slice 3b:** S3B-02 (line 21), S3B-03 (lines 72, 83), S3B-04 (lines 48, 75) and S3B-14 (line 36)
    click a card or a row that the click scrolls into view. S3B-03's typing at line 64 also scrolls the wrapper, but it is
    no hazard: the text goes to the focused editor.
  - **Outside slice 3b, from the code only (low confidence):** about 102 card clicks without a position, 31 `clickCard`
    calls and 62 row clicks through `rowNamed`, in 15 slice folders.
- **Next** (Łukasz, 18 November 2026): a separate `fix/` branch after the late-selection sites. It adds a shared click
  helper that clicks inside the intersection of the element's box and the canvas's visible column (not a fixed offset),
  so no list of sites is needed.
- **Fixed for every canvas click on fix/e2e-visible-clicks** (18 November 2026):
  - **The helper:** `clickVisible(target, { button, clickCount, modifiers })` (`e2e/canvas-click.ts`, re-exported by slice
    1a's helpers) reads the element's box, the canvas's (`area-canvas`, the column between the side panels) and the
    Overview's, and clicks the centre of the largest visible part with `scroll: "none"` (Playwright 1.63): it never
    scrolls, on a retry neither, and Playwright's own checks stay. For an element wholly in view the point is the one
    Playwright clicked before. With less than 4 × 4 px visible it fails with a message (an element smaller than that, such
    as a card's 4 px width handle, is clicked when it is wholly in view), so a test whose element lies outside the canvas
    changes its view instead: S10A-10's last test opens at 70 % (`LOOP_AND_SALES_ORDER`), where Sales Order is in view (at
    `LOOP_VIEW` it lay below the canvas and its click worked only by scrolling it), and S4B2-04's first view is 360 px
    higher, so that Customer's birth_date row is in view at 300 %. Every direct canvas click without a position (218 sites
    in 115 spec files, including slice 1a's `row()` and the 11 `{ x: 8, y: 8 }`
    workarounds) and the helpers `clickCard`, `openEntity`, `openAttribute`, `deleteFromModel` and `cardMenuItem` use it.
    `e2e/fixes/visible-clicks.spec.ts` shows the hazard on this entry's scene and the helper's three cases.
  - **The watch** (`e2e/canvas-scroll-watch.ts`, run by `e2e/settle.ts` for every test): counts the scroll events of
    `.react-flow` and `.im-canvas` in every page of every context of a test (`browser.newContext` included, so
    `newSession`'s second person too) and **fails the test** for a scroll away from 0, with each scroll's element, offset,
    whether it was scrolled back, and the input events around it. A test that scrolls on purpose says so
    (`scrollsOnPurpose`, only `fixes/visible-clicks.spec.ts`). One rule allows a scroll: a note's typing (below).
  - **`.im-canvas` is not scrolled back:** Playwright's scroll sometimes moves the canvas element around React Flow's
    wrapper instead of the wrapper (96 to 107 px in S19-03, S20-07 and the new spec), and nothing scrolls it back: the
    whole canvas stays shifted on that page, so a later click by coordinates aims beside what it read.
  - **The real count:** in the first full run with the watch (run 44317374133, report only), about 20 clicks without a
    position scrolled the canvas, in 10 tests (S1B-05, S1B-08, S1B-11, S1B-13, S3B-02, S3B-03, S4B2-04, S13-12, S19-03,
    S20-07), out of about 330 such clicks; the rest hit elements wholly in view. S3B-04 and S3B-14 click in a second
    person's page, which that run's watch did not see yet.
  - **S3B-03 once more, a one-off** (slice 48's closing, fix/help-article-centred, 9 December 2026): in the full run
    https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/48321291847 (part 3) the watch failed S3B-03's test
    "… beyond the moved attribute (Q2)" for one scroll of `.react-flow` to 32, 0 at 8.4 s; the change under test (the help
    page's article) was not on its page. It passed three times alone (run 48325274811) and in the next full run
    (48325981494). Accepted by Łukasz as a one-off; not investigated further.

### A note's typing scrolls React Flow's wrapper (allowed by rule in the canvas scroll watch)

While a note's text is typed on the canvas (S3B-03's "writing a note", S3A-13's reviewer's note), the browser keeps the
text cursor in view by scrolling the nearest scrollable parent of the note's text box (`input-note-text`), React Flow's
`overflow:hidden` wrapper (`.react-flow`): a few pixels across, a scroll event for each few characters, for a note near
the canvas's edge (fix/e2e-visible-clicks, 18 November 2026). The typing is `page.keyboard.type`, so Playwright does not
scroll anything. React Flow scrolls the wrapper back each time; `.im-canvas` is not scrolled, so nothing stays shifted.
A person typing there sees the same. **It is not an app bug.** **The watch allows it by rule** (`noteTyping` in
`e2e/canvas-scroll-watch.ts`, `tests/canvas-scroll-watch.test.ts`), with no list of tests: a scroll of `.react-flow`
while the focused element is a note's text box, or within 100 ms after it lost the focus (the browser scrolls as the
cursor moves and dispatches the event on a later frame, after Ctrl+Enter may have closed the editor), and only when the
wrapper is scrolled back. Every other scroll fails the test, a scroll of `.im-canvas` always. `overflow: clip` on
`.im-canvas` would not stop this scroll: it is the wrapper inside it that scrolls (docs/ideas.md has `overflow: clip` for
`.im-canvas` itself).

### S21-02 failed once on fix/s3b06-context-label (a spot read too early in the test, fixed on fix/s21-02-toolbox-menu)

In the first full run on fix/s3b06-context-label (run 44260398376, commit `0d97639`, 18 November 2026),
`e2e/slice-21/S21-02.spec.ts` failed once in part 8: after the redo, the test right-clicked a spot it had found empty and
the card menu of the redone "New entity" opened instead of the canvas's toolbox (the 60 s timeout at line 100); alone it
passed 3 of 3 (run 44262671159). **The cause was in the test** (CLAUDE.md, "A race in a test"):
- **The spot read too early:** after the redo the test waited for the data file only, which has the rows before the
  page draws them, then read the empty spot from the DOM (`emptySpot`). Its scan starts where the test had created the
  entity, and redo brings the card back exactly there: the spot (900, 158) was read 9 ms after the answer, the card was
  drawn about 220 ms later, and the right-click came after it. Locally 4 of 10 rounds read the spot before the card was
  drawn and clicked before it too.
- **No app bug:** the card returns where it was, with the fresh page the redo's answer brings; a right-click in that
  moment opens the card's menu, and nothing breaks.
- **The fix:** the spec waits for the "New entity" cards on the page after the redo and after Loyalty's create, before
  each `emptySpot`. The data file's polls and the assertions are unchanged.
- **The same race in reverse:** after the first undo the test clicked the card's old spot with the Entity tool, having
  waited for the data file only; a card the page still drew there would take the click. The spec now waits for no
  "New entity" card on the page before that click.

### S11-08 failed once: a save on its way when the next test reseeded (a bug in the local adapter and the fixtures, fixed on fix/write-after-reseed)

In PR 66's full run (run 44043914367, 17 November 2026), `e2e/slice-11/S11-08.spec.ts` failed in part 6: searching
"Klient" found two items, Customer and an entity named "Bardzo długa nazwa klienta do sprawdzenia skracania", which is
S11-07's rename of Sales Order; alone it passed 3 of 3 (run 44046209147). S11-07 ended at 08:13:25.843 and S11-08 began
2 ms later. S11-07's last step, the "Entity aliases" check box, shows its result at once and sends its save on the
canvas's queue, so the test passed before the save's answer. The server's write had read S11-07's file and renamed its
copy over the file after S11-08's reseed: S11-08's failure snapshot shows the box ticked, which S11-08 never does,
Sales Order under S11-07's name, and Customer with S11-08's own alias written after it. **The cause was in shared
infrastructure, found through the test** (CLAUDE.md, "A race in a test"; "The slice cycle", 4). A reproduction outside
the app showed two ways:

- **A:** the write has read the file when the reseed replaces it; the write then replaces the fresh seed with the
  earlier test's whole file (the failure above).
- **B:** the request reaches the server only after the reseed and lands on the fresh seed, whose ids and versions are
  the same every time, so no version check refuses it.

**The fix closes it from both sides.** The adapter no longer replaces a file another process changed since its read
(the entry under "Local data adapter", which closes A for every outside writer). Every fixture that reseeds now
extends `e2e/settle.ts`, whose automatic fixture waits after each test, before its pages close and so before the next
reseed, until nothing is on its way: the saves each page counts (leave-guard's `track`, read through the test hook
`window.__imSavesOnTheWay`, `src/ui/save-hook.tsx`, rendered by the root layout only where the test hooks are on) and
every POST the test's context has not had answered, until its page loads a new document. That closes B. After 10 s it goes on with a warning (a save held on
purpose and never let go); a page the test closed itself is not waited for. `resetDevData` no longer removes the file
before writing it: the rename replaces it atomically, so a read never finds no file. No spec's assertions changed. The
fix is checked by the store tests above and `e2e/fixes/write-after-reseed.spec.ts` (variant B with the names switch's
request held past a reseed, without the wait and through it).

- **What is left of B:** a POST stops counting once its page has loaded a new document after it started
  (`domcontentloaded`), since the browser abandons the requests of the document it leaves and Playwright never reports
  their end. PR 67's first version waited for them: in its two full runs the wait ran out at 10 s in 9 and 10 tests, the
  page counting nothing each time, and a diagnosis found the cause in 11 specs (a sign-in as another person or a
  `page.goto` right after a save: S3B-02, S3B-07, S3B-12, S4A-12, S4B2-03, S11-02, S12A-06, S18-01, S19-01, S20-Q10,
  S25-02). The server does not know a request was abandoned and finishes it, so a late write remains possible only when
  the server's handling (about 100 to 400 ms) outlasts the next page's load and the rest of the test. Accepted.

## Source import (slice 7a)

### Every write rewrites the whole local data file

The local adapter (AD-29) writes the whole `.data/dev-db.json` on every write, so writes slow down after very large
imports: about 1 s per write (a card move) after three 20,000-column imports, when the file is 128 MB (80 MB of it
change events). Slice 7a, step 4 made the adapter copy only the tables a write touches, check only what a write can
break and write the file without indentation (3.3 s before); the rest is writing the file itself.

- **Accepted** (Łukasz, 23 October 2026): work is imported incrementally, not whole databases, so the file stays small
  in practice. `npm run reset-dev-data` brings it back to the demo.
- **Local adapter only:** the Supabase adapter writes only the changed rows. If large imports are ever needed locally:
  `docs/ideas.md`, "One file per table in the local adapter".
- **Slice 7c:** the same card move after three 20,000-column imports takes 1,473 ms on slice 7c against 1,230 ms on
  `slice-07b` (`bench-import-write.ts 20000`, step 5): each import now also writes its classification links and their
  change events, so the data file is larger (49 MB instead of 47 MB per import). A limit of the local adapter's data
  file, accepted (Łukasz, step 5); for the database slice.

### One import takes up to 30,000 column rows (a temporary limit)

Above it: "The file has {n} rows; one import takes up to 30,000. Split it by database or schema." A larger system is
imported in parts, one database or schema at a time ("Only columns of the tables in the file"). The text of one import
is limited to 20 MB, an upload to 25 MB.

- **Why:** the local adapter's figures (slice 7a, step 4), not the importer's. Reading, translating, planning and the
  P8 comparison are fast at 100,000 rows (read 0.5 s, translate a DDL script 1.8 s, plan 0.4 s); writing and undoing
  through the local data file grow with the rows (at 20,000: import 2.1 s, undo 2.5 s; at 100,000: 13.1 s and 16.4 s,
  and three such imports ran the process out of memory). Details: `docs/prd/slice-07a-acceptance.md`, step 4.
- **Later:** measure again when the Supabase adapter exists (the database slice, AD-31), and raise the limit from those
  figures.

### Relationships between source tables: matched by name, then by what they join

A re-import matches a relationship first by its foreign key's name on its table, then, when no name matches, by its
target table and column pairs (slice 7a, step 4): a DDL script names an unnamed key `FK_{table}_{columns}`, SQL
Server's catalog gives the name it generated, and the review shows the same relationship as one "changed" with its new
name, not as a missing and a new one (S7A-17). What remains: two keys over the same columns to the same table, both
renamed, are paired in file order.

### An import's undo: all or nothing, and not after a restart

An import is one undo step (P7). Undo is refused as a whole ("This can't be undone because it was changed afterwards.")
when any row the import wrote has changed since: a new column mapped, a table renamed. The undo
history lives in the server's memory ("The undo history lives in server memory" above), so an import cannot be undone
after the server restarts. Approving a mapping again, or importing the previous file again, is the way back then.
Since slice 7b, resolving one of the import's changes to resolve writes rows the import wrote: undoing the resolution
first brings the change back as the import left it, and then the import can be undone. A resolution by someone else
blocks the import's undo, as any later change does (step 1, F13).
Since slice 7c a classification is a link of its own, not a field of the column: setting or clearing one on a column the
import only updated no longer blocks the undo (the column row is untouched). On a column the import created it still
does: the undo would delete the column and leave a live link to it, which the undo's consistency check refuses with the
same message.

### SQL Server's `timestamp` read from a file is a date

SQL Server's `timestamp` is `rowversion`, a row's version stamp (binary(8)), not a date. The query channel (with SQL
Server chosen) and the DDL channel (a script with SQL Server's signs: brackets, `GO`, `IDENTITY`) write it as
`rowversion` (slice 7a, step 7). A file in the standard does not say which database it comes from, so `timestamp` there
is read as everywhere else: a date with 6 digits of fractional seconds (`timestamp(6)`, PostgreSQL's and Oracle's
meaning). Write `rowversion` in such a file for a SQL Server column. The same holds for `time` without a parameter:
SQL Server's default is 7 digits, PostgreSQL's 6, so it keeps no default and `time` against `time(7)` shows as a change.

### The upload relies on an experimental Next.js option

An import's text goes to `POST /w/{workspace}/import` (up to 25 MB). The proxy (`src/proxy.ts`) buffers request bodies
up to 10 MB by default and cuts off the rest, so `next.config.ts` sets `experimental.proxyClientMaxBodySize: "25mb"`
(slice 7a, step 4; `S7A-04-route.spec.ts` sends 12 MB and 26 MB). An upgrade of Next.js may rename or drop it; the spec
fails if it does.

### Combined mappings never get a type conflict

A mapping with two or more inputs is a transformation with a rule, and a rule is never a type problem (D-01). So an
import can send a combined mapping back to review for a business key column that changed type or a renamed input in its
rule, but never for a type conflict; only direct mappings get that reason (slice 7a, step 1, F1).

## Changes to resolve (slice 7b)

### The changes derived at the upgrade are no undo step

The local data file's upgrade to format 7 derived open changes from what slice 7a's imports stored (missing columns and
tables, mappings sent back to review, new tables and columns with no mapping yet), each saying “Raised when slice 7b was
installed.” The upgrade is not a person's action, so it has no undo step; every resolution of such a change is undoable
(step 1, F1). A new table or column a 7a import created and someone has mapped since is not derived as new.

### Model consistency lists every line

The project home's model consistency lists every mapping and attribute it finds, with no folding or limit. On a real
project that is a handful of lines; a project with thousands of type conflicts (the synthetic 20,000-column file of
`bench-consistency.ts` has 1,619, as all its attributes are string(50)) would list them all. The computation stays at
about 23 ms there; the page grows with the list.

### Model consistency is fresh on each load, not while the home is open

The home computes model consistency when it loads; a change made by someone else while the home stays open shows on the
next load. Every action in this browser happens on a canvas, so going back to the home always shows its result.

### The Changes view lights whole cards

Touched cards stay lit as a whole; the touched rows inside them carry the row marks (new, changed, retired, missing),
and untouched rows are not dimmed as in the prototype (`docs/ideas.md`, “Per-row fading in the Changes view”).
Switching the view on with many cards lit costs more than Focus on one entity: 74.7 ms to the screen at 30 % on
“Performance test” with 22 cards lit, against 50.9 ms for Focus on ent:23 (within the 100 ms bar; step 5).

## Metadata conventions (slice 23)

### A code stays taken after its classification's add is undone

An own classification's code is unique among every row of the workspace, removed and deleted ones included (D-78, the
code index). Undoing "Add" removes the classification but keeps its row, so its code stays taken: adding another one with
the same code is refused with "That code is taken", and Redo brings the first one back. The same holds after a removal:
a removed own classification is never restored, and its code is never given again (F16, accepted by Łukasz on
10 November 2026). This keeps an undo of a removal from ever meeting a code given again in the meantime.

### A code stays taken after its stereotype's add is undone (slice 24)

As for classifications: an own stereotype's code is unique among every row of the workspace, deleted ones included, so
undoing "Add stereotype" keeps the row and its code stays taken ("That code is taken"); a removed own stereotype's code
is never given again either, and it also blocks a name (F4, F5, accepted by Łukasz on 10 November 2026).

## Organizations and sign-in (slice 8)

Slice 8's sign-in is a development form (D-58; AD-04's note): it exists only where the development sign-in does, and a
production build refuses it as it refuses the local adapter. The database slice (last, AD-31) replaces it with real
accounts (Supabase Auth, a password per person, AD-04).

### One shared password per organization

Everyone in an organization signs in with the organization's password, typed with their own e-mail address. Anyone who
knows it and a member's e-mail signs in as that member. Accepted for development only; the database slice gives each
person their own password.

### An e-mail address reveals its organizations

The sign-in's second step lists the organizations an e-mail address belongs to (with "1 workspace", "{n} workspaces" or
"guest"), before any password (P3, F21). Anyone who types a member's address learns their organizations' names. The
database slice signs a person in first and shows their organizations after.

### A password change keeps sessions

"Change the password" says so: people who are signed in stay signed in; only the next sign-in needs the new password.
Sessions are signed cookies (`src/app/_lib/dev-session.ts`) with no record on the server to revoke. The database slice:
signing out other sessions on a password change.

### No limit on failed sign-ins

A wrong password is answered at once, as often as it is tried; only scrypt's cost (about 124 ms per try, slice 8's
bench) slows guessing. The database slice: limits on failed sign-ins (PRD section 9).

### The organization's link comes from the request's host

The "Organization access" box builds the link from the host this page was asked for (`x-forwarded-proto`, else
`http`). Right in development; behind a proxy or in production the link must come from a configured base URL
(`docs/ideas.md`, the database slice).

### Seed rows lose their author's name when the author is removed

A removed person's name stays in history through their change events (F10: `workspacePeople` lists a workspace's
members and the authors of its change events). The seed writes rows without change events, so a seed note or approval
by someone removed later shows "someone" instead of their name; anything written in the app has its events.

## Saving in panels (slice 9; the canvas's writes joined the chain in slice 10a; a field's draft in slice 13, D-66)

### Writes still off the save chain (slice 10a; reduced in slice 14b)

- **The role select** (`people.tsx`) sends no version (last write wins, D-58) and keeps no draft (slice 13, R5).
- Since slice 14b the canvas's own row is on the chain (its look, "Use this look on all canvases", the names switch,
  which holds the row, the rename and the delete; a label's rename and delete answer with the live canvas's versions),
  and so are the change-to-resolve actions (below).

### The change-to-resolve actions hold their change's tables, not the whole source (slice 14b, answer 3)

While an action is on its way, the panel saves it holds are those of the change's table (for a move, the target
column's table too), all their columns, the mappings that read those columns with all their inputs, and the change's
mapping (`src/domain/source-changes/held.ts`). Holding the whole source was measured over the bar of 20 ms per action on
20,000 columns (28 to 30 ms for the first action on a page; `scripts/bench-source-hold.ts`), so the agreed fallback
holds the narrow set (0.4 ms). Only the server knows exactly which rows an action writes: a save of a row of the same
source outside that set, started while the action is on its way, can still be refused as a false conflict until the
page refreshes. **S14B-08 checks the hold in the browser, but not that another source's save is left free:** Next.js
sends a page's server actions one at a time, so while an answer is held no other action leaves at all; that part is
covered by `held.test.ts`.

### A refusal cuts only the rows whose version it sent (slice 10a's held rows; changed in slice 14b, answer 2)

A write over several rows (an attribute's move, a merge, a concept deleted with "move to", the D-05 drop, the
change-to-resolve actions) holds rows whose version it does not send. Until slice 14a a refusal of such a write also cut
the held rows' saves waiting behind it, which came back as cut ("Not saved") though nobody had changed those rows. Since
slice 14b they are sent after the refusal with the newest version known, and stored, or refused on their own if their
row did change. Example: the attribute "Email" moved up in Customer while a save of "Phone"'s definition waits behind
the move; the move is refused as stale; "Phone"'s save is sent and stored.

### Navigation inside the app gives no warning (slice 14b, O6)

The browser's warning before a page is left (`src/ui/leave-guard.ts`) comes only with a full navigation: a reload, a
closed tab, a typed address or another site. A link, the path's menus, the project switcher, Back and Forward between the
app's pages stay in one document and fire no `beforeunload`, so a draft goes with its page without a question, as D-66
says (and without the "Not saved: … Open it again" toast, as the draft is gone). The browser shows its own fixed text;
the app adds none.

### A new note's text, and a note that is not drawn (slice 14a, step 1 answers 7 and 9; D-66)

- **A new note that was never saved loses its text when its creation is refused** (a permission, the archive, a locked
  organization): the draft note and its text go, with the toast (`useNotes.commit`, `DRAFT_NOTE`). A creation is not a
  row's save; D-66 covers saved notes (`docs/ideas.md`).
- **A note that is not drawn shows its "Not saved" mark only when it is drawn again:** a note pinned to a card in a
  collapsed frame, or a resolved note while resolved notes are hidden. Its draft stays in the page's memory meanwhile.

### A field's draft: what slice 13 does not cover (D-66)

- **A draft is kept for a closed panel only in the panels' text fields with `keep`:** names, aliases, the requirement's
  ID, name, owner and rule, a relationship's label, a mapping's note, table and column notes, a working label's name,
  a frame's name (slice 14a). A note's text is kept by the canvas for the page (slice 14a, `note-drafts.ts`).
  Not in a type's parameters, a custom type or a mapping's rule; not on the project home or in the settings, whose
  drafts end with the page anyway.
- **A read-only draft** (a permission or the archive) is not kept once its panel closes: it is for copying while it is
  shown.
- **Selecting another item while a save is on its way waits for the save's answer:** the selection's transition goes
  with the save's (React's transitions). The panel then switches in the same commit as the refusal, and the draft's toast
  comes from the field's unmount (step 3).
- **A deleted object's drafts** are not kept again until a field of that object mounts again (an undo brought it back;
  `field-drafts.ts`, `markGone`).
- **The conflict line does not say who changed the value** (no "by {person}", F20; `docs/ideas.md`).
- **The page has no polling:** another person's change shows in a field without a draft with this page's next fresh
  page (an own write, a refusal, a navigation), as before slice 13.
- **Leaving the page with a draft not saved** warns since slice 14b on a reload, a closed tab or another site, not on
  navigation inside the app (above).

### Copies of attributes (slice 10c, D-63)

- **Copies made elsewhere since the page loaded are not held.** A save of an original's type or Personal data holds its
  copies in the save chain as the page knows them (`copiesBelow`, F4). A copy pasted in another session since the page
  loaded is written by the server all the same, but a save of that copy started at the same moment can be refused as a
  conflict until the page refreshes.
- **On a live canvas a pasted attribute may not show on a context card**, which shows only its relevant rows, unless the
  active working context labels it; “Add attribute” behaves the same (F15).
- **The clipboard is the page's**, one per browser tab, not the system's: it does not reach another tab and is empty
  after a reload (F13).
- **A lost reference shows in the copy's panel only** (P7); a mark on the card row waits for the model validator
  (`docs/ideas.md`).
- **The undo history names a paste “Create attribute”** and a followed change or “Stop following” “Change attribute”
  (F22).

### Names and aliases on canvases (slice 11, D-64)

- **The last write wins on a canvas's mode.** Setting "Entity aliases" or "Attribute aliases" checks the versions of the
  cards whose exceptions it clears, but not the canvas row's (F2): two editors switching the same canvas at once keep
  the later choice, without a conflict.
- **A later mode change blocks undo of an older rename of the same canvas** (F11): the modes are ordinary canvas
  columns, so the rename's row has changed afterwards, as with any row.
- **Reviewers and readers see a canvas's names as saved** (F6); unlike the layer mode they cannot switch them in their
  own browser (`docs/ideas.md`).
- **Up to 1,300 px wide the check boxes are in "More"** (step 4, S6A-10): with the working context on and both panels
  shown they do not fit the top bar there. **Changed in slice 38** (D-90): they are in the canvas toolbar's "Names ▾",
  and in its "More" only below 635 px of the toolbar's room (at 1,280 px with both panels they stay in the toolbar).

### Relationships between source tables on the demo canvas (slice 10b, D-62)

On the seed's "Customer & orders" (and Sales' "First canvas", the same layout), the line of
`FK_order_line_order_header` runs from order_line on the right to order_header on the left at header height, mostly
behind the Order and Line entity cards; it shows only in the gaps between them. The seed is not changed (A4, Łukasz,
step 1 answers); a canvas where the two cards face each other shows it whole (step 3's screenshots).

### Test coverage around source relationships (slice 10b, step 3)

- Slice 7a has no end-to-end spec for the table panel's list of relationships between source tables
  (`list-table-relationships`). Noted, nothing built (Łukasz, step 3 answers).
- S7B-16 (the Changes view and Focus to the screen) is a measuring spec, outside the normal e2e run (measurement build
  only); the normal run checks the Changes view through S7B-14 and S7B-15, and slice 10b's lit lines through S10B-07.

### Three or more loops on a collapsed card (slice 10a, D-61)

A loop's from end sits on the card's right edge, 16 px lower for each further loop, but never lower than 6 px above
the card's bottom edge (`loopGeom`, `src/canvas/geometry.ts`). A collapsed card is the header only, so with three or
more loops their from ends come closer than 16 px and their end marks can overlap. Accepted (Łukasz, step 4 answers).

### Fitting the view and sizing a frame count only the cards (slice 10a, D-61)

Fitting the view and sizing a frame by its cards count only the cards, so a loop may reach past a fitted frame's border
or be cut at the screen's edge when the fit zooms above about 79 %. Accepted by Łukasz on 29 October 2026.

### A project's description in Firefox and WebKit does not count wrapped lines (slice 9, D-59)

The project home's description grows with its text through `field-sizing: content`, which only Chromium supports.
Firefox and WebKit fall back to the field's `rows`, taken from the text's line breaks in the render and in the `input`
event (`project-heading.tsx`), never from a measured height (PRD item 12). A long line that wraps is not counted, so
there the field shows fewer lines than the text has and scrolls inside. Later: drop the fallback once those browsers
support `field-sizing`, or measure in the `input` event only.

## Modules (slice 15a, AD-33)

### Ending a licence has no command (slice 15a, C-7)

An organization's licence for a module is a row of `organization_licence`. In development the Sales star's step of
`npm run seed`, `npm run reset-dev-data` and `npm run demo` grants InfoMate one, and `npx tsx scripts/licence.ts grant
"<organization name>" infocube [--file <db>]` grants one in any local file (slice 15a step 4); nothing in the app grants
or ends one, and nothing ends one at all in this slice (the script only grants). InfoCube is on when the workspace's
switch is on (`workspace.infocube`); the licence is read only when it is turned on. A licence row removed by hand leaves
the switch on and its facts and dimensions editable. Turning InfoCube on needs the licence; turning it off does not, so
an owner or admin can still turn it off once the facts and dimensions are deleted. When a command ends licences, it
decides for the workspaces that have InfoCube on (for example: refused while any has facts or dimensions, as turning
InfoCube off is).

### A workspace's copy and transfer (slice 15a, AD-35)

The rule for a workspace with a module on is accepted (a copy stays in its organization and takes the switch and the
module's objects; a transfer or a copy into another organization without the licence is refused, with its message in
AD-35), but the app has no copy or transfer of a workspace yet, so nothing applies it. The command that brings them
(AD-09) applies it and iterates the table registry, so a module's rows go with the workspace.

### What slice 15a leaves to 15b to 15d (slice 15a, step 4 and 5)

- **The details panel** counts facts and dimensions with the canvas's cards ("11 entities … on Sales star"). ~~It lists
  them under "Mapping coverage" as "0 of n"~~: since slice 15c "{n} of {m} fed" (P17).
- **A column dropped on a fact or a dimension** is refused with B-6's toast ("Source columns map to the logical model.
  …"); since slice 15c the fading veil lights only the logical cards while a column or a row is dragged, and a fact's or
  dimension's attribute panel no longer offers "Add a source column". "Map to an attribute" of a change to resolve is
  still refused with the same toast when its pick is a dimensional attribute.
- **A collapsed frame's block** shows a fact or a dimension without its role (`docs/ideas.md`).
- **The page's data:** a workspace with InfoCube on sends its facts' and dimensions' roles and the Cube tab's rows with
  every canvas page, also a canvas without facts or dimensions (about 1.2 KB, 0.4 KB gzipped, on "Retail Co – DWH" with
  the Sales star; `docs/prd/slice-15-acceptance.md`, step 5).

### What slice 15b leaves for later (slice 15b, step 4 and 5)

- **The page's data grows with InfoCube's rows:** a workspace with facts or dimensions sends its live `cube_entity`,
  `cube_measure` and `cube_key` rows (without `created_*` and `updated_*`) with every canvas page, also a canvas without
  facts or dimensions, for the panels' sections to derive their rows in the browser (`ModuleView.data`).
- **Roles in a dimension's relationship to itself**, composite keys, role views, a generic link from a logical foreign
  key to its relationship and a dialog when a relationship is deleted are left for later (PRD section 9).
- **An inactive key link is kept** while its attribute is no foreign key (R3): it is read as absent everywhere, and the
  relationship's key select offers the fact's other foreign keys; turning the flag back on brings the link back.
- **Turning a foreign key into a measure** is allowed with a warning toast only; nothing marks it later.

### What slice 15c leaves for later (slice 15c, steps 4 to 6)

- **No tooltip on a dimensional line** (accepted, 15c step 4): the prototype's `<title>` would be one more element per
  line (AD-24); InfoMapper's mapping lines have none either. The line's menu and the panel name the mapping.
- **Focus on a selected dimensional line** lights its two cards and every dimensional line between them (the "both cards
  lit" rule of source lines, accepted in 15c step 4); the prototype lights the one mapping.
- **Labels and requirement links cannot point to a dimensional mapping** (C13, AD-36): a dimensional mapping carries no
  working label and is not traced to a requirement; the prototype has neither.
- **The page's data grows with InfoCube's mappings:** a workspace with facts or dimensions sends its live
  `cube_mapping` and `cube_mapping_input` rows, and while four-eyes is on each mapping's last content editor, with every
  canvas page (`ModuleView.data.infocube`), also a canvas without facts or dimensions.
- **The new dimension's card** from "Create dimension from this…" goes in the first free spot of the column 80 px right
  of its original (`besideSpots`, as "Place sources beside"); with the original not on the canvas it gets no card.
- **The veil's cost at a drag's start** is relative (the PRD's section 6, accepted 5 November 2026): at most 5 ms more
  than a drag frame without the veil on the same canvas; measured 18.7 ms in the page against about 15 ms without it.

### What slice 15d leaves for later (slice 15d)

- **The bus matrix is a snapshot** (Y5): its rows are read when the dialog opens; a change made meanwhile, here or in
  another session, shows when it is opened again.
- **No "via" through dimensional mappings** (P30, D-34): a logical entity or attribute that feeds a requirement's
  dimensional attribute does not list the requirement in its panel, and its card carries no marker for it; the lens
  and Focus show the upstream (`docs/ideas.md`).
- **A linked fact or dimension brings no feeds** (P28, D-31): only a linked dimensional attribute's dimensional
  mappings enter the scope; an entity item's coverage still counts any covered attribute.
- **The bus matrix's order** is the Cube tab's (by concept, then the model's order), not the prototype's (P31).

### What slice 19 leaves for later, and an older undo step (slice 19, D-74)

- **Bridge dimensions, hierarchies** and other SCD types are later slices (PRD section 9; a dimension's unknown member
  came in slice 22);
  a many-to-many relationship between two dimensions is no outrigger until bridges exist.
- **An aggregate's grain and measures** are not checked against its base; only the dimension hint is.
- **An undo step recorded before slice 19 on a fact or dimension** (its images hold `scd_type`) is refused as "changed
  since" (F2). The undo history lives in the server's memory, so a restart, which the new code needs, empties it; only a
  development server that reloads code without restarting can meet it, and the refusal is safe.
- **A role chip changes with the save's fresh page:** a relationship drawn or deleted between two dimensions, or a type
  chosen in the panel, shows on the card once the page has the answer, as the Σ marks do.

### A dimension's unknown member (slice 22, D-77)

- **Several primary keys:** a fact's Dimensions row shows the value of the dimension's first primary key in its order,
  as Add key uses the first; every key attribute has its own value in the dimension's panel.
- **A default is not checked against its type:** a String shorter than "Unknown" (for example `String(3)`) still shows
  "Unknown" as its default, and no check names it; only typed values are checked (decision 3). Type a value that fits.
- **A key of a type without a default** (a Date, a Decimal, a Custom type) shows "empty (NULL)" and "no match → NULL"
  until a value is typed; no check names it (`docs/ideas.md`).
- **A value is checked by its shape only:** "2026-13-45" fits a Date; an Integer has no range, a Decimal no precision
  or scale; "1." and "+1" do not fit.
- **The field's mark follows the stored value:** while a value is typed and the field not yet left, nothing is marked.
- **The fact's Dimensions and a lookup's placeholder follow a save's fresh page**, as the role chip and the marks do.
- **An undo step recorded before slice 22 on a dimension** (its images lack the flag) is refused as "changed since", as
  slice 19's; the history is in the server's memory and empty after the restart the new code needs.
- **Turning InfoCube off is not possible while facts or dimensions exist** (C-7), so "InfoCube off shows neither check"
  is tested with a data file written by hand (S22-05) and in a unit test.
- **The value's field has no version to follow** (fix/field-draft-after-undo): its row (`cube_attribute`) is made with the
  first value and deleted when the value is cleared, and `setUnknownValueAction` answers that row, not a version, so the
  field passes `version={null}` and keeps slice 13's draft rules only. `setUnknownValue` trims the value, but the field
  is a `TextField`, which trims the text on leaving before it is sent: after a save it shows the trimmed, stored text,
  never the untrimmed one. What it lacks is the fix's other half: an Undo pressed before the save's page is drawn (both
  pages in one commit) can leave the saved value in the field while the stored one went back, until the field is left
  or Escape is pressed, as every field did before the fix.

## Model checks (slice 20)

### The marks cost about 22 ms after each write on a very large model

A canvas page computes the model checks' marks and counts again after each write, in the browser. On a synthetic model
of about 23,000 attributes (2,000 entities, 2,000 relationships, 3,000 copies, 1,500 dimensional mappings) that takes
about 22 ms in Chromium (median of six runs: 19.2 to 31.6 ms, `scripts/bench-checks-browser.ts`); on "Performance
test" (41 entities, 779 attributes) 0.7 ms. Three quarters of it are InfoMapper's rules. Nothing is deferred or
computed incrementally (`docs/ideas.md`, "Model checks for much larger models").

### Marks follow a write's fresh page

The checks' marks, the status bar's count and the panels' boxes are computed from the page's data, so they change when a
write's fresh page arrives, as the Σ marks and the role chip do. A card placed on the canvas gets its marks with that
page. A change made by someone else shows with the next fresh page, as the rest of the canvas.

### The project home's checks are fresh on each load

As model consistency, the home computes its model checks when it loads. "Show all" reads its group again from the model
as it stands, so a change made meanwhile may show there before the rest of the section.

## Copies of attributes (slice 67, D-113)

### Two people can close a circle of copies in the same second

«Link as a copy of…», undo and redo refuse a link that would make an attribute a copy of itself, directly or through others.
They check it against the copies read just before the write, not again inside it. Two people who link A to B and B to A in the
same moment can therefore both succeed.

- **What then happens:** nothing hangs, every reader of a chain of copies stops at an attribute it has seen. The two attributes
  follow each other's type and Personal data until somebody presses «Stop following» on one of them.
- **Accepted** (Łukasz, 24 December 2026, D-S6): a check inside the write would read the workspace's copies on every write that
  sets a link. Calculated attributes have the same gap (slice 18).

## InfoDocumenter (slices 25 to 27)

### Module switches and licences are positional arguments

`updateWorkspaceSettings` takes InfoCube's switch state as its fourth argument and InfoDocumenter's licence state as its
fifth (`src/domain/commands/workspace.ts`, step 2's deviation from F12). With two modules that reads well enough; when a
third module with a switch comes, the states become one record keyed by the module.

### Paged.js is aliased to its bundled ES module

`next.config.ts` points `pagedjs` at `node_modules/pagedjs/dist/paged.esm.js` (`turbopack.resolveAlias`). Paged.js
0.4.3's source build fails under Turbopack ("contains.call is not a function": `es5-ext`, a CommonJS dependency of
`event-emitter`). The alias affects nothing else; it goes when Paged.js is replaced or its source works under the
bundler. Paged.js loads only on the document pages (its chunk is reached only from the document pages' manifests).
**Check at every Paged.js or Next.js upgrade**, with the two uses of Paged.js's internals below.

### Laying out a large document takes seconds

Paged.js lays out the whole document on every call, on the main thread, one page per animation frame (slice 26, step 1).
Reference figures (no bar; measurement build, headless Chromium 153 on the laptop, medians of 5):
- a full data dictionary of "Performance test" (41 entities, 779 attributes, every field and column): 42 pages, layout
  4.3 s (slice 25's `e2e/slice-25/S25-layout.spec.ts`);
- the Source-to-target specification for ETL preset on "Performance test": **117 pages in 6.4 s**; the dictionary
  preset: 37 pages in 1.2 s (slice 26, step 3).

A layout of such a document holds up typing: a key waits up to about 0.4 s while a page is laid out (slice 26, step 1).
The editor therefore shows the quick sheet in Auto once a layout took 1,000 ms or more, lays out again only about 500 ms
after the last keystroke, and stops a running layout when a newer change comes (D-81). Exact pages on such a document
still meets one page's task when a key falls into a layout that already started.

### The editor reads the model once

The editor reads the workspace's snapshot once when it opens (slice 26, D7): the preview builds the document from it.
Changes others make to the model meanwhile reach the preview after a reload; the document page (`/view`) always reads
the model as it is. The snapshot holds people as id and name only (no e-mail address, no roles).

### Two uses of Paged.js's internals

- **Stopping a layout:** Paged.js 0.4.3's `chunker.stop()` makes its flow start again from the break. The editor makes
  the stopped layout's next page fail instead (it replaces the chunker's `renderAsync` on that instance), which ends the
  flow, and destroys the layout once the flow has ended (`src/modules/infodocumenter/app/preview.tsx`).
- **Resize watchers:** Paged.js keeps a `ResizeObserver` on each page after a layout, which checks the page for
  underflow again; on pages moved into view or zoomed it walks an ended flow and throws. The editor's preview and the
  print view disconnect them when a layout is done (`quietPages`, `src/modules/infodocumenter/app/paged-quiet.ts`:
  `removeListeners` on each page). The print view did not until fix/print-view-observers (26 December 2026): zoomed to
  80 % it logged 13 errors on a demo document, while its pages and the PDF stayed complete.

Both rely on Paged.js's internals: check them with the alias at every Paged.js upgrade (S26-02, S26-03 and
`e2e/fixes/print-view-observers.spec.ts` cover them).

### The model checks are printed in English

Model readiness prints the model checks' groups and lines (D-75, the core's `CHECK_TEXTS` and its rules' texts, and
InfoCube's) in English in Polish and German documents; the section's own words are translated (slice 26, D3). Their
three languages are a follow-up in `docs/ideas.md`.

### Part 8 of the full run nears 2 GB again

Slice 26's specs joined part 8 (the recut rule). Its heap peaked at 2,088 MB in slice 26's step 2 run (CLAUDE.md:
"when a part's heap comes near 2 GB, move the cuts or add a part"); `chore/recut-e2e-parts` recut the parts after slice
26's merge. Slice 27's specs joined the last part, and its peak rose from 1,258 MB (slice 27's step 2 run) to 1,836 MB
(step 4's run, 43696491179); the closing's run is in `docs/prd/slice-27-acceptance.md`. A ninth part goes on its own
`chore/` branch after slice 27's merge when a full run's part 8 comes near 2 GB.

### German document labels and InfoCube's German words await review

The German labels of documents (the prototype's `LBL`, `src/modules/infodocumenter/domain/labels.ts`) and InfoCube's
German words for documents (fact types, additivity, histories, kinds, the role's long text, the Bus matrix,
`src/modules/infocube/domain/document-words.ts`) are a first draft; Łukasz reviews them. Slice 26's new German words are
listed in `docs/prd/slice-26-acceptance.md` (step 3); slice 34's (the Markdown's `md_…` words and InfoCube's
"Definition") in `docs/prd/slice-34-acceptance.md` (step 2). Polish and English are the prototype's, with the new words (the
requirements' kinds, statuses and priorities, the readiness note) listed there too.

### The demo's plain seed has almost no attribute definitions

The seed's model (`src/data/local/seed-model.ts`) defines entities but no attributes, so a dictionary of the plain seed
prints no definitions under its rows. The documents' demo (`addDocumentsDemoData`, step 4b) adds twelve, which
`npm run seed`, `reset-dev-data` and `demo` write; every earlier fixture reads the seed without them.

### A removed author's private documents

A person removed from a workspace keeps their documents: their private ones are seen by nobody until they are a member
again, and their shared ones stay shared (nobody but the author makes a document private, F17 a). No page lists or
deletes another person's private documents.

### A figure carries its fonts (slice 27)

An SVG shown as an image sees none of the page's fonts, so each figure embeds IBM Plex's unmodified files for the faces
it uses (D-82): Sans Regular and SemiBold always (130 KB), Sans Medium with relationship pills or UML (67 KB more), Mono
Regular and Medium with source tables or calculations (100 KB more), so 130 to 297 KB a figure, about a third more as
base64, in one blob per figure however many parts it has. The pages fetch the files once per page; a printed PDF holds
them as fonts (its text stays searchable). A document of many figures holds that much per figure in memory while it is
open.

### A figure is never drawn larger (slice 27)

A figure "as large as fits" is drawn at the scale that fits its page, never above 100 % (D-82, D4 a): a large canvas
whole on one page has very small names (the demo's "Sales star", turned on an A4 page, has 4.5 pt names). The style's "Smallest attribute
names in diagrams" does not enlarge it: the figure's line in the editor warns (" · smaller than {pt} pt: try one figure
per frame, A3 paper, or the page outline on the canvas"), and "as large as fits" turns it on the page when that makes
the names clearly larger. Ways out: a size "in parts", a figure of one frame, A3 paper, or arranging the canvas inside
the page outline's page 1.

### The page outline forgets its settings (slice 27)

The canvas's page outline is stored only while it is on (D-82, Q6): turned off, it forgets its paper, orientation and
size, and turned on again it starts at A4 portrait, 7 pt. It follows a card when the card is dropped, not while it is
dragged; a frame's drag moves the frame and its cards without React Flow's drag flag, so the outline follows a frame
while it moves. Its labels scale with the zoom (13 px on the canvas, as the prototype's).

### New document does not build past 50 canvases

New document adds one figure per canvas in its scope (`presetSections`, `diagramFigures`) and a Diagrams section holds at
most 50 (`FIGURES_MAX`), so in a workspace with more than 50 canvases the new document does not build: its Diagrams are
refused when the document is laid out. The way round is to choose the projects under Scope first. Found in slice 57 (F13),
where the help's example's dictionary had 58 figures; InfoDocumenter is unchanged (`docs/ideas.md`).

### Change events hold the whole recipe

Every save of a document writes its whole row, recipe included, before and after (AD-13), private documents too. No page
lists change events today; a later history or export filters private documents by their author (step 1, F18).

## The database skeleton (slice 29, AD-37)

The Postgres adapter reads only (slice A of the database program); the writes are slice B. The items marked "the
database slice" in the sections above now belong to slices B (writes, undo, counts in the transaction, imports through
Storage, sign-in limits) to D (production).

### Pages on Postgres are 270 to 380 ms slower than on the local adapter (measured, not fixed)

On the Vercel preview (`docs/prd/slice-29-measurement.md`, warm medians of 10), the homes and the canvas page take 270 to
380 ms longer than on the local adapter's measurement build: a page makes 31 to 50 port calls and **73 to 116 SQL
statements**, and the reads are 74 to 98 % of the server's time. The thumbnail's drawing reads the whole model for one
canvas: 264 ms on the demo (37 statements) against 12 ms locally. The waits for a pool connection are small (5 to 43 ms).
**Later:** the read fixes are a slice of their own after slice B (Łukasz, 17 November 2026: slice B's rights round
changes the same reads), the thumbnail first, measured with the same spec against these figures.

### Cold loads

A fresh deployment's first loads are 1.1 to 2.8 times the warm medians (one sample each); the document editor's first
load took 5 s. A project home's first load waited 196 to 312 ms for a connection, most likely the pool opening its
connections through the pooler (not measured apart). **Later:** cold starts are measured again in slice D, on production.

### The editor's snapshot is half of Vercel's 4.5 MB on "Performance test"

The snapshot the editor reads once is 2.25 MB uncompressed on "Performance test" (48.9 % of Vercel's 4.5 MB body limit;
135 KB gzip), 193 KB on the demo. **Whether the limit applies** to a server action's answer (a streamed RSC response,
which Vercel's page exempts) is not confirmed. A workspace about twice "Performance test" would reach it if it does.
**Later:** confirm the limit's rule, or send the snapshot in parts, before a customer's model grows that large.

### The proxy runs at the edge, not in fra1

Vercel deploys the proxy (`src/proxy.ts`) to the region a request arrives at (`arn1`, Stockholm, for Łukasz's laptop),
whatever `vercel.json` says for functions. It reads no database: `getClaims()` checks the session against the cached
JWKS (ES256). A token refresh there calls Supabase Auth in Frankfurt from the edge.

### The bootstrap Production deployment answers publicly

The project `infomapper-app-dev` keeps one Production deployment on purpose (AD-22's note: while a project has none,
Vercel makes any build Production). It is an empty commit built without variables, on the project's public domain
`infomapper-app-dev.vercel.app`, which Standard Protection does not cover. It holds no data and no secret: in local mode
the adapter refuses to start in a production build, so it answers only the proxy's redirect to `/sign-in` and a 404
there. **Later:** slice D's production project replaces it.

### Read only: the document editor still offers its controls

**Closed in slice 30:** the Postgres adapter writes, so no server is read only any more; the text below is kept as it was
written.

On a server that takes no writes the pages offer no change (standing none, no creates, no switches), except the document
editor: its controls stay, and each save is refused with "This server is read-only for now, so nothing was saved." with
the draft kept (slice 13's rules; S29-03). Accepted by Łukasz for slice A; slice B's writes remove it.

### More than 1,000 rows in one millisecond are ordered by key

**Slice 30 (L8):** the seed loader now moves a crowded millisecond's rows past the 999th into the following
milliseconds, so the seed keeps the file's order; `apply` stamps a write set's rows by their place and falls back to
the key past the 999th, which keeps the write set's order for the app's own rows; where an order means something the
domain sorts explicitly (AD-12's note). Step 1's table of tables and reads is `docs/prd/slice-30-acceptance.md`, Q3.
**What is left:** two people's change groups written in the same millisecond on two server instances are ordered by key,
so the four-eyes rule's "last editor" between them is one of the two, not always the later (accepted by Łukasz, L8).
The text below is kept as it was written.

The stored order's microseconds hold 1,000 places per millisecond (AD-12's note). The seed gives `source_column`'s 1,521
rows one millisecond, so the 522 after the 999th are ordered by key on Postgres; only `loadForUndo` returns them in that
order, and undo reads rows by id (accepted by Łukasz, L9). **For slice B's step 1:** list every table one write set can
fill with more than 1,000 rows (an import's `source_column`, `mapping_input`, `classification_link`, `change_event`, …),
whether its order is read anywhere, and a rule where it is.

### The contract suite's Postgres side runs in CI only

Docker is not on Łukasz's laptop, so the contract suite's Postgres side and the smoke set on Supabase's local stack run in
the Schema workflow only (L6); locally the suite runs on the local adapter, and the smoke set runs against `npm run dev:pg`
or the preview.

### The smoke job's Supabase ports are reserved (fix/smoke-port-54322)

On 18 November 2026 the Schema workflow's `smoke` job failed three times in about 46 attempts when `supabase start` bound
the database's port: "failed to bind host port 0.0.0.0:54322/tcp: address already in use". The stack's ports
(54321-54327) lie inside Linux's ephemeral port range (32768-60999), so an outgoing connection, such as one of the image
pulls just before, can hold one as its local port. The job now reserves 54320-54329 first
(`net.ipv4.ip_local_reserved_ports`) and prints the range and the reservation. The cause is an assumption: if the start
fails again, the step "On failure, show the port range and what holds the stack's ports" lists the sockets on 5432x.
The `migrations` job's service uses 5432, below the range, and is unchanged.

### A document as Markdown: what Mermaid cannot show (slice 34, D-86)

The Markdown writes each figure as one Mermaid `erDiagram` block in syntax that Mermaid 9.4.3, 10.9.5 and 12.3.0 all
parse (the file is for exchange, read in any tool). That syntax sets the limits:
- **Crow's foot only:** a document in UML notation still gets crow's foot markers in its blocks; the PDF's "1..*" labels
  have no `erDiagram` form (F18). The cardinality is in the table of relationships as the PDF writes it.
- **Mappings, dimensional mappings, frames, roles and requirement cards are lists under the block,** not lines or boxes in
  it: an `erDiagram` has no mapping line, no group and no note. Source keys are relationships between the source tables.
- **Names and types:** an attribute's type and name are one word each in Mermaid; any other character becomes `_` and the
  real value stands in the attribute's comment (`decimal(18,2)` is written `decimal`, `varchar(max)` `varchar`). A `"` in
  an entity's name or a label is written `'`.
- **Large figures:** a block over 40,000 characters (Mermaid's default `maxTextSize` is 50,000, which the tools that render
  Mermaid keep) is written with the entities' headers only, and the line "This diagram is too large for Mermaid:
  attributes are left out." under it; still over, the block gives way to a line and the list of its entities. A whole
  canvas of "Performance test" (100 cards, 79,396 characters with attributes) is written with headers only.
- **The contents' links** use GitHub's rule for heading anchors (lower case, spaces as hyphens, punctuation dropped, a
  repeated heading `-1`, `-2`); a tool with another rule opens the file's top for a link that misses (F12).
- **The text is the editor's at the click:** the model as read when the editor opened, as the PDF; a change made elsewhere
  since then shows after the editor is opened again.
- **No Markdown of a version or a baseline yet** (baselines come later), and no set of files.

## The writes on Postgres (slice 30)

### The save indicator: what it does not follow

The top bar's indicator (slice 30, Q6) follows every write a workspace's pages send: the save chain, `run`, undo and
redo, the canvas's writes and the import's upload. It does not follow the start page's forms (creating an organization,
signing in) and the local adapter's "New organization…" dialog, which have their own `run` and no top bar of their own
while they write; a page's state starts empty after a reload. Between two writes of one page, "Not saved" shows until
the next write starts ("Saving…", the prototype's `begin()`), not until the next one succeeds.

### The server badge names any online server by its variable

`Online · dev` comes from `INFOMAPPER_SERVER_NAME=dev` (Q7); another value shows as `Online · {value}` with a generic
tooltip, and none as `Online`. Production's badge is slice D's decision.

### A write waits at most 15 s for its workspace's lock

A write waits at most 15 s for its workspace's lock (`LOCK_TIMEOUT`; 10 s, provisional, in slice 30; 15 s since slice 31
on slice 30's measurement, AD-38's note), then is refused as busy ("The workspace is busy saving a large change. Try
again in a moment.", code `invalid`: the draft stays editable). An import at the cap of 30,000 column rows holds the lock
about 8.3 s at S30-05's rate; a larger write ahead, or a copy of KB (below), can still make a write behind it busy.

### A check workspace in infomapper-dev

`scripts/pg-lock-check.ts` (slice 30, step 4) made the workspace "Slice 30 lock check" in the demo's InfoMate on
`infomapper-dev` for its checks and soft-deleted it at the end: its rows (the workspace, its member, two projects, a
canvas, the built-in classifications and stereotypes, their change events) stay in the tables, hidden everywhere. A
`pg:seed -- --reset` (on Łukasz's OK) removes them; since slice 31 only after KB has been backed up and removed
(`pg:backup`, `pg:kb -- --remove`), since the reset refuses while KB is in the database.

## Łukasz's model in infomapper-dev (slice 31, AD-39)

### KB is in the shared infomapper-dev

Once `pg:kb` has run, `npm run dev:pg` on the laptop and `dev`'s preview show organization KB at once, and a write from
either changes it for both. The local file was KB's master until Łukasz's switch on 20 November 2026 (C1.1); since
then KB online is the master. **A copy again replaces KB online as a whole**, so whatever was changed online since is
gone (a `pg:backup` first keeps it in a file): after the switch `pg:kb` is not run (below). The
measurement on KB writes there too, and undoes its writes at the end. Only KB's own member sees it: the demo accounts
are not members (S31-02). Nobody else may copy, restore or remove KB: the scripts run from the laptop with
`.env.postgres.local`, and the reset refuses while KB is there.

### What a copy and a backup do not carry

- **The undo history:** the local adapter keeps it in memory only, so a copy starts KB's undo empty online; a copy, a
  restore and a removal empty KB's undo histories (`undo_step`), since a step would point to rows that changed under it.
  An Undo of a step made before a restore is not possible.
- **The organization's development password** (`organization_access`, D-58): never copied and never in a backup (C1.2).
  Online nobody needs it (Supabase Auth signs in, and every organization a person belongs to is unlocked). A password
  set online in KB's access box is not in a backup and goes with the next copy or restore.
- **The Supabase link** (`app_user.auth_user_id`): not in a backup. People are never deleted by a copy, a restore or a
  removal, so Łukasz's link stays; after `pg:kb -- --remove` his person row stays with his account and sees no
  organization until KB is copied in again.
- **Changes since the backup** go with a restore, online changes since the last copy with a copy again.

### Since the switch: KB's backups are made by hand, and pg:kb has no guard

Since 20 November 2026 KB online is the master (AD-39's note) and the local file a backup.
- **No Supabase backups until slice D:** `infomapper-dev` has none set up. KB's only backups are `pg:backup`'s files on
  the laptop (`.data/backups/pg/`), made by hand: before every merge into `dev`, every acceptance on `dev:pg` and every
  `pg:migrate`, and by Łukasz after a working session. What is written online after the newest backup is lost if
  `infomapper-dev` or the laptop's backups are lost, and is gone with a `pg:restore` of an older file.
- **`pg:kb` is unguarded after the switch:** it still copies KB from any backup of the local file, replacing the master
  with an older copy, and nothing in the script refuses it. The rule is not to run it (CLAUDE.md); the guard is an idea
  (`docs/ideas.md`).

### KB's backups hold his e-mail

`pg:backup`'s files (`.data/backups/pg/kb-<yyyymmdd-hhmm>.json`, git-ignored) hold KB's content and his e-mail, as his
local file does. They stay on the laptop; they are never committed, uploaded or attached to a report. Supabase's own
backups of `infomapper-dev` are not set up (slice D).

### A copy holds KB's rows locked

A copy, a restore and a removal lock KB's organization and workspace rows `for update` for their whole transaction (the
first copy took 38 s). A write in KB from the preview or `dev:pg` meanwhile waits up to 15 s and is then refused as busy;
the person makes it again. Writes in other organizations are not held.

### A pg: script of another branch may not have the guards

A `pg:` script runs the code of the checkout it is started from. After slice 31's step 4, `npm run pg:accounts -- --kb`
run from a checkout of another branch (with `dev`'s script, before slice 31's merge) ignored `--kb`, gave every person
in `infomapper-dev` the demo password, KB's account included, and printed every e-mail in the laptop's terminal; it was
put right with this branch's `pg:accounts -- --kb` and a new `INFOMAPPER_KB_PASSWORD`. Nothing in a script can tell
which checkout's docs were meant: CLAUDE.md's rule is to run a `pg:` script only from a checkout whose code its docs
describe.

### The measurement build can serve the local file

`npm run measure:start` without `INFOMAPPER_DEV_DB` serves `.data/dev-db.json`, Łukasz's own file, on 127.0.0.1:3300
(it was so before slice 31). The measuring specs never point at it; run it with `INFOMAPPER_DEV_DB` set to another file.


## The theme (slice 32)

### The choice is per browser, not per account

The theme is remembered in the cookie `im-theme` of the browser it was chosen in (D-85), not in the person's account:
another browser, another device, a private window or a browser whose cookies were cleared starts at System, and two people
who share one browser share its choice. Signing out keeps it, on purpose (the sign-in page follows it). The choice in the
account is left for later (`docs/ideas.md`).

### Another window that stays visible keeps its theme until it is shown again

A choice shows at once in the page it was made in. Another tab of the same browser takes it when it is shown again
(`visibilitychange`) or when it loads a page; a page restored from the back-forward cache takes it on `pageshow`
(`src/ui/theme-sync.tsx`). A second window that stays visible the whole time (for example on a second screen) fires
neither event, so it keeps its old theme until it is hidden and shown again, loads a page or renders the root layout
again (a refused write's fresh page reads the cookie). Its menu marks what that page shows.

Slice 60 makes this common: a canvas in its own window (D-105) stays visible on the second screen. A theme chosen in one
window writes nothing, so it sends no change signal (AD-48): the other window keeps its theme until it is hidden and shown
again, loads a page, or reads its page again after another window's saved change (that refresh renders the root layout,
which reads the cookie). Accepted for slice 60 (Łukasz, 16 December 2026).

### The focus ring can follow the mouse pointer in the menu

The theme's three choices show the keyboard's focus ring (`focus-visible`), and a hovered choice only darkens its text, as
in the prototype. Radix's menu moves the focus to the item under the mouse pointer, and the browser decides whether a
focus ring shows for that move by how the menu was last used: once the menu was opened or moved through with the keyboard,
the ring follows the pointer from choice to choice; opened and used with the mouse alone, it does not. The menu's other
items mark the item under the pointer with their highlight in either case.

### The root error page shows System

When the root layout itself fails, Next.js shows `src/app/global-error.tsx`, which brings its own `<html>` and is a client
component: it cannot read the theme's cookie on the server, so it has no `data-theme` and follows the system's theme
(System), whatever the person chose (P4, Łukasz, 20 November 2026). Every other page, the sign-in page and "not found"
included, follows the choice from the first paint.

## People: invitations and passwords (slice 33, AD-40)

("Add person" disabled online, slice 30's entry, is gone: "Invite person" replaced it on both adapters.)

### Links are copied by hand, and whoever makes one can open it

The app sends no e-mail until slice D: the inviter copies an invitation's link (and an Owner or Admin a reset link) and
sends it themselves. Whoever holds a link can use it, the person who made it included: an invitation for a new address
makes an account under that address for whoever opens it first (an invitation's e-mail is not verified), and a reset link
sets the person's password for whoever opens it. D1 limits a reset link to people the maker already rules everywhere;
both links work once and for a short time (7 days, 24 hours). **Later:** e-mail and recovery by e-mail with slice D.

### A reset link revoked at the moment it is used still sets the password

"Set password" sets the new password in Supabase before it marks the link used: a link revoked (or used twice) in the
moment between still leaves the password set, while its page answers the refused message. The window is the time of
one request. Marking first would leave a used link and an unchanged password when Supabase refuses.

### Ended sessions last up to an hour

A reset ends the person's other sessions (D4), but the proxy checks access tokens on its own (`getClaims`, ES256), so a
session ended elsewhere keeps working until its access token expires (Supabase's default: an hour). "Change password…"
keeps the other sessions on purpose (D4, as D-58's organization password).

### The preview has two gates

`dev`'s preview is behind Vercel's Standard Protection, so a person outside Łukasz's Vercel team cannot open an
invitation's link there: the preview is for checking with the demo accounts. Production (slice D) has only the app's
sign-in.

### A blank page after signing in on `dev:pg` (seen once; fixed by fix/blank-page-after-sign-in)

In slice 33's acceptance, signing in on `/sign-in` on `dev:pg` left the page blank on `/` with Next.js's development
badge "Rendering" until a reload, while the server answered the workspace's page twice. Never reproduced (18 probes with
slowed and failing requests, `docs/prd/fix-blank-page-after-sign-in.md`). What was found: the forms moved on with
`router.push` right after an action that set the session's cookies; Next.js counts such an action as a revalidation and
resolves it before its own refresh, so the push discarded that refresh and queued another, and a landing on `/` (the
account form, Set password) asked for the workspace's page twice at once. Since the fix the three sign-in forms, Join and
Set password leave by a full page load (`afterSessionChange`), so none of this happens; the two forms that create an
organization still use the router (`docs/ideas.md`). A test that clicks right after one of these forms waits for the page
to hydrate (`landed`, `e2e/session-full-load.ts`): the top bar is now drawn before the page's code runs.

## Baselines (slice 35, D-87)

### A long name without spaces runs past the toast

A baseline's name may have 120 characters. A name without spaces (or with a very long word) runs past the right edge of
the toast "Created the baseline {name}." (and of the rename's and the delete's toasts). The dialogs and the list break
such a name anywhere (step 5); the toast is the app's shared component (`src/ui/components/toast.tsx`), so it is left for a `fix/` branch
(shared infrastructure, The slice cycle, 4).

### A comparison is read again for each "Compared with"

Compare… asks the server for the changes each time "Compared with" changes; nothing is kept between two openings. On a
large workspace each request reads both contents (bench: `scripts/bench-baselines.ts`).

### No page shows a baseline's history

Taking, renaming and deleting a baseline are change events with who and when, but no page lists them yet (D-87;
`docs/ideas.md`, "A history view of the change log").

## Documents from a baseline (slice 36, D-88)

### "Now" in a changes section can be newer than the rest of the preview

In a live document the editor reads the model once when it opens (D-81). A changes section's comparison comes with that
read, so at first "Now" is the same state as the rest of the document. After a saved change of the source, the scope or a
"Compared with", the editor asks the server for the comparisons again; their "Now" is then the model at that moment, which
may hold others' changes that the rest of the preview shows only after a reload (step 1's F8). The document page always
reads both from one moment.

## InfoCatalog (slice 39, D-91, AD-41)

### A search takes 3 to 4 seconds on `dev:pg`

On `npm run dev:pg` a search, or an item in the drawer, takes about 3 to 4 s after the last keystroke (step 7b's
measurement): every request makes 47 statements one after another (the session's and the rights' reads and the catalog's
38), each a round trip of about 48 ms from the laptop to Supabase's Frankfurt. On a Postgres on the laptop the same
search takes about 0.11 s. S39-03's 1 s bar is judged on `dev`'s preview, where people work (Łukasz, 28 November 2026):
`e2e/slice-29/S39-measure.spec.ts` runs there after the merge with the demo accounts only; KB's organization gets the
licence only once the preview meets the bar, and if it misses, the round trips are cut on a `fix/` branch first.
**Measured on 28 November 2026:** the preview meets the bar (every search's median 839 to 862 ms from the last
keystroke, an item in the drawer 0.4 to 0.6 s; `slice-39-acceptance.md`, "After the merge"); `dev:pg` stays slow for
the reason above.

### `scripts/preview-probe.ts` answers "fetch failed" against the preview (28 November 2026)

`npx tsx scripts/preview-probe.ts <dev's preview> /sign-in` failed three times with "fetch failed" (the probe prints
only the error's message, not its cause). A throwaway script of the same shape, the same `loadPgEnv`, the same secret
(32 plain characters, no whitespace) and the same header, against the same address, answered 200 (region `arn1`),
and without the header the preview answers 302 to Vercel's login, so the secret and the protection work. The cause is
not found: the probe differs only in building the address with `new URL(path, base)` and in its loop. The measuring
specs do not use the probe (Playwright sends the header itself, `playwright.pg.config.ts`), so the measurement is not
affected. A later fix prints the error's `cause` (its code and message, never a header) to tell what fails.

### A change made in InfoMapper shows at the next search

The catalog is read on each request: a change made in InfoMapper meanwhile shows in InfoCatalog at the next search or
the next item opened, not in the results already on the screen. Live updates between windows are later work (AD-41,
guardrail 5).

### The drawer's "← Back" is lost on a reload

The item's address replaces the current history entry, so the browser's Back leaves the catalog; the drawer's own
"← Back" list lives in the page and is gone after a reload or a link opened in a new page.

### A filtered search costs more than a plain one (slice 40)

With the filters open, a facet ticked or a condition set, the search builds every item's facet values, its layers for
the conditions and the live counts on each request, over the catalog's read. On the local adapter (step 6's bench) a
filtered search takes 84 to 110 ms at KB's size and 350 to 426 ms at four times, against 37 and 145 ms unfiltered; on
`dev:pg` from the laptop the round trips come on top, so filtering is slow there (Łukasz's acceptance). The 1 s bar is
judged on `dev`'s preview after the merge, with the demo accounts and by Łukasz on KB; if it misses, a `fix/` branch cuts
the round trips, then those costs (D-92).

### Focus on a column lights fewer requirements than the catalog's Lineage

The catalog's Lineage and conditions give a column the requirements of the attributes it feeds (D-92's C1); Focus on a
column on the canvas still lights only the requirements linked to the column itself (`lit.ts`). The two answer
different questions until Focus follows the same rule (`docs/ideas.md`).

### A duplicated tab shares its details window (slice 41)

The main tab's channel id is kept in its `sessionStorage` (AD-43), and a browser copies `sessionStorage` into a tab
duplicated from it. Both tabs then steer the same details window, and its pin and its "closed" reach both, until one of
them opens a window of its own after the other closed it. A new tab, a link opened in a new tab and a reload are not
affected.

### "Not in these rows" reads only the rows shown (slice 41)

The lineage table draws its first 500 rows. When the drawer's item is in none of them, the quiet line says "{name} is not
in the first 500 rows." while the table has more, even if a later row holds it; "Start from this item" shows its own
rows. The highlight and the arrows work on the rows shown too.

### No "not in these rows" line while the details window is open (slice 41)

While the details window is open the main page has the item's address but not its name, so the table does not show the
line for an item in none of its rows; the column is still ticked with its toast, and the rows holding the item are
highlighted.

### The details window's focus is the browser's (slice 41)

"Details window ↗" and the drawer's icon button call `focus()` on the window. Browsers may refuse to raise another
window; Playwright cannot tell which window the browser raises. Łukasz saw it brought forward on a second screen in his
acceptance (step 7).

### S41-02's large lineage table can pass the test's 60 s on a slow runner (e2e only, slice 61's closing)

S41-02's note 4 opens the catalog's "Lineage table" with more than 500 rows and an item outside the first 500
(`openTable`, `e2e/slice-41/helpers.ts`). In slice 61's first closing run (E2E 50019511124, part 20, 17 December 2026) the
page's load itself (`page.goto` waiting for `load`) took more than the test's 60 s; its single-file check on the next
commit passed 3 of 3 (E2E 50022698883), as did both other full runs of the slice. Slice 61 changes nothing of the
catalog's page (`textStream` only moved), so it is read as a slow runner, not a bug. **If it recurs**, it gets its own
`fix/` branch from `dev`: find where the time goes (the table's server build on a dev server, `catalogTableView`), as "A
race in a test" asks, never a longer timeout alone.

### Organizations not unlocked on the local adapter are not in the catalog

On the local adapter the catalog, its organization select and the landing tile's count read only the organizations the
session has unlocked with their passwords (D-58); online every organization of the person is open.

## The catalog entry (slice 42, D-94, AD-44)

### A merged entity's entry is not moved to the entity kept

Merging two entities deletes the merged one with everything that points to it (`entityCascade`): its catalog entry goes
with it in the same change group, and the merge's Undo brings it back. The entry is not moved to the entity kept; write
it there again, or undo the merge (Łukasz, step 1; an idea in `docs/ideas.md`).

### "Changed by someone" for a writer who left the workspace

The box names the entry's last writer from the workspace's members (the catalog's snapshot holds the members only). A
writer no longer in the workspace reads "Changed by someone, {date}", as InfoCube's details do (step 1's § 2.5).

### Change events keep the example values saved

An example's value, later removed or hidden because its item became personal data, stays in the entry's change events,
as every model text does. Readers of the catalog never see change events (step 1's § 2.10).

### A Markdown count says what the reader receives

On a personal-data item an item's Markdown writes "{n} examples, hidden (personal data).", n being the examples the
reader receives: a reader never receives a real value, so a reader's n counts the made-up ones only and a writer's may
be higher. A stored count would tell a reader that hidden real values exist (Łukasz's answer to step 5).

### The search reads more with entries (bench, step 6)

Every search reads the catalog's entries with the items and folds their descriptions and tags into the index: with an
entry on a third of the items at four times KB's size, a search on a local Postgres took 589 ms against 373 ms without
entries (a filtered one 870 against 637 ms). S42-05's 1 s bars are judged on `dev`'s preview after the merge.

## KB small items (slice 46, D-97)

### The held panel waits at most 3 s

While a selection names an item the page does not have yet, the details panel keeps the panel shown before it; if the
item's row has not come after 3 s (a fresh page that never arrives), the Overview shows, as before slice 46. An item the
page never gets (a selection of something deleted meanwhile) shows the previous panel for those 3 s.

### A parked input lives in the page's memory

A mapping's parked input (B6) is kept for the mapping while the page lives: leaving or reloading the page asks first, and
a page left anyway loses it, as a kept draft (D-66). One input waits per mapping: a second "Add to mapping" replaces it
and says so.

### Text selection in the side panels

Labels, headings, the kind line, buttons and tabs in the side panels cannot be selected; a drag that starts on a value
and runs over them selects the values only. The top bar, the canvas toolbar and the status bar are unchanged: a drag
across them still selects their words (only a Shift+click on the canvas no longer reaches them).


## Responsibility and catalog editors (slice 44, D-96, AD-45)

### A server started before a migration refuses some writes
The Postgres adapter reads a database's columns once per connection pool. After a migration that adds columns to a
table (slice 44: `owner_text` and `steward_text` on `catalog_entry`), a server whose pool started before it refuses a
write of a row it read afterwards ("Something went wrong. Nothing was saved."), until it restarts. A migration is
followed at once by the merge, whose deployment starts fresh servers; `dev:pg` on the laptop is restarted.

### The suggestions are the browser's
The owner and steward fields suggest names through a `<datalist>`, which the browser draws outside the page: its look and
its matching (the start of a name or any part) are the browser's, and no screenshot shows it open.

### A departed editor's row stays
A person who leaves the organization stops being an editor by the rule (only members read the catalog), but their row
stays stored; the settings dialog lists members only, so it never shows it, and it counts again if they come back.

### The editors' change events live in one workspace's log
An organization setting has no workspace, and a change event needs one: a grant or a taking is recorded in the log of the
workspace the person was on (or their first live, not archived one), as the organization's password is.

### The search reads more with people (bench, step 6)
Every search gives each item its effective owner and steward: at four times KB's size on a local Postgres a filtered
search took 890 ms (870 in slice 42), 110 ms under the 1 s bar, which is judged on `dev`'s preview after the merge.

## Help and the example (slice 48, D-100, AD-46)

### A reader's panels still show editing hints
A reader's panels, the help's example among them, still show some hints written for those who can edit, such as "Use the
Note tool…" (noted on 8 December 2026, not decided; `docs/ideas.md`, "Left by slice 48").

### The example window shares the browser's folds
Which folds of a panel are open is remembered per browser (`infomapper:sections-open`), so a fold opened or shut in the
example's window is opened or shut in the person's own pages too. The example's views and last canvases are kept under
its own ids and touch nothing of the person's; its window never writes the side panels' layout.

### English only
The help's topics, the popovers and the example are in English in every workspace, whatever its documentation language
(H1.1).

### The help's figures are drawn at build
A deployment's figures are the ones its build drew from the example's seed: in development they are drawn once per
server process, so a changed seed shows after a restart.

### In the example's window ‹ › stay on one canvas (fix/help-1-content)
The details panel's ‹ › (D-103) keep their steps in the browser's storage, and the example's window writes none: there
they work while the person stays on one canvas, and a page of another canvas (an arrival, a link, another project)
starts with no step before. Help 1's walk-through for "Search, Back and Forward" says so in the example.

### The example's catalog is reached by its address only (fix/help-1-content)
The example's catalog opens for everyone signed in, from "Open in example" on the InfoCatalog topic (its address names
the example's organization); it is never in a person's list of catalogs, the landing zone or "All apps", and its page has
no way back to the person's own catalogs (the window is the example's).

### S48-03-figures «the figure in the example window too» times out after the long figure tests (recurring)
In `e2e/slice-48/S48-03-figures.spec.ts`, the test that opens the example's window from the workspace menu, then its
help, then the topic Role-playing dimensions waits for that topic's entry (`help-topic` with `data-topic="roles"`) and
times out after 60 s when it runs right after the file's three long tests (the figures as three people); run alone it
passes. **Twice so far, both locally in part 23:** slice 55's closing (12 December 2026, on `48d1a0a`; three rounds of the
single-file check in CI passed after it) and slice 56's step 3 (13 December 2026, on `c65b282`'s parent; alone it passed).
Not fixed in slice 56 (Łukasz, 13 December 2026): it gets its own `fix/` branch after the tag `slice-56`.
**Not reproduced since** (fix/s48-03-figures-timeout, 13 December 2026, on `df86a8b`): the single-file check with three
rounds (run 49078961937), the file alone three times and the folder `e2e/slice-48` twice locally, and part 23 in full
locally with `E2E_PAUSE_TRAP=all` all passed; a probe ruled out a click lost before hydration (React replays it). Since
chore/pause-trap-slice-48 the pause trap covers `e2e/slice-48`, so the next occurrence leaves a frozen page's stack, popups
included («Rare page freeze in CI», above). This entry stays open until then.

## Navigation to the canvas (slice 47, D-98)

### A reader's opened card closes again on a fresh page
For reviewers and readers, a collapsed card or a row filter that "Show on canvas" opens is open in the browser only
(Łukasz's A2): a reload, or a fresh page after someone else's change, shows the card as it is stored again.

### A jump's view is kept per browser tab
The views a jump's history entries carry are in the tab's `sessionStorage`, as D-38's places are: a reload keeps the
entries but starts without a selection, and Back onto a jump's entry after a reload restores its view.

### The best canvas is the page's
The canvases a jump compares are the ones the canvas page read: a card another person placed meanwhile counts after the
next fresh page.

## Design 3 (slice 49, D-102, D-103, AD-47)

- **The details panel's ‹ › history is the browser's** (D-103): kept in its local storage per workspace and person, so
  another browser, another computer or cleared site data starts with an empty history. Right after the browser's Back
  or Forward the panel's ‹ may name a step older than what is shown: the two histories are apart on purpose (B9).
- **A frame or a note on another canvas** is checked only when ‹ opens that canvas: when it was deleted meanwhile, the
  canvas opens and says "That frame is no longer on this canvas." (a note: its own arrival's toast).
- **The 12 px rule is measured on the screens ui:check opens** (`npm run ui:check`, "Text under 12 px"): a screen it
  does not open is not measured. It leaves out what scales with the canvas's zoom (cards, lines, their pills), generated
  documents and text under a dialog, a drawer or a pop-over. Two texts stay under 12 px by decision: the drag grip "⋮⋮"
  (11 px) and React Flow's attribution link (9 px, a library's, kept as its licence asks).
- **Upright text** in the bus matrix's heads and "Used by" is drawn with `writing-mode: vertical-rl` turned 180°; a
  head's name is cut with an ellipsis after 160 px (its full name in the tooltip).

## Canvas windows (slice 60)

### Undo while the other window's save is on its way

Undo and Redo work on the person's one history in the workspace (D-59, D-65), from any window (D-105). Each window waits
only for its own saves before an undo (`ui.settled()`, `rowSaves.exclusive`). If the person presses Undo in window B while
a save made in window A is still on its way (a fraction of a second, longer on Postgres), the server undoes the step
before it; A's save then lands as a new step. What the person sees: the toast in B names the step it undid
(«Undone: …»), which is not the change they just made in A; that change stays, and a second Undo takes it back. Nothing is
lost or overwritten (the server orders the writes). Accepted for slice 60 (Łukasz, 16 December 2026).

### Windows opened from another ordinary tab are separate windows

«Open in a new window» names the window after the canvas (`infomapper-canvas-{id}`) and finds it again by that name
(D-S9). Browsers find a window's name only among the windows one tab opened: a canvas window opened from the first tab
and the same canvas's window opened from a second ordinary tab of the browser are two windows. What the person sees: a
second window of the same canvas instead of the first one coming forward. Both follow each other's changes (the signal
is per browser and workspace, AD-48). A canvas window that the person sent to another page keeps its name; opening its
canvas again takes it back to the canvas (asking first if it has unsaved text). Accepted for slice 60 (D-S9).

### The refresh's cost online

Each stored change in one window makes every other window of the workspace read its page again (300 ms after the last
signal, AD-48): on the canvas page that is the whole page's server read, about 0.2 s of server time on the demo and 0.6 s
on Performance test on `dev`'s preview (S29-08). Card moves, which never refreshed a page before, now refresh the other
windows. AC-3's «about a second» held on CI's dev server (0.5 to 1.7 s from the stored write, S60-03 and S60-04); online
on a large model it may take longer. A reference figure, no bar (slice 60, R3).


## The model export (slice 61)

### The whole file is made in the server's memory

The export makes its text whole on the server before it streams it (`readModelExport`, `textStream`): the snapshot, the
file's object and its YAML or JSON text are held together for a moment. Performance test's file is 470 KB of YAML (155 ms
in Node, `scripts/bench-model-export.ts`); a workspace ten times larger would hold a few tens of MB for a second. No
incremental writer unless a bar is missed (The slice cycle, 6).

### A schema validator is not part of the app

The format's JSON Schema is generated from its Zod description (`ModelV1`); the tests validate a file with that
description, not with a JSON Schema validator (none is a dependency; the Ajv in the tree is ESLint's, version 6, without
draft 2020-12). A reader who validates with a JSON Schema tool uses its own.

### `changed_at` without a change log

A workspace whose model was written without change log entries (a seed, the help's example) gets `changed_at` from the
newest `updated_at` of the file's rows: a delete there leaves no trace in it. Every write through the app writes its
entries (AD-13), so this holds only for seeded data.

## Any AI tool and the pages' policy (slice 69, D-114, AD-54)

- **Outside AI tools do not reach the Vercel preview.** Vercel's protection answers with its own sign-in before the app's `/mcp`. The one way
  through is a secret that opens every deployment, which is not given to a tool, and the protection is not taken off `dev`'s address, since KB
  is behind it (D-S2). Outside tools work on the laptop now, and online with production.
- **Ready examples nobody has tried in the real tool yet:** Claude Code's command and VS Code's entry, and «Any tool»'s address and header in a
  real tool (S69-06 connects with the official MCP client, using only what the dialog shows). Łukasz tried Claude Desktop's entry in slices 65
  and 69, and it works; Claude Code and VS Code were not on their PATH (`docs/prd/slice-69-acceptance.md`, section 15).
- **What no test covers of the policy:** the Vercel preview (Łukasz checked it by hand on 26 December 2026, and Vercel's own toolbar, which the
  policy blocks, is off there: D-S8); printing and saving a PDF through the
  browser's own dialog; a real failure of the root layout; Safari itself (only WebKit) and most of the app in Firefox and WebKit (the on-demand
  spec opens a few pages there); a browser with extensions, which may add scripts the policy blocks.
- **Next.js's own error page,** made at build time for when the server cannot make a page at all, has no nonce: the browser blocks its scripts
  and logs it. The page shows its text and its «Reload» works (`e2e/slice-29/S69-smoke-policy.spec.ts`).

### Pages are usable about 0.1 s later because of the nonce

**Measured** (26 December 2026, a production build in CI, the demo, Chromium with a profile on disk, medians of 12 loads after 4 discarded):

| Page | Usable without a nonce | with it | Functions compiled during the load, without | with |
| --- | --- | --- | --- | --- |
| Workspace home | 220 ms | 300 ms | 32 | 1,525 |
| Project home | 197 ms | 282 ms | 32 | 1,746 |
| Canvas | 322 ms | 422 ms | 32 | 2,632 |

An earlier run without a profile on disk gave 90 to 115 ms. The server's time is the same.

**Why.** The two pages have the same scripts, order, preloads and priorities, all from the browser's cache, and nothing loads twice. What differs is
the compiled code the browser keeps between visits: 1,425 KB for the workspace home without a nonce, 62 KB with one, so it compiles most functions
again on each load. In Chromium's source a script's nonce is part of the options kept with its compiled code (`ReferrerScriptInfo`), and V8 compares
those options before it uses compiled code again; our nonce is new on every request, as it must be. That this is the whole cause is our reading of the
source, not proven: a part of the experiment that took the nonce off single kinds of tags did not start, and it was not repeated (Łukasz: one round).

**No simple cure.** The app's own files need no nonce (`'self'` allows them); only Next.js's inline scripts do. But Next.js puts the nonce on both and
its documentation has no switch for it, nor did a search of its issues find this delay. A nonce that stays the same would weaken the policy, and
rewriting Next.js's HTML in the app is no small change. Look again when Next.js offers it, or when it can do without inline scripts.

## The chat «Ask the agent» (slice 70, D-115, AD-55)

- **No test covers the real provider.** Every test answers in its place. So nothing proves the quality of an answer, what a question costs, or
  that the provider's refusals still look as documented.
- **Tried with the real provider so far,** by Łukasz on 27 December 2026, always with Claude Sonnet 5.6 (`docs/prd/slice-70-acceptance.md`, sections 14, 15, 18
  and 19): six questions on the demo data, which cost 0.38 dollars together; the finished chat on the demo data, with links, marks, copies and kept
  conversations; and three questions about his own model on `dev`'s preview. Claude Haiku 5.5 and Claude Opus 5.6 have not been tried.
- **A question about a whole large model reads much.** Three questions about Łukasz's own model, one of them about all of it, used about 1 million tokens,
  repeated ones included; the cost was not read yet. The limit per question (D-T7) counts new reading only.
- **Four of the provider's refusals are recognised by the beginning of its message** (`src/domain/chat/problems.ts`), since status and type do not tell
  them apart: browsers not allowed, the person's own spend limit, a key for a whole organization, a model that needs data retention. When
  the provider changes such a beginning, the person sees its own words, or for the first «The provider does not accept this key». None of the four
  was met in reality.
- **Bringing the main window forward** after a click in the chat works only for the window that opened the chat, and only when it is hidden (another tab in front, or
  minimised); the browser may refuse. The element is selected there either way. A visible window that lies behind the chat is left where it is.
  Tests see one browser's behaviour without a real desktop.
- **Not covered by a test either:** the chat's window in Firefox and Safari; the Vercel preview (Łukasz used the chat there on 27 December 2026: the
  chat, the links, «Show on canvas» and the policy work), where a long conversation needs Supabase's session refreshed; several main windows on several screens.
- **A remembered key stays when a session only runs out.** «Sign out» deletes it; an expired session cannot. It then stays on the device until the same person
  signs in there and signs out or removes it. Signing out in one browser does nothing in another.
- **A remembered key can be read by whoever uses the browser profile.** The browser gives no better place for it; hence the advice of a key with an
  end date and a spend limit.
- **A script that got into the chat's page could still reach the provider,** with a key of its own, since that address must stay open there. The policy keeps other
  scripts out; no other page has the address.
- **On a database without the slice's migration** the chat opens but cannot read: its line in the call log is refused, so it says «InfoMapper could not read the model». The
  migration runs before the variable is turned on (AD-52).
