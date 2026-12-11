// The help's inline marks (fix/help-1-content, Q1): a topic's text is plain text with three marks the page draws, never
// HTML: `label` (an exact label of the app), «message» (an exact message of the app) and ⟦code⟧ (a rule, a formula,
// a column or a value as written). Everything else is text, rendered escaped as every text of the app. Pure.

export type HelpRunKind = "text" | "label" | "message" | "code";

export interface HelpRun {
  readonly kind: HelpRunKind;
  readonly text: string;
}

const OPEN: Readonly<Record<string, { close: string; kind: Exclude<HelpRunKind, "text"> }>> = {
  "`": { close: "`", kind: "label" },
  "«": { close: "»", kind: "message" },
  "⟦": { close: "⟧", kind: "code" },
};

/**
 * The runs of a text, in order. A mark opened and never closed, an empty mark, or a mark opened inside another is an
 * error (`helpMarkError`, which the help test asks of every topic); here such a text is read as plain text from there on.
 */
export function helpRuns(text: string): HelpRun[] {
  const runs: HelpRun[] = [];
  let plain = "";
  let i = 0;
  while (i < text.length) {
    const mark = OPEN[text[i]!];
    const end = mark ? text.indexOf(mark.close, i + 1) : -1;
    if (!mark || end <= i + 1) {
      plain += text[i];
      i++;
      continue;
    }
    if (plain) runs.push({ kind: "text", text: plain });
    plain = "";
    runs.push({ kind: mark.kind, text: text.slice(i + 1, end) });
    i = end + 1;
  }
  if (plain) runs.push({ kind: "text", text: plain });
  return runs;
}

/** Why a text's marks are wrong, or null: every mark closed, none empty, none inside another. */
export function helpMarkError(text: string): string | null {
  let open: { close: string; at: number } | null = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (open) {
      if (c === open.close) {
        if (i === open.at + 1) return `an empty mark at ${open.at}`;
        open = null;
      } else if (OPEN[c]) return `a mark inside another at ${i}`;
      else if (c === "»" || c === "⟧") return `a closing mark without its opening at ${i}`;
      continue;
    }
    if (OPEN[c]) open = { close: OPEN[c]!.close, at: i };
    else if (c === "»" || c === "⟧") return `a closing mark without its opening at ${i}`;
  }
  return open ? `a mark opened at ${open.at} and never closed` : null;
}

/** The text without its marks (the popover, a title). */
export const helpPlain = (text: string): string => helpRuns(text).map((r) => r.text).join("");
