// A module's tab dialog opened by the address (slice 53, D-H7, D-T6): `?dialog={key}` names a key of `TAB_DIALOGS` that a
// tab of this page offers (InfoCube's "bus-matrix"), so the help's "Open in example" can open the bus matrix over a
// canvas. InfoMapper never names the module: the key is the tab action's own. Pure.

/** The address parameter. */
export const DIALOG_PARAM = "dialog";

/**
 * The dialog the address asks for: its key when a tab of the page offers it, else null (no parameter, an empty one, or a
 * key no tab offers here: a bad link opens nothing).
 */
export function dialogArrival(search: string, offered: readonly string[]): string | null {
  const key = new URLSearchParams(search).get(DIALOG_PARAM);
  return key && offered.includes(key) ? key : null;
}

/** The address without the parameter, so a reload or a later visit does not open the dialog again; null when it has none. */
export function withoutDialog(href: string): string | null {
  const url = new URL(href);
  if (!url.searchParams.has(DIALOG_PARAM)) return null;
  url.searchParams.delete(DIALOG_PARAM);
  return `${url.pathname}${url.search}${url.hash}`;
}
