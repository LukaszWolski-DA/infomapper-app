// The help test (slice 48, step 5; AC-6, D-101): a unit test, so CI's required `check` runs it on every push. With
// `tests/help-topics.test.ts` (every topic's texts by kind, the 75 still to come with their help slice, every "Open in
// example" object in the seed and on its canvas) and `tests/example-seed.test.ts` (the committed seed is the builder's,
// its content, exactly the deliberate gaps), it is what `CLAUDE.md`'s "Help goes with development" requires to pass.
// This file: every "?" in `src/` names a registered key, sits on a label that still reads as registered (read from the
// source with TypeScript's AST, `tests/lib/help-labels.ts`), in a file the registry names; every key is drawn; every
// topic a key names exists. A label renamed in a panel fails here with the place and the text it now shows.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { helpPlaces, readsAs, type HelpPlace } from "./lib/help-labels";
import { HELP_LABELS, HELP_MODULES, HELP_TERMS, termMatches, termTopics, type HelpTermKey } from "@/domain/help/terms";
import { HELP_CHAPTERS, HELP_SOON, HELP_TOPICS } from "@/domain/help/topics";

const TERM_KEYS = Object.keys(HELP_TERMS) as (keyof typeof HELP_TERMS)[];
const MODULE_KEYS = Object.keys(HELP_MODULES) as (keyof typeof HELP_MODULES)[];
const KEYS = Object.keys(HELP_LABELS) as HelpTermKey[];

const PLACES = helpPlaces();
const where = (p: HelpPlace) => `${p.file}:${p.line} <${p.tag}> ${p.key}`;

describe("every \"?\" in the app", () => {
  it("names a registered key", () => {
    expect(PLACES.length).toBeGreaterThan(0);
    for (const p of PLACES) expect(KEYS, where(p)).toContain(p.key);
  });

  it("sits on a label that still reads as the registry says", () => {
    for (const p of PLACES) {
      const term = HELP_LABELS[p.key as HelpTermKey];
      if (!term) continue;
      const shown = p.texts.map((t) => (t.open ? `${t.text}…` : t.text));
      const ok = p.texts.some((t) => readsAs(t, term.label, term.prefix === true));
      expect(ok, `${where(p)}: the label ${p.source || "(none)"} shows ${shown.length ? shown.map((t) => `"${t}"`).join(" or ") : "nothing the test can read"}, not "${term.label}${term.prefix ? "…" : ""}" as the help registry (src/domain/help/terms.ts) says. Rename it in the registry and its topics too, or put the label back.`).toBe(true);
    }
  });

  it("shows the label it explains next to it (a HelpTerm beside a check box, a heading or a tab)", () => {
    for (const p of PLACES.filter((x) => x.besideLabel !== undefined)) expect(p.besideLabel, `${where(p)}: ${p.source} is not shown beside its "?"`).toBe(true);
  });

  it("is in a file the registry names, and every key is drawn in each file it names", () => {
    for (const p of PLACES) expect(HELP_LABELS[p.key as HelpTermKey]?.where ?? [], where(p)).toContain(p.file);
    for (const k of KEYS) for (const file of HELP_LABELS[k].where) expect(PLACES.some((p) => p.key === k && p.file === file), `${file} draws ${k}`).toBe(true);
  });
});

describe("the help's label registry", () => {
  // slice 52 (D-D3): the mapping panel's Status and Inputs; Status lists Statuses, then the module Four-eyes approval
  it("holds the twelve term labels of Łukasz's list, slice 51's relationship ends (D-C6), slice 52's Status and Inputs, slice 53's four (D-G7), slice 55's four (D-R5), slice 56's three (D-F5) and slice 57's three (D-V5, led by a guide: chapter H has no terms) and slice 58's three (D-J5, InfoCatalog's drawer, led by guides too) and slice 59's two (D-K5, the People tab and Settings, led by guides) and slice 61's one (D-S9, the model export's title, led by a guide) and slice 62's one (AC-7, the model import's title, led by a guide), each led by a term topic, every topic existing", () => {
    expect(TERM_KEYS.map((k) => HELP_TERMS[k].label)).toEqual([
      "How the value is carried",
      // slice 53 (D-H10): InfoCube's dimensional mapping panel's own
      "How the value is carried",
      "Status",
      "Inputs",
      "Reads from the logical model",
      "Calculated from",
      "Flags",
      "Copied from",
      "Fact type",
      // slice 53 (D-G7)
      "Factless fact",
      "Aggregate of",
      "Kind",
      "Grain",
      "Measure",
      "Additivity",
      "History",
      "Role of ",
      "Role at the ",
      "Unknown member",
      // slice 55 (D-R5): a requirement's Kind, Part of and Coverage; an element's Requirements
      "Kind",
      "Part of",
      "Coverage",
      "Requirements",
      // slice 56 (D-F5): a frame's Stands for, a note's Attached to, an element's Labels
      "Stands for",
      "Attached to",
      "Labels",
      // slice 57 (D-V5, D-T5): InfoDocumenter's editor; chapter H's topics are guides (D-V1)
      "Model state",
      "Mappings included",
      "Language of the document",
      // slice 58 (D-J5, D-T3): InfoCatalog's drawer; chapter J's topics are guides (D-J1)
      "Lineage",
      "Responsibility",
      "Completeness",
      // slice 59 (D-K5, D-T3): the People table's Role and Settings' Documentation language; chapter K's are guides (D-K1)
      "Role",
      "Documentation language",
      // slice 61 (D-S9): the model export dialog's title, a prefix led by chapter A's guide
      "Export the model of ",
      // slice 62 (AC-7): the model import dialog's title, a prefix led by chapter C's guide
      "Import a model onto ",
      // slice 63 (N10): the conventions tab's box, led by its guide
      "Naming rules",
      // slice 64 (D-T12): «Add context…»'s dialog title, a prefix led by chapter F's guide
      "Add the context of ",
      // slice 66 (D-S9): the project home's section, led by chapter A's guide
      "Not finished yet",
      // slice 65: the tokens dialog and the Settings box, led by chapter K's guide
      "Access tokens",
      "Agent access (read)",
      // slice 70: the chat's window and its dialog, led by the chapter's guide about the chat
      "Agent",
      "Provider and key",
    ]);
    const GUIDE_LED: readonly string[] = ["modelState", "mappingsIncluded", "docLanguage", "lineage", "responsibility", "completeness", "personRole", "workspaceLanguage", "modelExport", "modelImport", "namingRules", "addContext", "unfinished", "accessTokens", "agentAccess", "askAgent", "providerKey"];
    for (const k of TERM_KEYS) {
      expect(HELP_TERMS[k].topics.length, k).toBeGreaterThan(0);
      expect(HELP_TOPICS.find((t) => t.id === HELP_TERMS[k].topics[0])?.kind, k).toBe(GUIDE_LED.includes(k) ? "guide" : "term");
      for (const id of HELP_TERMS[k].topics) expect(HELP_TOPICS.some((t) => t.id === id), `${k}: ${id}`).toBe(true);
    }
  });

  it("holds the six module and feature places (AC-2 as amended), each with its module's topic", () => {
    expect(MODULE_KEYS.map((k) => [HELP_MODULES[k].label, HELP_MODULES[k].topics])).toEqual([
      ["Data Vault 2.0 mode", ["m_dv2"]],
      ["Four-eyes approval", ["m_foureyes"]],
      ["InfoCube", ["m_infocube"]],
      ["InfoDocumenter", ["m_infodoc"]],
      ["Baselines (", ["m_baselines"]],
      ["InfoCatalog", ["m_infocatalog"]],
    ]);
    for (const k of MODULE_KEYS) for (const id of HELP_MODULES[k].topics) expect(HELP_TOPICS.find((t) => t.id === id)?.kind, `${k}: ${id}`).toBe("module");
  });

  it("matches a label only as registered", () => {
    expect(termMatches("carried", "How the value is carried")).toBe(true);
    expect(termMatches("carried", "How the value is moved")).toBe(false);
    expect(termMatches("roleOf", "Role of Dim Station")).toBe(true);
    expect(termMatches("roleOf", "Role of ")).toBe(false);
    expect(termMatches("roleOf", "Role at the right end")).toBe(false);
    // slice 51 (D-C6): a relationship to itself's ends, and the logical roles topic first
    expect(termMatches("roleAtEnd", "Role at the top end")).toBe(true);
    expect(termTopics("roleAtEnd", "Role at the right end").map((t) => t.id)).toEqual(["c_self"]);
    expect(termTopics("roleOf", "Role of Station").map((t) => t.id)).toEqual(["c_roles", "roles"]);
    expect(termMatches("baselines", "Baselines (3)")).toBe(true);
    expect(termMatches("baselines", "Baselines")).toBe(false);
    expect(termMatches("infoCube", "InfoCube")).toBe(true);
    expect(termTopics("carried", "How the value is carried").map((t) => t.id)).toEqual(["direct", "transform"]);
    expect(termTopics("history", "Kind")).toEqual([]);
  });
});

describe("the help backlog (docs/help/README.md)", () => {
  it("lists every topic still to come under its chapter's help slice, and every active topic", () => {
    const readme = readFileSync("docs/help/README.md", "utf8").replace(/\r\n/g, "\n");
    for (const [chapter, soon] of Object.entries(HELP_SOON)) {
      const head = `### ${chapter}. ${HELP_CHAPTERS[chapter as keyof typeof HELP_CHAPTERS]} (${soon!.slice}, ${soon!.titles.length})\n`;
      expect(readme, head).toContain(head);
      const section = readme.slice(readme.indexOf(head), readme.indexOf("\n###", readme.indexOf(head) + 1));
      for (const title of soon!.titles) expect(section, `${chapter}: ${title}`).toContain(`\n- ${title}\n`);
    }
    for (const t of HELP_TOPICS) expect(readme, t.id).toContain(`| ${t.title} | ${t.kind} | \`${t.id}\` |`);
  });
});

describe("the label reader", () => {
  it("reads a renamed label as what it now shows, and follows constants, calls, tuples and conditionals", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "help-labels-"));
    writeFileSync(
      path.join(dir, "probe.tsx"),
      [
        'const WORDS = { flag: "Unknown member" } as const;',
        "const role = (self: boolean, name: string) => (self ? `Role at the top end` : `Role of ${name}`);",
        "export function A({ n }: { n: number }) {",
        "  return (<>",
        '    <Field label="How the value is moved" help="carried" />',
        '    <Fold title={role(false, "x")} help="roleOf" />',
        "    <div>{WORDS.flag}<HelpTerm term=\"unknownMember\" label={WORDS.flag} /></div>",
        "    <div><label>Four eyes</label><HelpTerm term=\"fourEyes\" label=\"Four-eyes approval\" /></div>",
        "    {([[\"baselines\", `Baselines (${n})`]] as const).map(([key, label]) => <span key={key}>{label}{key === \"baselines\" && <HelpTerm term=\"baselines\" label={label} />}</span>)}",
        "  </>);",
        "}",
      ].join("\n"),
    );
    try {
      const got = helpPlaces(dir).map((p) => [p.key, p.texts.map((t) => [t.text, t.open]), p.besideLabel]);
      expect(got).toEqual([
        ["carried", [["How the value is moved", false]], undefined],
        ["roleOf", [["Role at the top end", false], ["Role of ", true]], undefined],
        ["unknownMember", [["Unknown member", false]], true],
        ["fourEyes", [["Four-eyes approval", false]], false],
        ["baselines", [["Baselines (", true]], true],
      ]);
      expect(readsAs({ text: "How the value is moved", open: false }, "How the value is carried", false)).toBe(false);
      expect(readsAs({ text: "Role of ", open: true }, "Role of ", true)).toBe(true);
      expect(readsAs({ text: "Role of ", open: false }, "Role of ", true)).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
