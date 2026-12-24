// What a rule's SQL text says that is certainly a mistake (slice 66, D-T8; C5): two findings only, since the app does not
// know the target platform and a rule may be in plain words.
//   - A searched CASE with a bare value: `CASE WHEN x = -1 THEN 1 WHEN 0 THEN 0 END` (every WHEN needs a condition).
//   - `CASE(x AS int)` where `CAST(` was meant.
// The reader skips strings, quoted names and comments, and follows nested CASE and brackets. Pure.

export type RuleProblem = { t: "bareWhen"; value: string } | { t: "caseCast" };

type Token = { t: "word" | "number" | "string" | "mark"; text: string };

/** Strings, quoted names and comments first; a lone quote (an apostrophe in plain words) is a mark. */
const TOKENS = /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^']|'')*'|"(?:[^"]|"")*"|\[[^\]\n]*\]|`[^`\n]*`|\d+(?:\.\d+)?|[\p{L}_@#$][\p{L}\p{N}_@#$]*|\S/gu;

function tokensOf(text: string): Token[] {
  const out: Token[] = [];
  for (const [s] of text.matchAll(TOKENS)) {
    if (s.startsWith("--") || (s.startsWith("/*") && s.length > 2)) continue;
    if (s.length > 1 && s[0] === "'") out.push({ t: "string", text: s });
    else if (/^\d/.test(s)) out.push({ t: "number", text: s });
    // a quoted name is a word that is never a keyword
    else if (s.length > 1 && /^["[`]/.test(s)) out.push({ t: "word", text: s });
    else out.push({ t: /^[\p{L}_@#$]/u.test(s) ? "word" : "mark", text: s });
  }
  return out;
}

/** Types a CAST names; `CASE(same as before)` in plain words names none. */
const CAST_TYPES = new Set(
  "bigint binary bit bool boolean char character clob date datetime datetime2 datetimeoffset decimal double float int integer interval json money nchar number numeric nvarchar real smallint string text time timestamp timestamptz tinyint uniqueidentifier uuid varbinary varchar varchar2".split(" "),
);

/**
 * What either mistake must hold: a bracket right after CASE, or a value right after WHEN; a comment may stand between
 * two words, so a text with one is read. Most rules, and most that have a CASE, hold none of it and are not read apart.
 */
const MAY_BE_WRONG = /case\s*\(|when\s*[-+]?\s*['\d]|--|\/\*/i;

/** The first mistake of a rule's text, or null. */
export function ruleProblem(rule: string | null | undefined): RuleProblem | null {
  if (!rule || !MAY_BE_WRONG.test(rule) || !/case/i.test(rule)) return null;
  const tokens = tokensOf(rule);
  const is = (i: number, word: string) => tokens[i]?.t === "word" && tokens[i]!.text.toLowerCase() === word;
  const mark = (i: number, text: string) => tokens[i]?.t === "mark" && tokens[i]!.text === text;

  /** `CASE ( … AS type … )` without a WHEN after it. */
  const castAt = (i: number): boolean => {
    if (!mark(i + 1, "(")) return false;
    let depth = 0, as = false;
    for (let k = i + 1; k < tokens.length; k++) {
      if (mark(k, "(")) depth++;
      else if (mark(k, ")")) {
        if (--depth === 0) return as && !is(k + 1, "when");
      } else if (depth === 1 && is(k, "as") && tokens[k + 1]?.t === "word" && CAST_TYPES.has(tokens[k + 1]!.text.toLowerCase())) as = true;
    }
    return false;
  };

  // the open CASEs, innermost last: whether each is searched (CASE WHEN)
  const open: boolean[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (is(i, "case")) {
      if (castAt(i)) return { t: "caseCast" };
      open.push(is(i + 1, "when"));
    } else if (is(i, "end")) open.pop();
    else if (is(i, "when") && open.at(-1)) {
      const sign = mark(i + 1, "-") || mark(i + 1, "+") ? 1 : 0;
      const value = tokens[i + 1 + sign];
      if (value && (value.t === "number" || (value.t === "string" && !sign)) && is(i + 2 + sign, "then")) return { t: "bareWhen", value: `${sign ? tokens[i + 1]!.text : ""}${value.text}` };
    }
  }
  return null;
}
