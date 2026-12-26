// The window of the chat «Ask the agent» (slice 70): one named window per workspace, found again without loading it, as a
// canvas's window is (`canvas-window.ts`). Its address is always loaded in full, so its page has its own policy.

/** The window of one workspace's chat (within the windows one tab opened). */
export const chatWindowName = (workspaceId: string): string => `infomapper-agent-${workspaceId}`;
/** Narrow, to stand beside the model. */
export const CHAT_WINDOW_FEATURES = "popup=yes,width=560,height=860";
export const chatHref = (workspaceId: string): string => `/w/${workspaceId}/ask`;

export const CHAT_WINDOW_TEXTS = {
  button: "Ask the agent",
  tooltip: "Ask about this model in a window of its own",
  blocked: "Your browser blocked the window. Allow pop-up windows for InfoMapper, then try again.",
} as const;

/** The window's title; without a name where the person may not see it. */
export const chatTitle = (workspace: string | null): string => (workspace === null ? "Ask the agent · InfoMapper" : `Ask the agent – ${workspace} · InfoMapper`);

/** On the window's page while the person may ask in it: whose window it is. */
export const CHAT_PERSON_ATTRIBUTE = "data-chat-person";

/** Whether the window shows this workspace's chat, for this person, ready to go on; another site's window cannot be read. */
function showsChat(w: Window, href: string, personId: string): boolean {
  try {
    return w.location.pathname === href && w.document.querySelector(`[${CHAT_PERSON_ATTRIBUTE}]`)?.getAttribute(CHAT_PERSON_ATTRIBUTE) === personId;
  } catch {
    return false;
  }
}

/**
 * Opens the workspace's chat window, or brings the open one forward as it is; says so with `say` only when the browser
 * blocked it. A window that shows another page, another person's chat, or that nobody may ask in (signed out, turned off) is
 * loaded again: someone else may have signed in, or it may be on by now.
 */
export function openChatWindow(workspaceId: string, personId: string, say: (text: string) => void, open: Window["open"] = window.open.bind(window)): boolean {
  const href = chatHref(workspaceId);
  let w: Window | null = null;
  try {
    w = open("", chatWindowName(workspaceId), CHAT_WINDOW_FEATURES);
  } catch {
    w = null;
  }
  if (!w) {
    say(CHAT_WINDOW_TEXTS.blocked);
    return false;
  }
  try {
    if (!showsChat(w, href, personId)) w.location.href = new URL(href, window.location.origin).href;
    w.focus();
  } catch {
    // nothing more this page may do with it
  }
  return true;
}
