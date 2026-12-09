// Slice 48, step 4a (AC-1): the "?" registry. Every key names topics that exist (terms, with their texts); a label reads as
// registered only as written ("Role of …" by its start); each file the registry names draws the label with the key.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HELP_TERMS, termMatches, termTopics, type HelpTermKey } from "@/domain/help/terms";
import { HELP_TOPICS } from "@/domain/help/topics";

const KEYS = Object.keys(HELP_TERMS) as HelpTermKey[];

describe("the help's term registry", () => {
  it("holds the twelve labels of Łukasz's list, each with topics that exist", () => {
    expect(KEYS.map((k) => HELP_TERMS[k].label)).toEqual([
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
    for (const k of KEYS) {
      expect(HELP_TERMS[k].topics.length, k).toBeGreaterThan(0);
      for (const id of HELP_TERMS[k].topics) expect(HELP_TOPICS.find((t) => t.id === id)?.kind, `${k}: ${id}`).toBe("term");
    }
  });

  it("matches a label only as registered", () => {
    expect(termMatches("carried", "How the value is carried")).toBe(true);
    expect(termMatches("carried", "How the value is moved")).toBe(false);
    expect(termMatches("roleOf", "Role of Dim Station")).toBe(true);
    expect(termMatches("roleOf", "Role of ")).toBe(false);
    expect(termMatches("roleOf", "Role at the right end")).toBe(false);
    expect(termTopics("carried", "How the value is carried").map((t) => t.id)).toEqual(["direct", "transform"]);
    expect(termTopics("history", "Kind")).toEqual([]);
  });

  it("is drawn by the files it names, with the key next to the label", () => {
    for (const k of KEYS) {
      for (const file of HELP_TERMS[k].where) {
        const text = readFileSync(file, "utf8");
        expect(text.includes(`help="${k}"`) || text.includes(`term="${k}"`), `${file} names ${k}`).toBe(true);
      }
    }
  });
});
