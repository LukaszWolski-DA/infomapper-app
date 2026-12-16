// fix/role-texts-owner-modeler (slice 59, D-S3, D-S4): every text that says what a role may do agrees with the rights the
// domain enforces (`ROLE_PERMISSIONS`, AD-05): the People tab's "What each role can do", the role line under each
// drop-down (`ROLE_DESCRIPTION`) and the person's menu (`ROLE_CAN`). A Modeler approves (D-E1); nothing promises a
// workspace's delete or transfer, which AD-09 has not built.

import { describe, expect, it } from "vitest";
import { ROLE_PERMISSIONS, type WorkspaceAction } from "@/domain/permissions";
import { WORKSPACE_ROLES, type WorkspaceRole } from "@/domain/types";
import { ROLE_CAN, ROLE_DESCRIPTION, ROLE_TABLE, ROLE_TABLE_HEAD } from "./roles";

const may = (role: WorkspaceRole, action: WorkspaceAction) => ROLE_PERMISSIONS[action].includes(role);
/** Approving: a mapping's status and a requirement's status, always together. */
const approves = (role: WorkspaceRole) => may(role, "mapping.set_status") && may(role, "requirement.set_status");

describe("the role texts", () => {
  it("approving is one right for mappings and requirements", () => {
    for (const r of WORKSPACE_ROLES) expect(may(r, "mapping.set_status"), r).toBe(may(r, "requirement.set_status"));
  });

  it("the People tab's table agrees with the permissions", () => {
    expect(ROLE_TABLE_HEAD).toEqual(["Role", "Model", "Approve", "Canvases and notes", "People and settings"]);
    for (const r of WORKSPACE_ROLES) {
      const [model, approve, canvases, people] = ROLE_TABLE[r];
      expect(model, `${r}: Model`).toBe(may(r, "model.edit") ? "edit" : may(r, "note.edit") ? "read, comment" : "read");
      expect(approve, `${r}: Approve`).toBe(approves(r) ? "yes" : "no");
      expect(canvases, `${r}: Canvases and notes`).toBe(may(r, "canvas.edit_items") ? "yes" : may(r, "note.edit") ? "notes" : "no");
      expect(people === "no", `${r}: People and settings`).toBe(!may(r, "people.edit") && !may(r, "workspace.edit_settings"));
    }
  });

  it("the role lines and the person's menu agree with the permissions", () => {
    for (const r of WORKSPACE_ROLES) {
      const line = ROLE_DESCRIPTION[r];
      const menu = ROLE_CAN[r];
      expect(/approves/.test(line), `${r}: ${line}`).toBe(approves(r));
      expect(/approve|everything/.test(menu), `${r}: ${menu}`).toBe(approves(r));
      expect(/^Edits/.test(line), `${r}: ${line}`).toBe(may(r, "model.edit"));
      expect(/(?<!not )edit the model|everything/.test(menu), `${r}: ${menu}`).toBe(may(r, "model.edit"));
      expect(/archiving/.test(line), `${r}: ${line}`).toBe(may(r, "workspace.archive"));
      expect(/archiving/.test(menu), `${r}: ${menu}`).toBe(may(r, "workspace.archive"));
    }
    expect(ROLE_TABLE.owner[3]).toContain("archiving the workspace");
  });

  it("promise no delete or transfer of a workspace (AD-09: not built)", () => {
    const texts = WORKSPACE_ROLES.flatMap((r) => [ROLE_DESCRIPTION[r], ROLE_CAN[r], ...ROLE_TABLE[r]]);
    for (const t of texts) expect(t).not.toMatch(/delet|transfer/i);
  });

  it("say what the Owner alone may do", () => {
    expect(ROLE_DESCRIPTION.owner).toBe("Edits and approves; everything, incl. archiving the workspace and making owners.");
    expect(ROLE_CAN.owner).toBe("You can do everything here, including archiving the workspace and making owners.");
    expect(ROLE_TABLE.owner).toEqual(["edit", "yes", "yes", "everything, incl. archiving the workspace and making owners"]);
    expect(ROLE_TABLE.modeler).toEqual(["edit", "yes", "yes", "no"]);
  });
});
