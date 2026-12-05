// "May read the catalog" (slice 39, A1.2 guardrail 2, S39-02): one rule over stored rows, nothing stored for it.

import { describe, expect, it } from "vitest";
import { archived, ids, member, organization, organizationMember, T0, workspace } from "./__fixtures__/domain";
import { catalogReadable, catalogWritable, opensCatalog, type CatalogRightsInput } from "./permissions";
import type { OrganizationLicence } from "./types";

const WS2 = "01900000-0000-7000-8000-000000000011";
const WS3 = "01900000-0000-7000-8000-000000000012";
const OTHER_WS = "01900000-0000-7000-8000-000000000013";
const licence = (over: Partial<OrganizationLicence> = {}): OrganizationLicence => ({
  id: "01900000-0000-7000-8000-000000000900",
  organization_id: ids.org,
  module: "infocatalog",
  version: 1,
  created_at: T0,
  created_by: ids.someoneElse,
  updated_at: T0,
  updated_by: ids.someoneElse,
  deleted_at: null,
  ...over,
});

/** InfoMate with three workspaces: the actor has a role in the first; the second is shown; the third is not. */
const base = (over: Partial<CatalogRightsInput> = {}): CatalogRightsInput => ({
  userId: ids.actor,
  unlocked: new Set([ids.org, ids.otherOrg]),
  organizations: [organization(), organization({ id: ids.otherOrg, name: "Retail Co" })],
  memberships: [organizationMember()],
  licences: [licence()],
  workspaces: [
    workspace({ name: "B mine" }),
    workspace({ id: WS2, name: "A shown", catalog_shown: true }),
    workspace({ id: WS3, name: "C hidden" }),
    workspace({ id: OTHER_WS, organization_id: ids.otherOrg, name: "Retail's", catalog_shown: true }),
  ],
  workspaceMembers: [member("reader")],
  ...over,
});
const names = (input: CatalogRightsInput) => catalogReadable(input).map((o) => [o.name, o.workspaces.map((w) => `${w.name}${w.hasRole ? " (role)" : ""}${w.archived ? " (archived)" : ""}`)]);

describe("catalogReadable", () => {
  it("gives a member the workspaces with a role (any) and the shown ones, by name; never a hidden one", () => {
    expect(names(base())).toEqual([["InfoMate", ["A shown", "B mine (role)"]]]);
    expect(names(base({ workspaceMembers: [] }))).toEqual([["InfoMate", ["A shown"]]]);
  });

  it("follows the switch: off then on", () => {
    const off = base({ workspaces: [workspace({ id: WS3, name: "C", catalog_shown: false })], workspaceMembers: [] });
    expect(names(off)).toEqual([["InfoMate", []]]);
    const on = base({ workspaces: [workspace({ id: WS3, name: "C", catalog_shown: true })], workspaceMembers: [] });
    expect(names(on)).toEqual([["InfoMate", ["C"]]]);
  });

  it("gives a guest nothing of the organization, even with a role in one of its workspaces", () => {
    expect(names(base({ memberships: [] }))).toEqual([]);
    // a membership of another organization does not count for this one
    expect(names(base({ memberships: [organizationMember({ organization_id: ids.otherOrg })] }))).toEqual([]);
  });

  it("needs the organization's live licence, and an unlocked organization", () => {
    expect(names(base({ licences: [] }))).toEqual([]);
    expect(names(base({ licences: [licence({ deleted_at: T0 })] }))).toEqual([]);
    expect(names(base({ licences: [licence({ module: "infodoc" })] }))).toEqual([]);
    expect(names(base({ unlocked: new Set([ids.otherOrg]) }))).toEqual([]);
  });

  it("keeps archived workspaces, marked, under the same rule; never a deleted workspace or organization", () => {
    expect(names(base({ workspaces: [workspace({ ...archived, name: "Old" }), workspace({ id: WS3, name: "Old hidden", ...archived })] }))).toEqual([["InfoMate", ["Old (role) (archived)"]]]);
    expect(names(base({ workspaces: [workspace({ deleted_at: T0 })] }))).toEqual([["InfoMate", []]]);
    expect(names(base({ organizations: [organization({ deleted_at: T0 })] }))).toEqual([]);
  });

  it("gives an organization's owner or admin without a role only the shown workspaces", () => {
    for (const role of ["owner", "admin"] as const) {
      expect(names(base({ memberships: [organizationMember({ role })], workspaceMembers: [] }))).toEqual([["InfoMate", ["A shown"]]]);
    }
  });

  it("lists several licensed organizations by name, with InfoCube's switch and the role", () => {
    const two = base({
      memberships: [organizationMember(), organizationMember({ organization_id: ids.otherOrg })],
      licences: [licence(), licence({ id: "01900000-0000-7000-8000-000000000901", organization_id: ids.otherOrg })],
      workspaces: [workspace({ infocube: true }), workspace({ id: OTHER_WS, organization_id: ids.otherOrg, name: "Retail's", catalog_shown: true })],
    });
    const out = catalogReadable(two);
    expect(out.map((o) => o.name)).toEqual(["InfoMate", "Retail Co"]);
    expect(out[0]!.workspaces[0]).toEqual({ id: ids.ws, organizationId: ids.org, name: "Retail Co – DWH", archived: false, infocube: true, hasRole: true, writable: false });
    expect(out[1]!.workspaces[0]!.hasRole).toBe(false);
  });
});

describe("opensCatalog (the top bar's All apps, S39-01)", () => {
  it("needs the organization unlocked, licensed and the person its member; workspaces play no part", () => {
    expect(opensCatalog(ids.org, base())).toBe(true);
    expect(opensCatalog(ids.org, base({ workspaces: [], workspaceMembers: [] }))).toBe(true);
    expect(opensCatalog(ids.org, base({ memberships: [] }))).toBe(false);
    expect(opensCatalog(ids.org, base({ licences: [] }))).toBe(false);
    expect(opensCatalog(ids.org, base({ unlocked: new Set() }))).toBe(false);
    expect(opensCatalog(ids.otherOrg, base())).toBe(false);
  });
});

describe("catalogWritable (slice 42, S42-02, S42-06)", () => {
  it("lets the workspace's Owners, Admins and Modelers write, never its Reviewers or Readers", () => {
    for (const role of ["owner", "admin", "modeler"] as const) expect(catalogWritable(base({ workspaceMembers: [member(role)] }), ids.ws), role).toBe(true);
    for (const role of ["reviewer", "reader"] as const) expect(catalogWritable(base({ workspaceMembers: [member(role)] }), ids.ws), role).toBe(false);
  });

  it("refuses a member who reads it without a role (its switch on), and a workspace they do not read", () => {
    expect(catalogWritable(base({ workspaceMembers: [member("owner")] }), WS2)).toBe(false);
    expect(catalogWritable(base({ workspaceMembers: [member("owner")] }), WS3)).toBe(false);
  });

  it("refuses a guest, even an Owner of the workspace", () => {
    expect(catalogWritable(base({ memberships: [], workspaceMembers: [member("owner")] }), ids.ws)).toBe(false);
  });

  it("refuses an organization's owner or admin without a role in the workspace", () => {
    for (const role of ["owner", "admin"] as const) {
      const input = base({ memberships: [organizationMember({ role })], workspaceMembers: [], workspaces: [workspace({ catalog_shown: true })] });
      expect(catalogReadable(input)[0]!.workspaces.map((w) => w.id)).toEqual([ids.ws]);
      expect(catalogWritable(input, ids.ws), role).toBe(false);
    }
  });

  it("refuses an archived workspace, which every member still reads", () => {
    const input = base({ workspaces: [workspace({ ...archived })], workspaceMembers: [member("owner")] });
    expect(catalogReadable(input)[0]!.workspaces).toHaveLength(1);
    expect(catalogWritable(input, ids.ws)).toBe(false);
  });

  it("refuses without the licence, or with the organization locked", () => {
    expect(catalogWritable(base({ licences: [], workspaceMembers: [member("owner")] }), ids.ws)).toBe(false);
    expect(catalogWritable(base({ unlocked: new Set(), workspaceMembers: [member("owner")] }), ids.ws)).toBe(false);
  });

  it("is the readable workspace's own flag", () => {
    const out = catalogReadable(base({ workspaceMembers: [member("modeler")] }));
    expect(out[0]!.workspaces.map((w) => [w.name, w.writable])).toEqual([["A shown", false], ["B mine", true]]);
  });
});

describe("catalogWritable with catalog editors (slice 44, S44-03)", () => {
  const editorRow = (over: Partial<{ organization_id: string; user_id: string; deleted_at: string | null }> = {}) => ({ organization_id: ids.org, user_id: ids.actor, deleted_at: null, ...over });
  const roles = [undefined, "owner", "admin", "modeler", "reviewer", "reader"] as const;

  it("lets an editor write in every readable workspace that is not archived, whatever the role; the role alone as before", () => {
    // B mine: the role (or none: then it is not read unless shown); A shown: no role; C hidden: never read
    for (const role of roles) {
      for (const editor of [false, true]) {
        for (const shown of [false, true]) {
          for (const isArchived of [false, true]) {
            const input = base({
              workspaces: [workspace({ name: "B mine", catalog_shown: shown, ...(isArchived ? archived : {}) }), workspace({ id: WS3, name: "C hidden" })],
              workspaceMembers: role ? [member(role)] : [],
              editors: editor ? [editorRow()] : [],
            });
            const readsIt = !!role || shown;
            const byRole = !!role && ["owner", "admin", "modeler"].includes(role);
            const expected = readsIt && !isArchived && (byRole || editor);
            expect(catalogWritable(input, ids.ws), `role ${role ?? "none"}, editor ${editor}, shown ${shown}, archived ${isArchived}`).toBe(expected);
            expect(catalogWritable(input, WS3)).toBe(false);
            expect(catalogReadable(input)[0]!.editor).toBe(editor);
          }
        }
      }
    }
  });

  it("gives nothing to a guest, a person who left the organization, without the licence or with the organization locked", () => {
    const shown = [workspace({ catalog_shown: true })];
    // a guest: a role, no membership; a person who left: no membership, the row stays
    expect(catalogWritable(base({ memberships: [], workspaceMembers: [member("reader")], editors: [editorRow()] }), ids.ws)).toBe(false);
    expect(catalogWritable(base({ memberships: [], workspaceMembers: [], workspaces: shown, editors: [editorRow()] }), ids.ws)).toBe(false);
    expect(catalogWritable(base({ licences: [], workspaces: shown, workspaceMembers: [], editors: [editorRow()] }), ids.ws)).toBe(false);
    expect(catalogWritable(base({ unlocked: new Set(), workspaces: shown, workspaceMembers: [], editors: [editorRow()] }), ids.ws)).toBe(false);
  });

  it("reads only the person's live row of that organization", () => {
    const shown = { workspaces: [workspace({ catalog_shown: true })], workspaceMembers: [] };
    expect(catalogWritable(base({ ...shown, editors: [editorRow({ deleted_at: T0 })] }), ids.ws)).toBe(false);
    expect(catalogWritable(base({ ...shown, editors: [editorRow({ user_id: ids.someoneElse })] }), ids.ws)).toBe(false);
    expect(catalogWritable(base({ ...shown, editors: [editorRow({ organization_id: ids.otherOrg })] }), ids.ws)).toBe(false);
    expect(catalogWritable(base({ ...shown, editors: [editorRow()] }), ids.ws)).toBe(true);
  });

  it("makes an editor of one organization no editor of another", () => {
    const input = base({
      memberships: [organizationMember(), organizationMember({ organization_id: ids.otherOrg })],
      licences: [licence(), licence({ id: "01900000-0000-7000-8000-000000000901", organization_id: ids.otherOrg })],
      workspaceMembers: [],
      editors: [editorRow()],
    });
    const out = catalogReadable(input);
    expect(out.map((o) => [o.name, o.editor, o.workspaces.map((w) => [w.name, w.writable])])).toEqual([
      ["InfoMate", true, [["A shown", true]]],
      ["Retail Co", false, [["Retail's", false]]],
    ]);
  });
});
