// The help's example in its own window (slice 48, step 2c; H5.2): one named window, reused, so the next "Open the
// example" or a topic's "Open in example" (step 3a) loads its place in the same window. The person's own window does not
// navigate, write or change its undo, selection or history. `window.open` answers null when the browser blocks it.

/** The example window's name: every opening reuses it. */
export const EXAMPLE_WINDOW_NAME = "infomapper-example";
/** A window of its own, not a tab: the prototype's size. */
export const EXAMPLE_WINDOW_FEATURES = "popup=yes,width=1400,height=900";

export const EXAMPLE_WINDOW_TEXTS = {
  openExample: "Open the example",
  newWindow: "new window",
  blocked: "The browser blocked the new window. Allow pop-ups for this page, then try again.",
  opened: "The example opened in its own window. Your work here stays as it is.",
  mark: "Example · the same for everyone · read-only",
  markTitle: "The help's example: one model, the same for everyone. Nothing here can be changed or saved.",
} as const;

/**
 * Opens (or reuses) the example window on `href`, a page of the example with its arrival (slice 47's address
 * parameters), and says so (step 3a); answers false and says why when the browser blocked it.
 */
export function openExampleWindow(href: string, say: (text: string) => void, open: Window["open"] = window.open.bind(window)): boolean {
  let opened: Window | null = null;
  try {
    opened = open(href, EXAMPLE_WINDOW_NAME, EXAMPLE_WINDOW_FEATURES);
  } catch {
    opened = null;
  }
  if (!opened) {
    say(EXAMPLE_WINDOW_TEXTS.blocked);
    return false;
  }
  try {
    opened.focus();
  } catch {
    // a window the browser does not let this page focus still shows the example
  }
  say(EXAMPLE_WINDOW_TEXTS.opened);
  return true;
}
