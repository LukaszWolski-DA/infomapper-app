// Whether a request comes from a page of another site (slice 65; its own file since slice 70, shared by the agents' two
// doors): the browser says so in `Origin`, which a page cannot change. A client that is no browser sends none.

/** Whether the request names an origin that is not this host. */
export function foreignOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin === null) return false;
  const host = URL.canParse(origin) ? new URL(origin).host : null;
  return host === null || (host !== request.headers.get("host") && host !== request.headers.get("x-forwarded-host"));
}

/**
 * Whether the request was surely sent by a page of this very origin (slice 70): `Origin` is there and is this host, and
 * where the browser says how the two sites relate (`Sec-Fetch-Site`), it says "same-origin".
 */
export const ownOrigin = (request: Request): boolean =>
  request.headers.get("origin") !== null && !foreignOrigin(request) && (request.headers.get("sec-fetch-site") ?? "same-origin") === "same-origin";
