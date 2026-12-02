"use client";

// The rich-text editor dialog with its save (slice 43, moved out of `RichTextField`, slice 13's F4 and F6 unchanged): it
// saves the editor's HTML, toasts "Saved." and closes when the server took it; after a refusal that cuts (a stale
// version) the dialog stays open with the person's text and shows D-66's line: "Changed meanwhile to:" with the newest
// stored text and "Use this" / "Keep mine" when the stored text changed since the dialog opened, else "Not saved". While
// the conflict shows, Save does nothing: "Use this" or "Keep mine" settles it. Used by every panel's rich-text field and
// by a concept's menu in the Model tab. Mount it to open it: the stored text it was opened on is the one at its mount.

import { buttonVariants } from "@/ui/components/button";
import { useRef, useState } from "react";
import { shownHtml } from "@/domain/model/plain-text";
import { useToast } from "@/ui/components/toast";
import type { SaveAnswer } from "@/ui/field-draft";
import { richConflict, richSaveOutcome } from "./rich-save";
import { RichTextDialog } from "./rich-text-dialog";
import type { RichTextEditorHandle } from "./rich-text-editor";

export interface RichTextEditDialogProps {
  subtitle: string;
  title: string;
  /** The stored HTML and its plain text, as the page has them now (newer after a refusal's fresh page). */
  html: string | null;
  text?: string | null;
  template?: string | null;
  /** Saves the editor's HTML; the answer says whether the server took it, and why not (slice 13). */
  onSave: (html: string) => Promise<SaveAnswer>;
  onClose: () => void;
}

export function RichTextEditDialog({ subtitle, title, html: stored, text = null, template = null, onSave, onClose }: RichTextEditDialogProps) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const editor = useRef<RichTextEditorHandle>(null);
  const html = shownHtml(stored, text);
  /** The stored HTML the dialog was opened on (or last took), and a refused save's mark (slice 13, F4). */
  const [openedOn, setOpenedOn] = useState<string | null>(stored);
  const [refused, setRefused] = useState(false);
  const conflict = richConflict(refused, stored, openedOn);

  const save = async (value: string, changed: boolean) => {
    // a conflict is settled by "Use this" or "Keep mine", never by Save (F6)
    if (conflict) return;
    if (!changed) {
      onClose();
      return;
    }
    setSaving(true);
    const answer = await onSave(value);
    setSaving(false);
    const outcome = richSaveOutcome(answer);
    if (outcome === "close") {
      onClose();
      toast("Saved.");
    } else if (outcome === "keep") setRefused(true);
  };
  /** "Use this": the editor takes the newest stored text and stays open. */
  const takeStored = () => {
    editor.current?.replace(html ?? "");
    setOpenedOn(stored);
    setRefused(false);
  };
  /** "Keep mine": the editor's text is saved on the newest version. */
  const keepMine = () => {
    setOpenedOn(stored);
    setRefused(false);
    // the next render has no conflict: Save goes through
    setTimeout(() => editor.current?.save(), 0);
  };
  const notice = refused ? (
    conflict ? (
      <RichConflict html={html} text={text ?? ""} onUse={takeStored} onKeep={keepMine} />
    ) : (
      <div className="border-t border-im-line px-4 py-2 text-xs font-medium text-im-warn" data-testid="draft-not-saved">
        Not saved
      </div>
    )
  ) : null;

  return (
    <RichTextDialog
      open
      subtitle={subtitle}
      title={title}
      html={html ?? ""}
      template={template}
      saving={saving || conflict}
      onSave={(v, c) => void save(v, c)}
      onClose={onClose}
      notice={notice}
      editorRef={editor}
    />
  );
}

/** The other text's fold: more than three lines or about 240 characters, counted from its plain text (no layout read). */
const isLong = (text: string): boolean => text.split("\n").length > 3 || text.length > 240;

/**
 * A conflict's line inside the editor dialog (slice 13, F4): "Changed meanwhile to:" with the newest stored text,
 * formatted and folded to three lines by CSS (`line-clamp`), as under a field, or "Cleared meanwhile."; "Use this" and
 * "Keep mine".
 */
function RichConflict({ html, text, onUse, onKeep }: { html: string | null; text: string; onUse: () => void; onKeep: () => void }) {
  const [more, setMore] = useState(false);
  const long = isLong(text);
  const button = buttonVariants({ size: "sm" });
  return (
    <div className="border-t border-im-line bg-im-warn-soft px-4 py-2 text-xs text-im-ink" data-testid="draft-conflict" role="status">
      {html ? (
        <>
          <div>Changed meanwhile to:</div>
          <div
            // folded: three lines by CSS, the paragraphs' margins off so the clamp ends on the third line (no layout read)
            className={`rich mt-0.5 ${long && !more ? "line-clamp-3 [&_*]:my-0" : "max-h-[30vh] overflow-auto"}`}
            data-testid="draft-other"
            // sanitized by the server when stored (AD-17)
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </>
      ) : (
        <div data-testid="draft-other">Cleared meanwhile.</div>
      )}
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <button type="button" className={button} onClick={onUse} data-testid="button-use-this">
          Use this
        </button>
        <button type="button" className={button} onClick={onKeep} data-testid="button-keep-mine">
          Keep mine
        </button>
        {long && (
          <button type="button" className={button} onClick={() => setMore((m) => !m)} data-testid="button-draft-more">
            {more ? "Show less" : "Show more"}
          </button>
        )}
      </div>
    </div>
  );
}
