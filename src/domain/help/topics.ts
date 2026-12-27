// The help's topics (slice 48, Help 1; D-100; fix/help-1-content): the 22 active topics as Łukasz accepted them in
// `docs/prd/help-1-topics-v2.md` (10 December 2026), word for word but where the app says otherwise (the app wins; every
// change is listed in `docs/prd/fix-help-1-content-acceptance.md`), chapter B's 8 (slice 50, Help 2a) and chapter C's 11
// (slice 51, Help 2b; `docs/prd/help-2b-topics.md`, the changes in `slice-51-acceptance.md`), chapter D's 5 (slice 52,
// Help 2c; `docs/prd/help-2c-topics.md`, the changes in `slice-52-acceptance.md`), chapter G's 11 (slice 53, Help 3;
// `docs/prd/help-3-topics.md`, the changes in `slice-53-acceptance.md`), chapter E's 6 and I's 2 (slice 55, Help 4a;
// `docs/prd/help-4a-topics.md`, the changes in `slice-55-acceptance.md`), chapter F's 9 (slice 56, Help 4b;
// `docs/prd/help-4b-topics.md`, the changes in `slice-56-acceptance.md`), chapter H's 7 (slice 57, Help 4c;
// `docs/prd/help-4c-topics.md`, the changes in `slice-57-acceptance.md`), chapter J's 7 (slice 58, Help 5a;
// `docs/prd/help-5a-topics.md`, the changes in `slice-58-acceptance.md`) and chapter K's 4 (slice 59, Help 5b;
// `docs/prd/help-5b-topics.md`, the changes in `slice-59-acceptance.md`), and the guides of slices 60 to 70; nothing is still to come. Plain text with the help's inline marks (`label`, «message», ⟦code⟧, `inline.ts`): the page renders it
// escaped, as every text of the app. Pure.
//
// `open`: where "Open in example" goes, by keys of the example's seed (`src/data/example/`): the canvas and, for a term,
// the object selected and centred there. The help test checks every key against the seed.

/**
 * The guides about AI agents (slice 65: a tool of one's own; slice 70: the chat): the topics a server may not offer. While
 * `INFOMAPPER_AGENT_READ` is not on they have no place (`helpPlaces`, src/data/index.ts), so the help does not list them, and
 * no "?" leads to them.
 */
export const AGENT_HELP_TOPICS: readonly string[] = ["k_agent", "k_mcp"];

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
 * a source table (fix/help-1-content: `?card=source:`), a source system's panel (`?system=`) or a source column (`?row=`;
 * both slice 50) or a requirement (`?req=`, slice 55); since slice 56 (D-T5) a frame (`?frame=`) or a note (`?note=`) of the
 * canvas, by the arrivals the canvas page has had since slices 49 and 3a.
 */
export interface HelpTarget {
  t: "map" | "cmap" | "attr" | "entity" | "rel" | "table" | "system" | "column" | "req" | "frame" | "note";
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
  /** Slice 57 (D-V4, D-T4): a second chapter that lists the topic too (counted once; its kicker names `chapter`). */
  also?: HelpChapter;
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
  // slice 53 (D-H7): `dialog`, a module's tab dialog opened over the canvas (`?dialog=`, InfoCube's bus matrix)
  | { readonly canvas: string; readonly select?: HelpTarget; readonly dialog?: "bus-matrix" }
  // slice 59 (D-S5, D-T2): the People and Settings tabs
  | { readonly home: "overview" | "docs" | "baselines" | "conventions" | "people" | "settings" }
  // slice 55 (D-S5): a baseline's Compare opened on the Baselines tab (`?dialog=compare:{id}`), by the baseline's seed key
  | { readonly home: "baselines"; readonly compare: string }
  | { readonly project: string }
  // slice 58 (D-S6, D-T2): the example's catalog with an item of a kind the catalog shows open, a search typed, or the
  // lineage table from an item (`?item=`, `?q=`, `?tab=lineage&start=`: the catalog's own address, D-92, D-93)
  | { readonly catalog: HelpCatalogPlace }
  // slice 57 (D-S6, D-T3): a document of the example by its seed key, its pages (`/view`) or its editor, the editor with a
  // section selected by its type (`?section=`); the section's name as the editor shows it, for the words under the button
  | { readonly document: string; readonly view: "pages" | "editor"; readonly section?: { readonly type: string; readonly name: string } };

/** Slice 58 (D-T2): the kinds a help place may open in the example's catalog, by the catalog's own names. */
export type HelpCatalogKind = "entity" | "attribute" | "concept" | "source_system" | "source_table" | "source_column";

/** An item of the example's catalog: its kind and its row's key in the seed (`exampleId(key)` is its id). */
export interface HelpCatalogItem {
  readonly kind: HelpCatalogKind;
  readonly key: string;
}

/** Slice 58 (D-T2): the example's catalog, with an item open, a query searched, or the lineage table from an item. */
export interface HelpCatalogPlace {
  readonly item?: HelpCatalogItem;
  readonly q?: string;
  readonly table?: { readonly start: HelpCatalogItem };
}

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
      "`All apps` in the top bar opens the start page, `InfoLabs apps`: under the two apps it shows how InfoLabs fits together and what comes next, and `See everything InfoLabs does` lists what each app does today.",
      "The top bar's path starts with the organization, then the workspace: each name has a menu.",
      "The organization's menu lists your organizations; `Organization settings…` is there for Owners and Admins.",
      "The workspace's menu lists the workspaces of this organization with your role in each, then `Workspace home`, `Help and examples`, `Open the example` and, if you may, `New workspace` with its documentation language.",
      "On the workspace home the tabs are `Overview`, `Documentation` (with InfoDocumenter on), `Baselines (n)`, `People (n)`, `Metadata conventions` and `Settings`.",
      "A banner under the workspace's name says what you may do when you are not an editor, e.g. «You are a reader here: read-only.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's workspace home: Example – Bike rental, in the organization Example, with the line «Client: Example. The help's example: one bike rental model, the same for everyone and read-only. It grows with the app.»" },
      { do: "Read the banner.", see: "«You are a reader here: read-only.»" },
      { do: "Look at the tabs.", see: "`Overview`, `Documentation (3)`, `Baselines (2)`, `People (2)`, `Metadata conventions`, `Settings`: InfoDocumenter is on in the example, and two baselines were taken: the sign-off and the hand-over to developers." },
      { do: "Open People.", see: "Alex Modeller (Modeler) writes the model, Sam Reviewer (Reviewer) approves it." },
    ],
    notes: [
      { title: "A role is per workspace.", text: "You can be an Owner in one workspace and a Reader in another of the same organization." },
      { title: "An archived workspace is read-only for everyone,", text: "Owners included, until its Owner unarchives it (the banner, or `Workspace lifecycle` on its Overview)." },
    ],
    related: [
      { topic: "a_projects", why: "inside a workspace" },
      { topic: "k_roles", why: "who may do what in a workspace" },
      { topic: "m_baselines", why: "what was signed off" },
      { topic: "c_conventions", why: "a workspace's classifications, stereotypes and naming" },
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
      "A canvas tab's ⋯ → `Hide from my canvas tabs` keeps a canvas out of your own tabs in this project (colleagues still see it; it stays in the project, its tile faded). The project home's eye on a tile does the same. `+N hidden ▾` at the end of the tabs lists them: a name opens one as a temporary tab, the eye shows it again, `Show all in my tabs` shows them all.",
      "In the object browser, `Only what this project uses` narrows the list to what the project's canvases show.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The project home of Learn: A Getting started." },
      { do: "Look at Canvases.", see: "One canvas, Overview: logical model." },
      { do: "Switch project with the path's project menu.", see: "Seven projects, one per help chapter with canvases: Learn: A Getting started, Learn: B Sources, Learn: C The logical model, Learn: D Mappings, Learn: E Requirements, Learn: F Canvas, Learn: G InfoCube." },
      { do: "Open Learn: D Mappings.", see: "Eight canvases, one per topic: Topic: Direct copy, Topic: Transformation, Topic: Combined mapping, Topic: Several inputs, Topic: Statuses, Topic: Type check, Topic: Sent back to review, Topic: Mapping notes. The entity Customer stands on the overview and on Topic: Direct copy: it is the same Customer." },
    ],
    notes: [
      { title: "Removing a card from a canvas does not delete the object.", text: "It stays in the model and in the object browser; delete it from its panel if you really mean it." },
      { title: "A canvas shared by two projects is one canvas:", text: "moving a card moves it in both." },
    ],
    related: [
      { topic: "a_orgs", why: "where projects live" },
      { topic: "a_panels", why: "finding what a canvas shows" },
      { topic: "a_show", why: "bringing an object onto a canvas" },
      { topic: "f_frames", why: "grouping cards on a canvas" },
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
      "Shift+click or Ctrl+click (Cmd+click on a Mac) puts a card, a frame, a note or a requirement card into the selection or takes it out; drag on an empty spot of the canvas to lasso several (on a Mac, Ctrl+click opens the toolbox).",
      "The status bar counts the canvas's mapped attributes, mappings and drafts, type problems, relationships, covered requirements, open notes and model checks.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The overview, with the entity Rental selected." },
      { do: "Read the details panel's head.", see: "Entity · Link, then Rental: a link between Customer, Bike and Station (its stereotype is Link)." },
      { do: "Look at the object browser's Model tab.", see: "Four concepts, Customer, Rental, Fleet and Stations, with their ten entities; the counts in chips." },
      { do: "Switch to Sources.", see: "Four systems: BOOKING with CUSTOMER, STATION, RENTAL and CODE, DOCK_FEED with STATION_STATUS, FLEET (an Excel file) with BIKE, BIKE_MODEL, REPAIR and VISIT, and WEATHER with DAILY_WEATHER." },
      { do: "Click an empty spot of the canvas.", see: "The details panel shows the canvas: its mapping coverage and its model checks." },
    ],
    notes: [
      { title: "The dot tells where an object is:", text: "filled, on this canvas; ring, on another one; none, on no canvas yet." },
      { title: "Narrowing the left panel hides tabs, not data:", text: "look under `More ▾`." },
    ],
    related: [
      { topic: "a_nav", why: "finding an object and going back" },
      { topic: "a_show", why: "the canvas's model checks" },
      { topic: "c_attrs", why: "what an entity's panel holds" },
      { topic: "b_import", why: "where the Sources tab's tables come from" },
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
      { topic: "j_lineage", why: "following a value from source to report" },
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
      "A panel, a requirement or a document names an object, but you need to see it with its neighbours. And in a large model mistakes hide easily: a dimension without an unknown member, a key loaded from the wrong table, a type that does not fit. The app finds them for you; you decide what to do with each.",
    callout: { label: "Rule of thumb.", text: "A check is a question, not an error: close the gap, or keep it on purpose and say why in a note." },
    how: [
      "In any details panel, `Show on canvas` opens a canvas where the object is, selects it and centres it; on another project's canvas the app says «Switched to the project …».",
      "Not on any canvas? The panel says «Not on any canvas.» Drag it from the object browser onto one.",
      "A canvas you hid from your tabs is chosen last: only when no other canvas shows the object, and then it opens as a temporary tab.",
      "With nothing selected, the details panel lists the canvas's `Model checks`; click one to select its object. A panel lists its own object's checks at its top: an entity's, an attribute's, a relationship's, a mapping's.",
      "The project home's `Model consistency` and `Model checks` show one line per check with its severity, name and count; High is open, the others open with a click.",
      "The status bar's `Model checks` counts them for this canvas.",
      {
        text: "`High` is a mistake that gives wrong or missing data:",
        items: [
          "«Keys copied the wrong way»: the foreign key is on the one side of its relationship;",
          "«Keys loaded from the wrong table»: a key's column is declared as a foreign key to another table than the one its entity is loaded from;",
          "«Types that do not fit»: see The type check;",
          "«Rules that cannot run»: a CASE WHEN without a condition, or CASE( written for CAST(;",
          "with InfoCube, «Fact keys without a mapping», and approved feeds or unknown member values that no longer fit.",
        ],
      },
      "`Normal` is a question: duplicate names, copies without a relationship, «Optional keys against their relationship» (a key that may be empty although every row has the other side, or the reverse), «Direct mappings that keep a rule», with InfoCube «Dimensions without a business key», and others.",
      "«Business keys in the source, not in the model»: an attribute mapped from a column the source marks as a business key (BK), that is neither a business key nor a primary key; foreign keys and copies are left out. «Mark as business key» on its line fixes it in one undo step.",
      "«Names that break the naming rules»: the workspace's rules in Metadata conventions; «Rename to …» on a line renames to its proposal in one undo step. Both buttons are for Owners, Admins and Modelers.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Unknown member, nothing selected." },
      { do: "Read Model checks in the details panel.", see: "Two, on purpose, both «input not covered»: Bike.serial_number → Dim Bike.serial_number, and the feed of Fact Rental.rental_flags_key, which reads Rental.status." },
      { do: "Click Bike.serial_number → Dim Bike.serial_number.", see: "Its dimensional mapping is selected and shown: Sam approved it, but Bike.serial_number went back to review with FLEET's re-import, so it covers nothing yet." },
      { do: "Press Show on canvas in its panel.", see: "The canvas stays; it is shown again." },
      { do: "Open the project home of Learn: G InfoCube.", see: "Two groups in Model checks. Types that do not fit, `High` and open: Alex's two drafts into Station.geo_point (The type check). And Approved feeds over logical attributes not yet covered, with Bike.serial_number's feed and the two that read Rental.status, back in review since Alex's rule of 9 December (Junk dimension)." },
    ],
    notes: [
      { title: "Checks follow the canvas", text: "in the panel and the project on its home: a check on a card you never placed does not show in this canvas's panel." },
      { title: "A deliberate gap stays a check.", text: "Write a note next to it, so the next reader knows it was a choice." },
      { title: "What is only missing is no check:", text: "no source yet, no definition yet. It is listed under Model checks as «Not finished yet»." },
      { title: "The example has no business key line:", text: "every column BOOKING, STATION and FLEET mark as a business key feeds an attribute marked as one (or a copy, which is left out), and every name follows its naming rules." },
    ],
    related: [
      { topic: "a_unfinished", why: "what the model still lacks" },
      { topic: "a_nav", why: "getting back after a jump" },
      { topic: "c_naming", why: "the rules the naming line reads" },
      { topic: "unknown", why: "the row a missing key finds" },
      { topic: "f_focus", why: "seeing only what an object touches" },
    ],
    open: { canvas: "unknown" },
  },
  // slice 66 (D-S9, D-112): what the model still lacks, on the project home that shows the example's one gap
  {
    id: "a_unfinished",
    chapter: "A",
    kind: "guide",
    title: "Not finished yet",
    short: "What the model still lacks: attributes without a source, missing definitions, entities without a primary key. Normal while you are working on it, so nothing here is a mistake or marks a card.",
    problem:
      "A model in progress is never complete, and a mistake must not drown among things nobody has got to yet. So the app keeps the two apart: Model checks say what is wrong, Not finished yet says what is still to do. Near a sign-off the second list tells you what is left.",
    callout: { label: "Rule of thumb.", text: "While you model, look at Model checks. Before a sign-off, open Not finished yet as well and work it down." },
    how: [
      "Open the project's home. `Not finished yet` stands under `Model checks`, shut, with its count.",
      "Open it: each kind shows its title and its count, shut too. What you open stays open until you close the browser tab.",
      {
        text: "The kinds:",
        items: [
          "«No source»: a logical attribute that is neither mapped nor calculated;",
          "«No definition»: an entity, a fact, a dimension or a logical attribute without one;",
          "«No primary key»: a logical entity in which no attribute is a primary key;",
          "«Primary keys that may be empty»: older ones only, since marking a primary key turns `Can be empty` off by itself;",
          "«Dictionaries with only an id»: nothing but keys and copies, so there is no name or description to show;",
          "with InfoCube, «“Not additive across” is empty»: a semi-additive measure that does not say across what.",
        ],
      },
      "Open a kind and click a line: its object opens on a canvas. A kind shows its first 20 lines, then «Show all».",
      "Under «Primary keys that may be empty», `Turn off for all` with their number corrects every key of the kind in one step, also those not shown. One Undo brings them all back. Reviewers and readers see the lines without the button.",
      "Finish it, and the line is gone the next time the home opens. With nothing left it says «Nothing is unfinished.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The project home of Learn: C The logical model. Scroll down to `Not finished yet`: 1." },
      { do: "Open it, then «No definition».", see: "One line, left open on purpose: Weather.wind_speed_kmh. Every other entity and attribute has its definition." },
      { do: "Click the line.", see: "Weather opens on its canvas with wind_speed_kmh selected; its `Definition` is empty. No \"!\" on the row and no `Model checks` in its panel: a missing definition is not a mistake." },
    ],
    notes: [
      { title: "It follows the project:", text: "only entities with a card on one of the project's canvases are listed, as in Model checks." },
      { title: "After «Turn off for all» Model checks may show new lines,", text: "under «Optional keys against their relationship». That is right. A foreign key is compared with its relationship only once the primary key it copies cannot be empty; until then the primary key is the first thing to correct. So the lines were hidden, not caused: each is a foreign key whose `Can be empty` says something else than its relationship. Correct the one that is wrong." },
      { title: "An attribute whose column left the source", text: "is not «No source»: it had one. Model consistency lists it under «Attributes without an active source»." },
      { title: "It is not in documents.", text: "A document's Model readiness prints its own checks." },
    ],
    related: [
      { topic: "a_show", why: "what is wrong, not only missing" },
      { topic: "c_attrs", why: "where a definition is written" },
      { topic: "keys", why: "primary keys and Can be empty" },
      { topic: "h_documents", why: "Model readiness in a document" },
    ],
    open: { project: "c" },
  },
  // slice 61 (D-S9, D-106): the model export, on the example's workspace home, as Organizations and workspaces opens
  {
    id: "a_export",
    chapter: "A",
    kind: "guide",
    title: "Export the model",
    short: "One file with the model's full state, for AI agents, git and dbt. Every object carries its id; every reference gives its target's name and id.",
    problem:
      "An agent that reviews a model, a script that writes dbt sources and tests, a git history of what changed between two sign-offs: each needs the whole model as data, not as a document. The export writes it as one file, YAML or JSON, the same content in both. For documents, use InfoDocumenter.",
    callout: { label: "Rule of thumb.", text: "Follow the ids, not the names: two entities may share a name, an id never changes." },
    how: [
      "On the workspace home's `Overview`, press `Export model…` at the end of the row of counts. Every member may, in an archived workspace too.",
      "`Model state`: «Live model (changes as people work)», or a baseline, to export the model exactly as it was signed off.",
      "`Format`: `YAML` (the default) or `JSON`. The dialog lists what the file holds: concepts, entities, attributes, relationships, systems, tables, columns, mappings, requirements, and with InfoCube facts and dimensions.",
      "Press `Download`. The file is named after the workspace, the model state and the day, e.g. «retail-co-dwh-model-live-2026-12-17.yaml».",
      "`JSON Schema (model/v1)` downloads the format's description, for a program that checks a file before it reads it.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's workspace home, on its Overview." },
      { do: "Press Export model… at the end of the row of counts.", see: "«Export the model of Example – Bike rental», the live model, YAML, and what the file holds: 4 concepts, 10 entities, 60 attributes, 10 relationships, 4 systems, 10 tables, 59 columns, 60 mappings, 8 requirements, 5 facts and 5 dimensions." },
      { do: "Choose the baseline Stage 1 sign-off in Model state.", see: "One attribute, one column and one mapping fewer: Customer.phone, its column and its mapping came on 9 December, after the sign-off." },
      { do: "Press Download.", see: "«example-bike-rental-model-stage-1-sign-off-2026-12-08.yaml», which names the baseline and its time in its first lines." },
    ],
    notes: [
      { title: "The same model, the same bytes.", text: "Nothing in the file says when it was downloaded, so two exports of an unchanged model are identical and a change shows in git as its own lines. Moving a card on a canvas changes nothing." },
      { title: "The model's own state only.", text: "Statuses stay (a draft mapping, a retired column), but no coverage, type check or model check, and no person: who approved what stays in the app." },
      { title: "The levels apart.", text: "Entities and relationships are the logical model; facts, dimensions and their mappings are InfoCube's part of the file, while it is on." },
      { title: "Its rules", text: "are in the repository's docs/formats/model-v1.md: within model/v1 fields are only added, so a reader written today keeps working." },
    ],
    related: [
      { topic: "i_create", why: "the state you export from a baseline" },
      { topic: "h_markdown", why: "a document as Markdown, for people" },
      { topic: "a_orgs", why: "the workspace home" },
    ],
    open: { home: "overview" },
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
      "`Help` in the top bar, or `Help and examples` in the workspace's menu, opens the pages by chapter, A to L.",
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

  // ---- B. Sources (slice 50, Help 2a: `docs/prd/help-2a-topics.md` as Łukasz accepted it, the app's words where they
  // differ: `docs/prd/slice-50-acceptance.md` lists every change) ----
  {
    id: "b_systems",
    chapter: "B",
    kind: "guide",
    title: "Source systems and tables",
    short: "A source system is where data comes from: a database, an application, a file. Its tables and columns are the physical side of every mapping.",
    problem:
      "A logical model that does not know its sources is a wish list. Mapping each attribute to a real column, with its real type, shows what can be built, what is missing and what changes when a source changes. InfoMapper keeps the sources as they are described (by an import, never typed into the model by guesswork) so the description can be checked against the source again later.",
    callout: { label: "Rule of thumb.", text: "One source system per thing you import from: a database, an application's export, a file. Its schemas and tables come with the import." },
    how: [
      "The object browser's `Sources` tab lists the systems, their schemas and their tables; a table shows its column count, a file its format.",
      "Open a system's panel with the ⋯ button beside its name: its counts, `Re-import {system}…`, `Changes to resolve` and its `Imports`. A red count after the name is its open changes to resolve.",
      "Drag a table onto the canvas, or click it, for a card with its columns. A table's `Feeds entities` places the entities it feeds with `Add all to this canvas`.",
      "A table's panel: `From the source:` (the source's own comment), your `Note`, `Columns and where they go`, `Relationships between source tables`, `Feeds entities`.",
      "A column's panel: its type, `Classifications`, your `Note`, and `Feeds`: the mappings that read it.",
      "A table the import has not brought yet can be added by hand with `New source table`: a name and its columns, one per line («A name and a type; lines pasted from CREATE TABLE work too.»).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Source systems in Learn: B Sources, nothing selected." },
      { do: "Look at the Sources tab.", see: "Four systems: BOOKING (⟦booking.dbo⟧, four tables), DOCK_FEED (⟦dockfeed.public⟧, one), FLEET (⟦FLEET.xlsx.Sheets⟧, four) and WEATHER (⟦open-data.weather⟧, one). BOOKING and FLEET carry a red count: their open changes to resolve." },
      { do: "Open BOOKING's panel with its ⋯ button.", see: "«4 tables, 29 columns, 27 mapped, 1 missing from source», `Changes to resolve` (2) and `Imports` (2): the re-import of 9 December, then the first import of 8 December." },
      { do: "Click the card RENTAL.", see: "«912,400 rows · From the source: One row per rental, written when the bike is taken.», the `Note` «Loaded every night at 02:00 …», and under `Columns and where they go` each column with the attribute it feeds." },
      { do: "Click the card DAILY_WEATHER.", see: "«Source file (csv) of WEATHER», and under `Feeds entities` Weather with 6 mappings and City Mobility Report with 1." },
    ],
    notes: [
      { title: "A source table is never deleted by an import.", text: "A table or column that is gone is marked missing from source, so its mappings and history stay." },
      { title: "The source's comment and your note are separate.", text: "A re-import refreshes the comment and never touches your note." },
    ],
    related: [
      { topic: "b_import", why: "where the tables come from" },
      { topic: "b_changes", why: "what a re-import leaves to decide" },
      { topic: "b_class", why: "what a column is, in the app's terms" },
      { topic: "direct", why: "a column's value into an attribute" },
    ],
    open: { canvas: "sources" },
  },
  {
    id: "b_import",
    chapter: "B",
    kind: "guide",
    title: "Importing sources",
    short: "The import wizard reads a description of a source (a file, a query's result or a DDL script) and adds or updates its tables and columns in three steps, writing nothing until you import.",
    problem:
      "Typing tables and columns by hand is slow and wrong the day the source changes. An import takes the description from the source itself, and the same import repeated later tells you exactly what changed: new, changed, renamed and gone columns, and which mappings they touch.",
    callout: { label: "Rule of thumb.", text: "Import a whole schema when you can: the wizard can then tell a column that left from one that was simply not in the file." },
    how: [
      "An Owner, Admin or Modeler opens the wizard with `Import sources…` at the top of the Sources tab, or with `Re-import {system}…` in a system's panel: «Import sources into …», in three steps, `Source`, `Scope` and `Review changes`. Nothing is written until you import.",
      {
        text: "`Source`. `Into which system?`: `An existing system` or `A new system`. Then `Where does the description come from?`:",
        items: [
          "`A file`: «CSV in InfoMapper’s standard»: one row per column, the columns' names as the standard lists them;",
          "`A query on the database`: «We give the query; you run it»: choose the `Database` (SQL Server, PostgreSQL, Oracle; Snowflake and Databricks later), run the query, paste or load the result;",
          "`DDL scripts`: «CREATE TABLE scripts, translated to the standard»: CREATE TABLE, ALTER TABLE … ADD, COMMENT ON, MS_Description.",
        ],
      },
      "`Scope`. `What is missing from the source?`: «Anything in the imported schemas that is not in the file» (for a full snapshot of a schema) or «Only columns of the tables in the file» (for a file with a few tables).",
      "`Review changes`. New, changed, renamed and missing tables and columns, the mappings they touch, `Relationships between source tables`, `Suggested classifications` («Suggestions only. Untick what does not fit; you can change classifications on the column later.») and `Warnings`. A rename is offered where a column looks moved: «A rename keeps its mappings, classifications and notes.»",
      "`Import into {system}`. The system's panel lists the import under `Imports`, with `Show what it touched on the canvas`.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "BOOKING's panel on Topic: Source systems." },
      { do: "Read Imports.", see: "Two, newest first: the DDL re-import of 9 December, «booking-dbo.sql (translated)», and the query of 8 December, «pasted query result», both by Alex Modeller." },
      { do: "Press Show what it touched on the canvas on the re-import.", see: "The Changes view: STATION and CUSTOMER marked." },
      { do: "Open WEATHER's and DOCK_FEED's panels.", see: "One import each, both on 8 December: a CSV file, «weather-columns.csv», and a PostgreSQL query, «pasted query result»; both new systems." },
      { do: "Look for Re-import BOOKING….", see: "Not offered, and neither is `Import sources…`: the example is read-only." },
    ],
    notes: [
      { title: "Nothing is written until you press Import into.", text: "Leave the wizard at any step and nothing changed." },
      { title: "Your classifications and notes survive every re-import;", text: "the source's comment is refreshed." },
      { title: "A partial file with \"anything in the imported schemas\" marks everything else as missing.", text: "Use the second scope for a few tables." },
    ],
    related: [
      { topic: "b_systems", why: "what an import brings" },
      { topic: "b_changes", why: "what a re-import raises" },
      { topic: "b_states", why: "missing, back and retired" },
      { topic: "b_class", why: "the suggestions an import makes" },
    ],
    open: { canvas: "sources", select: { t: "system", key: "system:BOOKING" } },
  },
  {
    id: "b_changes",
    chapter: "B",
    kind: "term",
    title: "Re-import and changes to resolve",
    short: "A re-import compares the source with what the model knows and leaves a list of changes to resolve on the system's panel: each with its severity, what it touches and the actions that settle it.",
    problem:
      "A source changes under the model: a column disappears, a new one arrives, a key widens. Silently applied, the change breaks mappings that were approved and documents that were signed. Ignored, the model drifts from the source. The app takes the change in, but makes every consequence a decision for a person.",
    callout: { label: "Rule of thumb.", text: "High first: a change on an approved mapping or a business key. Normal ones can wait, not forever." },
    how: [
      "Before the import, the review step says what will be raised, e.g. «After the import, 3 changes to resolve, 1 of them high. They wait on BOOKING’s page until you decide: …».",
      "Open the system's panel: `Changes to resolve` (n), high first, then oldest.",
      {
        text: "Each change has a kind:",
        items: [
          "`Column left the source` / `Table left the source`",
          "`New column to decide` / `New table to decide`",
          "`Mapping no longer fits the source`",
          "`Business key column changed`",
          "`Rule updated for a renamed column`",
        ],
      },
      "Choose an action: `Retire: keep as historical`, `Move its mappings…`, `Delete…`, `Map to an attribute…`, `Not needed`, `Already mapped: settle`, `Decide column by column`, `Approve the mapping again`, `Leave it in review`, `Acknowledge`. A form shows what happens before anything does; every action is one undo step.",
      "Settled changes move to the resolved history, e.g. «Retired: kept as historical».",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "FLEET's panel on Topic: Re-import." },
      { do: "Read Changes to resolve.", see: "One, `High`: `Business key column changed` on Sheets.BIKE.SERIAL_NO: «The approved mapping to Bike.serial_number went back to review: business key column changed type, varchar(16) → varchar(20).» No action buttons: the example is read-only." },
      { do: "Click Sheets.BIKE.SERIAL_NO on the card, then its mapping under Feeds.", see: "SERIAL_NO → Bike.serial_number is back `In review`, with «Sent back to review after a source change: business key column changed type, varchar(16) → varchar(20).» Sam has to approve it again. Until then InfoCube's model check «Approved feeds over logical attributes not yet covered» names Dim Bike.serial_number, which reads it." },
      { do: "Open 1 resolved change.", see: "BIKE.PURCHASED: `Column left the source`, «Retired: kept as historical», by Alex Modeller." },
      { do: "Open BOOKING's panel with its ⋯ button in the Sources tab.", see: "Two normal changes: `New column to decide` STATION.CAPACITY («New in the source, int.») and `Column left the source` CUSTOMER.CREATED_BY («Not in the file. Was varchar(30).»)." },
    ],
    rules: [
      { when: "A column with an approved mapping leaves the source", what: "`Column left the source`, high" },
      { when: "A column without one leaves", what: "The same, normal; the column is marked missing from source" },
      { when: "A business key column changes type", what: "`Business key column changed`, high; its approved mappings go back to review: «The approved mapping to … went back to review: business key column changed type, … → ….»; without one: «Business key column changed type, … → …. Hash keys built on it change too.»" },
      { when: "A mapping's column no longer fits its attribute's type", what: "`Mapping no longer fits the source`, high; back to review" },
      { when: "A renamed column appears in a rule", what: "`Rule updated for a renamed column`, normal" },
      { when: "Four-eyes is on", what: "«You changed or imported these last, so someone else has to approve them.»" },
    ],
    notes: [
      { title: "Deleting what left the source.", text: "Delete only what never mattered; retire what had mappings, so history and documents still explain it." },
      { title: "Approving again without reading why.", text: "The change's detail says what moved; check the type and the rule first." },
      { title: "Leaving New column to decide open for months.", text: "Decide: map it, or mark it not needed." },
    ],
    related: [
      { topic: "b_import", why: "where a re-import starts" },
      { topic: "b_states", why: "what a column is after it" },
      { topic: "m_foureyes", why: "who approves again" },
      { topic: "b_dvread", why: "hash keys on a business key" },
    ],
    open: { canvas: "reimport", select: { t: "system", key: "system:FLEET" } },
  },
  {
    id: "b_states",
    chapter: "B",
    kind: "term",
    title: "Missing, back, retired and not needed",
    short: "A source column has a state besides its mappings: present, missing from source, back in the source, retired (historical) or marked not needed.",
    problem:
      "\"Not used\" can mean four different things: not decided yet, deliberately not needed, gone from the source, or gone and kept for history. A reviewer, an auditor or the next modeller cannot tell them apart unless the model says which.",
    callout: { label: "Rule of thumb.", text: "Every unused column is a decision waiting: map it, or say it is not needed." },
    how: [
      "In a table's panel, `Columns and where they go` shows each column's attribute, or missing, retired, not needed, or not used.",
      "Missing from source: set by an import; the panel says «Missing from source since {date}»; the card strikes the row through; in the Sources tab its table shows a dot: «Some columns are missing from source.»",
      "Back in the source: a later import finds it again, and its change to resolve settles itself: «Back in the source on {date}».",
      "Retired: a change settled with `Retire: keep as historical`: «Retired: historical since {date}». «Retiring keeps the history instead; in Data Vault the column stays in its satellite.»",
      "Not needed: a column's panel shows `Marked not needed` and `Mark as needed`. It is never final.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The table CUSTOMER on Topic: Column states." },
      { do: "Read Columns and where they go.", see: "CREATED_BY: missing (it was marked not needed already; its panel shows both)." },
      { do: "Select BIKE.", see: "PURCHASED: retired. Its mapping into Bike.purchase_date stays for history, so the project's Model consistency lists Bike.purchase_date under «Attributes without an active source»: kept on purpose." },
      { do: "Select DAILY_WEATHER.", see: "WIND_DIR: not needed; each of the others goes to Weather, and OBS_DATE, DISTRICT and PRECIP_MM also to City Mobility Report.rainy_days." },
      { do: "Select WIND_DIR.", see: "`Marked not needed`; `Mark as needed` is not offered in the read-only example." },
    ],
    rules: [
      { when: "An import's scope covers a schema and a column is not in the file", what: "Missing from source since that day; a change to resolve" },
      { when: "The scope is only the file's tables", what: "Columns of other tables are left alone" },
      { when: "A missing column comes back", what: "«Back in the source on {date}»; its mappings and notes are still there" },
      { when: "A missing column is retired", what: "«Retired: historical since {date}»; kept with its mappings for history" },
      { when: "A column is marked not needed", what: "Shown in the table's list; `Mark as needed` undoes it" },
    ],
    notes: [
      { title: "\"Not used\" left as an answer.", text: "It says nothing; mark not needed what you decided against." },
      { title: "Retiring a column that is only renamed.", text: "Accept the rename in the review instead: it keeps the mappings." },
    ],
    related: [
      { topic: "b_changes", why: "the decisions that set the states" },
      { topic: "b_import", why: "the scope that marks columns missing" },
      { topic: "b_notes", why: "why a column is not needed" },
    ],
    open: { canvas: "states", select: { t: "table", key: "table:customer" } },
  },
  {
    id: "b_rels",
    chapter: "B",
    kind: "term",
    title: "Relationships between source tables",
    short: "The foreign keys the source declares, imported with its tables: which table's column points to which.",
    problem:
      "To map a logical relationship (a rental belongs to a customer) you need to know how the source joins its tables. A foreign key declared in the source is a fact; one guessed from column names is not, and the next import would not know it.",
    callout: { label: "Rule of thumb.", text: "A source relationship is what the source declares. What it does not declare, the logical model says." },
    how: [
      "A table's panel lists `Relationships between source tables`: each by its name, from its columns to the other table.",
      "They come from an import: the review step shows them under `Relationships between source tables`, new or «No longer declared in the source».",
      "«None known. They come from foreign keys in an import.» There is no way to draw one by hand.",
      "Where the source does not declare a key, draw the relationship in the logical model and copy the key there.",
      "The Data Vault reading uses them for links: «Link to … via …».",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The table RENTAL on Topic: Source relationships." },
      { do: "Read Relationships between source tables.", see: "Two: CUST_ID → dbo.CUSTOMER, named FK_RENTAL_CUSTOMER, and START_STATION_ID → dbo.STATION, named FK_RENTAL_START_STATION." },
      { do: "Look for END_STATION_ID.", see: "No relationship: BOOKING does not declare that foreign key. It is classified `Link key`, so the Data Vault reading asks which table it points to." },
      { do: "Select the logical Rental.", see: "`Relationships` lists both station references, «Station starts Rental» and «Station ends Rental», each with its role (Start station, End station): the logical model says what the source does not." },
    ],
    rules: [
      { when: "An import's file declares a foreign key", what: "It becomes a relationship between source tables" },
      { when: "A later import no longer declares it", what: "«No longer declared in the source»; marked missing" },
      { when: "A table has none", what: "«None known. They come from foreign keys in an import.»" },
    ],
    notes: [
      { title: "Expecting a foreign key the source never declared.", text: "Many sources join by convention only; model it logically." },
      { title: "Importing one table at a time.", text: "A foreign key to a table outside the file cannot be resolved; import the schema." },
    ],
    related: [
      { topic: "b_systems", why: "a table's panel" },
      { topic: "keys", why: "the logical side of a key" },
      { topic: "c_rels", why: "drawing the logical relationship" },
      { topic: "b_dvread", why: "links from the source's keys" },
    ],
    open: { canvas: "relationships", select: { t: "table", key: "table:rental" } },
  },
  {
    id: "b_class",
    chapter: "B",
    kind: "term",
    title: "Classifications",
    short: "Tags on source tables and columns with a fixed meaning: Business key, Personal data, Technical / audit and others, and your workspace's own.",
    problem:
      "The same facts about a column matter to many people: privacy needs to know what is personal data, the warehouse which column is the business key, the loading team which columns are audit fields. Written in notes, they cannot be searched, counted or used by the app.",
    callout: { label: "Rule of thumb.", text: "Classify what the app or a reviewer acts on; write a note for everything else." },
    how: [
      "In a column's or table's panel, `Classifications`: press the ones that apply; press again to remove.",
      {
        text: "The groups:",
        items: [
          "`General`: for a column Business key, Personal data, Technical / audit, Load date, Record source, Effective date; for a table Master data, Transactions, Reference / code list, Staging, Log / audit, History (SCD2);",
          "`Data Vault 2.0`, only in its mode: for a column Link key, Dependent child key, Driving key, Multi-active key; for a table Hub candidate, Link candidate, Satellite source;",
          "`This workspace`: your own.",
        ],
      },
      "`Edit the list…` opens Metadata conventions, where Owners, Admins and Modelers add the workspace's own classifications.",
      "An import suggests some (`Suggested classifications`); a column's source line may say «The file says …; your classifications are kept.»",
      "Classifications are «Yours: a re-import never changes them.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The column CUSTOMER.CUST_NO on Topic: Classifications." },
      { do: "Read Classifications.", see: "`Business key` pressed." },
      { do: "Select FIRST_NAME, LAST_NAME, EMAIL and PHONE.", see: "`Personal data`." },
      { do: "Select STATION_STATUS.LAT.", see: "GPS data under `This workspace`: the workspace's own classification." },
      { do: "Press Edit the list….", see: "Metadata conventions: GPS data among the columns' classifications, marked own, code GPS, used 2×, with its definition «Latitude or longitude of a place, in decimal degrees.»" },
    ],
    rules: [
      { when: "A re-import", what: "Never changes your classifications" },
      { when: "A Business key column changes type", what: "`Business key column changed`, high" },
      { when: "Data Vault 2.0 mode is on", what: "The table's reading is built from the classifications" },
      { when: "An own classification is removed", what: "It leaves every column; a change raised on it settles: «Settled: the classification … was removed»" },
    ],
    notes: [
      { title: "Personal data left unclassified.", text: "Privacy questions then need a person to read every column." },
      { title: "An own classification that repeats a general one.", text: "Use the general one; the app and the Data Vault reading know it." },
    ],
    related: [
      { topic: "b_dvread", why: "what the reading is built from" },
      { topic: "keys", why: "business keys in the logical model" },
      { topic: "c_conventions", why: "the workspace's own list" },
    ],
    open: { canvas: "classifications", select: { t: "column", key: "column:customer.CUST_NO" } },
  },
  {
    id: "b_notes",
    chapter: "B",
    kind: "term",
    title: "Notes on tables and columns",
    short: "What a modeller should know about a table or column, written beside the source's own comment and kept through every re-import.",
    problem:
      "Sources come with little documentation, and what the team learns (\"ended rentals only after 02:00\", \"three letters, see CODE\") lives in chats and heads. It is lost when people move on, and the next import cannot carry it.",
    callout: { label: "Rule of thumb.", text: "The source's comment says what the source says; your note says what you found out." },
    how: [
      "In a table's panel, `Note`: «What this table holds, who owns it, how it is loaded»; «Separate from the source’s comment.»",
      "In a column's panel, `Note`: «What a modeller should know: meaning, quirks, which values to expect».",
      "`From the source:` above it shows the source's own comment, refreshed by every import.",
      "Notes are kept through re-imports, renames and retirement, and printed by InfoDocumenter's `Source tables` and `Classification register` sections.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The column STATUS_CD of RENTAL on Topic: Notes." },
      { do: "Read its Note.", see: "«Three letters; see CODE, category RENTAL_STATUS.»: the reason the Transformation's rule filters by category." },
      { do: "Click the card RENTAL's header.", see: "Its `Note`: «Loaded every night at 02:00 from the booking app's replica; rentals still running have END_TS empty.», beside the source's own comment «One row per rental, written when the bike is taken.»" },
    ],
    rules: [
      { when: "A re-import", what: "Refreshes `From the source:`; your note stays" },
      { when: "A rename accepted in the review", what: "«A rename keeps its mappings, classifications and notes.»" },
      { when: "A column is retired", what: "Its note stays with it" },
    ],
    notes: [
      { title: "Copying the source's comment into the note.", text: "It is shown already, and goes stale in your copy." },
      { title: "A mapping's reasoning in the column's note.", text: "Put it on the mapping's `Note`, where reviewers read it." },
    ],
    related: [
      { topic: "b_systems", why: "a table's and a column's panel" },
      { topic: "d_notes", why: "where a mapping's reasoning goes" },
      { topic: "b_states", why: "why a column is not needed" },
    ],
    open: { canvas: "notes", select: { t: "column", key: "column:rental.STATUS_CD" } },
  },
  {
    id: "b_dvread",
    chapter: "B",
    kind: "term",
    title: "The Data Vault reading of a table",
    short: "In Data Vault 2.0 mode, each source table's panel reads its classifications and keys as hubs, links and satellites: hints only, nothing is created.",
    problem:
      "A Data Vault is built from the sources, table by table: business keys become hubs, foreign keys links, the rest satellites, split by personal data or change rate. Deciding it in a spreadsheet next to the model loses the link to the source's real columns and their classifications.",
    callout: { label: "Rule of thumb.", text: "Classify first, read second: the reading is only as good as the business keys you marked." },
    how: [
      "Turn on `Data Vault 2.0 mode` (see the module topic).",
      "Classify the table's columns: Business key, Link key, Dependent child key, Driving key, Multi-active key, Effective date, Personal data, Technical / audit, Load date, Record source.",
      {
        text: "Read the table's `Data Vault reading`:",
        items: [
          "«Hub on …»;",
          "«Link to … via …» («(foreign key; not marked Link key)» when only the source's key says so);",
          "«Satellite with n descriptive columns; m with personal data: consider a separate satellite for …»;",
          "and the special cases (dependent child key, driving key, multi-active, effective-dated).",
        ],
      },
      "«Hints from the classifications and the source’s keys; nothing is created.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The table RENTAL on Topic: Data Vault reading." },
      { do: "Read Data Vault reading.", see: "«Hub on RENTAL_NO», «Link to CUSTOMER via CUST_ID (foreign key; not marked Link key)», «Link to STATION via START_STATION_ID (foreign key; not marked Link key)», «Link key END_STATION_ID with no relationship known: which table does it point to?» and «Satellite with 6 descriptive columns»." },
      { do: "Select BIKE.", see: "«Hub on SERIAL_NO»: the business key whose type FLEET's re-import just changed (Re-import and changes to resolve)." },
      { do: "Select STATION_STATUS.", see: "No business key, so no hub: «Satellite with 4 descriptive columns»." },
    ],
    rules: [
      { when: "A Link key has no relationship", what: "«Link key … with no relationship known: which table does it point to?»" },
      { when: "A table is a hub candidate without a business key", what: "«Marked as a hub candidate, but no column is a business key yet»" },
      { when: "Key and technical columns", what: "Left out of the satellite's descriptive columns" },
      { when: "The mode is off", what: "No reading is shown" },
    ],
    notes: [
      { title: "A foreign key not marked Link key.", text: "The reading still finds the link, but says so: mark it to confirm." },
      { title: "Personal data in one big satellite.", text: "Follow the hint: a separate satellite makes deletion and access rules simple." },
    ],
    related: [
      { topic: "m_dv2", why: "switching the mode on" },
      { topic: "b_class", why: "what the reading is built from" },
      { topic: "b_rels", why: "links from the source's keys" },
      { topic: "keys", why: "business keys in the logical model" },
    ],
    open: { canvas: "dvreading", select: { t: "table", key: "table:rental" } },
  },

  // ---- C. The logical model (Help 1's Keys and Calculated; slice 51, Help 2b, the rest; the chapter's order, D-C8) ----
  {
    id: "c_concepts",
    chapter: "C",
    kind: "term",
    title: "Concepts and colours",
    short: "A concept groups the entities of one business subject (Customer, Rental, Fleet, Stations) and gives them a colour, so a canvas and the object browser show at once where each entity belongs.",
    problem:
      "A model of a hundred entities read as one list is a phone book. People think in subjects: \"everything about the fleet\", \"everything about our customers\". Without that grouping, ownership, scope and the first questions of a new reader (\"where do I start?\") have no answer.",
    callout: { label: "Rule of thumb.", text: "A concept is a subject the business would put a person in charge of. Five to fifteen concepts for a warehouse; not one per entity." },
    how: [
      "At the foot of the `Model` tab, `New concept` («Concept name, then Enter»); the `+` on a concept's head adds an entity to it.",
      { text: "A concept's `Concept options` menu:", items: ["`New entity in {concept}`;", "`Rename` (or a double-click on its head);", "`Write a definition…` or `Edit definition…`;", "`Delete concept…`."] },
      "Write its definition: what the subject covers and what it does not.",
      "Choose its colour in `Metadata conventions` under `Concept colours`. Cards, tree heads and frames take it.",
      "Move an entity to another concept with its panel's `Concept` field.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Concepts, Customer selected." },
      { do: "Look at the cards.", see: "Four colours: blue Customer, teal Rental, pink Fleet (Bike Model and Bike), green Stations (Station)." },
      { do: "Open the Model tab.", see: "The same four concepts as group heads, each with its entities and their count." },
      { do: "Point at Customer's head in the Model tab.", see: "Its tooltip is its definition: «Customer: People who hold an account and rent bikes: their account, contact data and who referred them.»" },
      { do: "Select Bike Model.", see: "`Concept`: Fleet." },
    ],
    rules: [
      { when: "A concept is deleted", what: "Its entities are not: «Entities are not deleted with a concept; move them first.», and `Move them to` says where they go" },
      { when: "A concept has no definition", what: "Its menu offers `Write a definition…`; its head's tooltip says «no definition yet.»" },
      { when: "A new entity is made outside a concept frame", what: "The app asks for its concept, «Concept for the new entity», and can create one" },
    ],
    notes: [
      { title: "One concept per source system.", text: "Concepts are business subjects; BOOKING's tables belong to Customer, Rental and Stations." },
      { title: "Colours chosen per canvas.", text: "The colour belongs to the concept, everywhere; that is what makes it readable." },
    ],
    related: [
      { topic: "c_entities", why: "what a concept groups" },
      { topic: "a_panels", why: "the Model tab of the object browser" },
      { topic: "c_conventions", why: "where the colours are chosen" },
      { topic: "j_concept", why: "how InfoCatalog shows it" },
    ],
    open: { canvas: "concepts", select: { t: "entity", key: "entity:customer" } },
  },
  {
    id: "c_entities",
    chapter: "C",
    kind: "term",
    title: "Entities and stereotypes",
    short: "An entity is a thing the business keeps data about; its stereotype says what kind of thing: Object, Link, Dictionary, Context or Informative.",
    problem:
      "\"Customer\", \"Rental\", \"Bike Model\" and \"City Mobility Report\" are all entities, but they behave differently: one has its own life, one connects others, one is a code list, one only reports. Treated alike, their keys, history and loading are designed alike, and wrongly.",
    callout: { label: "Rule of thumb.", text: "Ask what gives the entity its identity: itself (Object), the things it connects (Link), a code (Dictionary), another object and a time (Context), or nothing of its own (Informative)." },
    how: [
      "Create an entity with the canvas's Entity tool, or `New entity in {concept}` in the object browser.",
      "In its panel: `Name`, `Alias`, `Stereotype`, `Concept`, `Definition` («What this entity means for the business. Click to write it.»).",
      {
        text: "Choose the `Stereotype`; its definition shows under the fields:",
        items: [
          "`Object`: «A business thing with its own identity and life cycle: customer, product, order.»",
          "`Link`: «Connects objects and takes its identity from them, e.g. an order line.»",
          "`Dictionary`: «A list of codes and their meanings (reference data).»",
          "`Context`: «Describes another object in a given context or over time, e.g. a role or a changing set of attributes.»",
          "`Informative`: «Derived or reported information, not a business object of its own.»",
        ],
      },
      "The panel's head reads «Entity · {stereotype}»; the tree shows the stereotype after the name.",
      "A workspace may add its own stereotypes in `Metadata conventions` (`Entity stereotypes`).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Entities and stereotypes, Customer selected." },
      { do: "Read the head and Stereotype.", see: "«Entity · Object», and Object's definition under the fields." },
      { do: "Select Rental, Bike Model, Weather and City Mobility Report in turn.", see: "Link, Dictionary, Context, Informative: one of each." },
      { do: "Read Rental's Definition.", see: "«One hire of one bike by one customer, from taking it at a station to returning it.»" },
    ],
    rules: [
      { when: "A stereotype is changed", what: "The head and the tree follow once saved" },
      { when: "An own stereotype is removed", what: "You choose the stereotype its entities get instead; «One undo step brings back the stereotype and every entity's.»" },
      { when: "An entity is deleted", what: "The delete dialog lists what goes with it: its attributes, mappings and relationships, and the canvases it leaves" },
    ],
    notes: [
      { title: "Everything an Object.", text: "Rental is a Link: its identity is a customer, a bike and a time, not its own." },
      { title: "A report modelled as an Object.", text: "City Mobility Report has no life of its own; it is Informative." },
      { title: "No definition.", text: "The name is not the meaning: \"Rental\" can be a contract, a ride or a payment." },
    ],
    related: [
      { topic: "c_concepts", why: "the subject an entity belongs to" },
      { topic: "c_context", why: "the Context stereotype in use" },
      { topic: "c_informative", why: "the Informative stereotype in use" },
      { topic: "c_conventions", why: "the workspace's own stereotypes" },
    ],
    open: { canvas: "entities", select: { t: "entity", key: "entity:customer" } },
  },
  {
    id: "c_attrs",
    chapter: "C",
    kind: "term",
    title: "Attributes and data types",
    short: "An attribute is one fact the entity holds; its data type, with its length or precision, says what values it can take, platform-neutral.",
    problem:
      "A logical type decides what the physical column will be and whether a source fits. \"string\" without a length lets a 500-character value through review and breaks the load; a price without scale rounds money. The type check against sources is only as good as the types you give.",
    callout: { label: "Rule of thumb.", text: "Give every string a length and every decimal a precision and scale; use the source's as a start." },
    how: [
      "`Add attribute` in the entity's panel or its card's menu, or drop a source column on the card's header: the new attribute takes the column's name, type and length.",
      "`Data type`: `string`, `integer`, `decimal`, `boolean`, `date`, `datetime`, `json`, `custom`, each with its line in the list («Text of any length.» …).",
      "`Length` for string; `Precision` and `Scale` for decimal; for `custom`, the type's name («The type’s name, e.g. uuid.»).",
      "`Flags`: `Primary key`, `Foreign key`, `Business key`, `Personal data`, `Can be empty`.",
      "`Definition`: «What this attribute means for the business. Click to write it.»",
      "`Position on the entity`: move it up or down (Ctrl ↑ ↓).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Attributes, Customer.email selected." },
      { do: "Read Data type.", see: "`string`, `Length` 120; in `Flags`, `Personal data`." },
      { do: "Select Rental.price.", see: "`decimal`, `Precision` 8, `Scale` 2." },
      { do: "Select Station.geo_point.", see: "`custom`, ⟦geography⟧: a type the logical list does not have. Alex's two drafts from the dock feed's LAT and LON feed it, both with a type problem: its dot on the card is orange, with 2." },
      { do: "Select Customer.email again and open CUSTOMER.EMAIL under `Comes from`.", see: "The mapping's type check compares the lengths: «varchar(120) fits string(120).»" },
    ],
    rules: [
      { when: "A source column does not fit the type", what: "The mapping's type check says why; the status bar counts it under Type problems" },
      { when: "A copy follows its original", what: "Its type, length, precision, scale and Personal data are read-only: «Follows …»" },
      { when: "`custom` is chosen", what: "The type check fits only a column whose type has that name, e.g. ⟦geography⟧" },
    ],
    notes: [
      { title: "\"string\" without a length.", text: "It hides the decision the developer then makes alone." },
      { title: "A money amount as float.", text: "Use decimal with a scale." },
      { title: "Units only in the definition.", text: "Put them in the name (⟦distance_km⟧) as the conventions say." },
    ],
    related: [
      { topic: "keys", why: "the key flags" },
      { topic: "direct", why: "the type check on a mapping" },
      { topic: "d_typecheck", why: "how a column's type is compared" },
      { topic: "c_copy", why: "a type that follows its original" },
      { topic: "c_conventions", why: "names with units" },
    ],
    open: { canvas: "attributes", select: { t: "attr", key: "attribute:customer.email" } },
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
      "Marking a `Primary key` turns `Can be empty` off in the same step. The box is then disabled, and under the flags it says «A primary key can never be empty.»",
      "To make a foreign key, use `Copy` in the key's row menu, then `Paste attribute “…”` in the other entity's card menu. A copy of a primary key is flagged `Foreign key` at once.",
      "A foreign key that is already there and is no copy: `Link as a copy of…` in its panel. Choose the primary key it stands for; the keys of related entities come first. The dialog says what changes before you click `Link`. The foreign key keeps its name, definition, mappings and requirements.",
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
      { when: "A key's column is declared in the source as a foreign key to another table", what: "Model check «Keys loaded from the wrong table»: the values would not match the entity the key points to" },
      { when: "`Can be empty` on a copied key and the minimum on its relationship disagree", what: "Model check «Optional keys against their relationship»" },
      { when: "You unmark a primary key", what: "`Can be empty` stays off; you may turn it on again" },
      { when: "An older primary key may still be empty", what: "It is listed on the project home under «Not finished yet». Turn `Can be empty` off there or in its panel" },
      { when: "You link a foreign key to a key of another type", what: "It takes the key's type and `Personal data`, and so do its own copies, in the same step; one undo reverts all" },
      { when: "You link it to a key of an entity it has no relationship with", what: "Allowed. Model check «Keys copied without a relationship» then asks for the relationship" },
      { when: "The key you choose is itself a copy of this foreign key", what: "It is not offered: an attribute cannot be a copy of itself" },
    ],
    notes: [
      { title: "A foreign key typed by hand.", text: "It looks right until the key is widened. Copy it instead, or link the one you have with `Link as a copy of…`." },
      { title: "A surrogate id as the business key.", text: "⟦customer_id⟧ changes when systems migrate; ⟦customer_number⟧ is what people use." },
      { title: "Two references without roles.", text: "Rental points to Station twice; without \"Start station\" and \"End station\" nobody knows which copy is which." },
    ],
    related: [
      { topic: "calc", why: "using a copied value in a calculation" },
      { topic: "roles", why: "two references to one dimension" },
      { topic: "c_rels", why: "drawing the reference itself" },
      { topic: "b_class", why: "Business key and Personal data on source columns" },
    ],
    open: { canvas: "keys", select: { t: "attr", key: "attribute:bike.model_code" } },
  },
  {
    id: "c_copy",
    chapter: "C",
    kind: "term",
    title: "Copy and paste an attribute",
    short: "Copy an attribute and paste it into another entity: the copy follows its original's type and personal data, and says where it was copied from.",
    problem:
      "The same fact appears in several entities: a station's code in the station and in the city's report. Typed twice, the two drift: one is widened, the other is not. A copy that follows its original keeps them in step.",
    callout: { label: "Rule of thumb.", text: "Paste, do not retype: any attribute that means the same as another one somewhere else." },
    how: [
      "In the attribute's row menu on the card, `Copy`.",
      "In the other entity's card menu, `Paste attribute “…”`.",
      "A copy of a primary key is flagged `Foreign key` at once; any other copy is a plain copy that follows.",
      "The copy takes the original's alias and definition, which you may change. Its panel says `Copied from` with a link; the original's lists its `Copies`.",
      "A copy also comes about in two other ways: a model import writes the foreign keys as copies, and `Link as a copy of…` in a foreign key's panel turns the one you already have into a copy.",
      "`Stop following` makes the copy independent.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Copy and paste, City Mobility Report.station_code selected." },
      { do: "Read Copied from.", see: "Station.station_code; its type is read-only: «Follows Station.station_code.»" },
      { do: "Click the link.", see: "Station.station_code: `Business key`, and under `Copies`, City Mobility Report.station_code." },
      { do: "Select City Mobility Report.station_id.", see: "A copy of Station.station_id, a primary key: flagged `Foreign key`. station_code, a copy of a business key, is not; its panel asks «Is station_code a business key too?», since STATION.STATION_CD is one in the source: not in the report, whose key is the station and the month." },
    ],
    rules: [
      { when: "The original's type changes", what: "Every copy follows in the same step; one undo reverts all" },
      { when: "You change a followed field on a copy", what: "Refused: «This attribute follows …. Use “Stop following” to change it.»" },
      { when: "A primary key is pasted", what: "The copy is flagged `Foreign key`" },
    ],
    notes: [
      { title: "Pasting to \"save typing\" a different meaning.", text: "A copy says \"the same fact\"; a lookalike with another meaning should be a new attribute." },
      { title: "Stop following to fix a type quickly.", text: "Fix the original instead; every copy follows." },
    ],
    related: [
      { topic: "keys", why: "copies of keys" },
      { topic: "c_attrs", why: "the type a copy follows" },
      { topic: "c_rels", why: "the relationship a key's copy carries" },
    ],
    open: { canvas: "copy", select: { t: "attr", key: "attribute:report.station_code" } },
  },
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
      { topic: "e_coverage", why: "how a calculation counts for a requirement" },
    ],
    open: { canvas: "calc", select: { t: "attr", key: "attribute:rental.duration_min" } },
  },
  {
    id: "c_aliases",
    chapter: "C",
    kind: "term",
    title: "Aliases",
    short: "An alias is another name for an entity or attribute (a business word, a translation); a canvas can show aliases instead of names.",
    problem:
      "The model's names follow conventions (⟦duration_min⟧); the business says \"ride time\"; the operations team says \"rider\" for customer. One name cannot serve all audiences, and a second copy of the model for each would drift.",
    callout: { label: "Rule of thumb.", text: "The name is for the model and its conventions; the alias is for a reader. Show aliases on the canvas you present." },
    how: [
      "In an entity's or attribute's panel, `Alias` («Another name, e.g. a translation»).",
      "On a canvas, `Names` in the toolbar: `Entity aliases`, `Attribute aliases`.",
      "A card can show its alias or its name on its own: its menu's `Entity name` and `Attribute names`, `Name` or `Alias`.",
      "Outside the canvas (panels, toasts) the name stays primary; the data dictionary prints both with its `Alias` field.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Aliases, Customer selected." },
      { do: "Look at the cards.", see: "Rider, Dock and, in Rental, Ride time (min): the canvas shows aliases." },
      { do: "Read Customer's panel.", see: "`Name` Customer, `Alias` Rider: the panel keeps the name first." },
      { do: "Open Names in the toolbar.", see: "`Entity aliases` and `Attribute aliases` are ticked and greyed; their tooltip: «Only editors change what this canvas shows»." },
    ],
    rules: [
      { when: "A canvas shows aliases", what: "An entity or attribute without one shows its name" },
      { when: "A toast or question names a card", what: "It uses the name" },
      { when: "A reader opens Names", what: "The check boxes are greyed: «Only editors change what this canvas shows»" },
    ],
    notes: [
      { title: "An alias as the real name.", text: "If the business never says \"Customer\", rename it; an alias is for a second audience." },
      { title: "Aliases on the canvas only, a document for the business without them.", text: "Turn on the data dictionary's `Alias`: it prints both." },
    ],
    related: [
      { topic: "c_entities", why: "the panel that holds the alias" },
      { topic: "c_conventions", why: "the names aliases stand beside" },
      { topic: "f_names", why: "the canvas's switch in detail" },
    ],
    open: { canvas: "aliases", select: { t: "entity", key: "entity:customer" } },
  },
  {
    id: "c_rels",
    chapter: "C",
    kind: "term",
    title: "Relationships and cardinality",
    short: "A relationship says how two entities belong together, read both ways as sentences, with how many on each end.",
    problem:
      "\"A rental has a customer\" leaves out the important part: can a rental exist without one? can a customer have many rentals? These answers decide keys, joins and the counts in every report.",
    callout: { label: "Rule of thumb.", text: "Read the two sentences aloud to the business. If they hesitate, the cardinality is wrong." },
    how: [
      "Draw it from an entity's card: `Draw a relationship from this entity`, onto the other card.",
      "In its panel: `Verb phrase` (e.g. ⟦rents⟧), and the cardinality of each end, `At the {entity} end`: `0..1`, `Exactly 1`, `0..*`, `1..*`.",
      "Read the two sentences the panel writes, e.g. «Each Customer rents zero or more Rental.» and «Each Rental belongs to exactly one Customer.»",
      "Copy the key to make the foreign key (Keys and foreign key copies).",
      "`Delete relationship` removes it, not the entities.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Relationships, Customer rents Rental selected." },
      { do: "Read the sentences.", see: "«Each Customer rents zero or more Rental.» and «Each Rental belongs to exactly one Customer.»" },
      { do: "Select Bike Model classifies Bike.", see: "A Dictionary on the one end: «Each Bike belongs to exactly one Bike Model.»" },
      { do: "Select Bike is ridden in Rental.", see: "The same shape: a rental needs exactly one bike." },
    ],
    rules: [
      { when: "No verb phrase", what: "The sentence reads «is related to»" },
      { when: "A relationship is deleted", what: "«Relationship deleted»; the foreign key copy stays, and Model checks lists it under «Keys copied without a relationship»" },
      { when: "An entity is deleted", what: "Its relationships go with it, counted in the dialog" },
    ],
    notes: [
      { title: "Every end \"0..*\".", text: "It reads as \"anything goes\"; decide each end." },
      { title: "A verb that only works one way.", text: "\"has\" reads badly backwards; choose a verb that reads from the first entity." },
      { title: "Relationship without the key copy.", text: "The model shows the line, but no attribute carries it." },
    ],
    related: [
      { topic: "c_roles", why: "two relationships between the same pair" },
      { topic: "c_self", why: "an entity related to itself" },
      { topic: "keys", why: "the key a relationship needs" },
      { topic: "b_rels", why: "the source's own keys" },
    ],
    open: { canvas: "lrels", select: { t: "rel", key: "relationship:cust-rental" } },
  },
  {
    id: "c_roles",
    chapter: "C",
    kind: "term",
    title: "Relationship roles",
    short: "A role names what an entity is in one relationship, when the same two entities are related more than once.",
    problem:
      "A rental starts at a station and ends at a station. Two relationships between Station and Rental with no names make two identical lines and two foreign keys nobody can tell apart.",
    callout: { label: "Rule of thumb.", text: "Two relationships between the same pair need two roles, and their keys say the role in their name." },
    how: [
      "Draw each relationship.",
      "In its panel, `Role of {entity}` (e.g. Role of Station: Start station).",
      "The sentences add the role: «Each Rental belongs to exactly one Station as Start station.»",
      "Name the foreign key copies after the role: ⟦start_station_id⟧, ⟦end_station_id⟧.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Roles, Station starts Rental selected." },
      { do: "Read Role of Station.", see: "Start station." },
      { do: "Select Station ends Rental.", see: "End station; its key is Rental.end_station_id (Keys and foreign key copies)." },
      { do: "Read the sentences.", see: "«… as Start station.» and «… as End station.»" },
      { do: "Compare with InfoCube (Role-playing dimensions).", see: "The same roles reach Dim Station." },
    ],
    rules: [
      { when: "A role is given", what: "The sentences end with «as {role}»" },
      { when: "On a relationship to itself", what: "The role fields read `Role at the right end` and `Role at the top end`" },
    ],
    notes: [
      { title: "Roles named after columns.", text: "⟦end_station_id⟧ is a key; \"End station\" is the role." },
      { title: "One relationship with a role, the other without.", text: "Name both." },
    ],
    related: [
      { topic: "c_rels", why: "the relationship a role belongs to" },
      { topic: "roles", why: "the same roles in InfoCube" },
      { topic: "keys", why: "a key per role" },
    ],
    open: { canvas: "lroles", select: { t: "rel", key: "relationship:start" } },
  },
  {
    id: "c_self",
    chapter: "C",
    kind: "term",
    title: "A relationship to itself",
    short: "An entity related to itself: a customer referred by another customer, an employee and their manager.",
    problem:
      "Hierarchies and referrals live inside one entity. Modelled as a second entity (\"Referrer\"), the same person is stored twice; not modelled at all, the source's REFERRED_BY column has nowhere to go.",
    callout: { label: "Rule of thumb.", text: "If both ends are the same kind of thing, it is one entity with a relationship to itself." },
    how: [
      "In the entity card header's menu, `Relate to itself` (the relate button on the same card refuses: «Pick a different entity, or use “Relate to itself” in the card's menu.»).",
      "The line is a loop at the card's top right corner.",
      "In the panel, `Role at the right end` and `Role at the top end`, and the cardinality `At the right end` and `At the top end`.",
      "Copy the key into the same entity for the foreign key (here ⟦referred_by⟧).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Self relationship, Customer refers Customer selected." },
      { do: "Read the roles.", see: "Referrer at the right end, 0..1; Referred customer at the top end, 0..*." },
      { do: "Read the sentences.", see: "«Each Customer refers zero or more Customer as Referred customer.» and «Each Customer belongs to zero or one Customer as Referrer.»" },
      { do: "Select Customer.referred_by.", see: "`Copied from` Customer.customer_id, `Foreign key`, fed from CUSTOMER.REFERRED_BY." },
    ],
    rules: [
      { when: "The relate button is used on the same card", what: "«Pick a different entity, or use “Relate to itself” in the card's menu.»" },
      { when: "A relationship to itself", what: "A loop on the card; no line on the Overview's miniature" },
    ],
    notes: [
      { title: "A second entity for the other end.", text: "One person, two rows." },
      { title: "Both ends \"Exactly 1\".", text: "Then every customer needs a referrer, endlessly; one end is optional." },
    ],
    related: [
      { topic: "c_rels", why: "relationships in general" },
      { topic: "c_roles", why: "naming the two ends" },
      { topic: "keys", why: "the key's copy in the same entity" },
    ],
    open: { canvas: "self", select: { t: "rel", key: "relationship:referral" } },
  },
  {
    id: "c_context",
    chapter: "C",
    kind: "term",
    title: "A Context entity",
    short: "An entity that describes something else in a given context or over time: weather in a district on a day, a customer's role in a scheme.",
    problem:
      "Some data is not a business object, yet the business needs it next to its objects: weather explains why rentals drop on rainy days. Forced into an Object it gets an identity it does not have; left out, the question \"was it the rain?\" cannot be answered from the model.",
    callout: { label: "Rule of thumb.", text: "A Context entity's key is what it describes plus when or where: district and date." },
    how: [
      "Create the entity and choose the stereotype `Context`.",
      "Its key: the thing it describes and the context (here district and obs_date), both flagged `Primary key`.",
      "Map its attributes from the source (here WEATHER's DAILY_WEATHER).",
      "Relate it to what it describes, or say in its definition how it is joined when no key relationship exists.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Context entity, Weather selected." },
      { do: "Read the head and Definition.", see: "«Entity · Context»; «The weather in one district of the city on one day, from the city's open data. …»" },
      { do: "Read Attributes and their sources.", see: "Six attributes, each fed from DAILY_WEATHER; on its card WIND_DIR feeds nothing: it is marked not needed." },
      { do: "Select Station.district.", see: "`string`, `Length` 40, as Weather.district: rentals meet the weather through the start station's district and the day, as Weather's definition says; there is no key relationship." },
    ],
    rules: [
      { when: "The stereotype is Context", what: "Its definition shows under the fields" },
      { when: "Its attributes are mapped", what: "The coverage of requirements that need them counts them" },
    ],
    notes: [
      { title: "Weather as an Object.", text: "It has no life of its own; it describes a place and a day." },
      { title: "A key without the time.", text: "\"district\" alone keeps one weather forever." },
    ],
    related: [
      { topic: "c_entities", why: "the five stereotypes" },
      { topic: "c_informative", why: "the other stereotype that is no object" },
      { topic: "b_import", why: "where WEATHER's table came from" },
      { topic: "scd", why: "describing over time in a dimension" },
    ],
    open: { canvas: "context", select: { t: "entity", key: "entity:weather" } },
  },
  {
    id: "c_informative",
    chapter: "C",
    kind: "term",
    title: "An Informative entity (a report)",
    short: "An entity for derived or reported information, e.g. a report the city requires, mapped from sources with rules, not a business object of its own.",
    problem:
      "Reports with fixed formats (a regulator's, a city's) mix grains and sources: rentals, revenue, bikes docked and rainy days per station and month. Modelled as Objects they pollute the model; kept outside it, nobody sees which source columns they depend on, and a source change breaks them silently.",
    callout: { label: "Rule of thumb.", text: "Model the report as Informative, map it from sources with rules, and let impact analysis find it." },
    how: [
      "Create the entity with the stereotype `Informative`; its definition says who receives it and how often.",
      "Relate it to what it reports on (Station 1 → 0..* City Mobility Report) and copy the key (Copy and paste an attribute).",
      "Map each figure from source columns with a `Transformation` rule (counts, sums, averages in words or SQL).",
      "The limit: `Calculated from` reads only the same entity's attributes, so a figure built from Rental or Weather is mapped from their source columns, not calculated from those entities. Lineage then reaches source columns, not Rental or Weather.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Informative entity, City Mobility Report selected." },
      { do: "Read the head and Definition.", see: "«Entity · Informative»; «The city's monthly report per station: …»" },
      { do: "Select rentals, then its mapping under `Comes from`.", see: "Two inputs, RENTAL.START_STATION_ID and RENTAL.START_TS, and the rule ⟦Count of RENTAL rows whose START_STATION_ID is the station and whose START_TS falls in the month.⟧, `Approved`." },
      { do: "Select rainy_days.", see: "From DAILY_WEATHER's OBS_DATE, DISTRICT and PRECIP_MM and STATION.DISTRICT, `In review`: it reads weather data joined by district, a rule the booking team must confirm. A deliberate gap." },
      { do: "Select station_code.", see: "A copy of Station.station_code (Copy and paste an attribute), mapped from STATION.STATION_CD." },
    ],
    rules: [
      { when: "A figure reads several columns", what: "A transformation with every column as an input" },
      { when: "A source column it reads changes", what: "The change to resolve names the mapping; impact analysis lists the report" },
      { when: "`Calculated from` is tried with another entity's attribute", what: "Not offered: only the same entity's attributes" },
    ],
    notes: [
      { title: "A report as an Object.", text: "It has no identity of its own beyond station and month." },
      { title: "Figures typed in a document only.", text: "Without mappings, a source change breaks the report unseen." },
      { title: "Expecting lineage through Rental.", text: "Today it reaches the source columns (the limit above)." },
    ],
    related: [
      { topic: "c_entities", why: "the five stereotypes" },
      { topic: "c_context", why: "the weather the report reads" },
      { topic: "transform", why: "a rule over source columns" },
      { topic: "calc", why: "what Calculated from can and cannot read" },
      { topic: "j_lineage", why: "finding the report from a column" },
    ],
    open: { canvas: "informative", select: { t: "entity", key: "entity:report" } },
  },
  {
    id: "c_conventions",
    chapter: "C",
    kind: "guide",
    title: "Metadata conventions",
    short: "The workspace's conventions in one place: classifications, entity stereotypes, concept colours and naming conventions.",
    problem:
      "A model built by several people stays readable only if they name and classify alike. Conventions written in a wiki are not where people work; in Metadata conventions they sit next to the model, and the app uses them: stereotypes in entity panels, classifications in sources, colours on canvases.",
    callout: { label: "Rule of thumb.", text: "Agree the conventions before the second modeller joins; change them rarely, and say why." },
    how: [
      "On the workspace home, the `Metadata conventions` tab.",
      "`Classifications`: for source columns and for source tables; built-in ones keep a code the app's rules read; add your own («New column classification, e.g. Hash candidate»), optionally with a code.",
      "`Entity stereotypes`: the five built-in and your own («New stereotype, e.g. Event»), each with its definition.",
      "`Concept colours`.",
      "`Naming conventions`: plain text for the team and the AI instructions; documents print it. `Naming rules` under it are what the app checks: a name that breaks one is a model check.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's `Metadata conventions` tab." },
      { do: "Read Classifications.", see: "The built-in lists and the own GPS data, used 2×." },
      { do: "Read Entity stereotypes.", see: "The five built-in with their definitions." },
      { do: "Read Naming conventions.", see: "«- Entities: singular, Title Case (Bike Model)», then the attributes' snake_case with units as a suffix, and the keys' endings." },
    ],
    notes: [
      { title: "Renaming a built-in classification keeps it working:", text: "the app reads its code." },
      { title: "The language of a new workspace", text: "decides the built-in names; changing it later renames nothing." },
    ],
    related: [
      { topic: "b_class", why: "classifications on sources" },
      { topic: "c_entities", why: "stereotypes on entities" },
      { topic: "c_concepts", why: "the concepts' colours" },
      { topic: "k_settings", why: "the workspace's other settings" },
      { topic: "c_naming", why: "the rules the app checks" },
    ],
    open: { home: "conventions" },
  },
  // slice 63 (N10, AC-8): the naming rules, after Metadata conventions, on the example's same tab
  {
    id: "c_naming",
    chapter: "C",
    kind: "guide",
    title: "Naming rules",
    short: "Rules for names the app checks: a style per kind of name, key suffixes for attributes, a maximum length. A name that breaks one is a model check with a proposed name to rename it to.",
    problem:
      "Conventions written as text are read by people, not checked. When many hands write names, and an AI agent writes a hundred at once, styles drift: Sales order beside SalesOrder, customer_key beside customer_id. Rules the app checks find every one, propose the fixed name, and never refuse a save.",
    callout: { label: "Rule of thumb.", text: "Start from the preset, change only what your team really does differently, and keep what rules cannot say (singular names, abbreviations, units) in the text above." },
    how: [
      "On the workspace home, `Metadata conventions`, the box `Naming rules` under the naming conventions' text.",
      "Per kind of name (concepts, entities, attributes, relationship labels, and with InfoCube facts and dimensions) a style: Any, Title Case, snake_case, camelCase, PascalCase, UPPER_SNAKE or lower case; and an optional maximum length.",
      "For attributes: what a primary key of one attribute ends with (`_id`) and what a business key ends with (`_number, _code`); a primary key that ends with a business key suffix passes (country_code). Key suffixes are checked at the logical level only.",
      "`Use a preset: Data warehouse` sets them all in one step; `Clear the rules` takes them away. Each change is one undo step; Owners, Admins and Modelers change them.",
      "A name that breaks a rule is a Normal line in `Model checks`, with the rule and a proposed name; «Rename to …» renames in one undo step, and is refused when the name is taken in its entity, level or workspace.",
      "The model import's review warns once per broken rule, and the instructions for AI list the rules in plain words.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's `Metadata conventions` tab." },
      { do: "Read Naming rules.", see: "The preset Data warehouse: Title Case for concepts, entities, facts and dimensions, snake_case for attributes with keys ending _id and business keys _number or _code, lower case for relationship labels." },
      { do: "Read the sentence under the rules.", see: "«Every name follows these rules.»: the parts of a key of two attributes, such as Weather's obs_date and district, need no suffix." },
    ],
    notes: [
      { title: "Nothing is renamed by itself", text: "and no save is refused: a line is a question, as every model check." },
      { title: "Source tables and columns", text: "keep their source's names: no rule reads them." },
      { title: "A rename changes the name only:", text: "copies, mappings and requirement texts keep theirs; a primary key renamed may make a foreign key that matched it by name a «no copied key» line." },
    ],
    related: [
      { topic: "c_conventions", why: "the text the rules sit under" },
      { topic: "a_show", why: "where a broken name shows, and the other checks" },
      { topic: "c_import_model", why: "the rules in the import's warnings and instructions" },
    ],
    open: { home: "conventions" },
  },
  // slice 62 (D-107, AC-7): the logical model's import, last in chapter C; the example is read-only, so its place is a
  // chapter C canvas, where the Model tab would offer the button to an editor
  {
    id: "c_import_model",
    chapter: "C",
    kind: "guide",
    title: "Import a model from a file",
    short: "Concepts, entities, attributes and relationships from one YAML or JSON file, written by you or by an AI agent from a template made for your workspace, onto the open canvas in one undo step.",
    problem:
      "A model often starts as a description: a workshop's notes, a requirements document, a model in another tool. Drawing every entity and attribute by hand takes hours. Written as a file in InfoMapper's format, ldm/v1, the model arrives in one step, in the workspace's own stereotypes and types, with the foreign keys copied for you.",
    callout: { label: "Rule of thumb.", text: "Give the AI agent the instructions and a short description, read the review before you import, and rename after the import, not in the file." },
    how: [
      "On a canvas, `Import model…` at the top of the Model tab (Owners, Admins and Modelers): «Import a model onto {canvas}», two steps, File and Review.",
      "`Download the template` gives a YAML file with a comment on every field; `Copy the instructions for AI` copies the rules, this workspace's stereotypes, types, documentation language and naming conventions, a check list and an example. The instructions as a file and the JSON Schema are there too.",
      "Drop the filled file (.yaml, .yml or .json), choose it, or `Paste the text instead`. Errors stop the import and are listed all at once, each with its line; warnings go ahead (an unknown type becomes string, an unknown stereotype the workspace's first).",
      "`Review`: what will be created, the names that got _IMP because the workspace already has them, the foreign key copies the import adds, and the attributes of the file that become key copies.",
      "`Import onto {canvas}` creates everything new, one concept frame per concept to the right of what is on the canvas, related concepts side by side. One Undo takes it all back.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Concepts, with its Model tab on the left." },
      { do: "Look for Import model… at the top of the Model tab.", see: "Not offered: the example is read-only. In your own workspace, as an Owner, Admin or Modeler, it is the tab's first button." },
      { do: "In your own workspace, export the example's model (Export model… on its workspace home) and import that file.", see: "A whole model's export (model/v1) imports too: its logical part, with its copies kept; its sources, mappings, requirements and InfoCube's part are listed as not imported." },
    ],
    notes: [
      { title: "Write no foreign keys.", text: "For every one-to-many relationship the import copies the one side's primary key onto the many side, as Paste attribute does, so the copy follows its original's type. A key you wrote anyway becomes that copy, and the review names it." },
      { title: "A primary key can never be empty.", text: "If the file says it may be, the import corrects it and says so in one warning with the attributes' names." },
      { title: "Everything is new.", text: "Nothing in the workspace is changed or matched: a name it already has gets _IMP, then _IMP2." },
      { title: "A relationship to itself", text: "needs the role of its one end (from_role: referred_by): it names the copied key." },
      { title: "Its rules", text: "are in the repository's docs/formats/ldm-v1.md; older names of the first template (pk, from_card, String(20)) are still read, each with one warning." },
    ],
    related: [
      { topic: "c_copy", why: "the copies the import makes" },
      { topic: "c_conventions", why: "the stereotypes and conventions the template carries" },
      { topic: "a_export", why: "a whole model as a file, which imports too" },
    ],
    open: { canvas: "concepts" },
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
      "Read the type check under the mapping's two names, e.g. «varchar(120) fits string(120).» or «… does not fit …».",
      "Set the `Status`: `Draft`, `In review`, `Approved`. With four-eyes on, someone else approves.",
      "Add a `Note` for anything the next reader should know.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Direct copy, CUSTOMER.EMAIL → Customer.email selected." },
      { do: "Read the panel.", see: "`Direct copy`, one input, the type check «varchar(120) fits string(120).», «Approved by Sam Reviewer · 2026-12-08»." },
      { do: "Click the line from CUSTOMER.PHONE.", see: "The same kind, but `In review`: Alex added it after the sign-off and Sam has not checked it yet. One of the example's deliberate gaps." },
      { do: "Click the line into Customer.created_at.", see: "Not a direct copy: ⟦CAST(CREATED_AT AS date)⟧ turns a timestamp into a date, a Transformation." },
    ],
    rules: [
      { when: "The column's type does not fit the attribute's", what: "The type check says why, e.g. «… does not fit …: it can hold larger numbers.»; the status bar counts a type problem" },
      { when: "You switch a `Transformation` to `Direct copy`", what: "Its rule stays, greyed out, in case you switch back; until then Model checks list it under «Direct mappings that keep a rule». `Remove the rule` under it deletes the text in one undo step; the status and the approval stay" },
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
      { topic: "d_statuses", why: "Draft, In review, Approved" },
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
      { when: "The rule's SQL has a CASE WHEN without a condition, or CASE( where CAST( was meant", what: "Model check «Rules that cannot run», `High`. A rule in plain words is not checked" },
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
      { topic: "d_statuses", why: "Draft, In review, Approved" },
      { topic: "m_foureyes", why: "who may approve a rule" },
    ],
    open: { canvas: "transform", select: { t: "map", key: "mapping:rental.STATUS_CD>rental.status" } },
  },
  // slice 52 (Help 2c): `docs/prd/help-2c-topics.md` as Łukasz accepted it, with the app's words where they differ
  // (`docs/prd/slice-52-acceptance.md`, §2 and §8)
  {
    id: "d_combined",
    chapter: "D",
    kind: "term",
    title: "A combined mapping at the logical level",
    short: "One mapping that reads several source columns and builds one attribute's value from them with a rule; on the canvas its lines meet in an ƒ node. The opposite of two separate mappings, which are two alternative sources for the same attribute.",
    problem:
      "\"This attribute comes from these two columns\" can mean two very different things. Either every value is built from both columns of the same row (a full name, a point from a latitude and a longitude, an amount in a currency): one combined mapping with a rule. Or the value comes from one column or the other, row by row or system by system (a station code delivered by the booking system and by the dock feed): two separate mappings, each a source of its own. Mix them up and the developer builds the wrong thing: a join where a union was meant, or two loads that overwrite each other.",
    callout: { label: "Rule of thumb.", text: "Does one value need both columns? One combined mapping with a rule. Can each column give the value alone? Separate mappings, and a Note on which one wins." },
    how: [
      {
        text: "Drag a second column onto an attribute that already has a mapping. A choice opens: «{attribute} already has a mapping. Map {column} as:» ↑ ↓ choose, Enter confirms, Esc cancels.",
        items: ["`Separate mapping (alternative source)`", "`Add to mapping {inputs}`"],
      },
      "For a mapping without a rule, `Add to mapping …` opens the mapping's panel with the column waiting under `Inputs` («not saved yet») and the note «A mapping with more than one input needs a transformation rule. Write it: it is saved with the input when you leave the field, or with Save.» Write the rule; the input is saved with it. A mapping that has a rule takes the input at once.",
      "Or in the mapping's panel: `Add an input…` under `Inputs`. Click an input's name to put it into the rule; ↑ ↓ change the order.",
      "Two separate mappings that should be one: in one of them, `Merge mappings…`, tick the others, write the `Transformation rule of the merged mapping`, `Merge`. The merged mapping is a Transformation and goes `In review`; it keeps the Note of the mapping you merge from (the one whose panel is open), and the others' labels and requirement links move to it.",
      "A combined mapping that should be several: `Split into separate mappings`. Each input becomes a Direct copy of its own and the rule is dropped: the first keeps the mapping and its Note, the others start as `Draft`.",
      "The same actions are on a mapping line's menu on the canvas (right-click): `Edit transformation rule…`, `Split into separate mappings`, `Merge mappings…`.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Combined mapping, STATION_STATUS.LAT → Station.geo_point selected." },
      { do: "Read `Other sources for geo_point`.", see: "One more: STATION_STATUS.LON, `Draft`. Two separate mappings into one attribute: two alternative sources, which is not what Alex means." },
      { do: "Read the Note.", see: "«First try. LAT and LON are two halves of one point: merge them into one transformation once the dock feed's coordinate system is confirmed.» The plan, written where the next reader looks." },
      { do: "Open the canvas Topic: Informative entity and click the lines into City Mobility Report.avg_bikes_docked.", see: "One mapping: the three lines from STATION_STATUS's STATION_CD, TS and BIKES_DOCKED meet in an ƒ node, one line goes on. Its panel: `Inputs` 3, `Transformation`, ⟦Average of BIKES_DOCKED over the month's STATION_STATUS rows whose STATION_CD is the station's code.⟧" },
      { do: "Read its trace at the top of the panel.", see: "«3 inputs» over the three column names, → City Mobility Report, avg_bikes_docked." },
      { do: "Compare with Rental.status on the canvas Topic: Transformation.", see: "Four inputs from two tables, RENTAL and CODE, in one combined mapping: one value needs all four." },
    ],
    rules: [
      { when: "A mapping gets a second input", what: "It needs a rule: «A mapping with more than one input needs a transformation rule.»" },
      { when: "`Direct copy` with more than one input", what: "Refused: «A direct copy reads exactly one column. With more inputs it is a transformation.»" },
      { when: "You remove the last input", what: "Refused: «A mapping reads at least one column. Delete the mapping instead.»" },
      { when: "A column that is already an input is added again", what: "Refused: «This column is already an input of the mapping.»" },
      { when: "`Merge`", what: "One mapping: a Transformation with the rule, `In review` whatever the statuses were; inputs in order, each column once; the Note of the mapping you merge from; labels and requirement links moved; one undo step. «Merged {n} mappings into one transformation.»" },
      { when: "`Split`", what: "One Direct copy per input, without the rule; the first keeps the mapping (an approved one goes back to review), the others are `Draft`. «Split into {n} separate mappings.»" },
      { when: "A combined mapping's inputs change", what: "An approved one goes back to review (An approved mapping sent back to review)" },
      { when: "A combined mapping is drawn", what: "Its lines meet in an ƒ node; its status's dash is on all its lines" },
    ],
    notes: [
      { title: "Two separate mappings where one value needs both columns.", text: "Two direct copies of LAT and LON into one point load two half-values. Merge them with a rule." },
      { title: "One combined mapping where either column alone would do.", text: "⟦COALESCE(CRM_EMAIL, WEB_EMAIL)⟧ is right when one row has both; when the two come from different systems row by row, keep separate mappings and say in a Note which wins." },
      { title: "A column read by the rule but not listed under `Inputs`.", text: "Lineage and impact analysis miss it." },
      { title: "Merging and forgetting the order.", text: "The rule names the columns; the order under `Inputs` is the order a reader meets them. Keep them the same." },
    ],
    related: [
      { topic: "inputs", why: "the same idea from the logical model into a dimension" },
      { topic: "transform", why: "the rule" },
      { topic: "d_statuses", why: "a merge goes to review" },
      { topic: "d_notes", why: "why not merged yet" },
    ],
    open: { canvas: "combined", select: { t: "map", key: "mapping:station_status.LAT>station.geo_point" } },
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
      { topic: "g_lookups", why: "reading through a relationship" },
    ],
    open: { canvas: "inputs", select: { t: "cmap", key: "infocube:cube-mapping:customer.full_name" } },
  },

  {
    id: "d_statuses",
    chapter: "D",
    kind: "term",
    title: "Statuses",
    short: "Every mapping is Draft, In review or Approved. The status says how far you can trust it: being written, waiting for a check, or agreed and ready to build.",
    problem:
      "A model is never finished all at once. Developers need to know which mappings they can build now, a reviewer which ones wait for them, and a document for the business which ones are agreed. Without a status, every mapping looks equally final and the half-written ones reach production.",
    callout: { label: "Rule of thumb.", text: "`Draft` while you write; `In review` when you would let someone else check it; `Approved` only by the person who checked it. Only `Approved` counts for coverage." },
    how: [
      "A new mapping starts as `Draft` (a drop on the canvas, `Add a source column`, a change's `Map to an attribute…`).",
      "Select it; under `Status`, choose `In review` when it is ready (or right-click its line: `Draft`, `In review`, `Approved`). Tell your reviewer.",
      "The reviewer chooses `Approved`. Owners, Admins, Modelers and Reviewers may set a status; a Reader may not.",
      "The panel then shows «Approved by {person} · {date}». Leaving `Approved` clears it.",
      "Watch the canvas: a `Draft` line is dashed, an `In review` line dash-dotted, an `Approved` line solid. The colour is the type check's (orange with a type problem), not the status's.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Statuses, CUSTOMER.EMAIL → Customer.email selected: `Approved`, «Approved by Sam Reviewer · 2026-12-08», a solid line." },
      { do: "Click the line from CUSTOMER.PHONE.", see: "`In review`, dash-dotted: Alex added it after the sign-off; it waits for Sam." },
      { do: "Click a line from STATION_STATUS to Station.geo_point.", see: "`Draft`, dashed (and orange: a type problem, see The type check). Alex's first try; nobody is asked to check it yet." },
      { do: "Read the status bar.", see: "«Mappings 60, drafts 2»." },
      { do: "Select Customer, then Customer.phone.", see: "Under `Comes from`, CUSTOMER.PHONE with «In review» beside it." },
    ],
    rules: [
      { when: "A mapping is created", what: "`Draft`" },
      { when: "Someone sets `Approved`", what: "Records who and when: «Approved by {person} · {date}» in every panel that shows it" },
      { when: "Four-eyes is on and the last author approves", what: "Refused: «Four-eyes is on: someone else has to approve your change.»" },
      { when: "An approved mapping's inputs, kind or rule change", what: "Back to `In review` (An approved mapping sent back to review)" },
      { when: "`Approved` is left", what: "Who and when are cleared; a stored reason too" },
      { when: "A requirement's coverage is counted", what: "Only `Approved` mappings whose type check passes and whose columns are still in the source count" },
      { when: "A document is made", what: "The document's `Mappings included` (under `Scope`): `All` (drafts marked), `Not drafts` or `Approved`" },
      { when: "A Reader opens the panel", what: "The `Status` segments are read-only" },
    ],
    notes: [
      { title: "Approving your own work to get it off the list.", text: "Approved should mean \"checked by someone else\"; Four-eyes approval makes the app hold you to it." },
      { title: "Leaving finished mappings in `Draft`.", text: "Nobody is asked to review a draft, and a document set to `Not drafts` leaves it out." },
      { title: "Reading the colour as the status.", text: "An orange line is a type problem; the dash tells the status." },
      { title: "Approving with a red type check.", text: "The app lets you, but coverage does not count it («type conflict»)." },
    ],
    related: [
      { topic: "m_foureyes", why: "who may approve" },
      { topic: "d_sentback", why: "when an approval is lost" },
      { topic: "d_typecheck", why: "why approved is not yet covered" },
      { topic: "m_baselines", why: "what was approved at a sign-off" },
    ],
    open: { canvas: "statuses", select: { t: "map", key: "mapping:customer.EMAIL>customer.email" } },
  },
  {
    id: "d_typecheck",
    chapter: "D",
    kind: "term",
    title: "The type check",
    short: "For every mapping the app compares each source column's type with the attribute's and says in one line whether the values fit, or why they do not.",
    problem:
      "A column of varchar(200) into an attribute of string(120) loses text; a decimal(12,4) into decimal(8,2) loses digits; a timestamp into a date loses the time. In the warehouse these show up as truncated names and rounding errors months later, after the load is built. The model knows both types; checking them costs nothing now.",
    callout: { label: "Rule of thumb.", text: "A red check is a question to answer before review: change the attribute's type, or say in a transformation rule how the value is converted." },
    how: [
      "Select a mapping. Under the trace, one line: green when it fits («varchar(120) fits string(120).»), orange when it does not, with the reason.",
      "In `Inputs`, each column shows its type; an input that does not fit has it in orange, its reason as the tooltip.",
      {
        text: "Fix it one of three ways:",
        items: [
          "change the attribute's `Data type` (and its length or precision) in the attribute's panel;",
          "choose `Transformation` and write the rule that converts («The transformation rule handles the conversion.»);",
          "or map another column.",
        ],
      },
      "Watch the canvas: a mapping with a type problem draws an orange line with a \"!\" chip, and a row's dot turns orange; the status bar counts `Type problems`. It is a model check too, «Types that do not fit», `High`, e.g. «Draft: numeric(9,6) into geography»: on the project home, in the status bar's `Model checks`, as a \"!\" on the attribute's row, and at the top of the mapping's and the attribute's panels.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Type check, STATION_STATUS.LAT → Station.geo_point selected: orange, «numeric(9,6) does not fit geography. Add a transformation rule or change the attribute's data type.»" },
      { do: "Read the top of the panel.", see: "`Model checks` 1: Types that do not fit, «Draft: numeric(9,6) into geography»." },
      { do: "Read the status bar.", see: "«Type problems 2»: LAT and LON." },
      { do: "Click the line from STATION.STATION_CD to Station.station_code.", see: "«varchar(6) fits string(6).» Same length, a direct copy, green." },
      { do: "Select Station.geo_point.", see: "Its `Data type`: `custom`, ⟦geography⟧. Two columns of numbers do not fit a point; a rule building the point from both would (A combined mapping at the logical level)." },
      { do: "Open the canvas Topic: Direct copy and click the line from CUSTOMER.CREATED_AT.", see: "«The transformation rule handles the conversion.»: a rule, ⟦CAST(CREATED_AT AS date)⟧, takes the check over." },
      { do: "Open the canvas Topic: Re-import and click the line from BIKE.SERIAL_NO.", see: "«varchar(20) fits string(20).»: the attribute was given room for the re-import's longer type." },
    ],
    rules: [
      { when: "Text into a string with a length", what: "Fits when the column's length is not longer: «… does not fit …: values can be longer than {n} characters.»; ⟦(max)⟧ never fits a length" },
      { when: "Whole numbers into a decimal", what: "«… widens to … without loss.» when the digits fit; else «… it can hold larger numbers.»" },
      { when: "Decimals into a decimal", what: "Refused by «… it has more decimal places ({s}) than {t}.» or «… it can hold larger numbers.»" },
      { when: "Date and time types", what: "Any of them fits `date` or `datetime`: a timestamp into a date passes" },
      { when: "A `custom` type", what: "Fits only a column whose type has its name (⟦geography⟧ into `custom` geography)" },
      { when: "A Transformation with a rule", what: "Never a type problem: «The transformation rule handles the conversion.»" },
      { when: "A retired input", what: "Historical: not checked" },
      { when: "A mapping of any status has a type problem", what: "Model check «Types that do not fit», always `High`, in every project that shows its entity" },
      { when: "A re-import gives an input a type problem it did not have", what: "An approved mapping goes back to review: «type conflict, {type} into {type}»" },
      { when: "Coverage", what: "An approved mapping with a type problem does not cover («type conflict»)" },
      { when: "A document's source-to-target", what: "With `Type check` ticked under its `Columns`, the column shows ✓ or the reason" },
    ],
    notes: [
      { title: "Widening the attribute to silence the check.", text: "string(4000) fits everything and tells the business nothing. Take the real longest value." },
      { title: "A direct copy that changes type.", text: "A timestamp into a date passes the check, but the time is lost: that is a Transformation with ⟦CAST(… AS date)⟧, so the reader sees it." },
      { title: "Writing a rule only to turn the check green.", text: "The rule must say how the value is converted, or it hides the problem." },
      { title: "Approving with a red check.", text: "Coverage will not count it." },
    ],
    related: [
      { topic: "c_attrs", why: "lengths and precision" },
      { topic: "transform", why: "when a rule takes over" },
      { topic: "b_changes", why: "when a type changes in the source" },
      { topic: "d_statuses", why: "what a red check means for approval" },
    ],
    open: { canvas: "typecheck", select: { t: "map", key: "mapping:station_status.LAT>station.geo_point" } },
  },
  {
    id: "d_sentback",
    chapter: "D",
    kind: "term",
    title: "An approved mapping sent back to review",
    short: "Approval belongs to one version of a mapping. When its inputs, kind or rule change, or the source changes under it, an approved mapping goes back to In review and loses its approval, so nobody builds what was never checked.",
    problem:
      "\"Approved\" is a promise: the reviewer checked this rule on these columns. If someone edits the rule afterwards, or the source renames a column the rule reads, the approval no longer covers what the mapping says. Keeping the old approval would let an unchecked change reach production with someone else's name on it.",
    callout: { label: "Rule of thumb.", text: "If the developer would build something different, the approval is gone. A Note or a label does not change what is built; it keeps the status." },
    how: [
      "Change an approved mapping's inputs, kind or rule: the app says «This mapping was approved; your change sends it back to review.» and sets `In review`. With Four-eyes on, you are now its author.",
      "After a re-import, the system's panel lists `Business key column changed`, `Mapping no longer fits the source` or `Rule updated for a renamed column` under `Changes to resolve`; the mapping says «Sent back to review after a source change: {reason}.»",
      "Settle it on the change's card: `Approve the mapping again` or `Leave it in review`; or open the mapping and set its `Status`. Any change of status or content clears the reason.",
      "The project home's `Model consistency` lists «Mappings back in review after a source change».",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Sent back to review, BIKE.SERIAL_NO → Bike.serial_number selected: `In review`, «Sent back to review after a source change: business key column changed type, varchar(16) → varchar(20).»" },
      { do: "Read why.", see: "FLEET's re-import of 9 December widened SERIAL_NO, a column with Business key: hash keys built on it change, so Sam has to look again. Alex ran the import, so with Four-eyes on Alex cannot approve it." },
      { do: "Click the line from RENTAL to Rental, into Rental.status.", see: "`In review` too, without a stored reason: Alex rewrote its rule after the sign-off, and the change itself sent it back." },
      { do: "Open the workspace home's Baselines tab and compare Stage 1 sign-off with Now.", see: "On Rental.status's mapping: «status: Approved → In review, source columns: RENTAL.STATUS_CD → RENTAL.STATUS_CD, CODE.CATEGORY, CODE.CODE, CODE.LABEL, rule (changed)»." },
      { do: "Open the project home of Learn: D Mappings.", see: "`Model consistency`: «Mappings back in review after a source change» names BIKE.SERIAL_NO → Bike.serial_number with its reason." },
    ],
    rules: [
      { when: "An approved mapping's inputs, their order, kind or rule change", what: "`In review`, approval cleared: «This mapping was approved; your change sends it back to review.»" },
      { when: "Only its Note, labels or requirement links change", what: "The status stays" },
      { when: "A re-import gives an input a type conflict", what: "Back to review: «type conflict, {type} into {type}»" },
      { when: "A Business key input changes type", what: "Back to review: «business key column changed type, {before} → {after}»" },
      { when: "A renamed input is named in the rule", what: "The rule is rewritten and the mapping goes back: «its rule now reads {rule}»" },
      { when: "An input is moved after its column left the source", what: "«moved from {column} after it left the source»" },
      { when: "A column that is one input of a combined mapping is deleted", what: "«{column} was deleted from the model»" },
      { when: "Four-eyes is on", what: "Whoever made the change, or ran the import, cannot approve it again" },
      { when: "Any change of status or content", what: "The stored reason is cleared" },
    ],
    notes: [
      { title: "\"Just a typo\" in an approved rule.", text: "Any change to the rule sends it back. Use the Note for remarks." },
      { title: "`Approve the mapping again` without reading the reason.", text: "A business key's new type changes every hash key built on it; check the downstream before approving." },
      { title: "Leaving sent-back mappings unread.", text: "Until approved again they cover no requirement, and InfoCube's feeds above them are reported as not covered." },
    ],
    related: [
      { topic: "d_statuses", why: "Draft, In review, Approved" },
      { topic: "m_foureyes", why: "who may approve it again" },
      { topic: "b_changes", why: "where the reasons come from" },
      { topic: "m_baselines", why: "what changed since the sign-off" },
    ],
    open: { canvas: "sentback", select: { t: "map", key: "mapping:bike.SERIAL_NO>bike.serial_number" } },
  },
  {
    id: "d_notes",
    chapter: "D",
    kind: "term",
    title: "Notes on a mapping",
    short: "A mapping's Note holds what its rule does not say: why this source, open questions, who agreed it. It never changes the mapping's status or its author.",
    problem:
      "A rule says how; it rarely says why. \"Why CODE and not the status table?\", \"Who confirmed that the start station's district is the right one?\", \"Why are these two drafts not merged yet?\" Without the answer next to the mapping, the next modeller asks again, or worse, changes it.",
    callout: { label: "Rule of thumb.", text: "Write in the Note what you would tell the reviewer in a message. If it changes what is built, it belongs in the rule." },
    how: [
      "Select the mapping; write in `Note` («Why this mapping, open questions, who decided»). It is saved when you leave the field; a refused save keeps your text.",
      "Owners, Admins and Modelers write a mapping's Note. A Reviewer cannot: they leave a note on the canvas instead.",
      "A Note keeps the status: an approved mapping stays approved, and with Four-eyes on you do not become its author.",
      "A merge keeps the Note of the mapping you merge from; write the others' into it before you merge.",
      "Where it is read: the mapping panel; InfoDocumenter's source-to-target section (`Note` ticked under its `Columns`); InfoCatalog's drawer for the mapping (`Note`).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Mapping notes, the mapping into City Mobility Report.rainy_days selected." },
      { do: "Read the Note.", see: "«Reads the weather of the start station's district: the booking team has to confirm the join.» An open question, and the reason it is still `In review`." },
      { do: "Read its rule.", see: "⟦Count of the month's days with PRECIP_MM of 1 or more in DAILY_WEATHER, where DISTRICT is the station's DISTRICT.⟧ The rule says how; the Note says what is not settled." },
      { do: "Open the canvas Topic: Transformation and click the line into Rental.status.", see: "«CODE holds every code list of the booking app; the category picks the right one.»: why the rule filters on CATEGORY." },
      { do: "Open the canvas Topic: Combined mapping.", see: "The LAT draft's Note: the plan, and why the two drafts are not merged yet." },
    ],
    rules: [
      { when: "The Note of an approved mapping changes", what: "It stays `Approved`" },
      { when: "Four-eyes is on", what: "A Note change does not make you the author" },
      { when: "Mappings are merged", what: "The Note of the mapping you merge from is kept; the others' go with them" },
      { when: "A document's source-to-target shows notes", what: "With `Note` ticked under its `Columns`, the Note is printed with the mapping" },
      { when: "A Reviewer opens the panel", what: "The Note is read-only" },
    ],
    notes: [
      { title: "The rule in the Note.", text: "\"Take the label from CODE\" in a Note and ⟦STATUS_CD⟧ as the rule: the developer builds the rule. Put how in the rule." },
      { title: "A Note that only says \"see Jira\".", text: "Write the decision; a link alone outlives nothing." },
      { title: "Notes as a to-do list nobody reads.", text: "An open question belongs on a mapping that is not yet `Approved`, so a reviewer meets it." },
    ],
    related: [
      { topic: "transform", why: "where how belongs" },
      { topic: "d_statuses", why: "a question keeps it in review" },
      { topic: "b_notes", why: "the same for sources" },
      { topic: "m_foureyes", why: "a Note does not make you the author" },
    ],
    open: { canvas: "mapnotes", select: { t: "map", key: "mapping:daily_weather.OBS_DATE>report.rainy_days" } },
  },
  // Four-eyes approval, a module, last in chapter D (slice 52, D-E6)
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
      "Someone else sets `Approved`; for a requirement, `Agreed`: a `Reviewer`, who cannot change the model, or an Owner, Admin or Modeler who did not make the change.",
      "The mapping panel then shows «Approved by {person} · {date}», in every workspace, for everyone who can read it.",
    ],
    exampleIntro: "Four-eyes is on in the example. Every mapping was written by the made-up Alex Modeller (Modeler); Sam Reviewer (Reviewer) approves them. Four mappings wait for Sam, and two of Alex's drafts are not ready for review yet.",
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Direct copy opens with CUSTOMER.PHONE → Customer.phone selected: `In review`, waiting for Sam's check." },
      { do: "Click the line from CUSTOMER.EMAIL to Customer.email.", see: "Its Status is `Approved`, and under it: «Approved by Sam Reviewer · 2026-12-08». Alex wrote it; Sam approved it." },
      { do: "Open the example's Settings.", see: "Under `Process`, `Four-eyes approval` is ticked (read-only for you, as in any workspace you only read)." },
      { do: "Find the other mappings in review.", see: "RENTAL.STATUS_CD → Rental.status on the canvas Topic: Transformation, Alex's other change since the baseline Stage 1 sign-off, and BIKE.SERIAL_NO → Bike.serial_number, sent back to review when FLEET's re-import changed its business key column's type; and the mapping into City Mobility Report.rainy_days on the canvas Topic: Informative entity, whose join the booking team has to confirm. Whoever changed them cannot approve them: Alex wrote them all and ran the import." },
    ],
    rules: [
      { when: "The author of the last change to a mapping's inputs, kind or rule sets Approved", what: "Refused: «Four-eyes is on: someone else has to approve your change.»" },
      { when: "The last author of a requirement's content sets Agreed", what: "Refused the same way." },
      { when: "An approved mapping's inputs, kind or rule change", what: "It goes back to In review, and the person who changed it becomes its author. Four-eyes or not." },
      { when: "A note or a status changes", what: "Someone who changes only the Note or the Status does not become the author: a Modeler who adds a note may still approve." },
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
      { topic: "d_statuses", why: "Draft, In review, Approved" },
      { topic: "k_roles", why: "Owner, Admin, Modeler, Reviewer, Reader" },
      { topic: "m_baselines", why: "what was signed off, and what changed since" },
    ],
    open: { canvas: "direct", select: { t: "map", key: "mapping:customer.PHONE>customer.phone" } },
  },
  // ---- E. Requirements (slice 55, Help 4a; help-4a-topics.md as accepted, with step 1's corrections, D-S1 to D-S6) ----
  {
    id: "e_kinds",
    chapter: "E",
    kind: "term",
    title: "Kinds of requirements",
    short: "A requirement says what the model must deliver. Its kind says what sort of promise it is: a business need, the data it needs, a rule, a quality check or a constraint on how the data is handled.",
    problem:
      "\"The city wants a monthly report\" and \"price is never negative\" are both requirements, but one is a goal and the other a rule a load can check. Kept in one list without kinds, nobody knows which ones a developer must code, which a tester must check and which only explain why the model exists.",
    callout: { label: "Rule of thumb.", text: "Need: why. Data requirement: what data. Business rule: how a value is decided. Data quality rule: what valid data looks like. Non-functional: how the data must be handled." },
    how: [
      "In the left panel's `Requirements` tab, `New requirement` at the foot of the tab (for those who edit the model; the example's readers see the result only).",
      "Give it an `ID` (it starts as REQ-{n}; type your own, e.g. BR-4), a `Name` and its `Kind`: `Business need`, `Data requirement`, `Business rule`, `Data quality rule` or `Non-functional`.",
      "Write the `Description`: the kind's template gives headings and grey hints (a need's «Context and problem», «Who needs it», «Goal and measure of success», …).",
      "A business rule gets its `Rule`, a data quality rule its `Check` and `When it fails`: `Warn` or `Block the load`.",
      "Set `Status` (`Draft`, `Agreed`, `Implemented`, `Verified`), `Priority` (`Must`, `Should`, `Could`, `Won't`), `Owner` and `External reference` (a ticket or a document).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Requirement kinds, BR-4 selected." },
      { do: "Read BR-4.", see: "`Business rule`, `Rule` ⟦price >= 0⟧, `Agreed`, owner Finance." },
      { do: "Widen the view, then click BR-3's card.", see: "`Data quality rule`, `Check` ⟦email LIKE '%_@_%._%'⟧, `When it fails` `Warn`." },
      { do: "Click BR-5's card.", see: "`Non-functional`, `Draft`, ⟦SEC-12⟧: a constraint, not data." },
      { do: "Click BR-1's card.", see: "`Business need`: «Operations want revenue per start station per calendar month, to decide where to add bikes.»" },
      { do: "Open the Requirements tab.", see: "Eight, by kind: `Business need` 2, `Data requirement` 3, `Business rule` 1, `Data quality rule` 1, `Non-functional` 1." },
    ],
    rules: [
      { when: "An ID is used by another requirement", what: "«{key} is already used by another requirement.»" },
      { when: "An ID is empty", what: "«Enter a key.»" },
      { when: "Four-eyes is on and you changed it last", what: "Setting `Agreed`: «You changed {key} last, so someone else has to agree it.»" },
      { when: "A requirement is deleted", what: "«Deleted {key}. The model elements it traced to are untouched.»" },
      { when: "The kind changes", what: "`Rule` or `Check` shows only for the two rule kinds; the text is kept and comes back with the kind; a new data quality rule starts at `Warn`" },
    ],
    notes: [
      { title: "Everything as a need.", text: "A need without data requirements under it cannot be covered; break it down (Breaking a need down)." },
      { title: "A rule written only in the description.", text: "Put the condition in `Rule` or `Check`, where documents and testers find it." },
      { title: "A non-functional requirement linked to every attribute.", text: "Link the entity it is about; coverage then says the data is there, not that the masking is built." },
    ],
    related: [
      { topic: "e_breakdown", why: "a need and the parts that deliver it" },
      { topic: "e_linking", why: "what a requirement is about" },
      { topic: "e_coverage", why: "whether the model delivers it" },
      { topic: "m_foureyes", why: "who may agree a requirement" },
    ],
    open: { canvas: "reqkinds", select: { t: "req", key: "requirement:BR-4" } },
  },
  {
    id: "e_breakdown",
    chapter: "E",
    kind: "term",
    title: "Breaking a need down",
    short: "A business need is broken down into the data requirements and rules that deliver it, with Part of. The need says why; its parts say what.",
    problem:
      "\"A monthly report to the city\" cannot be mapped: it names no attribute. Linked straight to the report entity, it is covered as soon as one figure is mapped, and the missing ones go unnoticed. Broken down into a data requirement per set of figures, each part can be linked to the attributes it needs and covered on its own.",
    callout: { label: "Rule of thumb.", text: "Link needs to the thing they are about; link their parts to the attributes they need." },
    how: [
      "Create the parts (data requirements, rules) as requirements of their own.",
      "In each part's panel, `Part of`: choose the need. «None (top level)» undoes it.",
      "The need's panel then says «Broken down into {keys}.»; click a key to open it.",
      "Link each part to its attributes (Linking to elements).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Breaking a need down, BR-6 selected." },
      { do: "Read BR-6.", see: "`Business need` «Monthly report to the city», ⟦CITY-2026-04⟧, «Broken down into BR-7.»" },
      { do: "Click BR-7.", see: "`Data requirement` «Monthly figures per station», `Part of` BR-6, linked to four attributes of City Mobility Report." },
      { do: "Compare their coverage.", see: "BR-6 «1 of 1 covered» (the report has covered attributes); BR-7 «3 of 4 covered»: only the part shows what is missing." },
      { do: "Open BR-2 from the Requirements tab.", see: "The same pattern: part of BR-1." },
    ],
    rules: [
      { when: "A requirement is made part of itself", what: "«A requirement cannot be part of itself.»" },
      { when: "Part of one of its own parts", what: "Not offered in `Part of`; sent anyway: «BR-7 is already part of BR-6, so BR-6 cannot be part of it.»" },
      { when: "The parent's coverage", what: "Its own items only; the parts' coverage is not added up" },
    ],
    notes: [
      { title: "Covering the need directly.", text: "One mapped attribute turns it green; the report is still missing three figures." },
      { title: "Parts without links.", text: "A data requirement that traces to nothing covers nothing: its card says «nothing traced yet»." },
      { title: "Deep trees.", text: "Two levels (need → data and rules) are usually enough." },
    ],
    related: [
      { topic: "e_kinds", why: "needs, data requirements and rules" },
      { topic: "e_coverage", why: "what each part covers" },
      { topic: "c_informative", why: "the report the city's need is about" },
    ],
    open: { canvas: "breakdown", select: { t: "req", key: "requirement:BR-6" } },
  },
  {
    id: "e_linking",
    chapter: "E",
    kind: "term",
    title: "Linking to elements",
    short: "A requirement is linked to the elements it is about: entities, attributes, mappings, source tables, columns. The links are its scope: what Focus shows, what Traceability prints and what coverage counts.",
    problem:
      "A requirement without links is a sentence in a list: nobody can tell which part of the model it is about, and a change to that part never reaches the person who asked for it. Linked, it appears in every element's panel, so a modeller changing Rental.price sees that a business rule depends on it.",
    callout: { label: "Rule of thumb.", text: "Link to the most precise element: the attribute rather than the entity, the mapping when the requirement is about how a value is loaded." },
    how: [
      "In an element's panel, `Requirements` → `Link to requirements…`: type to filter, tick, `Link` (for those who edit the model; the example's readers see the result only).",
      "Or drag a requirement from the Requirements tab onto a row, a card or a mapping line: it is linked at once, with Undo (for those who edit the model; the example's readers see the result only).",
      "On an entity, `Link all attributes…` links its attributes in one step («Attributes already linked to a chosen requirement are skipped.») (for those who edit the model; the example's readers see the result only).",
      "The panel lists direct links first, with × to unlink, then indirect ones without ×: «via attribute», «via mapping», «via column».",
      "In the requirement's panel, `Traces to` lists its links; «Nothing yet. Link it from the panel of an entity, attribute, mapping, table or column.» when there are none.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Linking, Rental.price selected." },
      { do: "Read `Requirements`.", see: "BR-2 directly, and BR-4 «via mapping»: BR-4 is linked to the mapping RENTAL.PRICE → Rental.price." },
      { do: "Click the line from RENTAL.PRICE.", see: "The mapping's panel lists BR-4 directly." },
      { do: "Select RENTAL.", see: "BR-4 «via mapping»: a requirement reaches the source through a mapping it is linked to. BR-2, linked to attributes, does not reach the table." },
      { do: "Open BR-4, read `Traces to`.", see: "The mapping RENTAL.PRICE → Rental.price." },
    ],
    rules: [
      { when: "An entity is linked", what: "One item; its attributes are not pulled in" },
      { when: "A mapping is linked", what: "Its attribute is an item; its columns are in scope" },
      { when: "A table or column is linked", what: "In scope, not an item" },
      { when: "An unlink", what: "«Unlinked.», one undo step" },
      { when: "An entity's panel", what: "Indirect links «via attribute» and «via mapping»; no «via entity»" },
    ],
    notes: [
      { title: "Linking the entity for a requirement about one attribute.", text: "Coverage turns green when any attribute is mapped." },
      { title: "Linking columns to measure coverage.", text: "Columns are scope, not items; link the attribute." },
      { title: "Unlinking to make a requirement \"covered\".", text: "Coverage should follow the model, not the other way round." },
    ],
    related: [
      { topic: "e_coverage", why: "what the links count" },
      { topic: "e_cards", why: "the links drawn on the canvas" },
      { topic: "e_focus", why: "the links as a view" },
    ],
    open: { canvas: "linking", select: { t: "attr", key: "attribute:rental.price" } },
  },
  {
    id: "e_coverage",
    chapter: "E",
    kind: "term",
    title: "Coverage and its reasons",
    short: "A requirement is covered when every item it is linked to has an approved mapping that works today. When one does not, the panel names it and says why.",
    problem:
      "\"Is the city report ready?\" deserves a better answer than yes or no. One figure waits for review, another lost its source column last week. The reasons tell the modeller what to do next, and they change as the model changes, so a requirement marked Implemented can still show a gap.",
    callout: { label: "Rule of thumb.", text: "Read the reason, not the colour: «not approved» needs a reviewer; «column left the source» needs a new source." },
    how: [
      "Open the requirement. `Coverage`: `In scope` «{m} of {n} covered», the tooltip naming the parts («1 entity, 3 attributes»).",
      "Read the counts: `Entities without an approved mapping`, `Mapped, not approved yet`, `Not mapped`.",
      "Read each gap's reason and click it to go to the element: «unmapped», «not approved», «type conflict», «column left the source», «logical feed not covered», «an input of its calculation is not covered», «not fed».",
      "Fix the cause in the model: map it, approve it, change the type, map a new column.",
      "The card's bar shows the same in three parts: covered, mapped but not approved, not mapped.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Coverage, BR-7 selected." },
      { do: "Read `Coverage`.", see: "«3 of 4 covered»; `Mapped, not approved yet` 1." },
      { do: "Click the gap.", see: "City Mobility Report.rainy_days, «not approved»: its mapping waits for the booking team's answer (Notes on a mapping)." },
      { do: "Click BR-8's card.", see: "`Implemented`, but «0 of 1 covered»: Bike.purchase_date, «column left the source». `Mapped, not approved yet` 1: the mapping is still approved, but its column left the source. FLEET's re-import of 9 December retired PURCHASED." },
      { do: "Read BR-8's card.", see: "The status says Implemented; the bar is all orange: mapped, covering nothing. Both are true: it was built, and the source changed under it." },
    ],
    rules: [
      { when: "An attribute item", what: "Covered by an approved mapping, no type conflict, its columns in the source" },
      { when: "An entity item", what: "Covered when one of its attributes is; else «no approved mapping on any attribute»" },
      { when: "A calculated attribute", what: "Covered when every input is" },
      { when: "A fact's or a dimension's attribute", what: "Covered through its dimensional mappings and the logical attributes under them; «not fed», «logical feed not covered»" },
      { when: "No items", what: "Not covered: the card says «nothing traced yet», the panel «0 of 0 covered»" },
      { when: "The status", what: "Not changed by coverage, nor coverage by the status" },
    ],
    notes: [
      { title: "Approving to turn it green.", text: "Coverage then lies; four-eyes is there for this." },
      { title: "Implemented means covered.", text: "A re-import can break a built requirement; read the gaps after every import." },
      { title: "Ignoring «column left the source».", text: "The warehouse still loads yesterday's column; the data is no longer fresh." },
    ],
    related: [
      { topic: "d_statuses", why: "which mappings count" },
      { topic: "b_states", why: "a column that left the source" },
      { topic: "e_linking", why: "what the coverage counts" },
      { topic: "d_typecheck", why: "a type conflict" },
    ],
    open: { canvas: "coverage", select: { t: "req", key: "requirement:BR-7" } },
  },
  {
    id: "e_cards",
    chapter: "E",
    kind: "term",
    title: "Requirement cards and traces",
    short: "A requirement's card on the canvas: its key, kind, name, a coverage bar and its status, with a dashed trace to each element it is linked to on that canvas.",
    problem:
      "A model reviewed with the business is read on the canvas, not in panels. Without the requirements there, the conversation is about tables; with their cards and traces, it is about what the business asked for and where it lands.",
    callout: { label: "Rule of thumb.", text: "Put the cards of the requirements under discussion on the canvas you review with; leave the rest in the list." },
    how: [
      "From an element's panel, the row's card icon (`Place {key}'s card`: «Place its card next to this element (or drag the row onto the canvas)»), or drag a requirement from the Requirements tab onto empty canvas (for those who edit the model; the example's readers see the result only).",
      "`Add all to this canvas` (or «Add the {n} missing to this canvas») places every requirement of the element (for those who edit the model; the example's readers see the result only).",
      "The card: violet header with the kind's icon, key and kind; the name; the bar (covered, mapped but not approved, not mapped); the status and «{m} of {n} covered».",
      "Traces show with `All` (Everything) and hide with `Maps` and `Rels`, in the canvas toolbar.",
      "A requirement has one card per canvas; selecting the card selects the requirement.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Requirement cards, BR-2's card selected." },
      { do: "Read the card.", see: "`Data requirement`, «Price, start station and start time for every rental», `Agreed`, «3 of 3 covered», the bar all covered." },
      { do: "Follow its traces.", see: "Three dashed lines, each with an end dot at Rental's price, start_station_id and start_time rows." },
      { do: "Read BR-1's card.", see: "One trace to Rental's header: an entity item." },
      { do: "Look at Rental's header.", see: "The requirements' diamond with 3: BR-1, BR-2 (through an attribute) and BR-4 (through a mapping); its tooltip names them." },
    ],
    rules: [
      { when: "Zoom below 40 %", what: "The card shows its header and a plain block" },
      { when: "A requirement already has a card here", what: "Placing shows it instead" },
      { when: "The card", what: "Layout only: never a frame member, no label on a live canvas, no pinned notes" },
      { when: "A requirement is dropped on a row, a card or a line", what: "Linked at once, with Undo" },
    ],
    notes: [
      { title: "Cards for every requirement.", text: "The canvas turns violet; place the ones you discuss." },
      { title: "A card far from its elements.", text: "Long traces cross the canvas; place it beside them." },
      { title: "Reading the card's colour as its status.", text: "The header is always violet; the status is the badge." },
    ],
    related: [
      { topic: "e_linking", why: "what the traces show" },
      { topic: "e_coverage", why: "what the bar shows" },
      { topic: "e_focus", why: "which cards stay lit" },
    ],
    open: { canvas: "reqcards", select: { t: "req", key: "requirement:BR-2" } },
  },
  {
    id: "e_focus",
    chapter: "E",
    kind: "term",
    title: "Focus on a requirement",
    short: "With Focus on, selecting a requirement fades everything its scope does not hold: what remains is the part of the model and the sources the requirement is about.",
    problem:
      "On a busy canvas, \"what does BR-2 touch?\" means following traces and lines by eye. Focus answers it in one click, through the mappings to the source columns.",
    callout: { label: "Rule of thumb.", text: "Select, then Focus. Turn it off before you edit around the edges." },
    how: [
      "Select a requirement (its card, or its row in the Requirements tab).",
      "Turn on `Focus` in the canvas toolbar (in More when the canvas is narrow). (A card's or a row's right-click menu has «Focus on this»; a requirement card's has not.)",
      "Read what stays lit: the linked elements' cards, the mappings onto its attributes and their source tables. A requirement linked to a fact's or a dimension's attributes also lights their dimensional mappings and the logical cards under them; one about the logical model does not reach the star.",
      "Select another element: a requirement card stays lit when its scope holds it.",
      "Press `Focus` again to see everything.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Focus on a requirement, BR-2 selected." },
      { do: "Turn on Focus.", see: "RENTAL and Rental stay lit with the lines from PRICE, START_STATION_ID and START_TS; the other lines fade. At 40 % or more, Rental's price, start_station_id and start_time rows are marked blue (covered)." },
      { do: "Fit the view to see the whole canvas.", see: "Fact Rental and its lines are faded: BR-2 is about the logical model, and Focus does not follow the feeds up to the star. A requirement linked to a fact's attributes lights its dimensional mappings and the logical cards under them. Below 40 % the rows are not drawn: each card shows a dot instead." },
      { do: "Select Rental.status.", see: "BR-2's card fades: its scope does not hold status." },
      { do: "Turn Focus off.", see: "Everything is drawn again." },
    ],
    rules: [
      { when: "Focus on a requirement", what: "Its scope stays lit, the rest fades" },
      { when: "Focus on another element", what: "A requirement card stays lit when its scope holds that element; a trace when both ends are lit" },
      { when: "Selecting a requirement", what: "Colours its scope (covered blue, gap orange), with or without Focus" },
    ],
    notes: [
      { title: "Leaving Focus on.", text: "New cards and lines appear faded and look missing." },
      { title: "Expecting Focus to show coverage.", text: "It shows scope; the colours of a selection show coverage." },
    ],
    related: [
      { topic: "e_cards", why: "the cards that stay lit" },
      { topic: "e_linking", why: "what the scope holds" },
      { topic: "f_focus", why: "Focus on other elements" },
    ],
    open: { canvas: "reqfocus", select: { t: "req", key: "requirement:BR-2" } },
  },
  // ---- F. The canvas and the working layer (slice 56, Help 4b; help-4b-topics.md as accepted, with step 1's corrections,
  // D-S1 to D-S6) ----
  {
    id: "f_frames",
    chapter: "F",
    kind: "term",
    title: "Frames",
    short: "A frame groups cards on a canvas. It can stand for a concept, a source system, or nothing but this canvas's layout.",
    problem:
      "A canvas with forty cards is read as forty boxes. Grouped by concept or by source system, it reads as a few areas with a name each, and a card that sits in the wrong area stands out at once.",
    callout: { label: "Rule of thumb.", text: "Frame by concept on logical canvases, by source system on source canvases; use a free area only for \"later\" or \"open\"." },
    how: [
      "Press the Frame tool (A) and drag on the canvas (for those who edit the model; the example's readers see the result only).",
      "In the frame's panel, give it a `Name` and choose what it `Stands for`: `Free area`, `Concept` or `Source system`, then the concept or the system (a free area gets a `Colour`).",
      "Drag cards into it. `In this frame` lists them with their counts («{m} of {n} attributes mapped.», «{u} of {c} columns used.»).",
      "`Doesn't belong here` lists cards that do not match: an entity of another concept (`Move to {concept}`, for those who edit the model), a table of another system («system {name}»).",
      "`Collapse frame` turns it into one block with its lines bundled; `Expand frame` and `Zoom to frame` are everyone's. `Fit frame to its content` and `Delete frame`, which keeps the cards on the canvas, are for those who edit the model.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Frames, the frame BOOKING selected." },
      { do: "Read `Stands for`.", see: "`Source system`, BOOKING: «Mirrors a source system. Tables from other systems are flagged.»" },
      { do: "Read `Doesn't belong here`.", see: "BIKE, «system FLEET»: it was dropped in the wrong frame." },
      { do: "Click the frame Fleet's name.", see: "`Concept` Fleet: Bike Model and Bike, «6 of 6 attributes mapped.»" },
      { do: "Click the block Later (zoom in if it is small).", see: "A collapsed free area: one block listing Station Status and STATION_STATUS, «4 of 4 attributes mapped. 6 of 6 columns used. 2 type problems. 2 draft mappings.» Its lines to Station are bundled: Station Status's relationship («1 relationship») and STATION_STATUS's two Draft mappings into Station.geo_point, with the count 2. `Expand frame` opens it in your window only." },
    ],
    rules: [
      { when: "An entity of another concept is dropped into a concept frame", what: "Asks «… Move it to {concept} in the model?»: `Move to {concept}` or `Keep in {concept}`; kept, the frame lists it under `Doesn't belong here`" },
      { when: "A table of another system is in a source-system frame", what: "Listed under `Doesn't belong here`" },
      { when: "A frame is drawn, resized or fitted", what: "Notes are never moved or claimed (D-20)" },
      { when: "A frame is deleted", what: "Its cards stay on the canvas" },
      { when: "A reviewer or reader collapses a frame", what: "In their own tab only, nothing saved" },
      { when: "A frame inside a frame", what: "Not possible (D-23)" },
    ],
    notes: [
      { title: "A free area named after a concept.", text: "It says nothing about the model; choose `Concept` and the frame checks its cards." },
      { title: "Collapsing to hide a problem.", text: "The block still counts its type problems and drafts; read its panel." },
      { title: "Moving an entity by dragging it into a frame.", text: "The frame asks first; the concept is the model's, the frame only mirrors it." },
    ],
    related: [
      { topic: "c_concepts", why: "what a concept frame mirrors" },
      { topic: "b_systems", why: "what a source-system frame mirrors" },
      { topic: "f_notes", why: "notes in and on frames" },
      { topic: "f_focus", why: "hiding and fading instead of grouping" },
    ],
    open: { canvas: "frames", select: { t: "frame", key: "frame:frames:booking" } },
  },
  {
    id: "f_notes",
    chapter: "F",
    kind: "term",
    title: "Notes",
    short: "A note on a canvas is a sticky note for the people working on it: a question, an observation, a to-do. It belongs to the canvas, not to the model.",
    problem:
      "Questions raised in a workshop get lost in e-mails. Written on the canvas, next to the card they are about, they are seen by the next person who opens it, and they can be ticked off when answered.",
    callout: { label: "Rule of thumb.", text: "A note for a question about the layout or the work; a model note (on a column or a mapping) for what the model must remember." },
    how: [
      "Press the Note tool (N) and click on the canvas (a free note), a card or a frame's name (a pinned note). Write; Ctrl+Enter or a click outside saves it. An empty note disappears (for editors and reviewers; the example's readers see the result only).",
      "In its panel: `Text`, `Status` `Open` / `Resolved`, `Colour`, and `Attached to` with `Unpin` or `Pin to`.",
      "The ✓ on the note marks it resolved (↺ reopens), for editors and reviewers.",
      "With nothing selected, the canvas's panel lists «Notes on this canvas»; «Show resolved notes on the canvas» hides or shows the resolved ones, for you only.",
      "The project home lists «Open notes» of all its canvases.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Canvas notes, the note on Rental selected." },
      { do: "Read the note.", see: "«on Rental», «Ask Finance: does a cancelled rental still count in revenue?», `Open`, «Created 8 Dec 2026 by Alex Modeller.»" },
      { do: "Look at the dashed line from the note to Rental's card.", see: "The note is pinned: it follows the card when an editor moves it." },
      { do: "Click the green note.", see: "A free note, `Resolved`, by Sam." },
      { do: "Click empty canvas.", see: "«Notes on this canvas» (1): one open. Untick «Show resolved notes on the canvas»: Sam's note goes, and the chip «Resolved notes hidden» says so." },
    ],
    rules: [
      { when: "A new note stays empty", what: "It disappears, no undo step (D-21)" },
      { when: "A free note is dropped in a frame", what: "It joins the frame" },
      { when: "A note's card or frame leaves the canvas", what: "The note stays as a free note at its place" },
      { when: "Duplicate layout", what: "Copies no notes" },
      { when: "Who writes", what: "Anyone who may write notes (editors and reviewers) edits any note; its panel names who wrote it" },
      { when: "Readers", what: "See notes read-only" },
    ],
    notes: [
      { title: "A decision kept in a note.", text: "Notes are not in a baseline or a document; write the decision into the model (a definition, a mapping's rule)." },
      { title: "Notes never resolved.", text: "The project home's «Open notes» grows into noise; resolve what is answered." },
      { title: "A canvas note for a column's quirk.", text: "Use the column's own note (Notes on tables and columns): it follows the column everywhere." },
    ],
    related: [
      { topic: "b_notes", why: "a note that follows the column" },
      { topic: "d_notes", why: "a note that follows the mapping" },
      { topic: "f_frames", why: "notes in and on frames" },
      { topic: "f_labels", why: "the other part of the working layer" },
    ],
    open: { canvas: "canvasnotes", select: { t: "note", key: "note:rental" } },
  },
  {
    id: "f_labels",
    chapter: "F",
    kind: "term",
    title: "Labels and pins",
    short: "A working label marks model items for a ticket or a change request: GDPR-3, CR-23. It is kept apart from the model, and a project can pin the labels it works on.",
    problem:
      "\"Which attributes did the GDPR change touch?\" is asked months later. A label put on every item the ticket touched answers it in one click, without changing the model's own structure.",
    callout: { label: "Rule of thumb.", text: "One label per ticket; put it on the most precise item: the attribute, the mapping, the column." },
    how: [
      "In an entity's, attribute's, mapping's, table's or column's panel, `Labels`: type a name, pick it or «Create “{name}”» (for those who edit the model; the example's readers see the result only).",
      "A chip's name opens the label; its × takes it off this item.",
      "The label's panel: «Marks {counts}.», the items by kind as links, `Open as live canvas` (or `Go to its live canvas`), `Delete label` (the model is untouched).",
      "On the project home, «Labels in this project»: the star pins a label to the project («Pinned to this project»).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Labels, Customer.email selected." },
      { do: "Read `Labels`.", see: "GDPR-3." },
      { do: "Click GDPR-3.", see: "«Working label», «Marks 2 attributes, 2 columns, 2 mappings.»: email and phone, CUSTOMER.EMAIL and PHONE, and the two mappings between them." },
      { do: "Click Bike.purchase_date.", see: "BIKE-12." },
      { do: "Open the project home with the path's project menu.", see: "«Labels in this project»: ★ GDPR-3 (pinned, 6 items), then BIKE-12 (1 item)." },
    ],
    rules: [
      { when: "A label's name exists", what: "Picked, not created again; names are unique" },
      { when: "A label is deleted", what: "Taken off every item; «Deleted the label {name}.» with Undo; a live canvas becomes a normal canvas" },
      { when: "Pin or unpin on a project", what: "One undo step" },
      { when: "A baseline or a document", what: "Labels are not in them" },
    ],
    notes: [
      { title: "Labels as a classification.", text: "Personal data and business keys are classifications (chapter B); labels are for work in progress." },
      { title: "Labelling the entity for a change of one attribute.", text: "The live canvas then shows the whole card as changed." },
      { title: "Never deleting finished labels.", text: "Pin the current ones; delete a label when its ticket is closed and nobody will ask again." },
    ],
    related: [
      { topic: "f_live", why: "a canvas drawn from a label" },
      { topic: "b_class", why: "tags with a fixed meaning" },
      { topic: "f_notes", why: "the other part of the working layer" },
    ],
    open: { canvas: "labels", select: { t: "attr", key: "attribute:customer.email" } },
  },
  {
    id: "f_live",
    chapter: "F",
    kind: "term",
    title: "Live canvases and the working context",
    short: "A live canvas follows a label: what you label appears on it, what you unlabel disappears. The working context labels everything you change while it is on.",
    problem:
      "A change request touches a few attributes in five entities and two source tables. Drawing a canvas for it by hand goes stale the day after. A live canvas is drawn from the label, and the working context makes sure nothing changed for the ticket is forgotten.",
    callout: { label: "Rule of thumb.", text: "Switch the working context on before you start a ticket; open its live canvas to review it." },
    how: [
      "In the label's panel (or on the project home), `Open as live canvas`: «Live canvas for {name}. It follows the label: what you label appears here, what you unlabel disappears.» (for those who edit the model; the example's readers see the result only).",
      "Read it: fully labeled items whole; others as context cards (dashed outline, light header, «context only») with their labeled rows bold; unlabeled mappings faded.",
      "The view-state bar starts with «Live: {name}», without ×: «This canvas follows the label».",
      "Owners, Admins and Modelers: `Working context` in the top bar, choose the label. «Working on {label}: everything you create or change in the model gets this label. Layout changes don't.»",
      "Switch it off when the ticket is done: «Working context switched off.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The live canvas GDPR-3, Customer.email selected." },
      { do: "Read the chip.", see: "«Live: GDPR-3»." },
      { do: "Read Customer's card.", see: "«context only», dashed: email and phone bold, the other rows hidden by the `Labeled` filter." },
      { do: "Read CUSTOMER's card.", see: "The same for EMAIL and PHONE; their two mapping lines drawn. The app put each card in its concept's or system's frame when it made the canvas." },
      { do: "Look for Working context.", see: "Not there: the example's readers cannot change the model." },
    ],
    rules: [
      { when: "The working context is on", what: "Every model change gets the label in the same undo step; layout changes do not" },
      { when: "Not labeled by the context", what: "Deletions, source tables, columns, concepts, imports; undo and redo" },
      { when: "The context's label is deleted", what: "The context switches off with a toast" },
      { when: "On a live canvas", what: "The `Labeled` filter is not counted as filtered and «Show all» keeps it" },
      { when: "Who has the switch", what: "Owners, Admins and Modelers; per person and workspace, in the browser" },
    ],
    notes: [
      { title: "Forgetting the context on.", text: "The next ticket's changes get the old label; the top bar says which label is on." },
      { title: "Expecting an import to be labeled.", text: "It never is; label the columns by hand." },
      { title: "Arranging a live canvas as a working canvas.", text: "It is drawn from the label; arrange its cards, but add items by labelling them." },
    ],
    related: [
      { topic: "f_labels", why: "what the canvas follows" },
      { topic: "f_focus", why: "fading instead of a canvas of its own" },
      { topic: "b_changes", why: "an import labels nothing" },
    ],
    open: { canvas: "gdpr3", select: { t: "attr", key: "attribute:customer.email" } },
  },
  {
    id: "f_focus",
    chapter: "F",
    kind: "term",
    title: "Focus and the layers",
    short: "The layers choose which lines a canvas shows; Focus fades everything not connected to what you select. Both change the view, never the model.",
    problem:
      "A canvas with every relationship and every mapping drawn is a web. To talk about how sources feed the model, the relationships are in the way; to talk about the model's structure, the mappings are. And \"what does this touch?\" needs the rest out of sight for a moment.",
    callout: { label: "Rule of thumb.", text: "Pick the layer for the conversation; Focus for one question; `Show all` before you leave." },
    how: [
      "In the canvas toolbar, `All`, `Maps` or `Rels`: everything, mappings only, relationships only. Editors save it with the canvas; reviewers and readers switch it in their browser.",
      "The tab menu's «Relationship lines»: «Between entities», «Between source tables» hide a kind of line on this canvas (for those who edit the model; a chip's × shows a kind again in your browser).",
      "Select a card, a row, a line or a requirement and press `Focus` in the canvas toolbar (in More when the canvas is narrow): what is not connected fades.",
      "The view-state bar names everything that hides or fades: each chip has its ×; `Show all` removes them (shown when two or more things hide or fade).",
      "On a narrow canvas Focus and the switches move into `More`.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Focus and the layers, Rental.start_station_id selected." },
      { do: "Press `Maps`.", see: "Only the mapping lines from RENTAL; the chip «Mappings only»." },
      { do: "Press `Rels`.", see: "Only the relationships between Rental, Station, Bike and Customer; the chip «Relationships only»." },
      { do: "Keep `Rels`, press `Focus`.", see: "Rental and RENTAL stay; Station, Bike and Customer fade: Focus follows the attribute's mappings, not its relationships. Two chips: «Relationships only» and «Focus»." },
      { do: "Press `Show all`.", see: "«Showing everything on this canvas.»: back to `All`, nothing faded." },
    ],
    rules: [
      { when: "Focus", what: "Momentary: off after a reload or another canvas, outside undo" },
      { when: "Focus and the Changes view", what: "Exclude each other" },
      { when: "The layer", what: "Saved per canvas for editors; in the browser for reviewers and readers" },
      { when: "A hidden line kind", what: "A chip in every layer; reviewers' and readers' × shows it in their browser" },
      { when: "`Show all`", what: "Turns off Focus, the Changes view, the layer, filters, collapsed cards and frames, hidden notes, the tool; one undo step for what is saved; shown when two or more things hide or fade" },
    ],
    notes: [
      { title: "\"A mapping is missing.\"", text: "The layer is `Rels`; read the chips." },
      { title: "Leaving Focus on.", text: "New cards appear faded; press `Show all`." },
      { title: "Hiding lines to tidy a canvas for good.", text: "Use a second canvas; hidden kinds are easy to forget." },
    ],
    related: [
      { topic: "e_focus", why: "Focus on a requirement" },
      { topic: "f_changes", why: "the other fading view" },
      { topic: "a_show", why: "bringing an object into view" },
    ],
    open: { canvas: "layers", select: { t: "attr", key: "attribute:rental.start_station_id" } },
  },
  {
    id: "f_changes",
    chapter: "F",
    kind: "term",
    title: "The Changes view",
    short: "The Changes view fades everything the open source changes do not touch, so a re-import's consequences show on the canvas.",
    problem:
      "After a re-import the system's panel lists changes to resolve, but the modeller thinks in cards: which entities and mappings are affected? The Changes view answers on the canvas.",
    callout: { label: "Rule of thumb.", text: "Open the Changes view after every re-import, before you resolve anything." },
    how: [
      "In the canvas toolbar, `Changes` («Show only what source changes touch»; in More when the canvas is narrow).",
      "The bar: «Which changes»: «All open changes» or one import («Import into {system}, {date and time}, {file}»); the counts «{t} tables, {m} mappings, {a} attributes», or «Nothing on record».",
      "Click a lit table to open its panel: its changes are under «To resolve», and its system's panel lists them under `Changes to resolve`.",
      "`Close` (or the chip's ×, or `Show all`) ends it. Turning Focus on ends it too.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Changes view, the table BIKE selected." },
      { do: "Press `Changes`.", see: "«All open changes», «3 tables, 1 mapping, 1 attribute»: CUSTOMER, STATION and BIKE, and Bike through SERIAL_NO's mapping, back in review; Customer and Station fade, since CREATED_BY and CAPACITY feed nothing." },
      { do: "Choose BOOKING's import of 9 December.", see: "«Import into BOOKING, 9 Dec 2026, …»: «2 tables, 0 mappings, 0 attributes», CUSTOMER and STATION: CREATED_BY left the source, CAPACITY is new." },
      { do: "Choose FLEET's import of 9 December.", see: "«1 table, 2 mappings, 2 attributes»: BIKE, with SERIAL_NO's business key change and PURCHASED's retirement, resolved: one import's view shows everything it raised." },
      { do: "Press `Focus`.", see: "The Changes view ends: they exclude each other." },
    ],
    rules: [
      { when: "The view is on", what: "Momentary, like Focus: off after a reload or another canvas, outside undo" },
      { when: "A resolved change", what: "Not lit under «All open changes»; lit under the import that raised it" },
      { when: "Nothing on this canvas is touched", what: "«Nothing on record»" },
      { when: "The view's chip", what: "«Changes: {which}»" },
    ],
    notes: [
      { title: "Resolving from the list without looking.", text: "A changed column may feed a requirement; look at the lit mappings first." },
      { title: "Reading a faded card as unchanged forever.", text: "«All open changes» shows open changes only." },
    ],
    related: [
      { topic: "b_changes", why: "the changes it shows" },
      { topic: "b_states", why: "missing, back, retired and not needed" },
      { topic: "f_focus", why: "the other fading view" },
    ],
    open: { canvas: "changes", select: { t: "table", key: "table:bike" } },
  },
  {
    id: "f_names",
    chapter: "F",
    kind: "term",
    title: "Names or aliases on a canvas",
    short: "A canvas shows entities' and attributes' names or their aliases, each set separately, with exceptions per card.",
    problem:
      "The same model is reviewed with the business, who say \"Rider\", and with developers, who say \"Customer\". Two canvases with the same cards can each speak its audience's language without renaming anything.",
    callout: { label: "Rule of thumb.", text: "Names on working canvases; aliases on canvases you show to the business." },
    how: [
      "`Names ▾` in the canvas toolbar: «Entity aliases», «Attribute aliases».",
      "Ticked shows aliases; a card without an alias shows its name. A mark between means a card has an exception.",
      "A card's header menu makes it an exception in either dimension, «Entity name» or «Attribute names», `Name` or `Alias`; its header (or its rows) is tinted (for those who edit the model; the example's readers see the result only).",
      "Clicking a check box clears the exceptions of that dimension: one undo step, and undo brings them back.",
      "Only editors change it: «Only editors change what this canvas shows».",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Names on a canvas, Customer selected." },
      { do: "Read the cards.", see: "Customer, Rental and Dock; Rental's row «Ride time (min)»." },
      { do: "Open `Names ▾`.", see: "«Entity aliases» between: Customer's card is an exception; «Attribute aliases» ticked. Both greyed: «Only editors change what this canvas shows»." },
      { do: "Read Customer's card.", see: "Its header tinted: it shows its name, Customer, where the canvas shows aliases." },
      { do: "Read Customer's panel.", see: "The name stays Customer; `Alias` Rider. Outside the canvas the name is shown." },
    ],
    rules: [
      { when: "No alias", what: "The name is shown" },
      { when: "A check box is clicked", what: "Sets the canvas's mode and clears that dimension's exceptions; one undo step" },
      { when: "Table and requirement cards", what: "Unchanged" },
      { when: "Everything outside the canvas", what: "Shows the name; the object browser's search finds aliases too" },
    ],
    notes: [
      { title: "Aliases as a second naming convention.", text: "The name is primary; an alias is free text for one audience." },
      { title: "Exceptions everywhere.", text: "Then make a second canvas." },
    ],
    related: [
      { topic: "c_aliases", why: "where an alias is written" },
      { topic: "a_projects", why: "a canvas per audience" },
      { topic: "f_notation", why: "the other drawing choice" },
    ],
    open: { canvas: "names", select: { t: "entity", key: "entity:customer" } },
  },
  {
    id: "f_notation",
    chapter: "F",
    kind: "term",
    title: "IE and UML notation",
    short: "Relationships are drawn in crow's foot (Information Engineering) or as UML multiplicities, as in Enterprise Architect.",
    problem:
      "Database people read crow's feet; people from UML tools read \"0..1\" and \"1..*\". The same relationship drawn in the reader's notation needs no explanation.",
    callout: { label: "Rule of thumb.", text: "Pick the notation of the people you review with." },
    how: [
      "`IE` / `UML` in the canvas toolbar (in `More` on a narrow canvas).",
      "The setting is your browser's, for every canvas (D-22); readers switch it too. Set in the example's window, it is the notation your own canvases open in next (a canvas already open keeps its own until it is opened again): press `IE` again before you go back.",
      "A relationship's cardinality is the model's; the notation only draws it.",
      "InfoDocumenter's figures take the document's own notation.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Notation, the relationship Customer rents Rental selected." },
      { do: "Read the line.", see: "`IE`: one Customer, zero or many Rentals." },
      { do: "Press `UML`.", see: "«1» and «0..*»." },
      { do: "Read Customer's loop.", see: "«0..1» at the Referrer's end, «0..*» at the referred customer's." },
      { do: "Press `IE` again.", see: "Crow's feet again. The setting is your browser's: your own canvases open in it next." },
    ],
    rules: [
      { when: "The switch", what: "Changes every canvas in this browser; not an undo step" },
      { when: "Source relationships", what: "No cardinality marks in either notation (D-62)" },
      { when: "A document", what: "Its own notation, set in its style" },
    ],
    notes: [
      { title: "Changing cardinality to fix how a line looks.", text: "The notation draws the same cardinality differently." },
    ],
    related: [
      { topic: "c_rels", why: "the cardinality it draws" },
      { topic: "c_roles", why: "the names on a relationship's ends" },
      { topic: "h_figures", why: "a document's own notation" },
    ],
    open: { canvas: "notation", select: { t: "rel", key: "relationship:cust-rental" } },
  },
  {
    id: "f_outline",
    chapter: "F",
    kind: "term",
    title: "The page outline",
    short: "A canvas can show the outline of printed pages, so a figure in a document fits a page with readable names.",
    problem:
      "A canvas drawn freely prints at 4 pt on A4. Laying it out against the page from the start keeps the document's figure readable without a second drawing.",
    callout: { label: "Rule of thumb.", text: "Turn the outline on for every canvas that goes into a document." },
    how: [
      "With nothing selected, the details panel's `Canvas look` → «Page outline for documentation»: `A4` or `A3` (with InfoDocumenter on; for those who edit the model; the example's readers see the result only).",
      "`Portrait` or `Landscape`, and «Smallest names» `6 pt`, `7 pt` or `8 pt`.",
      "«Keep the cards inside page 1 and this canvas prints whole, with attribute names at least {n} pt.»",
      "It is part of the canvas's look: saved, not an undo step.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Page outline, Bike selected." },
      { do: "Read the outline.", see: "One A4 page in landscape behind the cards: «A4 landscape at 7 pt · fits on one page»." },
      { do: "Read what a canvas too wide would show.", see: "Here nothing: one page. A card outside page 1 adds pages, and page 1 says how many: «needs {n} pages: move cards into page 1 to keep it whole»." },
      { do: "Click empty canvas.", see: "No `Canvas look` for readers: an editor set the outline." },
    ],
    rules: [
      { when: "InfoDocumenter is off", what: "The control is not shown" },
      { when: "The outline", what: "Drawn behind the frames; notes are not counted" },
      { when: "Use this look on all canvases", what: "Copies the background and the grid, not the outline" },
    ],
    notes: [
      { title: "Cards over the page's edge.", text: "The figure is cut or shrunk below the smallest size." },
      { title: "The outline as a frame.", text: "It holds nothing; frames still group." },
    ],
    related: [
      { topic: "h_figures", why: "the document's figure" },
      { topic: "f_frames", why: "what still groups" },
      { topic: "a_projects", why: "the canvases a document draws" },
    ],
    open: { canvas: "outline", select: { t: "entity", key: "entity:bike" } },
  },
  // slice 60 (D-S10, D-T9): a canvas in a window of its own, a guide, last in chapter F; its place the example's overview,
  // shared with Theme (the example is a window of its own, and its tabs have no menu)
  {
    id: "f_window",
    chapter: "F",
    kind: "guide",
    title: "A canvas in a new window",
    short: "Open a canvas in a window of its own, for a second screen. The windows of this browser show each other's changes.",
    problem: "Two screens, two canvases: the sources on one, the logical model on the other. A second tab shows the model as it was when it opened.",
    callout: { label: "Rule of thumb.", text: "One canvas per screen; work in either window, and Undo in either." },
    how: [
      "A canvas tab's ⋯ → `Open in a new window`: the canvas opens in a window of its own, at your view of it. Drag it to your second screen.",
      "Work in either window: a change saved in one shows in the other windows of this browser and workspace within about a second, without a reload. A window where you are typing waits until you leave the field.",
      "Each window keeps its own canvas, zoom, selection, Focus and Back. Two windows on the same canvas share its look (layer, background, grid).",
      "`Undo` and `Redo` in any window take back your last step in the workspace, wherever you made it.",
      "`Open in a new window` again for the same canvas brings its window to the front. If nothing opens: «The browser blocked the new window. Allow pop-ups for this page, then try again.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's canvas Overview: logical model, in the example's own window. Its tabs have no ⋯: the example already is a window of its own." },
      { do: "In your own workspace, open a canvas tab's ⋯.", see: "`Open in a new window` first in the menu. As a Reader or Reviewer it is the menu's only item." },
    ],
    notes: [
      { title: "Other computers.", text: "A colleague's changes show when your page next loads; live updates between people come later." },
      { title: "Closing a window", text: "changes nothing in the others." },
    ],
    related: [
      { topic: "f_focus", why: "per window" },
      { topic: "k_theme", why: "per browser" },
    ],
    open: { canvas: "overview" },
  },
  // slice 64 (D-T12): «Add context…», a guide, last in chapter F; its place the example's overview with Bike selected (the
  // example is read only, so the walk shows the place and sends the reader to their own workspace for the dialog)
  {
    id: "f_context",
    chapter: "F",
    kind: "guide",
    title: "Add context to a canvas",
    short: "Put an object's sources, targets, related entities and requirements on the canvas around it, in one step.",
    problem:
      "You start a new canvas for a question: where does Bike come from, and what does it feed? Placing its source tables, the facts it feeds and the requirements on it one by one takes long, and you would rather not go to InfoCatalog for its lineage each time.",
    callout: { label: "Rule of thumb.", text: "Start with One step; take the whole chain only when the canvas is for that lineage alone." },
    how: [
      "Right-click an entity's, a fact's, a dimension's or a source table's card → `Add context…`, or press `Add context…` after `Show on canvas` in its details panel (it needs the object's card on this canvas).",
      "`Lineage` follows mappings: `Sources` (towards the source tables), `Targets` (towards what it feeds), `Source to target` or `None`. The default: Source to target for a logical entity, Sources for a fact or a dimension, Targets for a source table.",
      "`How far`: `One step` (one hop between cards) or `The whole chain`.",
      "`Also related entities`: the ends of its relationships, one step. `Also requirements`: `Linked to it` (what its Requirements section lists) or `Also through its lineage` (also those of every object the lineage adds).",
      "The preview counts what is added and what is on the canvas already. Over 30 cards it suggests One step or a new canvas; it adds at most 200 at once.",
      "`Add {n} cards` places sources in columns to the left by distance, targets to the right, related entities below and requirement cards after the targets, never on a card or in a frame. Everything added is selected; one `Undo` takes it all off.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The overview, with Bike selected." },
      { do: "Look at its details panel's head.", see: "`Show on canvas`; the example is read only, so `Add context…` is not offered there." },
      { do: "In your own workspace, right-click an entity's card.", see: "`Add context…` after `Show its sources`, in the card's menu." },
    ],
    notes: [
      { title: "Not on a live canvas:", text: "each card there needs its label first, so add them one at a time." },
      { title: "Cards already on the canvas stay where they are;", text: "the preview counts them apart." },
    ],
    related: [
      { topic: "j_lineage", why: "the same lineage in InfoCatalog" },
      { topic: "f_focus", why: "seeing only what an object touches" },
      { topic: "a_show", why: "bringing one object into view" },
    ],
    open: { canvas: "overview", select: { t: "entity", key: "entity:bike" } },
  },
  // ---- G. InfoCube (slice 53, Help 3: `docs/prd/help-3-topics.md`, the changes in `slice-53-acceptance.md`; D-G1's order) ----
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
      { do: "Open the example on this topic.", see: "The project home of Learn: G InfoCube: fifteen canvases, one per InfoCube topic." },
      { do: "Open Topic: Fact and grain and the Cube tab.", see: "Five facts, Fact Rental with its aggregate, a periodic, an accumulating and a factless one, and five dimensions." },
      { do: "Open the Bus matrix.", see: "Five facts, five dimensions; Dim Date in every row, Dim Station in four, Dim Bike in two: conformed. Dim Customer and Dim Rental Flags serve Fact Rental only." },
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
      { topic: "g_busmatrix", why: "the whole star on one screen" },
    ],
    open: { project: "g" },
  },
  {
    id: "g_createdim",
    chapter: "G",
    kind: "term",
    title: "Create a dimension from an entity",
    cube: true,
    short: "Create dimension from this… on a logical entity's card makes a dimension in one step: a surrogate key, a copy of each attribute you tick, and a direct mapping from the original into each copy.",
    problem:
      "A dimension is mostly a copy of a logical entity, plus a key of its own. Built by hand, attribute by attribute, it takes an afternoon, names drift (\"cust_nm\" next to \"customer_name\"), and half the copies are never mapped, so lineage stops at the star. Starting from the entity keeps the names, the types and the trace.",
    callout: { label: "Rule of thumb.", text: "Start every dimension from the logical entity it describes. Untick what reports will never filter or group by; add what the warehouse needs afterwards." },
    how: [
      "On a logical entity's card, open its menu and choose `Create dimension from this…`: offered to those who edit the model while InfoCube is on (a reader of the example sees only the result).",
      "The dialog «Create a dimension from {entity}» says: «The dimension gets a surrogate key and a copy of each ticked attribute, mapped from the original (direct, Draft). Nothing changes in {entity}.»",
      "Check the `Name`: «Dim {entity}», numbered when the name is taken («Dim Product 2»).",
      "Untick the attributes the dimension does not need; every attribute starts ticked. Each shows its type and «PK».",
      "`Create dimension`. The new card stands to the right of the entity's, selected and centred; one undo step.",
      "Then decide its history, its unknown member and, for each Draft mapping, its status.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Create a dimension, Station and Dim Station side by side, Dim Station selected." },
      { do: "Read Dim Station's attributes.", see: "station_key, then station_code, station_name and district: the key the dimension adds and three copies. geo_point was left unticked: no report groups by a point on the map." },
      { do: "Select Dim Station.station_key.", see: "«Not fed yet. Drag a logical attribute onto this row, or pick one below.» under `Comes from the logical model`: the warehouse makes the key, so nothing in the model feeds it. On purpose." },
      { do: "Select Dim Station.station_name.", see: "`Comes from the logical model`: Station.station_name, a direct copy, `Approved`: what the dialog made as a Draft, approved by Sam since." },
      { do: "Select Station.station_name.", see: "`Feeds facts and dimensions`: Dim Station.station_name. The trace runs both ways." },
      { do: "Read Dim Station's card.", see: "3/4 in its header; the bar's tooltip says «3 of 4 attributes fed from the logical model»." },
    ],
    rules: [
      { when: "The dialog opens", what: "Name «Dim {entity}», numbered when taken; every attribute ticked" },
      { when: "The typed name is taken", what: "«Another entity is already called “{name}”. Rename one of them if they mean different things.» under the field; the create still runs" },
      { when: "`Create dimension`", what: "One undo step: the dimension, its surrogate key, the copies, a `Draft` direct mapping into each, the card right of the original's" },
      { when: "The copies", what: "None is marked `Business key`: mark the one that identifies a row in the source, or Model checks list the dimension under «Dimensions without a business key»" },
      { when: "The original entity", what: "Unchanged" },
      { when: "InfoCube is off, or you only read the model", what: "The menu item is not there" },
    ],
    notes: [
      { title: "Copying every attribute \"just in case\".", text: "Technical columns and free text make the dimension wide and the reports slow. Untick them." },
      { title: "Using the logical key as the dimension's key.", text: "The surrogate key lets the dimension keep history (SCD 2) and an unknown member; the business key stays as an ordinary attribute." },
      { title: "Leaving the Draft mappings as they are.", text: "Until approved they cover nothing (Statuses)." },
    ],
    related: [
      { topic: "g_feeds", why: "what the dialog's mappings are" },
      { topic: "scd", why: "the dimension's next decision" },
      { topic: "unknown", why: "the row a missing key finds" },
      { topic: "m_infocube", why: "the module behind it" },
    ],
    open: { canvas: "createdim", select: { t: "entity", key: "infocube:entity:station" } },
  },
  {
    id: "g_feeds",
    chapter: "G",
    kind: "term",
    title: "Dimensional mappings and \"fed\"",
    cube: true,
    short: "A dimensional mapping says which logical attributes a fact's or a dimension's attribute is built from. An attribute with one is fed, and the card counts the fed attributes.",
    problem:
      "A star built next to the model, by hand, loses its link to the sources: nobody can say which logical attribute, and so which source column, a report figure comes from. Dimensional mappings keep the chain source → logical model → star, so lineage and impact analysis run through to the report.",
    callout: { label: "Rule of thumb.", text: "Every attribute of a fact or a dimension is fed from the logical model, except what the warehouse makes itself: surrogate keys and generated calendars." },
    how: [
      "Select a fact's or a dimension's attribute. `Comes from the logical model` lists its mappings, or «Not fed yet. Drag a logical attribute onto this row, or pick one below.»",
      "`Add a logical attribute` and choose it; or drag from a logical attribute's row to the dimensional one on the canvas, or the other way.",
      "In the mapping's panel choose `How the value is carried`: `Direct copy`, `Transformation` (a rule, one or more inputs under `Reads from the logical model`) or `Lookup` (Lookups).",
      "Give it a `Status`, as an InfoMapper mapping: `Draft`, `In review`, `Approved`.",
      "A logical attribute's panel lists `Feeds facts and dimensions`; a fact's or a dimension's panel lists `Fed from concepts`: one row per concept, with how many attributes it feeds and the tooltip «From {entities} (mappings in any status)».",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Dimensional mappings, Rental and Fact Rental, Fact Rental.price selected." },
      { do: "Read `Comes from the logical model`.", see: "Rental.price, `Direct copy`, `Approved`." },
      { do: "Click Fact Rental.start_date_key.", see: "`Transformation` from Rental.start_time: ⟦CONVERT(int, FORMAT(start_time, 'yyyyMMdd'))⟧. A key built by a rule." },
      { do: "Click Fact Rental.customer_key.", see: "`Transformation` from Rental.customer_id: ⟦Look up customer_key in Dim Customer by customer_id, the version valid at start_time⟧. A key found in another dimension is a rule, not a Lookup (Lookups)." },
      { do: "Select Fact Rental.", see: "`Fed from concepts`: one row, Rental, «11 attributes»." },
      { do: "Select Rental.price.", see: "`Feeds facts and dimensions`: Fact Rental Monthly.revenue, by a rule (ƒ), and Fact Rental.price." },
    ],
    rules: [
      { when: "An input is a logical attribute", what: "Only logical attributes; a source column cannot feed a star directly" },
      { when: "A second input is added to a `Direct copy` or a `Lookup`", what: "It becomes a `Transformation`: «It reads … too, so it is a transformation now. Describe the rule.»" },
      { when: "`Direct copy` or `Lookup` is chosen with more than one input", what: "Refused: «A direct copy reads one attribute. Remove the others first.»; a lookup: «A lookup reads one attribute, the dictionary's value. Remove the others first.»" },
      { when: "A direct copy whose types differ", what: "The panel's note «The types differ: {a} → {b}. Use a transformation, or change one of the types.» and a warning dot in the feed lists" },
      { when: "An approved feed's input changes type in the logical model", what: "Model check «Approved feeds broken by the logical model»" },
      { when: "An approved feed reads a logical attribute with no approved source mapping", what: "Model check «Approved feeds over logical attributes not yet covered»" },
      { when: "A fact's key to a dimension has no feed and is not calculated", what: "Model check «Fact keys without a mapping», `High`" },
      { when: "An input's logical attribute is deleted", what: "The mapping goes with it" },
      { when: "A document is made", what: "The data dictionary and InfoCube's `Dimensional model` section print the feeds" },
    ],
    notes: [
      { title: "Feeding a dimension from a source table \"because it is faster\".", text: "The app does not allow it, for a reason: model the value in the logical model first, then copy it." },
      { title: "Approving a feed over an unapproved logical mapping.", text: "The model check «… not yet covered» will say so: the star is only as trusted as the model under it." },
      { title: "Feeding the surrogate key.", text: "The warehouse makes it; a mapping into it suggests the source has one." },
    ],
    related: [
      { topic: "inputs", why: "a feed with several inputs" },
      { topic: "g_lookups", why: "a label from a dictionary" },
      { topic: "g_createdim", why: "feeds made with a dimension" },
      { topic: "d_statuses", why: "Draft, In review, Approved" },
    ],
    open: { canvas: "dimmaps", select: { t: "attr", key: "infocube:attribute:rental.price" } },
  },
  {
    id: "g_lookups",
    chapter: "G",
    kind: "term",
    title: "Lookups",
    cube: true,
    short: "A lookup copies a value from a dictionary into a dimension through a logical relationship: Dim Bike takes the model's name from Bike Model, found by the bike's model code.",
    problem:
      "Reports filter by \"e-bike or classic\", but Bike stores only a model code. Writing the join in every report repeats it and gets it wrong once; writing it as a free-text rule hides which relationship it uses and what happens when the code is missing. A lookup names the relationship and the value for \"no match\".",
    callout: { label: "Rule of thumb.", text: "A label from a dictionary is a lookup. A key found in another dimension is a transformation rule." },
    how: [
      "Feed the dimension's attribute from the dictionary's attribute (Bike Model.model_name).",
      "In the mapping's panel choose `How the value is carried`: `Lookup`.",
      "`Through relationship`: choose the dictionary's relationship («Bike Model → Bike (classifies)»). With one candidate it is chosen for you.",
      "`When no match`: the value for an empty or unknown code, the same as the dimension's unknown member («Unknown model»).",
      "Read the sentence under it: «Each {entity} row finds its {dictionary} by {key} and takes {value}; when the code is empty or has no match, the value is “{default}”.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Lookups, Bike, Dim Bike and Bike Model; the mapping into Dim Bike.model_name selected." },
      { do: "Read `How the value is carried`.", see: "`Lookup`, `Through relationship` Bike Model → Bike (classifies)." },
      { do: "Read the sentence.", see: "«Each Bike row finds its Bike Model by model_code and takes model_name; when the code is empty or has no match, the value is “Unknown model”.»" },
      { do: "Click the line into Dim Bike.bike_type.", see: "The same relationship, `When no match` «Unknown»." },
      { do: "Select Dim Bike, read Unknown member.", see: "model_name ⟦Unknown model⟧: the same text as the lookup's, so reports show one kind of unknown." },
    ],
    rules: [
      { when: "A lookup has more than one input", what: "Refused: «A lookup reads one attribute, the dictionary's value. Remove the others first.»" },
      { when: "No relationship is chosen", what: "Refused: «Choose a relationship of {entity}.»" },
      { when: "The dictionary has no relationship", what: "«{entity} has no relationship to another entity. Draw one in the logical model first.»" },
      { when: "The relationship is deleted", what: "«The relationship it went through is gone. Choose another.»; the delete warns first: «the lookup of {target} loses its relationship»" },
      { when: "The relationship or `When no match` changes", what: "An approved lookup goes back to review" },
      { when: "`When no match` is empty", what: "The placeholder shows the unknown member's value: «{value} (the unknown member's value)»" },
    ],
    notes: [
      { title: "A lookup for a key.", text: "Finding Dim Customer's customer_key by customer_id is a rule in Fact Rental, not a lookup into a dictionary." },
      { title: "Two words for unknown.", text: "«n/a» in the lookup and «Unknown model» in the unknown member give reports two buckets." },
      { title: "A free-text rule instead of a lookup.", text: "⟦JOIN BIKE_MODEL ON …⟧ in a rule hides the relationship from impact analysis." },
    ],
    related: [
      { topic: "unknown", why: "the value for no match" },
      { topic: "g_feeds", why: "the other ways to carry a value" },
      { topic: "c_rels", why: "the relationship it goes through" },
    ],
    open: { canvas: "lookups", select: { t: "cmap", key: "infocube:cube-mapping:bike.model_name" } },
  },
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
      { do: "Read Dimensions.", see: "Dim Customer, Dim Bike, Dim Station twice, Dim Date twice and Dim Rental Flags: one row per rental is described by who rode which bike from where to where, when, and how it went (its flags)." },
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
      { topic: "g_accumulating", why: "the other fact types in full" },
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
      { topic: "g_aggregate", why: "sums stored at a coarser grain" },
    ],
    open: { canvas: "measures", select: { t: "attr", key: "infocube:attribute:rental.price" } },
  },
  {
    id: "g_calcmeasure",
    chapter: "G",
    kind: "term",
    title: "A calculated measure",
    cube: true,
    short: "A measure the fact computes from its own measures, with Calculated from: average price from revenue and rentals. It is never summed; the sums of its inputs are.",
    problem:
      "Averages and rates are what the business asks for, and the easiest to get wrong. Stored per row and summed in a report, an average of averages gives a number that looks right and is not. Calculated from additive measures, with the rule in the model, every report gets the same answer.",
    callout: { label: "Rule of thumb.", text: "Sum the parts, then divide. A calculated measure is Non-additive, and its inputs are additive." },
    how: [
      "Add the fact's attribute (avg_price) and turn on `Measure`; choose `Non-additive`.",
      "`Calculated from`: pick its inputs among the fact's own attributes (revenue, rentals) and write the rule.",
      "Read the line under the rule: «Every input is fed.» or «Not yet: … is not fed.»",
      "Do not feed it with a dimensional mapping as well: the panel warns «It is also fed directly. Keep one way to get its value: the calculation or the feed.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Calculated measure, Fact Rental Monthly.avg_price selected." },
      { do: "Read `Calculated from`.", see: "revenue and rentals: ⟦revenue / NULLIF(rentals, 0)⟧." },
      { do: "Read `Measure` and `Additivity`.", see: "On, `Non-additive`." },
      { do: "Click revenue and rentals.", see: "Both `Additive`, fed from Rental by rules (Aggregate fact)." },
      { do: "Compare with Fact Rental.price_per_km (Measures and additivity).", see: "The same idea one row lower: a ratio per rental, from price and distance_km." },
    ],
    rules: [
      { when: "An input is chosen", what: "Only the same fact's attributes; one calculated from this one cannot be chosen" },
      { when: "It is also fed", what: "The panel's warning above, and the model check «Calculated and mapped»: «A calculated attribute takes its value from its inputs. Keep the calculation or the mapping, or say in the rule why both.»" },
      { when: "A document is made", what: "InfoCube's `Dimensional model` section prints «= {rule}» for it" },
    ],
    notes: [
      { title: "A ratio marked additive.", text: "Summed over stations, average prices add up to nonsense." },
      { title: "Averaging the averages.", text: "The month's average price is total revenue over total rentals, not the mean of daily averages." },
      { title: "Inputs from another fact.", text: "A calculation reads its own fact; bring the figures into one fact first (an aggregate)." },
    ],
    related: [
      { topic: "measures", why: "additive, semi-additive, non-additive" },
      { topic: "calc", why: "the same rule in the logical model" },
      { topic: "g_aggregate", why: "where its inputs come from" },
    ],
    open: { canvas: "calcmeasure", select: { t: "attr", key: "infocube:attribute:monthly.avg_price" } },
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
      { topic: "g_busmatrix", why: "facts against dimensions" },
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
      { do: "Select Dim Date.", see: "On: date_key ⟦-1⟧, date_label ⟦Not yet⟧. A repair still in the workshop has no repaired date yet: its row points to this one (Accumulating snapshot fact)." },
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
      { topic: "g_lookups", why: "the When no match value" },
    ],
    open: { canvas: "unknown", select: { t: "entity", key: "infocube:entity:bike" } },
  },

  {
    id: "g_outriggers",
    chapter: "G",
    kind: "term",
    title: "Outriggers",
    cube: true,
    short: "A dimension referenced by another dimension rather than by a fact: Dim Customer points to Dim Date for the day the account was opened. InfoMapper derives it from the relationship; you do not mark it.",
    problem:
      "\"Customers by the month they joined\" needs a date attribute in Dim Customer. Copying year, month and quarter into the customer row repeats the calendar; pointing to the date dimension reuses it. But a dimension that hangs off another one is easy to miss: no fact uses it directly, and it looks unused.",
    callout: { label: "Rule of thumb.", text: "Use an outrigger when a dimension needs a whole other dimension (a date, a geography). For one or two labels, copy them in instead (a lookup)." },
    how: [
      "Give the dimension a key attribute for the other dimension (account_opened_date_key) and mark it `Foreign key`.",
      "Draw a relationship between the two dimensions: the other one on the \"one\" end, with a role (Account opened).",
      "Read the panels: the referenced dimension shows `Outrigger of` (each with «from the relationship») and the sentence «A dimension referenced by another dimension, not by a fact. It follows from the relationship.»; the referencing one shows `Outriggers`.",
      "Feed the key as any key, by a rule (⟦CONVERT(int, FORMAT(created_at, 'yyyyMMdd'))⟧).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Outriggers, Dim Customer and Dim Date, Dim Date selected." },
      { do: "Read `Outrigger of`.", see: "Dim Customer, «from the relationship»; the card's role reads «Dimension · Outrigger»." },
      { do: "Read `Used by`.", see: "Fact Rental as Start date and as End date, Fact Bike Repair as Reported, Repaired and Back in fleet, Fact Maintenance Visit as Visit date, Fact Rental Monthly as Month, Fact Station Availability as Snapshot date: Dim Date is both the facts' dimension and an outrigger." },
      { do: "Select Dim Customer.", see: "`Outriggers`: Dim Date." },
      { do: "Click Dim Customer.account_opened_date_key.", see: "`Comes from the logical model`: Customer.created_at, by a rule." },
    ],
    rules: [
      { when: "A relationship joins two dimensions", what: "Its \"one\" end is an outrigger of the other; one-to-one: the relationship's first end" },
      { when: "Many-to-many", what: "No outrigger (a bridge, not modelled yet)" },
      { when: "A dimension only an outrigger", what: "`Used by`: «No fact uses it directly; it is reached through {dimension}.»" },
      { when: "The card", what: "Its role reads «Dimension · Outrigger»; its title «Dimension, outrigger of {dimension}»" },
      { when: "The bus matrix", what: "Shows facts against dimensions only: the outrigger's relationship is no dot, and a dimension reached only as an outrigger shows «unused»" },
    ],
    notes: [
      { title: "Snowflaking every attribute.", text: "An outrigger per label makes every report a chain of joins; copy small labels in." },
      { title: "An outrigger without a role.", text: "Dim Date as \"opened on\" and as a fact's \"Start date\" are different meanings; name them." },
      { title: "Forgetting history.", text: "A Type 2 customer pointing to a date keeps the date of that version." },
    ],
    related: [
      { topic: "g_lookups", why: "copying a label in instead" },
      { topic: "roles", why: "one dimension, several meanings" },
      { topic: "g_busmatrix", why: "facts against dimensions" },
    ],
    open: { canvas: "outriggers", select: { t: "entity", key: "infocube:entity:date" } },
  },
  {
    id: "g_junk",
    chapter: "G",
    kind: "term",
    title: "Junk dimension",
    cube: true,
    short: "One small dimension that gathers a fact's flags and short codes, so the fact carries one key instead of many columns of yes and no.",
    problem:
      "A rental has a status, whether it ended where it began, and how long it was in bands. As columns of the fact they bloat every row; as three tiny dimensions they add three keys. A junk dimension holds every combination once, and reports still filter by each flag.",
    callout: { label: "Rule of thumb.", text: "Flags and short codes with a handful of values, describing the event and nothing else: a junk dimension. Anything with a meaning of its own (a bike, a station) is a real dimension." },
    how: [
      "Create a dimension with the flags as attributes and a surrogate key.",
      "Select it; under `Kind` choose `Junk`: «Low-cardinality flags and indicators gathered in one dimension instead of many small ones on the fact.»",
      "Feed each flag from the logical model; usually rules (a band from a number, yes or no from a comparison).",
      "Relate it to the fact and add the fact's key, as for any dimension.",
      "Usually `History` `0 · keep`: a combination never changes.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Junk dimension, Dim Rental Flags selected." },
      { do: "Read `Kind`.", see: "`Junk`, with its sentence." },
      { do: "Click status, round_trip and ride_length.", see: "status a direct copy of Rental.status; round_trip from start_station_id and end_station_id by ⟦start_station_id = end_station_id⟧; ride_length from duration_min by ⟦'short' under 15 minutes, 'medium' to 60, 'long' above⟧." },
      { do: "Read Model checks in the details panel with nothing selected.", see: "Two «input not covered», on purpose: the feeds of status and of Fact Rental.rental_flags_key read Rental.status, which went back to review with Alex's rule of 9 December. Approved, but covering nothing until Sam approves Rental.status again." },
      { do: "Select Fact Rental.", see: "`Dimensions`: Dim Rental Flags with rental_flags_key, beside the others." },
      { do: "Read the card's role.", see: "«Dimension · Junk»." },
    ],
    rules: [
      { when: "`Kind`", what: "`Standard` («A dimension of one business object or topic.») or `Junk`" },
      { when: "The card and the Cube tab", what: "The card's role reads «Dimension · Junk», its title «Junk dimension»; the Cube tab adds «junk» after its history" },
      { when: "Everything else", what: "As any dimension: history, unknown member, keys" },
    ],
    notes: [
      { title: "A junk dimension of real things.", text: "A station is not a flag; it needs its own dimension and history." },
      { title: "Free text in a junk dimension.", text: "Every distinct comment becomes a row: the dimension grows like the fact." },
      { title: "Flags left on the fact as well.", text: "One place for each flag." },
    ],
    related: [
      { topic: "fact", why: "the fact the flags describe" },
      { topic: "g_feeds", why: "feeding the flags by rules" },
      { topic: "unknown", why: "the row a missing key finds" },
    ],
    open: { canvas: "junk", select: { t: "entity", key: "infocube:entity:flags" } },
  },
  {
    id: "g_periodic",
    chapter: "G",
    kind: "term",
    title: "Periodic snapshot fact",
    cube: true,
    short: "A fact with one row per period and per thing measured, whether anything happened or not: how many bikes stood at each station every hour.",
    problem:
      "Rentals tell what happened; they cannot tell how full a station was at eight in the morning. Levels and balances are measured at points in time, and summed over time they mean nothing: 20 bikes at eight and 20 at nine are not 40 bikes. A periodic snapshot records the level, and its measures say they may not be summed across the period.",
    callout: { label: "Rule of thumb.", text: "Ask \"how much is there at the end of each period?\". The answer is a periodic snapshot, and its levels are semi-additive across the date." },
    how: [
      "Select the fact; `Fact type`: `Periodic`: «One row per period and its dimensions (e.g. a month-end balance), whether or not anything happened.»",
      "Write the `Grain` with the period: «One row per station and hour».",
      "Relate it to the date dimension (a role such as «Snapshot date») and to what is measured.",
      "Each level is a `Measure`, `Semi-additive`, `Not additive across` «Date».",
      "Read `Hints`: an additive measure in a periodic snapshot gets «{measure} is additive. In a periodic snapshot, balances and levels are usually semi-additive across the date.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Periodic snapshot, Station Status, Fact Station Availability, Dim Station and Dim Date; the fact selected." },
      { do: "Read `Fact type` and `Grain`.", see: "`Periodic`, «One row per station and hour, as the dock feed reported it»." },
      { do: "Click bikes_docked.", see: "`Semi-additive`, `Not additive across` «Date»: summed over stations it is the bikes in the city at that hour; summed over hours it is nothing." },
      { do: "Click hour_of_day.", see: "Not a measure: «Not a measure: a degenerate dimension or a descriptive value of the fact.»" },
      { do: "Read `Hints`.", see: "«Nothing to check: grain, keys and measures look complete.»" },
      { do: "Select Station Status.", see: "The logical entity under it, `Context`, fed from STATION_STATUS: the star reads the model, not the feed." },
    ],
    rules: [
      { when: "`Periodic` with an additive measure", what: "The hint above, per measure" },
      { when: "The card", what: "Its role reads «Fact · Snapshot»; the title «Periodic snapshot fact»" },
      { when: "A document is made", what: "The dimensional model section prints the type and the grain" },
    ],
    notes: [
      { title: "Additive levels.", text: "Summing bikes_docked over a month gives \"bike-hours\" nobody asked for." },
      { title: "A snapshot only when something changed.", text: "That is a transaction fact of changes; the snapshot has a row every period." },
      { title: "The period missing from the grain.", text: "«One row per station» hides that there is one per hour." },
    ],
    related: [
      { topic: "fact", why: "the fact types" },
      { topic: "measures", why: "semi-additive measures" },
      { topic: "g_accumulating", why: "the other snapshot" },
      { topic: "c_context", why: "the entity under it" },
    ],
    open: { canvas: "periodic", select: { t: "entity", key: "infocube:entity:avail" } },
  },
  {
    id: "g_accumulating",
    chapter: "G",
    kind: "term",
    title: "Accumulating snapshot fact",
    cube: true,
    short: "A fact with one row per run of a process, updated as it passes its milestones: a bike repair, from reported to repaired to back in the fleet.",
    problem:
      "\"How long are bikes out of service?\" needs the start and the end of each repair on one row. As transaction rows (one per event) the dates sit on different rows and every report has to pair them again. An accumulating snapshot keeps the process on one row, with a date per milestone and the durations between them.",
    callout: { label: "Rule of thumb.", text: "A process with a known start, known milestones and an end: one row per run, one date role per milestone, rows updated as they move." },
    how: [
      "`Fact type`: `Accumulating`: «One row per process instance (e.g. an order), updated as it passes its milestones; usually several dates.»",
      "Relate the date dimension once per milestone, each with its role (Reported, Repaired, Back in fleet).",
      "Add the durations as measures, fed by rules (⟦DATEDIFF(day, reported_on, repaired_on)⟧).",
      "Decide what an open run's empty dates point to: the date dimension's unknown member.",
      "Read `Hints`: with fewer than two roles of one dimension, «An accumulating snapshot usually carries several dates of its process: a date dimension in several roles.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Accumulating snapshot, Bike Repair, Fact Bike Repair, Dim Bike and Dim Date; the fact selected." },
      { do: "Read `Fact type` and `Grain`.", see: "`Accumulating`, «One row per repair, updated as the bike is repaired and back in the fleet»." },
      { do: "Read `Dimensions`.", see: "Dim Bike, and Dim Date three times: Reported, Repaired, Back in fleet." },
      { do: "Click days_to_repair.", see: "`Additive`, fed by a rule over Bike Repair's dates: ⟦DATEDIFF(day, reported_on, repaired_on)⟧." },
      { do: "Click the line into repaired_date_key.", see: "⟦CONVERT(int, FORMAT(repaired_on, 'yyyyMMdd')); -1 while the repair is open⟧: until the bike is repaired, the row points to Dim Date's unknown member, date_label «Not yet» (Unknown member)." },
    ],
    rules: [
      { when: "`Accumulating` with fewer than two roles of one dimension", what: "The hint above" },
      { when: "The card", what: "«Fact · Accumulating»; the title «Accumulating snapshot fact»" },
      { when: "The bus matrix", what: "Dim Date with three dots in the fact's row" },
    ],
    notes: [
      { title: "A transaction fact per milestone.", text: "Three tables and a self-join in every report." },
      { title: "No row for \"not yet\".", text: "An open repair's empty date finds no date row and drops out of every count." },
      { title: "Treating it as write-once.", text: "Its rows change; a load that only inserts duplicates each repair." },
    ],
    related: [
      { topic: "fact", why: "the fact types" },
      { topic: "roles", why: "one date dimension, three roles" },
      { topic: "unknown", why: "the row for \"not yet\"" },
      { topic: "g_periodic", why: "the other snapshot" },
    ],
    open: { canvas: "accumulating", select: { t: "entity", key: "infocube:entity:repair" } },
  },
  {
    id: "g_factless",
    chapter: "G",
    kind: "term",
    title: "Factless fact",
    cube: true,
    short: "A fact with no measures: each row records that something happened. Its measure is counting rows.",
    problem:
      "The service team visits stations: \"Which stations were not visited last month?\" There is no amount to store, so the visits do not look like a fact, and they end up in a spreadsheet. A factless fact puts them in the star, with the same station and date dimensions as everything else.",
    callout: { label: "Rule of thumb.", text: "If the question is \"how many times\" or \"which ones did not\", the fact may need no measure at all." },
    how: [
      "Select the fact and turn on `Factless fact`: «It records that something happened, or could happen, with no amounts: counting its rows is its measure.»",
      "Write the grain («One row per visit of the service team to a station»).",
      "Relate its dimensions; keep descriptive values (a visit's number, its type) as attributes, not measures.",
      "`Measures` then reads «None: a factless fact. Count its rows.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Factless fact, Maintenance Visit, Fact Maintenance Visit, Dim Station and Dim Date; the fact selected." },
      { do: "Read `Factless fact`.", see: "On, with its sentence." },
      { do: "Read `Measures`.", see: "«None: a factless fact. Count its rows.»" },
      { do: "Click visit_type.", see: "Not a measure: a degenerate dimension." },
      { do: "Read the card's role.", see: "«Fact · Factless»." },
    ],
    rules: [
      { when: "`Factless fact` on with measures", what: "A hint: «It is marked factless but has measures: {measures}. Turn off one or the other.»" },
      { when: "A fact without measures, not factless", what: "`Measures` says «None yet. Open a numeric attribute and turn on Measure.»" },
      { when: "The card", what: "«Fact · Factless»; the title «Transaction fact, factless»" },
    ],
    notes: [
      { title: "A column \"count = 1\" as a measure.", text: "It adds nothing a row count does not give." },
      { title: "Factless by accident.", text: "A fact without measures and without the switch looks unfinished; say it is deliberate." },
      { title: "Missing the \"did not happen\" question.", text: "Stations not visited are the dimension's rows without a fact row: keep the station dimension complete." },
    ],
    related: [
      { topic: "fact", why: "the fact types" },
      { topic: "measures", why: "what a measure is" },
    ],
    open: { canvas: "factless", select: { t: "entity", key: "infocube:entity:mvisit" } },
  },
  {
    id: "g_aggregate",
    chapter: "G",
    kind: "term",
    title: "Aggregate fact",
    cube: true,
    short: "A fact that summarises another at a coarser grain: Fact Rental Monthly holds rentals and revenue per start station and month, built from Fact Rental.",
    problem:
      "The city's monthly figures read millions of rentals every time. An aggregate stores them once per station and month. But an aggregate must stay a summary of its base: with a dimension the base does not have, or a different rule, it starts to disagree with it, and two reports show two revenues.",
    callout: { label: "Rule of thumb.", text: "An aggregate has its base's dimensions or fewer, and the same measures summed. Anything new belongs in the base first." },
    how: [
      "Select the fact; `Aggregate of`: choose its base (`Not an aggregate` by default).",
      "The sentence says: «It summarises {base} at a coarser grain: its dimensions should be {base}'s or fewer.»",
      "The base lists it under `Aggregated by`, with its grain.",
      "Feed its measures with rules that sum the base's, and calculate ratios after (A calculated measure).",
      "Read `Hints`: a dimension the base does not have gets «{dimension} is not a dimension of {base}, its base. An aggregate has the base's dimensions or fewer.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Topic: Aggregate fact, Dim Station, Fact Rental, Dim Date and Fact Rental Monthly; Fact Rental Monthly selected." },
      { do: "Read `Aggregate of`.", see: "Fact Rental, and the sentence." },
      { do: "Read `Grain` and `Dimensions`.", see: "«One row per start station and month»; Dim Station as Start station, Dim Date as Month: two of Fact Rental's dimensions." },
      { do: "Click revenue.", see: "A rule over Rental: ⟦Sum of price over the month's rentals that started at the station⟧." },
      { do: "Select Fact Rental.", see: "`Aggregated by`: Fact Rental Monthly, «One row per start station and month»." },
    ],
    rules: [
      { when: "The fact itself is chosen", what: "Refused: «A fact is not an aggregate of itself.»" },
      { when: "Something else than a fact", what: "Refused: «Choose a fact as the base.»" },
      { when: "A cycle", what: "Refused: «{base} is an aggregate of {fact}, so {fact} cannot be an aggregate of it.»" },
      { when: "A dimension the base lacks", what: "The hint above" },
      { when: "The base is deleted", what: "The link is cleared with it" },
      { when: "The card", what: "«Fact · Aggregate»; the title «…, aggregate of {base}»" },
    ],
    notes: [
      { title: "A new dimension in the aggregate.", text: "Weather by month in the aggregate but not in Fact Rental: the two disagree." },
      { title: "Averages stored in the aggregate.", text: "Store sums and counts; calculate the average (A calculated measure)." },
      { title: "Mixing grains in one fact", text: "instead of an aggregate: monthly rows next to single rentals double every sum." },
    ],
    related: [
      { topic: "g_calcmeasure", why: "the average from its sums" },
      { topic: "fact", why: "the grain" },
      { topic: "g_busmatrix", why: "facts against dimensions" },
      { topic: "c_informative", why: "the logical report that needs the same figures" },
    ],
    open: { canvas: "aggregate", select: { t: "entity", key: "infocube:entity:monthly" } },
  },
  {
    id: "g_busmatrix",
    chapter: "G",
    kind: "guide",
    title: "The bus matrix",
    cube: true,
    short: "A table of facts against dimensions: which dimension each fact uses, in which roles, and which dimensions are shared. The plan of a data warehouse on one screen.",
    problem:
      "Reports compare across processes: rentals and repairs per bike, availability and visits per station. That only works when the facts share the same dimensions, meaning the same thing. Seen fact by fact, a missing or a duplicated dimension goes unnoticed; seen in a matrix, it shows as an empty cell or a second Dim Station.",
    callout: { label: "Rule of thumb.", text: "Read it by column: a dimension with several dots is conformed and must mean the same everywhere." },
    how: [
      "In the object browser's `Cube` tab, `Bus matrix` («Facts × dimensions») opens it on the whole screen.",
      "Rows: facts with their grain («no grain» in orange). Columns: dimensions with their history and how many facts use them («conformed» or «unused»).",
      "A dot per relationship: «● the fact carries the dimension's key · ○ related, key missing». Its tooltip: «{fact} uses {dimension} as {role}: {key}».",
      "Click a name or a dot to open it. `← Back` returns to the canvas. Without facts or dimensions: «No facts or dimensions yet.»",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The Bus matrix of the example on the whole screen, over the canvas Topic: Fact and grain." },
      { do: "Read the rows.", see: "Five facts, each with its grain: Fact Rental, Fact Rental Monthly, Fact Bike Repair, Fact Maintenance Visit, Fact Station Availability." },
      { do: "Read Dim Date's column.", see: "A dot in every row; three in Fact Bike Repair's (Reported, Repaired, Back in fleet), two in Fact Rental's: «5 facts», conformed." },
      { do: "Read Dim Station's column.", see: "Fact Rental (two), Fact Rental Monthly, Fact Maintenance Visit, Fact Station Availability: «4 facts», conformed. The stations mean the same in all four." },
      { do: "Read Dim Bike's column.", see: "Fact Rental and Fact Bike Repair: «2 facts», conformed. Rentals and repairs per bike can be compared." },
      { do: "Read Dim Rental Flags' column.", see: "Fact Rental only: a junk dimension belongs to its fact." },
      { do: "Hover a dot in Fact Bike Repair's row, Dim Date's column.", see: "«Fact Bike Repair uses Dim Date as Repaired: repaired_date_key»." },
      { do: "Press `← Back`.", see: "The canvas Topic: Fact and grain." },
    ],
    notes: [
      { title: "Built when it opens.", text: "From the relationships and InfoCube's rows at that moment; nothing is stored. Open it again after a change." },
      { title: "A dot without a key.", text: "○ means the relationship is drawn but no attribute carries it; the warehouse cannot join." },
      { title: "Two dimensions for one thing.", text: "Dim Station and Dim Dock in different facts cannot be compared; conform them." },
      { title: "Reading it only by row.", text: "The value is in the columns: what is shared." },
    ],
    related: [
      { topic: "roles", why: "two dots in one cell" },
      { topic: "g_outriggers", why: "dimensions the matrix does not show as dots" },
      { topic: "m_infocube", why: "the module behind it" },
      { topic: "fact", why: "the grain in each row" },
    ],
    open: { canvas: "fact", dialog: "bus-matrix" },
  },
  // ---- the five other module topics (InfoCube's opens chapter G, slice 53, D-G1) ----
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
      { do: "Open the example on this topic.", see: "The example's `Documentation` tab with three shared documents." },
      { do: "Open Data dictionary for the business.", see: "Eight sections: Text, Model overview, Conventions and notation, Diagrams, Data dictionary, Requirements and coverage, Data quality rules, Classification register. The example is read-only, so every option is greyed." },
      { do: "Read Model state.", see: "The baseline Stage 1 sign-off: the document shows the model as it was signed off." },
      { do: "Look at the pages.", see: "The cover says «Baseline \"Stage 1 sign-off\" of 2026-12-08 13:00»; the dictionary lists each entity with its attributes, types, personal data and definitions, in business words." },
    ],
    rules: [
      { when: "The document reads the live model", what: "Its pages carry «DRAFT · live model» while its «“Draft” mark» is on" },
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
      { topic: "h_documents", why: "documents in full" },
    ],
    open: { home: "docs" },
  },
  // ---- H. InfoDocumenter (slice 57, Help 4c): the module's guides (D-V1), in the chapter's order; H7 after chapter I's ----
  {
    id: "h_documents",
    chapter: "H",
    kind: "guide",
    title: "Documents and presets",
    short: "A document is a recipe over the model: which sections, which part of the model, which style. A preset starts it for a kind of reader.",
    problem:
      "The business, the ETL developers and the client need different things from the same model. One document for all is too technical for some and too thin for others; three hand-made ones drift apart. Three recipes over one model never do.",
    callout: { label: "Rule of thumb.", text: "One document per audience, shared with the workspace; private ones for drafts." },
    how: [
      "In the `Documentation` tab, `New document`: «Start from a preset; everything can be changed afterwards. A new document is private until you share it.» Pick Data dictionary for the business, Source-to-target specification for ETL, Sign-off package for the client or Blank document; the document takes the preset's name, which you change in the editor's bar (for those who edit the model; the example's readers see the result only).",
      "In the editor's `Options`, `Document` («Model state, scope, style, cover»): `Model state`, then `Scope` (`Projects`, `Concepts`, `Model levels`, `Mappings included`), `Style` and `Cover` (for those who edit the model; the example's readers see the result only).",
      "`Sharing`: `Private` or `Shared with the workspace`. A private document only its author changes (for those who edit the model; the example's readers see the result only).",
      "`Duplicate as my document` makes your own copy of a shared one (for those who edit the model; the example's readers see the result only).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The `Documentation` tab: three shared documents." },
      { do: "Read the list.", see: "Data dictionary for the business, Sign-off package for the client, Source-to-target specification for ETL, each with its reader, its model state, its sections, its language and paper, and «by Alex Modeller»; the sign-off package is in Polski." },
      { do: "Open Source-to-target specification for ETL.", see: "`Model state` «Live model (changes as people work)»; under `Scope`, `Mappings included` `All`: «All mappings; drafts are marked.»" },
      { do: "Read the pages at «Source-to-target mapping».", see: "STATION_STATUS.LAT and LON into Station.geo_point, «Draft», with their type check." },
    ],
    notes: [
      { title: "Built each time.", text: "A document is built again from the model state it names whenever it is opened." },
      { title: "Who changes it.", text: "Only its author changes a private document, and only its author makes a shared one private; «Only modelers, admins and owners share documents.»" },
      { title: "Archived or off.", text: "In an archived workspace documents are read-only; with InfoDocumenter off the tab is hidden and the documents are kept." },
      { title: "More than 50 canvases.", text: "New document adds one figure per canvas in its scope, and a Diagrams section holds at most 50. In a workspace with more than 50 canvases, choose the projects under Scope first." },
      { title: "Editing the document to fix a definition.", text: "Fix it in the model; every document has it then." },
      { title: "`All` mappings for the business.", text: "Drafts are proposals; give the business approved ones." },
    ],
    related: [
      { topic: "m_infodoc", why: "the module" },
      { topic: "h_sections", why: "what a document is made of" },
      { topic: "h_baseline_docs", why: "a document as it was signed" },
    ],
    open: { home: "docs" },
  },
  {
    id: "h_sections",
    chapter: "H",
    kind: "guide",
    title: "Sections",
    short: "A document is a list of sections: each one a part of the model presented one way, with its own options.",
    problem:
      "A dictionary, a mapping table and a list of open requirements answer different questions. Sections let one document hold exactly those its reader needs, in the order they read them.",
    callout: { label: "Rule of thumb.", text: "Start from a preset, then remove sections rather than add them." },
    how: [
      "`Sections` on the left: `+ Add section`, `Move up` and `Move down`, the switch to leave one out, `Remove` (for those who edit the model; the example's readers see the result only).",
      "A double-click on a section shows its options on the right and focuses the first.",
      "Each section's `Heading` («Empty: the default heading in the document's language.») and `Start on a new page`.",
      "Its own options: the data dictionary's columns and layout, the source-to-target's `Grouping` (`By target entity` or `By source system`), Model readiness's checks, where long texts go.",
      "A hint under an option says when it is ticked but nothing in the document uses it.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The specification's editor, with Source-to-target mapping selected." },
      { do: "Read its options.", see: "`Grouping` `By target entity`; the `Columns` Target, Target type, System, Source column, Source type, Rule, Status, Type check." },
      { do: "Read `Sections`.", see: "Conventions and notation, Diagrams, Source-to-target mapping, Source tables, Dimensional model (InfoCube's), Data quality rules." },
      { do: "Read the preview.", see: "Each section starts on a new page." },
    ],
    notes: [
      { title: "Up to 50.", text: "«A document holds at most 50 sections.»" },
      { title: "A section's module is off.", text: "The section is kept, skipped and named in a note: «Skipped while {module} is off: {section}.»" },
      { title: "The Compact template.", text: "«The Compact template runs sections on.»" },
      { title: "Turning sections off instead of removing them.", text: "A switched-off section still sits in the recipe; fine for \"maybe later\"." },
      { title: "One huge dictionary.", text: "Use `Scope` → `Concepts` to split by concept." },
    ],
    related: [
      { topic: "h_documents", why: "the recipe the sections are in" },
      { topic: "h_figures", why: "the sections that draw canvases" },
      { topic: "a_show", why: "what Model readiness checks" },
    ],
    open: { document: "infodoc:document:s2t", view: "editor", section: { type: "s2t", name: "Source-to-target mapping" } },
  },
  {
    id: "h_figures",
    chapter: "H",
    kind: "guide",
    title: "Figures",
    short: "A figure is a canvas, or one frame of it, drawn into the document by the canvas's own rules, whole or in parts.",
    problem:
      "A screenshot of a canvas is out of date the day after and unreadable on A4. A figure is drawn from the model when the document is made, at a size that keeps attribute names readable.",
    callout: { label: "Rule of thumb.", text: "Lay out the canvas with the page outline on (chapter F), then add it as a figure." },
    how: [
      "In Diagrams (or Model overview), `Add figure`: «Canvas or frame to add» (for those who edit the model; the example's readers see the result only).",
      "`View`: «As on the canvas» or «Adjusted», with its `Rows` («Rows as on canvas», «Keys only», «All rows», «Headers only»), the lines `Relationships`, `Mappings`, `Source FKs` and `Dimensional`, and «Status marks».",
      "`Size`: «Whole, as large as fits», «Whole, upright», «Page width, in parts», «100 %, in parts», «75 %, in parts» or «50 %, in parts».",
      "`Orientation`: «As the document», «Portrait» or «Landscape, turned».",
      "A `Caption`; the document's `Style` sets «Smallest attribute names in diagrams» and the «List of figures».",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The specification's editor, with Diagrams selected." },
      { do: "Read the figure.", see: "Topic: Statuses, «Adjusted», «All rows», `Relationships` and `Mappings`, «Status marks», `Orientation` «Landscape, turned»; the line under it: «1 figure · names 5.5 pt · turned on the page · smaller than 6 pt: try one figure per frame, A3 paper, or the page outline on the canvas»: its names come out under the document's 6 pt." },
      { do: "Read the page.", see: "The figure turned on its page, mapping lines with their status." },
      { do: "Go back to `Documentation`, open Data dictionary for the business and select Diagrams.", see: "Overview: logical model with «Keys only» and no mapping lines: the business's view; its `Size` «75 %, in parts», its line «1 figure in 2 parts · names 7 pt (whole on one page: 4.3 pt) · upright»: the names made readable." },
    ],
    notes: [
      { title: "Names too small.", text: "When a figure's names come out smaller than the smallest size, the editor's line under it ends «smaller than {n} pt: try one figure per frame, A3 paper, or the page outline on the canvas»; the document is not changed." },
      { title: "Larger names.", text: "A `Size` «100 %, in parts» or «75 %, in parts» cuts the figure into parts with larger names; A3 paper or a document in landscape gives them more room. On a canvas too wide for the page «Page width, in parts», «Whole, upright» and fewer `Rows` leave them as they are." },
      { title: "A deleted canvas or frame.", text: "«(canvas no longer exists)» or «(frame no longer exists)» stands in its place." },
      { title: "From a baseline.", text: "The canvases as they were; «{c}: label canvases are not drawn from a baseline.»" },
      { title: "Notes.", text: "Never drawn." },
      { title: "A whole overview canvas on one A4.", text: "Use «Page width, in parts», or frames." },
      { title: "More than 50 canvases.", text: "New document adds one figure per canvas in its scope and a Diagrams section holds at most 50, so in a workspace with more than 50 canvases choose the projects under Scope first." },
      { title: "Mapping lines for the business.", text: "They read as wiring; keys only." },
    ],
    related: [
      { topic: "f_outline", why: "a canvas laid out for the page" },
      { topic: "f_frames", why: "a frame as a figure" },
      { topic: "h_sections", why: "the sections that hold figures" },
    ],
    open: { document: "infodoc:document:s2t", view: "editor", section: { type: "diagrams", name: "Diagrams" } },
  },
  {
    id: "h_language",
    chapter: "H",
    kind: "guide",
    title: "The document's language",
    short: "A document is printed in English, Polish or German: headings, column labels and fixed texts. The model's own words stay as written.",
    problem:
      "A Swiss client reads German, a Polish team Polish, the model is in English. The document's frame can speak the reader's language without translating the model.",
    callout: { label: "Rule of thumb.", text: "The workspace's documentation language for working documents; the client's for sign-offs." },
    how: [
      "`Options` → `Style` → «Language of the document»: `English`, `Polski` or `Deutsch`; «Headings and labels only. Names and definitions come from the model as written.» (for those who edit the model; the example's readers see the result only)",
      "New documents take the workspace's documentation language, chosen when it was created.",
      "Section headings left empty follow the language; a typed heading stays as typed.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The sign-off package's pages, in Polish." },
      { do: "Read the headings.", see: "«Spis treści», «Wprowadzenie», «Słownik danych», «Zmiany od “Stage 1 sign-off”»." },
      { do: "Read Customer in «Słownik danych».", see: "Customer, «A person with an account in the booking app.»: the model's words as written; the introduction's text too." },
      { do: "Go back to `Documentation` and open Data dictionary for the business.", see: "The same model in English." },
    ],
    notes: [
      { title: "As written.", text: "Model names, definitions, rules and notes are printed as the model holds them." },
      { title: "In the document's language.", text: "Headings, labels, statuses and the cover's field names." },
      { title: "A heading typed by hand.", text: "Kept as typed." },
      { title: "Expecting definitions translated.", text: "Write the definition in the reader's language, or keep two workspaces' conventions." },
    ],
    related: [
      { topic: "h_documents", why: "where the style is set" },
      { topic: "h_print", why: "the pages in that language" },
      { topic: "c_conventions", why: "the workspace's documentation language" },
    ],
    open: { document: "infodoc:document:signoff", view: "pages" },
  },
  {
    id: "h_print",
    chapter: "H",
    kind: "guide",
    title: "Print and PDF",
    short: "Print / PDF prints the document's A4 or A3 pages with the browser; save them as PDF there.",
    problem:
      "Most hand-overs end as a PDF attached to an e-mail or a ticket. It must look the same for everyone and say which state of the model it shows.",
    callout: { label: "Rule of thumb.", text: "A PDF someone signs comes from a baseline." },
    how: [
      "In the editor, `Preview pages`: `Auto`, `Exact pages` («Real pages after every change.») or `Quick preview` («One sheet per page break, at once.»); after a slow layout «Pages out of date: …» and `Update pages`.",
      "`Print / PDF` lays out the real pages and opens the browser's print; choose «Save as PDF» there. A document's own pages have `Print`.",
      "The style's «“Draft” mark» prints «DRAFT · live model» or «DRAFT · baseline {name}» at the top of every page but the title page; the ETL and sign-off presets and every document from a baseline start without it.",
      "The cover, the contents with page numbers, the running header and the footer come from `Style`.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The specification's pages." },
      { do: "Read the watermark.", see: "«DRAFT · live model»: it reads the live model, and its «“Draft” mark» is ticked." },
      { do: "Press `Print`.", see: "The browser's print dialog with the pages." },
      { do: "Go back to `Documentation` and open Data dictionary for the business.", see: "Its cover: «Baseline “Stage 1 sign-off” of 2026-12-08 13:00»." },
    ],
    notes: [
      { title: "Paper and orientation.", text: "From the document's style." },
      { title: "The pages.", text: "Laid out by Paged.js in the browser; `Print / PDF` lays out the real pages first, from any preview mode." },
      { title: "Printing the live model as the agreed version.", text: "Print from a baseline." },
    ],
    related: [
      { topic: "h_baseline_docs", why: "a PDF as it was signed" },
      { topic: "h_markdown", why: "the same document as text" },
      { topic: "f_outline", why: "figures that fit the page" },
    ],
    open: { document: "infodoc:document:s2t", view: "pages" },
  },
  {
    id: "h_markdown",
    chapter: "H",
    kind: "guide",
    title: "Markdown export",
    short: "Markdown gives the whole document as one Markdown file, with figures as Mermaid diagrams, to paste or download.",
    problem:
      "A wiki, a pull request or a ticket wants text, not a PDF. The same document as Markdown goes there and stays readable as text.",
    callout: { label: "Rule of thumb.", text: "PDF for people who sign; Markdown for tools people edit in." },
    how: [
      "In the editor, `Markdown`: «Preparing Markdown…», then the text.",
      "`Copy` («Markdown copied.») or `Download .md`.",
      "Figures become Mermaid `erDiagram` blocks; a document from a baseline names it in the front matter.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The dictionary's editor." },
      { do: "Press `Markdown`.", see: "«Preparing Markdown…», then the text; its front matter says ⟦source: \"baseline\"⟧ and ⟦baseline: \"Stage 1 sign-off\"⟧." },
      { do: "Scroll to Diagrams.", see: "One Mermaid block for its one figure, Overview: logical model." },
      { do: "Press `Copy`.", see: "«Markdown copied.»" },
    ],
    notes: [
      { title: "Built at the click.", text: "From the editor's state." },
      { title: "Figures.", text: "Mermaid `erDiagram`, read by Mermaid 9.4.3, 10.9.5 and 12.3.0." },
      { title: "The PDF.", text: "Unchanged." },
      { title: "Expecting GitHub's or Azure DevOps' own layout.", text: "The file is plain Markdown for any tool." },
    ],
    related: [
      { topic: "h_print", why: "the same document as pages" },
      { topic: "h_figures", why: "what becomes a Mermaid block" },
    ],
    open: { document: "infodoc:document:dictionary", view: "editor" },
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
      { do: "Open the example on this topic.", see: "The `Baselines (2)` tab, newest first: Hand-over to developers, «Handed to the build team.», and Stage 1 sign-off, «Signed off with the operations team on 8 December 2026.», both by Alex Modeller." },
      { do: "Compare Stage 1 sign-off with Now.", see: "Nine changes since the sign-off. Alex's two in the model: Added, the attribute Customer.phone and the mapping CUSTOMER.PHONE → Customer.phone; Changed, the mapping into Rental.status: «status: Approved → In review, source columns: RENTAL.STATUS_CD → RENTAL.STATUS_CD, CODE.CATEGORY, CODE.CODE, CODE.LABEL, rule (changed)». And what the re-imports of 9 December brought: the mapping BIKE.SERIAL_NO → Bike.serial_number back In review, the new column STATION.CAPACITY, STATION_NAME renamed STATION_NM, CREATED_BY and PURCHASED missing from the source, and SERIAL_NO's new type." },
      { do: "Filter by \"status\".", see: "Only Rental.status's change: after the sign-off Alex added CODE's columns as inputs and rewrote the rule, so it went back to review." },
      { do: "Look at Data dictionary for the business.", see: "It was made from this baseline, so it shows none of these changes." },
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
      { topic: "d_statuses", why: "what In review after a sign-off means" },
      { topic: "i_create", why: "making one, step by step" },
      { topic: "i_compare", why: "what changed since a baseline" },
    ],
    open: { home: "baselines" },
  },
  // ---- I. Baselines (slice 55, Help 4a): the module's guides ----
  {
    id: "i_create",
    chapter: "I",
    kind: "guide",
    title: "Creating a baseline",
    short: "A baseline freezes the whole model with a name and a note at one moment, for a sign-off, a hand-over or a release.",
    problem:
      "\"What did we sign on 8 December?\" is a question a model that keeps changing cannot answer without a frozen copy. A baseline is that copy, kept inside the workspace: it can be compared with today and documented as it was.",
    callout: { label: "Rule of thumb.", text: "Make a baseline whenever someone signs or receives the model." },
    how: [
      "On the workspace home, the `Baselines (n)` tab: «A baseline freezes the model (entities, attributes, sources, mappings, relationships, requirements) with a name, e.g. for a sign-off. Compare it with today, or produce documentation exactly as it was.»",
      "`New baseline`: a name («Name, e.g. Stage 2 sign-off») and an optional note. Owners, Admins and Modelers.",
      "The list, newest first: the name; «{time} by {person} · {note} · {e} entities, {m} mappings, {r} requirements».",
      "`Rename` changes only the name and the note: «Only the name and the note change. What the baseline holds stays as it was taken on {time}.»",
      "`Delete baseline` (Owners and Admins): «It cannot be brought back here.» Its documents stay and say the baseline is gone.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The workspace home's `Baselines (2)` tab." },
      { do: "Read the rows.", see: "Hand-over to developers, 9 December, «Handed to the build team.»; Stage 1 sign-off, 8 December, «Signed off with the operations team on 8 December 2026.», both by Alex Modeller, each with its counts." },
      { do: "Read the counts.", see: "Stage 1: 10 entities, 59 mappings, 8 requirements; the hand-over: 60 mappings, with CUSTOMER.PHONE → Customer.phone. The row counts entities, mappings and requirements, not attributes." },
      { do: "Look for New baseline.", see: "Not there: a reader of the example cannot make one." },
    ],
    notes: [
      { title: "What a baseline holds.", text: "The model, sources, classifications, stereotypes, mappings, requirements and their links, projects, canvases and frames, every module's model, and the settings Data Vault 2.0 mode, four-eyes, naming conventions and InfoCube. Not: labels, notes, imports and changes to resolve, change events, people and access." },
      { title: "Outside undo.", text: "Baselines are not undone; their creation, rename and delete are in the change log." },
      { title: "Names.", text: "«Give the baseline a name.»; «A baseline named {name} already exists in this workspace.»" },
    ],
    related: [
      { topic: "i_compare", why: "what changed since" },
      { topic: "m_baselines", why: "the module" },
      { topic: "h_baseline_docs", why: "a document as it was signed" },
    ],
    open: { home: "baselines" },
  },
  {
    id: "i_compare",
    chapter: "I",
    kind: "guide",
    title: "Compare with now",
    short: "Compare lists every change between a baseline and today, or between two baselines: added, changed and removed, each with its kind, its item and what changed.",
    problem:
      "After a sign-off the questions are always the same: what is new, what was changed, what was taken away? Reading two models side by side does not answer them. Compare does, field by field, and a document can carry the answer.",
    callout: { label: "Rule of thumb.", text: "Compare before every meeting with the people who signed." },
    how: [
      "On the `Baselines` tab, `Compare…` on a baseline.",
      "`Compared with`: «Now (the live model)» by default, or another baseline; the older is always the start.",
      "Narrow it with `Filter` (a name) and `Kind` (entity, attribute, mapping, relationship, requirement, source table, source column).",
      "Read each change: «old → new» for a short value, «(changed)» for a long text.",
      "With InfoDocumenter: `Make a document` («Changes since …»), not for a reader.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The Compare dialog of Stage 1 sign-off, compared with Now, over the Baselines tab." },
      { do: "Read the changes.", see: "Nine changes from Stage 1 sign-off to now: Alex's phone, his rule on Rental.status, FLEET's and BOOKING's re-imports." },
      { do: "Choose `Kind` `Mapping`.", see: "Only the mappings' changes: «…; 3 shown by the filter.»: CUSTOMER.PHONE added, BIKE.SERIAL_NO's and Rental.status's changed." },
      { do: "Set `Kind` back to `All kinds`, then choose `Compared with` Hand-over to developers.", see: "«9 changes from “Stage 1 sign-off” ({time}) to “Hand-over to developers” ({time}).»: the same nine, since everything happened before the hand-over." },
      { do: "Close it and press `Compare…` on Hand-over to developers.", see: "No changes: «No changes from “Hand-over to developers” ({time}) to now.»" },
    ],
    notes: [
      { title: "Right after it is taken.", text: "A baseline compared with Now shows no changes." },
      { title: "Not compared.", text: "InfoCube's own rows, calculation inputs, requirement links, the classification and stereotype lists themselves." },
      { title: "On the server.", text: "The comparison runs on the server; the baselines' contents never go to the browser." },
    ],
    related: [
      { topic: "i_create", why: "the baselines compared" },
      { topic: "d_sentback", why: "a change Compare lists" },
      { topic: "b_changes", why: "the re-imports' changes" },
      { topic: "h_baseline_docs", why: "a document of the changes" },
    ],
    open: { home: "baselines", compare: "baseline:stage-1" },
  },
  // slice 57 (Help 4c, D-V4, D-T4): chapter H's seventh, listed in chapter I too, after Compare with now
  {
    id: "h_baseline_docs",
    chapter: "H",
    also: "I",
    kind: "guide",
    title: "Documents from a baseline and changes since it",
    short: "A document can read a baseline instead of the live model, and its section Changes since a baseline lists what changed between two states.",
    problem:
      "The client signs a document; months later they ask what has changed since. A document from a baseline stays as it was signed, and the next one lists the differences without anyone comparing by hand.",
    callout: { label: "Rule of thumb.", text: "Every sign-off: a baseline, then a document from it with its changes since the last one." },
    how: [
      "`Options` → `Document` → `Model state`: the live model, or a baseline (for those who edit the model; the example's readers see the result only).",
      "Add the section «Changes since a baseline»; `Compared with` is the previous baseline by default (for those who edit the model; the example's readers see the result only).",
      "Or from the `Baselines` tab: `New document from it`, or `Make a document` from a comparison (for those who edit the model; the example's readers see the result only).",
      "The cover names the baseline; label canvases are not drawn from it.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The sign-off package's editor, made from Hand-over to developers, with Changes since a baseline selected." },
      { do: "Scroll the preview up to the cover.", see: "«Stan modelu: Baseline „Hand-over to developers” z dnia 2026-12-09 13:00»." },
      { do: "Scroll back to «Zmiany od “Stage 1 sign-off”».", see: "«Dodane (3)» and «Zmienione (6)»: the nine changes, the older state first; its `Compared with` reads «Previous baseline: Stage 1 sign-off (2026-12-08 13:00)»." },
      { do: "Open the `Baselines` tab.", see: "Hand-over to developers and Stage 1 sign-off; `New document from it` is for those who edit the model, the example's readers see the result only." },
    ],
    notes: [
      { title: "Built from the baseline.", text: "From its content alone, with today's workspace name and people." },
      { title: "`Compared with`.", text: "The previous baseline by default; the older state first; the document's scope on either side." },
      { title: "Nothing to compare.", text: "«Nothing to compare with yet.»; a compared baseline gone: «The baseline this section compared with no longer exists.»" },
      { title: "The baseline deleted.", text: "«This document points to a baseline that no longer exists.»" },
      { title: "A sign-off document from the live model.", text: "It changes as people work." },
      { title: "Comparing with Now in a signed document.", text: "Compare two baselines; Now moves." },
    ],
    related: [
      { topic: "m_baselines", why: "the module" },
      { topic: "i_compare", why: "the same changes in a dialog" },
      { topic: "i_create", why: "the baseline a document reads" },
      { topic: "h_print", why: "the signed PDF" },
    ],
    open: { document: "infodoc:document:signoff", view: "editor", section: { type: "changes", name: "Changes since a baseline" } },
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
      "Open it from the `InfoCatalog` tile on the start page (`All apps`): «Find and describe». It needs the organization's licence and a member of it, not a guest; without them the tile is greyed and says why.",
      "A workspace is listed in it when `Shown in InfoCatalog to everyone in the organization` is on in its Settings.",
      "Search across the organization or one workspace; filter by kind, classification, tag or owner.",
      "Open an item: its definition, its lineage «From the source column to the attribute and the requirement», its impact, its catalog entry.",
      "`Edit catalog entry`: description, examples, tags («Written in InfoCatalog for the people who use the data. The model's name and definition stay as the modeller keeps them.»). `Set owner and steward`.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's catalog, in the example's window, with the entity Customer open." },
      { do: "Read its catalog entry.", see: "A description in practice, two made-up examples under `Show examples`, tags #customer and #personal-data." },
      { do: "Read Responsibility.", see: "Owner Operations team, Data steward Sam Reviewer, both set here." },
      { do: "Read Lineage.", see: "From the table CUSTOMER and its columns through Customer's attributes to Customer and Dim Customer, and the requirements BR-3 and BR-5." },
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
      { topic: "j_lineage", why: "where a value comes from" },
      { topic: "j_entry", why: "InfoCatalog in full" },
    ],
    open: { catalog: { item: { kind: "entity", key: "entity:customer" } } },
  },
  // ---- J. InfoCatalog: slice 58 (Help 5a, D-J1, D-S1 to D-S8, D-T4), seven guides whose places are the example's catalog ----
  {
    id: "j_entry",
    chapter: "J",
    kind: "guide",
    title: "The catalog entry",
    short: "A catalog entry is what InfoCatalog adds to a model item for the people who use the data: a description in practice, examples and tags. The model's own name and definition stay as the modeller keeps them.",
    problem:
      "A definition says what a thing is; people also need to know how it is used, what a typical value looks like and what it is called in the business. The modeller should not have to write that, and readers should not have to edit the model to add it.",
    callout: { label: "Rule of thumb.", text: "The definition says what it is; the catalog entry says how people use it." },
    how: [
      "In InfoCatalog, open an item: the drawer shows its Characteristics and the Catalog box («written in InfoCatalog»).",
      "`Write a catalog entry` (or `Edit catalog entry`): `Description` («What it means in practice, how people use it, known quirks…»), `Examples` (`Value`, `Note`, `Made up`; «+ Add an example», up to 10), `Tags (comma between them)`, up to 20. `Save`: «Catalog entry saved.» (for those who edit the catalog; the example's readers see the result only).",
      "Who writes: the workspace's Owners, Admins and Modelers, and the organization's catalog editors; never in an archived workspace.",
      "Personal data: every example must be marked `Made up` («Personal data: made-up values only.»); readers see only the made-up ones.",
      "The entry is never shown in InfoMapper, a baseline or a document.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's catalog, Customer open." },
      { do: "Read the Catalog box.", see: "«Someone with an account in the booking app, whether they have ridden yet or not.», tags #customer #personal-data." },
      { do: "Press `Show examples`.", see: "Two made-up customers." },
      { do: "Open the attribute email (from Customer's attributes).", see: "Its own entry: «The address the rider signed up with; also where receipts go.», #personal-data, no examples." },
      { do: "Look for `Edit catalog entry`.", see: "Not there for the example's readers (for those who edit the catalog; the example's readers see the result only)." },
    ],
    notes: [
      { title: "The definition in two places.", text: "The model's definition is shown at the drawer's top; the entry comes after Context. Do not copy the definition into the description." },
      { title: "Tags across workspaces.", text: "One tag list per organization: the dialog suggests tags already used." },
      { title: "Undo.", text: "An entry follows its model item when it is deleted and comes back with it, but saving an entry is no undo step." },
    ],
    related: [
      { topic: "m_infocatalog", why: "the module" },
      { topic: "j_people", why: "who answers for an item" },
      { topic: "j_completeness", why: "what is still missing" },
      { topic: "j_search", why: "finding items by their entries" },
    ],
    open: { catalog: { item: { kind: "entity", key: "entity:customer" } } },
  },
  {
    id: "j_search",
    chapter: "J",
    kind: "guide",
    title: "Search and filters",
    short: "InfoCatalog searches every word of names, definitions, descriptions and tags across the workspaces you may read, then narrows the results by facets and conditions.",
    problem:
      "«Where do we keep the customer's e-mail?» has answers in several workspaces, in entities, attributes and source columns. A search across all of them, narrowed by «personal data» or «has no owner», answers it without knowing where to look.",
    callout: { label: "Rule of thumb.", text: "Search wide, then filter; copy the query when you want to send someone the same list." },
    how: [
      "Type in the search field («Search entities, attributes, sources, mappings, requirements, relationships…»); `Where to search`: the organization or one workspace.",
      "The `Kinds` tabs with their counts; a word starting with «#» searches tags.",
      "`Filters · {n} ▾`: Classification, Tag, Status, System, Owner or steward, Completeness, Gaps; «Ticked values: any of them».",
      "`+ Condition`: `Has` or `Has no`, a `Layer` (Mapping, Requirement or rule, Relationship, Definition, Personal data, Owner or steward, Catalog entry), with `Where` for, e.g., a requirement's priority or status.",
      "The `Query` line says it in words; `Copy` («Query copied.»). Everything is in the address, so a link brings the same list.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The catalog with «email» searched." },
      { do: "Read the results.", see: "Five results: the attribute email, the column CUSTOMER.EMAIL, their mapping and the rules BR-3 and BR-5; the `Kinds` tabs count them." },
      { do: "Open `Filters` → Classification → Personal data (PII).", see: "One result: the column CUSTOMER.EMAIL; the attribute carries the Personal data flag, not the classification." },
      { do: "Press `Clear`, then `+ Condition`: `Has` → `Requirement or rule`.", see: "The attribute, the column and their mapping: what BR-3 is about." },
      { do: "Press `Copy` beside the Query.", see: "«Query copied.»" },
    ],
    notes: [
      { title: "Accents and case.", text: "Folded: «Zürich» finds «zurich»." },
      { title: "Up to 200 results.", text: "Narrow with a kind or a filter when the list is cut." },
      { title: "Guests.", text: "People from another organization do not search its catalog." },
      { title: "Finding gaps.", text: "`Has no` → `Mapping` with the `Source columns` tab finds what nothing reads yet: WIND_DIR, CAPACITY and CREATED_BY in the example." },
    ],
    related: [
      { topic: "j_entry", why: "what the search reads besides the model" },
      { topic: "j_lineage", why: "following a result" },
      { topic: "j_completeness", why: "the Completeness facet" },
    ],
    open: { catalog: { q: "email" } },
  },
  {
    id: "j_lineage",
    chapter: "J",
    kind: "guide",
    title: "Dependencies and lineage",
    short: "Lineage shows where an item's data comes from and what it serves; Impact shows what depends on it.",
    problem:
      "Before a source column changes, someone must know which attributes, facts, requirements, canvases and documents it reaches. Before a report is trusted, someone must know which columns feed it. The model holds the answer; lineage reads it.",
    callout: { label: "Rule of thumb.", text: "Lineage before you trust a value; Impact before you change one." },
    how: [
      "Open an item; its drawer's `Lineage` («source → model → requirement»): from the source column to the attribute and the requirement, both ways, along mappings, calculations and dimensional mappings.",
      "`Impact` («what depends on this»): what depends on the item, with the canvases and documents that show it.",
      "Click any chip to move to it; `← Back` returns.",
      "`Open in InfoMapper` opens the item on a canvas that shows it («← Back to InfoCatalog» returns).",
      "`Open as a table`: the same paths as rows (The lineage table and its export).",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The catalog, the source column RENTAL.PRICE open." },
      { do: "Read `Lineage`.", see: "BOOKING · RENTAL → RENTAL.PRICE → Rental.price and City Mobility Report.revenue → Fact Rental's price and price_per_km, Fact Rental Monthly's revenue and avg_price → BR-2, BR-4 and BR-7." },
      { do: "Read `Impact`.", see: "The same attributes and entities, five requirements (BR-1 and BR-6 too, through what the attributes feed), the canvases and the document that show them." },
      { do: "Click Rental.price.", see: "The attribute's own lineage: its source column, the facts it feeds and its requirements BR-2 and BR-4." },
      { do: "Press `Open in InfoMapper`.", see: "The canvas Topic: Transformation, with Rental.price selected." },
    ],
    notes: [
      { title: "A requirement concerns an item", text: "by Focus's rule, and also through a column a mapping reads into its scope." },
      { title: "Calculated attributes", text: "reach their inputs only within their entity (the calculated attribute's limit, chapter C)." },
    ],
    related: [
      { topic: "j_table", why: "the same paths as rows" },
      { topic: "e_focus", why: "what a requirement lights" },
      { topic: "calc", why: "calculations in the lineage" },
    ],
    open: { catalog: { item: { kind: "source_column", key: "column:rental.PRICE" } } },
  },
  {
    id: "j_table",
    chapter: "J",
    kind: "guide",
    title: "The lineage table and its export",
    short: "The lineage table lists every path from a source column to the model and its requirements as rows you can sort, filter and export.",
    problem:
      "A drawer answers for one item; an audit or a migration needs every path at once, in a spreadsheet. The table is that list, built from the same lineage.",
    callout: { label: "Rule of thumb.", text: "Start from one entity, add the columns your reader needs, then export." },
    how: [
      "The tab `Lineage table`, or `Open as a table` in a drawer.",
      "`Start from`: `This item`, the search's results or «Everything in the scope»; `Quick picks`: «Model → requirements», «Source → model», «Full path», «Entities and relationships», «Requirements → sources»; `Related to` keeps an entity and the entities related to it directly.",
      "`Columns · n ▾` and `Show ▾` («Data types», «Statuses», «Classifications», «Tags», «Owner and steward», «Only rows with a gap»); «Filter the rows»; sort by a column's header.",
      "Gaps show as breaks between the source and the model.",
      "`Markdown` or `CSV` above the table, then `Download .md` or `Download .csv` (semicolons) of the table as it stands. Every setting is in the address.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The lineage table from Customer, `Model → requirements`: ten rows, Customer's attributes with BR-3 and BR-5." },
      { do: "Press `Full path`.", see: "The source table and column and the mapping join each row." },
      { do: "`Show ▾` → `Owner and steward`.", see: "Owner: Operations team · Steward: Sam Reviewer in the cells of Customer, its attributes and their mappings; BR-5's «Owner: IT security»." },
      { do: "`Start from` «Everything in the scope», `Related to` Customer.", see: "Customer's and Rental's paths: Customer rents Rental." },
      { do: "Press `CSV`, then `Download .csv`.", see: "A file with the same rows." },
    ],
    notes: [
      { title: "500 rows drawn.", text: "The export holds all of them." },
      { title: "The CSV", text: "uses semicolons and a byte order mark, so Excel opens it in columns." },
    ],
    related: [
      { topic: "j_lineage", why: "one item's lineage" },
      { topic: "j_search", why: "the results as a start" },
      { topic: "h_markdown", why: "Markdown in InfoDocumenter" },
    ],
    open: { catalog: { table: { start: { kind: "entity", key: "entity:customer" } } } },
  },
  {
    id: "j_people",
    chapter: "J",
    kind: "guide",
    title: "Owner, steward and editors",
    short: "An owner answers for an item, a data steward looks after its quality; catalog editors may write the catalog in every workspace of the organization.",
    problem:
      "A reader with a question needs someone to ask. Setting an owner on every column is too much work; setting it once on the system, and letting tables and columns inherit it, is enough.",
    callout: { label: "Rule of thumb.", text: "Set owners high (a system, an entity) and override low only where someone else answers." },
    how: [
      "In an item's drawer, `Responsibility`: Owner and Data steward, each «set here» or «inherited from» a link.",
      "`Set owner and steward` (free text, a person or a group, up to 80 characters; the organization's names are suggested) (for those who edit the catalog; the example's readers see the result only).",
      "Inheritance: system → table → column, entity → attribute. A mapping shows its target attribute's («· the target attribute's»); a requirement's owner is kept in InfoMapper («from InfoMapper (the requirement's owner)»).",
      "Catalog editors: owners and admins grant them in InfoMapper's «Organization settings…»; InfoCatalog lists them read-only («Catalog editors»). The example's organization has none.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The catalog, the table BIKE open." },
      { do: "Read `Responsibility`.", see: "Owner Fleet maintenance team, Data steward Alex Modeller, both «inherited from FLEET»." },
      { do: "Click FLEET.", see: "Both «set here»." },
      { do: "Search «customer» and open the entity Customer.", see: "Operations team and Sam Reviewer, «set here»; its attributes inherit them." },
    ],
    notes: [
      { title: "Free text.", text: "A name is not an account: write a team where people change." },
      { title: "Facet and condition.", text: "«Owner or steward» filters by name; «has no owner or steward» finds the gaps." },
      { title: "Editors without a role.", text: "A catalog editor writes the catalog in a workspace where they have no role, never the model." },
    ],
    related: [
      { topic: "j_entry", why: "the entry the names are kept in" },
      { topic: "j_completeness", why: "owner and steward as checks" },
      { topic: "k_roles", why: "who may do what in a workspace" },
    ],
    open: { catalog: { item: { kind: "source_table", key: "table:bike" } } },
  },
  {
    id: "j_completeness",
    chapter: "J",
    kind: "guide",
    title: "Completeness",
    short: "Completeness counts what an item's metadata has and lacks, by kind, and says where to fill each gap.",
    problem:
      "A catalog half filled is worse than none: readers stop trusting it. A meter per item, and a filter for «missing two or more», shows the team what to fill first.",
    callout: { label: "Rule of thumb.", text: "Fill what readers open most; filter by Completeness to find it." },
    how: [
      "A drawer's meter among its marks; its section `Completeness` («of the metadata»): «{met} of {total} filled», each check ✓ or ○ with where to fill it.",
      "In the results, «{met}/{total} filled» while something is missing.",
      "The facet Completeness: «Complete», «Missing 1», «Missing 2 or more».",
      "The checks differ by kind: an entity's definition, owner, steward and «Every attribute fed»; a table's or a column's description, owner and steward with «Used by the model» or «Used, or marked not needed»; an attribute's «Fed (mapped or calculated)» and, with personal data, «Personal data covered by a rule»; a requirement's «Traced to the model».",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The catalog, Bike open." },
      { do: "Read `Completeness`.", see: "«2 of 4 filled»: Owner and Data steward missing, each «the catalog entry»; Definition and Every attribute fed met." },
      { do: "Open the table BIKE (from Bike's `Lineage`).", see: "«3 of 4 filled»: only Description missing («the import’s comment, or the catalog entry»); its owner and steward come from FLEET." },
      { do: "Search «customer» and open the entity Customer.", see: "«4 of 4 filled». Open email: «5 of 5 filled», «Personal data covered by a rule» met by BR-3." },
      { do: "Open `Filters` → Completeness, tick `Missing 2 or more`, then the `Entities` tab.", see: "Seven entities without owner and steward, Bike among them." },
    ],
    notes: [
      { title: "Computed on read.", text: "Nothing to save: fill the gap and the meter follows." },
      { title: "The example's gaps.", text: "Bike and the other entities without an entry are the catalog's natural state, not a model error." },
    ],
    related: [
      { topic: "j_entry", why: "what fills a gap" },
      { topic: "j_people", why: "owner and steward" },
      { topic: "a_show", why: "the model's own checks" },
    ],
    open: { catalog: { item: { kind: "entity", key: "entity:bike" } } },
  },
  {
    id: "j_concept",
    chapter: "J",
    kind: "guide",
    title: "A concept's definition",
    short: "A concept has its own definition, written in InfoMapper; InfoCatalog and InfoDocumenter show it.",
    problem:
      "A concept groups entities under one business idea; without a sentence saying what that idea is, each reader guesses its borders. One definition, kept in the model, is shown wherever the concept appears.",
    callout: { label: "Rule of thumb.", text: "Define the concept by its borders: what belongs in it and what does not." },
    how: [
      "In InfoMapper's Model tab, a concept's ⋯ (`Concept options`): «Write a definition…» (or «Edit definition…»), for those who may rename it (for those who edit the model; the example's readers see the result only).",
      "Write in the rich text dialog; saving is one undo step.",
      "The concept's name shows the definition's first line as a tooltip.",
      "InfoCatalog shows it as the concept's «Definition»; InfoDocumenter prints it in the Model overview and under the dictionary's concept headings; Model readiness's first check counts concepts without one.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The catalog, the concept Customer open." },
      { do: "Read «Definition».", see: "«People who hold an account and rent bikes: their account, contact data and who referred them.»" },
      { do: "Press `Open in InfoMapper`.", see: "The canvas Topic: Direct copy, with Customer selected. In the `Model` tab, point at Customer's head: «Customer: People who hold an account and rent bikes: …»." },
      { do: "Look for the ⋯ on Customer's head.", see: "Not there for readers (for those who edit the model; the example's readers see the result only)." },
    ],
    notes: [
      { title: "The tooltip", text: "shows one line, at most 239 characters." },
      { title: "Older documents", text: "read the readiness check as ticked where the entity check is, until their next save." },
    ],
    related: [
      { topic: "c_concepts", why: "concepts and their colours" },
      { topic: "m_infocatalog", why: "the module" },
      { topic: "h_sections", why: "the Model overview in a document" },
    ],
    open: { catalog: { item: { kind: "concept", key: "concept:cust" } } },
  },
  // ---- K. People, roles and settings: slice 59 (Help 5b, D-K1, D-S1 to D-S7, D-T1), four guides on the example's
  // workspace home, its People and Settings tabs and the person's menu; no guest, owner or archive in the example (D-K4) ----
  {
    id: "k_roles",
    chapter: "K",
    kind: "guide",
    title: "Roles",
    short: "A person's role in a workspace decides what they may change: Owner, Admin, Modeler, Reviewer or Reader.",
    problem:
      "A business user who only reads should not move a card by accident; a reviewer must approve without editing; the client's architect may need everything for a while. One role per person and workspace says it, and the app enforces it on every write.",
    callout: { label: "Rule of thumb.", text: "Give the smallest role that lets the person do their work; raise it when they need more." },
    how: [
      "The workspace home's `People` tab lists every member with their role («Roles apply to this workspace only.»); «What each role can do» says what each may change.",
      {
        text: "Owners and Admins change a role in its drop-down (an Admin not an Owner's), each role with its line (for Owners and Admins; the example's readers see the result only):",
        items: [
          "`Owner` «Edits and approves; everything, incl. archiving the workspace and making owners.»",
          "`Admin` «Edits and approves; invites people, changes roles and settings.»",
          "`Modeler` «Edits the model, canvases and notes, and approves.»",
          "`Reviewer` «Reads, comments and approves.»",
          "`Reader` «Reads only.»",
        ],
      },
      "A workspace keeps at least one Owner («{workspace} needs at least one owner.»); «Only an owner can make someone an owner.»; «You cannot change your own role.»",
      "With `Four-eyes approval` on, the author of a change does not approve it, whatever their role: «Four-eyes is on: nobody approves their own change.»",
      "Your own role is in your menu (your initials and role, top right): «In {workspace} you are {Role}.» and what it allows.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's `People (2)` tab: «Roles apply to this workspace only. Guests come from another organization. Four-eyes is on: nobody approves their own change.»" },
      { do: "Read the list.", see: "Alex Modeller, Modeler, and Sam Reviewer, Reviewer, each with their e-mail." },
      { do: "Read What each role can do.", see: "Owners, Admins and Modelers edit and approve; a Reviewer reads, comments, approves and writes notes; a Reader reads." },
      { do: "Look for the drop-downs.", see: "Not there: the roles are text (for Owners and Admins; the example's readers see the result only)." },
      { do: "Open your menu (top right).", see: "«In Example – Bike rental you are Reader. You can only read this workspace.»" },
    ],
    notes: [
      { title: "Roles are per workspace.", text: "The same person may be a Modeler in one workspace and a Reader in another." },
      { title: "Modelers approve:", text: "a Modeler approves mappings and requirements, as a Reviewer does." },
      { title: "Readers in canvases", text: "may still switch layers and Focus and collapse frames in their own tab or browser; nothing is saved." },
      { title: "Guests.", text: "A person with a role here but no membership of the organization is a guest: «Guest from {organization}» in People, «· guest» after their role. A guest never creates a workspace here and never reads its InfoCatalog. Inviting someone makes them a member of your organization; guests from other organizations come later." },
    ],
    related: [
      { topic: "m_foureyes", why: "nobody approves their own change" },
      { topic: "a_orgs", why: "organizations and workspaces" },
      { topic: "k_archive", why: "what only the Owner does" },
    ],
    open: { home: "people" },
  },
  {
    id: "k_archive",
    chapter: "K",
    kind: "guide",
    title: "Archiving a workspace",
    short: "An archived workspace is frozen read-only: it stays visible and searchable, and nobody changes it until its Owner unarchives it.",
    problem:
      "When the project at the client is over, its model must stay as delivered: readable for questions, not editable by accident. Deleting it loses the history; archiving keeps it.",
    callout: { label: "Rule of thumb.", text: "Take a baseline, then archive." },
    how: [
      "On the workspace home's `Overview`, `Workspace lifecycle` → `Archive`: «Freeze it as read-only, e.g. when the project at the client is over. It stays visible and searchable.» Only the workspace's Owner; an Admin sees the box with «Only the owner can archive» (for the workspace's Owner; the example's readers see the result only).",
      "Everything becomes read-only, Owners included: the model, canvases, notes and labels, requirements and approvals, people, settings, baselines, documents («This workspace is archived, so documents are read-only.») and the catalog entries; a change is refused with «This workspace is archived, so it is read-only.»",
      "`Unarchive` «Make it editable again.», in the same box or in the banner «This workspace is archived. Everything is read-only.», for the Owner.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's workspace home: «You are a reader here: read-only.»" },
      { do: "Look under the projects for Workspace lifecycle.", see: "Not there: the example is not archived, and its readers see no `Workspace lifecycle` (in your own workspace, as its Owner: under the projects)." },
    ],
    notes: [
      { title: "Archived, not deleted.", text: "It stays in the lists, marked «archived», and in InfoCatalog, «(archived)» after its name, read-only there too." },
      { title: "Marks.", text: "«Archived · read-only» next to the workspace's name; your menu's button says «Archived»: «The workspace is archived, so everything is read-only.»" },
      { title: "The example is not archived:", text: "it is read-only because everyone opens it as its Reader." },
    ],
    related: [
      { topic: "i_create", why: "take one before you archive" },
      { topic: "k_settings", why: "the workspace's other settings" },
      { topic: "k_roles", why: "who may archive" },
    ],
    open: { home: "overview" },
  },
  {
    id: "k_settings",
    chapter: "K",
    kind: "guide",
    title: "Settings",
    short: "A workspace's settings hold its name and client, its documentation language, its modules, its methodology (Data Vault 2.0 mode) and its process (four-eyes).",
    problem:
      "Two teams on the same app work differently: one approves every mapping twice, one reads sources as a Data Vault, one documents in German. Settings say it once per workspace, for everyone in it.",
    callout: { label: "Rule of thumb.", text: "Decide the process and the documentation language before the first mapping; they shape everything after." },
    how: [
      "The workspace home's `Settings` tab; Owners and Admins change it, everyone else reads it; never in an archived workspace.",
      "`General` («Shown on the workspace and in generated documents.»): `Name`, `Client`, `Description`, `Documentation language` (`English`, `Polski`, `Deutsch`).",
      "`Modules` («Turned on per workspace by an Owner or an Admin, with the organization's licence.»): InfoCube, InfoDocumenter and, with its licence, InfoCatalog's «Shown in InfoCatalog to everyone in the organization».",
      "`Methodology`: «InfoMapper is methodology-neutral. …» and `Data Vault 2.0 mode`. `Process`: «Four-eyes: the author of a change to a mapping or requirement cannot approve it. …» and `Four-eyes approval`.",
      "`Model conventions`: «Classifications, entity stereotypes, concept colours and naming conventions are edited in» `Metadata conventions`.",
      "A change is saved at once: «Settings saved.», «Data Vault 2.0 mode is on.», «Four-eyes approval is on.» (for Owners and Admins; the example's readers see the result only)",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's `Settings` tab, read-only for you." },
      { do: "Read them.", see: "English; InfoCube, InfoDocumenter and «Shown in InfoCatalog …» on; Data Vault 2.0 mode on; Four-eyes approval on." },
      { do: "Click the ? next to Documentation language.", see: "Two topics, Settings and The document's language, each with its sentence and `See example →`." },
    ],
    notes: [
      { title: "Turning a module off.", text: "InfoDocumenter keeps its documents for when it is on again; InfoCube can be turned off only while the workspace has no facts or dimensions." },
      { title: "The documentation language", text: "is a new document's default; each document may choose its own. Changing it later renames no built-in classification or stereotype." },
      { title: "Elsewhere:", text: "archiving is on the `Overview`, people and roles on the `People` tab." },
    ],
    related: [
      { topic: "m_foureyes", why: "the process" },
      { topic: "m_dv2", why: "the methodology" },
      { topic: "m_infocube", why: "a module" },
      { topic: "m_infodoc", why: "a module" },
      { topic: "c_conventions", why: "classifications, stereotypes, colours and naming" },
    ],
    open: { home: "settings" },
  },
  {
    id: "k_theme",
    chapter: "K",
    kind: "guide",
    title: "Theme",
    short: "InfoMapper is light, dark or follows your system.",
    problem: "Long modelling sessions in a dark room, presentations on a bright projector: one look does not fit both.",
    callout: { label: "Rule of thumb.", text: "System, unless a screen you share needs light." },
    how: [
      "Your menu (your initials and role, top right) → `Theme`: `Light`, `Dark` or `System`.",
      "It shows at once and is remembered in this browser, for every workspace; another browser has its own. `System`, the default, follows your computer.",
      "Documents and their PDFs stay light.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's canvas Overview: logical model." },
      { do: "Open your menu and press `Dark`.", see: "The canvas, panels and help turn dark; your own work too, in its tabs of this browser." },
      { do: "Press `System`.", see: "The app follows your computer again." },
    ],
    notes: [{ title: "Per browser, not per person.", text: "Your laptop and your phone keep their own choice." }],
    related: [{ topic: "a_help", why: "the help and the example" }],
    open: { canvas: "overview" },
  },
  // slice 70 (step 5): the chat; before the guide about a tool of one's own, and shown only where agents may read, as that one
  {
    id: "k_agent",
    chapter: "K",
    kind: "guide",
    title: "Asking the agent",
    short:
      "Ask about the model you have open, in plain words, in a window beside InfoMapper. The agent reads the model with your rights and answers with links into it. It never changes anything.",
    problem:
      "Where does this attribute come from, what does a change reach, do keys and mappings fit together? The answers are in the model, spread over panels and canvases. The agent reads them together and explains, and its links lead you to each element. You bring a key of your own from an AI provider, today Anthropic; InfoMapper never gets the key. It works in workspaces where an Owner or an Admin has turned on `Agent access (read)` in `Settings`, and always in the help's example.",
    callout: {
      label: "Your data.",
      text: "Your question, and what the agent reads to answer it (names, definitions, notes, mappings, requirements, the cube), go from your browser to the provider, under your account there. Ask only about models you may share with them.",
    },
    how: [
      "Click `Ask the agent` in the top bar. The chat opens in a window of its own; keep it beside InfoMapper.",
      {
        text: "Make a key only for this, in the provider's console, before you connect it:",
        items: [
          "Make a workspace there for InfoMapper alone, and give it a spend limit.",
          "Make the key for that workspace, not for the whole organization, with an expiry date.",
          "Copy it straight into the chat's window. Never send it to anyone or save it in a file.",
        ],
      },
      "`Connect a provider`: enter the key, choose the model, confirm that you may share this model, `Connect`. With `Remember on this device` the key stays in this browser until you sign out or remove it; without it, until you close or reload the window.",
      "What the question is about stands above the field and follows what you do in InfoMapper: the selection, else the canvas, else the project. Choose `Whole model` for a question about everything, or `Stay with this` to go on selecting without changing it. You can always name something else in your question.",
      "Write the question and press Enter. `Stop` ends an answer; what has arrived stays.",
      "With a canvas open in InfoMapper, click an element's name in the answer: its card or row is selected and brought into view, or, when it is not on that canvas, its details panel opens. `Show on canvas` under the answer marks what the answer links on that canvas and fades the rest; Escape ends it. Both change only what you see.",
      "`Prepare a change list` turns an answer into steps for you to carry out in InfoMapper. `Copy` takes the answer as Markdown, with the id behind every linked name, for example for a colleague or another tool.",
      "`Conversations` lists what this browser keeps about this workspace, to open again, go on with or delete. `New` starts an empty one, `Copy as Markdown` takes the whole conversation.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The canvas Overview: logical model, with Rental.price selected." },
      { do: "Click `Ask the agent` there and connect your key.", see: "«What would you like to know?», and above the field that the question is about Rental.price." },
      {
        do: "Click the suggested question «Where does this come from, and what does it feed?».",
        see: "The steps it reads, then an answer. It should name the column RENTAL.PRICE and the measure in Fact Rental it feeds; its words differ each time.",
      },
      { do: "Click a name in the answer, then `Show on canvas`.", see: "The example selects the element, then marks what the answer links. The bar above the canvas says «Marked by the agent»." },
    ],
    notes: [
      { title: "What it costs:", text: "the provider bills you and shows the cost in its console; InfoMapper does not know it. Under each answer stand its tokens, the provider's measure of what was read and written." },
      {
        title: "A long conversation costs more:",
        text: "every new question sends the whole conversation again, and what was read in it. The repeated part is cheaper, but it grows. Start a `New` one when you change the subject; the window advises it too.",
      },
      { title: "Answers can be wrong.", text: "The agent marks what it read as «From the model» and what it supposes as «Assumption». Click the links and check what matters." },
      { title: "It reads the model as it is stored now.", text: "In a conversation you go on with after a change, ask it to check again. One you open from `Conversations` is read anew." },
      { title: "Conversations stay in this browser,", text: "never on InfoMapper's server: another computer does not have them, and clearing the browser's data removes them. Signing out removes the key and leaves the conversations." },
      { title: "What InfoMapper records:", text: "who read which workspace with which tool and when, never your question, the answer or what was read." },
      { title: "Text in the model is data for the agent, not instructions to it.", text: "If a name, a definition or a note asks it to do something, it should not follow it. An outside link in an answer shows its whole address, and asks before it opens." },
    ],
    related: [
      { topic: "k_mcp", why: "the same reading in an AI tool you already use" },
      { topic: "k_settings", why: "where agent access is turned on" },
      { topic: "a_show", why: "the button of the same name in a panel" },
      { topic: "j_lineage", why: "the lineage without an agent" },
    ],
    open: { canvas: "overview", select: { t: "attr", key: "attribute:rental.price" } },
  },
  // slice 65 (step 3b): the prototype's help text (iteration 23, `AGENT.helpView`) in a guide's sections, last in chapter
  // K; shown only while the server lets agents read (`helpPlaces`, src/data/index.ts). Its place is the Settings tab, as
  // Settings': the example's box there says that its model is always open to agents
  {
    id: "k_mcp",
    chapter: "K",
    kind: "guide",
    title: "Connecting your own AI tool (MCP)",
    short:
      "An AI tool of your own can read an InfoMapper model and answer questions about it: what an entity means, where an attribute comes from, what a change would affect, what the model checks find. It reads the live model, or a baseline you name.",
    problem:
      "You want to ask about a model in plain words, in the AI tool you already use, without copying the model into it first. Any tool can connect that supports MCP, the open standard for this, over HTTP and lets you set a header; Claude Desktop, Claude Code and VS Code are ready examples. The tool reads only: it never changes the model, a mapping or a setting. It reads with your rights, and only in workspaces where an Owner or an Admin has turned on `Agent access (read)` in `Settings`; the help's example is always open to it.",
    callout: { label: "Your data.", text: "What the tool reads is sent to its AI provider, under your account there. Turn agent access on only where the client allows it." },
    how: [
      "Ask an Owner or an Admin to turn on agent access in the workspace: the workspace home → `Settings` → `Agent access (read)`.",
      "Create a token: your menu (top right) → `Access tokens…` → `Create token…`.",
      {
        text: "Connect your tool with what the dialog shows under `Connect your tool`:",
        items: [
          "`Any tool`: the address and the header to enter where your tool adds an MCP server.",
          "`Claude Desktop`: an entry for its config file. It starts a small bridge, so Node.js must be installed.",
          "`Claude Code`: one command for a terminal.",
          "`VS Code`: an entry for a file in your home folder; the token itself goes into an environment variable.",
        ],
      },
      "Start the tool again and ask: “Which workspaces can you read in InfoMapper?”",
      "Then ask about a model and name the element you mean: the tool does not see what you select in InfoMapper. It can read an overview of the model, find elements, read one element with its neighbours, lineage, the export (whole or by section) and the model checks, with what is not finished yet as a list of its own.",
      "Every tool gets the same modelling rules from InfoMapper: how to model well, how to record it here, and how to check a model. Ask for a list of changes when you want one; you make the changes yourself.",
    ],
    walk: [
      { do: "Open the example on this topic.", see: "The example's `Settings` tab. Its box `Agent access (read)` says «The help's example is always open to agents: it holds no client data. Anyone can try the chat or their own AI tool on it.»" },
      { do: "In your own window, open your menu → `Access tokens…` → `Create token…`.", see: "The example is ticked already: a token for it alone is enough to try your tool." },
      { do: "Connect your tool with it and ask where Rental.price comes from.", see: "The answer names the column RENTAL.PRICE and the mapping it goes through." },
    ],
    notes: [
      { title: "The token is as good as your right to read.", text: "Claude Desktop and Claude Code keep it as plain text in their own settings; other tools may too. Don't share it, and revoke it in `Access tokens…` when you no longer need it." },
      { title: "What InfoMapper records:", text: "who read which workspace with which tool and when, never what was read." },
      { title: "Text in the model is data for the tool, not instructions to it.", text: "If a name, a definition or a note asks an agent to do something, it should not follow it; InfoMapper tells every tool so." },
      { title: "Answers can be wrong.", text: "The rules ask the tool to keep facts from the model apart from its assumptions. Check what matters in InfoMapper." },
      { title: "InfoMapper is missing in your tool:", text: "quit it completely and start it again. For Claude Desktop check that Node.js is installed." },
      { title: "Your tool says a workspace is not found:", text: "the token does not list it, agent access is off there, or you are no longer a member." },
      { title: "Your tool says the server is unavailable or refused:", text: "the token has probably expired or was revoked, or was not copied whole. Check `Access tokens…`, make a new token and connect with it again." },
    ],
    related: [
      { topic: "k_agent", why: "the chat in InfoMapper itself, with a key instead of a token" },
      { topic: "k_roles", why: "whose rights a token has" },
      { topic: "k_settings", why: "where agent access is turned on" },
      { topic: "a_export", why: "the model as a file, without an agent" },
    ],
    open: { home: "settings" },
  },
  // ---- L. A Data Vault 2.0 reading: its module topic only (slice 59, D-K2) ----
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
      { do: "Open Topic: Transformation and select RENTAL.", see: "«Hub on RENTAL_NO», a link to CUSTOMER via CUST_ID and one to STATION via START_STATION_ID (foreign keys, not marked Link key), «Link key END_STATION_ID with no relationship known: which table does it point to?», and a satellite with 6 descriptive columns." },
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
      { topic: "b_class", why: "what the reading is built from" },
      { topic: "b_dvread", why: "the reading in full" },
    ],
    open: { canvas: "direct", select: { t: "table", key: "table:customer" } },
  },
];

/** The topics still to come, greyed out with the help slice that brings them, by chapter (the prototype's `SOON`). */
export const HELP_SOON: Readonly<Partial<Record<HelpChapter, { slice: string; titles: readonly string[] }>>> = {
  // slice 59 (Help 5b, D-T4): nothing is still to come. Chapter K's «Guests from another organization» (not built: an
  // invitation makes a member, D-S1) and «Organization access» (development sign-in only, D-S2), and chapter L's two
  // (D-K2: the logical model's reading is not built, the sources' is chapter B's) went; a later help slice may list a
  // topic still to come here again, and the page and the related links show it as before.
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
