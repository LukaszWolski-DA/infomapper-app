// Slice 70 (Q1): a document keeps the policy it was loaded with, and the chat's page is the only one whose policy lets the
// browser reach the AI provider. So its code must have no way to another page in the same document: no `next/link`, no
// router, no server action (an answer may carry a redirect), in none of the files it loads, however deep. Here the
// imports are read; S70-06 checks it in a browser.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const PAGE = "src/app/w/[workspaceId]/ask";
/** What the browser gets of the page: its components, and its own «not found» and error pages. The page itself runs on the server. */
const ROOTS = [...readdirSync("src/app/_chat").map((f) => `src/app/_chat/${f}`), `${PAGE}/not-found.tsx`, `${PAGE}/error.tsx`, `${PAGE}/start-page-link.tsx`];

function fileOf(from: string, name: string): string | null {
  const base = name.startsWith("@/") ? `src/${name.slice(2)}` : name.startsWith(".") ? path.posix.join(path.posix.dirname(from), name) : null;
  if (!base) return null;
  const found = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((p) => /\.tsx?$/.test(p) && existsSync(p));
  if (!found) throw new Error(`${from} imports ${name}, which this test cannot find`);
  return found;
}

/** Every file the roots load, with what each takes from Next.js; imports of types only are gone from the browser's code. */
function loaded(roots: readonly string[]) {
  const seen = new Map<string, string[]>();
  const queue = [...roots];
  for (let file = queue.pop(); file; file = queue.pop()) {
    if (seen.has(file)) continue;
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const names: string[] = [];
    const visit = (n: ts.Node): void => {
      const from = (ts.isImportDeclaration(n) && !n.importClause?.isTypeOnly) || (ts.isExportDeclaration(n) && !n.isTypeOnly) ? n.moduleSpecifier : ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword ? n.arguments[0] : undefined;
      if (from && ts.isStringLiteral(from)) names.push(from.text);
      ts.forEachChild(n, visit);
    };
    visit(source);
    seen.set(file, names.filter((n) => /^next(\/|$)/.test(n)));
    for (const n of names) {
      const next = fileOf(file, n);
      if (next) queue.push(next);
    }
  }
  return seen;
}

describe("the chat's page has no way to another page in its document (slice 70)", () => {
  const files = loaded(ROOTS);

  it("reads the files it says", () => {
    expect([...files.keys()]).toEqual(expect.arrayContaining(["src/app/_chat/chat-window.tsx", "src/ui/chat-store.ts", "src/ui/components/dialog.tsx", "src/app/_components/error-message.tsx"]));
    // the check itself finds what it looks for
    expect(loaded(["src/app/not-found.tsx"]).get("src/app/not-found.tsx")).toEqual(["next/link"]);
  });

  it("loads nothing of Next.js", () => {
    expect([...files].filter(([, next]) => next.length)).toEqual([]);
  });

  it("loads no server action", () => {
    expect([...files.keys()].filter((f) => /^\s*(\/\/.*\n\s*)*["']use server["']/.test(readFileSync(f, "utf8")) || f.includes("_actions/"))).toEqual([]);
  });

  it("reaches the provider from one file, and never through its server", () => {
    const [sdk, app] = [/@anthropic-ai\/sdk/, /\bfetch\(/].map((p) => [...files.keys()].filter((f) => f.startsWith("src/app/_chat/") && p.test(readFileSync(f, "utf8"))));
    expect(sdk).toEqual(["src/app/_chat/anthropic.ts"]);
    expect(app).toEqual(["src/app/_chat/read-tool.ts"]);
  });

  it("never lets a fetch, an address or the browser's other stores touch the key: only its own files know it", () => {
    const known = [...files.keys()].filter((f) => /ConnectedKey|StoredKey/.test(readFileSync(f, "utf8")));
    expect(known.sort()).toEqual(["src/app/_chat/chat-key.ts", "src/app/_chat/key-dialog.tsx", "src/ui/chat-store.ts"]);
    for (const f of known) expect(readFileSync(f, "utf8"), f).not.toMatch(/\bfetch\(|localStorage|sessionStorage|console\.|history\.|location\b|document\.cookie/);
  });
});
