/** The workspace home's Metadata conventions tab (slice 23). */
export const CONVENTIONS_TAB = "conventions";
export const workspaceHref = (workspaceId: string, tab?: string) =>
  `/w/${workspaceId}${tab ? `?tab=${encodeURIComponent(tab)}` : ""}`;
export const projectHref = (workspaceId: string, projectId: string) => `/w/${workspaceId}/p/${projectId}`;
export const canvasHref = (workspaceId: string, projectId: string, canvasId: string) =>
  `/w/${workspaceId}/p/${projectId}/c/${canvasId}`;
/** A document's form, and its page with `view` (slice 25, F27). */
export const documentHref = (workspaceId: string, documentId: string, view?: boolean) => `/w/${workspaceId}/d/${documentId}${view ? "/view" : ""}`;
/** The workspace home's Documentation tab (slice 25). */
export const DOCUMENTATION_TAB = "docs";

/** Slice 70: a workspace's page with the person's «Access tokens…» open, for the chat's window, which cannot open it itself. */
export const OPEN_PARAM = "open";
export const OPEN_TOKENS = "access-tokens";
export const accessTokensHref = (workspaceId: string) => `${workspaceHref(workspaceId)}?${OPEN_PARAM}=${OPEN_TOKENS}`;

/** Slice 54 (D-P1 (b)): the start page for everyone signed in ("All apps"); `/` alone keeps D-91's rule after sign-in. */
export const START_PAGE_HREF = "/?to=apps";
/** Slice 54 (D-P5): "What InfoLabs does today, and what comes next". */
export const PORTFOLIO_HREF = "/infolabs";
