// A canvas in a window of its own (slice 60, D-S3, D-S4, D-S9; D-T2): one named window per canvas, for a second screen.
// The window is the full canvas page at the canvas's own address, so it opens at the canvas's remembered view (D-54,
// D-71: `localStorage`, stored by every window at once). Opening again finds the window by its name without loading
// anything (`window.open("", name)`, as InfoCatalog's details window, AD-43): it comes forward as it is, or is taken back
// to the canvas when it shows another page. `window.open` answers null when the browser blocks it.

import { EXAMPLE_WINDOW_FEATURES, EXAMPLE_WINDOW_TEXTS } from "./example-window";

/** The prefix of every canvas window's name; the rest is the canvas's id. */
export const CANVAS_WINDOW_PREFIX = "infomapper-canvas-";

/** The window of one canvas: every opening of that canvas finds it (within the windows one tab opened, F6). */
export const canvasWindowName = (canvasId: string): string => `${CANVAS_WINDOW_PREFIX}${canvasId}`;

/** Whether a window's name is a canvas window's (the window drops a copied «← Back to InfoCatalog», D-T7). */
export const isCanvasWindowName = (name: string): boolean => name.startsWith(CANVAS_WINDOW_PREFIX) && name.length > CANVAS_WINDOW_PREFIX.length;

/** A window of its own, not a tab, the example's size (D-S4: 1,400 × 900). */
export const CANVAS_WINDOW_FEATURES = EXAMPLE_WINDOW_FEATURES;

export const CANVAS_WINDOW_TEXTS = {
  item: "Open in a new window",
  blocked: EXAMPLE_WINDOW_TEXTS.blocked,
  opened: (canvas: string) => `${canvas} opened in its own window. Changes show in every window of this browser.`,
} as const;

/** What an opening did: a new window, an open one brought forward (taken back to the canvas or not), or none. */
export type CanvasWindowOpening = "opened" | "raised" | "blocked";

/** Whether `pathname` shows the canvas `canvasId` (in any project: `/w/{ws}/p/{project}/c/{canvas}`). */
export const showsCanvas = (pathname: string, canvasId: string): boolean => pathname.endsWith(`/c/${canvasId}`);

/**
 * Opens the canvas's window on `href` (the canvas's address on this origin), or brings its open window forward; says
 * so with `say` (a toast) only when a window opened or the browser blocked it.
 */
export function openCanvasWindow(
  href: string,
  canvas: { id: string; name: string },
  say: (text: string) => void,
  open: Window["open"] = window.open.bind(window),
): CanvasWindowOpening {
  let w: Window | null = null;
  try {
    w = open("", canvasWindowName(canvas.id), CANVAS_WINDOW_FEATURES);
  } catch {
    w = null;
  }
  if (!w) {
    say(CANVAS_WINDOW_TEXTS.blocked);
    return "blocked";
  }
  // a window the browser just made is empty; one of another origin (left for another site) cannot be read
  let at: { href: string; pathname: string } | null = null;
  try {
    at = { href: w.location.href, pathname: w.location.pathname };
  } catch {
    at = null;
  }
  const fresh = at !== null && at.href === "about:blank";
  if (fresh || at === null || !showsCanvas(at.pathname, canvas.id)) {
    try {
      w.location.href = href;
    } catch {
      // nothing more this page may do with it
    }
  }
  try {
    w.focus();
  } catch {
    // a window the browser does not let this page focus still shows the canvas
  }
  if (fresh) say(CANVAS_WINDOW_TEXTS.opened(canvas.name));
  return fresh ? "opened" : "raised";
}
