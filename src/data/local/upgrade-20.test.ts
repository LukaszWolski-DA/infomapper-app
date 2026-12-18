// The local data file's upgrade from format 19 to 20 (slice 64): the table `canvas_tab_hidden`, empty; nothing else
// changes, no change event and no log line; the file is written back at once.

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seedDevData } from "./dev-data";
import { readDb } from "./file";
import { DEV_DB_FORMAT, findViolation, type DevDb } from "./schema";

let dir: string;
let file: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "infomapper-upgrade20-"));
  file = path.join(dir, "dev-db.json");
  await seedDevData(file);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(dir, { recursive: true, force: true });
});

describe("the upgrade to format 20 (slice 64)", () => {
  it("adds the hidden canvas tabs, empty, and changes nothing else; no change event, no log line", async () => {
    const db = await readDb(file);
    const old = Object.fromEntries(Object.entries({ ...db, format: 19 }).filter(([k]) => k !== "canvas_tab_hidden"));
    await writeFile(file, JSON.stringify(old), "utf8");
    const log = vi.spyOn(console, "log").mockImplementation(() => {});

    const upgraded = await readDb(file);

    expect(DEV_DB_FORMAT).toBe(20);
    expect(upgraded.canvas_tab_hidden).toEqual([]);
    expect(upgraded).toEqual(db);
    expect(log).not.toHaveBeenCalled();
    expect(findViolation(upgraded)).toBeNull();
    const onDisk = JSON.parse(await readFile(file, "utf8")) as DevDb;
    expect(onDisk.format).toBe(20);
    expect(onDisk.canvas_tab_hidden).toEqual([]);
  });

  it("refuses a second live row for one person, project and canvas, and another person's row", async () => {
    const db = await readDb(file);
    const ws = db.workspace[0]!;
    const by = db.app_user[0]!.id;
    const link = db.project_canvas.find((l) => l.workspace_id === ws.id)!;
    const row = (id: string, user = by) => ({
      id,
      workspace_id: ws.id,
      user_id: user,
      project_id: link.project_id,
      canvas_id: link.canvas_id,
      version: 1,
      created_at: "2026-12-18T10:00:00.000Z",
      created_by: by,
      updated_at: "2026-12-18T10:00:00.000Z",
      updated_by: by,
      deleted_at: null,
    });
    const one = { ...db, canvas_tab_hidden: [row("01a1c064-0000-7000-8000-000000000001")] } as DevDb;
    expect(findViolation(one)).toBeNull();
    const two = { ...db, canvas_tab_hidden: [row("01a1c064-0000-7000-8000-000000000001"), row("01a1c064-0000-7000-8000-000000000002")] } as DevDb;
    expect(findViolation(two)).not.toBeNull();
    const shown = { ...db, canvas_tab_hidden: [{ ...row("01a1c064-0000-7000-8000-000000000001"), deleted_at: "2026-12-18T10:01:00.000Z" }, row("01a1c064-0000-7000-8000-000000000002")] } as DevDb;
    expect(findViolation(shown)).toBeNull();
    const other = { ...db, canvas_tab_hidden: [row("01a1c064-0000-7000-8000-000000000003", db.app_user[1]!.id)] } as DevDb;
    expect(JSON.stringify(findViolation(other))).toMatch(/canvas_tab_hidden_own_ck/);
  });
});
