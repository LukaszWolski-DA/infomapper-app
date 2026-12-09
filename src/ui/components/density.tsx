"use client"

// Slice 49 (S49-02, step 3; D-102 as proposed): one panel-wide density. A details panel draws its fields and drop-downs
// at 28 px with 12.5 px text, its segmented controls across its width, its sections' heads 13 px semibold with a
// hairline and their counts as chips; a page keeps 32 px and its own look. The details panel (the inspector) wraps its
// body in `PanelDensity`; the shared controls read it, so no panel passes a size of its own. InfoDocumenter's editor and
// every page stay "page" (Łukasz: InfoDocumenter keeps its layout).
import * as React from "react"

export type Density = "page" | "panel"

const DensityContext = React.createContext<Density>("page")

/** The density of the controls here: "panel" inside a details panel, else "page". */
export const useDensity = (): Density => React.useContext(DensityContext)

/** Everything inside is drawn at a page's density again: a dialog opened from a panel (React's context passes portals). */
export function PageDensity({ children }: { children: React.ReactNode }) {
  return <DensityContext.Provider value="page">{children}</DensityContext.Provider>
}

/** Everything inside is drawn at the details panel's density. */
export function PanelDensity({ children }: { children: React.ReactNode }) {
  return <DensityContext.Provider value="panel">{children}</DensityContext.Provider>
}
