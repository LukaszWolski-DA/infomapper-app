"use client";

// InfoCatalog's exports in the page (slice 41, S41-03, S41-04; the prototype's `mdOpen`, `linExport`, `showExport`):
// "Markdown" and "CSV" above the results and above the lineage table, "Markdown" in the drawer's header. Each click asks
// the server for the file (C5: its own read through the port and rights), then shows it in the design system's export
// dialog with Copy and Download; the preview is cut at 60,000 characters. The time is the browser's.

import { useState } from "react";
import { localTimestamp } from "@/domain/markdown/markdown";
import { buttonVariants } from "@/ui/components/button";
import { ExportDialog } from "@/ui/components/export-dialog";
import { useToast } from "@/ui/components/toast";
import { cn } from "@/ui/lib/utils";
import { withoutBom } from "../domain/csv";
import type { ExportFile } from "../domain/exports";
import type { CatalogState } from "../domain/view";

export type ExportWhat = "item" | "results" | "table";
export type ExportFormat = "md" | "csv";

export interface ExportRequest {
  what: ExportWhat;
  format: ExportFormat;
  state: CatalogState;
  ref?: string;
  generated: string;
  offset: number;
}
export type ExportAction = (input: ExportRequest) => Promise<{ ok: true; file: ExportFile } | { ok: false }>;

/** The preview's first characters (the prototype's cut). */
export const PREVIEW_LIMIT = 60_000;

const SENTENCES: Readonly<Record<ExportWhat, Readonly<Record<ExportFormat, (lines: number) => string>>>> = {
  item: { md: () => "This item as one Markdown file: the model's content, its lineage and what depends on it. For a wiki, Git or an AI agent.", csv: () => "" },
  results: {
    md: () => "These results as one Markdown table, with the search in the front matter. For a wiki, Git or an AI agent.",
    csv: (n) => `${n.toLocaleString("en")} ${n === 1 ? "result" : "results"}, semicolons between the fields and UTF-8, so Excel with Polish or German settings opens it as columns.`,
  },
  table: {
    md: () => "The table with its settings in the front matter: for a wiki, Git or an AI agent.",
    csv: (n) => `${n.toLocaleString("en")} ${n === 1 ? "row" : "rows"}, semicolons between the fields and UTF-8, so Excel with Polish or German settings opens it as columns.`,
  },
};
export const EXPORT_FAILED = "The file could not be made. Try again.";

interface Shown {
  what: ExportWhat;
  format: ExportFormat;
  file: ExportFile;
}

/** The exports' state for the page: what is being made, the dialog it shows. */
export function useExports(action: ExportAction) {
  const toast = useToast();
  const [shown, setShown] = useState<Shown | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const run = (what: ExportWhat, format: ExportFormat, state: CatalogState, ref?: string) => {
    const key = `${what}:${format}`;
    setBusy(key);
    const now = new Date();
    void action({ what, format, state, ref, generated: localTimestamp(now), offset: -now.getTimezoneOffset() }).then(
      (r) => {
        setBusy(null);
        if (r.ok) setShown({ what, format, file: r.file });
        else toast(EXPORT_FAILED, "refusal");
      },
      () => {
        setBusy(null);
        toast(EXPORT_FAILED, "refusal");
      },
    );
  };
  const dialog = shown && (
    <ExportDialog
      title={shown.format === "csv" ? "CSV" : "Markdown"}
      sentence={SENTENCES[shown.what][shown.format](Math.max(0, shown.file.lines - 1))}
      text={shown.file.text}
      copyText={shown.format === "csv" ? withoutBom(shown.file.text) : undefined}
      file={shown.file.file}
      type={shown.file.type}
      lines={shown.file.lines}
      downloadLabel={shown.format === "csv" ? "Download .csv" : "Download .md"}
      copiedText={shown.format === "csv" ? "CSV copied." : "Markdown copied."}
      previewLimit={PREVIEW_LIMIT}
      testIds={{ dialog: "dialog-export", text: "text-export", line: "text-export-line", copy: "button-export-copy", download: "button-export-download", cut: "text-export-cut" }}
      onClose={() => setShown(null)}
    />
  );
  return { run, busy, dialog };
}

/** "Markdown" and "CSV" (the results' and the table's): quiet buttons beside a summary. */
export function ExportButtons({ what, formats, busy, onExport }: { what: ExportWhat; formats: readonly ExportFormat[]; busy: string | null; onExport: (format: ExportFormat) => void }) {
  return (
    <span className="flex flex-none items-center gap-1">
      {formats.map((f) => (
        <button
          key={f}
          type="button"
          data-testid="button-export"
          data-what={what}
          data-format={f}
          disabled={busy !== null}
          aria-busy={busy === `${what}:${f}` || undefined}
          className={cn(buttonVariants({ variant: "quiet", size: "sm" }), "px-2")}
          onClick={() => onExport(f)}
        >
          {f === "csv" ? "CSV" : "Markdown"}
        </button>
      ))}
    </span>
  );
}
