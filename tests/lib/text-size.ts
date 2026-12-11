// D-102's type rule by the source (fix/12px-rest): no text under 12 px. `ui:check` measures the screens it opens; this
// reads every source file, so a screen no check opens holds the rule too. Pure: the test gives a file's name and text.
//
// What it reads:
// - a Tailwind size class `text-[N…]` (px, rem as 16 px, pt as 4/3 px) in any `.tsx` or `.ts` file;
// - an inline size in a `.tsx` file: `fontSize: N`, `fontSize="N"`, `fontSize={N}` (a bare number is px);
// - a CSS `font-size` and a Tailwind theme token `--text-…` in a `.css` file, by its rule's selector.
// A size in `em` or `%` is relative to its parent and is not read.

export const MIN_PX = 12;

export interface SmallText {
  line: number;
  /** what the exceptions name: the class or the inline size for a source file, the rule's selector for CSS */
  key: string;
  px: number;
  text: string;
}

const UNIT: Record<string, number> = { px: 1, rem: 16, pt: 4 / 3, "": 1 };

const px = (n: string, unit: string) => Number(n) * (UNIT[unit] ?? 1);

const lineOf = (src: string, at: number) => src.slice(0, at).split("\n").length;

function sourceSizes(src: string): SmallText[] {
  const out: SmallText[] = [];
  const found = (at: number, key: string, size: number) => {
    if (size < MIN_PX) out.push({ line: lineOf(src, at), key, px: Math.round(size * 100) / 100, text: (src.split("\n")[lineOf(src, at) - 1] ?? "").trim() });
  };
  for (const m of src.matchAll(/(?<![\w-])text-\[(?:length:)?(\d*\.?\d+)(px|rem|pt)\]/g)) found(m.index, m[0], px(m[1]!, m[2]!));
  for (const m of src.matchAll(/\bfontSize\s*(?::|=)\s*\{?\s*["'`]?(\d*\.?\d+)(px|rem|pt)?(?![\w.%])/g)) found(m.index, `fontSize ${m[1]}${m[2] ?? ""}`, px(m[1]!, m[2] ?? ""));
  return out;
}

function cssSizes(src: string): SmallText[] {
  const out: SmallText[] = [];
  // comments blanked with spaces of the same length, so the places (and lines) stay
  const text = src.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
  for (const rule of text.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    const selector = rule[1]!.trim().replace(/\s+/g, " ");
    const bodyAt = rule.index + rule[0].indexOf("{") + 1;
    for (const d of rule[2]!.matchAll(/(font-size|--text-[\w-]+)\s*:\s*(\d*\.?\d+)(px|rem|pt)\b/g)) {
      const size = px(d[2]!, d[3]!);
      const at = bodyAt + d.index;
      if (size < MIN_PX) out.push({ line: lineOf(src, at), key: `${selector} ${d[1]}`, px: Math.round(size * 100) / 100, text: `${selector} { ${d[0]} }` });
    }
  }
  return out;
}

/** Every text size under 12 px in a file of `src`. */
export function smallTextsIn(file: string, src: string): SmallText[] {
  if (file.endsWith(".css")) return cssSizes(src);
  if (file.endsWith(".tsx") || file.endsWith(".ts")) return sourceSizes(src);
  return [];
}
