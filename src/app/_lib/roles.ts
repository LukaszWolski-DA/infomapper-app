// How roles are shown: labels, what each allows (prototype, user indicator) and the indicator colour.

import type { WorkspaceRole } from "@/domain/types";

// the domain's people commands name roles in their texts the same way (slice 8)
export { ROLE_DESCRIPTION, ROLE_LABEL } from "@/domain/commands/people";

export const ROLE_CAN: Record<WorkspaceRole, string> = {
  // fix/role-texts-owner-modeler (slice 59, D-S4): AD-09's delete and transfer are not built
  owner: "You can do everything here, including archiving the workspace and making owners.",
  admin: "You can edit the model, approve, invite people, change their roles and change settings.",
  modeler: "You can edit the model and canvases, and approve mappings and requirements.",
  reviewer: "You can approve mappings and requirements and add notes, but not edit the model.",
  reader: "You can only read this workspace.",
};

/** The People tab's "What each role can do" (prototype): its columns, then one row per role. */
export const ROLE_TABLE_HEAD = ["Role", "Model", "Approve", "Canvases and notes", "People and settings"] as const;

/**
 * Each role's cells after its label, in `ROLE_TABLE_HEAD`'s order. fix/role-texts-owner-modeler (slice 59, D-S3, D-S4):
 * a Modeler approves (D-E1, `mapping.set_status`), and the Owner's line names what only an owner does; `roles.test.ts`
 * checks every cell against the permissions.
 */
export const ROLE_TABLE: Record<WorkspaceRole, readonly [model: string, approve: string, canvases: string, people: string]> = {
  owner: ["edit", "yes", "yes", "everything, incl. archiving the workspace and making owners"],
  admin: ["edit", "yes", "yes", "invite people, roles (not owners), settings"],
  modeler: ["edit", "yes", "yes", "no"],
  reviewer: ["read, comment", "yes", "notes", "no"],
  reader: ["read", "no", "no", "no"],
};

/** full = may edit, review = may approve and add notes, none = read-only (reader or archived workspace). */
export type Standing = "full" | "review" | "none";

export function standingOf(role: WorkspaceRole, archived: boolean): Standing {
  if (archived) return "none";
  if (role === "owner" || role === "admin" || role === "modeler") return "full";
  return role === "reviewer" ? "review" : "none";
}
