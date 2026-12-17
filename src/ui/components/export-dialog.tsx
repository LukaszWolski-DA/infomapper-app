"use client";

// Slice 41 (S41-03, S41-04; correction 12; D-89: a shared piece in the design system): the dialog every export shows, on
// the shared `Dialog`. Slice 34's (D-86) Markdown dialog moved here unchanged: a sentence on what the file is, the text
// in a scrolling monospaced box, the line "{lines} lines · {size} KB · {file}", Copy (a toast once the browser took the
// text) and Download. Its texts and test ids are the caller's, so InfoDocumenter's dialog keeps its own. Slice 41 adds a
// cut preview (`previewLimit`: the first characters, with the approved line under it), a copied text apart from the
// file's (CSV's without its byte order mark) and the file's type. fix/dialog-answers-inside (slice 62's D-107 rule): Copy's
// answer is a line inside the dialog (`role="status"`, test id `{text}-copy-answer`), never a toast, which lies under
// the modal and is hidden from screen readers while it is open.

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/dialog"
import { useState } from "react"
import { cn } from "@/ui/lib/utils"
import { buttonVariants } from "@/ui/components/button"

/** The size as the prototype writes it: the UTF-8 bytes in KB, one decimal. */
export const exportKb = (text: string): string => (new TextEncoder().encode(text).length / 1024).toFixed(1)

/** "{lines} lines · {size} KB · {file}" (D-86). */
export const exportLine = (lines: number, kb: string, file: string) => `${lines} lines · ${kb} KB · ${file}`

/** The approved line under a cut preview (slice 41, step 1's answers). */
export const PREVIEW_CUT = (limit: number) => `The preview shows the first ${limit.toLocaleString("en")} characters; Copy and Download take the whole file.`
/** D-86's refusal, and the approved one when the preview is cut (the text cannot be selected whole). */
export const COPY_REFUSED = "The browser did not allow copying. Select the text and copy it."
export const COPY_REFUSED_CUT = "The browser did not allow copying. Download the file instead."

export interface ExportDialogProps {
  title: string
  sentence: string
  /** The file's text, as downloaded; null while it is being made (slice 46: the dialog opens first, `preparing` shows). */
  text: string | null
  /** What the box says while the text is being made. */
  preparing?: string
  file: string
  /** The file's media type ("text/markdown;charset=utf-8"). */
  type: string
  downloadLabel: string
  copyLabel?: string
  copiedText: string
  /** What Copy takes, when it differs from the file (CSV without its byte order mark). */
  copyText?: string
  /** The line count the dialog writes; by default the text's lines. */
  lines?: number
  /** The preview's first characters only; none: the whole text (InfoDocumenter's). */
  previewLimit?: number
  testIds: { dialog: string; text: string; line: string; copy: string; download: string; cut?: string }
  onClose: () => void
}

// slice 37 (step 6): the button's `sm`, its padding kept
const btnClass = cn(buttonVariants({ size: "sm" }), "inline-flex items-center px-[9px] text-xs")
const primaryClass = cn(buttonVariants({ variant: "primary", size: "sm" }), "inline-flex items-center px-[9px] text-xs")

export function ExportDialog({ title, sentence, text, preparing = "Preparing…", file, type, downloadLabel, copyLabel = "Copy", copiedText, copyText, lines, previewLimit, testIds, onClose }: ExportDialogProps) {
  const [answer, setAnswer] = useState<{ text: string; refused: boolean } | null>(null)
  const cut = text !== null && previewLimit !== undefined && text.length > previewLimit
  const copy = () => {
    const done = () => setAnswer({ text: copiedText, refused: false })
    const refused = () => setAnswer({ text: cut ? COPY_REFUSED_CUT : COPY_REFUSED, refused: true })
    try {
      if (!navigator.clipboard) return refused()
      void navigator.clipboard.writeText(copyText ?? text ?? "").then(done, refused)
    } catch {
      refused()
    }
  }
  const download = () => {
    if (text === null) return
    const url = URL.createObjectURL(new Blob([text], { type }))
    const a = document.createElement("a")
    a.href = url
    a.download = file
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }
  const shown = text === null ? null : cut ? (copyText ?? text).slice(0, previewLimit) : (copyText ?? text)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[min(860px,94vw)] max-w-none grid-cols-[minmax(0,1fr)] gap-0 border-im-line bg-im-surface text-[13px] text-im-ink sm:max-w-none" data-testid={testIds.dialog}>
        <DialogTitle className="text-base font-semibold">{title}</DialogTitle>
        <DialogDescription asChild>
          <p className="mt-3 text-[13px] text-im-ink">{sentence}</p>
        </DialogDescription>
        {shown === null ? (
          <p data-testid={`${testIds.text}-preparing`} role="status" className="mt-3 rounded-md border border-im-line bg-im-panel px-3.5 py-3 text-[12px] text-im-ink-3">
            {preparing}
          </p>
        ) : (
          <>
            <pre
              data-testid={testIds.text}
              tabIndex={0}
              className="mt-3 max-h-[56vh] overflow-auto rounded-md border border-im-line bg-im-panel px-3.5 py-3 font-mono text-[12px] leading-normal [overflow-wrap:anywhere] whitespace-pre-wrap text-im-ink"
            >
              {shown}
            </pre>
            {cut && (
              <p data-testid={testIds.cut} className="mt-2 text-[12px] text-im-ink-3">
                {PREVIEW_CUT(previewLimit)}
              </p>
            )}
            <p data-testid={testIds.line} className="mt-2 text-[12px] text-im-ink-3">
              {exportLine(lines ?? (text ?? "").split("\n").length, exportKb(text ?? ""), file)}
            </p>
          </>
        )}
        <div className="mt-4 flex items-center justify-end gap-2">
          {answer && (
            <p role="status" data-testid={`${testIds.text}-copy-answer`} data-refused={answer.refused} className={cn("mr-auto text-[12px]", answer.refused ? "text-im-warn" : "text-im-ink-2")}>
              {answer.text}
            </p>
          )}
          <button type="button" data-testid={testIds.copy} className={btnClass} disabled={text === null} onClick={copy}>
            {copyLabel}
          </button>
          <button type="button" data-testid={testIds.download} className={primaryClass} disabled={text === null} onClick={download}>
            {downloadLabel}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
