// The "?" next to a term (slice 48, step 4a; AC-1; prototype 13b's `TERMS`, with Łukasz's step 1 corrections): one
// registry from a panel's label to the help topics it explains. A panel piece names its key (`help` on `Field` and
// `Fold`, `HelpTerm` beside a toggle or a note) and draws the "?" only while its own label still reads as registered,
// so a renamed label loses its "?" instead of explaining the wrong thing. `where` names the files that draw each label:
// step 5's help test checks that each still holds it and that every topic named exists.

import { HELP_TOPICS } from "./topics";

export interface HelpTerm {
  /** The label as the panel shows it; with `prefix`, its start ("Role of …" with the entity's name after it). */
  readonly label: string;
  readonly prefix?: true;
  /** The topics the "?" explains, in order. */
  readonly topics: readonly string[];
  /** The files that draw the label with this key. */
  readonly where: readonly string[];
}

export const HELP_TERMS = {
  carried: { label: "How the value is carried", topics: ["direct", "transform"], where: ["src/app/_panels/mapping-panel.tsx", "src/modules/infocube/app/mapping-panel.tsx"] },
  readsFrom: { label: "Reads from the logical model", topics: ["inputs"], where: ["src/modules/infocube/app/mapping-panel.tsx"] },
  calculatedFrom: { label: "Calculated from", topics: ["calc"], where: ["src/app/_panels/calculation-section.tsx"] },
  flags: { label: "Flags", topics: ["keys"], where: ["src/app/_panels/attribute-panel.tsx"] },
  copiedFrom: { label: "Copied from", topics: ["keys"], where: ["src/app/_panels/attribute-panel.tsx"] },
  factType: { label: "Fact type", topics: ["fact"], where: ["src/modules/infocube/app/sections.tsx"] },
  grain: { label: "Grain", topics: ["fact"], where: ["src/modules/infocube/app/sections.tsx"] },
  measure: { label: "Measure", topics: ["measures"], where: ["src/modules/infocube/app/sections.tsx"] },
  additivity: { label: "Additivity", topics: ["measures"], where: ["src/modules/infocube/app/sections.tsx"] },
  history: { label: "History", topics: ["scd"], where: ["src/modules/infocube/app/sections.tsx"] },
  roleOf: { label: "Role of ", prefix: true, topics: ["roles"], where: ["src/app/_panels/relationship-panel.tsx"] },
  unknownMember: { label: "Unknown member", topics: ["unknown"], where: ["src/modules/infocube/app/sections.tsx"] },
} as const satisfies Readonly<Record<string, HelpTerm>>;

export type HelpTermKey = keyof typeof HELP_TERMS;

/** Whether a label reads as the registry's text for `key` (the whole text, or its start for a prefix). */
export function termMatches(key: HelpTermKey, label: string): boolean {
  const term: HelpTerm = HELP_TERMS[key];
  return term.prefix ? label.startsWith(term.label) && label.length > term.label.length : label === term.label;
}

/** The topics of a label's "?": its key's while the label matches, else none (no "?"). */
export function termTopics(key: HelpTermKey, label: string) {
  if (!termMatches(key, label)) return [];
  return HELP_TERMS[key].topics.map((id) => HELP_TOPICS.find((t) => t.id === id)).filter((t) => t !== undefined);
}
