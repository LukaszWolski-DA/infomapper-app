// InfoCatalog's exports (slice 41, S41-03, S41-04; acceptance § 9, corrections 3 and 11): an item as Markdown, the
// results and the lineage table as Markdown and CSV. Pure: the server builds them from one read through the catalog's
// port and rights (C5) and hands the browser the text. Markdown's shared pieces are InfoMapper's (`src/domain/markdown`,
// § 6); CSV is `csv.ts`. Nothing the reader may not see goes in: the inputs are the drawer's, the search's and the
// table's own answers.

import { codeSpan, escapeLineStart, escapeText, exportFileName, frontMatter, tableLines } from "@/domain/markdown/markdown";
import { csvText } from "./csv";
import type { CatalogDetails } from "@/domain/catalog/details";
import { COLUMN_LABELS, PEOPLE_COLUMNS, TAG_COLUMNS, type ColumnKey, type ShowKey, type TableRows } from "./lineage-table";
import type { ImpactView, LineageView } from "./lineage-view";
import { BOX_TEXTS, type CatalogBoxView } from "./entry-view";
import { RESP_TEXTS, type ResponsibilityView, type RoleView } from "./responsibility-view";
import { COMPLETENESS_TEXTS, filledText, type Completeness } from "./completeness";

export const GENERATOR = "InfoMapper (InfoCatalog)";
export const NO_DEFINITION = "_No definition in the model yet._";
export const FROM_INFOMAPPER_MD = "*From InfoMapper.*";
export const NO_ENTRY_MD = "_No catalog entry yet._";

/** A file to hand the browser: its text, name, media type and the dialog's line count. */
export interface ExportFile {
  readonly text: string;
  readonly file: string;
  readonly type: string;
  readonly lines: number;
}

const markdownFile = (text: string, name: string): ExportFile => ({ text, file: exportFileName(name, "md", "infocatalog"), type: "text/markdown;charset=utf-8", lines: text.split("\n").length });
const csvFile = (text: string, name: string): ExportFile => ({ text, file: exportFileName(name, "csv", "infocatalog"), type: "text/csv;charset=utf-8", lines: text.split("\r\n").length - 1 });

/** A text in a Markdown table's cell: one line, escaped; `–` for a gap. */
const cell = (text: string) => escapeText(text.replace(/\s*\n\s*/g, " ").trim());
/** A paragraph of model text: its lines' starts escaped. */
const paragraph = (text: string) => escapeText(text).split("\n").map(escapeLineStart).join("\n");
/**
 * Slice 42 (step 7's note 1): a text's lines kept apart when the Markdown is rendered: a line followed by another ends
 * with a hard line break (a trailing backslash, CommonMark), its trailing blanks dropped; an empty line stays a
 * paragraph break, and the last line of a paragraph takes none.
 */
const hardBreaks = (text: string) => {
  const lines = text.split("\n").map((l) => l.trimEnd());
  return lines.map((l, i) => (l && lines[i + 1] ? `${l}\\` : l)).join("\n");
};
const join = (blocks: readonly string[]) => `${blocks.filter((b) => b.trim()).join("\n\n")}\n`;

// ---- an item (S41-03) ----

export interface ItemExportInput {
  readonly name: string;
  readonly kindLabel: string;
  readonly path: string;
  readonly workspace: string;
  readonly organization: string;
  readonly details: CatalogDetails;
  /** Every item per layer (not the drawer's first 12). */
  readonly lineage: LineageView | null;
  readonly impact: ImpactView | null;
  readonly generated: string;
  /** A fact's time as the reader reads it. */
  readonly timeText: (iso: string) => string;
  /** Slice 42 (S42-05): the Catalog box as the reader receives it (a reader's has no real value on personal data). */
  readonly catalog: CatalogBoxView;
  /** Slice 44 (S44-05): who answers for it; null or absent for a kind without ("## Responsibility" left out). */
  readonly responsibility?: ResponsibilityView | null;
  /** Slice 45 (S45-05): the five kinds' checks; null or absent for another kind ("## Completeness" left out). */
  readonly completeness?: Completeness | null;
}

const DEFINITION_TITLES = ["Definition", "Description"];

export function itemMarkdown(x: ItemExportInput): ExportFile {
  const classes = x.details.facts.find((f) => f.label === "Classifications")?.text ?? "";
  const blocks = [
    frontMatter([
      ["object", x.name],
      ["kind", x.kindLabel],
      ["workspace", x.workspace],
      ["organization", x.organization],
      ["source", "InfoCatalog"],
      ["generated", x.generated],
      ["generator", GENERATOR],
    ]),
    `# ${escapeText(x.name)}`,
    escapeText([x.kindLabel, x.path, classes].filter((s) => s.trim()).join(" · ")),
  ];
  const definition = x.details.texts.find((t) => DEFINITION_TITLES.includes(t.title));
  if (x.kindLabel !== "Mapping") blocks.push("## Definition", FROM_INFOMAPPER_MD, definition && !definition.missing ? paragraph(definition.text) : NO_DEFINITION);
  // the kind's characteristics as the drawer shows them (S39-04), and its other texts (a rule, a comment, a note)
  const facts = x.details.facts.map((f) => {
    const value = [f.links?.length ? f.links.map((l) => l.name).join(", ") : (f.text ?? ""), f.time ? x.timeText(f.time) : ""].filter(Boolean).join(", ");
    return `- **${escapeText(f.label)}:** ${f.mono ? codeSpan(value) : escapeText(value)}${f.note ? ` ${escapeText(f.note)}` : ""}`;
  });
  const texts = x.details.texts.filter((t) => t !== definition).map((t) => `- **${escapeText(t.title)}:** ${t.mono ? codeSpan(t.text) : escapeText(t.text.replace(/\s*\n\s*/g, " "))}`);
  if (facts.length || texts.length) blocks.push("## Characteristics", FROM_INFOMAPPER_MD, [...facts, ...texts].join("\n"));
  if (x.lineage) {
    blocks.push("## Lineage", "From the source table to the requirement.");
    blocks.push(x.lineage.layers.length ? x.lineage.layers.map((l) => `- **${escapeText(l.title)}:** ${l.chips.map((c) => codeSpan(c.label)).join(", ")}`).join("\n") : escapeText("Nothing feeds or uses it yet."));
  }
  if (x.impact) {
    blocks.push("## Impact", "What depends on it.");
    blocks.push(x.impact.layers.length ? x.impact.layers.map((l) => `- **${escapeText(l.title)}:** ${l.count.toLocaleString("en")}`).join("\n") : escapeText("Nothing depends on it yet."));
  }
  if (x.responsibility) blocks.push("## Responsibility", responsibilityLines(x.responsibility));
  blocks.push("## Catalog", ...catalogBlocks(x.catalog, x.timeText));
  if (x.completeness) blocks.push(`## ${COMPLETENESS_TEXTS.title}`, `${filledText(x.completeness)}.`, completenessLines(x.completeness));
  return markdownFile(join(blocks), x.name);
}

/** Slice 45 (S45-05, Q-D a): a task list, "- [x] {check}" or "- [ ] {check} ({where it is filled})". */
const completenessLines = (c: Completeness): string => c.checks.map((x) => `- [${x.met ? "x" : " "}] ${escapeText(x.label)}${x.met ? "" : ` (${escapeText(x.fix)})`}`).join("\n");

/** Slice 44 (S44-05): "- **Owner:** {text} ({where})" and "- **Data steward:** …", "Not set" when empty. */
function responsibilityLines(r: ResponsibilityView): string {
  const line = (label: string, v: RoleView) => {
    if (!v.text) return `- **${label}:** ${RESP_TEXTS.notSet}`;
    const where =
      v.from === "here"
        ? RESP_TEXTS.setHere
        : v.from === "parent"
          ? `${RESP_TEXTS.inheritedFrom} ${v.source?.name ?? ""}`
          : v.from === "target"
            ? `${RESP_TEXTS.targetBefore} ${v.source?.name ?? ""}${RESP_TEXTS.targetAfter}`
            : "from InfoMapper";
    return `- **${label}:** ${escapeText(v.text)} (${escapeText(where)})`;
  };
  return [line(RESP_TEXTS.owner, r.owner), line(RESP_TEXTS.steward, r.steward)].join("\n");
}

/**
 * Slice 42 (S42-05): "## Catalog"'s blocks: who and when, the description, the tags, the examples by S42-03's rule (on a
 * personal-data item only their number), or "_No catalog entry yet._".
 */
function catalogBlocks(box: CatalogBoxView, timeText: (iso: string) => string): string[] {
  if (box.kind === "none") return [escapeText(BOX_TEXTS.noEntries)];
  const e = box.entry;
  if (!e) return [NO_ENTRY_MD];
  const out = [`*Written in InfoCatalog by ${escapeText(e.changedBy)}, ${escapeText(timeText(e.changedAt))}.*`];
  if (e.description) out.push(hardBreaks(paragraph(e.description)));
  if (e.tags.length) out.push(escapeText(`Tags: ${e.tags.map((t) => `#${t}`).join(", ")}`));
  const n = e.examples.length;
  if (n && box.personalData) out.push(escapeText(`${n} ${n === 1 ? "example" : "examples"}, hidden (personal data).`));
  else if (n) out.push(e.examples.map((x) => `- ${codeSpan(x.value)}${x.note ? ` — ${cell(x.note)}` : ""} — ${x.madeUp ? BOX_TEXTS.madeUp : BOX_TEXTS.real}`).join("\n"));
  return out;
}

// ---- the results (S41-03, S41-04) ----

export interface ResultRow {
  readonly kind: string;
  readonly item: string;
  readonly workspace: string;
  readonly details: string;
  readonly definition: string;
  readonly classifications: string;
  /** Slice 45 (S45-04): the item's own tags, "#A, #B"; empty without. */
  readonly tags: string;
  /** Slice 45 (S45-04): the effective owner and steward (own or inherited); empty when not set or for a kind without. */
  readonly owner: string;
  readonly steward: string;
}

export interface ResultsExportInput {
  readonly q: string;
  /** "Whole organization: {name}" or "Workspace: {name}". */
  readonly scope: string;
  /** The kind tab's label, "All" for every kind. */
  readonly kind: string;
  /** Slice 40's query line, or empty. */
  readonly filter: string;
  readonly organization: string;
  readonly rows: readonly ResultRow[];
  readonly generated: string;
}

export const RESULT_HEADER = ["Kind", "Item", "Workspace", "Details", "Definition", "Classifications", "Tags", "Owner", "Data steward"];
const resultValues = (r: ResultRow) => [r.kind, r.item, r.workspace, r.details, r.definition, r.classifications, r.tags, r.owner, r.steward];
const resultsName = (x: ResultsExportInput) => `infocatalog-${x.q.trim() || (x.kind === "All" ? "results" : x.kind)}`;

export function resultsMarkdown(x: ResultsExportInput): ExportFile {
  const n = x.rows.length;
  const blocks = [
    frontMatter([
      ["query", x.q.trim()],
      ["scope", x.scope],
      ["kind", x.kind],
      ["filter", x.filter || "none"],
      ["results", String(n)],
      ["organization", x.organization],
      ["generated", x.generated],
      ["generator", GENERATOR],
    ]),
    `# InfoCatalog: ${x.q.trim() ? `“${escapeText(x.q.trim())}”` : escapeText(x.kind)}`,
    `${n.toLocaleString("en")} ${n === 1 ? "result" : "results"}.`,
    tableLines(RESULT_HEADER, x.rows.map((r) => resultValues(r).map((v, i) => (i === 1 && v ? codeSpan(v, true) : cell(v))))),
  ];
  return markdownFile(join(blocks), resultsName(x));
}

export function resultsCsv(x: ResultsExportInput): ExportFile {
  return csvFile(csvText(RESULT_HEADER, x.rows.map(resultValues)), resultsName(x));
}

// ---- the lineage table (S41-03, S41-04) ----

export interface TableExportInput {
  readonly rows: TableRows;
  readonly show: readonly ShowKey[];
  /** "This item: entity Customer", "Search results: "…" (n)" or "Everything in the scope". */
  readonly startFrom: string;
  /** The start item's name, "results" or "all": the file's name. */
  readonly fileStem: string;
  readonly scope: string;
  readonly relatedTo: string | null;
  readonly rowFilter: string;
  readonly gapsOnly: boolean;
  readonly organization: string;
  readonly generated: string;
}

type DetailKey = "type" | "status" | "classes" | "rule" | "kind" | "cardinality" | "tags" | "owner" | "steward";

/** Show's details as columns of their own after their column (correction 3: an attribute's marks, a column's classifications). */
function exportColumns(columns: readonly ColumnKey[], show: readonly ShowKey[]): { label: string; at: number; detail?: DetailKey }[] {
  const on = new Set(show);
  const out: { label: string; at: number; detail?: DetailKey }[] = [];
  columns.forEach((c, at) => {
    const label = COLUMN_LABELS[c];
    out.push({ label, at });
    const add = (title: string, detail: DetailKey) => out.push({ label: title, at, detail });
    if (on.has("types") && (c === "col" || c === "attr")) add(`${label} type`, "type");
    if (on.has("status") && (c === "map" || c === "req" || c === "dim")) add(`${label} status`, "status");
    if (c === "map") add("Rule", "rule");
    if (c === "req") add("Requirement kind", "kind");
    if (on.has("classes") && (c === "table" || c === "col")) add(`${label} classifications`, "classes");
    if (on.has("classes") && c === "attr") add("Attribute marks", "classes");
    if (c === "rel") add("Cardinality", "cardinality");
    // slice 45 (S45-04): the exports carry what Show shows, per ticked column
    if (on.has("tags") && TAG_COLUMNS.has(c)) add(`${label} tags`, "tags");
    if (on.has("people") && PEOPLE_COLUMNS.has(c)) {
      add(`${label} owner`, "owner");
      add(`${label} steward`, "steward");
    }
  });
  return out;
}

/** Every row's values over the export's columns; a gap is empty here (each writer says it its own way). */
function tableValues(x: TableExportInput) {
  const cols = exportColumns(x.rows.columns, x.show);
  return {
    header: cols.map((c) => c.label),
    rows: x.rows.rows.map((r) =>
      cols.map((c) => {
        const cl = r.cells[c.at]!;
        return c.detail ? { text: cl.details?.[c.detail] ?? "", gap: false } : { text: cl.text, gap: !cl.text && !cl.na };
      }),
    ),
  };
}

export function tableMarkdown(x: TableExportInput): ExportFile {
  const { header, rows } = tableValues(x);
  const n = rows.length;
  const blocks = [
    frontMatter([
      ["view", "Lineage table"],
      ["start_from", x.startFrom],
      ["scope", x.scope],
      ["columns", x.rows.columns.map((c) => COLUMN_LABELS[c]).join(", ")],
      ...(x.relatedTo ? [["related_to", x.relatedTo] as const] : []),
      ...(x.rowFilter.trim() ? [["row_filter", x.rowFilter.trim()] as const] : []),
      ...(x.gapsOnly ? [["only_gaps", "yes"] as const] : []),
      ["rows", String(n)],
      ["organization", x.organization],
      ["generated", x.generated],
      ["generator", GENERATOR],
    ]),
    `# Lineage: ${escapeText(x.startFrom)}`,
    `${n.toLocaleString("en")} ${n === 1 ? "row" : "rows"}, one per path over the columns below. An empty cell (–) is a gap.`,
    tableLines(header.map(escapeText), rows.map((r) => r.map((v) => (v.gap ? "–" : cell(v.text))))),
  ];
  return markdownFile(join(blocks), `lineage-${x.fileStem}`);
}

export function tableCsv(x: TableExportInput): ExportFile {
  const { header, rows } = tableValues(x);
  return csvFile(csvText(header, rows.map((r) => r.map((v) => v.text))), `lineage-${x.fileStem}`);
}
