// The Content Security Policy of every page (slice 69, D-T1): what a page may load, run and talk to. The proxy
// (`src/proxy.ts`) sets it with a new nonce per request; Next.js reads the nonce from the request's header and puts it on its
// own scripts. Pure.
//
// - Scripts: only Next.js's own, by the nonce, and what they load themselves (`strict-dynamic`); no added inline script, no
//   script of another host. `'self'` is for a browser that does not know `strict-dynamic`.
// - Styles: inline too. The canvas, the documents' pages (Paged.js) and React Flow set styles in the element.
// - Images and fonts: the app's own files, the documents' figures (`blob:`, with their fonts as `data:`) and CSS icons.
// - Connections: the app's own server only.
//
// A page that needs more (another host, a frame) is a decision, never a quiet addition here.

export interface PolicyInput {
  /** A new random value per request. */
  readonly nonce: string;
  /** Set only on the development server, whose tools evaluate code and hold a web socket to this host. */
  readonly development?: { readonly host: string | null };
}

const HOST = /^[\w.-]+(:\d+)?$/;

export function contentSecurityPolicy({ nonce, development }: PolicyInput): string {
  const host = development?.host;
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self' data:",
    `connect-src 'self'${host && HOST.test(host) ? ` ws://${host}` : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
