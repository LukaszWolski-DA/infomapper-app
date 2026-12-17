"use client";

// A model check line's button (slice 63, N6, D-S3 b; prototype 20's `nr-fix`): «Rename to {name}» on a line that breaks
// a naming rule with a proposal, «Mark as business key» on a BK line. Drawn only for those who may edit (the caller
// decides: owners, admins and modelers, not in an archived workspace, never in the example). Each is one write on the
// row's save chain (`saveRow`, the line's version as the shown one), one undo step with the toast's Undo; a refusal
// (taken, changed meanwhile) is the toast's. The fresh page after it takes the line away.

import { renameToProposalAction } from "@/app/_actions/naming";
import { updateAttributeAction } from "@/app/_actions/model";
import { useAction } from "@/app/_components/use-action";
import { RENAMED_TO } from "@/domain/commands/naming";
import { CHECK_TEXTS, type CheckFix } from "@/domain/model/checks";
import { buttonVariants } from "@/ui/components/button";
import { cn } from "@/ui/lib/utils";

export const fixLabel = (fix: CheckFix): string => (fix.t === "rename" ? CHECK_TEXTS.renameTo(fix.to) : CHECK_TEXTS.markBusinessKey);

export function CheckFixButton({ fix, workspaceId, name, className }: { fix: CheckFix; workspaceId: string; name: string; className?: string }) {
  const { saveRow, pending } = useAction();
  const press = () => {
    const row = { id: fix.id, version: fix.version };
    if (fix.t === "rename")
      void saveRow(row, (v) => renameToProposalAction(workspaceId, { target: fix.target, id: fix.id, expectedVersion: v, to: fix.to }), (x) => RENAMED_TO(x.from, x.to), { undoable: true });
    else void saveRow(row, (v) => updateAttributeAction(workspaceId, { attributeId: fix.id, expectedVersion: v, isBusinessKey: true }), CHECK_TEXTS.businessKeyMarked(name), { undoable: true });
  };
  return (
    <button
      type="button"
      className={cn(buttonVariants({ size: "sm" }), "max-w-full flex-none", className)}
      onClick={press}
      disabled={pending}
      data-testid="button-check-fix"
      data-fix={fix.t}
      title={fix.t === "rename" ? fixLabel(fix) : undefined}
    >
      <span className="max-w-[16rem] truncate">{fixLabel(fix)}</span>
    </button>
  );
}
