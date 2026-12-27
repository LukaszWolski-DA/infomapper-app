// The InfoLabs portfolio (slice 54, D-104 as proposed; PRD `docs/prd/slice-54-infolabs-portfolio.md`, prototype 18):
// what each app does today and what comes next, shown under the start page's two tiles ("How InfoLabs fits together",
// "What comes next") and on the page `/infolabs` ("What InfoLabs does today, and what comes next").
//
// One data file, so a later slice changes words and statuses, never the layout. The portfolio goes with development
// (CLAUDE.md): a slice that adds or changes a capability users see, or moves a roadmap item (idea → designed → in build →
// live), updates this file in the same pull request: the item's line under its app, its status, the "What comes next"
// cards and `asOf`. A fix or a chore does not.
//
// The words name the modules as words only and their help topics by id (the help's own records, `src/domain/help/`);
// nothing here imports a module.

/** The four statuses, in the legend's order. Each is shown by its mark and its word, never by colour alone. */
export const PORTFOLIO_STATUSES = ["live", "build", "designed", "idea"] as const;
export type PortfolioStatus = (typeof PORTFOLIO_STATUSES)[number];

export const STATUS_WORDS: Readonly<Record<PortfolioStatus, string>> = {
  live: "Live",
  build: "In build",
  designed: "Designed",
  idea: "Idea",
};

/** The look of a flow card or a column's header: the side of the model it stands for. */
export type PortfolioTone = "sources" | "mapper" | "cube" | "output" | "catalog" | "platform";

export interface FlowCard {
  key: string;
  /** The small uppercase label, a module's or the sources' name: it opens `help` in the help page. */
  label: string;
  title: string;
  text: string;
  tone: PortfolioTone;
  /** A help topic id (`HELP_TOPICS`). */
  help: string;
}

export interface NextCard {
  status: PortfolioStatus;
  title: string;
  text: string;
}

export interface NextItem {
  status: Exclude<PortfolioStatus, "live">;
  text: string;
}

export interface PortfolioColumn {
  key: string;
  name: string;
  tag: string;
  tone: PortfolioTone;
  /** A help topic id the column's name opens. */
  help: string;
  /** Every item Live. */
  today: readonly string[];
  next: readonly NextItem[];
}

export interface Portfolio {
  /** The state's date as written on the page, «12 December 2026»: the file's own, set when the content changes. */
  asOf: string;
  /** The flow, left to right: the sources, InfoMapper and InfoCube with the arrows' words between them. */
  flow: readonly FlowCard[];
  /** The words on the arrows after the first and the second flow card (the third arrow has none). */
  arrows: readonly [string, string];
  /** The two outputs, stacked at the flow's end. */
  outputs: readonly FlowCard[];
  platform: { label: string; chips: readonly string[] };
  next: readonly NextCard[];
  columns: readonly PortfolioColumn[];
  across: readonly NextCard[];
}

export const PORTFOLIO: Portfolio = {
  asOf: "27 December 2026",
  flow: [
    {
      key: "sources",
      label: "Sources",
      title: "Source systems",
      text: "Tables, columns, keys and classifications, imported from a CSV standard, DDL or a catalog query.",
      tone: "sources",
      help: "b_systems",
    },
    {
      key: "infomapper",
      label: "InfoMapper",
      title: "Model and map",
      text: "Concepts, entities and relationships; mappings with four-eyes; requirements and their coverage.",
      tone: "mapper",
      help: "a_projects",
    },
    {
      key: "infocube",
      label: "InfoCube",
      title: "Facts and dimensions",
      text: "Fed by the logical model: grain, keys, role-playing dimensions, the bus matrix.",
      tone: "cube",
      help: "m_infocube",
    },
  ],
  arrows: ["import", "feeds"],
  outputs: [
    {
      key: "infodocumenter",
      label: "InfoDocumenter",
      title: "Documents from the model",
      text: "PDF and Markdown; sign-off packages from a baseline.",
      tone: "output",
      help: "m_infodoc",
    },
    {
      key: "infocatalog",
      label: "InfoCatalog",
      title: "Find and describe",
      text: "Search, lineage and impact, owners and stewards.",
      tone: "catalog",
      help: "m_infocatalog",
    },
  ],
  platform: {
    label: "InfoLabs platform · under every app",
    chips: [
      "Organizations and workspaces",
      // slice 59 (F1): guests from other organizations are not built (AD-01: later); they are in the platform's Next
      "Five roles per workspace",
      "Four-eyes approval",
      "Baselines and Compare",
      "Change log and undo",
      "Help with a live, read-only example",
      "A licence per app",
      "Light and dark",
    ],
  },
  next: [
    { status: "idea", title: "Re-import a changed file", text: "See what changed and decide." },
    { status: "build", title: "Your own AI agent", text: "Ask about a model in InfoMapper itself, with a key of your own that InfoMapper never gets, or let any AI tool that supports MCP read it, by the same modelling rules for everyone. Proposing changes for review comes after." },
    { status: "idea", title: "Working together, live", text: "Who else is on the canvas, and other people's changes as they happen." },
    { status: "idea", title: "Installed at the client", text: "A container on the client's servers, with their own sign-in." },
  ],
  columns: [
    {
      key: "platform",
      name: "InfoLabs platform",
      tag: "Shared by every app",
      tone: "platform",
      help: "a_orgs",
      today: [
        "Organizations, workspaces and projects",
        "Five roles per workspace",
        "Sign-in per person, invitations and password resets",
        "A licence per app",
        "Change log and undo for each person",
        "Baselines and Compare with now",
        "Help, chapters A to L, with a live example",
        "Light and dark theme",
        "The start page's portfolio",
      ],
      next: [
        // slice 59 (F1, AD-01): an invitation makes a member today; guests from another organization come later
        // slice 65: built and off by default (`INFOMAPPER_AGENT_READ`); it moves to `today` when it is on online
        { status: "build", text: "Any AI tool that supports MCP reads a model, with a person's access token and the same modelling rules for everyone" },
        { status: "idea", text: "Guests from other organizations" },
        { status: "idea", text: "Sign-in with the client's SSO" },
        { status: "idea", text: "Production release for other organizations" },
      ],
    },
    {
      key: "infomapper",
      name: "InfoMapper",
      tag: "Model and map",
      tone: "mapper",
      help: "a_projects",
      today: [
        "Concepts, entities, attributes and relationships with roles",
        "Stereotypes, aliases, calculated attributes, foreign key copies",
        "Link an existing foreign key to the key it stands for",
        "Shared canvases with frames, notes and labels",
        "Source import and re-import with changes to resolve",
        "Mappings: direct copy, transformation, several inputs; the type check",
        "Draft, In review, Approved with four-eyes",
        "Requirements, rules and their coverage",
        "Model checks: keys from the wrong table, types that do not fit, rules that cannot run, and more",
        "“Not finished yet”: what the model still lacks, apart from its mistakes",
        "Data Vault 2.0 mode",
        "Metadata conventions",
        "Naming rules the app checks, with “Rename to …”",
        "A canvas in its own window, for a second screen",
        "Add context to a canvas: an object's sources, targets and requirements in one step; hide canvases from your tabs",
        "The whole model as one YAML or JSON file, for AI agents, git and dbt",
        "Import a logical model from YAML or JSON, written from a template made for your workspace, by you or an AI agent",
      ],
      next: [
        // slice 70: built and off by default (`INFOMAPPER_AGENT_READ`); it moves to `today` when it is on online
        { status: "build", text: "Ask the agent about the model you have open, in a window beside it, with an AI key of your own; its answers link into the model" },
        { status: "idea", text: "Attributes calculated across entities, for reports" },
        { status: "idea", text: "Foreign keys that take their original's name, definition and alias" },
        { status: "idea", text: "Physical model: technical attributes, conventions, a generator" },
        { status: "idea", text: "XMI from Enterprise Architect" },
      ],
    },
    {
      key: "infocube",
      name: "InfoCube",
      tag: "The dimensional model",
      tone: "cube",
      help: "m_infocube",
      today: [
        "Facts and dimensions next to the logical model",
        "Dimensional mappings fed by logical attributes",
        "Grain, measures and keys; role-playing dimensions",
        "Slowly changing types and the unknown member",
        "Periodic, accumulating, factless and aggregate facts; junk dimensions and outriggers",
        "The bus matrix",
      ],
      next: [
        { status: "idea", text: "Rows and tables generated as SQL or dbt" },
        { status: "idea", text: "Bridges for many-to-many dimensions" },
      ],
    },
    {
      key: "infodocumenter",
      name: "InfoDocumenter",
      tag: "Documents from the model",
      tone: "output",
      help: "m_infodoc",
      today: [
        "Documents from presets; sections chosen and ordered",
        "Figures drawn from the canvases",
        "Data dictionary, source-to-target, requirements, traceability",
        "Print / PDF, and Markdown with Mermaid diagrams",
        "Documents from a baseline, with “Changes since”",
        "A sign-off package for the client",
      ],
      next: [
        { status: "idea", text: "Generated versions of a document" },
        { status: "idea", text: "Word and HTML export" },
        { status: "idea", text: "A dbt channel" },
      ],
    },
    {
      key: "infocatalog",
      name: "InfoCatalog",
      tag: "Find and describe",
      tone: "catalog",
      help: "m_infocatalog",
      today: [
        "Search across workspaces, with facets",
        "Lineage to the ends, and impact",
        "The lineage table, with Markdown and CSV export",
        "Catalog entry: description, examples, owner, steward, tags",
        "Completeness and filters",
        "A details window for a second screen",
      ],
      next: [
        { status: "idea", text: "Proposals and notes to the modeller" },
        { status: "idea", text: "Ask in plain language" },
        { status: "idea", text: "Live updates" },
      ],
    },
  ],
  across: [
    { status: "build", title: "Your own AI agent", text: "Ask the agent in InfoMapper itself, or let any AI tool read the model over MCP, by the same modelling rules: both are in build. Later it proposes changes for review. No keys kept by us." },
    { status: "idea", title: "Working together, live", text: "Who else is on the canvas, and other people's changes as they happen; a load test first." },
    { status: "idea", title: "Installed at the client", text: "A container with PostgreSQL and the client's sign-in." },
    { status: "idea", title: "A public demo environment", text: "Demo data only, for showing InfoLabs and for trying AI agents." },
  ],
};

/** The page's words around the data (the PRD's). */
export const PORTFOLIO_TEXTS = {
  /** The platform bar's title on the start page and on `/infolabs` (D-P4); InfoCatalog's `LANDING_TITLE` is this. */
  appsTitle: "InfoLabs apps",
  fitsTogether: "How InfoLabs fits together",
  seeEverything: "See everything InfoLabs does",
  comesNext: "What comes next",
  legend: "Legend",
  pageTitle: "What InfoLabs does today, and what comes next",
  startPage: "Start page",
  stateLine: (asOf: string) => `State on ${asOf}. “Today” is live and used on a real model; “next” is in build, designed or an idea in the backlog.`,
  today: "Today",
  next: "Next",
  across: "Next across InfoLabs",
  /** A module's name as a link: its title. */
  helpTitle: (name: string) => `Help: ${name}`,
} as const;

/** «{item} · {status}» after a Next item, the status's word in lower case (prototype 18). */
export const nextSuffix = (status: PortfolioStatus): string => ` · ${STATUS_WORDS[status].toLowerCase()}`;
