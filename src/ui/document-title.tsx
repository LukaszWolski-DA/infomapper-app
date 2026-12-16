"use client";

// A page's title in the browser's tab and window (slice 60, D-S5, D-T3): every canvas page says «{canvas} · InfoMapper»,
// so a canvas window (and an ordinary tab) tells which canvas it shows. Set from the page's own data, so a rename's fresh
// page renames the title and nothing is read twice; the app's title comes back when the page goes. The server's HTML
// keeps the root layout's «InfoMapper» until the page runs.

import { useEffect } from "react";

/** The root layout's title (`src/app/layout.tsx`), shown by every other page. */
export const APP_TITLE = "InfoMapper";

/** A canvas page's title. */
export const canvasTitle = (canvas: string): string => `${canvas} · ${APP_TITLE}`;

export function DocumentTitle({ title }: { title: string }) {
  useEffect(() => {
    document.title = title;
    return () => {
      document.title = APP_TITLE;
    };
  }, [title]);
  return null;
}
