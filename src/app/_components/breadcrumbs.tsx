// The navigation row under the top bar (D-38, prototype navigation bar). Back and Forward at its left end (slice 6b,
// D-38, `HistoryNav`), on every page with the row; after InfoCatalog's "Open in InfoMapper", "← Back to InfoCatalog"
// follows them (slice 39, `CatalogBack`); canvas pages put the view-state bar at its right end (`children`, slice 6a,
// D-39); the row's height never changes. Slice 49 (S49-04, LF-17): the path is the top bar's alone ("one path"), so the
// row has no crumbs any more; a workspace page's trail (Documentation › the document) is in the top bar's path.

import { type ReactNode } from "react";
import type { ShellData } from "../_lib/shell";
import { CatalogBack } from "./catalog-back";
import { HistoryNav } from "./history-nav";

/** A workspace page's own parts after the workspace (slice 25: Documentation › the document), in the top bar's path. */
export type Trail = readonly { label: string; href: string }[];

export function Breadcrumbs({ shell, children }: { shell: ShellData; children?: ReactNode }) {
  return (
    <nav
      aria-label="Back and Forward"
      data-testid="nav-breadcrumbs"
      // contained (slice 6a, S6A-09): a chip coming or going lays out this row only, not the page with the canvas's
      // cards; a static property on the row's own element (AD-24 rule 4), its height fixed anyway
      className="flex h-8 min-w-0 flex-none items-center gap-1.5 overflow-hidden border-b border-im-line bg-im-surface px-2 text-xs [contain:strict]"
    >
      <HistoryNav />
      {/* slice 39 (S39-05): after "Open in InfoMapper", the way back to the catalog */}
      <CatalogBack workspaceId={shell.workspace.id} />
      {children}
    </nav>
  );
}
