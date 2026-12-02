"use client";

// A rich-text field in a panel (slice 4a, PRD item 19, prototype richField): the stored text shown formatted and
// shortened, “Edit”, and “Show more” only when the text is cut; a click on the text opens the editor dialog. Empty, it
// shows a hint. Reviewers and readers see the text without “Edit”, and a click opens nothing. The HTML comes from the
// server, which sanitized it when it was stored (AD-17). Saving is one undo step and toasts “Saved.”

import { buttonVariants } from "@/ui/components/button";
import { FIELD_LABEL } from "@/ui/components/field";
import { cn } from "@/ui/lib/utils";
import { useLayoutEffect, useRef, useState } from "react";
import { shownHtml } from "@/domain/model/plain-text";
import type { SaveAnswer } from "@/ui/field-draft";
import { RichTextEditDialog } from "./rich-text-edit-dialog";

export interface RichTextFieldProps {
  label: string;
  /** The stored HTML and its plain text (`shownHtml` shows plain text as escaped paragraphs, never as HTML). */
  html: string | null;
  text?: string | null;
  /** The hint when empty. */
  empty: string;
  editable: boolean;
  subtitle: string;
  title: string;
  template?: string | null;
  /** Saves the editor's HTML; the answer says whether the server took it, and why not (slice 13). */
  onSave: (html: string) => Promise<SaveAnswer>;
  testId: string;
}

export function RichTextField({ label, html: stored, text = null, empty, editable, subtitle, title, template = null, onSave, testId }: RichTextFieldProps) {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [cut, setCut] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const html = shownHtml(stored, text);
  const has = !!html;
  const openEditor = () => setOpen(true);

  useLayoutEffect(() => {
    const el = view.current;
    // measured after layout: whether the preview is cut
    if (el) setCut(el.scrollHeight > el.clientHeight + 2);
  }, [html, more]);

  return (
    <div className="mt-3" data-testid={testId}>
      <div className={FIELD_LABEL}>{label}</div>
      <div
        ref={view}
        role={editable ? "button" : undefined}
        tabIndex={editable ? 0 : undefined}
        title={editable ? "Click to edit (opens the editor)" : undefined}
        onClick={editable ? openEditor : undefined}
        onKeyDown={editable ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), openEditor()) : undefined}
        className={cn("rt-view rich", more && "open", !has && "empty", editable ? "cursor-text hover:border-im-ink-3" : "cursor-default")}
        data-testid={`${testId}-view`}
        // sanitized by the server when stored (AD-17)
        {...(has ? { dangerouslySetInnerHTML: { __html: html! } } : { children: empty })}
      />
      {(editable || cut || more) && (
        <div className="mt-1 flex gap-1.5">
          {editable && (
            <button type="button" className={buttonVariants({ size: "sm" })} onClick={openEditor} data-testid={`${testId}-edit`}>
              Edit
            </button>
          )}
          {(cut || more) && (
            <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => setMore((m) => !m)} data-testid={`${testId}-more`}>
              {more ? "Show less" : "Show more"}
            </button>
          )}
        </div>
      )}
      {open && (
        <RichTextEditDialog subtitle={subtitle} title={title} html={stored} text={text} template={template} onSave={onSave} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}
