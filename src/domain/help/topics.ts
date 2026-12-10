// The help's topics (slice 48, Help 1; D-100 as proposed): the 22 active topics of prototype 13b's `HELP.TOPICS`, word for
// word, with the corrections Łukasz accepted (step 1's Q7 table; step 2a's gap texts G2, G4, G6; listed in
// `docs/prd/slice-48-acceptance.md`), and the 75 topics still to come (the prototype's `SOON`) with the help slice that
// brings them. Plain text: the page renders it escaped, as every text of the app. Pure.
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

/** An object of the example a topic selects: a mapping, a dimensional mapping, an attribute, an entity, a relationship. */
export interface HelpTarget {
  t: "map" | "cmap" | "attr" | "entity" | "rel";
  /** The object's key in the example's seed (`exampleId(key)` is its id). */
  key: string;
}

export interface HelpTopic {
  id: string;
  chapter: HelpChapter;
  kind: HelpKind;
  title: string;
  /** An InfoCube topic: its mark in the navigation and the popover. */
  cube?: true;
  /** The one-sentence definition (the lead, and later the "?" popover's text). */
  short: string;
  /** "The problem" (a term), "Why it matters" (a guide), "What it is for" (a module). */
  problem: string;
  /** "How to do it in InfoMapper" (a term), "How to use it" (a guide or a module): numbered steps. */
  how: readonly string[];
  /** "In the example". */
  example: string;
  /** "Common mistakes" (terms only). */
  mistakes?: readonly string[];
  /** Where "Open in example" goes: a canvas of the example by its key, and for a term its object. */
  open: { canvas: string; select?: HelpTarget };
}

export const HELP_TOPICS: readonly HelpTopic[] = [
  {
    id: "a_orgs",
    chapter: "A",
    kind: "guide",
    title: "Organizations and workspaces",
    short: "An organization holds workspaces; a workspace holds one model with its people, settings and baselines.",
    problem: "Several clients or programmes need their own models, people and rules, without seeing each other's.",
    how: [
      "Switch organization and workspace in the top bar: the first two names, each with its menu.",
      "A workspace's home has its tabs: Overview, Documentation (with InfoDocumenter on), Baselines, People, Metadata conventions and Settings.",
      "Roles are given per workspace: Owner, Admin, Modeler, Reviewer, Reader.",
    ],
    example: "The example is a workspace of its own, Example – Bike rental, in an organization called Example. You are its Reader, so you can look at everything and change nothing.",
    open: { canvas: "overview" },
  },
  {
    id: "a_projects",
    chapter: "A",
    kind: "guide",
    title: "Projects and canvases",
    short: "A workspace has one model; projects group canvases, and every canvas shows a part of that one model.",
    problem: "One model serves many audiences and questions. Each needs to see only its part, without copies that drift apart.",
    how: [
      "Open a project from its tile on the workspace home, or make one with New project. There the top bar's path ends at the workspace.",
      "On a project's pages the path ends at the project: its name's menu switches project, opens the project home or creates a project.",
      "A canvas shows cards of the model. The same entity can be on many canvases and is still one entity: a change shows everywhere.",
      "Only what this project uses, in the object browser, narrows the list to the project's canvases.",
    ],
    example: "The example's projects are the help's chapters: Learn: A Getting started holds the overview, Learn: G InfoCube one canvas per InfoCube topic.",
    open: { canvas: "overview" },
  },
  {
    id: "a_panels",
    chapter: "A",
    kind: "guide",
    title: "The panels and the object browser",
    short: "Left, the object browser by Model, Sources, Requirements and Cube; right, the details of what is selected; at the bottom, the model's figures.",
    problem: "A model with hundreds of objects needs one place to find them and one place to read and change them.",
    how: [
      "The object browser's tabs stand in one row; those that do not fit wait under More ▾. The browser remembers the tab you chose.",
      "Search names and fields at the top of the object browser; Only on this canvas narrows the list further.",
      "Fold or open every group with the box above the list, or Alt+click a group's head.",
      "A filled dot means the object is on this canvas, a ring that it is on another one. Drag it onto the canvas, or click to add it.",
      "Select anything to see its details on the right, under its kind and its name. With nothing selected, the right panel shows the canvas's mapping coverage and model checks.",
    ],
    example: "In the example the object browser shows four concepts (Customer, Rental, Fleet, Stations) with their five entities.",
    open: { canvas: "overview" },
  },
  {
    id: "a_nav",
    chapter: "A",
    kind: "guide",
    title: "Search, Back and Forward",
    short: "Find an object by its name or a field; step back and forward through where you have been.",
    problem: "Following a mapping or a relationship takes you far from where you started, and you want to get back.",
    how: [
      "Type in Search names and fields; the list keeps the matches under their concepts.",
      "Back (Alt ←) and Forward (Alt →), at the left of the bar above the canvas, step through where you have been.",
      "‹ and › at the right of the details panel's head go to the object selected before and forward again, also on another canvas; their tooltip names it. They are the panel's own steps: the browser's Back does not change them.",
      "Each window has its own Back and Forward: the example's window does not change your work's.",
    ],
    example: "In the example, type email: the Model tab finds Customer with its attribute email, the Sources tab the table CUSTOMER with its column EMAIL.",
    open: { canvas: "overview" },
  },
  {
    id: "a_show",
    chapter: "A",
    kind: "guide",
    title: "Show on canvas and model checks",
    short: "Bring any object onto a canvas, selected and centred; see what in the model needs attention.",
    problem: "A panel or a list names an object, but you need to see it in its context; and gaps in a large model are easy to miss.",
    how: [
      "Show on canvas, in a panel, opens a canvas where the object is, selects it and centres it.",
      "Model checks, in the right panel when nothing is selected, lists what needs attention for the cards on this canvas; click one to select it.",
      "A check is a hint: you decide whether it is a gap to close or a choice to keep.",
    ],
    example: "The example's canvas Topic: Role-playing dimensions has one model check on purpose: Dim Date has no unknown member, and Fact Rental uses it.",
    open: { canvas: "roles" },
  },
  {
    id: "a_help",
    chapter: "A",
    kind: "guide",
    title: "Help, the \"?\" and the example",
    short: "A \"?\" explains a term or a module; its page shows the example; Open in example opens it in a window of its own.",
    problem: "A term or a module is unfamiliar, and a definition alone does not show how it is used.",
    how: [
      "Click a ? next to a label or a module for a short definition; See example opens its help page.",
      "Help in the top bar, or Help and examples in the workspace menu, opens the pages by chapter.",
      "Open in example opens the example in a new window, read-only and the same for everyone. Your work stays as it is.",
    ],
    example: "The example window opens on the overview in Learn: A Getting started, or on the topic's own canvas.",
    open: { canvas: "overview" },
  },
  {
    id: "direct",
    chapter: "D",
    kind: "term",
    title: "Direct copy",
    short: "The source column's value goes to the attribute as it is: no rule, no change of meaning.",
    problem: "Most attributes take a column's value unchanged. You want to say so without writing a rule nobody needs.",
    how: [
      "Drag the column onto the attribute's row, or pick the column in the attribute's panel under Add a source column.",
      "In the mapping's panel, How the value is carried stays at Direct copy.",
      "Set the status when it is checked: Draft, In review, Approved.",
    ],
    example: "CUSTOMER.EMAIL feeds Customer.email as it is. The type check compares varchar(120) with String.",
    mistakes: [
      "A direct copy that changes the type (a datetime into a Date) or the unit: make it a Transformation and write the rule.",
      "Two direct copies into one attribute without a note on which wins.",
    ],
    open: { canvas: "direct", select: { t: "map", key: "mapping:customer.EMAIL>customer.email" } },
  },
  {
    id: "transform",
    chapter: "D",
    kind: "term",
    title: "Transformation",
    short: "The value is computed or decoded on the way: the mapping carries a rule in words or SQL.",
    problem: "A code needs decoding, a unit needs converting, or a value needs cleaning. The rule must be written where the mapping is.",
    how: [
      "Open the mapping and switch How the value is carried to Transformation.",
      "Write the rule in Transformation rule: plain words are fine; SQL when it helps the developer.",
      "Keep it In review until the rule is agreed with the source's owner.",
    ],
    example: "RENTAL.STATUS_CD becomes Rental.status: the LABEL from the generic CODE table, filtered on CATEGORY = 'RENTAL_STATUS'. DISTANCE_M becomes distance_km by dividing by 1000.",
    mistakes: [
      "A rule that names a database dialect when the model should stay platform-neutral.",
      "Forgetting the filter on a generic code table: every category's codes would match.",
    ],
    open: { canvas: "transform", select: { t: "map", key: "mapping:rental.STATUS_CD>rental.status" } },
  },
  {
    id: "inputs",
    chapter: "D",
    kind: "term",
    title: "Several inputs",
    cube: true,
    short: "A dimensional attribute read from more than one logical attribute: a Transformation with all its inputs listed.",
    problem: "A dimension's attribute is built from several attributes of the logical model, and every one of them must be known, or impact analysis misses some.",
    how: [
      "Open the dimensional mapping. Reads from the logical model lists its inputs.",
      "Use Add a logical attribute for each further input. An input you add is part of the mapping at once.",
      "Write the rule in Transformation rule; a direct copy takes one input only.",
    ],
    example: "Dim Customer.full_name reads Customer.first_name and Customer.last_name: first_name + ' ' + last_name.",
    mistakes: [
      "Naming the second input only in the rule's text: lineage then shows one input.",
      "Choosing Direct copy with two inputs: it is a Transformation.",
    ],
    open: { canvas: "inputs", select: { t: "cmap", key: "infocube:cube-mapping:customer.full_name" } },
  },
  {
    id: "calc",
    chapter: "C",
    kind: "term",
    title: "Calculated attribute",
    short: "An attribute computed from other attributes of the same entity, not mapped from a source.",
    problem: "Some values exist in no source column: they follow from other attributes. Mapping them from a source would hide where they come from.",
    how: [
      "Open the attribute and choose Calculate from attributes… under Calculated from.",
      "Pick its inputs from the same entity, then write the rule.",
      "The panel says whether every input is mapped; a calculated input counts through its own inputs.",
    ],
    example: "Rental.duration_min is DATEDIFF(minute, start_time, end_time); both inputs are mapped from RENTAL. In Fact Rental, price_per_km is calculated from price and distance_km.",
    mistakes: [
      "Mapping a calculated attribute from a source as well: keep one way to get its value.",
      "Inputs from another entity: bring them over with a relationship and a foreign key first.",
    ],
    open: { canvas: "calc", select: { t: "attr", key: "attribute:rental.duration_min" } },
  },
  {
    id: "keys",
    chapter: "C",
    kind: "term",
    title: "Keys and foreign key copies",
    short: "Primary key, foreign key and business key, and how a foreign key follows the attribute it copies.",
    problem: "An entity needs a key, and a reference to another entity needs a foreign key that stays the same type and name as the key it points to.",
    how: [
      "Mark the identifying attribute Primary key in Flags.",
      "A foreign key is a copy of the other entity's key: Copied from names its original, and the copy follows the original's type.",
      "Stop following makes the copy independent, for example when the copy is deliberately a different type.",
      "Business keys come from the source: the BK tag on a column, as on BIKE_MODEL.MODEL_CODE.",
    ],
    example: "Bike.model_code is a copy of Bike Model.model_code. Rental has five copies: customer_id, serial_number and two of station_id, one per role.",
    mistakes: [
      "Typing a foreign key by hand instead of copying it: it drifts from the original's type.",
      "Treating a database's surrogate id as the business key.",
    ],
    open: { canvas: "keys", select: { t: "attr", key: "attribute:bike.model_code" } },
  },
  {
    id: "fact",
    chapter: "G",
    kind: "term",
    title: "Fact type and grain",
    cube: true,
    short: "What one row of the fact means, and whether it records an event, a period or a process.",
    problem: "Without a stated grain, measures get summed twice and dimensions get attached at the wrong level.",
    how: [
      "Open the fact and choose its Fact type: Transaction, Periodic or Accumulating.",
      "Write the Grain as one row per …, in business words.",
      "The fact's Hints list what is still missing: a key, a measure, a grain.",
    ],
    example: "Fact Rental is a transaction fact; its grain is one row per rental.",
    mistakes: [
      "A grain written as a key list (rental_id) instead of a meaning.",
      "Mixing grains: a monthly total stored next to single rentals.",
    ],
    open: { canvas: "fact", select: { t: "entity", key: "infocube:entity:rental" } },
  },
  {
    id: "measures",
    chapter: "G",
    kind: "term",
    title: "Measures and additivity",
    cube: true,
    short: "Which numbers may be summed, and across which dimensions.",
    problem: "Reports sum whatever they can. A ratio or a balance summed over time gives a wrong number that looks right.",
    how: [
      "Open a numeric attribute of the fact and turn on Measure.",
      "Choose Additivity: Additive, Semi-additive (say across what) or Non-additive.",
      "A ratio is better calculated from additive measures than stored and summed.",
    ],
    example: "price, duration_min and distance_km are additive. price_per_km is non-additive: it is calculated from price and distance_km.",
    mistakes: [
      "Marking a foreign key as a measure.",
      "A semi-additive balance without saying it must not be summed over dates.",
    ],
    open: { canvas: "measures", select: { t: "attr", key: "infocube:attribute:rental.price" } },
  },
  {
    id: "scd",
    chapter: "G",
    kind: "term",
    title: "A dimension's history (SCD)",
    cube: true,
    short: "What happens to a dimension's row when the source value changes: keep, overwrite or add a version.",
    problem: "When a customer moves, last year's rentals should still count for the district they lived in then, or not. The model has to say which.",
    how: [
      "Open the dimension and choose History: 0 keep, 1 overwrite, 2 history, or Snapshot.",
      "Technical columns (valid from, valid to, current) are physical and not modelled.",
      "A fact's key lookup then takes the version valid at the fact's date.",
    ],
    example: "Dim Customer keeps history (SCD 2): home_district changes add a version. Dim Station overwrites (SCD 1). Dim Date never changes (SCD 0).",
    mistakes: [
      "SCD 2 everywhere 'to be safe': it multiplies rows and confuses counts.",
      "Looking up the current version when the history matters.",
    ],
    open: { canvas: "scd", select: { t: "entity", key: "infocube:entity:customer" } },
  },
  {
    id: "roles",
    chapter: "G",
    kind: "term",
    title: "Role-playing dimensions",
    cube: true,
    short: "One dimension used twice or more by the same fact, each time in a named role.",
    problem: "A rental starts at one station and ends at another, on a start date and an end date. Copying the dimension for each role duplicates it.",
    how: [
      "Draw one relationship per role between the dimension and the fact.",
      "Give each relationship a role (Role of Dim Station: Start station, End station).",
      "Pick the fact's key for each relationship: start_station_key, end_station_key.",
    ],
    example: "Fact Rental uses Dim Station as Start station and End station, and Dim Date as Start date and End date.",
    mistakes: [
      "Two relationships without roles: the fact's keys cannot tell them apart.",
      "A copy of the dimension per role (Dim Start Station, Dim End Station).",
    ],
    open: { canvas: "roles", select: { t: "rel", key: "infocube:relationship:dstart" } },
  },
  {
    id: "unknown",
    chapter: "G",
    kind: "term",
    title: "Unknown member",
    cube: true,
    short: "A dimension row for fact rows whose key is empty or not found, so they are not lost.",
    problem: "A rental whose bike serial number is not in the fleet file would vanish from reports joined to Dim Bike.",
    how: [
      "Open the dimension: Unknown member is on by default.",
      "Type the unknown row's values; an empty field takes the default shown.",
      "A lookup's When no match value should match the unknown member's text.",
    ],
    example: "Dim Bike's unknown member has bike_key -1, serial_number 'Unknown' and model_name 'Unknown model', the same text as the model name lookup's fallback. Dim Date has none: every rental has dates.",
    mistakes: [
      "A key value for the unknown member that a real row can also have.",
      "Different texts for 'unknown' in the dimension and in its lookups.",
    ],
    open: { canvas: "unknown", select: { t: "entity", key: "infocube:entity:bike" } },
  },
  {
    id: "m_infocube",
    chapter: "G",
    kind: "module",
    title: "InfoCube",
    short: "Dimensional modelling on top of the logical model: facts, dimensions and mappings from logical attributes.",
    problem: "Reports and a data warehouse need a star: facts with a grain and measures, dimensions with their history. InfoCube designs it from the logical model, so every dimensional attribute knows where it comes from.",
    how: [
      "A workspace's owner or admin turns it on in the workspace's Settings, under InfoCube. It needs the organization's licence.",
      "Create a fact or a dimension from the Cube tab, or a dimension from a logical entity with Create dimension from this…, then map its attributes from the logical model.",
      "The topics of chapter G cover each part.",
    ],
    example: "The example's Rental star: Fact Rental with Dim Customer, Dim Bike, Dim Station and Dim Date. Every organization sees it here, licence or not. The dimensions' surrogate keys and Dim Date's calendar have no feed: the warehouse makes them, so they show as not fed.",
    open: { canvas: "overview" },
  },
  {
    id: "m_infodoc",
    chapter: "H",
    kind: "module",
    title: "InfoDocumenter",
    short: "Documents generated from the model: data dictionary, mappings, diagrams, requirements.",
    problem: "The model has to reach people who will never open it: the business, the developers, an auditor. Copying it into a document by hand goes stale the day after.",
    how: [
      "A workspace's owner or admin turns it on in the workspace's Settings, under InfoDocumenter. It needs the organization's licence.",
      "Create a document from a preset, choose its sections and figures, then print it, save a PDF or export Markdown.",
      "A document made from a baseline shows the model as it was signed off.",
    ],
    example: "The example's three documents (a data dictionary, a source-to-target, a sign-off) come with chapter H.",
    open: { canvas: "overview" },
  },
  {
    id: "m_infocatalog",
    chapter: "J",
    kind: "module",
    title: "InfoCatalog",
    short: "A second app on the same repository: people who use the data find, read and describe what the modellers built.",
    problem: "Analysts and business users need to know what a term means, who answers for it and where its data comes from, without opening the model.",
    how: [
      "Open it from the InfoCatalog tile on the apps' page. It needs the organization's licence.",
      "Search across the organization or one workspace; filter by kind, classification, tag or owner.",
      "Open an item for its definition, lineage, impact, catalog entry, owner and steward.",
    ],
    example: "The example's catalog entries (Customer, Rental, Station; owner Operations team) come with chapter J.",
    open: { canvas: "overview" },
  },
  {
    id: "m_foureyes",
    chapter: "D",
    kind: "module",
    title: "Four-eyes approval",
    short: "The author of a change to a mapping or a requirement cannot approve it: someone else must.",
    problem: "An approved mapping is what the developers build. When its author also approves it, nobody has checked it.",
    how: [
      "An owner or admin ticks Four-eyes approval in the workspace's Settings, under Process.",
      "Then Approved needs a second person; every approval is logged either way (AD-06).",
    ],
    example: "Four-eyes is on in the example: its mappings are approved by Sam Reviewer, not by their author. CUSTOMER.PHONE → Customer.phone is still In review: Sam has not approved it yet.",
    open: { canvas: "overview" },
  },
  {
    id: "m_dv2",
    chapter: "L",
    kind: "module",
    title: "Data Vault 2.0 mode",
    short: "Hints for a Data Vault reading of the model: hubs from business keys, links, satellites by source. Nothing is generated or enforced.",
    problem: "A Data Vault team reads the same logical model differently. The hints show that reading without changing the model.",
    how: [
      "Tick Data Vault 2.0 mode in the workspace's Settings, under Methodology.",
      "Source table panels then show their Data Vault reading.",
    ],
    example: "The example's Data Vault classifications on BOOKING and FLEET come with chapter L.",
    open: { canvas: "overview" },
  },
  {
    id: "m_baselines",
    chapter: "I",
    kind: "module",
    title: "Baselines",
    short: "A frozen copy of the model at a moment, such as a sign-off, to compare with now and to document.",
    problem: "After a sign-off the model keeps changing. You need to say what was agreed and what has changed since.",
    how: [
      "Open the workspace's Baselines tab and create a baseline with a name, e.g. Stage 1 sign-off.",
      "Compare it with now, or with another baseline: old and new values side by side.",
      "With InfoDocumenter, make a document from a baseline or of the changes since it.",
    ],
    example: "The example's baseline Stage 1 sign-off comes with chapter I.",
    open: { canvas: "overview" },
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

/** The topic the page opens on without one (S48-03): "Organizations and workspaces". */
export const FIRST_HELP_TOPIC = HELP_TOPICS[0]!.id;

export const helpTopic = (id: string | null | undefined): HelpTopic => HELP_TOPICS.find((t) => t.id === id) ?? HELP_TOPICS[0]!;
