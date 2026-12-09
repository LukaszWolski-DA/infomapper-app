// Slice 48, steps 4a and 4b (AC-1, AC-2): the "?" registry. Every key names topics that exist (a term's terms, a module's
// modules); a label reads as registered only as written ("Role of …" and "Baselines (…)" by their start); each file the
// registry names draws the label with the key.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HELP_LABELS, HELP_MODULES, HELP_TERMS, termMatches, termTopics, type HelpTermKey } from "@/domain/help/terms";
import { HELP_TOPICS } from "@/domain/help/topics";

const TERM_KEYS = Object.keys(HELP_TERMS) as (keyof typeof HELP_TERMS)[];
const MODULE_KEYS = Object.keys(HELP_MODULES) as (keyof typeof HELP_MODULES)[];
const KEYS = Object.keys(HELP_LABELS) as HelpTermKey[];

describe("the help's label registry", () => {
  it("holds the twelve term labels of Łukasz's list, each with term topics that exist", () => {
    expect(TERM_KEYS.map((k) => HELP_TERMS[k].label)).toEqual([
      "How the value is carried",
      "Reads from the logical model",
      "Calculated from",
      "Flags",
      "Copied from",
      "Fact type",
      "Grain",
      "Measure",
      "Additivity",
      "History",
      "Role of ",
      "Unknown member",
    ]);
    for (const k of TERM_KEYS) {
      expect(HELP_TERMS[k].topics.length, k).toBeGreaterThan(0);
      for (const id of HELP_TERMS[k].topics) expect(HELP_TOPICS.find((t) => t.id === id)?.kind, `${k}: ${id}`).toBe("term");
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
    expect(termMatches("baselines", "Baselines (3)")).toBe(true);
    expect(termMatches("baselines", "Baselines")).toBe(false);
    expect(termMatches("infoCube", "InfoCube")).toBe(true);
    expect(termTopics("carried", "How the value is carried").map((t) => t.id)).toEqual(["direct", "transform"]);
    expect(termTopics("history", "Kind")).toEqual([]);
  });

  it("is drawn by the files it names, with the key next to the label", () => {
    for (const k of KEYS) {
      for (const file of HELP_LABELS[k].where) {
        const text = readFileSync(file, "utf8");
        expect(text.includes(`help="${k}"`) || text.includes(`term="${k}"`), `${file} names ${k}`).toBe(true);
      }
    }
  });
});
