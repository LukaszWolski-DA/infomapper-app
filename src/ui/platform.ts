// The modifier that adds an item to the canvas's selection or takes it out (slice 63, N1, AC-1; D-T4): Shift
// everywhere; Ctrl on Windows and Linux, Cmd on a Mac, as in Explorer and Enterprise Architect. On a Mac Ctrl+click
// stays the toolbox (D-19): the browser fires `contextmenu` for it, which the canvas turns into the toolbox, so a Ctrl
// press on a Mac must not toggle. The platform is read once per page.

/** The modifier keys of a pointer or mouse event. */
export interface Modifiers {
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}

/** Whether a press adds to (or takes from) the selection: Shift, or Cmd on a Mac, or Ctrl elsewhere. Pure. */
export const addsToSelection = (e: Modifiers, mac: boolean): boolean => e.shiftKey || (mac ? e.metaKey : e.ctrlKey);

/** A Mac (or an iPad, iPhone) by the browser's own platform word; false outside a browser. */
export function isMacPlatform(nav: { userAgentData?: { platform?: string }; platform?: string } | undefined = typeof navigator === "undefined" ? undefined : (navigator as never)): boolean {
  if (!nav) return false;
  const platform = nav.userAgentData?.platform || nav.platform || "";
  return /mac|iphone|ipad|ipod/i.test(platform);
}

let mac: boolean | null = null;
/** The canvas's one test: `addsToSelection` with this browser's platform. */
export const selectionModifier = (e: Modifiers): boolean => addsToSelection(e, (mac ??= isMacPlatform()));
