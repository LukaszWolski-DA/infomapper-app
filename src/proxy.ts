// Runs before every page request:
// - the measurement-only production build (AD-31) answers this machine only;
// - optimistic session check: without a session cookie, every page except /sign-in and the links' pages (slice 33:
//   /invite/… and /reset/…) redirects there
//   (the real check, user exists and development only, runs on the server in getSession(): a signed cookie,
//   a known user, development only; slice 8);
// - remembers the last used workspace and project per workspace (AD-07) in preference cookies: on page loads only,
//   and only when the value changes. A cookie written during a server action makes Next.js refresh the page
//   (x-action-revalidated), so writing them on every request refreshed every page after every action, even a
//   refused one (this made S0-08 flaky).
// - a canvas thumbnail's drawing (slice 12b, PRD P5) is not a page: without a session cookie it answers 401 instead of
//   the redirect (an image cannot follow it), and it remembers nothing, so its cached answer carries no cookie.
// - on Postgres (slice 29, step 3): the session is Supabase's. `getClaims()` checks it (locally, ES256) and refreshes an
//   expired one, writing its cookies on the response (`@supabase/ssr`), as Supabase's guide does; without a valid one a
//   page redirects to /sign-in. A thumbnail's path is never refreshed (F9, AD-32: its answer carries no `Set-Cookie`):
//   it only needs the cookie to be there, and its route checks the session itself. A refresh during a server action
//   (about once an hour) refreshes the page, as the preference cookies would.
// - every page carries the Content Security Policy (slice 69, D-T1; `src/domain/csp.ts`) with a new nonce: on the answer
//   for the browser and on the request for Next.js, which puts the nonce on its scripts. A resource (a drawing, an
//   export's file) and the agents' endpoint are no pages and carry none.

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEV_SESSION_COOKIE } from "@/app/_lib/dev-session";
import { isSupabaseAuthCookie, supabaseConfig } from "@/app/_lib/supabase-config";
import { isLocalHost, isMeasurementBuild } from "@/data/local/measure-mode";
import { isPostgresMode } from "@/data/mode";
import { EXAMPLE_WORKSPACE_ID } from "@/data/example/workspace-id";
import { contentSecurityPolicy } from "@/domain/csp";
import {
  idsFromPath,
  LAST_PROJECTS_COOKIE,
  LAST_WORKSPACE_COOKIE,
  preferenceCookieOptions,
  rememberProject,
} from "@/app/_lib/preferences";

/**
 * An invitation's or a reset's link (slice 33, Q10, F12): public pages, outside the app, passed without a session in both
 * modes, as `/sign-in` is; on Postgres without `getClaims` (their actions write the session's cookies themselves) and
 * without the preference cookies.
 */
const LINK_PATH = /^\/(invite|reset)\/[^/]+$/;

/**
 * Slice 65: the agents' endpoint, this path only. No cookie stands for an agent: the route checks the request's own token
 * (`agentSession`), and answers 404 while `INFOMAPPER_AGENT_READ` is unset.
 */
const AGENT_PATH = "/mcp";

/** A thumbnail's drawing (`/w/{workspaceId}/thumbnail/{canvasId}`). */
const THUMBNAIL_PATH = /^\/w\/[^/]+\/thumbnail\/[^/]+$/;

/** Slice 41: InfoCatalog's export, a file the page fetches (AD-32's rule for a resource, as a thumbnail). */
const EXPORT_PATH = /^\/catalog\/export$/;

/** Slice 48: a help topic's figure, a file the help page fetches (the same rule). */
const HELP_FIGURE_PATH = /^\/help\/figure\/[^/]+$/;

/** Slice 61: the model export (`/w/{workspaceId}/model-export`), a file the dialog fetches (the same rule). */
const MODEL_EXPORT_PATH = /^\/w\/[^/]+\/model-export$/;

/**
 * Slice 62: the model import's files (`GET /w/{workspaceId}/model-import`), fetched by its dialog (the same rule); its
 * upload (POST, the same path) goes through as the source import's does.
 */
const MODEL_IMPORT_PATH = /^\/w\/[^/]+\/model-import$/;

const POLICY = "content-security-policy";

/** A new policy for one request. */
const newPolicy = (request: NextRequest): string =>
  contentSecurityPolicy({
    nonce: Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64"),
    ...(process.env.NODE_ENV === "development" ? { development: { host: request.headers.get("host") } } : {}),
  });

/** Lets the request through, with the policy for Next.js on it (none for a resource) and the request's cookies as they are now. */
function pass(request: NextRequest, policy: string | null): NextResponse {
  const headers = new Headers(request.headers);
  // never the caller's own: Next.js would put its nonce on the page's scripts
  if (policy) headers.set(POLICY, policy);
  else headers.delete(POLICY);
  return NextResponse.next({ request: { headers } });
}

export async function proxy(request: NextRequest) {
  if (isMeasurementBuild() && !isLocalHost(request.headers.get("host"))) return new NextResponse("Not found", { status: 404 });
  const { pathname } = request.nextUrl;
  if (pathname === AGENT_PATH) return NextResponse.next();
  // a resource the page fetches: 401 without a session, never the sign-in page; no preference cookies
  const thumbnail = THUMBNAIL_PATH.test(pathname) || EXPORT_PATH.test(pathname) || HELP_FIGURE_PATH.test(pathname) || MODEL_EXPORT_PATH.test(pathname) || (MODEL_IMPORT_PATH.test(pathname) && request.method === "GET");
  const policy = thumbnail ? null : newPolicy(request);
  const response = await answer(request, thumbnail, policy);
  if (policy) response.headers.set(POLICY, policy);
  return response;
}

async function answer(request: NextRequest, thumbnail: boolean, policy: string | null): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  if (pathname === "/sign-in" || LINK_PATH.test(pathname)) return pass(request, policy);
  if (isPostgresMode()) return postgresProxy(request, thumbnail, policy);
  if (!request.cookies.has(DEV_SESSION_COOKIE)) return thumbnail ? new NextResponse(null, { status: 401 }) : NextResponse.redirect(new URL("/sign-in", request.url));
  return withPreferences(request, pass(request, policy), thumbnail);
}

/** On Postgres: Supabase's session, refreshed and checked here; the thumbnail's path untouched (F9). */
async function postgresProxy(request: NextRequest, thumbnail: boolean, policy: string | null): Promise<NextResponse> {
  if (thumbnail) {
    return request.cookies.getAll().some((c) => isSupabaseAuthCookie(c.name)) ? pass(request, null) : new NextResponse(null, { status: 401 });
  }
  const { url, publishableKey } = supabaseConfig();
  let response = pass(request, policy);
  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = pass(request, policy);
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    const redirect = NextResponse.redirect(new URL("/sign-in", request.url));
    // the cookies Supabase cleared or replaced go with the redirect
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }
  return withPreferences(request, response, false);
}

/** The preference cookies (AD-07), on page loads only and only when they change. */
function withPreferences(request: NextRequest, response: NextResponse, thumbnail: boolean): NextResponse {
  if (thumbnail || request.method !== "GET" || request.headers.has("next-action")) return response;
  const { workspaceId, projectId } = idsFromPath(request.nextUrl.pathname);
  // slice 48 (step 2c): the help's example is never the person's last workspace or project; its window leaves them alone
  if (workspaceId === EXAMPLE_WORKSPACE_ID) return response;
  if (workspaceId && request.cookies.get(LAST_WORKSPACE_COOKIE)?.value !== workspaceId) {
    response.cookies.set(LAST_WORKSPACE_COOKIE, workspaceId, preferenceCookieOptions);
  }
  if (workspaceId && projectId) {
    const before = request.cookies.get(LAST_PROJECTS_COOKIE)?.value;
    const value = rememberProject(before, workspaceId, projectId);
    if (value !== before) response.cookies.set(LAST_PROJECTS_COOKIE, value, preferenceCookieOptions);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico$).*)"],
};
