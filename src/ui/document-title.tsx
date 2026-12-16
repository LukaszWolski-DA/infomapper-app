"use client";

// A page's title in the browser's tab and window (slice 60, D-S5, D-T3): every canvas page says «{canvas} · InfoMapper»,
// so a canvas window (and an ordinary tab) tells which canvas it shows. Set from the page's own data, so a rename's fresh
// page renames the title and nothing is read twice; the app's title comes back when the page goes. The server's HTML
// keeps the root layout's «InfoMapper» until the page runs. Next.js writes the root metadata's `<title>` into the head
// when its metadata arrives, which may be after this page's effect (CI, step 2): while the page is shown, a change of the
// head's title puts the page's back (a `MutationObserver` on `<head>` only; nothing renders).

import { useEffect } from "react";
import { APP_TITLE } from "./titles";

export function DocumentTitle({ title }: { title: string }) {
  useEffect(() => {
    const keep = () => {
      if (document.title !== title) document.title = title;
    };
    keep();
    const watch = new MutationObserver(keep);
    watch.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => {
      watch.disconnect();
      document.title = APP_TITLE;
    };
  }, [title]);
  return null;
}
