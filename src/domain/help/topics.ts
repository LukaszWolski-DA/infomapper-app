// The help's topics (slice 48, Help 1; D-100; fix/help-1-content): the 22 active topics as Łukasz accepted them in
// `docs/prd/help-1-topics-v2.md` (10 December 2026), word for word but where the app says otherwise (the app wins; every
// change is listed in `docs/prd/fix-help-1-content-acceptance.md`), and the 75 topics still to come with the help slice
// that brings them. Plain text with the help's inline marks (`label`, «message», ⟦code⟧, `inline.ts`): the page renders it
// escaped, as every text of the app. Pure.
//
// `open`: where "Open in example" goes, by keys of the example's seed (`src/data/example/`): the canvas and, for a term,
// the object selected and centred there. The help test checks every key against the seed.

export const HELP_KINDS = ["guide", "term", "module"] as const;
export type HelpKind = (typeof HELP_KINDS)[number];

/** The chapters A–L, in order, with their names (the navigation's headings). */
export const HELP_CHAPTERS = {
  A: "Getting started",
  B: "Sources",
  C: "The logical model",
  D: "Mappings",
  E: "Requirements",
  F: "The canvas and the working layer",
  G: "InfoCube",
  H: "InfoDocumenter",
  I: "Baselines",
  J: "InfoCatalog",
  K: "People, roles and settings",
  L: "A Data Vault 2.0 reading",
} as const;
export type HelpChapter = keyof typeof HELP_CHAPTERS;

/**
 * An object of the example a topic selects: a mapping, a dimensional mapping, an attribute, an entity, a relationship,
 * a source table (fix/help-1-content: `?card=source:`).
 */
export interface HelpTarget {
  t: "map" | "cmap" | "attr" | "entity" | "rel" | "table";
  /** The object's key in the example's seed (`exampleId(key)` is its id). */
  key: string;
}

/** A step of "How to …": a sentence, or a sentence with the choices it offers under it. */
export type HelpStep = string | { readonly text: string; readonly items: readonly string[] };

/** A step of "In the example": what to do, and what the example shows then. */
export interface HelpWalkStep {
  readonly do: string;
  readonly see: string;
}

/** A line of "Rules the app applies": when, and what the app does. */
export interface HelpRule {
  readonly when: string;
  readonly what: string;
}

/** A common mistake (a term, a module) or a thing good to know (a guide): its bold lead-in and its text. */
export interface HelpNote {
  readonly title: string;
  readonly text: string;
}

/** A related topic: an active one by its id, or one still to come by its title in `HELP_SOON`; with a one-line reason. */
export type HelpRelated = { readonly topic: string; readonly why: string } | { readonly soon: string; readonly why: string };

export interface HelpTopic {
  id: string;
  chapter: HelpChapter;
  kind: HelpKind;
  title: string;
  /** An InfoCube topic: its mark in the navigation and the popover. */
  cube?: true;
  /** The lead: one or two sentences, plain text without marks (also the "?" popover's text). */
  short: string;
  /** "Why it matters" (a guide), "The problem" (a term), "What it is for" (a module). */
  problem: string;
  /** The box after it: "Rule of thumb.", "When to switch it on." … and its text. */
  callout: { readonly label: string; readonly text: string };
  /** "How to use it" (a guide, a module), "How to do it in InfoMapper" (a term): numbered steps. */
  how: readonly HelpStep[];
  /** "In the example": a paragraph before the walk-through, where the topic has one. */
  exampleIntro?: string;
  /** "In the example": the numbered walk-through, "do this" → "you see this". */
  walk: readonly HelpWalkStep[];
  /** "Rules the app applies" (a term, a module): when → what the app does. */
  rules?: readonly HelpRule[];
  /** "Common mistakes" (a term, a module) or "Good to know" (a guide). */
  notes: readonly HelpNote[];
  /** "Related topics". */
  related: readonly HelpRelated[];
  /** Where "Open in example" goes (`HelpOpen`). */
  open: HelpOpen;
}

/**
 * Where a topic's "Open in example" goes (fix/help-1-content, step 4), by keys of the example's seed: a canvas, with an
 * object selected or none; the workspace home on a tab; a project's home; the example's catalog with an item open.
 */
export type HelpOpen =
  | { readonly canvas: string; readonly select?: HelpTarget }
  | { readonly home: "overview" | "docs" | "baselines" }
  | { readonly project: string }
  | { readonly catalog: { readonly kind: "entity"; readonly key: string } };

export const HELP_TOPICS: readonly HelpTopic[] = [
  // ---- A. Getting started ----
  {
    id: "a_orgs",
    chapter: "A",
    kind: "guide",
    title: "Organizations and workspaces",
    short: "An organization is your company or client; a workspace inside it holds one model with its own people, roles, settings and baselines.",
    problem:
      "A consultancy models for several clients, a company for several programmes. Each needs its own model, its own team and its own rules, and must never see the others' work. In InfoMapper that boundary is the workspace: people are given a role per workspace, and everything inside it, from the conventions to the baselines, belongs to that one model.",
    callout: { label: "Rule of thumb.", text: "One warehouse or one programme, one workspace. Split into projects inside it, not into more workspaces, when the same model is seen by different audiences." },
    how: [
      "The top bar's path starts with the organization, then the workspace: each name has a menu.",
      "The organization's menu lists your organizations; `Organization settings…` is there for Owners and Admins.",
      "The workspace's menu lists the workspaces of this organization with your role in each, then `Workspace home`, `Help and examples`, `Open the example` and, if you may, `New workspace` with its documentation language.",
      "On the workspace home the tabs are `Overview`, `Documentation` (with InfoDocumenter on), `Baselines (n)`, `People (n)`, `Metadata conventions` and `Settings`.",
      "A banner under the workspace's name says what you may do when you are not an editor, e.g. «You are a reader here: read-only.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's workspace home: Example – Bike rental, in the organization Example, with the line «Client: Example. The help's example: one bike rental model, the same for everyone and read-only. It grows with the app.»" },
      { do: "Read the banner.", see: "«You are a reader here: read-only.»" },
      { do: "Look at the tabs.", see: "`Overview`, `Documentation (1)`, `Baselines (1)`, `People (2)`, `Metadata conventions`, `Settings`: InfoDocumenter is on in the example, and one baseline was signed off." },
      { do: "Open People.", see: "Alex Modeller (Modeler) writes the model, Sam Reviewer (Reviewer) approves it." },
    ],
    notes: [
      { title: "A role is per workspace.", text: "You can be an Owner in one workspace and a Reader in another of the same organization." },
      { title: "An archived workspace is read-only for everyone,", text: "Owners included, until it is restored on its Overview." },
    ],
    related: [
      { topic: "a_projects", why: "inside a workspace" },
      { soon: "Roles", why: "who may do what in a workspace" },
      { topic: "m_baselines", why: "what was signed off" },
      { soon: "Metadata conventions", why: "a workspace's classifications, stereotypes and naming" },
    ],
    open: { home: "overview" },
  },
  {
    id: "a_projects",
    chapter: "A",
    kind: "guide",
    title: "Projects and canvases",
    short: "A workspace holds one model. Projects group canvases, and every canvas shows a part of that same model.",
    problem:
      "One model serves many audiences: the sales team wants its subject area, the developers the star they build, the architects the overview. Copying the model for each of them makes copies that drift apart. In InfoMapper there is only one model; a project is a set of canvases for one audience or delivery, and a canvas is a view: the same entity can stand on many canvases and is still one entity.",
    callout: { label: "Rule of thumb.", text: "Change it once, see it everywhere: rename an attribute on one canvas and every canvas, mapping and document shows the new name." },
    how: [
      "On the workspace home, open a project from its tile; the tile draws the project's own first canvas. `New project` makes one.",
      "On a project's pages the top bar's path ends at the project; its menu switches project, opens `Project home` or makes a new project.",
      "The project home shows its figures, then `Canvases` first, with `+ New canvas` and `Add from another project` beside the heading, then `Model consistency` and `Model checks`.",
      "A canvas opens as a tab above the drawing; its count chip says how many cards it holds. A canvas can belong to several projects.",
      "In the object browser, `Only what this project uses` narrows the list to what the project's canvases show.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The project home of Learn: A Getting started." },
      { do: "Look at Canvases.", see: "One canvas, Overview: logical model." },
      { do: "Switch project with the path's project menu.", see: "Five projects, one per help chapter: Learn: A Getting started, Learn: B Sources, Learn: C The logical model, Learn: D Mappings, Learn: G InfoCube." },
      { do: "Open Learn: D Mappings.", see: "Three canvases, one per topic: Topic: Direct copy, Topic: Transformation, Topic: Several inputs. The entity Customer stands on the overview and on Topic: Direct copy: it is the same Customer." },
    ],
    notes: [
      { title: "Removing a card from a canvas does not delete the object.", text: "It stays in the model and in the object browser; delete it from its panel if you really mean it." },
      { title: "A canvas shared by two projects is one canvas:", text: "moving a card moves it in both." },
    ],
    related: [
      { topic: "a_orgs", why: "where projects live" },
      { topic: "a_panels", why: "finding what a canvas shows" },
      { topic: "a_show", why: "bringing an object onto a canvas" },
      { soon: "Frames", why: "grouping cards on a canvas" },
    ],
    open: { project: "a" },
  },
  {
    id: "a_panels",
    chapter: "A",
    kind: "guide",
    title: "The panels and the object browser",
    short: "On the left the object browser lists the model by Model, Sources, Requirements and Cube; on the right the details panel shows what is selected; at the bottom the status bar sums up the canvas.",
    problem:
      "A real model has hundreds of entities and thousands of columns. You need one place to find anything, whether it is on this canvas or not, and one place to read and change what you found, without opening dialogs.",
    callout: { label: "Rule of thumb.", text: "Left to find, right to read and change, the canvas to see how things connect." },
    how: [
      "The object browser's tabs stand in one row; those that do not fit wait under `More ▾`. The browser remembers the tab you chose.",
      "Concepts group the entities in `Model`, systems and schemas group the tables in `Sources`. A filled dot means the object is on this canvas, a ring that it is on another one. Drag it onto the canvas, or click to add it.",
      "`Search names and fields` finds by name and by field; `Only on this canvas` and `Only what this project uses` narrow the list.",
      "Fold or open every group with the box above the list, or Alt+click a group's heading.",
      "Select a card, a row or a line: the details panel shows its kind (e.g. Entity · Object), its name and its fields. With nothing selected it shows the canvas: `Mapping coverage` and `Model checks`, then its notes and frames.",
      "The status bar counts the canvas's mapped attributes, mappings and drafts, type problems, relationships, covered requirements, open notes and model checks.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The overview, with the entity Rental selected." },
      { do: "Read the details panel's head.", see: "Entity · Link, then Rental: a link between Customer, Bike and Station (its stereotype is Link)." },
      { do: "Look at the object browser's Model tab.", see: "Four concepts, Customer, Rental, Fleet and Stations, with their five entities; the counts in chips." },
      { do: "Switch to Sources.", see: "Four systems: BOOKING with CUSTOMER, STATION, RENTAL and CODE, DOCK_FEED with STATION_STATUS, FLEET (an Excel file) with BIKE and BIKE_MODEL, and WEATHER with DAILY_WEATHER." },
      { do: "Click an empty spot of the canvas.", see: "The details panel shows the canvas: its mapping coverage and its model checks." },
    ],
    notes: [
      { title: "The dot tells where an object is:", text: "filled, on this canvas; ring, on another one; none, on no canvas yet." },
      { title: "Narrowing the left panel hides tabs, not data:", text: "look under `More ▾`." },
    ],
    related: [
      { topic: "a_nav", why: "finding an object and going back" },
      { topic: "a_show", why: "the canvas's model checks" },
      { soon: "Attributes and data types", why: "what an entity's panel holds" },
      { soon: "Importing sources", why: "where the Sources tab's tables come from" },
    ],
    open: { canvas: "overview", select: { t: "entity", key: "entity:rental" } },
  },
  {
    id: "a_nav",
    chapter: "A",
    kind: "guide",
    title: "Search, Back and Forward",
    short: "Find any object by its name or a field, and step back to where you were, also across canvases.",
    problem:
      "Following lineage means jumping: from an attribute to its mapping, to the source column, to another table on another canvas. After three jumps you want to get back without looking for the way.",
    callout: { label: "Rule of thumb.", text: "‹ in the details panel goes back one object; Back above the canvas goes back one jump." },
    how: [
      "Type in `Search names and fields` at the top of the object browser; the matches stay under their concepts or tables.",
      "Click a match to select it; if it is on another canvas, `Show on canvas` takes you there.",
      "‹ and ›, at the right of the details panel's head, go to the object selected before and forward again; their tooltip names it, e.g. «Back to Customer.email (on Overview: logical model)». They switch canvas when they must.",
      "`Back (Alt+←)` and `Forward (Alt+→)`, at the left of the bar above the canvas, step through the jumps: canvases opened, objects shown.",
      "Your browser remembers the panel's steps for this workspace, also after a reload. Each window has its own: the example's window does not change your work's.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The overview, with Customer.email selected." },
      { do: "Type ⟦phone⟧ in Search names and fields.", see: "Customer with its attribute phone in Model; in Sources, CUSTOMER with PHONE." },
      { do: "Click phone, then press ‹ in the panel's head.", see: "Back to Customer.email." },
      { do: "Now press › in the panel's head.", see: "Forward to phone again. (In the example's window the panel keeps its steps only while you stay on one canvas: the example writes none.)" },
    ],
    notes: [
      { title: "The browser's own Back does not add panel steps,", text: "so after it the panel's ‹ may name an older object than the one shown." },
      { title: "Search finds fields too:", text: "an attribute's or a column's name, and aliases, not only object names." },
    ],
    related: [
      { topic: "a_show", why: "bringing what you found into view" },
      { topic: "a_panels", why: "where search and ‹ › stand" },
      { soon: "Dependencies and lineage", why: "following a value from source to report" },
    ],
    open: { canvas: "overview", select: { t: "attr", key: "attribute:customer.email" } },
  },
  {
    id: "a_show",
    chapter: "A",
    kind: "guide",
    title: "Show on canvas and model checks",
    short: "Show on canvas brings any object into view, selected and centred; model checks list what in the model needs attention.",
    problem:
      "A panel, a requirement or a document names an object, but you need to see it with its neighbours. And in a large model gaps hide easily: a dimension without an unknown member, an attribute nobody feeds, a type that does not fit. The app finds them for you; you decide what to do with each.",
    callout: { label: "Rule of thumb.", text: "A check is a question, not an error: close the gap, or keep it on purpose and say why in a note." },
    how: [
      "In any details panel, `Show on canvas` opens a canvas where the object is, selects it and centres it; on another project's canvas the app says «Switched to the project …».",
      "Not on any canvas? The panel says «Not on any canvas.» Drag it from the object browser onto one.",
      "With nothing selected, the details panel lists the canvas's `Model checks`; click one to select its object.",
      "The project home's `Model consistency` and `Model checks` show one line per check with its severity, name and count; High is open, the others open with a click.",
      "The status bar's `Model checks` counts them for this canvas.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Role-playing dimensions, nothing selected." },
      { do: "Read Model checks in the details panel.", see: "One check, on purpose: Dim Date, «no unknown member»." },
      { do: "Click it.", see: "Dim Date is selected and centred." },
      { do: "Press Show on canvas in Dim Date's panel.", see: "The canvas stays; the card is centred again." },
      { do: "Open the project home of Learn: G InfoCube.", see: "The same check, as one line in Model checks: Dimensions without an unknown member; and a second one since FLEET's re-import, Approved feeds over logical attributes not yet covered: Bike.serial_number → Dim Bike.serial_number." },
    ],
    notes: [
      { title: "Checks follow the canvas", text: "in the panel and the project on its home: a check on a card you never placed does not show in this canvas's panel." },
      { title: "A deliberate gap stays a check.", text: "Write a note next to it, so the next reader knows it was a choice." },
    ],
    related: [
      { topic: "a_nav", why: "getting back after a jump" },
      { topic: "unknown", why: "the example's unknown member check" },
      { soon: "Focus and the layers", why: "seeing only what an object touches" },
    ],
    open: { canvas: "roles" },
  },
  {
    id: "a_help",
    chapter: "A",
    kind: "guide",
    title: "Help, the \"?\" and the example",
    short: "A ? next to a label explains it in a sentence; its page explains it in full; Open in example shows it in a worked model that opens in a window of its own.",
    problem:
      "A definition alone rarely shows how a feature is used. Help in InfoMapper is built on one example, a bike rental, that uses every feature once, the same for everyone and read-only, so that what you read and what you see match.",
    callout: { label: "Rule of thumb.", text: "Read the ?, open the page when you need the how, open the example when you need to see it." },
    how: [
      "Click a ? next to a label (e.g. `How the value is carried`) or a module (e.g. `InfoCube` in Settings): a sentence and `See example →`.",
      "`Help` in the top bar, or `Help and examples` in the workspace's menu, opens the pages by chapter, A to L; topics still to come are greyed with the help slice that brings them.",
      "`Open in example` opens the example in a new window, on the topic's own place. The bar says «Example · the same for everyone · read-only».",
      "`← Back to work` or Esc closes the help; your canvas, selection and undo are as they were.",
      "If nothing opens: «The browser blocked the new window. Allow pop-ups for this page, then try again.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Direct copy, with CUSTOMER.FIRST_NAME → Customer.first_name selected." },
      { do: "Click the ? next to How the value is carried.", see: "Direct copy and Transformation, each with its sentence." },
      { do: "Try to change the status.", see: "The buttons are greyed: you are the example's Reader." },
      { do: "Close the example's window.", see: "Your own work is as you left it." },
    ],
    notes: [
      { title: "The example grows with the app:", text: "every new feature brings its topic and its place in the example." },
      { title: "One example window is reused:", text: "the next Open in example goes to the same window." },
    ],
    related: [
      { topic: "a_orgs", why: "the example is a workspace of its own" },
      { topic: "direct", why: "the term this topic's example shows" },
      { topic: "transform", why: "the other way a value is carried" },
      { topic: "m_infocube", why: "on in the example for everyone" },
    ],
    open: { canvas: "direct", select: { t: "map", key: "mapping:customer.FIRST_NAME>customer.first_name" } },
  },

  // ---- C. The logical model ----
  {
    id: "calc",
    chapter: "C",
    kind: "term",
    title: "Calculated attribute",
    short: "An attribute whose value is computed from other attributes of the same entity, not taken from a source.",
    problem:
      "Some values exist in no source column: a rental's duration follows from its start and end, a price per kilometre from the price and the distance. If you map such an attribute from a source anyway, or leave it unmapped, the model hides where its value comes from, and the coverage of a requirement that needs it looks wrong.",
    callout: { label: "Rule of thumb.", text: "If you can write the value as a formula over the entity's own attributes, calculate it; if a source already holds it, map it. Never both." },
    how: [
      "Select the attribute. Under `Calculated from`, choose `Calculate from attributes…`.",
      "Pick its inputs among the same entity's attributes (an attribute calculated from this one cannot be chosen: no cycles). `Add inputs…` adds more later.",
      "Write the rule. Plain words or standard SQL, platform-neutral.",
      "Read the line under the rule: «Every input is mapped.» or «Not yet: … is not mapped.» An input that is itself calculated counts through its own inputs.",
      "On another entity, `Used by` lists the attributes calculated from this one.",
      "`Stop calculating` makes it a plain attribute again.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Calculated attribute, Rental.duration_min selected." },
      { do: "Read Calculated from.", see: "Two inputs, start_time and end_time, and the rule ⟦DATEDIFF(minute, start_time, end_time)⟧." },
      { do: "Read the line under it.", see: "«Every input is mapped.» Both inputs come from RENTAL by direct copy, approved." },
      { do: "Look at the row on the card.", see: "An ⟦=⟧ mark and a square instead of the round dot; the mark's tooltip says «Calculated: DATEDIFF(minute, start_time, end_time)»." },
      { do: "Look at Fact Rental.price_per_km on the same canvas.", see: "The same idea one level up: ⟦price / NULLIF(distance_km, 0)⟧, calculated inside the fact." },
    ],
    rules: [
      { when: "An input is not mapped", what: "«Not yet: … is not mapped.»; requirement coverage treats the attribute as not covered" },
      { when: "The attribute is also mapped or fed directly", what: "«It is also mapped directly. Keep one way to get its value: the calculation or the mapping.»" },
      { when: "You pick inputs", what: "Only attributes of the same entity; one calculated from this attribute is shown done and cannot be chosen" },
      { when: "An input is deleted", what: "It leaves the calculation in the same step; the line names what is still missing, or with no input left: «Choose the attributes it is calculated from.»" },
      { when: "A document is made", what: "The data dictionary's column `Calculation` prints the rule (turn it on in the section's options)" },
    ],
    notes: [
      { title: "Calculated and mapped.", text: "Two ways to the same value will disagree one day; the app warns, keep one." },
      { title: "Inputs from another entity.", text: "A calculation reads its own entity only. Bring the value over first: a relationship and a foreign key copy, or calculate in a dimension or fact in InfoCube." },
      { title: "A dialect in the rule.", text: "⟦DATEDIFF(minute, …)⟧ is widely understood; ⟦NVL⟧ or ⟦ISNULL⟧ ties the model to one database: say \"the first non-empty of …\" or use ⟦COALESCE⟧." },
    ],
    related: [
      { topic: "keys", why: "bringing another entity's value over" },
      { topic: "transform", why: "computing a value from a source instead" },
      { topic: "measures", why: "ratios calculated inside a fact" },
      { soon: "Coverage and its reasons", why: "how a calculation counts for a requirement" },
    ],
    open: { canvas: "calc", select: { t: "attr", key: "attribute:rental.duration_min" } },
  },
  {
    id: "keys",
    chapter: "C",
    kind: "term",
    title: "Keys and foreign key copies",
    short: "A primary key identifies a row; a business key is how the business recognises it; a foreign key is a copy of another entity's key that follows its original.",
    problem:
      "A reference between entities only works if the foreign key has the same type as the key it points to. Typed by hand, the two drift apart the first time someone widens the key. And a database's surrogate id is not what the business uses to find a customer: you need to know which attribute is the business key.",
    callout: { label: "Rule of thumb.", text: "Never type a foreign key: copy the key. The copy then follows its original's type for you." },
    how: [
      "In the attribute's `Flags`, mark `Primary key`, `Business key`, `Foreign key`, `Personal data` or `Can be empty`.",
      "To make a foreign key, use `Copy` in the key's row menu, then `Paste attribute “…”` in the other entity's card menu. A copy of a primary key is flagged `Foreign key` at once.",
      "The copy's panel says `Copied from` with a link to its original; the original's panel lists its `Copies`.",
      "The copy follows its original's data type, length, precision and scale, and `Personal data`: they are read-only on the copy, and a change on the original reaches every copy in the same step.",
      "`Stop following` makes the copy independent, e.g. when it is deliberately of another type.",
      "Draw the relationship between the two entities; for two references to the same entity give each its role.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Keys and copies, Bike.model_code selected." },
      { do: "Read the note under its name.", see: "`Copied from` Bike Model.model_code. Its type is read-only: «Follows …»." },
      { do: "Click the link.", see: "Bike Model.model_code: `Primary key` and `Business key`, and under `Copies`, Bike.model_code." },
      { do: "Select Rental.", see: "Five copies of keys: customer_id, serial_number, start_station_id and end_station_id, the last two both copies of Station.station_id, one per role (Start station, End station)." },
      { do: "Select Customer.customer_number.", see: "`Business key`: what the booking team uses to find a customer, while customer_id is the system's id. The source says so too: CUSTOMER.CUST_NO is classified Business key in Sources." },
    ],
    rules: [
      { when: "You change a followed field on a copy", what: "Refused: «This attribute follows …. Use \"Stop following\" to change it.»" },
      { when: "The original's type changes", what: "Every copy, and every copy of a copy, takes the new type in the same step; one undo reverts all" },
      { when: "The original is deleted", what: "The copies stay; each says it was copied from an attribute «which was deleted» until undo brings it back" },
      { when: "A copy of a primary key is made", what: "It is flagged `Foreign key`" },
      { when: "A key is marked `Personal data`", what: "Its copies are too" },
    ],
    notes: [
      { title: "A foreign key typed by hand.", text: "It looks right until the key is widened. Copy it instead." },
      { title: "A surrogate id as the business key.", text: "⟦customer_id⟧ changes when systems migrate; ⟦customer_number⟧ is what people use." },
      { title: "Two references without roles.", text: "Rental points to Station twice; without \"Start station\" and \"End station\" nobody knows which copy is which." },
    ],
    related: [
      { topic: "calc", why: "using a copied value in a calculation" },
      { topic: "roles", why: "two references to one dimension" },
      { soon: "Relationships and cardinality", why: "drawing the reference itself" },
      { soon: "Classifications", why: "Business key and Personal data on source columns" },
    ],
    open: { canvas: "keys", select: { t: "attr", key: "attribute:bike.model_code" } },
  },

  // ---- D. Mappings ----
  {
    id: "direct",
    chapter: "D",
    kind: "term",
    title: "Direct copy",
    short: "The source column's value reaches the attribute as it is: no rule, no change of type, unit or meaning.",
    problem:
      "Most attributes take a column's value unchanged. You want to say exactly that, mark who checked it, and let the app compare the types, without writing a rule nobody needs.",
    callout: { label: "Rule of thumb.", text: "If the business would read the raw column and the attribute the same way, it is a direct copy." },
    how: [
      "Drag the column onto the attribute's row on the canvas, or pick it in the attribute's panel under `Add a source column`.",
      "Select the mapping: its line, or the column under `Comes from` in the attribute's panel.",
      "`How the value is carried` stays at `Direct copy`; `Inputs` holds exactly one column.",
      "Read the type check under the mapping's two names, e.g. «varchar(120) fits string.» or «… does not fit …».",
      "Set the `Status`: `Draft`, `In review`, `Approved`. With four-eyes on, someone else approves.",
      "Add a `Note` for anything the next reader should know.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Direct copy, CUSTOMER.EMAIL → Customer.email selected." },
      { do: "Read the panel.", see: "`Direct copy`, one input, the type check «varchar(120) fits string.», «Approved by Sam Reviewer · 2026-12-08»." },
      { do: "Click the line from CUSTOMER.PHONE.", see: "The same kind, but `In review`: Alex added it after the sign-off and Sam has not checked it yet. One of the example's deliberate gaps." },
      { do: "Click the line into Customer.created_at.", see: "Not a direct copy: ⟦CAST(CREATED_AT AS date)⟧ turns a timestamp into a date, a Transformation." },
    ],
    rules: [
      { when: "The column's type does not fit the attribute's", what: "The type check says why, e.g. «… does not fit …: it can hold larger numbers.»; the status bar counts a type problem" },
      { when: "You add a second input", what: "It needs a rule: «A mapping with more than one input needs a transformation rule.»" },
      { when: "An approved mapping's inputs or kind change", what: "«This mapping was approved; your change sends it back to review.»" },
      { when: "Four-eyes is on and you approve your own change", what: "«Four-eyes is on: someone else has to approve your change.»" },
    ],
    notes: [
      { title: "A direct copy that changes type or unit.", text: "A datetime into a date, metres into kilometres: that is a Transformation, even if the developer would do it without asking." },
      { title: "Two direct copies into one attribute", text: "with no note on which wins. Say it, or merge them into one mapping with a rule." },
      { title: "Approving with a red type check.", text: "The check is cheap now and expensive in production." },
    ],
    related: [
      { topic: "transform", why: "when the value changes on the way" },
      { topic: "inputs", why: "one dimensional attribute from many" },
      { topic: "m_foureyes", why: "who may approve" },
      { soon: "Statuses", why: "Draft, In review, Approved" },
    ],
    open: { canvas: "direct", select: { t: "map", key: "mapping:customer.EMAIL>customer.email" } },
  },
  {
    id: "transform",
    chapter: "D",
    kind: "term",
    title: "Transformation",
    short: "The source value does not reach the attribute as it is: it is decoded, converted, combined or cleaned on the way. The mapping carries the rule that says how.",
    problem:
      "A mapping is a promise to the developer: \"this attribute gets its value from here, like this\". With a direct copy the promise is simple. As soon as the value changes on the way, the how becomes part of the business meaning: a status code that means nothing until it is decoded, metres that the business reads as kilometres, a timestamp that becomes a date. If that rule lives only in the developer's ETL code (or in someone's head), the model says less than the warehouse does. Writing it on the mapping keeps it where lineage, impact analysis, reviews and the source-to-target document can see it.",
    callout: { label: "Rule of thumb.", text: "If a business user would get a different answer from the raw column than from the attribute, the mapping is a transformation." },
    how: [
      "Select the mapping: click its line on the canvas, or the source column under `Comes from` in the attribute's panel.",
      "Under `How the value is carried`, choose `Transformation`.",
      "Write the rule in `Transformation rule`. Plain words are fine (\"the LABEL from CODE for this status\"); add SQL only when it makes the rule exact. The field is saved when you leave it.",
      "When the rule reads another column, add it to the mapping's `Inputs` with `Add an input…` (type a column's name, or ⟦table.⟧ to list a table's columns). Every column the rule reads is an input, or lineage will not show it.",
      "Click an input's name to put it into the rule as you write.",
      "Add a `Note` for what the rule does not say: open questions, who agreed it, an edge case.",
      "Set the `Status`: `Draft` while you write, `In review` when it is ready to be checked, `Approved` once the source's owner agrees.",
    ],
    exampleIntro:
      "The booking system keeps every code list in one generic table, CODE (CATEGORY, CODE, LABEL). A rental's status arrives as a three-letter code, RENTAL.STATUS_CD, that means nothing to a business user. The example decodes it on the way to Rental.status.",
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Transformation opens with the mapping RENTAL.STATUS_CD → Rental.status selected." },
      { do: "Read How the value is carried and Transformation rule.", see: "`Transformation`, with the rule ⟦The LABEL from CODE where CATEGORY = 'RENTAL_STATUS' and CODE = STATUS_CD⟧. Plain words, platform-neutral." },
      { do: "Read Inputs.", see: "Four: RENTAL.STATUS_CD, and CODE's CATEGORY, CODE and LABEL. Every column the rule reads is an input, so lineage shows CODE too." },
      { do: "Read the Note.", see: "«CODE holds every code list of the booking app; the category picks the right one.» This is why the filter on CATEGORY is in the rule." },
      { do: "Look at the Status.", see: "`In review`: after the sign-off Alex rewrote the rule and added CODE's columns as inputs, and it waits for Sam's check. One of the example's deliberate gaps." },
      { do: "Now click the line from DISTANCE_M to distance_km.", see: "A second transformation, of another kind: a unit conversion, ⟦DISTANCE_M / 1000.0⟧, already `Approved` by Sam Reviewer." },
      { do: "Open Topic: Direct copy and click Customer.created_at; then select Bike Model.bike_type on the overview.", see: "⟦CAST(CREATED_AT AS date)⟧, a timestamp into a date; and a third kind, decoding a one-letter code inside the rule: ⟦CASE TYPE WHEN 'E' THEN 'E-bike' ELSE 'Classic' END⟧." },
    ],
    rules: [
      { when: "You choose Transformation and leave the rule empty", what: "«A transformation needs a rule. Write it; it is saved when you leave the field.»" },
      { when: "A mapping gets a second input", what: "«A mapping with more than one input needs a transformation rule.» A direct copy has exactly one input." },
      { when: "Someone changes an approved mapping's inputs, kind or rule", what: "It goes back to `In review`: «This mapping was approved; your change sends it back to review.»" },
      { when: "Four-eyes approval is on", what: "Whoever last changed the inputs, kind or rule cannot approve it. See Four-eyes approval." },
      { when: "A document is made", what: "InfoDocumenter's source-to-target section prints the rule under the mapping's row." },
    ],
    notes: [
      { title: "A rule in one database's dialect.", text: "The logical model should stay platform-neutral: ⟦NVL⟧ or ⟦ISNULL⟧ ties it to Oracle or SQL Server. Say \"the first non-empty of A and B\", or use standard SQL such as ⟦COALESCE⟧." },
      { title: "A generic code table without its category.", text: "Decoding through CODE without ⟦CATEGORY = 'RENTAL_STATUS'⟧ matches the same code in every list. (The rule signed off in Stage 1 sign-off had exactly this gap; compare the baseline.)" },
      { title: "A second column named only in the rule's text.", text: "If the rule reads CODE.LABEL but CODE is not an input, lineage and impact analysis miss it. Add every column you read under `Inputs`. (The mapping signed off in Stage 1 sign-off had exactly this gap: it read STATUS_CD alone; the live one reads CODE's three columns too.)" },
      { title: "A direct copy that changes type or unit.", text: "A datetime into a date, or metres into kilometres, is a transformation, even if the developer would do it without asking." },
    ],
    related: [
      { topic: "direct", why: "one value, unchanged" },
      { topic: "inputs", why: "one attribute from many" },
      { soon: "Statuses", why: "Draft, In review, Approved" },
      { topic: "m_foureyes", why: "who may approve a rule" },
    ],
    open: { canvas: "transform", select: { t: "map", key: "mapping:rental.STATUS_CD>rental.status" } },
  },
  {
    id: "inputs",
    chapter: "D",
    kind: "term",
    title: "Several inputs",
    cube: true,
    short: "A dimension's or fact's attribute read from more than one logical attribute: a Transformation that lists every attribute it reads.",
    problem:
      "In InfoCube, a dimension's attribute is often built from several attributes of the logical model: a full name from a first and a last name. If only one of them is listed as an input, lineage and impact analysis miss the other: renaming last_name would break the dimension without anyone noticing.",
    callout: { label: "Rule of thumb.", text: "Every attribute the rule reads is an input. If it appears in the rule, it appears in the list." },
    how: [
      "Select the dimensional mapping: the line into the dimension's attribute, or its row's panel.",
      "`Reads from the logical model` lists its inputs, in order.",
      "`Add a logical attribute` adds the next one; it is part of the mapping at once. `Stop reading this attribute` removes one.",
      "`How the value is carried`: `Transformation` (a direct copy reads one attribute; a `Lookup` goes through a relationship).",
      "Write the rule with `Edit transformation rule…`; then set the `Status`.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Several inputs, the mapping into Dim Customer.full_name selected." },
      { do: "Read Reads from the logical model.", see: "Customer.first_name and Customer.last_name." },
      { do: "Read the rule.", see: "⟦first_name + ' ' + last_name⟧, approved." },
      { do: "Click Dim Customer.customer_number.", see: "One input, a direct copy: the contrast." },
      { do: "Click Fact Rental.customer_key.", see: "A transformation in words: ⟦Look up customer_key in Dim Customer by customer_id, the version valid at start_time⟧." },
    ],
    rules: [
      { when: "A second input is added to a direct copy", what: "It becomes a transformation at once: «It reads … too, so it is a transformation now. Describe the rule.»; Direct copy with two inputs is refused: «A direct copy reads one attribute. Remove the others first.»" },
      { when: "An input is renamed or deleted in the logical model", what: "Renamed: the mapping shows the new name. Deleted: the mapping goes with it; the delete says so first and names the dimension that loses its feed" },
      { when: "An approved mapping's inputs, kind or rule change", what: "It goes back to review" },
      { when: "Four-eyes is on", what: "Its author cannot approve it" },
    ],
    notes: [
      { title: "A second input named only in the rule.", text: "Lineage then shows one input; add it under `Reads from the logical model`." },
      { title: "Direct copy with two inputs.", text: "It is a Transformation." },
      { title: "Reading another entity's attribute through no relationship.", text: "Use a `Lookup` through the relationship instead, or bring the value into the dimension's source entity first." },
    ],
    related: [
      { topic: "transform", why: "the same idea from source columns" },
      { topic: "fact", why: "what a fact's attributes are fed for" },
      { topic: "scd", why: "which version a key lookup takes" },
      { soon: "Lookups", why: "reading through a relationship" },
    ],
    open: { canvas: "inputs", select: { t: "cmap", key: "infocube:cube-mapping:customer.full_name" } },
  },

  // ---- G. InfoCube ----
  {
    id: "fact",
    chapter: "G",
    kind: "term",
    title: "Fact type and grain",
    cube: true,
    short: "A fact's grain says what one of its rows stands for; its type says whether a row records an event, a period or a process.",
    problem:
      "Without a stated grain, nobody knows whether a number may be summed: is this table one row per rental, per rental and day, or per customer and month? Dimensions then get attached at the wrong level and measures are counted twice. The grain is the first decision of every star, before any measure or key.",
    callout: { label: "Rule of thumb.", text: "Write the grain as a sentence a business user understands: \"One row per rental\", not \"rental_id\"." },
    how: [
      {
        text: "Select the fact and choose its `Fact type`:",
        items: [
          "`Transaction`: «One row per event or business transaction, written once.»",
          "`Periodic`: «One row per period and its dimensions (e.g. a month-end balance), whether or not anything happened.»",
          "`Accumulating`: «One row per process instance (e.g. an order), updated as it passes its milestones; usually several dates.»",
        ],
      },
      "Write the `Grain`: «One row per … e.g. one order line».",
      "Turn on `Factless fact` only when it deliberately has no measures (an event or a coverage).",
      "Read `Measures` and `Dimensions`: what the fact counts and what it is described by.",
      "`Hints` lists what is still missing, e.g. «No grain yet. Write what one row of this fact stands for.»; click a hint to go to the field.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Fact and grain, Fact Rental selected." },
      { do: "Read Fact type and Grain.", see: "`Transaction`, «One row per rental»." },
      { do: "Read Measures.", see: "price, duration_min, distance_km and price_per_km." },
      { do: "Read Dimensions.", see: "Dim Customer, Dim Bike, Dim Station twice and Dim Date twice: one row per rental is described by who rode which bike from where to where, and when." },
      { do: "Read Hints.", see: "«Nothing to check: grain, keys and measures look complete.»" },
    ],
    rules: [
      { when: "A fact has no grain", what: "A hint: «No grain yet. Write what one row of this fact stands for.»; the project's `Facts to check` lists it" },
      { when: "A fact is factless", what: "`Measures` says «None: a factless fact. Count its rows.»" },
      { when: "A fact has no measures and is not factless", what: "«None yet. Open a numeric attribute and turn on Measure.»" },
      { when: "A fact has no dimension", what: "«None yet. Draw a relationship to a dimension.»" },
      { when: "A document is made", what: "InfoDocumenter's `Dimensional model` section prints each fact's type and grain" },
    ],
    notes: [
      { title: "A grain written as a key.", text: "\"rental_id\" says how a row is found, not what it means." },
      { title: "Mixed grains in one fact.", text: "Monthly totals next to single rentals double every sum; make an aggregate fact." },
      { title: "An accumulating fact treated as a transaction.", text: "Its rows change as the process moves on; reports that expect write-once rows count stages twice." },
    ],
    related: [
      { topic: "measures", why: "what each row counts" },
      { topic: "roles", why: "one dimension in several roles" },
      { topic: "m_infocube", why: "the module behind facts and dimensions" },
      { soon: "Accumulating snapshot fact", why: "the other fact types in full" },
    ],
    open: { canvas: "fact", select: { t: "entity", key: "infocube:entity:rental" } },
  },
  {
    id: "measures",
    chapter: "G",
    kind: "term",
    title: "Measures and additivity",
    cube: true,
    short: "A measure is a number the fact records; its additivity says across which dimensions it may be summed.",
    problem:
      "Reporting tools sum whatever they are given. An account balance summed over months, or an average summed over customers, gives a number that looks right and is wrong. The model is the place to say which sums are allowed, before a dashboard makes the mistake for everyone.",
    callout: { label: "Rule of thumb.", text: "Store additive parts, calculate ratios. Sum price and distance; divide afterwards." },
    how: [
      "Select a numeric attribute of the fact and turn on `Measure`. A foreign key cannot be one: «A foreign key carries a dimension's key; it is not a measure.»",
      "Choose its `Additivity`: `Additive` (summed across every dimension), `Semi-additive` (not across some) or `Non-additive` (never summed).",
      "For `Semi-additive`, say which dimensions in `Not additive across` (e.g. the date: a balance).",
      "Calculate a ratio from additive measures (`Calculated from`), instead of storing and summing it.",
      "The fact's `Measures` section lists them all.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Measures, Fact Rental.price selected." },
      { do: "Read Measure and Additivity.", see: "On, `Additive`: a rental's prices add up across customers, bikes, stations and dates." },
      { do: "Click duration_min and distance_km.", see: "Both additive." },
      { do: "Click price_per_km.", see: "`Non-additive`, and `Calculated from` price and distance_km: ⟦price / NULLIF(distance_km, 0)⟧. Summing it over rentals would be meaningless; the report divides the sums instead." },
    ],
    rules: [
      { when: "You turn on Measure for a foreign key", what: "Not offered: «A foreign key carries a dimension's key; it is not a measure.»" },
      { when: "An attribute is not a measure", what: "«Not a measure: a degenerate dimension or a descriptive value of the fact.»" },
      { when: "Semi-additive is chosen", what: "`Not additive across` asks for the dimensions" },
      { when: "A document is made", what: "InfoDocumenter's `Dimensional model` section prints each fact's measures with their additivity" },
    ],
    notes: [
      { title: "A key or a code as a measure.", text: "Summing rental_number gives a number, not an answer." },
      { title: "A semi-additive balance without \"across what\".", text: "Say \"not across dates\", or someone will sum December into January." },
      { title: "A stored ratio marked additive.", text: "Averages and rates are non-additive; calculate them from additive parts." },
    ],
    related: [
      { topic: "fact", why: "what one row of the fact means" },
      { topic: "calc", why: "a ratio from additive parts" },
      { soon: "Aggregate fact", why: "sums stored at a coarser grain" },
    ],
    open: { canvas: "measures", select: { t: "attr", key: "infocube:attribute:rental.price" } },
  },
  {
    id: "scd",
    chapter: "G",
    kind: "term",
    title: "A dimension's history (SCD)",
    cube: true,
    short: "What a dimension does when a source value changes: keep it, overwrite it, add a new version, or keep snapshots.",
    problem:
      "A customer moves to another district. Should last year's rentals count for the district they lived in then, or the one they live in now? Both answers are valid, for different questions; the model has to say which one the warehouse keeps, per dimension, before the developers build it.",
    callout: { label: "Rule of thumb.", text: "Keep history (SCD 2) only where a past report must stay the same; overwrite (SCD 1) where only today matters." },
    how: [
      {
        text: "Select the dimension and choose its `History`:",
        items: [
          "`0 · keep`: «SCD 0: values never change once loaded.»",
          "`1 · overwrite`: «SCD 1: a change overwrites the old value; no history.»",
          "`2 · history`: «SCD 2: a change adds a new version; the old one stays with its validity.»",
          "`Snapshot`: the whole dimension kept as it was on each snapshot date; choose its `Snapshot period`.",
        ],
      },
      "Do not model valid from, valid to or a current flag: «Technical columns (valid from, valid to, current, snapshot date) are a physical matter and are not modelled here.»",
      "Say in the fact's key mapping which version it takes, e.g. \"the version valid at start_time\".",
      "`Used by` lists the facts that read the dimension.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: History (SCD), Dim Customer selected." },
      { do: "Read History.", see: "`2 · history`: when home_district changes, a new version is added." },
      { do: "Select Fact Rental.customer_key's mapping.", see: "⟦Look up customer_key in Dim Customer by customer_id, the version valid at start_time⟧: a rental counts for the district the customer lived in on the day." },
      { do: "Select Dim Bike and Dim Station.", see: "`1 · overwrite`: only today's values matter." },
      { do: "Select Dim Date.", see: "`0 · keep`: a date never changes." },
    ],
    rules: [
      { when: "History is chosen", what: "Its sentence shows under the choice" },
      { when: "Snapshot is chosen", what: "`Snapshot period` appears" },
      { when: "A dimension is used by no fact", what: "«No fact uses it yet.»" },
      { when: "A document is made", what: "InfoDocumenter's `Dimensional model` section prints each dimension's history" },
    ],
    notes: [
      { title: "SCD 2 everywhere \"to be safe\".", text: "It multiplies rows and makes simple counts wrong (\"how many customers?\")." },
      { title: "A history dimension looked up without a date.", text: "The fact then takes the current version, and the history is wasted." },
      { title: "Technical columns in the model.", text: "valid_from belongs to the physical design; the model says what is kept, not how." },
    ],
    related: [
      { topic: "unknown", why: "the row a missing key finds" },
      { topic: "roles", why: "one dimension in several roles" },
      { topic: "m_dv2", why: "history kept in satellites instead" },
    ],
    open: { canvas: "scd", select: { t: "entity", key: "infocube:entity:customer" } },
  },
  {
    id: "roles",
    chapter: "G",
    kind: "term",
    title: "Role-playing dimensions",
    cube: true,
    short: "One dimension used more than once by the same fact, each time in a named role.",
    problem:
      "A rental starts at one station and ends at another, on a start date and an end date. Making a copy of the dimension for each use (\"Dim Start Station\", \"Dim End Station\") duplicates its rows, its history and its mappings, which then drift apart.",
    callout: { label: "Rule of thumb.", text: "One dimension, many roles: one relationship per role, each with its own key in the fact." },
    how: [
      "Draw one relationship per role between the dimension and the fact.",
      "In each relationship's panel give the dimension's role: `Role of Dim Station` → Start station, End station.",
      "Check the fact's key for each role: start_station_key, end_station_key.",
      "The fact's `Dimensions` list each role; the bus matrix shows two dots in the dimension's column.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Role-playing dimensions, the relationship Start station selected." },
      { do: "Read the relationship's panel.", see: "«Each Dim Station starts zero or more Fact Rental.» and «Each Fact Rental belongs to exactly one Dim Station as Start station.»; `Role of Dim Station`: Start station, and its `Key in Fact Rental`, start_station_key." },
      { do: "Click the second line.", see: "End station, with its own key end_station_key." },
      { do: "Look at Dim Date.", see: "The same: Start date and End date." },
      { do: "Open InfoCube's Bus matrix.", see: "In Dim Station's and Dim Date's columns, Fact Rental has two dots, one above the other." },
    ],
    rules: [
      { when: "Two relationships join the same dimension and fact without roles", what: "The fact's hint: «Dim Station is related 2 times. Name each role.»" },
      { when: "Two relationships share one role", what: "The fact's hint: «Dim Station plays Start station twice.»" },
      { when: "A role is given", what: "The fact's Dimensions and the bus matrix name it" },
      { when: "The dimension changes", what: "Every role sees the change: it is one dimension" },
    ],
    notes: [
      { title: "Two relationships without roles.", text: "The fact's keys cannot tell them apart, and neither can the reader." },
      { title: "A copy of the dimension per role.", text: "Two copies to keep in step, two histories, two sets of mappings." },
      { title: "A role named after the key.", text: "\"start_station_key\" is the column; \"Start station\" is the role." },
    ],
    related: [
      { topic: "keys", why: "two references in the logical model" },
      { topic: "fact", why: "the fact that uses the roles" },
      { topic: "unknown", why: "the row a missing key finds" },
      { soon: "The bus matrix", why: "facts against dimensions" },
    ],
    open: { canvas: "roles", select: { t: "rel", key: "infocube:relationship:dstart" } },
  },
  {
    id: "unknown",
    chapter: "G",
    kind: "term",
    title: "Unknown member",
    cube: true,
    short: "A row in a dimension for fact rows whose key is empty or not found, so that they are counted instead of lost.",
    problem:
      "A rental whose bike serial number is not in the fleet file finds no row in Dim Bike. Joined to the dimension, it disappears from every report: revenue drops and nobody knows why. An unknown member catches it, and the reports show \"Unknown model\" instead of losing the rental.",
    callout: { label: "Rule of thumb.", text: "Every dimension a fact uses gets an unknown member, unless every fact row is sure to find its row: then say why." },
    how: [
      "Select the dimension. `Unknown member` is on for a new dimension.",
      "Give the unknown row's values per attribute; an empty field takes the default shown.",
      "In a lookup into the dimension, make `When no match` the same text as the unknown member's (e.g. Unknown model).",
      "Turning it off is a model check until you say why in the dimension's description.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Unknown member, Dim Bike selected." },
      { do: "Read Unknown member.", see: "On: bike_key ⟦-1⟧, serial_number ⟦Unknown⟧, model_name ⟦Unknown model⟧." },
      { do: "Select the lookup into Dim Bike.model_name.", see: "`When no match`: Unknown model, the same text." },
      { do: "Read Fact Rental.bike_key's rule.", see: "⟦Look up bike_key in Dim Bike by serial_number; -1 when not found⟧." },
      { do: "Select Dim Date.", see: "No unknown member, and the model check Dimensions without an unknown member says so: every rental has dates. One of the example's deliberate gaps." },
    ],
    rules: [
      { when: "A dimension used by a fact has none", what: "Model check Dimensions without an unknown member: «A fact row whose key is empty or has no match finds no row. Turn on the dimension's unknown member, or say in its description why not.»" },
      { when: "A value does not fit its attribute's type", what: "Model check Unknown member values that do not fit: «A value of a dimension's unknown member does not fit its attribute's type. Change the value or the type.»" },
      { when: "You try it on a fact", what: "«Only a dimension has an unknown member.»" },
    ],
    notes: [
      { title: "A key a real row can also have.", text: "0 or 1 may exist in the source; -1 rarely does." },
      { title: "Different words for \"unknown\"", text: "in the dimension and in its lookups: reports then show two kinds of unknown." },
      { title: "Switching it off without a reason.", text: "The check stays, and the next reader does not know it was deliberate." },
    ],
    related: [
      { topic: "scd", why: "what the dimension keeps over time" },
      { topic: "roles", why: "one dimension in several roles" },
      { topic: "a_show", why: "where its model check shows" },
      { soon: "Lookups", why: "the When no match value" },
    ],
    open: { canvas: "unknown", select: { t: "entity", key: "infocube:entity:bike" } },
  },

  // ---- the six module topics ----
  {
    id: "m_infocube",
    chapter: "G",
    kind: "module",
    title: "InfoCube",
    short: "Dimensional modelling on top of the logical model: facts and dimensions whose every attribute knows which logical attribute it comes from.",
    problem:
      "Reports and a data warehouse need a star: facts with a grain and measures, dimensions with their history. Designed in a separate tool, the star loses its link to the model, and nobody can say which logical attribute a report column is built from. InfoCube designs the star inside the model, so lineage runs from the source column through the logical model to the fact.",
    callout: { label: "When to switch it on.", text: "When you design marts, a star or a reporting layer. Off, the workspace is a plain logical model and its sources." },
    how: [
      "An Owner or Admin turns it on in the workspace's `Settings`, under `Modules`: «InfoCube is on: facts and dimensions are in the Cube tab.» It needs the organization's licence.",
      "The object browser gains the `Cube` tab: facts and dimensions, each with its role.",
      "Create a fact or a dimension there, or a dimension from a logical entity with `Create dimension from this…`.",
      "Map its attributes from the logical model: direct copy, transformation with several inputs, or lookup.",
      "Set each fact's type, grain and measures, each dimension's history and unknown member.",
      "`Bus matrix` in the Cube tab shows which facts use which dimensions, on the whole screen.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The project home of Learn: G InfoCube: five canvases, one per InfoCube topic." },
      { do: "Open Topic: Fact and grain and the Cube tab.", see: "Fact Rental with Dim Customer, Dim Bike, Dim Station and Dim Date." },
      { do: "Open the Bus matrix.", see: "One fact, four dimensions; Dim Station and Dim Date with two dots each (two roles)." },
      { do: "Select Dim Customer.customer_key.", see: "Not fed: the warehouse makes surrogate keys, and Dim Date's calendar too, so they show as not fed on purpose." },
    ],
    rules: [
      { when: "The organization has no licence", what: "`InfoCube` cannot be turned on in Settings; the example still shows it to everyone" },
      { when: "InfoCube is turned off", what: "Only while the workspace has no facts or dimensions: «It can be turned off only while the workspace has no facts or dimensions.»" },
      { when: "A dimensional mapping's input is changed in the logical model", what: "Model check Approved feeds broken by the logical model" },
      { when: "A dimension used by a fact has no unknown member", what: "Model check Dimensions without an unknown member" },
    ],
    notes: [
      { title: "A star typed by hand next to the model.", text: "Map it from the logical model, or lineage stops at the star." },
      { title: "Dimensions without history decided.", text: "Choose 0, 1, 2 or Snapshot before the developers build it." },
    ],
    related: [
      { topic: "fact", why: "the first decision of a star" },
      { topic: "measures", why: "what may be summed" },
      { topic: "scd", why: "what a dimension keeps" },
      { topic: "inputs", why: "feeding a star from the logical model" },
    ],
    open: { project: "g" },
  },
  {
    id: "m_infodoc",
    chapter: "H",
    kind: "module",
    title: "InfoDocumenter",
    short: "Documents generated from the model, never typed: a data dictionary, a source-to-target specification, a sign-off package, as print, PDF or Markdown.",
    problem:
      "The model has to reach people who will never open it: the business, the ETL developers, a client, an auditor. A document copied by hand is stale the day after. InfoDocumenter builds the document from the model each time, from the live model or from a baseline, so it always says what the model says.",
    callout: { label: "When to use it.", text: "For every hand-over: a sign-off, a sprint's specification, an audit. Make the document from a baseline when it must stay as it was agreed." },
    how: [
      "An Owner or Admin turns it on in `Settings`, under `Modules`: «InfoDocumenter is on: see the Documentation tab.»",
      "In the workspace's `Documentation` tab, `New document` offers presets: Data dictionary for the business, Source-to-target specification for ETL, Sign-off package for the client, Blank document.",
      "In the editor, add and order sections (Text, Data dictionary, Source-to-target mapping, Diagrams, Changes since a baseline…) and set each section's options.",
      "Choose the `Model state`: the live model, or a baseline.",
      "`Preview pages` shows the pages; `Print / PDF` and `Markdown` make the document.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's `Documentation` tab with one shared document." },
      { do: "Open it.", see: "Data dictionary for the business, eight sections: Text, Model overview, Conventions and notation, Diagrams, Data dictionary, Requirements and coverage, Data quality rules, Classification register. The example is read-only, so every option is greyed." },
      { do: "Read Model state.", see: "The baseline Stage 1 sign-off: the document shows the model as it was signed off." },
      { do: "Look at the pages.", see: "The cover says «Baseline \"Stage 1 sign-off\" of 2026-12-08 13:00»; the dictionary lists each entity with its attributes, types, personal data and definitions, in business words." },
    ],
    rules: [
      { when: "The document reads the live model", what: "Its pages carry «DRAFT · live model»" },
      { when: "It reads a baseline", what: "«Baseline \"…\" of {date}» on the cover; the content is frozen" },
      { when: "Its baseline is deleted", what: "«This document points to a baseline that no longer exists.»" },
      { when: "InfoDocumenter is off", what: "The Documentation tab is hidden; the box says «InfoDocumenter is off. Its {n} documents are kept for when it is on again.»" },
    ],
    notes: [
      { title: "Sending a document from the live model as \"the agreed version\".", text: "Make it from a baseline." },
      { title: "Writing in the document what belongs in the model.", text: "Definitions and rules go into the model; the next document has them again." },
    ],
    related: [
      { topic: "m_baselines", why: "the frozen model a document is made from" },
      { topic: "calc", why: "printed in the dictionary" },
      { topic: "transform", why: "printed in the source-to-target" },
      { soon: "Documents and presets", why: "documents in full" },
    ],
    open: { home: "docs" },
  },
  {
    id: "m_baselines",
    chapter: "I",
    kind: "module",
    title: "Baselines",
    short: "A baseline freezes the model with a name, e.g. for a sign-off: compare it with today, or document it exactly as it was.",
    problem:
      "After a sign-off the model keeps changing: new attributes, corrected rules, a mapping sent back to review. The client, the developers and an auditor will ask \"what did we agree, and what has changed since?\". A baseline answers both, without copies of the model.",
    callout: { label: "When to make one.", text: "At every point someone signs: the end of a stage, a hand-over to the developers, a release." },
    how: [
      "On the workspace home, `Baselines (n)` lists them, newest first: «A baseline freezes the model (entities, attributes, sources, mappings, relationships, requirements) with a name, e.g. for a sign-off. Compare it with today, or produce documentation exactly as it was.»",
      "`New baseline`: a name («Name, e.g. Stage 2 sign-off») and an optional note. Owners, Admins and Modelers.",
      "`Compare…` a baseline with «Now (the live model)» or with another baseline: each change with its kind, its item and what changed; filter by a name or by kind.",
      "With InfoDocumenter: `New document from it`, or `Make a document` from a comparison («Changes since …»).",
      "Baselines are outside undo: deleting one asks first.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The `Baselines (1)` tab: Stage 1 sign-off, by Alex Modeller, «Signed off with the operations team on 8 December 2026.»" },
      { do: "Compare it with Now.", see: "Nine changes since the sign-off. Alex's two in the model: Added, the attribute Customer.phone and the mapping CUSTOMER.PHONE → Customer.phone; Changed, the mapping into Rental.status: «status: Approved → In review, source columns: RENTAL.STATUS_CD → RENTAL.STATUS_CD, CODE.CATEGORY, CODE.CODE, CODE.LABEL, rule (changed)». And what the re-imports of 9 December brought: the mapping BIKE.SERIAL_NO → Bike.serial_number back In review, the new column STATION.CAPACITY, STATION_NAME renamed STATION_NM, CREATED_BY and PURCHASED missing from the source, and SERIAL_NO's new type." },
      { do: "Filter by \"status\".", see: "Only Rental.status's change: after the sign-off Alex added CODE's columns as inputs and rewrote the rule, so it went back to review." },
      { do: "Look at the example's document.", see: "It was made from this baseline, so it shows none of these changes." },
    ],
    rules: [
      { when: "A baseline is made", what: "«Created the baseline {name}.»; it freezes the model at that moment" },
      { when: "A name is missing", what: "«Give the baseline a name.»" },
      { when: "A baseline is deleted", what: "Its documents say «This document points to a baseline that no longer exists.»" },
      { when: "Undo", what: "Does not touch baselines" },
    ],
    notes: [
      { title: "A baseline after the fact.", text: "Make it when you sign, not when someone asks a month later." },
      { title: "Comparing two baselines and reading it as \"now\".", text: "Check `Compared with`." },
    ],
    related: [
      { topic: "m_infodoc", why: "documents made from a baseline" },
      { topic: "m_foureyes", why: "who approved what was signed" },
      { soon: "Statuses", why: "what In review after a sign-off means" },
      { soon: "Compare with now", why: "baselines in full" },
    ],
    open: { home: "baselines" },
  },
  {
    id: "m_infocatalog",
    chapter: "J",
    kind: "module",
    title: "InfoCatalog",
    short: "A second app on the same model: people who use the data find, read and describe what the modellers built.",
    problem:
      "Analysts and business users need to know what a term means, who answers for it and where its data comes from, without opening the model or learning a modelling tool. InfoCatalog shows the model's entities, attributes, mappings, sources, requirements and classifications as a searchable catalog, and lets its readers add what the model does not hold: descriptions in practice, examples, tags, an owner and a steward.",
    callout: { label: "When to use it.", text: "When people outside the modelling team ask \"what does this field mean?\" more than once." },
    how: [
      "Open it from the `InfoCatalog` tile on the apps' page (`All apps`): «Find and describe». It needs the organization's licence; without it there is no tile.",
      "A workspace is listed in it when `Shown in InfoCatalog to everyone in the organization` is on in its Settings.",
      "Search across the organization or one workspace; filter by kind, classification, tag or owner.",
      "Open an item: its definition, its lineage «From the source column to the attribute and the requirement», its impact, its catalog entry.",
      "`Edit catalog entry`: description, examples, tags («Written in InfoCatalog for the people who use the data. The model's name and definition stay as the modeller keeps them.»). `Set owner and steward`.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's catalog, in the example's window, with the entity Customer open." },
      { do: "Read its catalog entry.", see: "A description in practice, two made-up examples under `Show examples`, tags #customer and #personal-data." },
      { do: "Read Responsibility.", see: "Owner Operations team, Data steward Sam Reviewer, both set here." },
      { do: "Read Lineage.", see: "From the table CUSTOMER and its columns through Customer's attributes to Customer and Dim Customer." },
    ],
    rules: [
      { when: "The organization has no licence", what: "No InfoCatalog tile; the example's catalog still opens for everyone" },
      { when: "A workspace is not shown", what: "Its items are not in the catalog" },
      { when: "An entry is saved", what: "«Catalog entry saved.»; the model's own name and definition are unchanged" },
    ],
    notes: [
      { title: "Rewriting the definition in the catalog.", text: "The definition belongs to the model; the catalog adds how people use it." },
      { title: "A catalog without owners.", text: "Readers need someone to ask; set owner and steward for what they use most." },
    ],
    related: [
      { topic: "m_infodoc", why: "the model for those who read documents" },
      { topic: "a_nav", why: "finding things in the model itself" },
      { soon: "Dependencies and lineage", why: "where a value comes from" },
      { soon: "The catalog entry", why: "InfoCatalog in full" },
    ],
    open: { catalog: { kind: "entity", key: "entity:customer" } },
  },
  {
    id: "m_foureyes",
    chapter: "D",
    kind: "module",
    title: "Four-eyes approval",
    short: "A workspace setting: whoever changed a mapping's rule or a requirement's content cannot approve it. A second person must.",
    problem:
      "An approved mapping is what the developers build, and an agreed requirement is what the business signs. If the person who wrote the rule can also approve it, \"approved\" only means \"finished\", not \"checked\". Four-eyes makes approval mean that two people looked at it. It is the same principle as code review in development, or segregation of duties in finance and audit. In a data warehouse it is often a governance requirement in its own right: a regulator or an internal audit wants to see who approved a mapping, and that it was not its author.",
    callout: { label: "When to switch it on.", text: "When the model feeds production or reporting that someone signs off. In an early sketch with one modeller it only slows you down; leave it off until a second person reviews." },
    how: [
      "On the workspace home, open `Settings`. Under `Process`, tick `Four-eyes approval`. Only an Owner or an Admin can change it; everyone else sees it read-only.",
      "Write as before. The app remembers who last changed each mapping's inputs, kind or rule, and each requirement's content. That person is the change's author.",
      "Set the mapping's `Status` to `In review` when it is ready, and tell your reviewer.",
      "The reviewer sets `Approved`; for a requirement, `Agreed`. A `Reviewer` can do this without being able to change the model.",
      "The mapping panel then shows «Approved by {person} · {date}», in every workspace, for everyone who can read it.",
    ],
    exampleIntro: "Four-eyes is on in the example. Every mapping was written by the made-up Alex Modeller (Modeler) and approved by Sam Reviewer (Reviewer). Three mappings still wait for Sam.",
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Direct copy opens with CUSTOMER.PHONE → Customer.phone selected: `In review`, waiting for Sam's check." },
      { do: "Click the line from CUSTOMER.EMAIL to Customer.email.", see: "Its Status is `Approved`, and under it: «Approved by Sam Reviewer · 2026-12-08». Alex wrote it; Sam approved it." },
      { do: "Open the example's Settings.", see: "Under `Process`, `Four-eyes approval` is ticked (read-only for you, as in any workspace you only read)." },
      { do: "Find the other mappings in review.", see: "RENTAL.STATUS_CD → Rental.status on the canvas Topic: Transformation, Alex's other change since the baseline Stage 1 sign-off, and BIKE.SERIAL_NO → Bike.serial_number, sent back to review when FLEET's re-import changed its business key column's type. Whoever changed them cannot approve them: Alex wrote both changes and ran the import." },
    ],
    rules: [
      { when: "The author of the last change to a mapping's inputs, kind or rule sets Approved", what: "Refused: «Four-eyes is on: someone else has to approve your change.»" },
      { when: "The last author of a requirement's content sets Agreed", what: "Refused the same way." },
      { when: "An approved mapping's inputs, kind or rule change", what: "It goes back to In review, and the person who changed it becomes its author. Four-eyes or not." },
      { when: "A note or a status changes", what: "That does not make you the author: a reviewer may add a note and still approve." },
      { when: "Changes to resolve after a re-import, \"approve all\"", what: "The changes you made yourself are kept apart for someone else." },
      { when: "Four-eyes is off", what: "Nobody is refused. Every approval is still logged with who and when." },
    ],
    notes: [
      { title: "Fixing a typo in an approved rule just before release.", text: "Any change to the rule sends the mapping back to review, and you become its author: someone else has to approve it again. Use the Note for remarks that do not change the rule." },
      { title: "One person in two roles.", text: "Four-eyes compares people, not roles. A modeller who is also the only Owner still needs a second person." },
      { title: "Switching it on in the middle of a release.", text: "Every mapping you changed recently is now yours to have approved by someone else. Switch it on at the start of a review phase." },
    ],
    related: [
      { topic: "transform", why: "the rule four-eyes protects" },
      { soon: "Statuses", why: "Draft, In review, Approved" },
      { soon: "Roles", why: "Owner, Admin, Modeler, Reviewer, Reader" },
      { topic: "m_baselines", why: "what was signed off, and what changed since" },
    ],
    open: { canvas: "direct", select: { t: "map", key: "mapping:customer.PHONE>customer.phone" } },
  },
  {
    id: "m_dv2",
    chapter: "L",
    kind: "module",
    title: "Data Vault 2.0 mode",
    short: "A Data Vault reading of the sources: hints for hubs, links and satellites from the columns' classifications and the source's keys. Nothing is generated or enforced.",
    problem:
      "A Data Vault team reads the same sources differently: business keys become hubs, relationships links, descriptive columns satellites, split by source and by personal data. The mode shows that reading next to each source table, so the team agrees on it before anyone builds a vault, without changing the model.",
    callout: { label: "When to switch it on.", text: "When the warehouse is built as a Data Vault (raw vault from the sources). Off, nothing of it shows." },
    how: [
      "An Owner or Admin ticks `Data Vault 2.0 mode` in `Settings`, under `Methodology`: «Data Vault 2.0 mode is on.»; the workspace's title shows a Data Vault 2.0 mode chip.",
      "Select a source column; in its panel's `Classifications` press `Business key`, `Link key`, `Personal data`, `Technical / audit`, `Load date`, `Record source`, `Driving key`, `Multi-active key`…",
      "Select a source table: its panel shows its `Data Vault reading`, e.g. «Hub on CUST_NO», «Link to … via …», «Satellite with 5 descriptive columns; 4 with personal data: consider a separate satellite for …».",
      "The reading ends with «Hints from the classifications and the source’s keys; nothing is created.»",
      "A table with no classifications says «Classify columns (Business key, Link key…) to see what this table suggests.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Direct copy with the source table CUSTOMER selected." },
      { do: "Read its Data Vault reading.", see: "«Hub on CUST_NO», and «Satellite with 5 descriptive columns; 4 with personal data: consider a separate satellite for FIRST_NAME, LAST_NAME, EMAIL, PHONE»." },
      { do: "Open Topic: Transformation and select RENTAL.", see: "«Hub on RENTAL_NO», a link to CUSTOMER via CUST_ID and one to STATION via START_STATION_ID (foreign keys, not marked Link key), and a satellite with 7 descriptive columns." },
      { do: "Select CODE.", see: "No business key, so no hub: only «Satellite with 1 descriptive column»." },
    ],
    rules: [
      { when: "The mode is off", what: "No reading is shown; classifications stay" },
      { when: "A column is classified as a key or technical", what: "It is left out of the satellite's descriptive columns" },
      { when: "A table is marked Hub candidate without a business key", what: "«Marked as a hub candidate, but no column is a business key yet»" },
      { when: "A Link key has no relationship", what: "«Link key … with no relationship known: which table does it point to?»" },
    ],
    notes: [
      { title: "Reading the hints as a design.", text: "They suggest; the vault's design is the team's decision." },
      { title: "Business keys left unclassified.", text: "Without them the reading cannot suggest hubs." },
    ],
    related: [
      { topic: "keys", why: "business keys in the logical model" },
      { soon: "Classifications", why: "what the reading is built from" },
      { soon: "The Data Vault reading of a table", why: "the reading in full" },
    ],
    open: { canvas: "direct", select: { t: "table", key: "table:customer" } },
  },
];

/** The topics still to come, greyed out with the help slice that brings them, by chapter (the prototype's `SOON`). */
export const HELP_SOON: Readonly<Partial<Record<HelpChapter, { slice: string; titles: readonly string[] }>>> = {
  B: {
    slice: "Help 2",
    titles: [
      "Source systems and tables",
      "Importing sources",
      "Re-import and changes to resolve",
      "Missing, back, retired and not needed",
      "Relationships between source tables",
      "Classifications",
      "Notes on tables and columns",
      "The Data Vault reading of a table",
    ],
  },
  C: {
    slice: "Help 2",
    titles: [
      "Concepts and colours",
      "Entities and stereotypes",
      "Attributes and data types",
      "Copy and paste an attribute",
      "Aliases",
      "Relationships and cardinality",
      "Relationship roles",
      "A relationship to itself",
      "A Context entity",
      "An Informative entity (a report)",
      "Metadata conventions",
    ],
  },
  D: {
    slice: "Help 2",
    titles: [
      "A combined mapping at the logical level",
      "Statuses",
      "The type check",
      "An approved mapping sent back to review",
      "Notes on a mapping",
    ],
  },
  E: {
    slice: "Help 4",
    titles: [
      "Kinds of requirements",
      "Breaking a need down",
      "Linking to elements",
      "Coverage and its reasons",
      "Requirement cards and traces",
      "Focus on a requirement",
    ],
  },
  F: {
    slice: "Help 4",
    titles: [
      "Frames",
      "Notes",
      "Labels and pins",
      "Live canvases and the working context",
      "Focus and the layers",
      "The Changes view",
      "Names or aliases on a canvas",
      "IE and UML notation",
      "The page outline and a canvas in a new window",
    ],
  },
  G: {
    slice: "Help 3",
    titles: [
      "Lookups",
      "Dimensional mappings and \"fed\"",
      "A calculated measure",
      "Outriggers",
      "Junk dimension",
      "Periodic snapshot fact",
      "Accumulating snapshot fact",
      "Factless fact",
      "Aggregate fact",
      "The bus matrix",
      "Create a dimension from an entity",
    ],
  },
  H: {
    slice: "Help 4",
    titles: [
      "Documents and presets",
      "Sections",
      "Figures",
      "The document's language",
      "Print and PDF",
      "Markdown export",
      "Documents from a baseline",
    ],
  },
  I: {
    slice: "Help 4",
    titles: [
      "Creating a baseline",
      "Compare with now",
    ],
  },
  J: {
    slice: "Help 5",
    titles: [
      "The catalog entry",
      "Search and filters",
      "Dependencies and lineage",
      "The lineage table and its export",
      "Owner, steward and editors",
      "Completeness",
      "Proposals from InfoCatalog to InfoMapper",
      "A concept's definition",
    ],
  },
  K: {
    slice: "Help 5",
    titles: [
      "Roles",
      "Guests from another organization",
      "Archiving a workspace",
      "Settings",
      "Theme",
      "Organization access",
    ],
  },
  L: {
    slice: "Help 5",
    titles: [
      "Business keys and hubs from the logical model",
      "Link candidates and satellites by source",
    ],
  },
};

/** The key of the example's overview among the places: "Open the example" at the help page's foot (D-100). */
export const EXAMPLE_OVERVIEW_PLACE = "@overview";

/** The canvas a topic's place is on, by its key; null for a place that is no canvas (a home, the catalog). */
export const topicCanvas = (topic: Pick<HelpTopic, "open">): string | null => ("canvas" in topic.open ? topic.open.canvas : null);

/** The help slice that brings a topic still to come, by its title; null for a title `HELP_SOON` does not list. */
export function soonSlice(title: string): string | null {
  for (const c of Object.values(HELP_SOON)) if (c?.titles.includes(title)) return c.slice;
  return null;
}

/** The topic the page opens on without one (S48-03): "Organizations and workspaces". */
export const FIRST_HELP_TOPIC = HELP_TOPICS[0]!.id;

export const helpTopic = (id: string | null | undefined): HelpTopic => HELP_TOPICS.find((t) => t.id === id) ?? HELP_TOPICS[0]!;
