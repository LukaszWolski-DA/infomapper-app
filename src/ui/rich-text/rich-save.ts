// The rich-text dialog's decisions (slice 43, slice 13's F4 and F6 as `RichTextField` had them), pure so they are tested
// without a browser: what a save's answer does to the dialog, and when the refused text is in a conflict.

import { storedBy, type SaveAnswer } from "@/ui/field-draft";

/**
 * After a save's answer: "close" when the server took it (the dialog closes, "Saved."), "keep" when a refusal cut it (a
 * stale version, or a save cut behind one): the dialog stays open with the person's text and its line; "stay" for any
 * other refusal (its toast says why), the text kept too.
 */
export function richSaveOutcome(answer: SaveAnswer): "close" | "keep" | "stay" {
  if (storedBy(answer)) return "close";
  if (answer && typeof answer === "object" && (answer.code === "stale_version" || answer.code === "cut")) return "keep";
  return "stay";
}

/** A refused text is in a conflict when the stored text changed since the dialog opened (or last took it): "Use this" or "Keep mine". */
export const richConflict = (refused: boolean, stored: string | null, openedOn: string | null): boolean => refused && stored !== openedOn;
