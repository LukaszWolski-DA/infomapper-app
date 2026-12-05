# Entries to append to ideas.md (after slice 46)

Collected after `ideas-to-append.md` was handed over with slice 46's PRD (5 December 2026, SHA-256 `f576957b…`). That
file stays as it was handed over; these entries go into a later slice's hand-over or straight into `docs/ideas.md`.
Each needs a decision before it is built.

## Łukasz's notes from working on KB, continued (5 December 2026)

Numbered after the notes of 3 to 5 December (1 to 12); Łukasz gave them as 12 and 13.

13. **From a model check to the object on the canvas, and "Show on canvas" in every panel.** Łukasz: when the project
    home's model checks (D-75) list a problem, a click should select the object on the canvas at once. And as he often
    jumps between objects, the right panel should always have a **"Show on canvas"** button that moves the view to the
    object, so he sees at once what it is about.
    - *To check first:* what a check line's click does today. D-75: "Each opens what it names"; "a line without a
      canvas that shows its entities opens the project's first canvas"; slice 4a's rule that a go-to link to an element
      whose card is not on the open canvas opens its panel only. Łukasz's experience suggests the object is not
      selected or not brought into view.
    - **The idea:** a check line opens the canvas that shows the object (the one with most of it, as slice 4b-2's rule
      for requirements, item 23), selects it, centres it and flashes it (as a found attribute's row, D-72); a row-level
      object (an attribute, a column) shows its row, opening a collapsed card or a row filter as the search does.
    - **"Show on canvas"** at the top of every element panel (entity, attribute, source table, column, mapping,
      relationship, fact, dimension, requirement card): on this canvas, centre, select and flash it; not on this canvas,
      the panel's existing "Add to this canvas" stays, and the button offers the canvases that show it (the panel's
      canvas list) to open there. A move of the view only: no undo step, a place in the history (D-38) as other
      navigation.
    - Open: whether "Show on canvas" also zooms (to a readable zoom when the view is far out), and a keyboard shortcut.

14. **Examples behind the app's terms, and an example model to learn from.** Łukasz: the app's terms (Direct copy,
    Transformation, …) as small links to a worked example on a page of its own; and a simple example model (4–5
    entities, a few sources, use cases from the database model through the LDM to InfoCube) that the examples point to.
    - **Terms that would get a link** (a first list): a mapping's kinds (Direct copy, Transformation; InfoCube's
      Lookup), a calculated attribute, a business key, a foreign key copy and "Stop following", a relationship's
      cardinality and roles, mapping statuses and four-eyes, changes to resolve, classifications (BK, PII, TECH, Link
      key…), stereotypes, a fact's type, grain, additivity (Additive, Semi-additive, Non-additive), a dimension's SCD
      type, unknown member, outrigger, junk dimension, aggregate and factless fact, coverage.
    - **The link:** a small "?" or "Example" next to the term in the panel (the segmented control's label, a section's
      title), opening the help page in a new tab (*assumption*), never a modal over the work.
    - **The example model:** the demo's "Retail Co – DWH" already has a logical model, sources and a Sales star with
      Order date and Ship date (slices 15b to 22): step 1 of such a slice checks whether it covers the use cases or a
      small new one is clearer (Łukasz suggests 4–5 entities). Each help page shows the case on that model (a
      screenshot or a live link "Open in the example workspace", read only for the reader).
    - Open: where the pages live (inside the app as static pages, or a documentation site), the languages (English,
      Polish, German, as the app's labels), who writes the texts, and how a page stays in step with the app (the
      examples drawn from the demo's seed so a changed rule shows).
