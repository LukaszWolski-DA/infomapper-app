// The help's example as a read-only place (slice 48, step 2b; H5.1, H5.5, Łukasz's answer 3): the router sends the
// example's reads to its own store and everything else to the adapter; every write set that touches it is refused with
// the reader's own words; every signed-in person is its Reader; it is on nobody's list.

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { STORE_SCHEMA } from "@/compose/tables";
import { EXAMPLE_IDS, EXAMPLE_PEOPLE } from "@/data/example/ids";
import { ROUTES, touchesExample, withExample } from "@/data/example/router";
import { exampleCatalogReadable, exampleStore } from "@/data/example/store";
import { createLocalDataStore } from "@/data/local/store";
import type { DataStore } from "@/data/ports";
import type { WriteSet } from "@/domain/changes";

const WS = EXAMPLE_IDS.workspace;
const ORG = EXAMPLE_IDS.organization;
const SOMEONE = "01a0f9e9-2000-7588-bf2c-d0927cb58233";
const OTHER_WS = "01a0f9e9-2007-7148-89de-52f53405ecb8";

/** An adapter that answers every call with where it came from, and records it. */
function fakeAdapter() {
  const calls: string[] = [];
  const repo = (name: string) => new Proxy({}, { get: (_t, method: string) => async () => (calls.push(`${name}.${method}`), "adapter") });
  const real = createLocalDataStore(path.join(mkdtempSync(path.join(tmpdir(), "example-")), "db.json"), STORE_SCHEMA);
  const store = Object.fromEntries(Object.keys(real).map((k) => [k, k === "snapshot" || k === "apply" ? async () => (calls.push(k), "adapter") : repo(k)]));
  // the router walks the adapter's methods by their names: give the fake the real one's
  for (const k of Object.keys(ROUTES)) {
    const methods = Object.keys(real[k as keyof DataStore] as object);
    store[k] = Object.fromEntries(methods.map((m) => [m, async () => (calls.push(`${k}.${m}`), "adapter")]));
  }
  return { store: store as unknown as DataStore, calls };
}

const writeSet = (workspaceId: string): WriteSet =>
  ({ label: "Rename", writes: [{ kind: "update", table: "entity", before: { workspace_id: workspaceId }, row: { workspace_id: workspaceId } }], events: [{ workspace_id: workspaceId }] }) as unknown as WriteSet;

describe("the router", () => {
  it("decides every method of every repository the adapters have", () => {
    const real = createLocalDataStore(path.join(mkdtempSync(path.join(tmpdir(), "example-")), "db.json"), STORE_SCHEMA);
    const repositories = Object.keys(real).filter((k) => k !== "snapshot" && k !== "apply").sort();
    expect(Object.keys(ROUTES).sort()).toEqual(repositories);
    for (const name of repositories) {
      const rules = ROUTES[name as keyof typeof ROUTES];
      if (rules === "workspace") continue;
      expect(Object.keys(rules).sort(), name).toEqual(Object.keys(real[name as keyof DataStore] as object).sort());
    }
  });

  it("reads the example from its own store and everything else from the adapter", async () => {
    const { store, calls } = fakeAdapter();
    const s = withExample(store, STORE_SCHEMA);
    expect((await s.workspaces.get(WS))?.name).toBe("Example – Bike rental");
    expect(await s.workspaces.get(OTHER_WS)).toBe("adapter");
    expect((await s.organizations.get(ORG))?.name).toBe("Example");
    expect((await s.organizations.listLicences(ORG)).map((l) => l.module)).toEqual(["infocube", "infodoc", "infocatalog"]);
    expect((await s.users.get(EXAMPLE_PEOPLE.sam.id))?.display_name).toBe("Sam Reviewer");
    expect(await s.users.get(SOMEONE)).toBe("adapter");
    expect((await s.model.load(WS)).entities).toHaveLength(20);
    expect((await s.modules.list(WS, "cube_entity")).length).toBe(10);
    expect((await s.snapshot(WS, ["cube_entity"]))?.workspace.name).toBe("Example – Bike rental");
    // fix/help-1-content (Q4): the baseline and its committed content, read through the shapes every content takes
    // slice 55: newest first, the hand-over before the sign-off
    const list = await s.baselines.list(WS);
    expect(list.map((b) => b.name)).toEqual(["Hand-over to developers", "Stage 1 sign-off"]);
    const baseline = list[1];
    const content = await s.baselines.content(WS, baseline!.id);
    expect(content?.model.attributes.some((a) => a.name === "phone")).toBe(false);
    expect(await s.baselines.content(WS, OTHER_WS)).toBeNull();
    expect(calls).toEqual(["workspaces.get", "users.get"]);
  });

  it("never lists the example: a person's organizations and workspaces, sign-in and the catalog are the adapter's alone", async () => {
    const { store, calls } = fakeAdapter();
    const s = withExample(store, STORE_SCHEMA);
    await s.organizations.listForUser(SOMEONE);
    await s.workspaces.listForUser(SOMEONE);
    await s.users.list();
    await s.users.getByEmail(EXAMPLE_PEOPLE.alex.email);
    await s.catalog.readable(SOMEONE, new Set([ORG]));
    expect(calls).toEqual(["organizations.listForUser", "workspaces.listForUser", "users.list", "users.getByEmail", "catalog.readable"]);
    expect(await exampleStore(STORE_SCHEMA).workspaces.listForUser(SOMEONE)).toEqual([]);
    expect(await exampleStore(STORE_SCHEMA).organizations.listForUser(SOMEONE)).toEqual([]);
  });

  // fix/help-1-content (Q5): the example's catalog is read from the example by its organization, for everyone signed
  // in, read-only; any other catalog read is the adapter's
  it("reads the example's catalog from the example, for everyone signed in, read-only", async () => {
    const { store, calls } = fakeAdapter();
    const s = withExample(store, STORE_SCHEMA);
    const read = await s.catalog.read(SOMEONE, new Set(), { organizationId: ORG, workspaceId: null }, ["catalog_entry"]);
    expect(read?.organization).toMatchObject({ id: ORG, name: "Example", editor: false });
    expect(read?.organization.workspaces).toEqual([expect.objectContaining({ id: WS, writable: false, hasRole: true })]);
    expect(read?.snapshots[0]?.modules.catalog_entry).toHaveLength(5); // slice 58: FLEET and Customer.email too
    expect(calls).toEqual([]);
    expect(await s.catalog.read(SOMEONE, new Set(), { organizationId: SOMEONE, workspaceId: null }, [])).toBe("adapter");
    expect(calls).toEqual(["catalog.read"]);
    expect((await exampleCatalogReadable(SOMEONE, STORE_SCHEMA)).map((o) => o.id)).toEqual([ORG]);
  });

  it("makes every signed-in person a Reader of the example, never a member of its organization", async () => {
    const s = withExample(fakeAdapter().store, STORE_SCHEMA);
    expect(await s.workspaces.getMember(WS, SOMEONE)).toMatchObject({ workspace_id: WS, user_id: SOMEONE, role: "reader" });
    expect(await s.organizations.getMember(ORG, SOMEONE)).toBeNull();
    expect((await s.workspaces.listMembers(WS)).map((m) => m.role)).toEqual(["modeler", "reviewer"]);
  });

  it("refuses every write set that touches the example, in the reader's words, and passes the others on", async () => {
    const { store, calls } = fakeAdapter();
    const s = withExample(store, STORE_SCHEMA);
    expect(await s.apply(writeSet(WS))).toEqual({ ok: false, error: expect.objectContaining({ code: "forbidden", message: "As a reader you cannot edit the model." }) });
    expect(await exampleStore(STORE_SCHEMA).apply(writeSet(WS))).toMatchObject({ ok: false });
    expect(calls).toEqual([]);
    expect(await s.apply(writeSet(OTHER_WS))).toBe("adapter");
    expect(calls).toEqual(["apply"]);
  });

  it("tells a write of the example's organization or its log apart", () => {
    expect(touchesExample({ label: "", writes: [{ kind: "insert", table: "organization_licence", row: { organization_id: ORG } }], events: [] } as unknown as WriteSet)).toBe(true);
    expect(touchesExample({ label: "", writes: [], events: [{ workspace_id: WS }] } as unknown as WriteSet)).toBe(true);
    expect(touchesExample(writeSet(OTHER_WS))).toBe(false);
  });

  it("keeps the example's undo history empty", async () => {
    const s = withExample(fakeAdapter().store, STORE_SCHEMA);
    expect(await s.undoHistory.next(WS, SOMEONE, "undo")).toBeNull();
    expect(await s.undoHistory.state(WS, SOMEONE)).toMatchObject({ canUndo: false, canRedo: false });
  });
});
