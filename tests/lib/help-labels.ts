// Slice 48, step 5 (AC-6): what the help test reads of the "?" places. It parses every `.tsx` file under `src/` with
// TypeScript's AST and finds each element that names a help key as a literal: `help="…"` on a piece that draws its own
// label (`Field` and `HelpTerm`'s `label`, `Fold`'s `title`, a tile's `name`) and `term="…"` on a `HelpTerm`. For each it
// reads the texts the label can show, as far as the source says them:
// - a string or a template (a template's text before its first placeholder, open at its end);
// - a conditional's two branches, an expression in parentheses;
// - a constant of the file or of another file under `src/`, or a part of one (`UNKNOWN_TEXTS.flag`, `CATALOG_TILE.name`,
//   `T.title` where `T` is `CHAT_TEXTS.key`);
// - a call of a function of the file or imported (`roleLabel(…)`: every text it can return);
// - a name given by a `.map` over an array of tuples (the workspace home's tabs: each tuple's text at that place).
// A `HelpTerm` stands beside the label it explains, so its label must also be shown next to it: the same literal as text
// in its parent element, or the same expression drawn there (`{label}`, `{p.name}`, another attribute).
// An expression the reader cannot follow is reported as unread, never as matching.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

/** A text a label can show: `open` when a placeholder follows it (the rest is known only at run time). */
export interface LabelText {
  readonly text: string;
  readonly open: boolean;
}

export interface HelpPlace {
  readonly file: string;
  readonly line: number;
  /** The element's tag: `Field`, `Fold`, `HelpTerm`, `Tile`. */
  readonly tag: string;
  readonly key: string;
  /** The label's source as written. */
  readonly source: string;
  /** Every text the label can show; empty when the reader could not follow it. */
  readonly texts: readonly LabelText[];
  /** For a `HelpTerm`: whether its label is shown in its parent element too. */
  readonly besideLabel?: boolean;
}

const ROOT = path.resolve(".");
const LABEL_ATTRIBUTES = ["label", "title", "name"] as const;

function rel(file: string): string {
  return path.relative(ROOT, file).replace(/\\/g, "/");
}

const sources = new Map<string, ts.SourceFile>();
function sourceOf(file: string): ts.SourceFile {
  let s = sources.get(file);
  if (!s) {
    s = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    sources.set(file, s);
  }
  return s;
}

function resolveModule(from: string, spec: string): string | undefined {
  const base = spec.startsWith("@/") ? path.join(ROOT, "src", spec.slice(2)) : spec.startsWith(".") ? path.resolve(path.dirname(from), spec) : undefined;
  if (!base) return undefined;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) if (existsSync(c) && c.match(/\.tsx?$/)) return c;
  return undefined;
}

/** The declaration a name refers to in `file`: a top-level variable or function, or the export of the file it is imported from. */
function declarationOf(file: string, name: string, depth = 0): { file: string; node: ts.Node } | undefined {
  if (depth > 5) return undefined;
  const sf = sourceOf(file);
  for (const st of sf.statements) {
    if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name) && d.name.text === name && d.initializer) return { file, node: d.initializer };
    if (ts.isFunctionDeclaration(st) && st.name?.text === name) return { file, node: st };
    if (ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier)) {
      const named = st.importClause?.namedBindings;
      if (named && ts.isNamedImports(named)) {
        for (const el of named.elements) {
          if (el.name.text !== name) continue;
          const target = resolveModule(file, st.moduleSpecifier.text);
          if (target) return declarationOf(target, (el.propertyName ?? el.name).text, depth + 1);
        }
      }
    }
  }
  return undefined;
}

function unwrap(e: ts.Expression): ts.Expression {
  while (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isSatisfiesExpression(e)) e = e.expression;
  return e;
}

/** What `a.b` or `a.b.c` stands for in a constant object, also through a constant that names a part of one (slice 70: the chat's words). */
function propertyOf(file: string, e: ts.PropertyAccessExpression, depth = 0): { file: string; node: ts.Expression } | undefined {
  if (depth > 5) return undefined;
  let of: { file: string; node: ts.Node } | undefined = { file, node: unwrap(e.expression) };
  for (let i = 0; of && i < 5 && !ts.isObjectLiteralExpression(of.node); i++) {
    const n: ts.Node = of.node;
    const next: { file: string; node: ts.Node } | undefined = ts.isIdentifier(n) ? declarationOf(of.file, n.text) : ts.isPropertyAccessExpression(n) ? propertyOf(of.file, n, depth + 1) : undefined;
    of = next && ts.isExpression(next.node) ? { file: next.file, node: unwrap(next.node) } : next;
  }
  if (!of || !ts.isObjectLiteralExpression(of.node)) return undefined;
  for (const p of of.node.properties) if (ts.isPropertyAssignment(p) && p.name.getText() === e.name.text) return { file: of.file, node: p.initializer };
  return undefined;
}

/** The texts an expression can show, as far as the source says them. */
export function textsOf(file: string, expr: ts.Node, depth = 0): LabelText[] {
  if (depth > 8) return [];
  const e = ts.isExpression(expr) ? unwrap(expr) : expr;
  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return [{ text: e.text, open: false }];
  if (ts.isTemplateExpression(e)) return [{ text: e.head.text, open: true }];
  if (ts.isConditionalExpression(e)) return [...textsOf(file, e.whenTrue, depth + 1), ...textsOf(file, e.whenFalse, depth + 1)];
  if (ts.isArrowFunction(e) || ts.isFunctionExpression(e) || ts.isFunctionDeclaration(e)) {
    if (!e.body) return [];
    if (!ts.isBlock(e.body)) return textsOf(file, e.body, depth + 1);
    const out: LabelText[] = [];
    const visit = (n: ts.Node) => {
      if (ts.isReturnStatement(n) && n.expression) out.push(...textsOf(file, n.expression, depth + 1));
      else if (!ts.isFunctionLike(n)) n.forEachChild(visit);
    };
    e.body.forEachChild(visit);
    return out;
  }
  if (ts.isCallExpression(e) && ts.isIdentifier(e.expression)) {
    const d = declarationOf(file, e.expression.text);
    return d ? textsOf(d.file, d.node, depth + 1) : [];
  }
  if (ts.isPropertyAccessExpression(e)) {
    const p = propertyOf(file, e);
    return p ? textsOf(p.file, p.node, depth + 1) : [];
  }
  if (ts.isIdentifier(e)) {
    const tuple = tupleTexts(file, e);
    if (tuple) return tuple;
    const d = declarationOf(file, e.text);
    return d ? textsOf(d.file, d.node, depth + 1) : [];
  }
  return [];
}

/** A name destructured from the tuples of `[[…], …].map(([a, b]) => …)`: each tuple's element at its place. */
function tupleTexts(file: string, id: ts.Identifier): LabelText[] | undefined {
  for (let n: ts.Node | undefined = id.parent; n; n = n.parent) {
    if (!(ts.isArrowFunction(n) || ts.isFunctionExpression(n))) continue;
    const param = n.parameters[0];
    if (!param || !ts.isArrayBindingPattern(param.name)) continue;
    const at = param.name.elements.findIndex((el) => ts.isBindingElement(el) && ts.isIdentifier(el.name) && el.name.text === id.text);
    if (at < 0) continue;
    const call = n.parent;
    if (!ts.isCallExpression(call) || !ts.isPropertyAccessExpression(call.expression) || call.expression.name.text !== "map") return [];
    const arr = unwrap(call.expression.expression);
    if (!ts.isArrayLiteralExpression(arr)) return [];
    return arr.elements.flatMap((t) => {
      const tu = unwrap(t);
      return ts.isArrayLiteralExpression(tu) && tu.elements[at] ? textsOf(file, tu.elements[at]!) : [];
    });
  }
  return undefined;
}

function attribute(el: ts.JsxOpeningLikeElement, name: string): ts.JsxAttribute | undefined {
  return el.attributes.properties.find((p): p is ts.JsxAttribute => ts.isJsxAttribute(p) && p.name.getText() === name);
}

function literalValue(a: ts.JsxAttribute | undefined): string | undefined {
  const init = a?.initializer;
  if (!init) return undefined;
  if (ts.isStringLiteral(init)) return init.text;
  if (ts.isJsxExpression(init) && init.expression && ts.isStringLiteral(unwrap(init.expression))) return (unwrap(init.expression) as ts.StringLiteral).text;
  return undefined;
}

/**
 * A key named as a literal, or as a conditional of two literals (slice 51: `help={self ? "roleAtEnd" : "roleOf"}` on the
 * relationship panel's role fields): each literal is a place of its own, read against the same label.
 */
function literalValues(a: ts.JsxAttribute | undefined): string[] {
  const one = literalValue(a);
  if (one !== undefined) return [one];
  const init = a?.initializer;
  if (!init || !ts.isJsxExpression(init) || !init.expression) return [];
  const e = unwrap(init.expression);
  if (!ts.isConditionalExpression(e)) return [];
  const [t, f] = [unwrap(e.whenTrue), unwrap(e.whenFalse)];
  return ts.isStringLiteral(t) && ts.isStringLiteral(f) ? [t.text, f.text] : [];
}

function valueExpr(a: ts.JsxAttribute | undefined): ts.Expression | undefined {
  const init = a?.initializer;
  if (!init) return undefined;
  if (ts.isStringLiteral(init)) return init;
  if (ts.isJsxExpression(init) && init.expression) return init.expression;
  return undefined;
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** Whether a `HelpTerm`'s label is shown in its parent element too: its literal as text, or its expression drawn there. */
function shownBeside(helpTerm: ts.JsxSelfClosingElement, label: ts.Expression): boolean {
  let parent: ts.Node = helpTerm.parent;
  while (!ts.isJsxElement(parent) && !ts.isJsxFragment(parent) && parent.parent) parent = parent.parent;
  const literal = ts.isStringLiteral(unwrap(label)) ? (unwrap(label) as ts.StringLiteral).text : undefined;
  const source = unwrap(label).getText();
  let found = false;
  const visit = (n: ts.Node) => {
    if (found || n === helpTerm) return;
    if (literal !== undefined) {
      if (ts.isJsxText(n) && squash(n.text).includes(literal)) found = true;
      if (ts.isJsxExpression(n) && n.expression && ts.isStringLiteral(n.expression) && n.expression.text.includes(literal)) found = true;
    } else if (ts.isJsxExpression(n) && n.expression && unwrap(n.expression).getText() === source) {
      found = true;
    }
    n.forEachChild(visit);
  };
  parent.forEachChild(visit);
  return found;
}

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? tsxFiles(p) : d.name.endsWith(".tsx") ? [p] : [];
  });
}

/** Every "?" place in `src/` that names its key as a literal. */
export function helpPlaces(dir = path.join(ROOT, "src")): HelpPlace[] {
  const out: HelpPlace[] = [];
  for (const file of tsxFiles(dir)) {
    const sf = sourceOf(file);
    if (!sf.text.includes("help=") && !sf.text.includes("term=")) continue;
    const visit = (n: ts.Node) => {
      if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) {
        const tag = n.tagName.getText();
        const isTerm = tag === "HelpTerm";
        for (const key of literalValues(attribute(n, isTerm ? "term" : "help"))) {
          const labelAttr = isTerm ? attribute(n, "label") : LABEL_ATTRIBUTES.map((a) => attribute(n, a)).find((a) => a);
          const expr = valueExpr(labelAttr);
          out.push({
            file: rel(file),
            line: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1,
            tag,
            key,
            source: expr ? unwrap(expr).getText() : "",
            texts: expr ? textsOf(file, expr) : [],
            ...(isTerm && ts.isJsxSelfClosingElement(n) && expr ? { besideLabel: shownBeside(n, expr) } : {}),
          });
        }
      }
      n.forEachChild(visit);
    };
    visit(sf);
  }
  return out;
}

/** Whether a text a label can show reads as the registry's label (the whole text, or its start for a prefix). */
export function readsAs(t: LabelText, label: string, prefix: boolean): boolean {
  if (prefix) return t.text.startsWith(label) && (t.open || t.text.length > label.length);
  return !t.open && t.text === label;
}
