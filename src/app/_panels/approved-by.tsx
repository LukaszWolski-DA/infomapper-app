// "Approved by {person} · {date}" under a mapping's Status (slice 48, step 2c; Łukasz's answer 4): read-only, in both
// mapping panels (InfoMapper's and InfoCube's), in every workspace and for every role. Shown only while the mapping is
// approved and its approver is one of the workspace's people the page knows; the date is the approval's (yyyy-mm-dd, as
// a change's resolution says it, `isoDate`). Writes nothing.

import type { Uuid } from "@/domain/ids";
import { isoDate } from "@/domain/source-changes/texts";

export const approvedByText = (person: string, at: string) => `Approved by ${person} · ${isoDate(at)}`;

/** The line's text, or null when it is not shown. */
export function approvedByLine(mapping: { status: string; approved_by: Uuid | null; approved_at: string | null }, people: Readonly<Record<Uuid, string>>): string | null {
  if (mapping.status !== "approved" || !mapping.approved_by || !mapping.approved_at) return null;
  const person = people[mapping.approved_by];
  return person ? approvedByText(person, mapping.approved_at) : null;
}

export function ApprovedBy({ mapping, people }: { mapping: Parameters<typeof approvedByLine>[0]; people: Readonly<Record<Uuid, string>> }) {
  const line = approvedByLine(mapping, people);
  return line ? (
    <p className="mt-1 text-[11.5px] text-im-ink-3" data-testid="text-approved-by">
      {line}
    </p>
  ) : null;
}
