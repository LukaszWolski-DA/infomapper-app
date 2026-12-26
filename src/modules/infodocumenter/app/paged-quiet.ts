// A layout's pages stop watching their size (slice 26; shared with the print view since fix/print-view-observers).
// Paged.js 0.4.3 keeps a `ResizeObserver` on each page after a layout that checks it for underflow again, which on pages
// moved into view or zoomed walks a flow that has ended, and throws.

/** What this reads of Paged.js's chunker: its pages, each with the method that ends its watching. */
export interface PagedChunkerPages {
  pages?: { removeListeners(): void }[];
}

/** Call it once a layout is done (or stopped), and before its pages go. */
export function quietPages(chunker: PagedChunkerPages): void {
  for (const p of chunker.pages ?? []) {
    try {
      p.removeListeners();
    } catch {
      // a page already gone
    }
  }
}
