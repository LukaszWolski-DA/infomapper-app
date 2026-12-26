// The modelling rules an agent reads (slice 69, D-T13): their parts and what each is for. The one source is the Markdown in
// `docs/agent-guide/`; `npm run guide:build` writes it into `guide-text.ts`, and a test fails while the two differ. The text is not
// imported here, so a page that names a tool never loads it. Pure.

export const GUIDE_TOPICS = ["core", "metamodel", "conventions", "data_vault", "review", "change_list"] as const;
export type GuideTopic = (typeof GUIDE_TOPICS)[number];

/** What each part is for, in the answer beside the part that was asked for. */
export const GUIDE_ABOUT: Readonly<Record<GuideTopic, string>> = {
  core: "The rules for every answer about a model. Read it first.",
  metamodel: "What InfoMapper can hold, what its fields mean, how something is entered.",
  conventions: "Names, definitions, keys, types, mappings, facts and dimensions.",
  data_vault: "Hubs, links and satellites read from the model.",
  review: "Checking a model, and what a change reaches.",
  change_list: "How to write down changes for the person to enter. Only when they want one.",
};
