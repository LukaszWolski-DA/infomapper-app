// The labels a help topic names (fix/help-1-content, Q7): every `label` mark of every topic is a text the app's source
// holds (a JSX text, a string or a template's fixed part, outside the help's own files and the tests), so a renamed
// label fails here before a topic tells the reader to press a button that is gone. A label the app builds at run time
// (a count, a name in it) is matched by its pattern in `BUILT`, each with where it is built. Messages («…») and code
// (⟦…⟧) are not checked here: messages are checked by hand in each slice's click-through, code is the example's data.
// chore/help-labels-test-speed: every label is looked up in one pass over the source (`presentIn`, the same answer as
// `includes` for each), not one scan of the whole of `src` per label, which grew with each topic and passed Vitest's 5 s
// limit once on a busy CI runner (5.6 s).

import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { helpRuns } from "@/domain/help/inline";
import { HELP_TOPICS, type HelpTopic } from "@/domain/help/topics";
import { presentIn } from "./lib/substring-index";

/** Labels the app builds at run time: the shown label, the fixed text the source holds, and where it is built. */
const BUILT: readonly { shown: RegExp; source: string; where: string }[] = [
  { shown: /^Baselines \((n|\d+)\)$/, source: "Baselines (", where: "src/app/w/[workspaceId]/page.tsx" },
  { shown: /^People \((n|\d+)\)$/, source: "People (", where: "src/app/w/[workspaceId]/page.tsx" },
  { shown: /^Documentation \((\d+)\)$/, source: "Documentation (", where: "src/modules/infodocumenter/app/tab.tsx (TAB_TEXTS.label)" },
  { shown: /^Paste attribute “…”$/, source: "Paste attribute “", where: "src/app/_panels/canvas-host.tsx" },
  { shown: /^Role of Dim Station$/, source: "Role of ", where: "src/app/_panels/relationship-panel.tsx" },
  { shown: /^Key in Fact Rental$/, source: "Key in ", where: "src/modules/infocube/app/sections.tsx" },
  { shown: /^Back \(Alt\+←\)$/, source: "Back", where: "src/app/_components/history-nav.tsx (its title with the key)" },
  { shown: /^Forward \(Alt\+→\)$/, source: "Forward", where: "src/app/_components/history-nav.tsx" },
  // slice 50: the wizard's last button and a system panel's re-import, with the system's name
  { shown: /^Import into \{system\}$/, source: "Import into {name}", where: "src/app/_panels/import/import-wizard.tsx" },
  { shown: /^Re-import \{system\}…$/, source: "Re-import {s.name}…", where: "src/app/_panels/system-panel.tsx" },
  // slice 51: a concept's menu item and a relationship's cardinality fields, with the concept's and the entity's names
  { shown: /^New entity in \{concept\}$/, source: "New entity in {c.name}", where: "src/app/_panels/left-panel.tsx" },
  { shown: /^At the \{entity\} end$/, source: "`At the ${from} end`", where: "src/app/_panels/relationship-panel.tsx" },
  { shown: /^Role of \{entity\}$/, source: "Role of ", where: "src/app/_panels/relationship-panel.tsx" },
  { shown: /^Role at the (right|top) end$/, source: "`Role at the ${", where: "src/app/_panels/relationship-panel.tsx (roleLabel)" },
  // slice 52 (D-T5): the mapping panel's other sources of the attribute, and the drop choice's "add to" with the inputs
  { shown: /^Other sources for \w+$/, source: "`Other sources for ${attribute.name}`", where: "src/app/_panels/mapping-panel.tsx" },
  { shown: /^Add to mapping (\{inputs\}|…)$/, source: "`Add to mapping ${inputsLabel(", where: "src/app/_panels/map-column.tsx" },
  // slice 55: a requirement row's card icon in an element's panel, its name with the requirement's key
  { shown: /^Place \{key\}'s card$/, source: "`Place ${r.key}'s card`", where: "src/app/_panels/requirements-section.tsx" },
  // slice 56: the concept frame's question, its two answers with the concepts' names
  { shown: /^Move to \{concept\}$/, source: "`Move to ${to}`", where: "src/domain/canvas/frame-data.ts (conceptAsk)" },
  { shown: /^Keep in \{concept\}$/, source: "`Keep in ${from}`", where: "src/domain/canvas/frame-data.ts (conceptAsk)" },
  // slice 64: «Add context…»'s button, with the number of cards
  { shown: /^Add \{n\} cards$/, source: "`Add ${n} ${n === 1 ? \"card\" : \"cards\"}`", where: "src/domain/model/context.ts (CONTEXT_TEXTS.add)" },
];

function sourceText(): string {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) && !full.includes(path.join("src", "domain", "help"))) files.push(full);
    }
  };
  walk(path.resolve("src"));
  return files.map((f) => readFileSync(f, "utf8")).join("\n");
}

const labelsOf = (t: HelpTopic): string[] => {
  const texts = [t.problem, t.callout.text, ...t.how.flatMap((s) => (typeof s === "string" ? [s] : [s.text, ...s.items])), t.exampleIntro ?? "", ...t.walk.flatMap((w) => [w.do, w.see]), ...(t.rules ?? []).flatMap((r) => [r.when, r.what]), ...t.notes.flatMap((n) => [n.title, n.text])];
  return texts.flatMap((x) => helpRuns(x).filter((r) => r.kind === "label").map((r) => r.text));
};

describe("the labels the help's topics name", () => {
  const source = sourceText();

  it("are each in the app's source, or built at run time by a known pattern", () => {
    // each label, or the fixed text of a label built at run time, is a needle looked for in the source
    const asked = HELP_TOPICS.flatMap((t) => [...new Set(labelsOf(t))].map((label) => ({ topic: t.id, label, needle: BUILT.find((b) => b.shown.test(label))?.source ?? label })));
    const present = presentIn(source, asked.map((a) => a.needle));
    const missing = asked.filter((a) => !present.has(a.needle)).map((a) => `${a.topic}: ${a.label}`);
    expect(missing).toEqual([]);
  });

  it("reads a label that is gone as missing", () => {
    expect(source.includes("A button nobody has")).toBe(false);
    expect(source.includes("Search names and fields")).toBe(true);
    // the one pass answers the same
    expect(presentIn(source, ["A button nobody has", "Search names and fields"])).toEqual(new Set(["Search names and fields"]));
  });
});
