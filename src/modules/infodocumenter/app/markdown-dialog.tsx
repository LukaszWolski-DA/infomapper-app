"use client";

// Slice 34 (D-86, the prototype's `#mdDlg`): the document as one Markdown file. The editor builds the text at the click
// from its own tree (D1: the snapshot read when the editor opened, with the text fields' drafts; no request) and hands it
// here; the dialog shows it in a monospaced box with its lines, size and file name, Copy (a toast only once the browser
// took it, F25) and Download .md (F9's name). Slice 41 (correction 12): the dialog itself is the design system's
// `ExportDialog`; this is its texts and test ids, unchanged.

import { memo, useRef, useState } from "react";
import { ExportDialog, exportKb, exportLine } from "@/ui/components/export-dialog";

export const MARKDOWN_TEXTS = {
  button: "Markdown",
  title: "Markdown",
  sentence: "This document as one Markdown file: the same sections and language as the PDF; diagrams as Mermaid blocks, page layout left out. For people (a wiki, Git) and for AI.",
  copy: "Copy",
  download: "Download .md",
  copied: "Markdown copied.",
  /** Slice 46 (Q8): the dialog opens at the click; the text is made after the next paint. */
  preparing: "Preparing Markdown…",
  refused: "The browser did not allow copying. Select the text and copy it.",
  line: exportLine,
} as const;

/** What the dialog shows: the text (null while it is being made, slice 46) and its file's name, made at the click. */
export interface MarkdownShown {
  text: string | null;
  file: string;
}

/** The size as the prototype writes it: the UTF-8 bytes in KB, one decimal. */
export const markdownKb = exportKb;

export function MarkdownDialog({ shown, onClose }: { shown: MarkdownShown | null; onClose: () => void }) {
  if (!shown) return null;
  return (
    <ExportDialog
      title={MARKDOWN_TEXTS.title}
      sentence={MARKDOWN_TEXTS.sentence}
      text={shown.text}
      preparing={MARKDOWN_TEXTS.preparing}
      file={shown.file}
      type="text/markdown;charset=utf-8"
      downloadLabel={MARKDOWN_TEXTS.download}
      copyLabel={MARKDOWN_TEXTS.copy}
      copiedText={MARKDOWN_TEXTS.copied}
      testIds={{ dialog: "dialog-markdown", text: "text-markdown", line: "text-markdown-line", copy: "button-markdown-copy", download: "button-markdown-download" }}
      onClose={onClose}
    />
  );
}

/** What the editor hands the button at the click: the file's name, and the text's build, run after the next paint. */
export interface MarkdownJob {
  file: string;
  build: () => string;
}

/**
 * Slice 46 (Q8): the "Markdown" button and its dialog, apart from the editor: a click renders only them. The dialog
 * opens at once with "Preparing Markdown…"; the text is built after the next paint (`requestAnimationFrame`, then a
 * task) and shown; closing the dialog first drops the build. `prepare` is stable and reads the recipe at the click.
 */
export const MarkdownControl = memo(function MarkdownControl({ className, disabled, title, prepare }: { className: string; disabled: boolean; title?: string; prepare: () => MarkdownJob | null }) {
  const [shown, setShown] = useState<MarkdownShown | null>(null);
  const run = useRef(0);
  const open = () => {
    const job = prepare();
    if (!job) return;
    const n = ++run.current;
    setShown({ text: null, file: job.file });
    requestAnimationFrame(() =>
      setTimeout(() => {
        if (run.current !== n) return;
        const text = job.build();
        if (run.current === n) setShown({ text, file: job.file });
      }, 0),
    );
  };
  const close = () => {
    run.current++;
    setShown(null);
  };
  return (
    <>
      <button type="button" className={className} data-testid="button-markdown" disabled={disabled} title={title} onClick={open}>
        {MARKDOWN_TEXTS.button}
      </button>
      <MarkdownDialog shown={shown} onClose={close} />
    </>
  );
});

