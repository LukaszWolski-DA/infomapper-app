// D-102's type rule held by the source (fix/12px-rest): no `.tsx`, `.ts` or `.css` file of `src` sets a text size under
// 12 px (a Tailwind `text-[…]` class, an inline `fontSize`, a CSS `font-size` or a `--text-…` token), except what
// EXCEPTIONS names, each with its reason. `npm run ui:check` measures the screens it opens; this reads every file, so a
// screen no check opens holds the rule too. The rules are tests/lib/text-size.ts; probes it must find are checked in memory.
//
// An exception is the file and what it sets: a CSS rule's selector and property, or a source file's class or inline size.
// The test fails when a file sets a size under 12 px outside them, and when an exception no longer matches anything.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { smallTextsIn } from "./lib/text-size";

const ZOOM = "a canvas card's text: it scales with the canvas's zoom (D-102 leaves it out)";
const NOTE = "a note's text on the canvas: it scales with the canvas's zoom (D-102 leaves it out)";
const BLOCK = "a collapsed frame's block on the canvas: it scales with the canvas's zoom (D-102 leaves it out)";
const REQ = "a requirement card on the canvas: it scales with the canvas's zoom (D-102 leaves it out)";
const LEGEND = "the generated document's legend, drawn in the document's own units (D-102 leaves generated documents out)";

const EXCEPTIONS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "src/app/_panels/entity-panel.tsx": {
    "text-[11px]": "the drag grip \"⋮⋮\" before an attribute (D-102's first named exception)",
  },
  "src/canvas/canvas.css": {
    ".im-canvas .react-flow__attribution font-size": "React Flow's attribution link (D-102's second named exception, kept as its licence asks)",
    ".im-canvas .c-l1 font-size": ZOOM,
    ".im-canvas .ib font-size": ZOOM,
    ".im-canvas .cov-t font-size": ZOOM,
    ".im-canvas .key font-size": ZOOM,
    ".im-canvas .tag font-size": ZOOM,
    ".im-canvas .dt font-size": ZOOM,
    ".im-canvas .nmark font-size": ZOOM,
    ".im-canvas .rmark font-size": ZOOM,
    ".im-canvas .src .dt font-size": ZOOM,
    ".im-canvas .st font-size": ZOOM,
    ".im-canvas .row .calc font-size": ZOOM,
    ".im-canvas .rq-card .rh font-size": REQ,
    ".im-canvas .rq-card .rf font-size": REQ,
    ".im-canvas .fblock .brow .nm.mono font-size": BLOCK,
    ".im-canvas .fblock .brow .dt font-size": BLOCK,
    ".im-canvas .nt-head font-size": NOTE,
    ".im-canvas .nt-head .nt-mark font-size": NOTE,
    ".im-canvas .nt-foot font-size": NOTE,
  },
  "src/modules/infocube/canvas/infocube.css": {
    ".im-canvas .row.meas .dt::before font-size": ZOOM,
  },
  "src/modules/infodocumenter/ui/document-html.tsx": {
    "fontSize 10": LEGEND,
    "fontSize 9": LEGEND,
    "fontSize 8": LEGEND,
    "fontSize 6": LEGEND,
  },
};

const files = () =>
  execFileSync("git", ["ls-files", "src/**/*.tsx", "src/**/*.ts", "src/**/*.css"], { encoding: "utf8" })
    .split("\n")
    .filter((f) => f && !/\.test\.tsx?$/.test(f));

describe("no text under 12 px in the source (D-102)", () => {
  const found = files().flatMap((f) => smallTextsIn(f, readFileSync(f, "utf8")).map((o) => ({ ...o, file: f })));

  it("no file sets a text size under 12 px outside the named exceptions", () => {
    const outside = found.filter((o) => !EXCEPTIONS[o.file]?.[o.key]).map((o) => `${o.file}:${o.line} ${o.px} px: ${o.text}`);
    expect(outside).toEqual([]);
  });

  it("every exception still matches a size in its file", () => {
    const stale = Object.entries(EXCEPTIONS).flatMap(([file, keys]) =>
      Object.keys(keys).filter((k) => !found.some((o) => o.file === file && o.key === k)).map((k) => `${file}: ${k}`),
    );
    expect(stale).toEqual([]);
  });

  it("finds every kind of size it reads, and leaves 12 px and relative sizes alone", () => {
    const keys = (file: string, src: string) => smallTextsIn(file, src).map((o) => `${o.key}=${o.px}`);
    expect(keys("a.tsx", `<span className="mb-1 text-[11.5px] text-im-ink-3" />`)).toEqual(["text-[11.5px]=11.5"]);
    expect(keys("a.ts", `export const X = "px-1 text-[0.7rem]";`)).toEqual(["text-[0.7rem]=11.2"]);
    expect(keys("a.tsx", `<i style={{ fontSize: 11 }} /><text fontSize="9" /><b style={{ fontSize: "10px" }} />`)).toEqual([
      "fontSize 11=11",
      "fontSize 9=9",
      "fontSize 10px=10",
    ]);
    expect(keys("a.css", `/* font-size: 9px */\n.a .b { color: red; font-size: 11px }\n@theme { --text-tiny: 10px; }`)).toEqual([
      ".a .b font-size=11",
      "@theme --text-tiny=10",
    ]);
    expect(keys("a.css", `.a { font-size: 8pt }`)).toEqual([".a font-size=10.67"]);
    expect(keys("a.tsx", `<span className="text-[12px] text-[13px]" style={{ fontSize: 12 }} />`)).toEqual([]);
    expect(keys("a.css", `.a { font-size: 12px } .b { font-size: .9em } .c { font-size: 80% }`)).toEqual([]);
  });
});
