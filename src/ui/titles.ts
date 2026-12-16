// The browser's titles (slice 60, D-S5): pure, so a server page and a client component read the same words. A server
// page may not call a function of a "use client" file, so they live here, not in `document-title.tsx`.

/** The root layout's title (`src/app/layout.tsx`), shown by every page that is no canvas. */
export const APP_TITLE = "InfoMapper";

/** A canvas page's title, in its tab or its own window. */
export const canvasTitle = (canvas: string): string => `${canvas} · ${APP_TITLE}`;
